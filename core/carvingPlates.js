// core/carvingPlates.js
// Ornamenter sporet strek for strek etter gamle tegninger som er fri for opphavsrett. DOM-fri.
// meyer26a og meyer26b: Franz Sales Meyer (1849–1927), «Handbook of Ornament» (engelsk utgave 1900),
// plansje 26 «Artificial Foliage», fig. 4 og 5: akantusranker fra renessansen.
// salin607 og salin567: Bernhard Salin (1861–1931), «Die altgermanische Thierornamentik» (1904), fig. 607 a (dyr fra et
// bronsebeslag, Gotland) og fig. 567 f (seks dyr flettet i hverandre, Södermanland).
// Data lages av tools/trace_line_plate.py.

import meyer26a from './carvingPlates/meyer26a.js';
import meyer26b from './carvingPlates/meyer26b.js';
import salin607 from './carvingPlates/salin607.js';
import salin567 from './carvingPlates/salin567.js';

export const CARVING_PLATES = { meyer26a, meyer26b, salin607, salin567 };

/**
 * Strekene i en sporet tegning, lagt midt i b, i mm. Lengste først.
 * shortest: streker kortere enn denne andelen av tegningens høyde tas ikke med. mirror: speilvendt.
 */
export function plateLines(plate, b, { fill = 0.94, shortest = 0, mirror = false } = {}) {
  // dark[0]: omriss av brede svarte flater. De tegnes alltid og regnes med i størrelsen.
  const rims = plate.dark?.[0] ?? [];
  plate = { ...plate, lines: [...rims, ...plate.lines] };
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const l of plate.lines) for (let i = 0; i < l.length; i += 2) [x0, y0, x1, y1] = [Math.min(x0, l[i]), Math.min(y0, l[i + 1]), Math.max(x1, l[i]), Math.max(y1, l[i + 1])];
  const k = Math.min(b.w / (x1 - x0), b.h / (y1 - y0)) * fill;
  const [ox, oy] = [b.x + (b.w - (x1 - x0) * k) / 2, b.y + (b.h - (y1 - y0) * k) / 2];
  const out = [];
  plate.lines.forEach((l, n) => {
    const pts = [];
    let len = 0;
    for (let i = 0; i < l.length; i += 2) {
      pts.push([ox + (mirror ? x1 - l[i] : l[i] - x0) * k, oy + (l[i + 1] - y0) * k]);
      if (i) len += Math.hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1]);
    }
    if (n < rims.length || len >= shortest * (y1 - y0)) out.push(pts);
  });
  return out;
}
