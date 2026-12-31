// core/minimalSurfaces.js
// Minimalflater som trekantnett: flatene som er gitt ved en likning (gyroiden, Schwarz, Scherk), finnes med
// marsjerende tetraedere, og resten (katenoide, helikoide, Enneper) regnes ut punkt for punkt. DOM-fri.

const { sin, cos, sinh, cosh, PI } = Math;

/** Likningene: f = 0 på flaten. half: halve boksen i hver retning, for ett sett med hull. */
const IMPLICIT = {
  gyroid: { f: (x, y, z) => sin(x) * cos(y) + sin(y) * cos(z) + sin(z) * cos(x), half: [PI, PI, PI] },
  schwarzP: { f: (x, y, z) => cos(x) + cos(y) + cos(z), half: [PI, PI, PI] },
  schwarzD: { f: (x, y, z) => cos(x) * cos(y) * cos(z) - sin(x) * sin(y) * sin(z), half: [PI, PI, PI] },
  neovius: { f: (x, y, z) => 3 * (cos(x) + cos(y) + cos(z)) + 4 * cos(x) * cos(y) * cos(z), half: [PI, PI, PI] },
  scherk: { f: (x, y, z) => Math.exp(z / 2) * cos(x) - Math.exp(-z / 2) * cos(y), half: [PI * 0.75, PI * 0.75, 2.6], flat: true },
  tower: { f: (x, y, z) => sin(z) - sinh(x) * sinh(y), half: [2.6, 2.6, PI], tall: true },
};
export const isImplicit = (kind) => !!IMPLICIT[kind];

// Kuben deles i seks tetraedere rundt den ene romdiagonalen, så naboene deler kanter
const CUBE = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
const TETS = [[0, 5, 1, 6], [0, 1, 2, 6], [0, 2, 3, 6], [0, 3, 7, 6], [0, 7, 4, 6], [0, 4, 5, 6]];

/**
 * @returns {{ P: number[][], N: number[][], T: number[][], uv?: number[][] }}  punkter, normaler, trekanter og u/v
 */
export function minimalSurface(kind, { cells = 1, detail = 40, cut = 'cube', blendDeg = 90, petals = 2, spread = 1 } = {}) {
  return IMPLICIT[kind] ? fromEquation(IMPLICIT[kind], cells, detail, cut) : fromFormula(kind, detail, { blendDeg, petals, spread });
}

function fromEquation({ f, half, flat, tall }, cells, detail, cut) {
  const reach = half.map((h, k) => (flat && k === 2) || (tall && k < 2) ? h : h * cells);
  const longest = Math.max(...reach);
  const total = Math.min(130, Math.round(detail * Math.sqrt(cells)));
  const n = reach.map((r) => Math.max(8, Math.round((total * r) / longest)));
  const [nx, ny, nz] = n;
  const at = (i, k) => -reach[k] + (2 * reach[k] * i) / n[k];
  const id = (i, j, k) => (k * (ny + 1) + j) * (nx + 1) + i;
  const F = new Float64Array((nx + 1) * (ny + 1) * (nz + 1));
  // Et bitte lite tillegg, så ingen hjørner ligger nøyaktig på flaten
  for (let k = 0; k <= nz; k++) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) F[id(i, j, k)] = f(at(i, 0), at(j, 1), at(k, 2)) + 1.3e-7;
  const grad = ([x, y, z]) => { const h = 1e-4; return [(f(x + h, y, z) - f(x - h, y, z)) / (2 * h), (f(x, y + h, z) - f(x, y - h, z)) / (2 * h), (f(x, y, z + h) - f(x, y, z - h)) / (2 * h)]; };
  const P = [];
  const T = [];
  const made = new Map();
  const size = F.length;
  const spot = (a, b, A, B) => {
    const key = a < b ? a * size + b : b * size + a;
    if (made.has(key)) return made.get(key);
    const t = F[a] / (F[a] - F[b]);
    const p = [0, 1, 2].map((k) => A[k] + (B[k] - A[k]) * t);
    // Dra punktet helt inn til flaten, men la det bli på boksens side når det ligger der
    for (let r = 0; r < 3; r++) {
      const v = f(...p);
      const g = grad(p).map((c, k) => (Math.abs(Math.abs(p[k]) - reach[k]) < 1e-9 ? 0 : c));
      const L = g[0] ** 2 + g[1] ** 2 + g[2] ** 2;
      if (L < 1e-4) break;
      const step = Math.min(1, (0.6 * longest) / total / (Math.abs(v) / Math.sqrt(L) + 1e-12));
      for (let k = 0; k < 3; k++) p[k] = Math.max(-reach[k], Math.min(reach[k], p[k] - (g[k] * v * step) / L));
    }
    P.push(p);
    made.set(key, P.length - 1);
    return P.length - 1;
  };
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const ids = CUBE.map(([a, b, c]) => id(i + a, j + b, k + c));
    const s = ids.map((q) => F[q] > 0);
    if (s.every((v) => v === s[0])) continue;
    const pos = CUBE.map(([a, b, c]) => [at(i + a, 0), at(j + b, 1), at(k + c, 2)]);
    for (const t of TETS) {
      const up = t.filter((c) => s[c]);
      const low = t.filter((c) => !s[c]);
      if (!up.length || !low.length) continue;
      const e = (a, b) => spot(ids[a], ids[b], pos[a], pos[b]);
      if (up.length === 1) T.push(low.map((c) => e(up[0], c)));
      else if (low.length === 1) T.push(up.map((c) => e(low[0], c)));
      else {
        const [a, b, c, d] = [e(up[0], low[0]), e(up[0], low[1]), e(up[1], low[1]), e(up[1], low[0])];
        T.push([a, b, c], [a, c, d]);
      }
    }
  }
  let mesh = { P, T: T.filter(([a, b, c]) => a !== b && b !== c && a !== c) };
  if (cut === 'ball') mesh = clipMesh(mesh, (p) => Math.min(...reach) ** 2 - p[0] ** 2 - p[1] ** 2 - p[2] ** 2);
  mesh.N = mesh.P.map((p) => { const g = grad(p); const L = Math.hypot(...g) || 1; return g.map((c) => c / L); });
  return mesh;
}

/** Beholder delen av nettet der inside(p) er over 0. */
function clipMesh({ P, T }, inside) {
  const D = P.map(inside);
  const out = P.map((p) => p);
  const made = new Map();
  const spot = (a, b) => {
    const key = a < b ? `${a},${b}` : `${b},${a}`;
    if (!made.has(key)) {
      const t = D[a] / (D[a] - D[b]);
      out.push(P[a].map((c, k) => c + (P[b][k] - c) * t));
      made.set(key, out.length - 1);
    }
    return made.get(key);
  };
  const tris = [];
  for (const t of T) {
    const poly = [];
    t.forEach((a, k) => {
      const b = t[(k + 1) % 3];
      if (D[a] >= 0) poly.push(a);
      if (D[a] >= 0 !== D[b] >= 0) poly.push(spot(a, b));
    });
    for (let k = 1; k + 1 < poly.length; k++) tris.push([poly[0], poly[k], poly[k + 1]]);
  }
  return { P: out, T: tris };
}

function fromFormula(kind, detail, { blendDeg, petals, spread }) {
  let point;
  let wrap = false; // går rundt i u
  if (kind === 'enneper') {
    // Weierstrass-formelen med g = zⁿ gir n + 1 blader opp og like mange ned
    const n = Math.max(1, Math.round(petals) - 1);
    const m = 2 * n + 1;
    wrap = true;
    point = (u, v) => {
      const a = u * 2 * PI;
      const r = v * (0.75 + 0.75 * spread) * (n === 1 ? 1 : 0.86);
      return [r * cos(a) - (r ** m / m) * cos(m * a), -r * sin(a) - (r ** m / m) * sin(m * a), (2 / (n + 1)) * r ** (n + 1) * cos((n + 1) * a)];
    };
  } else {
    // Katenoiden og helikoiden er samme flate, bøyd uten å strekkes
    const t = (kind === 'catenoid' ? 90 : kind === 'helicoid' ? 0 : blendDeg) * (PI / 180);
    const turns = kind === 'helicoid' ? 1 + spread : 1;
    const h = 0.7 + 0.8 * (kind === 'helicoid' ? 0.6 : spread);
    wrap = Math.abs(cos(t)) < 1e-9;
    point = (u, v) => {
      const a = (u - 0.5) * 2 * PI * turns;
      const s = (v * 2 - 1) * h;
      return [cos(t) * sinh(s) * sin(a) + sin(t) * cosh(s) * cos(a), -cos(t) * sinh(s) * cos(a) + sin(t) * cosh(s) * sin(a), a * cos(t) + s * sin(t)];
    };
  }
  const nu = detail * 4;
  const nv = detail * 2;
  const P = [];
  const uv = [];
  const N = [];
  const tip = kind === 'enneper';
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const [u, v] = [i / nu, j / nv];
    P.push(point(wrap && i === nu ? 0 : u, v));
    uv.push([u, v]);
    const e = 1e-4;
    const q = Math.max(v, tip ? 0.01 : 0);
    const A = point(u + e, q).map((c, k) => c - point(u - e, q)[k]);
    const B = point(u, q + e).map((c, k) => c - point(u, q - e)[k]);
    const x = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]];
    const L = Math.hypot(...x) || 1;
    N.push(x.map((c) => c / L));
  }
  const T = [];
  const id = (i, j) => j * (nu + 1) + i;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) T.push([id(i, j), id(i + 1, j), id(i + 1, j + 1)], [id(i, j), id(i + 1, j + 1), id(i, j + 1)]);
  return { P, N, T, uv, wrap, tip };
}

/**
 * Linjene på nettet der verdien S (ett tall for hvert punkt) er lik hvert av nivåene, bundet sammen.
 * Gir [{ level, points: [[a, b, t]] }]: punktet ligger t av veien fra hjørne a til hjørne b.
 */
export function meshLevels(T, S, levels) {
  const sorted = [...levels].sort((a, b) => a - b);
  const size = S.length;
  const byLevel = sorted.map(() => ({ list: [], ends: new Map() }));
  const spot = (a, b, L) => (a < b ? [a, b, (L - S[a]) / (S[b] - S[a])] : [b, a, (L - S[b]) / (S[a] - S[b])]);
  for (const [a, b, c] of T) {
    const lo = Math.min(S[a], S[b], S[c]);
    const hi = Math.max(S[a], S[b], S[c]);
    let i = 0;
    let j = sorted.length;
    while (i < j) { const m = (i + j) >> 1; if (sorted[m] <= lo) i = m + 1; else j = m; }
    for (; i < sorted.length && sorted[i] < hi; i++) {
      const L = sorted[i];
      const cuts = [];
      for (const [p, q] of [[a, b], [b, c], [c, a]]) if (S[p] < L !== S[q] < L) cuts.push(spot(p, q, L));
      if (cuts.length !== 2) continue;
      const { list, ends } = byLevel[i];
      const n = list.length;
      list.push(cuts);
      for (const e of cuts) { const k = e[0] * size + e[1]; if (ends.has(k)) ends.get(k).push(n); else ends.set(k, [n]); }
    }
  }
  const out = [];
  byLevel.forEach(({ list, ends }, i) => {
    const used = new Uint8Array(list.length);
    const key = (e) => e[0] * size + e[1];
    const follow = (line, e) => {
      for (;;) {
        const n = ends.get(key(e)).find((m) => !used[m]);
        if (n === undefined) return;
        used[n] = 1;
        e = key(list[n][0]) === key(e) ? list[n][1] : list[n][0];
        line.push(e);
      }
    };
    for (let n = 0; n < list.length; n++) {
      if (used[n]) continue;
      used[n] = 1;
      const line = [list[n][0], list[n][1]];
      follow(line, line[1]);
      line.reverse();
      follow(line, line[line.length - 1]);
      out.push({ level: sorted[i], points: line });
    }
  });
  return out;
}

/** Kantene av nettet (der flaten slutter), bundet sammen til linjer av hjørnenumre. */
export function meshBorder(T, same = (i) => i) {
  const count = new Map();
  for (const t of T) for (let k = 0; k < 3; k++) {
    const [a, b] = [same(t[k]), same(t[(k + 1) % 3])];
    if (a === b) continue;
    const key = a < b ? `${a},${b}` : `${b},${a}`;
    count.set(key, (count.get(key) || 0) + 1);
  }
  const next = new Map();
  for (const [k, n] of count) {
    if (n !== 1) continue;
    const [a, b] = k.split(',').map(Number);
    for (const [p, q] of [[a, b], [b, a]]) { if (!next.has(p)) next.set(p, new Set()); next.get(p).add(q); }
  }
  const out = [];
  const step = (line) => {
    for (;;) {
      const a = line[line.length - 1];
      const q = next.get(a)?.values().next().value;
      if (q === undefined) return line;
      next.get(a).delete(q);
      next.get(q).delete(a);
      line.push(q);
    }
  };
  for (const a of next.keys()) while (next.get(a).size) out.push(step(step([a]).reverse()));
  return out;
}
