// core/graining.js
// Ådring: malte årer. Hvert felt på et møbel er en flate av høydetall, og årene er nivålinjene i den. Derfor krysser de aldri
// hverandre. Lokale mål i et felt: s går på tvers av fibrene og t langs dem, i mm. DOM-fri.

import { heightField, levelLines } from './heightField.js';
import { cutAway } from './woodDetails.js';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;

/** Treslagene med teknikken de ådres med, og to mønstre som bare er pynt. */
export const GRAINS = ['oak', 'oakFlakes', 'pine', 'mahogany', 'walnut', 'birch', 'maple', 'ash', 'waves', 'fans'];
export const GRAIN_LAYOUTS = ['sheet', 'boards', 'mirrored', 'door', 'chest', 'diamond', 'rosette'];
const PLAIN = { pine: 'pine', oak: 'oak', ash: 'ash' };

/** Hjertet i en planke: buer over hverandre på midten og nesten rette linjer mot kantene. */
function heart({ W, H, rng, noise, wild }, { arch, jag = 0, wide = 0.12, wave = 1 }) {
  const o = rng.range(0, 400);
  const mid = W * (0.5 + rng.range(-0.14, 0.14));
  const depth = W * wide;
  const turn = rng.random() < 0.5 ? 1 : -1;
  return (s, t) => {
    const bend = W * 0.12 * wild * noise.simplex2(o, t / (H * 0.6));
    const d = depth * (1 + 0.7 * wild * noise.simplex2(o + 50, t / (H * 0.45)));
    const x = s - mid - bend;
    const soft = noise.simplex2(o + s / (W * 0.35), t / (W * 1.2)) * W * 0.05 * wild * wave;
    // Penselen skjelver, så toppen av buene i eik og ask blir tagget
    const rough = jag ? jag * wild * (noise.simplex2(o + 90 + s / 3.4, t / 13) + 0.4 * noise.simplex2(o + 140 + s / 1.9, t / 7)) * Math.exp(-((x / (W * 0.22)) ** 2)) : 0;
    // Buene ligger tett over hverandre på midten, og blir nesten rette mot kantene
    const rise = Math.min(arch, (0.62 * W) / H) / (1 + (x / (W * 0.3)) ** 2);
    return Math.hypot(x, d) + turn * rise * (t - H / 2) + soft + rough;
  };
}

const EYES = (n, { W, H, rng }, r0, r1) => {
  const out = [];
  for (let i = 0; i < n * 6 && out.length < n; i++) {
    const e = { s: rng.range(0, W), t: rng.range(0, H), r: rng.range(r0, r1), k: rng.range(0.8, 1.2) * (rng.random() < 0.5 ? -1 : 1) };
    if (out.every((q) => Math.hypot(q.s - e.s, (q.t - e.t) * 0.7) > (q.r + e.r) * 1.5)) out.push(e);
  }
  return out;
};

/** Høydeflaten for hvert treslag. line: avstanden mellom årene. size: hvor stort mønsteret er (1 = vanlig). */
const FIELDS = {
  oak: (f) => heart(f, { arch: 0.34 / f.size, jag: 1.3, wide: 0.06 * f.size }),
  ash: (f) => heart(f, { arch: 0.26 / f.size, jag: 0.7, wide: 0.1 * f.size }),
  pine(f) {
    const { W, H, rng, size } = f;
    const base = heart(f, { arch: 0.3 / size, wide: 0.1 * size });
    const knots = EYES(Math.max(1, Math.round((W * H) / (9000 * size))), f, 3.2 * size, 6 * size);
    const at = (s, t) => {
      let [q, lift] = [s, 0];
      for (const k of knots) {
        const [u, v] = [s - k.s, (t - k.t) / 1.7];
        const r2 = Math.max(k.r * k.r, u * u + v * v);
        q -= u * ((k.r * k.r) / r2) * Math.exp(-(Math.sqrt(r2) / k.r - 1) * 0.12);
        lift += k.r * 0.35 * Math.exp(-r2 / (k.r * k.r * 6));
      }
      return base(q, t) - lift;
    };
    at.knots = knots;
    return at;
  },
  // Kvartskåret eik: rette, kammede linjer. Speilene tørkes bort etterpå.
  oakFlakes({ W, rng, noise, wild }) {
    const o = rng.range(0, 400);
    return (s, t) => s + W * 0.03 * wild * noise.simplex2(o + s / (W * 0.8), t / (W * 1.6)) + 0.5 * wild * noise.simplex2(o + 60 + s / 9, t / 40);
  },
  // Pyramidemahogni: en fjær eller flamme der stammen delte seg
  mahogany({ W, H, rng, noise, wild, size }) {
    const o = rng.range(0, 400);
    const mid = W * (0.5 + rng.range(-0.05, 0.05));
    return (s, t) => {
      const x = Math.abs(Math.hypot(s - mid - W * 0.07 * wild * noise.simplex2(o, t / (H * 0.5)), W * 0.015));
      const drop = W * 0.95 * size * (1 - Math.exp(-x / (W * 0.24)));
      const feather = W * 0.05 * wild * noise.simplex2(o + 80 + x / (W * 0.16), t / (W * 0.5)) + W * 0.016 * wild * noise.simplex2(o + 170 + s / (W * 0.05), t / (W * 0.24));
      return 0.5 * (0.62 * t + drop + feather);
    };
  },
  // Rotnøtt: virvler rundt mange små øyne
  walnut(f) {
    const { W, H, rng, noise, wild, size, line } = f;
    const o = rng.range(0, 400);
    const big = 30 * size;
    const eyes = EYES(Math.round((W * H) / (900 * size * size)), f, 2.6 * size, 5.5 * size);
    return (s, t) => {
      let v = 0.35 * s + big * (0.5 + 0.35 * wild) * (noise.simplex2(o + s / big / 1.6, t / big / 1.9) * 0.8 + 0.3 * noise.simplex2(o + 200 + s / big / 0.6, t / big / 0.7));
      for (const e of eyes) {
        const r2 = ((s - e.s) ** 2 + (t - e.t) ** 2) / (e.r * e.r);
        if (r2 < 9) v += e.k * line * 3.4 * Math.exp(-r2);
      }
      return 0.72 * v;
    };
  },
  // Flammebjørk: fibrene går i bølger, så lyset ligger i striper på tvers
  birch({ W, rng, noise, wild, size }) {
    const o = rng.range(0, 400);
    const long = 17 * size;
    return (s, t) => {
      const ph = (TAU * (t + 0.25 * s)) / long + 2.4 * wild * noise.simplex2(o + s / (W * 0.45), t / (W * 0.8));
      return s + 1.9 * size * Math.sin(ph) * (0.7 + 0.5 * noise.simplex2(o + 90 + s / 40, t / 50)) + W * 0.04 * wild * noise.simplex2(o + 40, t / (W * 1.4));
    };
  },
  // Fugleøyelønn: små øyne i en rolig flate
  maple(f) {
    const { W, H, rng, noise, wild, size, line } = f;
    const o = rng.range(0, 400);
    const eyes = EYES(Math.round((W * H) / (260 * size * size)), f, 1.5 * size, 2.7 * size);
    return (s, t) => {
      let v = s + W * 0.05 * wild * noise.simplex2(o + s / (W * 0.5), t / (W * 0.9)) + 1.2 * wild * noise.simplex2(o + 60 + s / 14, t / 26);
      for (const e of eyes) {
        const r2 = ((s - e.s) ** 2 + ((t - e.t) * 0.8) ** 2) / (e.r * e.r);
        if (r2 < 9) v += e.k * Math.max(line * 1.7, e.r * 1.3) * Math.exp(-r2);
      }
      return v;
    };
  },
  // Pynt: en bred kam svinges fram og tilbake i striper
  waves({ rng, noise, wild, size }) {
    const o = rng.range(0, 400);
    const long = 26 * size;
    return (s, t) => 0.6 * (s + 0.3 * long * Math.sin((TAU * t) / long + 0.8 * wild * noise.simplex2(o, t / long / 3)) * (1 + 0.25 * wild * noise.simplex2(o + 30, t / long / 2)));
  },
};

/** Pynt: kammen dreies rundt i halvsirkler, i rader der den nederste ligger øverst. */
function fanLines({ W, H, size, line, rng, noise, wild, between, flow }) {
  const n = Math.max(1, Math.round(W / (30 * size)));
  const R = W / n / 2;
  const [step, o] = [R / 2, rng.range(0, 400)];
  const shift = (j) => (Math.abs(j) % 2 ? R : 0);
  const mids = (j) => Array.from({ length: n + 2 }, (_, i) => (i - 0.5) * 2 * R + shift(j));
  const rows = Math.ceil(H / step) + 2;
  // Hører punktet til viften, eller ligger en vifte i en rad foran over det?
  const hidden = (x, y, j) => {
    for (let k = j - 1; k >= Math.max(-3, j - 3); k--) for (const m of mids(k)) if (Math.hypot(x - m, y - k * step) < R - 1e-6) return true;
    return false;
  };
  const groups = Array.from({ length: between + 1 }, () => []);
  for (let j = -2; j < rows; j++) for (const m of mids(j)) {
    let k = 0;
    for (let r = R - 0.02; r > line * 0.5; r -= line / (between + 1), k++) {
      const turns = Math.max(12, Math.ceil((Math.PI * r) / 0.7));
      let run = [];
      const out = groups[k % (between + 1)];
      for (let i = 0; i <= turns; i++) {
        const a = (i / turns) * Math.PI;
        const q = r * (1 + 0.035 * wild * noise.simplex2(o + m + j * 9, a * 1.5) * (1 - r / R));
        const [x, y] = [m + q * Math.cos(a), j * step + q * Math.sin(a)];
        if (hidden(x, y, j)) {
          if (run.length > 1) out.push(run);
          run = [];
        } else run.push(flow ? flow([x, y]) : [x, y]);
      }
      if (run.length > 1) out.push(run);
    }
  }
  return groups;
}

/** Speilene i eik: lyse flak på skrå over fibrene, størst først. */
function flakes({ W, H, rng, size, wild }, share) {
  const out = [];
  const slant = rng.random() < 0.5 ? 1 : -1;
  const n = Math.round(((W * H) / (150 * size * size)) * share);
  for (let i = 0; i < n * 3 && out.length < n; i++) {
    const big = 1 - i / (n * 3);
    const l = size * mix(3, 17, big ** 2) * rng.range(0.7, 1.2);
    const w = size * mix(0.9, 2.4, big) * rng.range(0.7, 1.1);
    const [s, t] = [rng.range(0, W), rng.range(0, H)];
    if (out.some((q) => Math.hypot(q.s - s, q.t - t) < (q.l + l) * 0.36 + 0.8)) continue;
    const a = slant * (0.45 + 0.35 * wild * rng.range(-1, 1)) + (rng.random() < 0.12 ? 0.7 : 0);
    const bow = rng.range(-0.18, 0.18) * wild;
    const [c, d] = [Math.cos(a), Math.sin(a)];
    const at = (u, side) => {
      const [x, y] = [(u - 0.5) * l, bow * l * (4 * u * (1 - u)) + (side * w * Math.sin(Math.PI * u) ** 0.7) / 2];
      return [s + x * c - y * d, t + x * d + y * c];
    };
    const us = Array.from({ length: 9 }, (_, k) => k / 8);
    const ring = [...us.map((u) => at(u, 1)), ...us.slice(1, -1).reverse().map((u) => at(u, -1))];
    out.push({ s, t, l, ring: [...ring, ring[0]] });
  }
  return out;
}

/**
 * Årene i ett felt.
 * @param {object} o  W og H (mm), grain, line (avstand), size, wild 0–1.5 (uro), contrast 0–1 (tette og åpne partier), worn 0–1
 *   (slitt kam), between (ekstra streker mellom årene, for foto), flow (flytt(punkt) i lokale mål, for fantasi), rng, noise
 * @returns {{ groups: [][], marks: [] }}  linjer i lokale mål. groups[0] er årene, resten ligger mellom dem. marks: speil og kvister
 */
export function grainField(o) {
  const { W, H, line, contrast, worn, rng, noise, between = 0, flow } = o;
  const size = Math.min(o.size, Math.max(0.35, Math.min(W, H) / 40)); // små felt får små mønstre
  const o1 = rng.range(0, 400);
  if (o.grain === 'fans') return { groups: fanLines({ ...o, size, between }).map((g) => g.flatMap((pl, i) => wear(pl, worn, noise, o1 + (i % 97) * 7.3))), marks: [] };
  const at = FIELDS[o.grain]({ ...o, size });
  const b = { x: 0, y: 0, w: W, h: H };
  const cell = Math.max(0.4, Math.min(1, line * 0.45));
  const [grid] = heightField(b, cell, flow ? (x, y) => at(...flow([x, y])) : at);
  let [lo, hi] = [Infinity, -Infinity];
  for (const v of grid.data) [lo, hi] = [Math.min(lo, v), Math.max(hi, v)];
  const groups = Array.from({ length: between + 1 }, () => []);
  let id = 0;
  const lay = (v, step) => {
    for (let k = 0; k <= between; k++) for (const pl of levelLines(grid, v + (k / (between + 1)) * step, Math.min(3, line * 1.5))) groups[k].push(...wear(pl, worn, noise, o1 + (id++ % 97) * 7.3));
  };
  for (let v = lo + line * rng.range(0.2, 0.9); v < hi; ) {
    // Tett vinterved og åpen sommerved, som i årringer
    const step = line * Math.max(0.35, 1 + contrast * (0.75 * Math.sin(v / (line * 1.9)) + 0.6 * noise.simplex2(o1, v / (line * 5))));
    lay(v, step);
    v += step;
  }
  let marks = [];
  if (o.grain === 'oakFlakes') {
    marks = flakes({ ...o, size }, 1).map((q) => q.ring);
    for (let k = 0; k < groups.length; k++) groups[k] = cutAway(groups[k], marks.map((ring) => ({ ring })), 0.6);
  } else if (at.knots) {
    const oval = (k, r) => Array.from({ length: 25 }, (_, i) => [k.s + r * Math.cos((i / 24) * TAU), k.t + 1.25 * r * Math.sin((i / 24) * TAU) * (1 + 0.04 * Math.sin((i / 24) * TAU * 3))]);
    const holes = at.knots.map((k) => ({ ring: oval(k, k.r * 1.04) }));
    for (let k = 0; k < groups.length; k++) groups[k] = cutAway(groups[k], holes, 0.6);
    marks = at.knots.flatMap((k) => Array.from({ length: Math.max(1, Math.min(6, Math.floor((k.r * 0.86) / line))) }, (_, i) => oval(k, k.r * 0.86 - i * line)));
  }
  return { groups, marks };
}

/** En slitt kam slipper fargen her og der: linjen får korte opphold langs veien. */
function wear(pl, worn, noise, id) {
  if (!worn) return [pl];
  const out = [];
  let run = [];
  let at = 0;
  const edge = 1 - 1.25 * worn;
  for (let i = 0; i < pl.length; i++) {
    const far = i ? Math.hypot(pl[i][0] - pl[i - 1][0], pl[i][1] - pl[i - 1][1]) : 0;
    const n = Math.max(1, Math.ceil(far / 1.5));
    for (let k = i ? 1 : n; k <= n; k++) {
      const q = i ? [mix(pl[i - 1][0], pl[i][0], k / n), mix(pl[i - 1][1], pl[i][1], k / n)] : pl[0];
      at += far / n;
      if (noise.simplex2(id, at / 13) > edge) {
        if (run.length > 1) out.push(run);
        run = [];
      } else run.push(q);
    }
  }
  if (run.length > 1) out.push(run);
  return out;
}

export const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];
/** Et rektangulært felt. across: fibrene ligger vannrett. flip og turn: speilvendt på tvers og langs, som speilstilt finér. */
export const rect = (x, y, w, h, o = {}) => {
  const { across = false, flip = false, turn = false } = o;
  const [W, H] = across ? [h, w] : [w, h];
  return { ...o, ring: box(x, y, w, h), W, H, place: ([s, t]) => {
    const [u, v] = [flip ? W - s : s, turn ? H - t : t];
    return across ? [x + v, y + u] : [x + u, y + h - v];
  } };
};
const round = (x, y, r, n = 32) => Array.from({ length: n + 1 }, (_, i) => [x + r * Math.cos((i / n) * TAU), y + r * Math.sin((i / n) * TAU)]);
const inset = (r, d) => box(r[0][0] + d, r[0][1] + d, r[1][0] - r[0][0] - 2 * d, r[2][1] - r[1][1] - 2 * d);

/**
 * Feltene på møbelet: { ring, W, H, place, twin, frame }. twin: felt med samme tall får samme årer. frame: ramme, ikke fylling.
 * edges: kanter og lister. trims: beslag, som også skjuler årene under seg.
 */
export function grainLayout(kind, b, { count, gap = 0 }) {
  const { x, y, w, h } = b;
  const [fields, edges, trims] = [[], [], []];
  const n = Math.max(1, Math.round(count));
  if (kind === 'boards') {
    const each = (w - gap * (n - 1)) / n;
    for (let i = 0; i < n; i++) fields.push(rect(x + i * (each + gap), y, each, h));
  } else if (kind === 'mirrored') {
    // Finér legges opp som en bok: naboen er speilbildet
    const cols = Math.max(2, n + (n % 2));
    const rows = h / w > 1.1 || cols > 2 ? 2 : 1;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) fields.push(rect(x + (i * w) / cols, y + (j * h) / rows, w / cols, h / rows, { flip: i % 2 === 1, turn: j % 2 === 0, twin: 1 }));
  } else if (kind === 'door') {
    const cols = w > 60 ? 2 : 1;
    const s = Math.min(w, h) * 0.12; // bredden på rammen
    const pw = (w - s * (cols + 1)) / cols;
    const rows = Math.max(1, Math.min(4, n));
    const free = h - s * (rows + 1);
    // De nederste fyllingene er lavere, som i en vanlig fyllingsdør
    const parts = Array.from({ length: rows }, (_, j) => (j === rows - 1 && rows > 1 ? 0.7 : 1));
    const sum = parts.reduce((a, q) => a + q, 0);
    fields.push(rect(x, y, s, h, { frame: true }), rect(x + w - s, y, s, h, { frame: true }));
    let top = y;
    for (let j = 0; j <= rows; j++) {
      fields.push(rect(x + s, top, w - 2 * s, s, { frame: true, across: true }));
      top += s;
      if (j === rows) break;
      const ph = (free * parts[j]) / sum;
      for (let i = 0; i < cols; i++) {
        const px = x + s + i * (pw + s);
        if (i) fields.push(rect(px - s, top, s, ph, { frame: true }));
        const outer = box(px, top, pw, ph);
        const list = Math.min(4, s * 0.3);
        const inner = inset(outer, list);
        fields.push(rect(inner[0][0], inner[0][1], pw - 2 * list, ph - 2 * list, { flip: i === 1, twin: 10 + j }));
        edges.push(inset(outer, list * 0.45), ...[0, 1, 2, 3].map((k) => [outer[k], inner[k]]));
      }
      top += ph;
    }
  } else if (kind === 'chest') {
    const leg = Math.min(h * 0.09, w * 0.09);
    const lid = Math.min(h * 0.05, 9);
    const rows = Math.max(1, n);
    const s = Math.min(w, h) * 0.045;
    const [top, tall] = [y + lid, h - lid - leg];
    fields.push(rect(x, y, w, lid, { frame: true, across: true }));
    const bx = x + w * 0.025;
    const bw = w * 0.95;
    fields.push(rect(bx, top, s, tall + leg, { frame: true }), rect(bx + bw - s, top, s, tall + leg, { frame: true }));
    const dh = (tall - s * (rows + 1)) / rows;
    for (let j = 0; j <= rows; j++) {
      const yy = top + j * (dh + s);
      fields.push(rect(bx + s, yy, bw - 2 * s, s, { frame: true, across: true }));
      if (j === rows) break;
      fields.push(rect(bx + s, yy + s, (bw - 2 * s) / 2, dh, { across: true, turn: true, twin: 20 + j, seam: true }), rect(bx + bw / 2, yy + s, (bw - 2 * s) / 2, dh, { across: true, twin: 20 + j, seam: true }));
      edges.push(box(bx + s, yy + s, bw - 2 * s, dh));
      const cy = yy + s + dh / 2;
      const r = Math.min(dh * 0.16, w * 0.028);
      for (const k of [-0.27, 0.27]) trims.push(round(x + w / 2 + k * bw, cy, r), round(x + w / 2 + k * bw, cy, r * 0.62));
      trims.push(round(x + w / 2, cy - r * 0.35, r * 0.42, 18));
    }
  } else if (kind === 'diamond') {
    // Fire trekanter eller ruter som møtes i midten
    const cols = Math.max(1, Math.min(6, Math.round(Math.sqrt(n))));
    const rows = Math.max(1, Math.round((cols * h) / w));
    const [cw, ch] = [w / cols, h / rows];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) for (const [fx, fy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const [cx, cy] = [x + (i + 0.5) * cw, y + (j + 0.5) * ch];
      const [hw, hh] = [cw / 2, ch / 2];
      // Fibrene går på skrå, speilvendt i hvert kvarter
      const d = Math.hypot(hw, hh);
      const [ux, uy] = [hw / d, hh / d];
      const W = (2 * hw * hh) / d;
      const place = ([s, t]) => {
        const [u, v] = [t, s - W / 2];
        const [px, py] = [u * ux - v * uy, hh - u * uy - v * ux];
        return [cx + (fx ? 1 : -1) * px, cy + (fy ? 1 : -1) * py];
      };
      fields.push({ ring: box(fx ? cx : cx - hw, fy ? cy : cy - hh, hw, hh), W, H: d, place, twin: 30 });
    }
  } else if (kind === 'rosette') {
    const m = Math.max(4, n * 2);
    const [cx, cy, R] = [x + w / 2, y + h / 2, Math.min(w, h) / 2];
    const a = Math.PI / m; // halve vinkelen
    const W = 2 * R * Math.tan(a);
    for (let i = 0; i < m; i++) {
      const mid = ((i + 0.5) / m) * TAU - Math.PI / 2;
      const [c, d] = [Math.cos(mid), Math.sin(mid)];
      const flip = i % 2 ? -1 : 1;
      const at = (r, e) => [cx + r * Math.cos(mid + e), cy + r * Math.sin(mid + e)];
      fields.push({ ring: [[cx, cy], ...Array.from({ length: 9 }, (_, k) => at(R, a * (k / 4 - 1))), [cx, cy]], W, H: R, twin: 40, place: ([s, t]) => {
        const v = flip * (s - W / 2);
        return [cx + t * c - v * d, cy + t * d + v * c];
      } });
    }
  } else fields.push(rect(x, y, w, h));
  if (kind !== 'sheet') edges.push(...fields.filter((f) => !f.seam).map((f) => f.ring));
  return { fields, edges: onceEach(edges), trims };
}
/** Felles kanter mellom felt tegnes bare én gang. */
export function onceEach(edges) {
  const seen = new Set();
  const key = (q) => q.map((v) => v.toFixed(2)).join();
  return edges.flatMap((pl) => {
    const out = [[]];
    for (let i = 1; i < pl.length; i++) {
      const k = [key(pl[i - 1]), key(pl[i])].sort().join('|');
      if (seen.has(k)) { out.push([]); continue; }
      seen.add(k);
      if (!out.at(-1).length) out.at(-1).push(pl[i - 1]);
      out.at(-1).push(pl[i]);
    }
    return out.filter((q) => q.length > 1);
  });
}

/** Rammen er av et enkelt treslag når fyllingen er av et rotete. */
export const quietWood = (grain) => PLAIN[grain] ?? (grain === 'oakFlakes' ? 'oakFlakes' : grain === 'waves' || grain === 'fans' ? 'waves' : 'oakFlakes');
