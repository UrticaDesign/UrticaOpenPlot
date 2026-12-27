// core/sqliteReader.js
// Leser tabeller fra en SQLite-fil (GeoPackage fra QGIS er en SQLite-fil). Bare lesing, og bare hele tabeller:
// ingen SQL, ingen indekser. Skrevet etter den åpne filformatbeskrivelsen https://www.sqlite.org/fileformat2.html
// DOM-fri.

const TEXT = new TextDecoder('utf-8');

/** Kolonnenavnene fra CREATE TABLE-setningen, i rekkefølge, og hvilken som er radnummeret. */
export function tableColumns(sql) {
  // Tabellnavnet kan ha parenteser, for eksempel «Kart (gammelt)»
  const head = /^\s*CREATE\s+TABLE\s+(?:"(?:[^"]|"")*"|'(?:[^']|'')*'|`[^`]*`|\[[^\]]*\]|[^\s(]+)\s*\(/i.exec(sql);
  const body = sql.slice(head ? head[0].length : sql.indexOf('(') + 1, sql.lastIndexOf(')'));
  const parts = [];
  let depth = 0;
  let quote = '';
  let cur = '';
  for (const ch of body) {
    if (quote) {
      if (ch === quote) quote = '';
    } else if (ch === '"' || ch === "'" || ch === '`') quote = ch;
    else if (ch === '[') quote = ']';
    else if (ch === '(') depth++;
    else if (ch === ')') depth--;
    if (ch === ',' && !depth && !quote) {
      parts.push(cur);
      cur = '';
    } else cur += ch;
  }
  parts.push(cur);
  const names = [];
  let rowid = -1;
  for (const p of parts) {
    const s = p.trim();
    if (!s || /^(CONSTRAINT|PRIMARY\s+KEY|UNIQUE|CHECK|FOREIGN\s+KEY)\b/i.test(s)) continue;
    const m = /^(?:"((?:[^"]|"")*)"|`([^`]*)`|\[([^\]]*)\]|([^\s(]+))/.exec(s);
    if (/\bINTEGER\s+(NOT\s+NULL\s+)?PRIMARY\s+KEY\b/i.test(s)) rowid = names.length;
    names.push(m[1]?.replace(/""/g, '"') ?? m[2] ?? m[3] ?? m[4]);
  }
  return { names, rowid };
}

/** bytes: Uint8Array med hele filen. Gir { tables: [navn], rows(navn) → [{ kolonne: verdi }] }. */
export function openSqlite(bytes) {
  if (TEXT.decode(bytes.subarray(0, 15)) !== 'SQLite format 3') throw new Error('Filen er ikke en gyldig GeoPackage.');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const pageSize = view.getUint16(16) === 1 ? 65536 : view.getUint16(16);
  const usable = pageSize - bytes[20];
  const pageCount = Math.floor(bytes.length / pageSize);

  const varint = (p) => {
    let v = 0;
    for (let i = 0; i < 8; i++) {
      const b = bytes[p + i];
      v = v * 128 + (b & 0x7f);
      if (b < 0x80) return [v, p + i + 1];
    }
    // Ni byte brukes bare av negative tall; de forekommer som radnummer, og trengs ikke nøyaktig
    return [v * 256 + bytes[p + 8], p + 9];
  };

  /** Hele innholdet i en celle, også når det fortsetter på overløpssider. */
  const payload = (p, size) => {
    const maxLocal = usable - 35;
    if (size <= maxLocal) return bytes.subarray(p, p + size);
    const min = Math.floor(((usable - 12) * 32) / 255) - 23;
    const k = min + ((size - min) % (usable - 4));
    const local = k <= maxLocal ? k : min;
    if (size > bytes.length) throw new Error('GeoPackage-filen er skadet.');
    const out = new Uint8Array(size);
    out.set(bytes.subarray(p, p + local));
    let done = local;
    let page = view.getUint32(p + local);
    while (page && done < size) {
      if (page > pageCount) throw new Error('GeoPackage-filen er skadet.');
      const o = (page - 1) * pageSize;
      const n = Math.min(usable - 4, size - done);
      out.set(bytes.subarray(o + 4, o + 4 + n), done);
      done += n;
      page = view.getUint32(o);
    }
    return out;
  };

  const record = (buf, rowNumber) => {
    const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    const vi = (p) => {
      let v = 0;
      for (let i = 0; i < 9; i++) {
        const b = buf[p + i];
        v = v * 128 + (b & 0x7f);
        if (b < 0x80) return [v, p + i + 1];
      }
      return [v, p + 9];
    };
    let [head, p] = vi(0);
    let d = head;
    const out = [];
    while (p < head) {
      let type;
      [type, p] = vi(p);
      if (type === 0) out.push(null);
      else if (type <= 6) {
        const n = [0, 1, 2, 3, 4, 6, 8][type];
        let v = dv.getInt8(d);
        for (let i = 1; i < n; i++) v = v * 256 + buf[d + i];
        out.push(v);
        d += n;
      } else if (type === 7) {
        out.push(dv.getFloat64(d));
        d += 8;
      } else if (type === 8 || type === 9) out.push(type - 8);
      else {
        const n = Math.floor((type - 12) / 2);
        const part = buf.subarray(d, d + n);
        out.push(type % 2 ? TEXT.decode(part) : part);
        d += n;
      }
    }
    return { rowNumber, values: out };
  };

  /** Alle radene i et tabelltre. Hver side besøkes høyst én gang, så en skadet fil ikke gir evig løkke. */
  const readTree = (root) => {
    const rows = [];
    const seen = new Set();
    const stack = [root];
    while (stack.length) {
      const page = stack.pop();
      if (page < 1 || page > pageCount || seen.has(page)) continue;
      seen.add(page);
      const start = (page - 1) * pageSize;
      const h = start + (page === 1 ? 100 : 0);
      const type = bytes[h];
      const cells = view.getUint16(h + 3);
      if (type === 5) {
        const kids = [];
        for (let i = 0; i < cells; i++) kids.push(view.getUint32(start + view.getUint16(h + 12 + i * 2)));
        kids.push(view.getUint32(h + 8));
        for (let i = kids.length - 1; i >= 0; i--) stack.push(kids[i]);
      } else if (type === 13) {
        for (let i = 0; i < cells; i++) {
          let p = start + view.getUint16(h + 8 + i * 2);
          let size;
          let id;
          [size, p] = varint(p);
          [id, p] = varint(p);
          rows.push(record(payload(p, size), id));
        }
      }
    }
    return rows;
  };

  const schema = new Map();
  for (const { values: [type, name, , root, sql] } of readTree(1)) {
    if (type === 'table' && root && sql && !/WITHOUT\s+ROWID\s*$/i.test(sql)) schema.set(name.toLowerCase(), { name, root, ...tableColumns(sql) });
  }
  return {
    /** Skrivemåten WAL: de siste endringene kan ligge i en egen fil ved siden av. */
    wal: bytes[18] === 2,
    tables: [...schema.values()].map((t) => t.name),
    has: (name) => schema.has(name.toLowerCase()),
    rows(name) {
      const t = schema.get(name.toLowerCase());
      if (!t) return [];
      return readTree(t.root).map(({ rowNumber, values }) =>
        Object.fromEntries(t.names.map((n, i) => [n, i === t.rowid && values[i] == null ? rowNumber : values[i] ?? null])));
    },
  };
}
