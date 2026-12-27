// core/carving.js
// Treskjæring, tegnet for programmet: karveskurd med passer og linjal, ranker med akantus, slanke dyr i slyng og flettede bånd.
// Alt er i mm. Hver tegner gir { main, inner, border, cells, sign } der sign er −1 for det som er skåret ned i treet. DOM-fri.

import { flow, formField, formRegions } from './strokeForm.js';
import { weave } from './weave.js';
import { cutAway } from './woodDetails.js';

const TAU = Math.PI * 2;
const S = (r, ...pts) => ({ r, pts });
const ringOf = (cx, cy, r, n = 96) => Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos(((i % n) / n) * TAU) * r, cy + Math.sin(((i % n) / n) * TAU) * r]);
const rect = (b, d = 0) => [[b.x + d, b.y + d], [b.x + b.w - d, b.y + d], [b.x + b.w - d, b.y + b.h - d], [b.x + d, b.y + b.h - d], [b.x + d, b.y + d]];
const empty = () => ({ main: [], inner: [], border: [], cells: [], sign: 1 });

/** Et trekantet snitt: tre flater som møtes i bunnen. */
function pit(out, tri, key, level) {
  const ring = [...tri, tri[0]];
  out[key].push(ring);
  out.cells.push([ring]);
  if (level > 1) {
    const c = [0, 1].map((i) => (tri[0][i] + tri[1][i] + tri[2][i]) / 3);
    for (const q of tri) out.inner.push([q, c]);
  }
}

/** Et blad i en rosett: to buer som møtes i spisser, med en fure langs midten. */
function petal(out, a, c, bulge, level, key = 'main') {
  const [dx, dy] = [c[0] - a[0], c[1] - a[1]];
  const l = Math.hypot(dx, dy) || 1;
  const arc = (s) => Array.from({ length: 19 }, (_, i) => {
    const t = i / 18;
    const h = Math.sin(Math.PI * t) * bulge * l * s;
    return [a[0] + dx * t - (dy / l) * h, a[1] + dy * t + (dx / l) * h];
  });
  const ring = [...arc(1), ...arc(-1).reverse().slice(1)];
  out[key].push(ring);
  out.cells.push([ring]);
  if (level > 1) out.inner.push([a, c]);
}

/** Passer-rosett med seks eller åtte blader, og trekanter mellom bladene. */
function rosette(out, x, y, r, n, turn, level) {
  const at = (a, d) => [x + Math.cos(a) * d, y + Math.sin(a) * d];
  out.main.push(ringOf(x, y, r));
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * TAU;
    petal(out, at(a, r * 0.04), at(a, r * 0.95), n === 6 ? 0.134 : 0.11, level);
    if (level > 2) {
      const b = a + Math.PI / n;
      const w = (Math.PI / n) * 0.62;
      pit(out, [at(b - w, r * 0.92), at(b + w, r * 0.92), at(b, r * (n === 6 ? 0.5 : 0.62))], 'main', level);
    }
  }
}

/** En rad trekanter langs en linje, annenhver vei når det er plass. */
function teeth(out, a, c, h, side, level, size) {
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const n = Math.max(2, Math.round(l / size));
  const [u, v] = [(c[0] - a[0]) / n, (c[1] - a[1]) / n];
  const [p, q] = [(-(c[1] - a[1]) / l) * h * side, ((c[0] - a[0]) / l) * h * side];
  for (let i = 0; i < n; i++) {
    const [x, y] = [a[0] + u * i, a[1] + v * i];
    pit(out, [[x + u * 0.05, y + v * 0.05], [x + u * 0.95, y + v * 0.95], [x + u * 0.5 + p * 0.94, y + v * 0.5 + q * 0.94]], 'border', level);
    if (i && level > 1) pit(out, [[x + p - u * 0.42, y + q - v * 0.42], [x + p + u * 0.42, y + q + v * 0.42], [x + p * 0.12, y + q * 0.12]], 'border', level);
  }
}

/** Karveskurd. shape: 'panel', 'long' (som et mangletre) eller 'round' (som et lokk). */
export function chipCarving(b, { shape, size, level, rng, natural }) {
  const out = { ...empty(), sign: -1 };
  const slip = () => rng.range(-0.02, 0.02) * natural;
  if (shape === 'round') {
    const R = Math.min(b.w, b.h) / 2;
    const [x, y] = [b.x + b.w / 2, b.y + b.h / 2];
    const at = (a, d) => [x + Math.cos(a) * d, y + Math.sin(a) * d];
    out.border.push(ringOf(x, y, R, 180));
    let r = R * 0.965;
    const turn = rng.random() * TAU;
    const band = Math.max(4, Math.min(R * 0.16, size * 0.42));
    let k = 0;
    while (r - band > R * 0.42) {
      const n = 2 * Math.max(4, Math.round((TAU * r) / band / (k % 2 ? 1.6 : 2)));
      out.border.push(ringOf(x, y, r, 180), ringOf(x, y, r - band, 180));
      for (let i = 0; i < n; i++) {
        const [a, w] = [turn + (i / n) * TAU, TAU / n];
        if (k % 2) {
          petal(out, at(a, r - band * (i % 2 ? 0.94 : 0.06)), at(a + w, r - band * (i % 2 ? 0.06 : 0.94)), 0.16, level, 'border');
        } else {
          pit(out, [at(a + w * 0.05, r - band * 0.05), at(a + w * 0.95, r - band * 0.05), at(a + w * 0.5, r - band * 0.92)], 'border', level);
          if (level > 1) pit(out, [at(a - w * 0.42, r - band * 0.96), at(a + w * 0.42, r - band * 0.96), at(a, r - band * 0.14)], 'border', level);
        }
      }
      r -= band * 1.12;
      k++;
    }
    rosette(out, x, y, r, rng.random() < 0.5 ? 6 : 8, turn, level);
    return out;
  }
  // Et mangletre er langt og smalt
  const f = shape === 'long' ? { x: b.x + b.w / 2 - Math.min(b.w, b.h * 0.3) / 2, y: b.y, w: Math.min(b.w, b.h * 0.3), h: b.h } : b;
  const edge = Math.max(3, Math.min(f.w, f.h) * 0.06);
  out.border.push(rect(f), rect(f, edge * 0.5), rect(f, edge * 1.5));
  const [d, e] = [edge * 0.5, size * 0.18];
  teeth(out, [f.x + d + edge, f.y + d], [f.x + f.w - d - edge, f.y + d], edge, 1, level, e);
  teeth(out, [f.x + f.w - d - edge, f.y + f.h - d], [f.x + d + edge, f.y + f.h - d], edge, 1, level, e);
  teeth(out, [f.x + f.w - d, f.y + d + edge], [f.x + f.w - d, f.y + f.h - d - edge], edge, 1, level, e);
  teeth(out, [f.x + d, f.y + f.h - d - edge], [f.x + d, f.y + d + edge], edge, 1, level, e);
  const inner = { x: f.x + edge * 1.8, y: f.y + edge * 1.8, w: f.w - edge * 3.6, h: f.h - edge * 3.6 };
  const cols = Math.max(1, Math.round(inner.w / size));
  const rows = Math.max(1, Math.round(inner.h / size));
  const [w, h] = [inner.w / cols, inner.h / rows];
  const start = Math.floor(rng.random() * 6);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    // Speilet om midten begge veier, som på gamle esker
    const [a, c] = [Math.min(i, cols - 1 - i), Math.min(j, rows - 1 - j)];
    const kind = (a * 2 + c + start) % 3;
    const [x, y] = [inner.x + (i + 0.5) * w, inner.y + (j + 0.5) * h];
    const r = Math.min(w, h) * 0.47;
    if (kind === 0) {
      rosette(out, x, y, r, 6, Math.PI / 2 + slip(), level);
      if (level > 1) for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pit(out, [[x + sx * w * 0.47, y + sy * h * 0.47], [x + sx * w * 0.47, y + sy * h * 0.3], [x + sx * w * 0.3, y + sy * h * 0.47]], 'main', level);
    } else if (kind === 1) {
      // Stjerne av trekanter i et rutenett
      const n = 4;
      const [u, v] = [(w * 0.94) / n, (h * 0.94) / n];
      const [x0, y0] = [x - w * 0.47, y - h * 0.47];
      out.main.push(rect({ x: x0, y: y0, w: w * 0.94, h: h * 0.94 }));
      for (let q = 0; q < n; q++) for (let s = 0; s < n; s++) {
        const flip = (s < n / 2) === (q < n / 2);
        const [X, Y] = [x0 + s * u, y0 + q * v];
        const g = 0.06;
        const P = (m, k) => [X + (g + m * (1 - 2 * g)) * u, Y + (g + k * (1 - 2 * g)) * v];
        pit(out, flip ? [P(0, 0), P(0.94, 0), P(0, 0.94)] : [P(0.06, 0), P(1, 0), P(1, 0.94)], 'main', level);
        pit(out, flip ? [P(1, 1), P(0.06, 1), P(1, 0.06)] : [P(0.94, 1), P(0, 1), P(0, 0.06)], 'main', level);
      }
    } else rosette(out, x, y, r, 8, Math.PI / 8 + slip(), level);
  }
  return out;
}

/** En fliket blad-finger av strøk langs en bue. */
function leafFingers(from, heading, long, bend, v) {
  const list = [];
  const n = 5;
  const spine = [from];
  let a = heading;
  for (let i = 1; i <= n; i++) {
    a += (bend / n) * (0.5 + i * 0.22);
    spine.push([spine[i - 1][0] + (Math.cos(a) * long) / n, spine[i - 1][1] + (Math.sin(a) * long) / n]);
  }
  list.push(S([long * 0.06, long * 0.1, long * 0.075, long * 0.025], ...spine));
  for (let i = 1; i < n; i++) {
    const dir = Math.atan2(spine[i + 1][1] - spine[i][1], spine[i + 1][0] - spine[i][0]);
    for (const s of [-1, 1]) {
      const l = long * (0.36 - i * 0.045) * (s * Math.sign(bend) < 0 ? 1.25 : 0.7) * (1 + v(0.1));
      const t = dir + s * 0.75;
      const e = dir + s * 0.2;
      list.push(S([long * 0.055, long * 0.066, long * 0.018], spine[i], [spine[i][0] + Math.cos(t) * l * 0.55, spine[i][1] + Math.sin(t) * l * 0.55], [spine[i][0] + Math.cos(t) * l * 0.62 + Math.cos(e) * l * 0.5, spine[i][1] + Math.sin(t) * l * 0.62 + Math.sin(e) * l * 0.5]));
    }
  }
  return list;
}

/** Legger former oppå hverandre: den siste ligger øverst. */
function stack(out, shapes, cell, level) {
  const done = [];
  for (const { list, veins = true } of shapes.slice().reverse()) {
    const regions = formRegions(formField(list, { cell }), 0, 0.3);
    const covers = done.map((ring) => ({ ring }));
    out.main.push(...cutAway(regions.flat(), covers, 0.4));
    if (level > 1 && veins) out.inner.push(...cutAway(list.map((s) => flow(s, 5).map(([x, y]) => [x, y])).map((l) => l.slice(0, Math.ceil(l.length * 0.82))).filter((l) => l.length > 2), covers, 0.4));
    if (level > 2 && veins) for (const [i, s] of list.entries()) {
      // Furer på hver side av midten, der fingeren er bred nok
      if (i && level < 4) continue;
      const q = flow(s, 5);
      for (const side of [-0.5, 0.5]) out.inner.push(...cutAway([q.slice(1, Math.ceil(q.length * 0.7)).map(([x, y, r], k, all) => {
        const [A, C] = [all[Math.max(0, k - 1)], all[Math.min(all.length - 1, k + 1)]];
        const l = Math.hypot(C[0] - A[0], C[1] - A[1]) || 1;
        return [x - ((C[1] - A[1]) / l) * r * side, y + ((C[0] - A[0]) / l) * r * side];
      })].filter((l) => l.length > 2), covers, 0.4));
    }
    for (const set of regions) {
      out.cells.unshift([...set, ...done.filter((r) => near(r, set[0]))]);
      done.push(set[0]);
    }
  }
}
const boxOf = (r) => r.reduce((m, [x, y]) => [Math.min(m[0], x), Math.min(m[1], y), Math.max(m[2], x), Math.max(m[3], y)], [Infinity, Infinity, -Infinity, -Infinity]);
const near = (p, q) => {
  const [a, c] = [boxOf(p), boxOf(q)];
  return a[0] < c[2] && c[0] < a[2] && a[1] < c[3] && c[1] < a[3];
};

/** En ranke som bølger oppover, med en spiral i hver bue. leaf: 'acanthus' eller 'vine'. */
export function scrollCarving(b, { leaf, size, level, rng, natural, mirror }) {
  const out = empty();
  const edge = Math.max(2, Math.min(b.w, b.h) * 0.035);
  out.border.push(rect(b), rect(b, edge * 0.45), rect(b, edge));
  const f = { x: b.x + edge * 1.4, y: b.y + edge * 1.4, w: b.w - edge * 2.8, h: b.h - edge * 2.8 };
  const v = (s) => rng.range(-s, s) * natural;
  const columns = mirror ? 2 : 1;
  const W = f.w / columns;
  // Hver spiral trenger en rute som er litt høyere enn halve bredden
  const n = Math.max(1, Math.round(f.h / Math.max(size / columns, W * 0.56)));
  const H = f.h / n;
  const R = Math.min(W * 0.285, H * 0.5);
  const shapes = [];
  const sway = R * 0.3;
  const half = Array.from({ length: n }, (_, i) => {
    const s = i % 2 ? 1 : -1;
    return { s, cx: W / 2 + s * (R - sway), cy: f.y + f.h - (i + 0.5) * H };
  });
  // Stilken bølger opp på motsatt side av hver spiral, og spiralen svinger ut fra den
  const stem = Array.from({ length: n * 10 + 1 }, (_, j) => {
    const y = j / 10;
    return [W / 2 + Math.cos((y - 0.5) * Math.PI) * sway + v(R * 0.01), f.y + f.h - y * H];
  });
  const w0 = R * 0.075;
  const make = [];
  make.push({ list: [S(w0 * 1.15, ...stem)] });
  half.forEach(({ s, cx, cy }) => {
    const turns = leaf === 'vine' ? 1.75 : 1.35;
    const k = 26;
    const from = s > 0 ? Math.PI : 0;
    const spiral = Array.from({ length: k + 1 }, (_, j) => {
      const t = j / k;
      const rad = R * (1 - 0.8 * t ** 0.85);
      const a = from + s * t * turns * TAU;
      return [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.96];
    });
    make.push({ list: [S([w0 * 1.1, w0 * 0.9, w0 * 0.6], ...spiral)] });
    const at = (t) => {
      const j = Math.min(k - 1, Math.floor(t * k));
      return [spiral[j], Math.atan2(spiral[j + 1][1] - spiral[j][1], spiral[j + 1][0] - spiral[j][0])];
    };
    if (leaf === 'acanthus') {
      // Bladene vokser ut fra spiralen, først utover og så inn mot midten
      for (const [t, l, side] of [[0.03, 0.8, -1], [0.16, 0.86, 1], [0.27, 0.72, -1], [0.38, 0.66, 1], [0.52, 0.56, -1], [0.66, 0.46, 1]]) {
        const [q, a] = at(t);
        make.push({ list: leafFingers(q, a + s * side * (side < 0 ? 0.75 : 0.35), R * l * (1 + v(0.1)), s * (side < 0 ? 1.9 : 1.5) + v(0.3), v) });
      }
      const [q, a] = at(0.97);
      make.push({ list: leafFingers(q, a, R * 0.5, s * 2.2, v) });
    } else {
      const [q, a] = at(0.99);
      // Trekløver i enden, og små blader langs stilken
      make.push({ list: [-1, 0, 1].map((m) => S([w0 * 0.6, R * 0.1, R * 0.03], q, [q[0] + Math.cos(a + m) * R * 0.17, q[1] + Math.sin(a + m) * R * 0.17], [q[0] + Math.cos(a + m * 1.25) * R * 0.27, q[1] + Math.sin(a + m * 1.25) * R * 0.27])) });
      for (const t of [0.12, 0.34, 0.55]) {
        const [p, g] = at(t);
        const o = g - s * 0.8;
        make.push({ list: [S([w0 * 0.7, R * 0.075, R * 0.05, R * 0.015], p, [p[0] + Math.cos(o) * R * 0.17, p[1] + Math.sin(o) * R * 0.17], [p[0] + Math.cos(o + s * 0.4) * R * 0.32, p[1] + Math.sin(o + s * 0.4) * R * 0.32], [p[0] + Math.cos(o + s * 0.75) * R * 0.42, p[1] + Math.sin(o + s * 0.75) * R * 0.42])] });
      }
    }
  });
  for (let c = 0; c < columns; c++) for (const g of make) shapes.push({ list: g.list.map((q) => ({ ...q, pts: q.pts.map(([x, y]) => [c ? f.x + f.w - x : f.x + x, y]) })) });
  stack(out, shapes, Math.max(0.16, R / 130), level);
  return out;
}

/** Slanke dyr og tynne bånd i store løkker, brede og smale om hverandre. */
export function beastCarving(b, { size, level, rng, natural, fine = 1 }) {
  const out = empty();
  const edge = Math.max(2, Math.min(b.w, b.h) * 0.035);
  out.border.push(rect(b), rect(b, edge * 0.45), rect(b, edge));
  const f = { x: b.x + edge * 1.6, y: b.y + edge * 1.6, w: b.w - edge * 3.2, h: b.h - edge * 3.2 };
  const v = (s) => rng.range(-s, s) * natural;
  const n = Math.max(1, Math.round(f.h / Math.max(size * 1.5, f.w * 1.25)));
  const H = f.h / n;
  const w = Math.min(f.w, H) * 0.046;
  const covers = [];
  const bands = [];
  const heads = [];
  for (let k = 0; k < n; k++) {
    const s = k % 2 ? -1 : 1;
    const go = ([x, y]) => [f.x + f.w / 2 + s * x * f.w * 0.5, f.y + f.h - (k + 0.5) * H + y * H * 0.5];
    const curve = (pts, width) => {
      const q = flow({ pts: pts.map(([x, y]) => [x + v(0.02), y + v(0.02)]), r: 0 }, 12).map(([x, y]) => go([x, y]));
      // Rett ut knekkene der punktene ligger ulikt tett
      for (let t = 0; t < 30; t++) for (let i = 1; i < q.length - 1; i++) q[i] = [0, 1].map((k) => (q[i - 1][k] + 2 * q[i][k] + q[i + 1][k]) / 4);
      bands.push({ pts: q, width, middle: level > 2 });
      return q;
    };
    // Dyret: hode øverst, hals i en stor bue, kropp i S og bakbein som ender i en løkke
    const body = curve([[0.28, -0.78], [0.62, -0.7], [0.84, -0.36], [0.6, 0], [0.1, 0.1], [-0.42, 0.24], [-0.72, 0.56], [-0.42, 0.88], [0.08, 0.82], [0.3, 0.5], [0.06, 0.26], [-0.3, -0.06], [-0.44, -0.3]], (u) => w * (u > 0.8 ? 1 - (u - 0.8) * 4.2 : 1) * (0.45 + 1.15 * Math.sin(Math.PI * Math.min(1, 0.16 + u * 0.95)) ** 1.2));
    heads.push({ q: body, s, big: 1 });
    // To tynne slanger i åttetall gjennom dyret
    const thin = w * 0.34 * fine;
    const a = curve([[-0.82, -0.6], [-0.4, -0.9], [0.06, -0.62], [0.2, -0.2], [0.5, 0.3], [0.86, 0.5], [0.78, 0.86], [0.42, 0.84], [0.32, 0.36], [0.02, -0.3], [-0.34, -0.62], [-0.84, -0.2], [-0.86, 0.3], [-0.5, 0.42]], (u) => thin * Math.min(1, (1 - u) * 7 + 0.08));
    const c = curve([[0.86, 0.12], [0.42, -0.3], [-0.06, -0.44], [-0.62, -0.4], [-0.72, 0.06], [-0.16, 0.5], [0.0, 0.94], [-0.66, 0.92], [-0.9, 0.66]], (u) => thin * 0.85 * Math.min(1, (1 - u) * 7 + 0.08));
    heads.push({ q: a, s, big: 0.42 }, { q: c, s, big: 0.38 });
  }
  const got = weave(bands);
  const parts = [];
  for (const { q, big } of heads) {
    const [h, h2] = [q[0], q[5]];
    const a = Math.atan2(h[1] - h2[1], h[0] - h2[0]);
    const z = w * 2.1 * big;
    const at = (d, t) => [h[0] + (Math.cos(a) * d - Math.sin(a) * t) * z, h[1] + (Math.sin(a) * d + Math.cos(a) * t) * z];
    const list = [S([z * 0.3, z * 0.48, z * 0.3, z * 0.1], at(-0.3, 0), at(0.3, 0), at(1.1, 0.2), at(1.9, 0.62)), S([z * 0.24, z * 0.07], at(0.6, -0.2), at(1.6, -0.24)), S([z * 0.16, z * 0.05], at(-0.1, -0.3), at(-0.7, -0.9), at(-1.3, -0.8))];
    parts.push({ list, eye: [at(0.36, -0.04), z * 0.17, a] });
    if (big === 1) {
      // Hofter med spiral, der kroppen er bredest
      for (const u of [0.3, 0.56]) {
        const i = Math.round(q.length * u);
        const [p, g] = [q[i], q[i + 4]];
        // Beinet går innover i rammen
        const up = Math.atan2(g[1] - p[1], g[0] - p[0]) + Math.PI / 2;
        const t = Math.cos(up) * (f.x + f.w / 2 - p[0]) + Math.sin(up) * (f.y + f.h / 2 - p[1]) > 0 ? up : up + Math.PI;
        const o = [p[0] + Math.cos(t) * w * 1.2, p[1] + Math.sin(t) * w * 1.2];
        parts.push({ list: [S([w * 1.1, w * 0.6, w * 0.35, w * 0.35, w * 0.12], o, [o[0] + Math.cos(t) * w * 3, o[1] + Math.sin(t) * w * 3], [o[0] + Math.cos(t + 0.5) * w * 5.4, o[1] + Math.sin(t + 0.5) * w * 5.4], [o[0] + Math.cos(t + 0.62) * w * 7.6, o[1] + Math.sin(t + 0.62) * w * 7.6], [o[0] + Math.cos(t + 0.8) * w * 8.2, o[1] + Math.sin(t + 0.8) * w * 8.2])], hip: [o, w * 0.75] });
      }
    }
  }
  for (const part of parts) {
    const own = formRegions(formField(part.list, { cell: Math.max(0.12, w / 14) }), 0, 0.1);
    out.main.push(...cutAway(own.flat(), covers.map((ring) => ({ ring })), 0.3));
    covers.push(...own.map((q) => q[0]));
    if (part.eye) out.main.push(Array.from({ length: 21 }, (_, i) => {
      const [[x, y], r, a] = part.eye;
      const t = (i / 20) * TAU;
      const [p, q] = [Math.cos(t) * r * 1.5, Math.sin(t) * r * 0.8];
      return [x + p * Math.cos(a) - q * Math.sin(a), y + p * Math.sin(a) + q * Math.cos(a)];
    }));
    if (part.hip && level > 1) out.inner.push(Array.from({ length: 31 }, (_, i) => [part.hip[0][0] + Math.cos((i / 12) * TAU) * part.hip[1] * (1 - i / 34), part.hip[0][1] + Math.sin((i / 12) * TAU) * part.hip[1] * (1 - i / 34)]));
    out.cells.push(...own);
  }
  const over = covers.map((ring) => ({ ring }));
  out.main.push(...cutAway(got.edges, over, 0.3));
  out.inner.push(...cutAway(got.middles, over, 0.5));
  out.cells.unshift(...got.cells.map((q) => [q]));
  return out;
}

/** Flettede bånd i en ramme. strands: antall bånd. */
export function plaitCarving(b, { size, level, strands }) {
  const out = empty();
  const edge = Math.max(2, Math.min(b.w, b.h) * 0.035);
  out.border.push(rect(b), rect(b, edge * 0.45), rect(b, edge));
  const f = { x: b.x + edge * 2, y: b.y + edge * 2, w: b.w - edge * 4, h: b.h - edge * 4 };
  const tall = f.h >= f.w;
  const [long, wide] = tall ? [f.h, f.w] : [f.w, f.h];
  const columns = Math.max(1, Math.round(wide / (size * 1.6)));
  const lane = wide / columns;
  for (let c = 0; c < columns; c++) {
    const r = lane * 0.4;
    const w = Math.min(r * 0.2, (lane / strands) * 0.42);
    const pitch = (long / Math.max(1, Math.round(long / (lane * 1.5)))) * 1;
    const bands = Array.from({ length: strands }, (_, k) => ({
      middle: level > 1,
      width: () => w,
      pts: Array.from({ length: Math.ceil(long / 1.2) + 1 }, (_, i, all = Math.ceil(long / 1.2)) => {
        const t = i / all;
        // En rundet sagtann gir jevnere fletning enn en sinus når det er mange bånd
        const x = (Math.asin(0.96 * Math.sin(((t * long) / pitch + k / strands) * TAU)) / Math.asin(0.96)) * r;
        const u = (c + 0.5) * lane + x;
        return tall ? [f.x + u, f.y + t * long] : [f.x + t * long, f.y + u];
      }),
    }));
    const got = weave(bands);
    out.main.push(...got.edges);
    out.inner.push(...got.middles);
    out.cells.push(...got.cells.map((q) => [q]));
  }
  return out;
}
