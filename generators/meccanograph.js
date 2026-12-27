// generators/meccanograph.js
// Tegnebord med veiver, som meccanografen (Meccano, fra 1910-årene): bordet går rundt mens en eksenter skyver det
// fram og tilbake, og en veiv svinger pennearmen. Tannhjulene bestemmer hvor mange bølger det blir per runde.

import { fitCentered, gcd, spin, onLayers, TAU, DEG } from '../core/machine.js';

export const meta = {
  id: 'meccanograph',
  name: 'Tegnebord med veiver',
  category: 'Tegnemaskiner',
  seedless: true,
  series: () => ['lobes', [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16]],
  fileVariant: false,
  starts: [
    { name: 'Vevd krans', params: {} },
    { name: 'Sju blader', params: { lobes: 7, turns: 1, copies: 14, copyStepPct: 5.5, armPct: 55, crankPct: 26, slidePct: 14 } },
    { name: 'Løkker utover', params: { lobes: 5, turns: 13, crankPct: 34, slidePct: 34, phaseDeg: 90, armPct: 58 } },
    { name: 'Stort nett', params: { lobes: 3, turns: 31, crankPct: 45, slidePct: 20, armPct: 45 } },
  ],
  params: [
    { key: 'lobes', label: 'Bølger per runde (tannhjul)', type: 'range', min: 2, max: 24, step: 1, default: 4 },
    { key: 'turns', label: 'Runder før mønsteret lukker seg', type: 'range', min: 1, max: 80, step: 1, default: 23, help: 'Ved 1 går pennen i samme spor hver runde. Ved flere runder flytter mønsteret seg litt for hver gang, til linjen møter seg selv.' },
    { key: 'armPct', label: 'Pennens avstand fra midten (%)', type: 'range', min: 5, max: 95, step: 1, default: 62 },
    { key: 'crankPct', label: 'Veiven på pennearmen (%)', type: 'range', min: 0, max: 60, step: 1, default: 30 },
    { key: 'slidePct', label: 'Eksenteren som skyver bordet (%)', type: 'range', min: 0, max: 60, step: 1, default: 16 },
    { key: 'phaseDeg', label: 'Forskyvning mellom veiv og eksenter (°)', type: 'range', min: 0, max: 360, step: 5, default: 60 },
    { key: 'copies', label: 'Antall figurer inni hverandre', type: 'range', min: 1, max: 24, step: 1, default: 1 },
    { key: 'copyStepPct', label: 'Flytt pennen innover per figur (%)', type: 'range', min: 0.5, max: 12, step: 0.5, default: 4, showIf: (p) => p.copies > 1 },
    { key: 'separateLayers', label: 'Fordel figurene på flere lag', type: 'checkbox', default: false, showIf: (p) => p.copies > 1 },
  ],
};

export function generate({ boundsMm: b, params: p }) {
  const turns = Math.round(p.turns);
  // Hele antall bølger over alle rundene, uten felles faktor, så linjen lukker seg først etter siste runde
  let waves = Math.round(p.lobes) * turns + 1;
  if (turns === 1) waves = Math.round(p.lobes);
  while (gcd(waves, turns) !== 1) waves++;
  const steps = Math.min(90000, Math.max(turns * 360, waves * 60));
  const figures = [];
  let maxR = 0;
  for (let c = 0; c < Math.round(p.copies); c++) {
    const arm = p.armPct - c * p.copyStepPct;
    if (arm < 0 && c) break;
    const pl = [];
    for (let i = 0; i <= steps; i++) {
      const w = (TAU * waves * i) / steps;
      const q = [arm + p.crankPct * Math.cos(w), p.slidePct * Math.sin(w + p.phaseDeg * DEG)];
      maxR = Math.max(maxR, Math.hypot(...q));
      pl.push(spin(q, (TAU * turns * i) / steps));
    }
    figures.push([pl]);
  }
  return onLayers(figures.map((f) => fitCentered(f, b, maxR)), p.separateLayers, 'Figur');
}
