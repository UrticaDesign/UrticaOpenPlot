// core/hatchPicture.js
// Små bilder av hvert slag strøk til knappene i panelet: lyst til venstre og mørkt til høyre. DOM-fri.

import { shadeFace } from './handShade.js';

export const PICTURE_BOX = { x: 0, y: 0, w: 27, h: 17 };
const memo = new Map();

/** Strekene i bildet, som en SVG-sti i rammen PICTURE_BOX. */
export function hatchPicture(style) {
  if (!memo.has(style)) memo.set(style, (style === 'ruled' ? ruled() : drawn(style)).map((pl) => `M${pl.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}`).join(''));
  return memo.get(style);
}

const inBox = (x, y) => x >= 0.6 && y >= 0.6 && x <= PICTURE_BOX.w - 0.6 && y <= PICTURE_BOX.h - 0.6;

const drawn = (style) => shadeFace((x, y) => (inBox(x, y) ? (x < PICTURE_BOX.w * 0.52 ? 0.45 : 0.75) : -1), { box: PICTURE_BOX, face: inBox, spacingMm: 1.5, style, angle: 1.05, levels: 2, seed: 7, uneven: 0.8 });

function ruled() {
  const { w, h } = PICTURE_BOX;
  const out = [];
  for (const [from, dir] of [[0.6, 1], [w * 0.52, -1]]) for (let c = -h; c < w + h; c += 1.9) {
    // x = c + dir · y, klippet til rammen
    const ys = [(from - c) * dir, (w - 0.6 - c) * dir].sort((a, b) => a - b);
    const [a, b] = [Math.max(0.6, ys[0]), Math.min(h - 0.6, ys[1])];
    if (b - a > 0.8) out.push([[c + dir * a, a], [c + dir * b, b]]);
  }
  return out;
}
