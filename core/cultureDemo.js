// core/cultureDemo.js
// Testbilder for «Kulturmønstre», regnet ut av programmet selv (ingen foto, ingen kilder å klarere). Fasiten følger med.

import { motif } from './coinMotifs.js';
import { paint } from './cutDemo.js';
import { createNoise } from './noise.js';
import { createRng } from './prng.js';
import { rockFigure } from './rockArt.js';
import { formField, formRegions, middle, moveStrokes } from './strokeForm.js';
import { valueAt } from './heightField.js';

/** En flate i skrått lys: height(x, y) i piksler, stone: fargen i fullt lys. */
export function litSurface(id, o, W, H, height, truth) {
  const noise = createNoise(o.seed);
  const a = (o.lightDeg * Math.PI) / 180;
  const [lx, ly] = [Math.sin(a), -Math.cos(a)];
  const low = Math.tan((o.lightHeight * Math.PI) / 180);
  const h = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) h[y * W + x] = height(x + 0.5, y + 0.5) + o.rough * (noise.simplex2(x / 5, y / 5) + 0.6 * noise.simplex2(x / 2.2, y / 2.2 + 30)) + o.swell * noise.simplex2(x / 160, y / 160);
  return paint(id, o, W, H, (p, x, y) => {
    const dx = (h[y * W + Math.min(W - 1, x + 1)] - h[y * W + Math.max(0, x - 1)]) / 2;
    const dy = (h[Math.min(H - 1, y + 1) * W + x] - h[Math.max(0, y - 1) * W + x]) / 2;
    const lit = Math.max(0.12, (low - dx * lx - dy * ly) / Math.hypot(low, 1) / Math.hypot(1, dx, dy) + 0.12);
    return o.stone.map((c) => c * Math.min(1.25, lit * o.power));
  }, truth);
}

const grow = (r) => (typeof r === 'number' ? r * 1.35 : r.map((v) => v * 1.35));
function rockScene(W, H, list, wide = true) {
  const rng = createRng(3);
  const strokes = list.flatMap(([kind, x, y, k, flip]) => moveStrokes(rockFigure(kind, { rng, natural: 0.5 }).map((s) => (wide ? { ...s, r: grow(s.r) } : s)), { x: x * W, y: y * H, k: k * W, flip }));
  const g = formField(strokes, { cell: 2, reach: 12, wobble: null });
  return { strokes, g };
}

export const CULTURE_DEMOS = {
  /** Hugget skip og hjul i lavt lys fra venstre */
  carvedShip: { seed: 4, stone: [168, 158, 148], grain: 9, lightDeg: 300, lightHeight: 24, rough: 0.32, swell: 5, power: 2, scene: [['ship', 0.46, 0.62, 0.36], ['wheel', 0.76, 0.24, 0.14], ['human', 0.24, 0.24, 0.16]] },
  /** Rødmalt elg på grått berg */
  paintedElk: { seed: 6, stone: [170, 166, 158], red: [156, 62, 44], grain: 10, scene: [['elk', 0.5, 0.44, 0.38], ['boat', 0.36, 0.82, 0.22], ['human', 0.82, 0.8, 0.13]] },
};

/** Hevet relieff: en mynt med skip i sølv, eller en ranke i tre. */
const RELIEFS = {
  shipCoin: { seed: 5, stone: [176, 176, 172], back: [52, 58, 66], grain: 6, lightDeg: 315, lightHeight: 30, rough: 0.12, swell: 2, power: 1.7, draw(W, H) {
    const R = W * 0.42;
    const go = { x: W / 2, y: H / 2, k: R * 0.72 };
    const m = motif('ship', { rng: createRng(5), natural: 0.4 });
    const pearls = Array.from({ length: 48 }, (_, i) => ({ r: R * 0.026, pts: [[W / 2 + Math.cos((i / 24) * Math.PI) * R * 0.86, H / 2 + Math.sin((i / 24) * Math.PI) * R * 0.86]] }));
    return { strokes: [...moveStrokes([...m.strokes, ...m.lines.map((pts) => ({ r: 0.018, pts: pts.filter((_, i) => i % 5 === 0 || i === pts.length - 1) }))], go), ...pearls], disc: R };
  } },
  carvedVine: { seed: 8, stone: [178, 128, 82], grain: 7, lightDeg: 320, lightHeight: 30, rough: 0.15, swell: 3, power: 1.7, draw(W, H) {
    const at = (x, y) => [x * W, y * H];
    const curl = (cx, cy, r, from, s) => ({ r: [W * 0.02, W * 0.017, W * 0.012], pts: Array.from({ length: 27 }, (_, i) => [cx * W + Math.cos(from + (s * i * Math.PI) / 9) * r * W * (1 - i / 33), cy * H + Math.sin(from + (s * i * Math.PI) / 9) * r * W * (1 - i / 33)]) });
    return { strokes: [{ r: W * 0.024, pts: [at(0.5, 1.02), at(0.36, 0.84), at(0.5, 0.52), at(0.62, 0.24), at(0.5, -0.02)] }, curl(0.68, 0.7, 0.21, Math.PI, 1), curl(0.32, 0.28, 0.21, 0, -1)] };
  } },
};

export function cultureDemo(kind = 'carvedShip', width = 840, height = 840) {
  const o = CULTURE_DEMOS[kind] ?? RELIEFS[kind];
  const [W, H] = [width, height];
  if (o.draw) {
    const { strokes, disc } = o.draw(W, H);
    const g = formField(strokes, { cell: 2, reach: 8 });
    const top = (x, y) => (x < g.b.x || y < g.b.y || x > g.b.x + g.b.w || y > g.b.y + g.b.h ? 0 : 7 * Math.sqrt(Math.max(0, Math.min(1, valueAt(g, x, y) / 14 + 0.1))));
    const away = (x, y) => Math.hypot(x - W / 2, y - H / 2) - disc;
    const got = litSurface(`culture-${kind}`, o, W, H, (x, y) => (disc && away(x, y) > 0 ? 0 : top(x, y)), { rings: formRegions(g, 0, 20) });
    if (disc) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (away(x, y) > 0) for (let i = 0; i < 3; i++) got.data[(y * W + x) * 4 + i] = o.back[i] + ((x * 7 + y * 13) % 5);
    return got;
  }
  if (kind === 'paintedElk') {
    const { g } = rockScene(W, H, o.scene);
    const noise = createNoise(o.seed);
    const inn = (x, y) => (x < g.b.x || y < g.b.y || x > g.b.x + g.b.w || y > g.b.y + g.b.h ? -20 : valueAt(g, x, y));
    return paint(`culture-${kind}`, o, W, H, (p, x, y) => {
      const v = Math.max(0, Math.min(1, inn(x, y) / 2 + 0.5)) * (0.78 + 0.22 * noise.simplex2(x / 9, y / 9));
      const shade = 1 + 0.1 * noise.simplex2(x / 210, y / 210) + 0.06 * noise.simplex2(x / 14, y / 14);
      return o.stone.map((c, i) => (c * (1 - v) + o.red[i] * v) * shade);
    }, { rings: formRegions(g, 0, 20) });
  }
  const { g, strokes } = rockScene(W, H, o.scene);
  return litSurface(`culture-${kind}`, o, W, H, (x, y) => {
    if (x < g.b.x || y < g.b.y || x > g.b.x + g.b.w || y > g.b.y + g.b.h) return 0;
    return -5 * Math.min(1, Math.max(0, valueAt(g, x, y) / 9 + 0.15));
  }, { lines: strokes.map(middle).filter((l) => l.length > 1) });
}
