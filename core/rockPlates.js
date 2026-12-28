// core/rockPlates.js
// Helleristninger sporet kant for kant etter gamle avtegninger som er fri for opphavsrett. DOM-fri.
// tegneby: Oscar Montelius, «Kulturgeschichte Schwedens» (1906), fig. 220, feltet på Tegneby i Tanum, Bohuslän.
// Data lages av tools/trace_rock_field.py og tools/build_rock_plate.py.

import tegneby from './rockPlates/tegneby.js';

export const ROCK_PLATES = { tegneby };

/** Flatene i et sporet felt, lagt midt i b: hver flate er [ytterkant, ...hull], lukkede ringer i mm. */
export function plateRegions(plate, b, fill = 0.96) {
  // Måles etter figurene, ikke etter siden i boka, så feltet fyller arket
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const regions of plate.figs) for (const [outer] of regions) for (let i = 0; i < outer.length; i += 2) [x0, y0, x1, y1] = [Math.min(x0, outer[i]), Math.min(y0, outer[i + 1]), Math.max(x1, outer[i]), Math.max(y1, outer[i + 1])];
  const k = Math.min(b.w / (x1 - x0), b.h / (y1 - y0)) * fill;
  const [ox, oy] = [b.x + (b.w - (x1 - x0) * k) / 2 - x0 * k, b.y + (b.h - (y1 - y0) * k) / 2 - y0 * k];
  const ring = (flat) => {
    const pts = [];
    for (let i = 0; i < flat.length; i += 2) pts.push([ox + flat[i] * k, oy + flat[i + 1] * k]);
    pts.push([...pts[0]]);
    return pts;
  };
  return plate.figs.flatMap((regions) => regions.map((rings) => rings.map(ring)));
}
