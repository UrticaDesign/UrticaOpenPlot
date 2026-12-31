// core/wallpaperMotifs.js
// Ferdige motiver til tapetmønstrene. De er rene ornamenter av buer, og alle er skjeve med vilje: et motiv som er likt på
// begge sider, ville skjult forskjellen på måtene å gjenta det på. Tegnet i et felt fra omtrent −1 til 1. DOM-fri.

import { ring } from './machine.js';

/** En strek der krumningen er en funksjon av hvor langt ut på streken man er (0 til 1). */
function bend(x, y, heading, len, curve, n = 90) {
  const out = [[x, y]];
  let a = heading;
  for (let i = 0; i < n; i++) {
    a += (curve((i + 0.5) / n) * len) / n;
    x += (Math.cos(a) * len) / n;
    y += (Math.sin(a) * len) / n;
    out.push([x, y]);
  }
  return out;
}

/** Omrisset av en strek med bredde: width(t) er avstanden fra midten til kanten. */
function outline(mid, width) {
  const n = mid.length - 1;
  const side = (s) => mid.map((p, i) => {
    const [a, b] = [mid[Math.max(0, i - 1)], mid[Math.min(n, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const w = width(i / n) * s;
    return [p[0] - ((b[1] - a[1]) / l) * w, p[1] + ((b[0] - a[0]) / l) * w];
  });
  const loop = [...side(1), ...side(-1).reverse()];
  return [...loop, loop[0]];
}

/** En dråpe med bøyd spiss, med en strek inni. */
function drop(x, y, heading, len, turn, wide) {
  const mid = bend(x, y, heading, len, () => turn, 40);
  return [outline(mid, (t) => wide * Math.sin(Math.PI * t ** 0.62) ** 0.9), mid.slice(3, 26)];
}

function vine() {
  const stem = bend(-0.95, 0.75, -0.55, 4.6, (t) => 1.1 - 2.2 * t - 9 * t ** 5, 140);
  const at = (t) => {
    const i = Math.round(t * (stem.length - 1));
    return [...stem[i], Math.atan2(stem[i + 1][1] - stem[i][1], stem[i + 1][0] - stem[i][0])];
  };
  const out = [stem];
  for (const [t, side, len, wide] of [[0.09, -1, 0.55, 0.11], [0.2, 1, 0.5, 0.1], [0.33, -1, 0.42, 0.09], [0.46, 1, 0.4, 0.085]]) {
    const [x, y, a] = at(t);
    out.push(...drop(x, y, a + side * 0.75, len, -side * 1.6, wide));
  }
  out.push(ring(...stem.at(-1), 0.05, 14));
  return out;
}

function paisley() {
  const mid = bend(-0.35, 0.8, -1.25, 2.15, (t) => 0.35 + 2.9 * t ** 2, 80);
  const width = (t) => 0.5 * Math.sin(Math.PI * t ** 0.5) ** 0.85;
  const out = [outline(mid, width), outline(mid.slice(8, 62), (t) => Math.max(0.02, 0.33 * Math.sin(Math.PI * t ** 0.62) ** 0.9))];
  // Perler på rekke, mindre og mindre mot spissen
  for (const [t, r] of [[0.2, 0.1], [0.33, 0.085], [0.45, 0.065], [0.555, 0.045]]) out.push(ring(...mid[Math.round(t * 80)], r, 18));
  return out;
}

function fan() {
  const arc = (r, a, b) => Array.from({ length: 31 }, (_, i) => [-0.75 + r * Math.cos(a + ((b - a) * i) / 30), 0.75 + r * Math.sin(a + ((b - a) * i) / 30)]);
  const out = [];
  for (const r of [0.45, 0.75, 1.05, 1.35, 1.65]) out.push(arc(r, -Math.PI / 2, -Math.PI * (0.02 + 0.09 * (r - 0.45))));
  for (let k = 0; k < 5; k++) {
    const a = -Math.PI / 2 + 0.05 + k * 0.2;
    out.push([[-0.75 + 1.05 * Math.cos(a), 0.75 + 1.05 * Math.sin(a)], [-0.75 + 1.35 * Math.cos(a), 0.75 + 1.35 * Math.sin(a)]]);
  }
  out.push(ring(0.72, 0.55, 0.2, 24), ring(0.72, 0.55, 0.09, 16));
  return out;
}

function waves() {
  return [0, 1, 2, 3].map((k) => bend(-0.95 + k * 0.05, 0.05 + k * 0.24, -0.9, 2.3 - k * 0.32, (t) => 3.1 - 5.4 * t - 5 * t ** 4, 70));
}

const flag = () => [[[-0.55, 1], [-0.55, -1], [0.75, -0.45], [-0.55, 0.1]], [[-0.55, -0.72], [0.12, -0.45], [-0.55, -0.17]]];

export const MOTIFS = { vine, paisley, fan, waves, flag };
