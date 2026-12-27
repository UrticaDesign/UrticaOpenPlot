// core/scales.js
// Skjell hos slanger, øgler og fisker. Skjellene ligger i forskjøvne rader langs kroppen, og bakkanten av hvert skjell
// ligger over forkanten av det neste. Raden og plassen til hvert skjell styrer også mønsteret i huden. DOM-fri.

import { centroid } from './convex.js';
import { frame, insetEach, pointCells } from './crackNet.js';
import { chaikin } from './polyline.js';
import { cutAway } from './woodDetails.js';
import { through } from './wings.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const tri = (v) => 1 - 4 * Math.abs(v - Math.floor(v) - 0.5); // −1 … 1

/*
 * family: 'snake' | 'lizard' | 'fish'. shape: formen på skjellet. long: lengden i forhold til bredden. lap: hvor mye av skjellet
 * som dekkes. columns: skjell over ryggen fra side til side. mark(s, t, q): 0 = lyst, 1 = mørkt, der s er plassen langs
 * kroppen i skjellbredder og t er −1 til 1 fra side til side (0 er midten av ryggen, eller sidelinjen hos fisk).
 * Formene er anslag etter beskrivelser av arten, ikke målinger.
 */
export const SCALES = {
  adder: { family: 'snake', shape: 'lance', long: 1.75, keel: true, columns: 15, mark: (s, t, q) => (Math.abs(t - 0.2 * tri(s / 11)) < 0.17 ? 1 : Math.abs(t) > 0.56 && Math.abs(t) < 0.8 && Math.abs(tri(s / 11 + (t > 0 ? 0.5 : 0))) > 0.62 && tri(s / 11) * t < 0 ? 1 : 0) },
  grass: { family: 'snake', shape: 'lance', long: 1.6, keel: true, columns: 15, mark: (s, t, q) => ([-0.62, -0.2, 0.2, 0.62].some((c, i) => Math.abs(t - c) < 0.07 && Math.abs(tri(s / 6 + (i % 2) * 0.5)) > 0.55 && tri(s / 6 + (i % 2) * 0.5) > 0) && q.luck > 0.15 ? 1 : 0) },
  python: { family: 'snake', shape: 'round', long: 1.3, columns: 24, mark: (s, t, q) => (Math.abs(t) > 0.86 ? 0 : q.noise(s / 13, t * 2.6) > 0.05 + 0.25 * Math.abs(t) ? 1 : 0) },
  viviparous: { family: 'lizard', shape: 'grain', long: 1.45, keel: true, columns: 26, mark: (s, t, q) => (Math.abs(t) < 0.045 || (Math.abs(t) > 0.48 && Math.abs(t) < 0.76 && q.noise(s / 3, t * 6) > -0.35) || (q.noise(s / 2.2 + 40, t * 9) > 0.62) ? 1 : 0) },
  slowworm: { family: 'lizard', shape: 'round', long: 1.05, gloss: true, columns: 15, mark: (s, t) => (Math.abs(t) < 0.05 || Math.abs(t) > 0.72 ? 1 : 0) },
  chameleon: { family: 'lizard', grains: true, columns: 26, mark: (s, t, q) => (q.noise(s / 10, t * 2.2) > 0.32 ? 1 : 0) },
  carp: { family: 'fish', shape: 'fan', long: 1.05, rings: 1, columns: 13, mark: () => 0 },
  perch: { family: 'fish', shape: 'fan', long: 0.95, comb: true, rings: 0.45, columns: 24, mark: (s, t, q) => (tri(s / 13 + 0.05 * q.noise(t * 2, 3)) > 0.35 + 0.6 * Math.max(0, t) + 0.25 * Math.max(0, -t - 0.75) ? 1 : 0) },
  salmon: { family: 'fish', shape: 'round', long: 1.15, rings: 0.4, columns: 34, mark: (s, t, q) => (t < -0.08 && q.noise(s / 2.6, t * 11) > 0.66 ? 1 : 0) },
};
export const SCALE_KINDS = Object.keys(SCALES);

const half = {
  lance: [[0, 0], [0.62, 0.1], [1, 0.42], [0.84, 0.72], [0.36, 0.95], [0, 1]],
  round: [[0, 0], [0.72, 0.09], [1, 0.42], [0.9, 0.72], [0.52, 0.94], [0, 1]],
  fan: [[0, 0], [0.78, 0.08], [1.02, 0.4], [0.96, 0.68], [0.66, 0.9], [0, 1.0]],
  grain: [[0, 0.02], [0.62, 0.08], [0.94, 0.32], [0.94, 0.68], [0.62, 0.92], [0, 0.98]],
};
const RINGS = Object.fromEntries(Object.entries(half).map(([k, h]) => {
  const right = through([[-h[1][0], h[1][1]], ...h, [-h.at(-2)[0], h.at(-2)[1]]], 4).slice(4, -4);
  return [k, [...right, ...right.slice(1, -1).reverse().map(([a, l]) => [-a, l]), right[0]]];
}));

/** Veien kroppen følger: buktende nedover arket, eller i en spiral ut fra midten. Gir punkt og retning for hver lengde. */
export function bodyPath(b, { form, width, noise, seed, wave = 1 }) {
  const pts = [];
  const m = width * 0.62;
  if (form === 'coil') {
    const R = Math.min(b.w, b.h) / 2 - m;
    // På et høyt ark blir spiralen litt avlang
    const [tall, broad] = [Math.min(1.3, Math.max(1, (b.h - 2 * m) / (b.w - 2 * m))), Math.min(1.3, Math.max(1, (b.w - 2 * m) / (b.h - 2 * m)))];
    const pitch = width * 1.16;
    const r0 = width * 0.95;
    const turns = Math.max(0.6, (R - r0) / pitch);
    // Hodet hviler innerst
    for (let a = 0; a <= turns * TAU; a += 0.04) {
      const r = r0 + (pitch * a) / TAU;
      pts.push([b.x + b.w / 2 + Math.cos(a + seed) * broad * r * (1 + 0.012 * wave * noise.simplex2(Math.cos(a) + seed, Math.sin(a))), b.y + b.h / 2 + Math.sin(a + seed) * tall * r]);
    }
  } else {
    // Rette strekk og halvsirkler, myket opp så ingen strekk blir helt rette
    const rows = Math.max(1, Math.round((b.h - 2 * m) / (width * 1.95)));
    const step = (b.h - 2 * m) / rows;
    const r = step / 2;
    const [xa, xb] = [b.x + m + r, b.x + b.w - m - r];
    for (let i = 0; i <= rows; i++) {
      const y = b.y + m + i * step;
      const right = i % 2 === 0;
      const [from, to] = right ? [i ? xa : b.x + m, i < rows ? xb : b.x + b.w - m] : [i ? xb : b.x + b.w - m, i < rows ? xa : b.x + m];
      const n = Math.max(2, Math.ceil(Math.abs(to - from) / 2));
      for (let k = 0; k <= n; k++) pts.push([mix(from, to, k / n), y + step * 0.13 * wave * Math.sin((k / n) * TAU) * (i % 2 ? 1 : -1)]);
      if (i < rows) for (let k = 1; k < 30; k++) {
        const a = -Math.PI / 2 + (k / 30) * Math.PI;
        pts.push([(right ? xb : xa) + (right ? 1 : -1) * Math.cos(a) * r, y + r + Math.sin(a) * r]);
      }
    }
  }
  const line = chaikin(pts, 1);
  const len = [0];
  for (let i = 1; i < line.length; i++) len.push(len[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const at = (s) => {
    const v = clamp(s, 0, len.at(-1));
    let [lo, hi] = [0, len.length - 1];
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (len[mid] <= v) lo = mid;
      else hi = mid;
    }
    const t = (v - len[lo]) / (len[hi] - len[lo] || 1);
    return [mix(line[lo][0], line[hi][0], t), mix(line[lo][1], line[hi][1], t)];
  };
  return {
    length: len.at(-1),
    at,
    turn: (s) => {
      const [p, q] = [at(s - width * 0.2), at(s + width * 0.2)];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      return [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    },
  };
}

/** Hodet til en slange eller stålorm, sett ovenfra. Snuten peker mot −s. Mål i kroppsbredder. */
function snakeHead(kind, level) {
  const wide = kind === 'adder' ? 1.12 : kind === 'python' ? 1.05 : kind === 'grass' ? 0.98 : 0.82;
  const L = kind === 'slowworm' ? 1.05 : 1.5;
  const side = through([[0, -L], [0.2 * wide, -L * 0.96], [0.36 * wide, -L * 0.72], [0.5 * wide, -L * 0.36], [0.49 * wide, -L * 0.16], [0.4, 0]], 7);
  // Bakhodet er åpent, for der fortsetter skjellene
  const outline = [...side.slice(1).reverse().map(([a, l]) => [-a, l]), ...side];
  const ring = [...outline, [0.2, -0.1], [0, -0.14], [-0.2, -0.1], outline[0]];
  const both = (pl) => [pl, pl.map(([a, l]) => [-a, l])];
  const lines = [];
  const dark = [];
  const eyeAt = [0.33 * wide, -L * 0.62];
  for (const s of [-1, 1]) for (const f of level > 1 ? [1, 0.55] : [1]) lines.push(Array.from({ length: 19 }, (_, i) => [s * eyeAt[0] + Math.cos((i / 18) * TAU) * 0.055 * f, eyeAt[1] + Math.sin((i / 18) * TAU) * 0.085 * f]));
  lines.push(...both(through([[0.07, -L * 0.985], [0.1, -L * 0.95], [0.12, -L * 0.96]], 4)));
  if (level > 1) {
    // De store platene på hodet
    lines.push(through([[-0.2 * wide, -L * 0.8], [0, -L * 0.77], [0.2 * wide, -L * 0.8]], 5), [[0, -L * 0.98], [0, -L * 0.77]], ...both(through([[0.1, -L * 0.77], [0.13, -L * 0.6], [0.08, -L * 0.47], [0, -L * 0.43]], 5)), ...both(through([[0.13, -L * 0.6], [0.24 * wide, -L * 0.56]], 3)), ...both(through([[0.08, -L * 0.47], [0.26 * wide, -L * 0.4], [0.24, -L * 0.22], [0.06, -L * 0.16], [0, -L * 0.2]], 5)), [[0, -L * 0.43], [0, -L * 0.2]]);
  }
  if (level > 2) for (let i = 0; i < 16; i++) for (const s of [-1, 1]) {
    const f = 0.12 + i * 0.05;
    const l = -L * (1 - f);
    const w = side.reduce((m, q) => (Math.abs(q[1] - l) < Math.abs(m[1] - l) ? q : m), side[0])[0];
    dark.push([[s * w * 0.97, l], [s * w * (0.8 - 0.05 * (i % 3)), l + 0.02]]);
  }
  if (kind === 'adder' && level > 1) for (let i = 0; i < 7; i++) dark.push(...both([[0.03 + i * 0.022, -L * (0.2 - i * 0.012)], [0.16 + i * 0.025, -L * (0.02 + i * 0.003)]]));
  return { ring, outline, lines, dark };
}

/**
 * Skjell i rammen b.
 * @param {object} o  size: bredden på ett skjell (mm). form: 'skin' (hele arket), 'winding' eller 'coil' (en hel kropp). width: bredden på kroppen (mm)
 *   level 1–4, gap: avstand mellom strekene i mørke skjell (mm), uneven 0–2, angle (°), fantasy 0–1, rng, noise
 * @returns {{main, inner, dark, fine, cells, solids}} cells: [ring, …dekket av], bakerst først
 */
export function scales(kind, b, { form = 'skin', size, width = 26, level = 3, gap = 0.7, uneven = 1, angle = 0, marks = true, fantasy = 0, rng, noise }) {
  const q0 = SCALES[kind];
  const k = rng.range(0, 500);
  const fish = q0.family === 'fish';
  const out = { main: [], inner: [], dark: [], fine: [], cells: [] };
  const [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2];
  const warpSize = Math.max(b.w, b.h) * 0.45;
  const body = form !== 'skin';
  let place;
  let plan;
  let extra = null;
  if (body) {
    const path = bodyPath(b, { form, width, noise, seed: k, wave: uneven });
    const w = size ?? (width * Math.PI) / 2 / q0.columns;
    const W = (s) => (width / 2) * clamp(0.74 + (0.26 * (s - width)) / (width * 3), 0.74, 1) * Math.pow(clamp((path.length - s) / (path.length * 0.5), 0.02, 1), 0.75);
    const headAt = width * 1.45;
    place = (s, t) => {
      const [x, y] = path.at(s);
      const [dx, dy] = path.turn(s);
      const off = W(s) * Math.sin(clamp(t, -1, 1) * Math.PI * 0.5);
      return [x - dy * off, y + dx * off];
    };
    plan = { from: headAt - width * 0.25, to: path.length, columns: Math.max(5, Math.round((width * Math.PI) / 2 / w)), width: W, sheet: false };
    extra = { path, headAt, W };
  } else {
    // Hele arket er hud. Hos fisk går kroppen bortover, hos slanger og øgler nedover.
    const turn = (angle * Math.PI) / 180 + (fish ? 0 : Math.PI / 2);
    const [c, s0] = [Math.cos(turn), Math.sin(turn)];
    const span = Math.abs(b.w * s0) + Math.abs(b.h * c) + warpSize * 0.24;
    const run = Math.abs(b.w * c) + Math.abs(b.h * s0) + warpSize * 0.24;
    const bow = 0.1 * uneven + 0.2 * fantasy;
    place = (s, t) => {
      const [u, v] = [s - run / 2, (t * span) / 2];
      const [x, y] = [cx + u * c - v * s0, cy + u * s0 + v * c];
      return [x + warpSize * bow * noise.simplex2(x / warpSize / 1.6 + k, y / warpSize / 1.6), y + warpSize * bow * noise.simplex2(x / warpSize / 1.6, y / warpSize / 1.6 - k)];
    };
    plan = { from: -size, to: run + size, columns: Math.ceil(span / size), width: () => span / 2, sheet: true, span };
  }
  const info = { noise: (x, y) => noise.simplex2(x + k, y - k), luck: 0 };

  if (q0.grains) grains();
  else rows();
  if (extra) {
    const { path, W, headAt } = extra;
    for (const side of [-1, 1]) {
      const edge = [];
      for (let s = headAt - width * 0.25; ; s += 1) {
        const v = Math.min(s, path.length);
        edge.push(s >= path.length ? path.at(v) : place(v, side));
        if (s >= path.length) break;
      }
      out.main.push(edge);
    }
    // Skjellene ytterst stikker ikke utenfor kroppen
    head();
  }
  return out;

  function rows() {
    const list = [];
    const full = plan.columns;
    let columns = full;
    let next = plan.from;
    for (let i = 0; next < plan.to && i < 4000; i++) {
      const s = next;
      // Halen er smalere og har færre rader langs kroppen, så skjellene der ikke blir uendelig små
      if (body) while (columns > 5 && columns - 1 > full * (0.06 + (0.94 * plan.width(s)) / (width / 2))) columns--;
      const w = body ? (plan.width(s) * Math.PI) / columns : plan.span / columns;
      const row = Math.max(0.4, (w * q0.long) / (q0.shape === 'grain' ? 1.86 : 2.5));
      const L = Math.max(1, w * q0.long);
      const off = i % 2 ? 0.5 : 0;
      const line = [];
      const n = columns;
      for (let j = 0; j < n + 1; j++) {
        const t = ((j + off) / n) * 2 - 1;
        const [jx, jl, jr, luck, fat] = [rng.range(-0.06, 0.06), rng.range(-0.05, 0.05), rng.range(-0.05, 0.05), rng.random(), rng.range(0.96, 1.05)];
        if (Math.abs(t) > (body ? 0.94 : 1.001)) continue;
        const at = ([a, l]) => place(s + (l - 0.5 + jl * uneven) * L, t + (a * fat + jx * uneven + jr * uneven * (l - 0.5) * 2) / n);
        const ring = RINGS[q0.shape].map(at);
        if (plan.sheet && !ring.some(([x, y]) => x > b.x && y > b.y && x < b.x + b.w && y < b.y + b.h)) continue;
        info.luck = luck;
        const mark = marks && q0.mark(s / (body ? (width * Math.PI) / 2 / full : w), t, info);
        line.push({ ring, at, w, t, n, mark, seed: luck, facing: body ? Math.cos(clamp(t, -1, 1) * Math.PI * 0.5) : 1 });
      }
      list.push(line);
      next += row;
    }
    const thin = [];
    for (let i = list.length - 1; i >= 0; i--) list[i].forEach((e) => {
      // Skjellene nærmere hodet ligger øverst
      const covers = [1, 2, 3].flatMap((d) => (list[i - d] ?? []).filter((q) => Math.abs(q.t - e.t) * e.n < 2.6).map(({ ring }) => ({ ring })));
      const cut = (lines, least = 0.25) => cutAway(lines, covers, least);
      out.main.push(...cut([e.ring]));
      out.cells.push([e.ring, ...covers.map((h) => h.ring)]);
      if (e.w < 0.9 || level === 1) return;
      const seen = q0.shape === 'grain' ? 0.08 : 0.42; // så langt inn begynner den synlige delen
      const inner = [];
      if (q0.keel && e.w > 1.3) inner.push([[0, seen], [0.02 * (e.seed - 0.5), 0.7], [0, 0.96]]);
      // Karpen har verken kjøl eller flekker, så nivå 2 får én vekstring i hvert skjell
      if (level === 2 && kind === 'carp') inner.push(RINGS[q0.shape].filter((_, m) => m > 5 && m < 35).map(([a, l]) => [a * 0.66, 0.42 + (l - 0.42) * 0.66]));
      if (level > 2 && q0.rings) {
        const n = Math.round(clamp((e.w * 0.36 * q0.rings) / Math.max(0.55, gap), 1, 9));
        for (let r = 1; r <= n; r++) {
          const f = 1 - (r * 0.62) / (n + 0.6) - 0.02 * Math.sin(e.seed * 60 + r);
          inner.push(RINGS[q0.shape].filter((_, m) => m > 5 && m < 35).map(([a, l]) => [a * f, 0.42 + (l - 0.42) * f]));
        }
      }
      if (level > 3 && q0.rings && e.w > 4) for (let r = -3; r <= 3; r++) inner.push([[r * 0.1, 0.5], [r * 0.27, 0.93 - 0.02 * r * r]]);
      // Skjell uten vekstringer får en myk skygge langs den ene siden
      if (level > 3 && !q0.rings && e.w > 1.6) for (const f of [0.78, 0.56]) inner.push(RINGS[q0.shape].filter((_, m) => m > 3 && m < 17).map(([a, l]) => [a * f, 0.5 + (l - 0.5) * f]));
      if (fantasy > 0.3 && e.w > 2.5) for (let r = 1; r < 4; r++) inner.push(RINGS[q0.shape].map(([a, l]) => [a * (1 - r * 0.24), 0.62 + (l - 0.62) * (1 - r * 0.24)]));
      if (q0.comb && e.w > 4) {
        const teeth = Math.round(clamp(e.w * 1.1, 5, 17));
        for (let r = 0; r < teeth; r++) {
          const a = mix(-0.8, 0.8, r / (teeth - 1));
          const l = 1 - 0.32 * Math.abs(a) ** 2.4;
          inner.push([[a, l - 0.015], [a * 1.05, l + 0.07]]);
        }
      }
      if (q0.gloss && level > 2 && e.w > 1.6) inner.push([[-0.45, 0.86], [-0.6, 0.72], [-0.62, 0.55]]);
      out.inner.push(...cut(inner.map((pl) => pl.map(e.at))));
      // Mørke skjell fylles med streker på langs
      if (e.mark) {
        const n = Math.max(2, Math.round((e.w * Math.max(0.35, e.facing)) / gap));
        const strokes = [];
        for (let r = 0; r < n; r++) {
          const a = ((r + 0.5) / n) * 2 - 1;
          const end = q0.shape === 'lance' ? 1 - 0.52 * Math.abs(a) ** 1.3 : 1 - 0.36 * Math.abs(a) ** 2.2;
          strokes.push([[a * 0.94, seen - 0.12], [a * 0.92, (seen + end) / 2], [a * 0.86, end - 0.04]]);
        }
        out.dark.push(...cut(strokes.map((pl) => pl.map(e.at))));
      } else if (level > 2 && e.w > (body && e.facing > 0.62 ? 2.4 : 1.4)) {
        // Skyggen under skjellet foran
        const n = Math.max(2, Math.round(e.w / (gap * (level > 3 ? 1.2 : 2))));
        for (let r = 0; r < n; r++) {
          const a = ((r + 0.5) / n) * 2 - 1;
          const len = (0.14 + 0.1 * ((e.seed * 97 * (r + 1)) % 1)) * (e.facing < 0.6 ? 1.6 : 1);
          thin.push(...cut([[[a * 0.9, seen - 0.1], [a * 0.88, seen + 0.12 * Math.abs(a) + len]].map(e.at)], 0.3));
        }
      }
    });
    out.fine = thin;
  }

  // Runde korn i ulik størrelse, som på en kameleon
  function grains() {
    const box = body ? { x: plan.from, y: -1, w: plan.to - plan.from, h: 2 } : b;
    const w = body ? (width * Math.PI) / 2 / q0.columns : size;
    const flat = body ? { x: plan.from, y: 0, w: plan.to - plan.from, h: (width * Math.PI) / 2 } : b;
    const seeds = [];
    const area = flat.w * flat.h;
    const n = Math.min(7000, Math.round(area / (w * w * 0.8)));
    for (let i = 0; i < n; i++) seeds.push([flat.x + rng.random() * flat.w, flat.y + rng.random() * flat.h]);
    const cells = pointCells(frame(flat), seeds, uneven > 1.2 ? 1 : 2);
    for (const c of cells) {
      const m = centroid(c);
      const t = body ? (m[1] / flat.h) * 2 - 1 : ((m[0] - b.x) / b.w) * 2 - 1;
      const s = body ? m[0] : m[1] - b.y;
      const small = insetEach(c, () => w * 0.07);
      if (small.length < 3) continue;
      const to = body ? ([x, y]) => place(x, (y / box.h / (flat.h / 2)) * 2 - 1) : (p) => p;
      const ring = chaikin([...small, small[0]], 2).map(to);
      out.main.push(ring);
      out.cells.push([ring]);
      info.luck = rng.random();
      const mark = marks && q0.mark(s / w, t, info);
      const mid = to(m);
      const shrink = (f) => ring.map(([x, y]) => [mid[0] + (x - mid[0]) * f, mid[1] + (y - mid[1]) * f]);
      if (level > 1 && mark) for (let f = 1 - (gap * 1.7) / w; f > 0.12; f -= (gap * 1.7) / w) out.dark.push(shrink(f));
      else if (level > 2 && w > 1.6) {
        const r = shrink(0.62);
        const cut = Math.floor(rng.range(0, 0.15) * r.length);
        out.fine.push(r.slice(cut, cut + Math.ceil(r.length * 0.4)));
        if (level > 3) out.fine.push(shrink(0.42).slice(cut, cut + Math.ceil(r.length * 0.34)), shrink(0.8).slice(cut, cut + Math.ceil(r.length * 0.46)));
      }
    }
  }

  function head() {
    const h = snakeHead(kind === 'chameleon' || kind === 'viviparous' ? 'slowworm' : kind, level);
    const { path, headAt } = extra;
    const w = extra.W(headAt) * 2;
    const [hx, hy] = path.at(headAt);
    const [dx, dy] = path.turn(headAt);
    const put = ([a, l]) => [hx + dx * l * w * 0.96 - dy * a * w, hy + dy * l * w * 0.96 + dx * a * w];
    const ring = h.ring.map(put);
    for (const key of ['main', 'inner', 'dark', 'fine']) out[key] = cutAway(out[key], [{ ring }], 0.2);
    out.cells.forEach((c) => c.push(ring));
    out.main.push(h.outline.map(put));
    out.inner.push(...h.lines.map((pl) => pl.map(put)));
    out.dark.push(...h.dark.map((pl) => pl.map(put)));
    out.cells.push([ring]);
  }
}
