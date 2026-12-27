// core/wings.js
// Vinger hos øyenstikkere og sommerfugler. Hos øyenstikkere ligger hovedribbene på faste steder, og feltene mellom dem
// deles i celler rundt jevnt spredte punkter, så høyre og venstre vinge aldri blir like. Hos sommerfugler tegnes mønsteret
// med streker fra vingeroten og utover, tettest i de mørke feltene. DOM-fri.

import { cellsIn, facesOf, snapTo } from './faces.js';
import { insideRings } from './fillEngine.js';
import { isolines, stitch } from './marchingSquares.js';
import { clipToShape } from './shapes.js';
import { cutAway, ribbon } from './woodDetails.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;
const spin = (a, [x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

/** Myk linje gjennom alle punktene (Catmull-Rom). */
export function through(pts, n = 10) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  return [...out, pts.at(-1)];
}

/*
 * Alle mål er andeler av forvingens lengde. x går fra kroppen og utover, y nedover mot bakkroppen. Formene er anslag etter
 * beskrivelser av arten, ikke målinger.
 * Øyenstikkere: lead og trail er forkanten og bakkanten av vingen. cell: vanlig bredde på en celle. nodus: der forkanten har
 * et lite hakk. stigma: vingemerket. tone(x, f): 1 = mørkt felt, der f er 0 ved forkanten og 1 ved bakkanten.
 */
const LEAD = [[0, 0], [0.12, -0.008], [0.3, -0.012], [0.47, -0.002], [0.7, -0.01], [0.88, 0.004], [0.96, 0.03]];
const STALK_LEAD = [[0, 0], [0.15, -0.002], [0.37, -0.002], [0.65, -0.012], [0.86, 0.002], [0.955, 0.032]];
const NET = {
  fore: {
    sc: [[0, 0.2], [0.1, 0.16], [0.3, 0.12], [0.44, 0.08], [0.475, 0]],
    ra: [[0, 0.36], [0.1, 0.32], [0.3, 0.23], [0.47, 0.17], [0.7, 0.14], [0.88, 0.15], [0.965, 0.2]],
    rp1: ['ra', [0.11, 0.32], [0.2, 0.33], [0.47, 0.25], [0.7, 0.23], [0.88, 0.32], [0.975, 0.75]],
    rp2: ['rp1', [0.4, 0.26], [0.55, 0.38], [0.75, 0.58], [0.89, 1]],
    ir2: ['rp1', [0.3, 0.29], [0.46, 0.45], [0.65, 0.72], [0.77, 1]],
    rp3: ['rp1', [0.21, 0.33], [0.38, 0.52], [0.53, 0.76], [0.65, 1]],
    ma: ['rp1', [0.13, 0.33], [0.21, 0.44], [0.38, 0.63], [0.5, 0.86], [0.57, 1]],
    mp: [[0, 0.6], [0.1, 0.55], [0.17, 0.57], [0.28, 0.77], [0.39, 1]],
    cu: ['mp', [0.17, 0.57], [0.19, 0.76], [0.25, 1]],
    an: [[0, 0.82], [0.09, 0.82], [0.19, 0.76]],
  },
  hind: {
    sc: [[0, 0.16], [0.1, 0.1], [0.28, 0.08], [0.38, 0.05], [0.415, 0]],
    ra: [[0, 0.3], [0.1, 0.19], [0.3, 0.15], [0.47, 0.12], [0.7, 0.13], [0.88, 0.15], [0.965, 0.2]],
    rp1: ['ra', [0.1, 0.19], [0.2, 0.2], [0.47, 0.18], [0.7, 0.21], [0.88, 0.32], [0.975, 0.75]],
    rp2: ['rp1', [0.36, 0.19], [0.55, 0.34], [0.75, 0.57], [0.88, 1]],
    ir2: ['rp1', [0.27, 0.2], [0.46, 0.38], [0.63, 0.66], [0.75, 1]],
    rp3: ['rp1', [0.18, 0.2], [0.36, 0.41], [0.51, 0.7], [0.62, 1]],
    ma: ['rp1', [0.12, 0.2], [0.2, 0.28], [0.36, 0.5], [0.47, 0.76], [0.54, 1]],
    mp: [[0, 0.5], [0.06, 0.3], [0.14, 0.32], [0.27, 0.56], [0.36, 0.8], [0.41, 1]],
    cu: ['mp', [0.14, 0.32], [0.19, 0.5], [0.27, 0.74], [0.29, 1]],
    an: ['mp', [0.07, 0.3], [0.1, 0.52], [0.16, 0.74], [0.17, 1]],
  },
  stalk: {
    sc: [[0, 0.24], [0.15, 0.2], [0.3, 0.09], [0.37, 0]],
    ra: [[0, 0.45], [0.15, 0.4], [0.3, 0.22], [0.5, 0.16], [0.7, 0.14], [0.87, 0.16], [0.96, 0.24]],
    rp1: ['ra', [0.16, 0.4], [0.3, 0.32], [0.5, 0.25], [0.7, 0.24], [0.88, 0.36], [0.975, 0.75]],
    rp2: ['rp1', [0.52, 0.25], [0.68, 0.42], [0.8, 0.62], [0.92, 1]],
    ir2: ['rp1', [0.42, 0.27], [0.6, 0.48], [0.74, 0.74], [0.84, 1]],
    rp3: ['rp1', [0.32, 0.31], [0.5, 0.5], [0.65, 0.74], [0.76, 1]],
    ma: ['rp1', [0.2, 0.38], [0.36, 0.52], [0.54, 0.76], [0.66, 1]],
    mp: [[0, 0.75], [0.16, 0.72], [0.34, 0.72], [0.46, 0.86], [0.55, 1]],
  },
};
const TRAIL = {
  hawker: { fore: [[0, 0.04], [0.04, 0.075], [0.12, 0.125], [0.3, 0.185], [0.5, 0.212], [0.7, 0.21], [0.86, 0.175], [0.955, 0.115]], hind: [[0, 0.05], [0.015, 0.13], [0.05, 0.215], [0.13, 0.268], [0.3, 0.288], [0.5, 0.272], [0.7, 0.238], [0.86, 0.185], [0.955, 0.115]] },
  chaser: { fore: [[0, 0.045], [0.04, 0.09], [0.12, 0.15], [0.3, 0.21], [0.5, 0.23], [0.7, 0.218], [0.86, 0.175], [0.955, 0.112]], hind: [[0, 0.05], [0.012, 0.16], [0.05, 0.27], [0.13, 0.335], [0.27, 0.345], [0.45, 0.31], [0.65, 0.258], [0.84, 0.19], [0.955, 0.112]] },
  broad: { fore: [[0, 0.03], [0.1, 0.055], [0.25, 0.15], [0.42, 0.24], [0.6, 0.285], [0.77, 0.27], [0.9, 0.2], [0.97, 0.12]], hind: [[0, 0.03], [0.1, 0.06], [0.25, 0.165], [0.42, 0.26], [0.6, 0.305], [0.77, 0.285], [0.9, 0.205], [0.97, 0.12]] },
  narrow: { fore: [[0, 0.028], [0.16, 0.034], [0.28, 0.085], [0.45, 0.14], [0.62, 0.165], [0.78, 0.162], [0.9, 0.13], [0.965, 0.085]], hind: [[0, 0.028], [0.16, 0.034], [0.28, 0.09], [0.45, 0.148], [0.62, 0.174], [0.78, 0.166], [0.9, 0.13], [0.965, 0.085]] },
};
const near = (x, y, cx, cy, rx, ry = rx, a = 0) => {
  const [u, v] = spin(-a, [x - cx, y - cy]);
  return Math.hypot(u / rx, v / ry);
};

export const DRAGONFLIES = {
  bluehawker: { trail: 'hawker', net: ['fore', 'hind'], lead: LEAD, cell: 0.021, stigma: [0.845, 0.9], body: { length: 1.42, wide: 0.043, waist: 0.6, thorax: [0.075, 0.13], eyes: 'joined', marks: 'pairs' }, color: '#3f7f52' },
  fourspot: {
    trail: 'chaser', net: ['fore', 'hind'], lead: LEAD, cell: 0.024, stigma: [0.835, 0.895], body: { length: 1.14, wide: 0.075, waist: 1, thorax: [0.085, 0.13], eyes: 'joined', marks: 'taper' }, color: '#a9742a',
    tone: (x, f, hind) => (near(x, f, 0.46, 0.05, 0.028, 0.2) < 1 || (hind && x < 0.13 - 0.05 * (1 - f) ** 2 && f > 0.1) ? 1 : 0),
  },
  demoiselle: { trail: 'broad', net: ['stalk', 'stalk'], lead: STALK_LEAD, cell: 0.0165, body: { length: 1.42, wide: 0.024, waist: 1, thorax: [0.055, 0.12], eyes: 'apart', marks: 'plain' }, color: '#2b5fb0', tone: (x, f) => (x > 0.13 && x < 0.965 - 0.02 * f ? 1 : 0) },
  banded: { trail: 'broad', net: ['stalk', 'stalk'], lead: STALK_LEAD, cell: 0.0165, body: { length: 1.36, wide: 0.022, waist: 1, thorax: [0.055, 0.12], eyes: 'apart', marks: 'plain' }, color: '#2b5fb0', tone: (x, f) => (x > 0.37 + 0.05 * (f - 0.5) ** 2 && x < 0.8 - 0.09 * (f - 0.5) ** 2 ? 1 : 0) },
  bluet: { trail: 'narrow', net: ['stalk', 'stalk'], lead: STALK_LEAD, cell: 0.031, stigma: [0.865, 0.9], body: { length: 1.5, wide: 0.024, waist: 1, thorax: [0.055, 0.11], eyes: 'apart', marks: 'rings' }, color: '#3a7fb8' },
};

/*
 * Sommerfugler: fore og hind er omrisset fra vingeroten langs forkanten, rundt ytterkanten og tilbake. margin: første og siste
 * punkt på ytterkanten. cellEnd: de to hjørnene ytterst i midtcellen. paint(q): 0 = lyst, 1 = mørkt, 2 = farge, 3 = blått.
 * q: x, y (mål fra midten av kroppen), m (avstand til ytterkanten), u (0–1 langs ytterkanten), r (avstand fra roten).
 */
const lune = (u, n, open = 0.62) => Math.abs((u * n - Math.floor(u * n)) - 0.5) * 2 < open;
const WING = {
  angled: {
    fore: { pts: [[0.03, -0.05], [0.18, -0.24], [0.42, -0.46], [0.66, -0.61], [0.82, -0.675], [0.9, -0.655], [0.945, -0.57], [0.9, -0.47], [0.862, -0.36], [0.858, -0.24], [0.87, -0.12], [0.845, -0.045], [0.74, -0.012], [0.45, -0.005], [0.2, 0.015], [0.03, 0.02]], margin: [5, 11], cellEnd: [[0.5, -0.43], [0.47, -0.25]] },
    hind: { pts: [[0.03, 0.0], [0.2, -0.05], [0.45, -0.06], [0.66, -0.005], [0.765, 0.1], [0.785, 0.21], [0.755, 0.3], [0.76, 0.385], [0.69, 0.43], [0.6, 0.465], [0.49, 0.525], [0.37, 0.56], [0.25, 0.555], [0.16, 0.48], [0.1, 0.3], [0.03, 0.1]], margin: [4, 12], cellEnd: [[0.38, 0.06], [0.31, 0.2]] },
  },
  round: {
    fore: { pts: [[0.03, -0.05], [0.18, -0.24], [0.42, -0.45], [0.66, -0.595], [0.83, -0.665], [0.92, -0.63], [0.945, -0.54], [0.915, -0.44], [0.885, -0.33], [0.88, -0.2], [0.885, -0.09], [0.84, -0.025], [0.72, -0.004], [0.45, 0], [0.2, 0.015], [0.03, 0.02]], margin: [5, 11], cellEnd: [[0.49, -0.42], [0.47, -0.24]] },
    hind: { pts: [[0.03, 0.0], [0.2, -0.05], [0.45, -0.06], [0.67, 0], [0.775, 0.11], [0.795, 0.23], [0.765, 0.34], [0.695, 0.44], [0.59, 0.515], [0.47, 0.565], [0.35, 0.585], [0.24, 0.56], [0.155, 0.48], [0.1, 0.3], [0.03, 0.1]], margin: [4, 11], cellEnd: [[0.38, 0.06], [0.31, 0.2]] },
  },
  tailed: {
    fore: { pts: [[0.03, -0.05], [0.2, -0.24], [0.45, -0.43], [0.7, -0.57], [0.9, -0.64], [0.985, -0.62], [0.985, -0.54], [0.93, -0.39], [0.88, -0.24], [0.845, -0.08], [0.815, 0.02], [0.75, 0.05], [0.55, 0.045], [0.25, 0.03], [0.03, 0.03]], margin: [6, 10], cellEnd: [[0.52, -0.42], [0.49, -0.2]] },
    hind: { pts: [[0.03, 0.0], [0.2, 0.0], [0.45, 0.02], [0.64, 0.09], [0.715, 0.19], [0.715, 0.29], [0.69, 0.38], [0.65, 0.47], [0.6, 0.55], [0.562, 0.63], [0.558, 0.74], [0.535, 0.83], [0.49, 0.83], [0.488, 0.74], [0.465, 0.66], [0.4, 0.665], [0.32, 0.655], [0.25, 0.6], [0.18, 0.45], [0.1, 0.25], [0.03, 0.1]], margin: [4, 16], cellEnd: [[0.36, 0.14], [0.27, 0.27]] },
  },
  moth: {
    fore: { pts: [[0.03, -0.05], [0.2, -0.24], [0.45, -0.42], [0.7, -0.555], [0.88, -0.61], [0.955, -0.57], [0.965, -0.47], [0.94, -0.35], [0.91, -0.22], [0.86, -0.09], [0.78, -0.015], [0.62, 0.0], [0.4, 0.01], [0.2, 0.02], [0.03, 0.03]], margin: [5, 10], cellEnd: [[0.52, -0.42], [0.48, -0.22]] },
    hind: { pts: [[0.03, 0.0], [0.2, -0.04], [0.45, -0.04], [0.67, 0.03], [0.765, 0.14], [0.77, 0.27], [0.71, 0.39], [0.61, 0.48], [0.48, 0.54], [0.35, 0.55], [0.23, 0.51], [0.13, 0.4], [0.08, 0.25], [0.03, 0.1]], margin: [4, 10], cellEnd: [[0.36, 0.07], [0.29, 0.2]] },
  },
};
const eye = (x, y, cx, cy, r) => {
  const d = Math.hypot(x - cx, y - cy) / r;
  return d < 0.36 ? 1 : d < 0.44 ? 0 : d < 0.68 ? 2 : d < 0.8 ? 0 : d < 1 ? 1 : -1;
};
export const BUTTERFLIES = {
  nettle: {
    wing: 'angled', color: '#d2601c', body: 'slim',
    fore: ({ x, y, m, u, r }) => (m < 0.022 ? 0 : m > 0.04 && m < 0.07 && lune(u, 7, 0.55) ? 3 : m < 0.094 + 0.012 * Math.cos(u * 7 * TAU) ? 1
      : near(x, y, 0.735, -0.565, 0.042, 0.03, -0.5) < 1 ? 0 : near(x, y, 0.645, -0.535, 0.06, 0.07, -0.6) < 1 ? 1 : near(x, y, 0.55, -0.47, 0.035, 0.08, -0.6) < 1 ? 0
      : near(x, y, 0.45, -0.395, 0.058, 0.085, -0.75) < 1 ? 1 : near(x, y, 0.365, -0.33, 0.03, 0.08, -0.8) < 1 ? 0 : near(x, y, 0.28, -0.25, 0.05, 0.065, -0.8) < 1 ? 1
      : near(x, y, 0.62, -0.28, 0.034, 0.03) < 1 || near(x, y, 0.655, -0.14, 0.036, 0.034) < 1 || near(x, y, 0.4, -0.085, 0.085, 0.052) < 1 ? 1 : near(x, y, 0.525, -0.08, 0.04, 0.045) < 1 ? 0 : r < 0.13 ? 1 : 2),
    hind: ({ x, y, m, u, r }) => (m < 0.022 ? 0 : m > 0.045 && m < 0.078 && lune(u, 7, 0.55) ? 3 : m < 0.1 + 0.012 * Math.cos(u * 7 * TAU) ? 1 : r < 0.43 + 0.05 * Math.sin(8 * Math.atan2(y, x)) ? 1 : 2),
  },
  peacock: {
    wing: 'angled', color: '#a5361d', body: 'slim',
    fore: ({ x, y, m, r }) => {
      const d = Math.hypot(x - 0.735, (y + 0.5) * 1.05);
      if (d < 0.135) return d < 0.045 ? 1 : x - 0.735 > 0.02 && d < 0.1 ? 3 : d < 0.1 ? 2 : x < 0.735 ? 0 : 1;
      if (near(x, y, 0.55, -0.475, 0.062, 0.075, -0.6) < 1) return 1;
      if (near(x, y, 0.47, -0.42, 0.03, 0.08, -0.7) < 1) return 0;
      if ([[0.8, -0.33], [0.785, -0.25], [0.78, -0.17]].some(([a, b]) => Math.hypot(x - a, y - b) < 0.014)) return 0;
      return near(x, y, 0.36, -0.33, 0.055, 0.055) < 1 || m < 0.052 || r < 0.12 ? 1 : 2;
    },
    hind: ({ x, y, m, r }) => {
      const d = Math.hypot((x - 0.6) * 0.95, y - 0.105);
      if (d < 0.148) return d < 0.085 ? (Math.hypot(x - 0.63, y - 0.1) < 0.045 || Math.hypot(x - 0.56, y - 0.12) < 0.028 ? 3 : 1) : d < 0.118 ? 0 : 1;
      return m < 0.062 || r < 0.24 ? 1 : 2;
    },
  },
  admiral: {
    wing: 'round', color: '#cf3d1c', body: 'slim',
    fore: ({ x, y, m, u }) => {
      const t = clamp(((x - 0.4) * 0.4 + (y + 0.4) * 0.31) / (0.4 ** 2 + 0.31 ** 2), 0, 1);
      if (Math.hypot(x - 0.4 - 0.4 * t, y + 0.4 - 0.31 * t + 0.03 * Math.sin(t * Math.PI)) < 0.047 - 0.012 * t) return 2;
      if (near(x, y, 0.655, -0.52, 0.03, 0.062, -0.55) < 1 || [[0.79, -0.585, 0.016], [0.835, -0.53, 0.017], [0.835, -0.455, 0.022], [0.8, -0.385, 0.015]].some(([a, b, c]) => Math.hypot(x - a, y - b) < c)) return 0;
      return m < 0.012 && lune(u, 8, 0.4) ? 0 : 1;
    },
    hind: ({ m, u, x }) => (m < 0.012 ? (lune(u, 8, 0.45) ? 0 : 1) : m < 0.105 && u > 0.1 && u < 0.86 ? (Math.abs(m - 0.068) < 0.018 && lune(u, 7.5, 0.22) ? 1 : 2) : m < 0.07 && u >= 0.88 && x > 0.24 ? 3 : 1),
  },
  swallowtail: {
    wing: 'tailed', color: '#d3aa14', body: 'slim', veinWidth: 0.014,
    fore: ({ x, y, m, u, r }) => (m < 0.012 ? 1 : m < 0.052 && lune(u, 8, 0.6) ? 2 : m < 0.125 ? 1 : near(x, y, 0.545, -0.4, 0.034, 0.105, -0.5) < 1 || near(x, y, 0.405, -0.315, 0.03, 0.085, -0.5) < 1 || near(x, y, 0.735, -0.515, 0.028, 0.055, -0.6) < 1 || r < 0.27 + 0.06 * (y > -0.12) ? 1 : 2),
    hind: ({ x, y, m, u }) => (y > 0.69 && x > 0.44 ? 1 : near(x, y, 0.3, 0.575, 0.05, 0.042) < 1 ? 0 : m < 0.01 ? 1 : m < 0.052 && lune(u, 7, 0.6) ? 2 : m > 0.085 && m < 0.14 && lune(u, 7, 0.7) ? 3 : m < 0.175 || x < 0.13 ? 1 : 2),
  },
  cloak: {
    wing: 'angled', color: '#6b2a2a', body: 'slim',
    fore: ({ x, y, m, u }) => (m < 0.068 + 0.01 * Math.sin(u * 40) ? 0 : m > 0.082 && m < 0.115 && lune(u, 7, 0.5) ? 3 : m < 0.14 ? 1 : near(x, y, 0.6, -0.53, 0.02, 0.05, -0.6) < 1 || near(x, y, 0.74, -0.58, 0.02, 0.045, -0.6) < 1 ? 0 : 2),
    hind: ({ m, u }) => (m < 0.072 + 0.01 * Math.sin(u * 40) ? 0 : m > 0.086 && m < 0.12 && lune(u, 7, 0.5) ? 3 : m < 0.145 ? 1 : 2),
  },
  emperor: {
    wing: 'moth', color: '#8d7566', body: 'furry',
    fore: ({ x, y, m, u, r }) => {
      const e = eye(x, y, 0.59, -0.33, 0.092);
      if (e >= 0) return e;
      const w = 0.012 * Math.sin(u * 9 * TAU);
      return m < 0.05 ? 2 : m < 0.095 ? 0 : m < 0.14 + w ? 2 : m < 0.17 + w ? 1 : m < 0.19 + w ? 0 : m < 0.205 + w ? 1 : r > 0.29 && r < 0.315 ? 1 : r > 0.315 && r < 0.345 ? 0 : r < 0.29 ? 2 : Math.hypot(x - 0.59, y + 0.33) < 0.2 ? 0 : 2;
    },
    hind: ({ x, y, m, u }) => {
      const e = eye(x, y, 0.43, 0.17, 0.085);
      if (e >= 0) return e;
      const w = 0.01 * Math.sin(u * 8 * TAU);
      return m < 0.045 ? 2 : m < 0.085 ? 0 : m < 0.135 + w ? 1 : m < 0.155 + w ? 0 : m < 0.172 + w ? 1 : 2;
    },
  },
};
export const WING_SPECIES = [...Object.keys(DRAGONFLIES), ...Object.keys(BUTTERFLIES)];
export const isDragonfly = (kind) => kind in DRAGONFLIES;

const lengthOf = (pl) => pl.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - pl[i - 1][0], p[1] - pl[i - 1][1]) : 0), 0);
const bent = (pts, noise, k, amount) => pts.map(([x, y], i) => (i ? [x + amount * noise.simplex2(k + i * 0.9, 3.1), y + amount * noise.simplex2(k + i * 0.9, 9.7)] : [x, y]));

/** Streker fra vingeroten og utover. want(q) er ønsket avstand mellom strekene i mm, eller 0 der det ikke skal tegnes. */
function rays(ring, root, S, want, { gap, rng, noise, seed }) {
  const far = Math.max(...ring.map((q) => Math.hypot(q[0] - root[0], q[1] - root[1])));
  const angles = ring.filter((q) => Math.hypot(q[0] - root[0], q[1] - root[1]) > 0.12).map((q) => Math.atan2(q[1] - root[1], q[0] - root[0]));
  const [a0, a1] = [Math.min(...angles) - 0.05, Math.max(...angles) + 0.05];
  const step = gap / (far * S);
  const n = Math.min(4096, Math.ceil((a1 - a0) / step));
  const walk = Math.max(0.25, Math.min(0.5, gap * 0.6)) / S;
  const out = [];
  for (let i = 1; i < n; i++) {
    const level = 2 ** Math.min(9, Math.log2(i & -i));
    const loose = rng.range(0.66, 0.9);
    let line = [];
    const end = () => {
      if (line.length > 1 && lengthOf(line) * S > 0.7) out.push(line);
      line = [];
    };
    for (let r = rng.range(0, walk); r < far; r += walk) {
      const a = a0 + (i + rng.range(-0.12, 0.12) * (r < walk ? 1 : 0)) * step + 0.05 * noise.simplex2(seed + r * 2.2, a0 + i * step * 1.3);
      const q = [root[0] + Math.cos(a) * r, root[1] + Math.sin(a) * r];
      const w = insideRings([ring], ...q) ? want(q) : 0;
      if (w > 0 && r * step * level * S >= w * loose) line.push(q);
      else end();
    }
    end();
  }
  return out;
}

/** Én øyenstikkervinge i mål fra vingeroten, med vingen pekende mot høyre. */
function netWing(kind, hind, S, o) {
  const s = DRAGONFLIES[kind];
  const { rng, noise, natural } = o;
  const k = rng.range(0, 500);
  const wob = 0.006 * natural;
  const lead = through(bent(s.lead, noise, k, wob * 0.4), 14);
  const trail = through(bent(TRAIL[s.trail][hind ? 'hind' : 'fore'], noise, k + 40, wob * 0.8), 14);
  const tipA = lead.at(-1);
  const tipB = trail.at(-1);
  const tip = through([lead.at(-8), tipA, [1.0, mix(tipA[1], tipB[1], 0.52)], tipB, trail.at(-8)], 12).slice(12, 37);
  const edge = (list, x) => {
    for (let i = 1; i < list.length; i++) if (list[i][0] >= x) return mix(list[i - 1][1], list[i][1], clamp((x - list[i - 1][0]) / (list[i][0] - list[i - 1][0] || 1), 0, 1));
    return list.at(-1)[1];
  };
  const pt = ([x, f]) => [x, mix(edge(lead, x), edge(trail, x), f)];
  const front = [...lead, ...tip.slice(1)];
  const back = [...trail].reverse();
  const outline = [...front, ...back.slice(tip.at(-1) === back[0] || Math.hypot(tip.at(-1)[0] - back[0][0], tip.at(-1)[1] - back[0][1]) < 1e-9 ? 1 : 0), ...Array.from({ length: 24 }, (_, i) => [0, mix(trail[0][1], 0, (i + 1) / 24)])];
  outline[outline.length - 1] = lead[0];
  const veins = { edge: outline };
  const net = NET[s.net[hind ? 1 : 0]];
  for (const [name, spec] of Object.entries(net)) {
    const from = typeof spec[0] === 'string' ? spec[0] : null;
    const pts = bent((from ? spec.slice(1) : spec).map(([x, f]) => [x + (x > 0.05 ? rng.range(-0.008, 0.008) * natural : 0), f]).map(pt), noise, k + name.length * 7 + name.charCodeAt(0), wob * 0.35);
    const pl = through(pts, 16);
    pl[0] = from ? snapTo(pts[0], [veins[from]]) : snapTo(pts[0], [outline]);
    pl[pl.length - 1] = snapTo(pts.at(-1), name === 'an' && !from ? [veins.cu] : [outline]);
    veins[name] = pl;
  }
  let mark = null;
  if (s.stigma) {
    // Vingemerket: et tykt, mørkt felt mellom forkanten og ribben bak
    const [a, b] = s.stigma.map((x) => x + rng.range(-0.006, 0.006) * natural);
    veins.s1 = [snapTo(pt([a, 0]), [lead]), snapTo(pt([a + 0.004, 0.15]), [veins.ra])];
    veins.s2 = [snapTo(pt([b, 0]), [lead]), snapTo(pt([b + 0.006, 0.17]), [veins.ra])];
    mark = pt([(a + b) / 2, 0.06]);
  }
  const main = Object.values(veins);
  const faces = facesOf(main);
  const base = s.cell * o.cellPct;
  const cells = [];
  const walls = [];
  let stigma = null;
  for (const f of faces) {
    if (mark && insideRings([f], ...mark)) {
      stigma = f;
      continue;
    }
    // Cellene er størst innerst og langs forkanten, og minst mot bakkanten
    const q = cellsIn(f, { size: (x, y) => base * mix(1.3, 0.85, clamp((y - edge(lead, x)) / 0.2, 0, 1)) * mix(1.25, 0.95, clamp(x * 2, 0, 1)), steps: 3, rng });
    cells.push(...q.cells);
    walls.push(...q.walls);
  }
  const local = (x, y) => {
    const [t, b] = [edge(lead, x), edge(trail, x)];
    return clamp((y - t) / (b - t || 1), 0, 1);
  };
  const dark = [];
  const gleam = [];
  const wide = (p, kk) => (p.length > 3 ? [ribbon(p.map(([x, y]) => [x * S, y * S]), (u) => kk * mix(1, 0.25, u)).ring.map(([x, y]) => [x / S, y / S])] : []);
  const thick = o.level > 1 && S > 30 ? Math.min(0.9, S * 0.0065) : 0;
  const strong = thick ? [...wide([...veins.edge.slice(0, Math.round(front.length * 0.93))], thick), ...wide(veins.ra, thick), ...wide(veins.rp1, thick * 0.6)] : [];
  if (stigma) {
    const [y0, y1] = [Math.min(...stigma.map((q) => q[1])), Math.max(...stigma.map((q) => q[1]))];
    const [x0, x1] = [Math.min(...stigma.map((q) => q[0])), Math.max(...stigma.map((q) => q[0]))];
    const g = Math.min(0.35, o.gap * 0.5) / S;
    for (let y = y0 + g / 2; y < y1; y += g) dark.push(...clipToShape([[[x0, y], [x1, y]]], [[...stigma, stigma[0]]], 'inside'));
  }
  if (s.tone && o.level > 1) {
    // Fargen ligger som fine streker langs vingen, over ribbene
    const blot = (q) => {
      const [x, y] = [q[0] + 0.012 * noise.simplex2(q[0] * 14 + k, q[1] * 14), q[1] + 0.008 * noise.simplex2(q[0] * 14, q[1] * 14 + k)];
      return s.tone(x, local(x, y), hind);
    };
    (kind === 'fourspot' ? dark : gleam).push(...rays(outline, [-0.45, 0.06], S, (q) => (blot(q) ? (kind === 'fourspot' ? o.gap * 0.6 : Math.max(0.75, o.gap * 0.9)) : 0), { ...o, seed: k }));
  }
  if (o.fantasy > 0) {
    const r = 0.05 + 0.045 * o.fantasy;
    const at = pt([0.7, 0.55]);
    const ringed = (q) => eye(q[0], q[1], at[0], at[1], r);
    gleam.push(...rays(outline, [-0.45, 0.06], S, (q) => (ringed(q) === 2 ? o.gap * 0.8 : 0), { ...o, seed: k + 5 }));
    dark.push(...rays(outline, [-0.45, 0.06], S, (q) => (ringed(q) === 1 ? o.gap * 0.6 : 0), { ...o, seed: k + 5 }));
  }
  const { edge: _, ...inner } = veins;
  return { ring: outline, main: [outline, ...strong], veins: Object.values(inner), net: o.level > 1 || o.cellsAlways ? stitch(walls, 1e-7) : [], dark, gleam, blue: [], cells };
}

/** Én sommerfuglvinge i mål fra midten av kroppen. */
function scaleWing(kind, hind, S, o) {
  const s = BUTTERFLIES[kind];
  const { rng, noise, natural } = o;
  const w = WING[s.wing][hind ? 'hind' : 'fore'];
  const k = rng.range(0, 500);
  const N = 10;
  const shaped = bent(w.pts, noise, k, 0.007 * natural);
  const pl = through(shaped, N);
  const ring = [...pl, pl[0]];
  const edge = pl.slice(w.margin[0] * N, w.margin[1] * N + 1);
  const root = [0.03, hind ? 0.04 : -0.015];
  const alongEdge = (t) => edge[Math.round(clamp(t, 0, 1) * (edge.length - 1))];
  // Midtcellen og ribbene ut fra den
  const [A, B] = w.cellEnd.map(([x, y]) => [x + rng.range(-0.008, 0.008) * natural, y + rng.range(-0.008, 0.008) * natural]);
  const mid = [mix(A[0], B[0], 0.5) - 0.012, mix(A[1], B[1], 0.5)];
  const bow = (a, b, up) => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    return through([a, [a[0] + dx * 0.35 - dy * up, a[1] + dy * 0.35 + dx * up], [a[0] + dx * 0.7 - dy * up * 0.8, a[1] + dy * 0.7 + dx * up * 0.8], b], 8);
  };
  const costa = (t) => pl[Math.round(t * w.margin[0] * N)];
  const veins = [bow(root, A, hind ? -0.03 : -0.05), bow(root, B, hind ? 0.05 : 0.04), bow(A, B, 0.06)];
  for (let i = 0; i < 6; i++) {
    const t = (i + 0.55 + rng.range(-0.06, 0.06) * natural) / 6.3;
    const from = i === 0 ? A : i === 1 ? [mix(A[0], mid[0], 0.6), mix(A[1], mid[1], 0.6)] : i === 2 ? [mix(mid[0], B[0], 0.45), mix(mid[1], B[1], 0.45)] : i === 3 ? B : [mix(root[0], B[0], i === 4 ? 0.8 : 0.55), mix(root[1], B[1], i === 4 ? 0.8 : 0.55) + (hind ? 0.01 : 0.008)];
    veins.push(bow(from, alongEdge(t), hind ? 0.03 : 0.02));
  }
  if (hind) veins.push(bow([mix(root[0], A[0], 0.3), mix(root[1], A[1], 0.3) - 0.01], alongEdge(0.02), -0.09), bow(root, alongEdge(0.97), 0.05));
  else {
    veins.push(bow(root, costa(0.62), -0.03));
    for (const [f, t] of [[0.62, 0.74], [0.8, 0.86], [1, 0.96]]) veins.push(bow([mix(root[0], A[0], f), mix(root[1], A[1], f) - (f < 1 ? 0.012 : 0)], costa(t), -0.03));
    veins.push(bow(root, pl[Math.round((w.margin[1] + 0.8) * N)], 0.03));
  }
  const paint = s[hind ? 'hind' : 'fore'];
  const kindAt = (x0, y0) => {
    const [x, y] = [x0 + (0.006 + 0.004 * natural) * noise.simplex2(x0 * 16 + k, y0 * 16), y0 + (0.006 + 0.004 * natural) * noise.simplex2(x0 * 16, y0 * 16 + k)];
    let m = Infinity;
    let at = 0;
    for (let i = 0; i < edge.length; i++) {
      const d = (edge[i][0] - x) ** 2 + (edge[i][1] - y) ** 2;
      if (d < m) [m, at] = [d, i];
    }
    return paint({ x, y, m: Math.sqrt(m), u: at / (edge.length - 1), r: Math.hypot(x - root[0], y - root[1]) });
  };
  const got = { dark: [], gleam: [], blue: [] };
  if (o.level > 1) {
    // Hvor mønsteret skifter, regnes ut én gang i et fint rutenett
    const cell = Math.max(0.0035, 0.3 / S);
    const xs = ring.map((q) => q[0]);
    const ys = ring.map((q) => q[1]);
    const [x0, y0] = [Math.min(...xs), Math.min(...ys)];
    const cols = Math.ceil((Math.max(...xs) - x0) / cell) + 1;
    const rows = Math.ceil((Math.max(...ys) - y0) / cell) + 1;
    const map = new Int8Array(cols * rows).fill(-1);
    const look = ([x, y]) => {
      const at = Math.round((y - y0) / cell) * cols + Math.round((x - x0) / cell);
      if (map[at] < 0) map[at] = kindAt(x, y);
      return map[at];
    };
    const g = o.gap * (o.level > 2 ? 1 : 1.35);
    for (const [key, id, f] of [['dark', 1, 0.62], ['gleam', 2, 1.1], ['blue', 3, 0.7]]) got[key] = rays(ring, root, S, (q) => (look(q) === id ? g * f : 0), { ...o, gap: g * f, seed: k });
  }
  else {
    // Bare grensene rundt de mørke feltene, så artene kan skilles også med en tykk penn
    const cell = Math.max(0.01, 0.5 / S);
    const [x0, y0] = [Math.min(...ring.map((q) => q[0])), Math.min(...ring.map((q) => q[1]))];
    const cols = Math.ceil((Math.max(...ring.map((q) => q[0])) - x0) / cell) + 1;
    const rows = Math.ceil((Math.max(...ring.map((q) => q[1])) - y0) / cell) + 1;
    const data = new Float32Array(cols * rows).map((_, i) => (kindAt(x0 + ((i % cols) + 0.5) * cell, y0 + (Math.floor(i / cols) + 0.5) * cell) === 1 ? 1 : 0));
    const borders = isolines({ cols, rows, data, cellMm: cell, x0, y0 }, 0.5).filter((line) => line.length > 9).map((line) => through(line.filter((_, i) => i % 3 === 0 || i === line.length - 1), 3));
    got.dark = clipToShape(borders, [ring], 'inside').filter((line) => line.length > 6);
  }
  const cells = facesOf([ring, ...veins]);
  // Svarte, brede ribber
  if (s.veinWidth && o.level > 1) for (const f of S > 45 ? [1, 0.4] : [0.6]) got.dark.push(...clipToShape(veins.map((v) => ribbon(v, () => s.veinWidth * f).ring), [ring], 'inside'));
  let net = [];
  if (o.fantasy > 0) {
    // Fantasi: nettet fra øyenstikkeren vokser inn i sommerfuglvingen fra ytterkanten
    const q = cellsIn(ring.slice(0, -1), { size: () => 0.045 * o.cellPct, steps: 3, rng });
    net = stitch(q.walls.filter(([a]) => Math.min(...edge.filter((_, i) => i % 5 === 0).map((e) => Math.hypot(e[0] - a[0], e[1] - a[1]))) < o.fantasy * 0.75), 1e-7);
  }
  return { ring, main: [ring], veins, net, ...got, cells };
}

/** Kroppen, i samme mål som vingene, med y nedover. */
function dragonBody(kind, S, o) {
  const { body: q } = DRAGONFLIES[kind];
  const { rng, level } = o;
  const main = [];
  const dark = [];
  const oval = (cx, cy, rx, ry, n = 48) => Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos((i / n) * TAU) * rx, cy + Math.sin((i / n) * TAU) * ry]);
  const [tw, th] = q.thorax;
  const thorax = oval(0, 0.035, tw, th);
  const top = 0.035 + th * 0.86;
  const end = q.length - 0.17;
  const bend = rng.range(-0.02, 0.02) * o.natural;
  const width = (t) => {
    const waist = 1 - (1 - q.waist) * Math.exp(-(((t - 0.17) / 0.09) ** 2));
    const base = q.marks === 'taper' ? 1.02 - 0.62 * t ** 1.4 : t < 0.12 ? 1.25 - 2 * t : 1 + 0.1 * Math.sin(t * 6);
    return q.wide * waist * base * (t > 0.96 ? 0.75 : 1);
  };
  const at = (t) => [bend * Math.sin(t * Math.PI), top + (end - top) * t];
  const n = 10;
  const cut = [0, 0.055, 0.15, 0.29, 0.43, 0.56, 0.68, 0.79, 0.88, 0.945, 1];
  const rings = [thorax];
  const left = [];
  const right = [];
  for (let i = 0; i <= 90; i++) {
    const t = i / 90;
    const [x, y] = at(t);
    // Leddene buler litt ut på midten
    const j = Math.min(n - 1, cut.findIndex((c, m) => t <= cut[m + 1]));
    const f = (t - cut[j]) / (cut[j + 1] - cut[j]);
    const w = width(t) * (0.94 + 0.08 * Math.sin(Math.PI * clamp(f, 0, 1)));
    left.push([x - w, y]);
    right.push([x + w, y]);
  }
  const tail = [...left, ...right.reverse(), left[0]];
  rings.push(tail);
  main.push(...cutAway([tail], [{ ring: thorax }]), thorax);
  const arc = (t, w, sag, from = -1, to = 1) => Array.from({ length: 9 }, (_, i) => {
    const u = mix(from, to, i / 8);
    const [x, y] = at(clamp(t, 0, 1));
    return [x + u * w, y + sag * (1 - u * u)];
  });
  for (let i = 1; i < n; i++) main.push(arc(cut[i], width(cut[i]) * 0.95, 0.008));
  // Bakkroppsvedhengene
  for (const s of [-1, 1]) {
    const [x, y] = at(1);
    main.push(through([[x + s * q.wide * 0.25, y], [x + s * q.wide * 0.75, y + 0.035], [x + s * q.wide * 0.35, y + 0.075]], 6));
  }
  // Hodet: store øyne som møtes hos libellene, og sitter langt fra hverandre hos vannymfene
  const hy = 0.035 - th - 0.045;
  const joined = q.eyes === 'joined';
  const [ex, erx, ery] = joined ? [0.043, 0.05, 0.05] : [0.062, 0.027, 0.03];
  const face = joined ? oval(0, hy - 0.035, 0.038, 0.028) : oval(0, hy, 0.062, 0.028);
  const eyes = [-1, 1].map((s) => oval(s * ex, hy, erx, ery, 36).map(([x, y]) => (joined ? [s > 0 ? Math.max(0.001, x) : Math.min(-0.001, x), y] : [x, y])));
  rings.push(face, ...eyes);
  main.push(...cutAway([face], eyes.map((ring) => ({ ring }))), ...eyes);
  main.push(...[-1, 1].map((s) => [[s * 0.02, hy + ery * 0.8], [s * 0.025, 0.035 - th * 0.92]]));
  if (level > 1) {
    const g = (o.gap * 0.8) / S;
    // Runde former: strekene ligger tettest langs kanten
    for (const s of [-1, 1]) for (let y = -th + 0.02; y < th - 0.01; y += g * 1.1) {
      const w = tw * Math.sqrt(Math.max(0, 1 - (y / th) ** 2));
      const inn = rng.range(0.35, 0.62);
      if (w > 0.01) dark.push([[s * w, 0.035 + y], [s * w * (0.5 + inn / 2), 0.035 + y + 0.006], [s * w * inn, 0.035 + y + 0.008]]);
    }
    for (const s of [-1, 1]) for (let i = 1; i < 4; i++) {
      const r = 1 - i * 0.24;
      dark.push(oval(s * ex, hy, erx * r, ery * r, 24).slice(s > 0 ? 0 : 6, s > 0 ? 17 : 23).map(([x, y]) => [joined ? (s > 0 ? Math.max(0.004, x) : Math.min(-0.004, x)) : x, y]));
    }
    for (let i = 0; i < n; i++) {
      const [a, b] = [cut[i], cut[i + 1]];
      const count = Math.max(2, Math.round(((b - a) * (end - top)) / g));
      for (let j = 0; j < count; j++) {
        const f = (j + 0.5) / count;
        const t = mix(a, b, f);
        const w = width(t) * 0.92;
        const full = q.marks === 'plain' || (q.marks === 'rings' ? f > 0.62 || (i > 5 && i < 8) : q.marks === 'taper' ? i > 5 || f > 0.8 : f > 0.72 || f < 0.1);
        if (full) dark.push(arc(t, w, 0.006));
        else for (const s of [-1, 1]) dark.push(arc(t, w, 0.006, s, s * rng.range(q.marks === 'pairs' ? 0.45 : 0.6, 0.8)));
        if (q.marks === 'pairs' && !full) dark.push(arc(t, w, 0.006, -0.12, 0.12));
      }
    }
  }
  return { main, dark, rings };
}

function butterBody(kind, S, o) {
  const { rng, level } = o;
  const furry = BUTTERFLIES[kind].body === 'furry';
  const k = furry ? 1.45 : 1;
  const oval = (cy, rx, ry) => Array.from({ length: 49 }, (_, i) => [Math.cos((i / 48) * TAU) * rx, cy + Math.sin((i / 48) * TAU) * ry]);
  const chest = oval(-0.035, 0.05 * k, 0.095);
  const bend = rng.range(-0.012, 0.012) * o.natural;
  const width = (t) => k * 0.04 * Math.sin(Math.PI * (0.22 + 0.76 * t)) ** 0.7 * (1 - 0.25 * t);
  const long = furry ? 0.3 : 0.4;
  const at = (t) => [bend * t * t, 0.04 + long * t];
  const side = (s) => Array.from({ length: 31 }, (_, i) => [at(i / 30)[0] + s * width(i / 30), at(i / 30)[1]]);
  const belly = [...side(-1), ...side(1).reverse(), side(-1)[0]];
  const head = oval(-0.148, 0.03 * k, 0.028);
  const rings = [chest, belly, head];
  const main = [...cutAway([belly], [{ ring: chest }]), ...cutAway([head], [{ ring: chest }])];
  const dark = [];
  const feelers = [];
  for (const s of [-1, 1]) {
    const wave = rng.range(-0.02, 0.02) * o.natural;
    const line = through([[s * 0.012, -0.172], [s * 0.09, -0.29 + wave], [s * 0.2, -0.41 + wave], [s * 0.31, -0.5]].map(([x, y]) => (furry ? [x * 0.8, mix(-0.17, y, 0.62)] : [x, y])), 12);
    feelers.push(line);
    if (furry) for (let i = 3; i < line.length; i += level > 2 ? 1 : 2) for (const e of [-1, 1]) {
      const [[ax, ay], [bx, by]] = [line[i - 1], line[i]];
      const a = Math.atan2(by - ay, bx - ax) + e * 1.05;
      const l = 0.045 * Math.sin(Math.PI * clamp(i / line.length + 0.08, 0, 1));
      feelers.push([[bx, by], [bx + Math.cos(a) * l, by + Math.sin(a) * l]]);
    }
    else {
      const [x, y] = line.at(-1);
      feelers.push(...[0.35, 1].map((f) => Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * TAU; const q = spin(-0.7 * s, [Math.cos(a) * 0.021 * f, Math.sin(a) * 0.009 * f]); return [x + q[0] + s * 0.012, y + q[1] - 0.01]; })));
    }
  }
  for (const s of [-1, 1]) main.push(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * TAU; return [s * 0.024 * k + Math.cos(a) * 0.011, -0.155 + Math.sin(a) * 0.016]; }));
  // Hårene på forkroppen peker bakover og utover
  const hairs = Math.round((level > 2 ? 210 : level > 1 ? 120 : 46) * (furry ? 1.5 : 1));
  for (let i = 0; i < hairs; i++) {
    const [a, r] = [rng.range(0, TAU), Math.sqrt(rng.random()) * 0.98];
    const [x, y] = [Math.cos(a) * 0.05 * k * r, -0.035 + Math.sin(a) * 0.095 * r];
    const l = rng.range(0.018, 0.036);
    const turn = x * 14 + rng.range(-0.25, 0.25);
    dark.push([[x, y], [x + Math.sin(turn) * l * 0.5, y + l * 0.5], [x + Math.sin(turn * 1.3) * l, y + Math.cos(turn) * l]]);
  }
  const rows = level > 1 ? Math.round((long * S) / (o.gap * 0.9)) : 7;
  for (let i = 1; i < rows; i++) {
    const t = i / rows;
    const [x, y] = at(t);
    const w = width(t) * 0.95;
    const deep = level > 1 && Math.floor(t * 8) !== Math.floor((t - 1 / rows) * 8);
    if (level === 1 || deep) dark.push(Array.from({ length: 9 }, (_, j) => [x + mix(-w, w, j / 8), y + 0.008 * (1 - (j / 4 - 1) ** 2)]));
    else for (const s of [-1, 1]) dark.push([[x + s * w, y], [x + s * w * rng.range(0.25, 0.6), y + 0.006]]);
  }
  return { main, dark, feelers, rings };
}

const KEYS = ['main', 'veins', 'net', 'dark', 'gleam', 'blue'];
const map = (q, fn) => Object.fromEntries(Object.entries(q).map(([key, v]) => [key, key === 'ring' ? v.map(fn) : v.map((pl) => pl.map(fn))]));

/**
 * Vingene til ett dyr, i mm rundt (0, 0). size: lengden på forvingen.
 * @param {object} o  part: 'whole' | 'side' | 'fore' | 'hind', level 1–4, cellPct, gap (mm), natural 0–2, spread (°), fantasy 0–1, rng, noise
 * @returns {{main, veins, net, dark, gleam, blue, cells, ring, box}}
 */
export function wings(kind, { part = 'whole', size: S, level = 3, cellPct = 1, gap = 0.9, natural = 1, spread = 0, fantasy = 0, rng, noise }) {
  const o = { level, cellPct, gap, natural, fantasy, rng, noise };
  const dragon = isDragonfly(kind);
  const tilt = (spread * Math.PI) / 180;
  const whole = part === 'whole';
  const parts = [];
  for (const side of whole ? [1, -1] : [1]) for (const hind of part === 'fore' ? [false] : part === 'hind' ? [true] : [false, true]) {
    const wing = (dragon ? netWing : scaleWing)(kind, hind, S, o);
    wing.veins = clipToShape(wing.veins, [wing.ring], 'inside');
    const jitter = rng.range(-0.025, 0.025) * natural;
    const place = dragon
      ? (q) => { const [x, y] = spin((hind ? 0.13 : -0.13) + (hind ? tilt : -tilt) + jitter, hind ? [q[0] * 0.965, q[1]] : q); return [side * (x + 0.045), y + (hind ? 0.1 : -0.045)]; }
      : (q) => { const [x, y] = spin((hind ? tilt * 0.7 : -tilt) + jitter, q); return [side * x, y]; };
    parts.push({ hind, ...map(wing, place) });
  }
  const body = whole ? (dragon ? dragonBody : butterBody)(kind, S, o) : null;
  const out = { main: [], veins: [], net: [], dark: [], gleam: [], blue: [], cells: [] };
  const bodyHoles = (body?.rings ?? []).map((ring) => ({ ring }));
  for (const w of parts) {
    // Forvingen ligger over bakvingen på samme side
    const over = w.hind ? parts.filter((q) => !q.hind && Math.sign(q.ring[40][0]) === Math.sign(w.ring[40][0])).map((q) => ({ ring: q.ring })) : [];
    const holes = [...bodyHoles, ...over];
    for (const key of KEYS) for (const pl of cutAway(w[key], holes, 0.004)) out[key].push(pl);
    for (const c of w.cells) out.cells.push([[...c, c[0]], ...holes.map((h) => h.ring)]);
  }
  if (body) {
    out.main.push(...body.main, ...(body.feelers ?? []));
    out.dark.push(...body.dark);
  }
  const mm = ([x, y]) => [x * S, y * S];
  for (const key of KEYS) out[key] = out[key].map((pl) => pl.map(mm));
  // Hull deles mellom cellene, så hver ring regnes om bare én gang
  const done = new Map();
  const ringMm = (r) => done.get(r) ?? (done.set(r, r.map(mm)), done.get(r));
  out.cells = out.cells.map((rings) => rings.map(ringMm));
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const pl of out.main) for (const [x, y] of pl) [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
  out.box = [x0, y0, x1, y1];
  return out;
}
