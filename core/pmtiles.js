// core/pmtiles.js
// Leser enkeltfliser fra store PMTiles-arkiver (versjon 3) som ligger åpent på nettet. Bare de bitene som
// trengs, hentes (Range-forespørsler), så et arkiv på flere hundre GB kan brukes direkte fra nettleseren.
// Formatet: https://github.com/protomaps/PMTiles/blob/main/spec/v3/spec.md (offentlig eie, CC0). DOM-fri.

async function gunzip(bytes) {
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return bytes;
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Tall med variabel lengde (varint), som i Protocol Buffers. Tallene kan være større enn 32 bit. */
export function varintReader(bytes, pos = 0) {
  const r = {
    pos,
    next() {
      let value = 0;
      let scale = 1;
      for (;;) {
        const c = bytes[r.pos++];
        if (c === undefined) throw new Error('Uventet slutt på kartdataene');
        value += (c & 127) * scale;
        if (c < 128) return value;
        scale *= 128;
      }
    },
  };
  return r;
}

/** Innholdsfortegnelsen: [{ id, run, length, offset }] sortert på flisnummer. */
export function parseDirectory(bytes) {
  const v = varintReader(bytes);
  const n = v.next();
  const out = [];
  let id = 0;
  for (let i = 0; i < n; i++) out.push({ id: (id += v.next()) });
  for (const e of out) e.run = v.next();
  for (const e of out) e.length = v.next();
  out.forEach((e, i) => {
    const o = v.next();
    e.offset = o === 0 && i ? out[i - 1].offset + out[i - 1].length : o - 1;
  });
  return out;
}

/** Flisnummeret i arkivet: flisene ligger langs en Hilbert-kurve, nivå for nivå. */
export function tileId(z, x, y) {
  let id = (4 ** z - 1) / 3;
  for (let s = 2 ** (z - 1); s >= 1; s /= 2) {
    const rx = x & s ? 1 : 0;
    const ry = y & s ? 1 : 0;
    id += s * s * ((3 * rx) ^ ry);
    if (!ry) {
      if (rx) [x, y] = [2 ** z - 1 - x, 2 ** z - 1 - y];
      [x, y] = [y, x];
    }
  }
  return id;
}

export function findEntry(dir, id) {
  let lo = 0;
  let hi = dir.length - 1;
  while (lo < hi) {
    const m = (lo + hi + 1) >> 1;
    if (dir[m].id <= id) lo = m;
    else hi = m - 1;
  }
  const e = dir[lo];
  if (!e || e.id > id) return null;
  return e.run === 0 || id < e.id + e.run ? e : null;
}

/** Åpner et arkiv. tile(z, x, y) gir flisen som bytes (pakket ut), eller null når den ikke finnes. */
export async function openPmtiles(url, fetchFn = fetch) {
  const read = async (start, length) => {
    const res = await fetchFn(url, { headers: { Range: `bytes=${start}-${start + length - 1}` } });
    if (res.status !== 206) {
      res.body?.cancel?.(); // hele arkivet er for stort å laste ned
      throw new Error(`Kartflisene svarte ${res.status}`);
    }
    return new Uint8Array(await res.arrayBuffer());
  };
  const head = await read(0, 16384);
  const view = new DataView(head.buffer, head.byteOffset, head.byteLength);
  if (head[0] !== 0x50 || head[1] !== 0x4d || head[7] !== 3) throw new Error('Ukjent format på kartflisene');
  const u64 = (o) => Number(view.getBigUint64(o, true));
  const [rootAt, rootLen, leafAt, dataAt] = [u64(8), u64(16), u64(40), u64(56)];
  const root = parseDirectory(await gunzip(head.subarray(rootAt, rootAt + rootLen)));
  const leaves = new Map();
  const leaf = (e) => {
    if (!leaves.has(e.offset)) leaves.set(e.offset, read(leafAt + e.offset, e.length).then(gunzip).then(parseDirectory));
    return leaves.get(e.offset);
  };
  /** Hvor flisen ligger i arkivet: { offset, length }, eller null. */
  const locate = async (z, x, y) => {
    const id = tileId(z, x, y);
    let dir = root;
    for (let depth = 0; depth < 4; depth++) {
      const e = findEntry(dir, id);
      if (!e || e.run) return e;
      dir = await leaf(e);
    }
    return null;
  };
  return {
    minZoom: head[100],
    maxZoom: head[101],
    async tile(z, x, y) {
      const e = await locate(z, x, y);
      return e && gunzip(await read(dataAt + e.offset, e.length));
    },
    /** Hvor mye som må lastes ned for å få flisene (bytes, pakket). Innholdsfortegnelsene hentes først. */
    async size(list) {
      const all = await inTurn(list, 8, (t) => locate(t.z, t.x, t.y));
      return all.reduce((sum, e) => sum + (e?.length || 0), 0);
    },
    /** Mange fliser på én gang. Naboer ligger ofte etter hverandre i arkivet, og hentes da i samme forespørsel.
     * fn gjør om hver flis med en gang, så ikke alt ligger utpakket i minnet samtidig. */
    async tiles(list, fn = (bytes) => bytes) {
      const found = await inTurn(list, 8, (t) => locate(t.z, t.x, t.y));
      const out = new Array(list.length).fill(null);
      const order = found.map((e, i) => ({ e, i })).filter(({ e }) => e).sort((a, b) => a.e.offset - b.e.offset);
      const runs = [];
      for (const { e, i } of order) {
        const last = runs[runs.length - 1];
        const end = e.offset + e.length;
        if (last && e.offset - last.end < 32768 && end - last.start < 2e6) {
          last.end = Math.max(last.end, end);
          last.parts.push({ e, i });
        } else runs.push({ start: e.offset, end, parts: [{ e, i }] });
      }
      await inTurn(runs, 6, async (r) => {
        const bytes = await read(dataAt + r.start, r.end - r.start);
        for (const { e, i } of r.parts) out[i] = fn(await gunzip(bytes.subarray(e.offset - r.start, e.offset - r.start + e.length)));
      });
      return out;
    },
  };
}

/** Kjører jobbene med høyst `limit` om gangen, så ikke kilden får hundrevis av forespørsler samtidig. */
export async function inTurn(jobs, limit, fn) {
  const out = new Array(jobs.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, jobs.length) }, async () => {
    while (next < jobs.length) {
      const i = next++;
      out[i] = await fn(jobs[i]);
    }
  }));
  return out;
}
