// tools/offline-unpack.js
// Pakker ut programmet når offline-filen åpnes. Legges inn i HTML-filen av tools/build-offline.mjs.
// Skriptene ligger som rå deflate (RFC 1951) i base64. Utpakkingen skjer ferdig før siden går videre, så
// rekkefølgen ved start er den samme som når skriptene ligger åpent i filen, og den virker også i nettlesere
// uten DecompressionStream. Teksten som kjøres, må ha hashen sin i innholdsregelen (tools/csp.mjs).

/** Pakker ut rå deflate. `size` er lengden på det ferdige innholdet i byte. */
export function inflateRaw(src, size) {
  const out = new Uint8Array(size);
  let at = 0, pos = 0, hold = 0, have = 0;
  const need = (n) => { while (have < n) { hold |= src[pos++] << have; have += 8; } };
  const bits = (n) => {
    if (!n) return 0;
    need(n);
    const v = hold & ((1 << n) - 1);
    hold >>>= n;
    have -= n;
    return v;
  };
  // Oppslag på de 15 neste bitene: symbol << 4 | kodelengde
  const table = (lens) => {
    const count = new Uint16Array(16), next = new Uint16Array(16), t = new Uint16Array(32768);
    for (const l of lens) count[l]++;
    count[0] = 0;
    for (let i = 1, code = 0; i < 16; i++) next[i] = code = (code + count[i - 1]) << 1;
    lens.forEach((l, sym) => {
      if (!l) return;
      let c = next[l]++, r = 0;
      for (let i = 0; i < l; i++, c >>= 1) r = (r << 1) | (c & 1);
      for (; r < 32768; r += 1 << l) t[r] = (sym << 4) | l;
    });
    return t;
  };
  const symbol = (t) => {
    while (have < 15) { hold |= (src[pos++] | 0) << have; have += 8; }
    const e = t[hold & 32767];
    // Avkuttet eller skadet: stopp, ellers ville løkken gått i ring
    if (!(e & 15) || pos > src.length + 4 || at > size) throw new Error('Skadet fil');
    hold >>>= e & 15;
    have -= e & 15;
    return e >> 4;
  };
  const lenBase = [], lenExtra = [], distBase = [], distExtra = [];
  for (let i = 0, b = 3; i < 28; i++) { lenBase[i] = b; b += 1 << (lenExtra[i] = i < 8 ? 0 : (i >> 2) - 1); }
  lenBase[28] = 258;
  lenExtra[28] = 0;
  for (let i = 0, b = 1; i < 30; i++) { distBase[i] = b; b += 1 << (distExtra[i] = i < 4 ? 0 : (i >> 1) - 1); }
  const ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  for (let last = 0; !last;) {
    last = bits(1);
    const type = bits(2);
    if (type === 3) throw new Error('Skadet fil');
    if (type === 0) {
      bits(have & 7);
      const n = bits(16);
      bits(16);
      while (have) { pos--; have -= 8; }
      hold = 0;
      out.set(src.subarray(pos, pos + n), at);
      pos += n;
      at += n;
      continue;
    }
    let lit, dist;
    if (type === 1) {
      lit = table(Array.from({ length: 288 }, (_, i) => (i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)));
      dist = table(new Array(30).fill(5));
    } else {
      const nLit = bits(5) + 257, nDist = bits(5) + 1, nCode = bits(4) + 4, lens = new Array(19).fill(0);
      for (let i = 0; i < nCode; i++) lens[ORDER[i]] = bits(3);
      const codes = table(lens), all = [];
      while (all.length < nLit + nDist) {
        const s = symbol(codes);
        if (s < 16) all.push(s);
        else for (let v = s === 16 ? all[all.length - 1] : 0, n = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); n; n--) all.push(v);
      }
      lit = table(all.slice(0, nLit));
      dist = table(all.slice(nLit));
    }
    for (;;) {
      const s = symbol(lit);
      if (s < 256) { out[at++] = s; continue; }
      if (s === 256) break;
      let n = lenBase[s - 257] + bits(lenExtra[s - 257]);
      const d = symbol(dist);
      let from = at - distBase[d] - bits(distExtra[d]);
      if (!(from >= 0)) throw new Error('Skadet fil');
      while (n--) out[at++] = out[from++];
    }
  }
  if (at !== size) throw new Error('Skadet fil');
  return out;
}

/** Innholdet i en pakket blokk (<script type="application/x-deflate" id="…" data-size="…">). */
export function unpackBlock(id) {
  const el = document.getElementById(id);
  const packed = atob(el.textContent);
  const src = new Uint8Array(packed.length);
  for (let i = 0; i < src.length; i++) src[i] = packed.charCodeAt(i);
  el.remove();
  return inflateRaw(src, +el.dataset.size);
}

/** Kjører utpakket kode med en gang, som om skriptet sto åpent i filen. */
export function runUnpacked(bytes) {
  const s = document.createElement('script');
  s.textContent = new TextDecoder().decode(bytes);
  document.head.append(s);
  s.remove();
}
