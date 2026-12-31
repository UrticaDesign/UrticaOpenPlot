// core/polytopes4.js
// Regelmessige legemer i fire dimensjoner: hjørner [x, y, z, w] på en kule med radius 1, og kantene mellom
// dem. I tillegg Clifford-torusen og Hopf-ringene, som er sirkler på den samme kulen. DOM-fri.

import { TAU } from './machine.js';

const dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 + (a[3] - b[3]) ** 2;
const unit = (v) => { const n = Math.hypot(...v); return v.map((c) => c / n); };

/** Kantene i et regelmessig legeme går mellom hjørnene som ligger nærmest hverandre. */
function nearestEdges(V) {
  let least = Infinity;
  for (let j = 1; j < V.length; j++) least = Math.min(least, dist2(V[0], V[j]));
  const E = [];
  for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) if (dist2(V[i], V[j]) < least * 1.0001) E.push([i, j]);
  return E;
}
const signs = (v) => v.reduce((list, c) => list.flatMap((l) => (c ? [[...l, c], [...l, -c]] : [[...l, 0]])), [[]]);
function evenOrders(v) {
  const out = [];
  const walk = (left, taken) => {
    if (!left.length) {
      let swaps = 0;
      for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (taken[i] > taken[j]) swaps++;
      if (swaps % 2 === 0) out.push(taken.map((i) => v[i]));
      return;
    }
    left.forEach((i, k) => walk(left.filter((_, m) => m !== k), [...taken, i]));
  };
  walk([0, 1, 2, 3], []);
  return out;
}

const cell600 = () => {
  const phi = (1 + Math.sqrt(5)) / 2;
  return [...signs([0.5, 0.5, 0.5, 0.5]), ...[0, 1, 2, 3].flatMap((i) => [1, -1].map((s) => [0, 1, 2, 3].map((k) => (k === i ? s : 0)))), ...evenOrders([phi / 2, 0.5, 0.5 / phi, 0]).flatMap(signs)];
};
/** Snur formen så midten av en av bitene den er bygget av, peker rett inn i den fjerde retningen. */
function cellFirst(V, c) {
  const u = unit(c);
  const n = [u[0], u[1], u[2], u[3] - 1];
  const L = n.reduce((s, v) => s + v * v, 0);
  return L < 1e-12 ? V : V.map((q) => { const d = (2 * q.reduce((s, v, k) => s + v * n[k], 0)) / L; return q.map((v, k) => v - d * n[k]); });
}
/** 120-cellen er den motsatte av 600-cellen: ett hjørne midt i hver av de 600 pyramidene. */
function cell120() {
  const V = cell600();
  const near = V.map(() => new Set());
  for (const [i, j] of nearestEdges(V)) near[i].add(j);
  const out = [];
  near.forEach((A, i) => { for (const j of A) for (const k of near[j]) if (A.has(k)) for (const l of near[k]) if (A.has(l) && near[j].has(l)) out.push(unit([0, 1, 2, 3].map((c) => V[i][c] + V[j][c] + V[k][c] + V[l][c]))); });
  return out;
}

const VERTICES = {
  cell5: () => { const s = Math.sqrt(5) / 4; return [[s, s, s, 0.25], [s, -s, -s, 0.25], [-s, s, -s, 0.25], [-s, -s, s, 0.25], [0, 0, 0, -1]]; },
  cell8: () => signs([0.5, 0.5, 0.5, 0.5]),
  cell16: () => cellFirst([0, 1, 2, 3].flatMap((i) => [1, -1].map((s) => [0, 1, 2, 3].map((k) => (k === i ? s : 0)))), [1, 1, 1, 1]),
  cell24: () => [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]].flatMap(([i, j]) => [1, -1].flatMap((s) => [1, -1].map((t) => [0, 1, 2, 3].map((k) => (k === i ? s : k === j ? t : 0) * Math.SQRT1_2)))),
  cell120,
  cell600: () => cellFirst(cell600(), cell120()[0]),
};
const cache = new Map();

/**
 * Formen som { vertices, edges: [[i, j]], curves: [punkter] }.
 * @param {string} kind  cell5, cell8, cell16, cell24, cell120, cell600, duoprism, clifford eller hopf
 * @param {object} o     a og b: kanter eller ringer i hver retning (duoprism og clifford), rings og perRing (hopf)
 */
export function shape4(kind, { a = 6, b = 6, rings = 4, perRing = 16 } = {}) {
  if (VERTICES[kind]) {
    if (!cache.has(kind)) { const vertices = VERTICES[kind](); cache.set(kind, { vertices, edges: nearestEdges(vertices), curves: [] }); }
    return cache.get(kind);
  }
  const r = Math.SQRT1_2;
  const spot = (s, t) => [r * Math.cos(s), r * Math.sin(s), r * Math.cos(t), r * Math.sin(t)];
  if (kind === 'duoprism') {
    const vertices = [];
    const edges = [];
    for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) {
      vertices.push(spot((TAU * i) / a, (TAU * j) / b));
      edges.push([i * b + j, ((i + 1) % a) * b + j], [i * b + j, i * b + ((j + 1) % b)]);
    }
    return { vertices, edges, curves: [] };
  }
  const N = 240;
  const loop = (f) => Array.from({ length: N + 1 }, (_, k) => f((TAU * (k % N)) / N));
  const curves = [];
  const groups = []; // hvilken rekke hver ring hører til
  if (kind === 'clifford') {
    for (let i = 0; i < a; i++) curves.push(loop((t) => spot((TAU * i) / a, t)));
    groups.push(...curves.map(() => 0));
    for (let j = 0; j < b; j++) { curves.push(loop((t) => spot(t, (TAU * j) / b))); groups.push(1); }
  } else {
    // Hopf: ett punkt på en vanlig kule for hver ring, og alle ringene henger i hverandre
    for (let i = 0; i < rings; i++) {
      const lat = Math.PI * 0.3 * ((i + 1) / rings);
      for (let j = 0; j < perRing; j++) {
        const lon = (TAU * j) / perRing;
        groups.push(i);
        curves.push(loop((t) => [Math.cos(lat) * Math.cos(t), Math.cos(lat) * Math.sin(t), Math.sin(lat) * Math.cos(t + lon), Math.sin(lat) * Math.sin(t + lon)]));
      }
    }
  }
  return { vertices: [], edges: [], curves, groups };
}
