// generators/cycloidotrope.js
// Rosetter i sotet glass, som med cycloidotropen til lysbildeapparatet (England, 1800-tallet): en rund, sotet
// glassplate går rundt i rammen mens en stift på en leddet arm risser i sotet. Stiften stilles om mellom hver
// rosett, så figurene flettes i hverandre og blir mer og mer innviklede.

import { fitToBounds, spin, ring, gcd, onLayers, TAU } from '../core/machine.js';

export const meta = {
  id: 'cycloidotrope',
  name: 'Rosetter i sotet glass',
  category: 'Tegnemaskiner',
  fileVariant: false,
  starts: [
    { name: 'Tre flettede rosetter', params: {} },
    { name: 'Én fin rosett', params: { figures: 1, waves: 37, turns: 11 } },
    { name: 'Tett lysbilde', params: { figures: 6, waves: 29, turns: 6 } },
  ],
  params: [
    { key: 'figures', label: 'Antall rosetter', type: 'range', min: 1, max: 8, step: 1, default: 3 },
    { key: 'waves', label: 'Svingninger til sammen', type: 'range', min: 3, max: 150, step: 1, default: 31 },
    { key: 'turns', label: 'Runder glasset går', type: 'range', min: 1, max: 40, step: 1, default: 7 },
    { key: 'swing', label: 'Utslag på stiften (%)', type: 'range', min: 2, max: 50, step: 1, default: 24 },
    { key: 'vary', label: 'Hvor mye stiften stilles om (%)', type: 'range', min: 0, max: 100, step: 1, default: 60, showIf: (p) => p.figures > 1 },
    { key: 'drawSlide', label: 'Tegn rammen rundt glasset', type: 'checkbox', default: true, help: 'Lysbildet var svart med lyse streker. Prøv hvit gelpenn på svart papir.' },
    { key: 'separateLayers', label: 'Fordel figurene på flere lag', type: 'checkbox', default: false, showIf: (p) => p.figures > 1 },
  ],
};

export function generate({ boundsMm: b, params: p, rng }) {
  const n = Math.round(p.figures);
  const turns = Math.round(p.turns);
  // Glasset har radius 100. Armen er festet utenfor glasset, så stiften går i en bue ut og inn over det.
  const [PIVOT, ARM] = [135, 120];
  const angleFor = (r) => Math.acos(Math.max(-1, Math.min(1, (PIVOT * PIVOT + ARM * ARM - r * r) / (2 * PIVOT * ARM))));
  const figures = [];
  for (let f = 0; f < n; f++) {
    const off = n > 1 ? p.vary / 100 : 0;
    let waves = Math.max(1, Math.round(p.waves * (1 + off * rng.range(-0.5, 0.5))));
    while (gcd(waves, turns) !== 1) waves++;
    const middle = (n > 1 ? 1 - (f / n) * off * 0.85 : 1) * (100 - p.swing);
    const reach = p.swing * (1 - off * rng.range(0, 0.45));
    const start = rng.range(0, TAU);
    const steps = Math.max(turns * 240, waves * 48);
    const [near, far] = [angleFor(Math.max(16, middle - reach)), angleFor(middle + reach)];
    const pl = [];
    for (let i = 0; i <= steps; i++) {
      const a = (near + far) / 2 + ((far - near) / 2) * Math.sin((TAU * waves * i) / steps);
      pl.push(spin([PIVOT - ARM * Math.cos(a), ARM * Math.sin(a)], (TAU * turns * i) / steps + start));
    }
    figures.push([pl]);
  }
  // Glasset er fast, så rosetter som når utenfor, gjøres mindre sammen
  let far = 0;
  for (const [pl] of figures) for (const q of pl) far = Math.max(far, Math.hypot(...q));
  const lines = figures.map(([pl]) => [pl.map(([x, y]) => [(x * 97) / far, (y * 97) / far])]);
  const slide = [];
  if (p.drawSlide) {
    const box = (r, c) => {
      const pts = [];
      for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let k = 0; k <= 8; k++) pts.push([sx * (r - c) + c * Math.cos(((a0 + k / 8) * Math.PI) / 2), sy * (r - c) + c * Math.sin(((a0 + k / 8) * Math.PI) / 2)]);
      return [...pts, pts[0]];
    };
    slide.push(ring(0, 0, 100, 240), ring(0, 0, 103, 240), box(112, 6));
  }
  const all = fitToBounds([...lines.flat(), ...slide], b);
  const layers = onLayers(lines.map((_, i) => [all[i]]), p.separateLayers, 'Rosett', 5);
  if (slide.length) layers.push({ layerIndex: Math.min(5, layers.length), name: 'Ramme', polylines: all.slice(n) });
  return layers;
}
