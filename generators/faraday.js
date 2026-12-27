// generators/faraday.js
// Faraday-bølger (cymatikk): når en skål med vann rister opp og ned, står det bølger på overflaten. Mønsteret er en sum
// av stående bølger med lik lengde i jevnt fordelte retninger: 2 gir ruter, 3 gir sekskanter, 4 og flere gir stjerner
// som aldri gjentar seg helt. Linjene er høydelinjer på vannflaten.

import { sampleGrid } from '../core/edgeTrace.js';
import { isolines } from '../core/marchingSquares.js';
import { simplify } from '../core/polyline.js';
import { ring, clipToCircle, TAU, DEG } from '../core/machine.js';

const WAYS = { stripes: 1, squares: 2, hexagons: 3, eight: 4, ten: 5, twelve: 6, fourteen: 7 };

export const meta = {
  id: 'faraday',
  name: 'Bølger i en skål (cymatikk)',
  category: 'Fysikk og felt',
  seedless: true,
  series: () => ['pattern', Object.keys(WAYS)],
  fileVariant: 'pattern',
  starts: [
    { name: 'Tolvtallig stjerne', params: {} },
    { name: 'Sekskanter', params: { pattern: 'hexagons', waveMm: 22, levels: 9 } },
    { name: 'To toner på en gang', params: { pattern: 'hexagons', waveMm: 34, second: 60, secondRatio: 1.93, levels: 8 } },
    { name: 'Ringer fra kanten', params: { pattern: 'squares', edge: 45, waveMm: 15, levels: 6 } },
  ],
  params: [
    { key: 'pattern', label: 'Mønster', type: 'select', options: Object.keys(WAYS), labels: { stripes: 'Striper', squares: 'Ruter', hexagons: 'Sekskanter', eight: 'Åttetallig stjerne', ten: 'Titallig stjerne', twelve: 'Tolvtallig stjerne', fourteen: 'Fjortentallig stjerne' }, default: 'twelve' },
    { key: 'dish', label: 'Skål', type: 'select', options: ['circle', 'sheet'], labels: { circle: 'Rund skål', sheet: 'Hele arket' }, default: 'circle' },
    { key: 'waveMm', label: 'Avstand mellom bølgene (mm)', type: 'range', min: 4, max: 80, step: 0.5, default: 19, help: 'Høy tone gir korte bølger, lav tone gir lange.' },
    { key: 'levels', label: 'Høydelinjer', type: 'range', min: 1, max: 24, step: 1, default: 7 },
    { key: 'edge', label: 'Ringer fra kanten av skålen (%)', type: 'range', min: 0, max: 100, step: 1, default: 12, showIf: { dish: 'circle' } },
    { key: 'second', label: 'Styrke på en ekstra tone (%)', type: 'range', min: 0, max: 100, step: 1, default: 0 },
    { key: 'secondRatio', label: 'Den ekstra tonen (ganger så høy)', type: 'range', min: 1.1, max: 4, step: 0.01, default: 1.93, showIf: (p) => p.second > 0 },
    { key: 'phaseDeg', label: 'Flytt bølgene (°)', type: 'range', min: 0, max: 180, step: 1, default: 0, help: 'Forandrer hva som står midt i mønsteret: en topp, en bunn eller noe midt imellom.' },
    { key: 'turnDeg', label: 'Drei mønsteret (°)', type: 'range', min: 0, max: 180, step: 1, default: 0 },
    { key: 'topsOnLayer', label: 'Topper og bunner på hvert sitt lag', type: 'checkbox', default: true },
  ],
};

export function generate({ boundsMm: b, params: p, progress }) {
  const n = WAYS[p.pattern] || 6;
  const round = p.dish === 'circle';
  const [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2];
  const R = (Math.min(b.w, b.h) / 2) * 0.98;
  const area = round ? { x: cx - R, y: cy - R, w: 2 * R, h: 2 * R } : b;
  const k = TAU / p.waveMm;
  const dirs = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI + p.turnDeg * DEG;
    return [Math.cos(a), Math.sin(a)];
  });
  const turned = dirs.map(([x, y]) => [x * Math.cos(Math.PI / (2 * n)) - y * Math.sin(Math.PI / (2 * n)), x * Math.sin(Math.PI / (2 * n)) + y * Math.cos(Math.PI / (2 * n))]);
  const [mix, rim, ph] = [p.second / 100, round ? p.edge / 100 : 0, p.phaseDeg * DEG];
  const field = (X, Y) => {
    const [x, y] = [X - cx, Y - cy];
    let v = 0;
    for (const [c, s] of dirs) v += Math.cos(k * (x * c + y * s) + ph);
    v /= n;
    if (mix) {
      let w = 0;
      for (const [c, s] of turned) w += Math.cos(k * p.secondRatio * (x * c + y * s) + ph);
      v = (v + (mix * w) / n) / (1 + mix);
    }
    if (rim) {
      const r = Math.hypot(x, y);
      // Bølgene fra kanten er sterkest ytterst
      const near = rim * Math.exp((r - R) / (p.waveMm * 1.5));
      v = v * (1 - near) + near * 0.8 * Math.cos(k * (R - r));
    }
    return v;
  };
  const short = p.second ? p.waveMm / p.secondRatio : p.waveMm;
  const grid = sampleGrid(area, Math.max(0.3, Math.min(1.2, short / 16)), field);
  let [lo, hi] = [Infinity, -Infinity];
  for (const v of grid.data) {
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  const m = Math.round(p.levels);
  const [high, low] = [[], []];
  for (let i = 0; i < m; i++) {
    const u = (i + 0.5) / m;
    const at = lo + (hi - lo) * (0.06 + 0.88 * u);
    const lines = isolines(grid, at, { padValue: lo - 1 }).map((pl) => simplify(pl, 0.03));
    // Linjer langs selve kanten av rutenettet hører ikke til mønsteret
    const own = round ? clipToCircle(lines, cx, cy, R - 0.6) : clipEdge(lines, b);
    (at >= 0 || !p.topsOnLayer ? high : low).push(...own);
    progress?.((i + 1) / m);
  }
  const layers = [{ layerIndex: 0, name: p.topsOnLayer ? 'Topper' : 'Bølger', polylines: high }, { layerIndex: 1, name: 'Bunner', polylines: low }].filter((l) => l.polylines.length);
  if (round) layers.push({ layerIndex: layers.length, name: 'Skål', polylines: [ring(cx, cy, R)] });
  return layers;
}

/** Deler linjene der de følger kanten av arket. */
function clipEdge(lines, b) {
  const out = [];
  const inside = ([x, y]) => x > b.x + 0.7 && y > b.y + 0.7 && x < b.x + b.w - 0.7 && y < b.y + b.h - 0.7;
  for (const pl of lines) {
    let run = [];
    for (const q of pl) {
      if (inside(q)) run.push(q);
      else {
        if (run.length > 1) out.push(run);
        run = [];
      }
    }
    if (run.length > 1) out.push(run);
  }
  return out;
}
