// core/hatTiles.js
// «Hatten»: én flis som dekker planet uten at mønsteret noen gang gjentar seg (Smith, Myers, Kaplan og
// Goodman-Strauss, 2023). Fire metafliser (H, T, P og F) bygges større og større etter reglene i artikkelen.
// Byggereglene følger hatviz av Craig S. Kaplan (BSD-3-Clause, se LICENSES/hatviz-BSD-3-Clause.txt). DOM-fri.

const H3 = Math.sqrt(3) / 2;
// Affine bevegelser: [a, b, c, d, e, f] = x' = ax + by + c, y' = dx + ey + f
const ID = [1, 0, 0, 0, 1, 0];
const mul = (A, B) => [
  A[0] * B[0] + A[1] * B[3], A[0] * B[1] + A[1] * B[4], A[0] * B[2] + A[1] * B[5] + A[2],
  A[3] * B[0] + A[4] * B[3], A[3] * B[1] + A[4] * B[4], A[3] * B[2] + A[4] * B[5] + A[5],
];
const inv = (T) => {
  const d = T[0] * T[4] - T[1] * T[3];
  return [T[4] / d, -T[1] / d, (T[1] * T[5] - T[2] * T[4]) / d, -T[3] / d, T[0] / d, (T[2] * T[3] - T[0] * T[5]) / d];
};
const at = (T, [x, y]) => [T[0] * x + T[1] * y + T[2], T[3] * x + T[4] * y + T[5]];
const shift = (x, y) => [1, 0, x, 0, 1, y];
const rot = (a) => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0];
const plus = (p, q) => [p[0] + q[0], p[1] + q[1]];
const minus = (p, q) => [p[0] - q[0], p[1] - q[1]];
const about = (p, a) => mul(shift(p[0], p[1]), mul(rot(a), shift(-p[0], -p[1])));
/** Bevegelsen som legger enhetslinjen på p–q. */
const onSegment = (p, q) => [q[0] - p[0], p[1] - q[1], p[0], q[1] - p[1], q[0] - p[0], p[1]];
const match = (p1, q1, p2, q2) => mul(onSegment(p2, q2), inv(onSegment(p1, q1)));
function cross(p1, q1, p2, q2) {
  const d = (q2[1] - p2[1]) * (q1[0] - p1[0]) - (q2[0] - p2[0]) * (q1[1] - p1[1]);
  const u = ((q2[0] - p2[0]) * (p1[1] - p2[1]) - (q2[1] - p2[1]) * (p1[0] - p2[0])) / d;
  return [p1[0] + u * (q1[0] - p1[0]), p1[1] + u * (q1[1] - p1[1])];
}
const hex = (x, y) => [x + 0.5 * y, H3 * y];

/** Omrisset av hatten: 13 hjørner. */
export const HAT = [hex(0, 0), hex(-1, -1), hex(0, -2), hex(2, -2), hex(2, -1), hex(4, -2), hex(5, -1), hex(4, 0), hex(3, 0), hex(2, 2), hex(0, 3), hex(0, 2), hex(-1, 2)];

const leaf = (family) => ({ family, outline: HAT, children: [] });

function firstShapes() {
  const Ho = [[0, 0], [4, 0], [4.5, H3], [2.5, 5 * H3], [1.5, 5 * H3], [-0.5, H3]];
  const hat = leaf('H');
  const H = { outline: Ho, width: 2, children: [
    { T: match(HAT[5], HAT[7], Ho[5], Ho[0]), shape: hat },
    { T: match(HAT[9], HAT[11], Ho[1], Ho[2]), shape: hat },
    { T: match(HAT[5], HAT[7], Ho[3], Ho[4]), shape: hat },
    { T: mul(shift(2.5, H3), mul([-0.5, -H3, 0, H3, -0.5, 0], [0.5, 0, 0, 0, -0.5, 0])), shape: leaf('H1') },
  ] };
  const T = { outline: [[0, 0], [3, 0], [1.5, 3 * H3]], width: 2, children: [{ T: [0.5, 0, 0.5, 0, 0.5, H3], shape: leaf('T') }] };
  const pair = (family) => [
    { T: [0.5, 0, 1.5, 0, 0.5, H3], shape: leaf(family) },
    { T: mul(shift(0, 2 * H3), mul([0.5, H3, 0, -H3, 0.5, 0], [0.5, 0, 0, 0, 0.5, 0])), shape: leaf(family) },
  ];
  const P = { outline: [[0, 0], [4, 0], [3, 2 * H3], [-1, 2 * H3]], width: 1, children: pair('P') };
  const F = { outline: [[0, 0], [3, 0], [3.5, H3], [3, 2 * H3], [-1, 2 * H3]], width: 1, children: pair('F') };
  return { H, T, P, F };
}

// Hver regel legger én metaflis inntil dem som alt ligger der
const RULES = [
  ['H'], [0, 0, 'P', 2], [1, 0, 'H', 2], [2, 0, 'P', 2], [3, 0, 'H', 2], [4, 4, 'P', 2], [0, 4, 'F', 3], [2, 4, 'F', 3],
  [4, 1, 3, 2, 'F', 0], [8, 3, 'H', 0], [9, 2, 'P', 0], [10, 2, 'H', 0], [11, 4, 'P', 2], [12, 0, 'H', 2], [13, 0, 'F', 3],
  [14, 2, 'F', 1], [15, 3, 'H', 4], [8, 2, 'F', 1], [17, 3, 'H', 0], [18, 2, 'P', 0], [19, 2, 'H', 2], [20, 4, 'F', 3],
  [20, 0, 'P', 2], [22, 0, 'H', 2], [23, 4, 'F', 3], [23, 0, 'F', 3], [16, 0, 'P', 2], [9, 4, 0, 2, 'T', 2], [4, 0, 'F', 3],
];

function patchOf(shapes) {
  const kids = [];
  for (const r of RULES) {
    if (r.length === 1) { kids.push({ T: ID, shape: shapes[r[0]] }); continue; }
    const [name, edge] = r.length === 4 ? [r[2], r[3]] : [r[4], r[5]];
    const next = shapes[name];
    const o = next.outline;
    let P;
    let Q;
    if (r.length === 4) {
      const c = kids[r[0]];
      const poly = c.shape.outline;
      P = at(c.T, poly[(r[1] + 1) % poly.length]);
      Q = at(c.T, poly[r[1]]);
    } else {
      P = at(kids[r[2]].T, kids[r[2]].shape.outline[r[3]]);
      Q = at(kids[r[0]].T, kids[r[0]].shape.outline[r[1]]);
    }
    kids.push({ T: match(o[edge], o[(edge + 1) % o.length], P, Q), shape: next });
  }
  return kids;
}

function biggerShapes(kids) {
  const pt = (n, i) => at(kids[n].T, kids[n].shape.outline[i]);
  const bps1 = pt(8, 2);
  const bps2 = pt(21, 2);
  const rbps = at(about(bps1, (-2 * Math.PI) / 3), bps2);
  const p72 = pt(7, 2);
  const p252 = pt(25, 2);
  const llc = cross(bps1, rbps, pt(6, 2), p72);
  let w = minus(pt(6, 2), llc);
  const Ho = [llc, bps1];
  w = at(rot(-Math.PI / 3), w);
  Ho.push(plus(Ho[1], w), pt(14, 2));
  w = at(rot(-Math.PI / 3), w);
  Ho.push(minus(Ho[3], w), pt(6, 2));
  const make = (outline, list) => {
    const c = outline.reduce(plus, [0, 0]).map((v) => -v / outline.length);
    const M = shift(c[0], c[1]);
    return { outline: outline.map((q) => plus(q, c)), children: list.map((i) => ({ T: mul(M, kids[i].T), shape: kids[i].shape })) };
  };
  const B = plus(Ho[1], minus(Ho[4], Ho[5]));
  return {
    H: make(Ho, [0, 9, 16, 27, 26, 6, 1, 8, 10, 15]),
    P: make([p72, plus(p72, minus(bps1, llc)), bps1, llc], [7, 2, 3, 4, 28]),
    F: make([bps2, pt(24, 2), pt(25, 0), p252, plus(p252, minus(llc, bps1))], [21, 20, 22, 23, 24, 25]),
    T: make([B, at(about(B, -Math.PI / 3), Ho[2]), Ho[2]], [11]),
  };
}

const levels = [];
/** Metaflisen H etter n runder. Regnes ut én gang og brukes om igjen. */
function metaH(n) {
  if (!levels.length) levels.push(firstShapes());
  while (levels.length <= n) levels.push(biggerShapes(patchOf(levels[levels.length - 1])));
  return levels[n].H;
}

/**
 * Hattene som dekker en sirkel med radius r (i hattens egne mål, der den korteste kanten er 1).
 * Gir [{ T, family, mirrored, turn }]: bevegelsen, metaflisen den kom fra, om den er speilet, og retningen 0–5.
 */
export function hatPatch(r) {
  const far = r + 8;
  let n = 1;
  // Kanten på metaflisen er taggete, så den skal være godt større enn arket
  const inradius = (o) => Math.min(...o.map((q, i) => { const w = o[(i + 1) % o.length]; return Math.abs(q[0] * w[1] - q[1] * w[0]) / Math.hypot(w[0] - q[0], w[1] - q[1]); }));
  const need = r * 1.2 + 8;
  const size = (k) => { const c = levels[k].H.outline.reduce(plus, [0, 0]).map((v) => v / 6); return inradius(levels[k].H.outline.map((q) => minus(q, c))) * 2; };
  metaH(1);
  while (n < 7 && size(n) < need) metaH(++n);
  const root = metaH(n);
  const out = [];
  const reach = new Map();
  const reachOf = (s) => {
    if (!reach.has(s)) reach.set(s, s.children.length ? Math.max(...s.children.map((c) => Math.hypot(...at(c.T, [0, 0])) + reachOf(c.shape) * Math.hypot(c.T[0], c.T[3]))) : Math.max(...s.outline.map((q) => Math.hypot(...q))));
    return reach.get(s);
  };
  const walk = (s, T) => {
    const [x, y] = at(T, [0, 0]);
    if (Math.hypot(x, y) - reachOf(s) * Math.hypot(T[0], T[3]) > far) return;
    if (!s.children.length) {
      const pts = s.outline.map((q) => at(T, q));
      if (pts.every((q) => Math.hypot(...q) > far)) return;
      const mirrored = T[0] * T[4] - T[1] * T[3] < 0;
      const deg = (Math.atan2(T[3], T[0]) * 180) / Math.PI;
      out.push({ T, family: s.family, mirrored, turn: ((Math.round(deg / 60) % 6) + 6) % 6, points: pts });
      return;
    }
    for (const c of s.children) walk(c.shape, mul(T, c.T));
  };
  // Metaflisene måler hatten i halve steg, så alt dobles til kanten blir 1
  walk(root, [2, 0, 0, 0, 2, 0]);
  return out;
}

const near = (p) => `${Math.round(p[0] * 50)},${Math.round(p[1] * 50)}`;

/**
 * Samme mønster med andre kantlengder. Hatten har to slags kanter, 1 og √3, og flisen virker for alle
 * lengder a og b. Flisene legges på nytt fra midten og utover, så de fortsatt passer sammen.
 */
export function reshapeHats(hats, a, b) {
  const withMid = hats.map((h) => {
    const out = [];
    h.points.forEach((q, i) => {
      const w = h.points[(i + 1) % h.points.length];
      out.push(q);
      // Den lange kanten er to korte på rad
      if (Math.abs(Math.hypot(w[0] - q[0], w[1] - q[1]) - 2) < 0.1) out.push([(q[0] + w[0]) / 2, (q[1] + w[1]) / 2]);
    });
    return out;
  });
  const byPoint = new Map();
  withMid.forEach((pts, i) => pts.forEach((q, k) => { const key = near(q); if (!byPoint.has(key)) byPoint.set(key, []); byPoint.get(key).push([i, k]); }));
  const moved = new Array(hats.length).fill(null);
  const first = hats.reduce((best, h, i) => (Math.hypot(...h.points[0]) < Math.hypot(...hats[best].points[0]) ? i : best), 0);
  const place = (i, k0, from) => {
    const pts = withMid[i];
    const n = pts.length;
    const out = new Array(n);
    out[k0] = from;
    for (let s = 0; s < n - 1; s++) {
      const k = (k0 + s) % n;
      const e = minus(pts[(k + 1) % n], pts[k]);
      const len = Math.hypot(...e);
      const f = len < 1.4 ? a / len : b / len;
      out[(k + 1) % n] = [out[k][0] + e[0] * f, out[k][1] + e[1] * f];
    }
    moved[i] = out;
  };
  place(first, 0, withMid[first][0]);
  const queue = [first];
  for (let h = 0; h < queue.length; h++) {
    const i = queue[h];
    withMid[i].forEach((q, k) => {
      for (const [j, kj] of byPoint.get(near(q))) if (!moved[j]) { place(j, kj, moved[i][k]); queue.push(j); }
    });
  }
  return hats.map((h, i) => ({ ...h, points: moved[i] })).filter((h) => h.points);
}
