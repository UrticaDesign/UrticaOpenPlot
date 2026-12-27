// core/pastePaper.js
// Klisterpapir: papiret strykes med farget klister, og mønsteret trekkes i det mens det er vått. Et strøk med kammen visker
// ut det som lå under, så det siste strøket alltid ligger øverst. Et rutenett holder rede på hvilket strøk som var der sist.
// DOM-fri, 1 enhet = 1 mm.

import { SpatialHash } from './spatialHash.js';
import { simplify } from './polyline.js';

const TAU = Math.PI * 2;
export const PASTE_PATTERNS = ['waves', 'braid', 'zigzag', 'basket', 'lattice', 'fans', 'loops', 'stripes', 'pulled'];
export const STAMPS = ['none', 'rosette', 'star', 'leaf', 'rings', 'heart', 'tile'];

/** Hvem som var her sist. Et strøk eller et stempel får et tall som øker, og visker ut alt med lavere tall. */
export function wetPaste(b, cell = 0.3) {
  const [cols, rows] = [Math.ceil(b.w / cell) + 2, Math.ceil(b.h / cell) + 2];
  const last = new Float64Array(cols * rows);
  let time = 0;
  /** Fyller en konveks firkant eller trekant med tallet t. */
  const cover = (poly, t) => {
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, y] of poly) [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
    const [i0, i1] = [Math.max(0, Math.floor((x0 - b.x) / cell)), Math.min(cols - 1, Math.ceil((x1 - b.x) / cell))];
    const [j0, j1] = [Math.max(0, Math.floor((y0 - b.y) / cell)), Math.min(rows - 1, Math.ceil((y1 - b.y) / cell))];
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const [x, y] = [b.x + (i + 0.5) * cell, b.y + (j + 0.5) * cell];
      let inside = false;
      for (let q = 0, r = poly.length - 1; q < poly.length; r = q++) {
        const [a, c] = [poly[q], poly[r]];
        if (a[1] > y !== c[1] > y && x < ((c[0] - a[0]) * (y - a[1])) / (c[1] - a[1]) + a[0]) inside = !inside;
      }
      if (inside) last[j * cols + i] = t;
    }
  };
  const at = (x, y) => {
    const [i, j] = [Math.floor((x - b.x) / cell), Math.floor((y - b.y) / cell)];
    return i < 0 || j < 0 || i >= cols || j >= rows ? Infinity : last[j * cols + i];
  };
  return { cover, at, next: (n = 1) => (time += n), cell };
}

/** Delene av linjen som ikke er visket ut. when(i): tallet for punkt nr. i. slack: hvor mye nyere samme strøk kan være. */
function leftOver(pl, paste, when, slack) {
  const seen = (q, t) => paste.at(...q) <= t + slack;
  const parts = [];
  let run = [];
  let was = false;
  pl.forEach((q, i) => {
    const now = seen(q, when(i));
    if (i && now !== was) {
      // Finn stedet der linjen går under eller kommer fram
      let [a, c] = [pl[i - 1], q];
      for (let k = 0; k < 4; k++) {
        const m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
        if (seen(m, when(i)) === was) a = m;
        else c = m;
      }
      if (now) run = [c];
      else {
        run.push(a);
        if (run.length > 1) parts.push(run);
        run = [];
      }
    }
    if (now) run.push(q);
    was = now;
  });
  if (run.length > 1) parts.push(run);
  return parts;
}

/**
 * Trekker kammen gjennom klisteret.
 * @param {Array<{frames: Array<[x, y, ax, ay]>, half: number}>} strokes  i rekkefølgen de trekkes. (ax, ay): retningen kammen
 *   holdes i, som enhetsvektor. half: halve bredden på kammen
 * @param {number[]} teeth  hvor hver strek ligger på kammen, fra midten (mm)
 * @returns funksjon som gir strekene som er igjen når alt er trukket (kall den etter at stemplene er satt)
 */
export function drag(paste, strokes, teeth) {
  const done = strokes.map(({ frames, half }) => {
    const from = paste.next(frames.length + 8) - frames.length;
    for (let i = 1; i < frames.length; i++) {
      const [[x, y, u, v], [q, r, s, t]] = [frames[i - 1], frames[i]];
      paste.cover([[x - u * half, y - v * half], [x + u * half, y + v * half], [q + s * half, r + t * half], [q - s * half, r - t * half]], from + i);
    }
    return { frames, from };
  });
  return () => done.flatMap(({ frames, from }) => teeth.flatMap((o) => leftOver(frames.map(([x, y, u, v]) => [x + u * o, y + v * o]), paste, (i) => from + i, 4)));
}

/** Setter et stempel: visker ut omrisset og gir linjene i stempelet. */
export function press(paste, stamp, x, y, turn, slack = 0) {
  const t = paste.next(1);
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const put = (pl) => pl.map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]);
  paste.cover(put(stamp.outline), t);
  return () => ({ lines: stamp.lines.flatMap((pl) => leftOver(put(pl), paste, () => t, slack)), cells: stamp.cells.map((rings) => rings.map(put)) });
}

const circle = (r, x = 0, y = 0, n = 40) => Array.from({ length: n + 1 }, (_, i) => [x + r * Math.cos((i / n) * TAU), y + r * Math.sin((i / n) * TAU)]);
const drop = (from, to, wide, a, bend = 0) => {
  const side = (s) => Array.from({ length: 13 }, (_, i) => {
    const t = i / 12;
    const [u, v] = [from + (to - from) * t, s * wide * Math.sin(Math.PI * t ** 1.3) ** 0.9 + bend * t * t];
    return [u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a)];
  });
  const r = [...side(1), ...side(-1).reverse()];
  return [...r, r[0]];
};

/** Et stempel med midten i (0, 0): { outline, lines, cells }. Skåret for programmet, ikke tegnet av etter gamle stempler. */
export function stamp(kind, size) {
  const R = size / 2;
  if (kind === 'rosette') {
    const petals = Array.from({ length: 8 }, (_, i) => drop(R * 0.26, R * 0.84, R * 0.17, (i / 8) * TAU));
    return { outline: circle(R), lines: [circle(R), circle(R * 0.18), ...petals], cells: [[circle(R * 0.18)], ...petals.map((r) => [r])] };
  }
  if (kind === 'star') {
    const points = (n, a, c, turn = 0) => Array.from({ length: n * 2 + 1 }, (_, i) => {
      const r = i % 2 ? c : a;
      return [r * Math.cos((i / (n * 2)) * TAU + turn), r * Math.sin((i / (n * 2)) * TAU + turn)];
    });
    const [big, small] = [points(8, R, R * 0.56, -Math.PI / 2), points(8, R * 0.6, R * 0.34, -Math.PI / 2)];
    return { outline: big, lines: [big, small, circle(R * 0.12, 0, 0, 20)], cells: [[big, small]] };
  }
  if (kind === 'leaf') {
    const leaves = [];
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
      const y = R * (0.62 - i * 0.36);
      leaves.push(drop(R * 0.06, R * (0.62 - i * 0.07), R * 0.14, s > 0 ? -0.6 : Math.PI + 0.6, -s * R * 0.08).map(([u, v]) => [u, v + y]));
    }
    leaves.push(drop(0, R * 0.5, R * 0.13, -Math.PI / 2).map(([u, v]) => [u, v - R * 0.5]));
    const outline = Array.from({ length: 41 }, (_, i) => [R * 0.78 * Math.cos((i / 40) * TAU), R * 1.04 * Math.sin((i / 40) * TAU)]);
    return { outline, lines: [...leaves, [[0, R], [0, -R * 0.5]]], cells: leaves.map((r) => [r]) };
  }
  if (kind === 'rings') return { outline: circle(R), lines: [1, 0.72, 0.44, 0.16].map((k) => circle(R * k)), cells: [[circle(R), circle(R * 0.72)], [circle(R * 0.44), circle(R * 0.16)]] };
  if (kind === 'heart') {
    const heart = (k) => Array.from({ length: 61 }, (_, i) => {
      const a = (i / 60) * TAU;
      return [(R * k * 16 * Math.sin(a) ** 3) / 17, (-R * k * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a) + 2)) / 17];
    });
    return { outline: heart(1), lines: [heart(1), heart(0.7), heart(0.36)], cells: [[heart(1), heart(0.7)], [heart(0.36)]] };
  }
  // Flis: en firkant med kvartsirkler i hjørnene
  const q = R * 0.86;
  const box = [[-q, -q], [q, -q], [q, q], [-q, q], [-q, -q]];
  const arcs = [[-1, -1, 0], [1, -1, 1], [1, 1, 2], [-1, 1, 3]].flatMap(([u, v, k]) => [0.86, 0.58].map((r) => Array.from({ length: 13 }, (_, i) => [u * q + q * r * Math.cos((k + i / 12) * (TAU / 4)), v * q + q * r * Math.sin((k + i / 12) * (TAU / 4))])));
  return { outline: box, lines: [box, ...arcs, circle(q * 0.2, 0, 0, 20)], cells: [[circle(q * 0.2, 0, 0, 20)]] };
}

/**
 * Strøkene i et mønster, i rekkefølgen de trekkes, og stedene stemplene settes.
 * @param {object} o  W: bredden på kammen. wave og long: høyde og lengde på bølgene (mm). hand 0–1: ujevn hånd. dream 0–1: fantasi
 */
export function pasteStrokes(kind, b, { W, wave, long, hand, dream, stampMm, rng, noise }) {
  const half = W / 2;
  const step = 0.8;
  const pad = W + wave;
  const strokes = [];
  const spots = [];
  // En hånd holder ikke kammen helt støtt: den siger litt til siden, og farten i svingene varierer
  const shaky = (k, u) => hand * W * 0.09 * noise.simplex2(u / 45, k * 7.7);
  const dreamy = (u, v) => dream * W * 1.1 * noise.simplex2(u / 60 + 9, v / 60);
  const across = (y, k, f, { from = b.x - pad, to = b.x + b.w + pad } = {}) => {
    const n = Math.max(2, Math.ceil((to - from) / step));
    const frames = Array.from({ length: n + 1 }, (_, i) => {
      const x = from + ((to - from) * i) / n;
      return [x, y + f(x) + shaky(k, x) + dreamy(x, y), 0, 1];
    });
    strokes.push({ frames, half });
  };
  const rows = (space) => {
    const n = Math.ceil((b.h + 2 * pad) / space);
    return Array.from({ length: n }, (_, k) => b.y + b.h / 2 + (k - (n - 1) / 2) * space);
  };
  const halfDrop = (sx, sy, inside = 0) => {
    const [nx, ny] = [Math.ceil(b.w / sx / 2) + 1, Math.ceil(b.h / sy / 2) + 1];
    const [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2];
    for (let j = -ny; j <= ny; j++) for (let i = -nx; i <= nx; i++) {
      const [x, y] = [cx + (i + (j & 1 ? 0.5 : 0)) * sx, cy + j * sy];
      if (x > b.x - inside && y > b.y - inside && x < b.x + b.w + inside && y < b.y + b.h + inside) spots.push([x, y]);
    }
  };
  const loose = () => hand * W * 0.05 * rng.range(-1, 1);

  if (kind === 'waves' || kind === 'braid' || kind === 'zigzag') {
    const shape = kind === 'zigzag'
      ? (u) => (2 / Math.PI) * Math.asin(0.985 * Math.sin(u * TAU))
      : (u) => Math.sin(u * TAU);
    // I flettet mønster svinger annenhver rad motsatt vei, så strøkene går over hverandre
    const space = kind === 'braid' ? Math.max(W * 0.62, W - wave * 0.3) : W * 0.985;
    rows(space).forEach((y, k) => {
      const slip = (hand * rng.range(-1, 1) * 0.06) + (kind === 'braid' && k & 1 ? 0.5 : 0);
      const tall = wave * (1 + hand * 0.12 * rng.range(-1, 1));
      across(y, k, (x) => (tall / 2) * shape((x - b.x - b.w / 2) / long + slip));
    });
    halfDrop(long, Math.max(stampMm * 1.5, W * 2), stampMm);
  } else if (kind === 'stripes') {
    // Rette baner med kam, og en stripe fri til stemplene mellom
    const free = Math.max(stampMm * 1.12, W * 0.5);
    rows(W + free).forEach((y, k) => {
      across(y, k, (x) => (wave / 2) * 0.25 * Math.sin(((x - b.x) / long) * TAU));
      const n = Math.ceil(b.w / (stampMm * 1.25) / 2) + 1;
      for (let i = -n; i <= n; i++) spots.push([b.x + b.w / 2 + (i + (k & 1 ? 0.5 : 0)) * stampMm * 1.25, y + (W + free) / 2]);
    });
  } else if (kind === 'basket') {
    const [nx, ny] = [Math.ceil(b.w / W / 2) + 1, Math.ceil(b.h / W / 2) + 1];
    for (let j = -ny; j <= ny; j++) for (let i = -nx; i <= nx; i++) {
      const [cx, cy] = [b.x + b.w / 2 + i * W + loose(), b.y + b.h / 2 + j * W + loose()];
      const a = ((i + j) & 1 ? Math.PI / 2 : 0) + hand * 0.07 * rng.range(-1, 1) + dream * 0.9 * noise.simplex2(cx / 70, cy / 70);
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const n = Math.ceil((W * 1.02) / step);
      const bow = (wave / W) * 0.12 * W;
      strokes.push({ half, frames: Array.from({ length: n + 1 }, (_, q) => {
        const u = (q / n - 0.5) * W * 1.02;
        const v = bow * Math.sin((u / W) * Math.PI);
        return [cx + u * c - v * s, cy + u * s + v * c, -s, c];
      }) });
      if (!((i + j) & 1)) spots.push([cx, cy]);
    }
  } else if (kind === 'lattice') {
    // Først en kammet bunn, så skrå strøk over den. Bunnen står igjen i rutene
    rows(W * 0.985).forEach((y, k) => across(y, k, (x) => (wave / 2) * 0.4 * Math.sin(((x - b.x) / long) * TAU)));
    const space = Math.max(W * 2, stampMm + W * 1.15);
    const reach = Math.hypot(b.w, b.h) / 2 + W;
    const n = Math.ceil(reach / space);
    for (const a of [Math.PI / 4, -Math.PI / 4]) for (let k = -n; k <= n; k++) {
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const off = (k + 0.5) * space + loose();
      const m = Math.ceil((2 * reach) / step);
      strokes.push({ half: half * 0.999, frames: Array.from({ length: m + 1 }, (_, i) => {
        const u = -reach + (2 * reach * i) / m;
        const v = off + shaky(k + (a > 0 ? 50 : 90), u) + dream * W * 0.8 * Math.sin((u / long) * TAU);
        return [b.x + b.w / 2 + u * c - v * s, b.y + b.h / 2 + u * s + v * c, -s, c];
      }) });
    }
    const diag = space * Math.SQRT2;
    halfDrop(diag, diag / 2, stampMm);
  } else if (kind === 'fans') {
    // Kammen dreies om den ene enden. Hver rad dekker nedre del av raden over
    const R = W;
    const [nx, ny] = [Math.ceil(b.w / (2 * R)) + 2, Math.ceil((2 * b.h) / R) + 4];
    for (let j = 0; j < ny; j++) for (let i = -1; i < nx; i++) {
      const [cx, cy] = [b.x + (i * 2 + (j & 1)) * R + loose(), b.y + b.h + R - ((ny - 1 - j) * R) / 2 + loose()];
      const turn = hand * 0.12 * rng.range(-1, 1);
      const n = Math.ceil((Math.PI * 1.1 * R) / step);
      strokes.push({ half, frames: Array.from({ length: n + 1 }, (_, q) => {
        const a = -Math.PI * 1.05 + turn + (q / n) * Math.PI * 1.1;
        const wide = 1 + dream * 0.35 * Math.sin(a * 5 + i);
        return [cx + Math.cos(a) * half * wide, cy + Math.sin(a) * half * wide, Math.cos(a), Math.sin(a)];
      }) });
    }
  } else if (kind === 'loops') {
    const r = Math.max(wave / 2, W * 0.3);
    rows(W + r * 1.15).forEach((y, k) => {
      const n = Math.ceil((((b.w + 2 * pad + 2 * r) / long) * (long + TAU * r)) / step);
      const span = (b.w + 2 * pad + 2 * r) / long;
      const slip = (k & 1 ? 0.5 : 0) + hand * 0.08 * rng.range(-1, 1);
      strokes.push({ half, frames: Array.from({ length: n + 1 }, (_, i) => {
        const u = (i / n) * span;
        const a = (u + slip) * TAU;
        const x = b.x - pad - r + u * long;
        const big = r * (1 + dream * 0.7 * Math.sin(u * 2.1 + k));
        return [x - big * 1.25 * Math.sin(a), y - big * Math.cos(a) + shaky(k, x), 0, 1];
      }) });
    });
    halfDrop(long, W + r * 1.15, stampMm);
  }
  return { strokes, spots };
}

/** Strøkene av penselen i bunnen: lange, litt urolige streker som bare synes der ingen kam har gått. */
export function brushed(b, paste, { gap, rng, noise }) {
  const out = [];
  for (let y = b.y + gap * 0.5; y < b.y + b.h; y += gap * rng.range(0.6, 1.4)) {
    let x = b.x - rng.range(0, 60);
    while (x < b.x + b.w) {
      const long = rng.range(25, 90);
      const pl = [];
      for (let u = Math.max(b.x, x); u <= Math.min(b.x + b.w, x + long); u += 1) pl.push([u, y + 0.8 * noise.simplex2(u / 40, y / 9)]);
      if (pl.length > 3) out.push(...leftOver(pl, paste, () => 0, 0));
      x += long + rng.range(2, 14);
    }
  }
  return out.map((pl) => simplify(pl, 0.03));
}

/**
 * Avtrekk: to klistrede ark legges mot hverandre og trekkes fra hverandre. Luften bryter seg inn i klisteret, og det samler
 * seg i rygger som forgrener seg som elver. Ryggene vokser mot tilfeldige steder som ennå er fri (space colonization,
 * Runions, Lane og Prusinkiewicz 2007; koden er skrevet på nytt).
 * @returns {Array<{pts, width}>}  width 0–1: hvor kraftig ryggen er
 */
export function pulledVeins(b, { size, pull = 0, angle = 0, dream = 0, rng, noise }) {
  const step = size * 0.16;
  const near = size * 0.34;
  const far = size * 4;
  const count = Math.min(9000, Math.round((b.w * b.h) / (size * size * 0.11)));
  // Hvert ledig sted husker den nærmeste ryggen, så bare nye biter må sammenlignes
  const free = new SpatialHash(size * 1.5);
  const targets = Array.from({ length: count }, () => ({ x: b.x + rng.random() * b.w, y: b.y + rng.random() * b.h, d: Infinity, at: -1, done: false }));
  for (const q of targets) free.insert(q.x, q.y, q);
  const nodes = [];
  const placed = new SpatialHash(step);
  const add = (x, y, up) => {
    const i = nodes.length;
    nodes.push({ x, y, up, kids: 0, leaves: 0 });
    placed.insert(x, y, i);
    free.forEachNear(x, y, far, ({ item: q }) => {
      if (q.done) return;
      const d = Math.hypot(q.x - x, q.y - y);
      if (d < q.d) q.d = d, q.at = i;
      if (d < near) q.done = true;
    });
  };
  const roots = Math.max(1, Math.round((b.w * b.h) / (size * size * 26)));
  for (let i = 0; i < roots; i++) add(b.x + rng.random() * b.w, b.y + rng.random() * b.h, -1);
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  for (let round = 0; round < 600; round++) {
    const pullOf = new Map();
    for (const q of targets) {
      if (q.done || q.at < 0) continue;
      const v = pullOf.get(q.at) ?? [0, 0];
      v[0] += (q.x - nodes[q.at].x) / q.d;
      v[1] += (q.y - nodes[q.at].y) / q.d;
      pullOf.set(q.at, v);
    }
    let grown = 0;
    for (const [o, v] of pullOf) {
      const m = nodes[o];
      if (m.kids > 2) continue;
      let l = Math.hypot(...v) || 1;
      let [dx, dy] = [v[0] / l, v[1] / l];
      // Trekkretningen gir lange rygger på langs, og klisteret slingrer litt
      const along = dx * c + dy * s;
      dx += pull * along * c * 1.5 + 0.35 * noise.simplex2(m.x / size, m.y / size + 40) + dream * 1.4 * noise.simplex2(m.x / (size * 3), m.y / (size * 3));
      dy += pull * along * s * 1.5 + 0.35 * noise.simplex2(m.x / size + 70, m.y / size) + dream * 1.4 * noise.simplex2(m.x / (size * 3) + 50, m.y / (size * 3));
      l = Math.hypot(dx, dy) || 1;
      const [x, y] = [m.x + (dx / l) * step, m.y + (dy / l) * step];
      if (x < b.x || y < b.y || x > b.x + b.w || y > b.y + b.h) continue;
      if (placed.hasNear(x, y, step * 0.6)) continue;
      m.kids++;
      add(x, y, o);
      grown++;
    }
    if (!grown) break;
  }
  for (let i = nodes.length - 1; i >= 0; i--) {
    if (!nodes[i].kids) nodes[i].leaves = 1;
    if (nodes[i].up >= 0) nodes[nodes[i].up].leaves += nodes[i].leaves;
  }
  const most = nodes.reduce((m, q) => Math.max(m, q.leaves), 1);
  // Den tykkeste grenen fortsetter i samme strek
  const kids = nodes.map(() => []);
  nodes.forEach((q, i) => q.up >= 0 && kids[q.up].push(i));
  const out = [];
  const walk = nodes.map((q, i) => (q.up < 0 ? [i, -1] : null)).filter(Boolean);
  while (walk.length) {
    let [i, from] = walk.pop();
    const pts = from >= 0 ? [[nodes[from].x, nodes[from].y]] : [];
    const first = nodes[i].leaves;
    for (;;) {
      pts.push([nodes[i].x, nodes[i].y]);
      const next = [...kids[i]].sort((p, q) => nodes[q].leaves - nodes[p].leaves);
      for (const q of next.slice(1)) walk.push([q, i]);
      if (!next.length) break;
      i = next[0];
    }
    if (pts.length > 4) out.push({ pts, width: Math.sqrt(first / most) });
  }
  return out;
}
