// core/hitomezashi.js
// Hitomezashi, sashiko der hvert sting er én rute langt: hver linje i rutenettet er en rad med annethvert sting, og det
// eneste som velges, er om raden begynner med et sting (0) eller et mellomrom (1). Her kommer valgene fra bokstavene i et
// ord. Metoden med vokaler og konsonanter er den samme som i Urticas eget program UrticaOpenSashiko, så samme ord gir samme
// mønster begge steder. DOM-fri.

import { gcd } from './machine.js';

const PLAIN = { æ: 'a', ø: 'o', œ: 'o', ß: 's', ð: 'd', þ: 't', ł: 'l', đ: 'd', ı: 'i' };
const VOWELS = new Set([...'aeiouyæøœıаеёиоуыэюяєіїαεηιουω']);
const ALPHABET = 'abcdefghijklmnopqrstuvwxyzæøåäöü';

/** Bokstavene i ordet, uten mellomrom, tall og tegn. */
export const letters = (word) => [...String(word ?? '').normalize('NFC').toLowerCase()].filter((c) => /\p{L}/u.test(c));
const base = (c) => c.normalize('NFD')[0];
export const isVowel = (c) => VOWELS.has(c) || VOWELS.has(base(c));

/** Plassen i alfabetet fra 1. Tegn utenfor alfabetet bruker grunnbokstaven eller nummeret sitt. */
function place(c) {
  const i = ALPHABET.indexOf(c);
  if (i >= 0) return i + 1;
  const j = ALPHABET.indexOf(PLAIN[c] || base(c));
  return j >= 0 ? j + 1 : (c.codePointAt(0) % 31) + 1;
}

/**
 * Ordet som en rekke av 0 og 1.
 * code: 'vowels' (vokal 1, konsonant 0), 'alphabet' (annenhver bokstav i alfabetet) eller 'five' (fem tall for hver
 * bokstav, så to ulike ord aldri får samme rekke).
 */
export function wordBits(word, code = 'vowels') {
  const list = letters(word);
  if (code === 'five') return list.flatMap((c) => [16, 8, 4, 2, 1].map((b) => (place(c) & b ? 1 : 0)));
  return list.map((c) => (code === 'alphabet' ? place(c) % 2 : isVowel(c) ? 1 : 0));
}

const mod = (i, n) => ((i % n) + n) % n;
/** Hvor mange ruter det går før mønsteret gjentar seg nedover når radene har disse verdiene. */
export const period = (bits) => (2 * bits.length) / gcd(2, bits.length);

/**
 * Stingene i et felt på cols × rows ruter.
 * rowBits: starten for hver vannrette linje, colBits: for hver loddrette. Ordet leses fra midten av feltet.
 * mirror: ordet leses ut fra midten til begge sider, så mønsteret blir likt på begge sider (krever odde antall ruter).
 * @returns {{ across: (i, j) => boolean, down: (i, j) => boolean }}  sting fra (i, j) mot høyre, og nedover
 */
export function stitches({ cols, rows, rowBits, colBits, mirror = false }) {
  const [ci, cj] = [Math.floor(cols / 2), Math.floor(rows / 2)];
  const at = (bits, i, n, c) => bits[mirror ? mod(Math.abs(i - n / 2) - 0.5, bits.length) : mod(i - c, bits.length)];
  return {
    across: (i, j) => mod(i - ci + at(rowBits, j, rows, cj), 2) === 0,
    down: (i, j) => mod(j - cj + at(colBits, i, cols, ci), 2) === 0,
  };
}

/** Følger stingene fra ende til ende. Inne i feltet møtes nøyaktig ett vannrett og ett loddrett sting i hvert hjørne. */
export function threads({ cols, rows }, { across, down }) {
  const ends = new Map();
  const key = (i, j) => j * (cols + 1) + i;
  const add = (a, b) => {
    for (const [p, q] of [[a, b], [b, a]]) {
      const k = key(...p);
      if (!ends.has(k)) ends.set(k, []);
      ends.get(k).push(q);
    }
  };
  // Stingene som ligger i selve kanten av feltet, er ikke med
  for (let j = 1; j < rows; j++) for (let i = 0; i < cols; i++) if (across(i, j)) add([i, j], [i + 1, j]);
  for (let i = 1; i < cols; i++) for (let j = 0; j < rows; j++) if (down(i, j)) add([i, j], [i, j + 1]);
  const out = [];
  const walk = (start) => {
    const line = [start];
    let at = start;
    for (;;) {
      const next = ends.get(key(...at))?.pop();
      if (!next) break;
      const back = ends.get(key(...next));
      back.splice(back.findIndex((q) => q[0] === at[0] && q[1] === at[1]), 1);
      line.push(next);
      at = next;
    }
    return line;
  };
  const points = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) points.push([i, j]);
  for (const p of points) if (ends.get(key(...p))?.length === 1) out.push(walk(p));
  for (const p of points) if (ends.get(key(...p))?.length) out.push(walk(p));
  return out;
}

/** Annethvert felt, siden stingene alltid deler flaten i to farger. Hvert felt er en liste med ringer: omrisset og hullene. */
export function fields({ cols, rows }, { across, down }) {
  const color = [];
  for (let j = 0; j < rows; j++) {
    color.push([]);
    for (let i = 0; i < cols; i++) color[j].push(i ? color[j][i - 1] ^ (down(i, j) ? 1 : 0) : j ? color[j - 1][0] ^ (across(0, j) ? 1 : 0) : 0);
  }
  // Rutene som henger sammen, får samme nummer
  const part = color.map((r) => r.map(() => -1));
  let parts = 0;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    if (!color[j][i] || part[j][i] >= 0) continue;
    const todo = [[i, j]];
    part[j][i] = parts;
    while (todo.length) {
      const [x, y] = todo.pop();
      for (const [u, v] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (color[v]?.[u] && part[v][u] < 0) {
        part[v][u] = parts;
        todo.push([u, v]);
      }
    }
    parts++;
  }
  const on = (i, j) => i >= 0 && j >= 0 && i < cols && j < rows && color[j][i] === 1;
  // Kantene går med feltet på høyre side, så de danner lukkede ringer
  const next = new Map();
  const key = (i, j) => j * (cols + 1) + i;
  const edge = (a, b, n) => next.set(`${key(...a)}:${next.has(`${key(...a)}:0`) ? 1 : 0}`, [a, b, n]);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    if (!on(i, j)) continue;
    if (!on(i, j - 1)) edge([i, j], [i + 1, j], part[j][i]);
    if (!on(i + 1, j)) edge([i + 1, j], [i + 1, j + 1], part[j][i]);
    if (!on(i, j + 1)) edge([i + 1, j + 1], [i, j + 1], part[j][i]);
    if (!on(i - 1, j)) edge([i, j + 1], [i, j], part[j][i]);
  }
  const rings = Array.from({ length: parts }, () => []);
  for (const [k, [a, , n]] of next) {
    if (!next.has(k)) continue;
    const ring = [a];
    let at = a;
    for (;;) {
      const id = [`${key(...at)}:0`, `${key(...at)}:1`].find((q) => next.has(q));
      if (!id) break;
      at = next.get(id)[1];
      next.delete(id);
      ring.push(at);
    }
    rings[n].push(ring);
  }
  return rings;
}

/** Runder av hjørnene. r: hvor langt fra hjørnet buen begynner. keep(p): hjørnet skal stå. */
export function roundCorners(pl, r, keep = () => false) {
  if (r <= 0 || pl.length < 3) return pl;
  const closed = pl[0][0] === pl.at(-1)[0] && pl[0][1] === pl.at(-1)[1];
  const pts = closed ? pl.slice(0, -1) : pl;
  const n = pts.length;
  const out = [];
  for (let k = 0; k < n; k++) {
    const p = pts[k];
    const [a, b] = [pts[(k + n - 1) % n], pts[(k + 1) % n]];
    if ((!closed && (k === 0 || k === n - 1)) || keep(p)) {
      out.push(p);
      continue;
    }
    const toward = (q) => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const t = Math.min(r, l / 2) / l;
      return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    };
    const [s, e] = [toward(a), toward(b)];
    if (Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) < 1e-9) out.push(p);
    // En kvart sirkel, siden hjørnene er rette vinkler
    else {
      const c = [s[0] + e[0] - p[0], s[1] + e[1] - p[1]];
      const steps = 6;
      for (let m = 0; m <= steps; m++) {
        const w = (m / steps) * (Math.PI / 2);
        out.push([c[0] + (s[0] - c[0]) * Math.cos(w) + (e[0] - c[0]) * Math.sin(w), c[1] + (s[1] - c[1]) * Math.cos(w) + (e[1] - c[1]) * Math.sin(w)]);
      }
    }
  }
  if (closed) out.push([...out[0]]);
  return out;
}
