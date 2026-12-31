// core/wallpaperGroups.js
// De 17 måtene et motiv kan gjentas på over en flate (de plane krystallgruppene, eller «tapetgruppene»). For hver av dem står
// flyttingene som lager alle motivene i én rute av gitteret, og grunnfeltet: den minste biten som resten bygges av.
// Flyttingene er de «generelle posisjonene» i International Tables for Crystallography, bind A. DOM-fri.

const H = 1 / 2;
const T = 1 / 3;
const Q = 1 / 4;

// En flytting er [a, b, c, d, x, y]: (u, v) → (a·u + b·v + x, c·u + d·v + y), i ruter langs de to retningene i gitteret
const I = [1, 0, 0, 1, 0, 0];
const move = (m, x, y) => [m[0], m[1], m[2], m[3], m[4] + x, m[5] + y];
const HALF = [-1, 0, 0, -1, 0, 0];
const MX = [-1, 0, 0, 1, 0, 0]; // speiler sidelengs
const MY = [1, 0, 0, -1, 0, 0]; // speiler opp og ned
const R4 = [0, -1, 1, 0, 0, 0];
const R4B = [0, 1, -1, 0, 0, 0];
const D1 = [0, 1, 1, 0, 0, 0];
const D2 = [0, -1, -1, 0, 0, 0];
// Sekskantet gitter, med 120 grader mellom retningene
const R3 = [0, -1, 1, -1, 0, 0];
const R3B = [-1, 1, -1, 0, 0, 0];
const neg = (m) => m.map((v) => (v === 0 ? 0 : -v));
const M1 = [[0, -1, -1, 0, 0, 0], [-1, 1, 0, 1, 0, 0], [1, 0, 1, -1, 0, 0]];
const M2 = M1.map(neg);
const turns3 = [I, R3, R3B];
const turns6 = [...turns3, ...turns3.map(neg)];

const box = (w, h) => [[0, 0], [w, 0], [w, h], [0, h]];

/** lattice: free (vinkel og høyde velges), rect (høyden velges), square, hex. ops: flyttingene. field: hjørnene i grunnfeltet. */
export const WALLPAPER = {
  p1: { lattice: 'free', ops: [I], field: box(1, 1) },
  p2: { lattice: 'free', ops: [I, HALF], field: box(H, 1) },
  pm: { lattice: 'rect', ops: [I, MX], field: box(H, 1) },
  pg: { lattice: 'rect', ops: [I, move(MX, 0, H)], field: box(H, 1) },
  cm: { lattice: 'rect', ops: [I, MX, move(I, H, H), move(MX, H, H)], field: box(H, H) },
  pmm: { lattice: 'rect', ops: [I, HALF, MX, MY], field: box(H, H) },
  pmg: { lattice: 'rect', ops: [I, HALF, move(MX, H, 0), move(MY, H, 0)], field: [[-Q, 0], [Q, 0], [Q, H], [-Q, H]] },
  pgg: { lattice: 'rect', ops: [I, HALF, move(MX, H, H), move(MY, H, H)], field: box(H, H) },
  cmm: { lattice: 'rect', ops: [I, HALF, MX, MY].flatMap((m) => [m, move(m, H, H)]), field: box(Q, H) },
  p4: { lattice: 'square', ops: [I, HALF, R4, R4B], field: box(H, H) },
  p4m: { lattice: 'square', ops: [I, HALF, R4, R4B, MX, MY, D1, D2], field: [[0, 0], [H, H], [0, H]] },
  p4g: { lattice: 'square', ops: [I, HALF, R4, R4B, ...[MX, MY, D1, D2].map((m) => move(m, H, H))], field: [[0, 0], [H, 0], [0, H]] },
  p3: { lattice: 'hex', ops: turns3, field: [[0, 0], [H, 0], [2 * T, T], [T, 2 * T], [0, H]] },
  p3m1: { lattice: 'hex', ops: [...turns3, ...M1], field: [[0, 0], [2 * T, T], [T, 2 * T]] },
  p31m: { lattice: 'hex', ops: [...turns3, ...M2], field: [[0, 0], [H, 0], [2 * T, T], [H, H]] },
  p6: { lattice: 'hex', ops: turns6, field: [[0, 0], [H, 0], [2 * T, T], [H, H]] },
  p6m: { lattice: 'hex', ops: [...turns6, ...M1, ...M2], field: [[0, 0], [H, 0], [2 * T, T]] },
};

export const mirrored = (m) => m[0] * m[3] - m[1] * m[2] < 0;
export const applyMove = (m, [u, v]) => [m[0] * u + m[1] * v + m[4], m[2] * u + m[3] * v + m[5]];

/** De to retningene i gitteret i mm. */
export function latticeVectors(kind, cell, { ratio = 1, angleDeg = 90 } = {}) {
  if (kind === 'hex') return [[cell, 0], [-cell / 2, (cell * Math.sqrt(3)) / 2]];
  if (kind === 'square') return [[cell, 0], [0, cell]];
  const a = kind === 'free' ? (angleDeg * Math.PI) / 180 : Math.PI / 2;
  return [[cell, 0], [cell * ratio * Math.cos(a), cell * ratio * Math.sin(a)]];
}

/** Hvor stort et motiv kan være i grunnfeltet, og hvor det da skal stå. poly: hjørnene, pts: motivet rundt (0, 0). */
export function bestFit(poly, pts) {
  const cx = poly.reduce((s, q) => s + q[0], 0) / poly.length;
  const cy = poly.reduce((s, q) => s + q[1], 0) / poly.length;
  // For hver kant: retningen innover, og hvor langt motivet stikker ut mot den
  const sides = poly.map((a, i) => {
    const b = poly[(i + 1) % poly.length];
    let n = [-(b[1] - a[1]), b[0] - a[0]];
    const l = Math.hypot(...n);
    n = [n[0] / l, n[1] / l];
    if ((cx - a[0]) * n[0] + (cy - a[1]) * n[1] < 0) n = [-n[0], -n[1]];
    return { a, n, reach: Math.max(1e-6, ...pts.map(([x, y]) => -(x * n[0] + y * n[1]))) };
  });
  const room = ([x, y]) => Math.min(...sides.map(({ a, n, reach }) => ((x - a[0]) * n[0] + (y - a[1]) * n[1]) / reach));
  let best = [[cx, cy], room([cx, cy])];
  // Leter rundt det beste stedet med kortere og kortere steg
  let step = Math.max(...poly.map((q) => Math.hypot(q[0] - cx, q[1] - cy))) / 3;
  for (let k = 0; k < 40; k++) {
    const around = Array.from({ length: 12 }, (_, i) => [best[0][0] + step * Math.cos((i / 12) * 2 * Math.PI), best[0][1] + step * Math.sin((i / 12) * 2 * Math.PI)]);
    const next = around.map((q) => [q, room(q)]).reduce((m, q) => (q[1] > m[1] ? q : m), best);
    if (next === best) step *= 0.6;
    best = next;
  }
  return { at: best[0], scale: Math.max(0, best[1]) };
}

/** Klipper en strek mot et felt med rette kanter uten hakk (konvekst). */
export function clipToField(pl, poly) {
  const cx = poly.reduce((s, q) => s + q[0], 0) / poly.length;
  const cy = poly.reduce((s, q) => s + q[1], 0) / poly.length;
  const sides = poly.map((a, i) => {
    const b = poly[(i + 1) % poly.length];
    const n = [-(b[1] - a[1]), b[0] - a[0]];
    return (cx - a[0]) * n[0] + (cy - a[1]) * n[1] < 0 ? { a, n: [-n[0], -n[1]] } : { a, n };
  });
  const out = [];
  let cur = null;
  for (let i = 1; i < pl.length; i++) {
    const [p, q] = [pl[i - 1], pl[i]];
    let [t0, t1] = [0, 1];
    for (const { a, n } of sides) {
      const u = (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1];
      const v = (q[0] - a[0]) * n[0] + (q[1] - a[1]) * n[1];
      if (u < 0 && v < 0) t1 = -1;
      else if (u < 0) t0 = Math.max(t0, u / (u - v));
      else if (v < 0) t1 = Math.min(t1, u / (u - v));
    }
    if (t1 <= t0) {
      cur = null;
      continue;
    }
    const at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    if (!cur || t0 > 0) out.push((cur = [at(t0)]));
    cur.push(at(t1));
    if (t1 < 1) cur = null;
  }
  return out;
}
