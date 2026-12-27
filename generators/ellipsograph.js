// generators/ellipsograph.js
// Ellipsograf (Arkimedes' trammel): to klosser glir i hvert sitt spor i et kryss, og en stang går gjennom begge.
// Pennen ytterst på stangen tegner en nøyaktig ellipse. Halvaksene er avstandene fra pennen til de to klossene.

import { onLayers, clipToCircle, TAU, DEG } from '../core/machine.js';

export const meta = {
  id: 'ellipsograph',
  name: 'Ellipsograf',
  category: 'Tegnemaskiner',
  seedless: true,
  series: () => ['narrowPct', [10, 18, 26, 34, 42, 50, 58, 66, 74, 82, 90, 96]],
  fileVariant: false,
  starts: [
    { name: 'Blomst av ellipser', params: {} },
    { name: 'Stangen i mange stillinger', params: { copies: 1, narrowPct: 0, rods: 72, machine: true } },
    { name: 'Vridd tunnel', params: { copies: 40, turnDeg: 4, shrinkPct: 2.3, narrowPct: 70 } },
    { name: 'Maskinen', params: { copies: 1, narrowPct: 55, rods: 1, machine: true } },
  ],
  params: [
    { key: 'narrowPct', label: 'Bredde på ellipsen (% av lengden)', type: 'range', min: 0, max: 100, step: 1, default: 38 },
    { key: 'copies', label: 'Antall ellipser', type: 'range', min: 1, max: 120, step: 1, default: 24 },
    { key: 'turnDeg', label: 'Vri per ellipse (°)', type: 'range', min: 0, max: 90, step: 0.5, default: 7.5, showIf: (p) => p.copies > 1 },
    { key: 'shrinkPct', label: 'Mindre per ellipse (%)', type: 'range', min: 0, max: 10, step: 0.1, default: 0, showIf: (p) => p.copies > 1 },
    { key: 'rods', label: 'Tegn stangen i så mange stillinger', type: 'range', min: 0, max: 180, step: 1, default: 0, help: 'Med mange stillinger danner stengene en stjerne med fire spisser (en astroide) i midten.' },
    { key: 'machine', label: 'Tegn krysset med sporene', type: 'checkbox', default: false },
    { key: 'separateLayers', label: 'Fordel figurene på flere lag', type: 'checkbox', default: false, showIf: (p) => p.copies > 1 },
  ],
};

export function generate({ boundsMm: b, params: p }) {
  const [cx, cy, R] = [b.x + b.w / 2, b.y + b.h / 2, (Math.min(b.w, b.h) / 2) * 0.97];
  const thin = p.narrowPct / 100;
  const n = Math.round(p.copies);
  const at = (x, y, turn) => [cx + x * Math.cos(turn) - y * Math.sin(turn), cy + x * Math.sin(turn) + y * Math.cos(turn)];
  const up = b.h > b.w && n === 1 ? 90 * DEG : 0;
  const figures = [];
  for (let k = 0; k < n; k++) {
    const a = R * Math.max(0, 1 - (k * p.shrinkPct) / 100);
    if (a < 1) break;
    const turn = up + k * p.turnDeg * DEG;
    const N = Math.max(60, Math.min(720, Math.ceil(a * 5)));
    figures.push([Array.from({ length: N + 1 }, (_, i) => at(a * Math.cos((i / N) * TAU), a * thin * Math.sin((i / N) * TAU), turn))]);
  }
  const layers = onLayers(figures, p.separateLayers, 'Ellipse', 4);
  const next = () => Math.max(-1, ...layers.map((l) => l.layerIndex)) + 1;
  // Klossene står i avstand a − b fra hverandre på stangen: X i det lange sporet, Y i det korte
  const gap = R * (1 - thin);
  const rods = Math.round(p.rods);
  if (rods && gap > 0.5) {
    const lines = [];
    for (let i = 0; i < rods; i++) {
      const t = ((i + (rods === 1 ? 0.13 : 0)) / rods) * TAU;
      const pen = [R * Math.cos(t), R * thin * Math.sin(t)];
      const far = [0, -gap * Math.sin(t)];
      lines.push([at(...pen, up), at(...far, up)]);
      if (p.machine && rods <= 6) for (const [x, y] of [[gap * Math.cos(t), 0], far, pen]) lines.push(Array.from({ length: 25 }, (_, k) => at(x + 1.6 * Math.cos((k / 24) * TAU), y + 1.6 * Math.sin((k / 24) * TAU), up)));
    }
    layers.push({ layerIndex: next(), name: 'Stang', polylines: lines });
  }
  if (p.machine) {
    const [s, w] = [Math.max(12, gap) + 6, 2.5];
    const slot = (turn) => [[-s, -w], [s, -w], [s, w], [-s, w], [-s, -w]].map(([x, y]) => at(x, y, turn));
    const open = [];
    // Sporene krysser hverandre, så veggene er åpne i midten
    for (const turn of [up, up + 90 * DEG]) {
      const o = slot(turn);
      open.push([o[0], at(-w, -w, turn)], [at(w, -w, turn), o[1], o[2], at(w, w, turn)], [at(-w, w, turn), o[3], o[4]]);
    }
    layers.push({ layerIndex: next(), name: 'Maskin', polylines: clipToCircle(open, cx, cy, R * 1.5) });
  }
  return layers;
}
