// core/coinMotifs.js
// Motivene på mynter og brakteater, tegnet for programmet ut fra beskrivelser av typene. Ingen bestemt mynt er tegnet av.
// Et motiv ligger i en sirkel med radius 1 rundt (0, 0), med y nedover: { strokes: former som er hevet, lines: fine streker, bands: slyng }. DOM-fri.

import { rockFigure } from './rockArt.js';
import { flow, moveStrokes } from './strokeForm.js';

const TAU = Math.PI * 2;
const S = (r, ...pts) => ({ r, pts });
const dot = (r, x, y) => S(r, [x, y]);
const ring = (cx, cy, rx, ry = rx, n = 28) => Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos(((i % n) / n) * TAU) * rx, cy + Math.sin(((i % n) / n) * TAU) * ry]);
const smooth = (...pts) => flow({ pts, r: 0 }, 10).map(([x, y]) => [x, y]);

/** Kronet hode rett forfra. */
function king(v) {
  const w = v(0.31, 0.03);
  const curls = [];
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) curls.push(...[0, 1].map((k) => S([0.045, 0.03], [s * (w + 0.05 + k * 0.1), -0.16 + i * 0.17], [s * (w + 0.13 + k * 0.1), -0.09 + i * 0.17], [s * (w + 0.09 + k * 0.1), 0 + i * 0.17])));
  const band = -0.36;
  const lily = (x, h) => [S([0.03, 0.05], [x, band], [x, band - h]), S([0.03, 0.045], [x, band - h * 0.5], [x - 0.09, band - h * 0.9]), S([0.03, 0.045], [x, band - h * 0.5], [x + 0.09, band - h * 0.9])];
  return {
    strokes: [
      ...curls,
      S(0.05, [-w - 0.06, band], [0, band + 0.05], [w + 0.06, band]),
      ...lily(0, 0.34), ...lily(-w, 0.27), ...lily(w, 0.27), dot(0.045, -w / 2, band - 0.15), dot(0.045, w / 2, band - 0.15),
      ...[-1, 1].map((s) => S([0.02, 0.035, 0.02], [s * 0.21, -0.17], [s * 0.13, -0.2], [s * 0.05, -0.16])),
      ...[-1, 1].map((s) => dot(0.05, s * 0.13, -0.09)),
      S([0.03, 0.045], [0, -0.14], [0, 0.1]), S(0.022, [-0.1, 0.2], [0, 0.22], [0.1, 0.2]),
      S([0.05, 0.06, 0.05], [-0.42, 0.78], [0, 0.7], [0.42, 0.78]),
    ],
    lines: [smooth([-w, band + 0.06], [-w, 0.12], [-0.2, 0.4], [0, 0.5 + v(0, 0.05)], [0.2, 0.4], [w, 0.12], [w, band + 0.06])],
    fine: [[-0.13, 0.32], [-0.06, 0.34], [0, 0.35], [0.06, 0.34], [0.13, 0.32]].map(([x, y]) => [[x, y], [x * 0.9, y + 0.09]]),
  };
}

/** Hode fra siden med stort hår, slik det ble på nordiske etterligninger av keisermynter. */
function head(v) {
  const lines = [smooth([0.1, -0.52], [0.24, -0.4], [0.28, -0.2], [0.42, 0.02], [0.3, 0.06], [0.33, 0.16], [0.26, 0.2], [0.3, 0.3], [0.2, 0.44], [0, 0.42], [-0.06, 0.62])];
  // Håret er en hette av lokker, med et bånd rundt
  const lock = (k) => smooth([0.21 - k * 0.12, -0.5 + k * 0.04], [-0.06, -0.66 + k * 0.32], [-0.36 + k * 0.06, -0.5 + k * 0.34], [-0.5 + k * 0.2, -0.16 + k * 0.3], [-0.46 + k * 0.16, 0.2 + k * 0.16], [-0.56 + k * 0.16, 0.36 + k * 0.1 + v(0, 0.02)]);
  for (let i = 0; i < 6; i++) lines.push(lock(i / 5));
  lines.push(smooth([0.21, -0.5], [0.09, -0.46], [0, -0.32], [-0.1, -0.24], [-0.28, 0.06], [-0.3, 0.36]));
  const ear = [ring(-0.13, 0.08, 0.055, 0.09, 18), ring(-0.12, 0.09, 0.02, 0.045, 12)];
  return { strokes: [S([0.02, 0.035, 0.02], [0.08, -0.16], [0.17, -0.2], [0.25, -0.15]), dot(0.042, 0.18, -0.08), S([0.045, 0.045], [-0.36, 0.7], [-0.04, 0.77], [0.22, 0.72])], lines: [...lines, ...ear, smooth([-0.34, 0.42], [-0.3, 0.52], [-0.32, 0.62])], fine: [smooth([0.13, 0.22], [0.2, 0.2], [0.27, 0.2])] };
}

const animal = (v, k = 1) => [
  S([0.1, 0.075, 0.1], [-0.42, 0.32], [0, 0.26], [0.4, 0.3]),
  S([0.09, 0.06], [0.4, 0.28], [0.58, 0.08]), S([0.065, 0.03], [0.58, 0.06], [0.8, 0.16]),
  S([0.03, 0.02], [0.54, 0], [0.42, -0.16], [0.52, -0.28]), S(0.03, [0.62, 0.02], [0.6, -0.1]),
  S([0.05, 0.03, 0.03], [0.38, 0.34], [0.5, 0.52], [0.3, 0.68 * k], [0.42, 0.72 * k]), S([0.05, 0.03, 0.03], [0.26, 0.34], [0.28, 0.56], [0.1, 0.64 * k], [0.16, 0.74 * k]),
  S([0.06, 0.03, 0.03], [-0.4, 0.34], [-0.22, 0.5], [-0.4, 0.66 * k], [-0.26, 0.74 * k]), S([0.06, 0.03, 0.03], [-0.46, 0.34], [-0.44, 0.54], [-0.6, 0.6 * k], [-0.52, 0.7 * k]),
  S([0.04, 0.025], [-0.5, 0.28], [-0.7, 0.14], [-0.66, -0.04 + v(0, 0.05)]),
];

export const MOTIFS = {
  /** Treenighetsknuten, som på Harald Hardrådes mynt. */
  triquetra(v) {
    const k = 0.28 + v(0, 0.008);
    const turn = v(0, 0.14);
    return { bands: [{ pts: Array.from({ length: 241 }, (_, i) => {
      const t = ((i % 240) / 240) * TAU;
      const [x, y] = [k * (Math.sin(t) + 2 * Math.sin(2 * t)), k * (Math.cos(t) - 2 * Math.cos(2 * t))];
      return [x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn)];
    }), width: () => 0.075, middle: true }], strokes: [dot(0.05, 0, 0)] };
  },
  /** Kors med doble armer og kuler i vinklene. */
  cross(v) {
    const strokes = [];
    const lines = [ring(0, 0, 0.16)];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + v(0, 0.02);
      const at = (d, s) => [Math.cos(a) * d - Math.sin(a) * s, Math.sin(a) * d + Math.cos(a) * s];
      strokes.push(S([0.03, 0.03], at(0.16, 0.07), at(0.86, 0.07)), S([0.03, 0.03], at(0.16, -0.07), at(0.86, -0.07)), S([0.035, 0.05, 0.035], at(0.84, -0.18), at(0.9, 0), at(0.84, 0.18)));
      const b = a + TAU / 8;
      for (const [d, s] of [[0.42, 0], [0.6, 0.13], [0.6, -0.13]]) strokes.push(dot(0.07, Math.cos(b) * d - Math.sin(b) * s, Math.sin(b) * d + Math.cos(b) * s));
    }
    strokes.push(dot(0.06, 0, 0));
    return { strokes, lines };
  },
  king,
  /** Et høybordet skip med mast og seil. */
  ship(v) {
    const sail = v(0.1, 0.06);
    return {
      strokes: [
        S([0.05, 0.065, 0.05], [-0.72, 0.16], [-0.46, 0.46], [0, 0.52], [0.46, 0.46], [0.72, 0.16]), S(0.03, [-0.72, 0.14], [-0.3, 0.24], [0.3, 0.24], [0.72, 0.14]),
        S([0.05, 0.03], [-0.72, 0.16], [-0.8, -0.06]), S([0.05, 0.03], [0.72, 0.16], [0.82, -0.08]),
        S([0.035, 0.025], [0, 0.24], [0, -0.78]), S(0.028, [-0.46, -0.5], [0.46, -0.5]), S([0.02, 0.045], [0, -0.74], [0.2, -0.7]),
      ],
      lines: [smooth([-0.44, -0.48], [-0.4 + sail, -0.2], [-0.42, 0.06], [0, 0.12], [0.42, 0.06], [0.4 + sail, -0.2], [0.44, -0.48]), [[0, -0.74], [-0.7, 0.1]], [[0, -0.74], [0.7, 0.1]]],
      fine: [...[-0.26, -0.1, 0.1, 0.26].map((x) => smooth([x, -0.48], [x + sail * 0.8, -0.18], [x, 0.08])), ...[0.31, 0.38].map((y) => smooth([-0.56, y - 0.08], [0, y + 0.02], [0.56, y - 0.08])), ...[0, 1, 2].map((i) => smooth(...Array.from({ length: 9 }, (_, k) => [-0.6 + i * 0.05 + k * 0.14, 0.64 + i * 0.07 + (k % 2) * 0.03])))],
    };
  },
  bractA: head,
  /** To mennesker og et dyr. */
  bractB(v, rng) {
    const man = (x, flip) => moveStrokes(rockFigure('human', { rng, natural: 0.5 }), { x, y: 0, k: 0.74, flip });
    return { strokes: [...man(-0.36, false), ...man(0.36, true), S([0.05, 0.04], [-0.24, 0.84], [0.24, 0.84]), S([0.04, 0.02], [0.26, 0.84], [0.42, 0.78])] };
  },
  /** Et hode over et firbeint dyr, med en fugl foran. */
  bractC(v) {
    const face = head(v);
    const go = (pts) => pts.map(([x, y]) => [x * 0.66 - 0.06, y * 0.66 - 0.34]);
    return {
      strokes: [...moveStrokes(face.strokes, { x: -0.06, y: -0.34, k: 0.66 }), ...moveStrokes(animal(v), { x: 0, y: 0.08, k: 0.92 }), S([0.03, 0.06, 0.03], [0.5, -0.36], [0.62, -0.3], [0.78, -0.2]), S([0.035, 0.02], [0.48, -0.4], [0.4, -0.34])],
      lines: face.lines.map(go),
      fine: face.fine.map(go),
    };
  },
  /** Et dyr i slyng: kroppen er et bånd som krysser seg selv, med hode, øye og lår. */
  bractD(v) {
    const turn = -0.5 + v(0, 0.35);
    const n = 300;
    const [mid, wave] = [0.52, 0.27 + v(0, 0.02)];
    const [from, to] = [0.5, TAU * 2 - 0.36];
    const pts = Array.from({ length: n + 1 }, (_, i) => {
      const t = from + (i / n) * (to - from);
      const rad = mid + wave * Math.cos(2.5 * t);
      return [Math.cos(t + turn) * rad, Math.sin(t + turn) * rad];
    });
    const [h, h2] = [pts[0], pts[8]];
    const a = Math.atan2(h[1] - h2[1], h[0] - h2[0]);
    const at = (d, s) => [h[0] + Math.cos(a) * d - Math.sin(a) * s, h[1] + Math.sin(a) * d + Math.cos(a) * s];
    // Lår og fot der båndet er ytterst
    const leg = (u, side) => {
      const i = Math.round(n * u);
      const q = pts[i];
      const r = Math.hypot(...q);
      const [e, f] = [[q[0] / r, q[1] / r], [-q[1] / r, q[0] / r]];
      const go = (d, s) => [e[0] * d + f[0] * s * side, e[1] * d + f[1] * s * side];
      return S([0.085, 0.045, 0.028, 0.03, 0.02], go(r, 0), go(r + 0.12, 0.12), go(r + 0.08, 0.3), go(r + 0.14, 0.36), go(r + 0.08, 0.44));
    };
    return {
      bands: [{ pts, width: (u) => 0.024 + 0.04 * Math.sin(Math.PI * Math.min(1, u * 0.95 + 0.12)) ** 0.7, middle: true }],
      strokes: [S([0.07, 0.066, 0.03], at(-0.02, 0), at(0.08, 0.01), at(0.27, 0.07)), S([0.04, 0.02], at(0.08, -0.03), at(0.24, -0.08)), leg(0.2, 1), leg(0.6, 1)],
      holes: [ring(...at(0.04, -0.005), 0.026, 0.026, 12)],
    };
  },
  /** Middelalderens tynne, ensidige pregning: kronet hode under en bue med tårn. */
  hollow(v) {
    const k = king(v);
    const go = (pts) => pts.map(([x, y]) => [x * 0.68, y * 0.68 + 0.16]);
    const tower = (x) => [S([0.05, 0.05], [x, 0.7], [x, -0.18]), S([0.085, 0.01], [x, -0.22], [x, -0.44])];
    return { strokes: [...moveStrokes(k.strokes, { y: 0.16, k: 0.68 }), ...tower(-0.66), ...tower(0.66), S(0.035, ...Array.from({ length: 9 }, (_, i) => [-Math.cos((i / 8) * Math.PI) * 0.58, -0.22 - Math.sin((i / 8) * Math.PI) * 0.46])), dot(0.06, 0, -0.84), ...[-0.5, -0.25, 0.25, 0.5].map((a) => dot(0.035, Math.sin(a * 2) * 0.9, -Math.cos(a * 2) * 0.82))], lines: k.lines.map(go), fine: [...k.fine.map(go), ...[-1, 1].flatMap((s) => [0, 0.16, 0.32, 0.48].map((y) => [[s * 0.71, y], [s * 0.61, y]]))] };
  },
};

export const COIN_KINDS = Object.keys(MOTIFS);
/** De som er av gull og ble båret som smykke, med hempe. */
export const isGold = (kind) => kind.startsWith('bract');

export function motif(kind, { rng, natural = 0.6 }) {
  const v = (mid, spread) => mid + (rng.random() * 2 - 1) * spread * natural;
  v.once = 0;
  return { strokes: [], lines: [], fine: [], bands: [], holes: [], ...MOTIFS[kind](v, rng) };
}
