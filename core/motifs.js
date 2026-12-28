// core/motifs.js
// Plasserer hele motiver på arket: på rekke, eller tett i tett i ulike størrelser. Brukes av sukkulenter og sopper. DOM-fri.

import { gridSpots } from './gridSpots.js';
import { lichenSpots } from './lichens.js';

/** Rammen rundt en liste med linjer: [x0, y0, x1, y1]. */
export function boxOf(lines) {
  const m = [Infinity, Infinity, -Infinity, -Infinity];
  for (const pl of lines) for (const [x, y] of pl) {
    if (x < m[0]) m[0] = x;
    if (y < m[1]) m[1] = y;
    if (x > m[2]) m[2] = x;
    if (y > m[3]) m[3] = y;
  }
  return m;
}

/**
 * @param {object} o  layout ('rows' eller 'bed'), count (på rekke), size (største bredde i et bed, mm), ratio (høyde/bredde), air 0–1, rng
 * @returns {Array<{x, y, w, h, round?}>} ett sted for hvert motiv
 */
export function motifSpots(b, { layout, count, size, ratio = 1, air = 0.1, rng }) {
  if (layout !== 'bed') return gridSpots(b, count, ratio, count > 1 ? 1 - air : 1);
  const r = Math.min(size, b.w, b.h) / 2;
  // Hele motivet skal ligge på arket
  return lichenSpots({ x: b.x, y: b.y, w: b.w, h: b.h }, { size: r, cover: 1, uneven: 0.75, touching: false, rng })
    .map((s) => ({ ...s, r: Math.min(s.r, s.x - b.x, s.y - b.y, b.x + b.w - s.x, b.y + b.h - s.y) }))
    .filter((s) => s.r > r * 0.14)
    .map((s) => ({ x: s.x, y: s.y, w: s.r * 2 * (1 - air), h: s.r * 2 * (1 - air), round: true }));
}

/**
 * Legger et motiv på plass. q: { navn: linjer, cells: [[ring, ...det som dekker]] }. edge: linjene som bestemmer størrelsen.
 * @param {object} out  samler linjene fra alle motivene
 */
export function placeMotif(out, q, edge, spot, turn = 0) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const spin = ([x, y]) => [x * c - y * s, x * s + y * c];
  const [x0, y0, x1, y1] = boxOf(edge.map((pl) => pl.map(spin)));
  const mid = [(x0 + x1) / 2, (y0 + y1) / 2];
  let k = Math.min(spot.w / (x1 - x0), spot.h / (y1 - y0));
  if (spot.round) k = spot.w / 2 / Math.max(...edge.flat().map((e) => { const [x, y] = spin(e); return Math.hypot(x - mid[0], y - mid[1]); }));
  const put = (e) => { const [x, y] = spin(e); return [spot.x + (x - mid[0]) * k, spot.y + (y - mid[1]) * k]; };
  for (const [key, list] of Object.entries(q)) (out[key] ??= []).push(...list.map((pl) => (key === 'cells' ? pl.map((r) => r.map(put)) : pl.map(put))));
}
