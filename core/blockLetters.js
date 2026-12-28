// core/blockLetters.js
// Tykke bokstaver av énstreksskrift: omrisset av strekene når pennen tenkes med tykkelsen 2r og runde ender.
// Ringene kan fylles med core/fillEngine.js. DOM-fri.

import { isolines, polygonArea } from './marchingSquares.js';

/** @returns ringer (lukkede polylinjer) rundt strekene, r mm fra midten av dem */
export function thickOutline(polylines, r) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const pl of polylines) for (const [x, y] of pl) {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  if (!Number.isFinite(x0) || !(r > 0)) return [];
  let cell = Math.min(r / 3, 0.4);
  const pad = r + 2 * cell;
  const w = x1 - x0 + 2 * pad, h = y1 - y0 + 2 * pad;
  cell = Math.max(cell, Math.sqrt((w * h) / 2e6)); // høyst to millioner ruter
  const cols = Math.ceil(w / cell), rows = Math.ceil(h / cell);
  const ox = x0 - pad, oy = y0 - pad;
  const data = new Float32Array(cols * rows).fill(-2 * cell);
  const reach = r + 2 * cell;
  for (const pl of polylines) for (let k = 1; k < pl.length; k++) {
    const [ax, ay] = pl[k - 1], [bx, by] = pl[k];
    const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy || 1e-9;
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - reach - ox) / cell)), i1 = Math.min(cols - 1, Math.ceil((Math.max(ax, bx) + reach - ox) / cell));
    const j0 = Math.max(0, Math.floor((Math.min(ay, by) - reach - oy) / cell)), j1 = Math.min(rows - 1, Math.ceil((Math.max(ay, by) + reach - oy) / cell));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = ox + (i + 0.5) * cell, y = oy + (j + 0.5) * cell;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len2));
      const v = r - Math.hypot(x - ax - t * dx, y - ay - t * dy);
      if (v > data[j * cols + i]) data[j * cols + i] = v;
    }
  }
  return isolines({ cols, rows, data, cellMm: cell, x0: ox, y0: oy }, 0, { padValue: -2 * cell })
    .filter((pl) => pl.length > 3 && polygonArea(pl) > cell * cell * 4);
}
