// generators/roseEngine.js
// Rosettdreiebenk (rose engine): spindelen vugger mot et kamhjul, en rosett, mens stålet graverer ring etter ring.
// Rosetten vris litt mellom hver ring, og det er vridningen som gir mønstre som flettverk, bølger og kurvfletting.
// Den rette maskinen (straight-line engine) gjør det samme med linjer på en flat plate.

import { ring, clipToCircle, onLayers, TAU, DEG } from '../core/machine.js';

// Kammens høyde (−1 … 1) ett sted på rosetten; u går 0–1 over én bølge
const CAMS = {
  sine: (u) => Math.cos(TAU * u),
  petal: (u) => 2 * Math.abs(Math.sin(Math.PI * u)) - 1,
  arch: (u) => 1 - 2 * Math.abs(Math.sin(Math.PI * u)),
  zigzag: (u) => 1 - 4 * Math.abs(u - 0.5) ,
  ratchet: (u) => (u < 0.86 ? (u / 0.86) * 2 - 1 : 1 - ((u - 0.86) / 0.14) * 2),
  bead: (u) => 2 * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)) - 1,
};
const frac = (u) => u - Math.floor(u);

export const meta = {
  id: 'roseEngine',
  name: 'Rosettdreiebenk (gravering med kamhjul)',
  category: 'Tegnemaskiner',
  seedless: true,
  series: () => ['cam', Object.keys(CAMS)],
  fileVariant: 'cam',
  starts: [
    { name: 'Kurvfletting', params: {} },
    { name: 'Urskive med stråler', params: { cam: 'sine', waves: 60, waveMm: 0.9, twistPct: 0, spacingMm: 1.4 } },
    { name: 'Virvel', params: { cam: 'petal', waves: 18, waveMm: 3.5, twistPct: 9, twistMode: 'steady', spacingMm: 1.3, holePct: 10 } },
    { name: 'To rosetter', params: { cam: 'sine', waves: 12, waveMm: 4, secondWaves: 48, secondPct: 30, twistMode: 'steady', twistPct: 4 } },
    { name: 'Rett maskin', params: { work: 'plate', cam: 'sine', waves: 22, waveMm: 2.2, spacingMm: 2 } },
  ],
  params: [
    { key: 'work', label: 'Arbeidsstykke', type: 'select', options: ['disc', 'plate'], labels: { disc: 'Rund skive', plate: 'Flat plate (rett maskin)' }, default: 'disc' },
    { key: 'cam', label: 'Kamhjul', type: 'select', options: Object.keys(CAMS), labels: { sine: 'Myke bølger', petal: 'Blader (spisse innover)', arch: 'Buer (spisse utover)', zigzag: 'Sikksakk', ratchet: 'Sagtenner', bead: 'Perler' }, default: 'sine' },
    { key: 'waves', label: 'Bølger på kamhjulet', type: 'range', min: 3, max: 144, step: 1, default: 36 },
    { key: 'waveMm', label: 'Hvor mye spindelen vugger (mm)', type: 'range', min: 0.1, max: 12, step: 0.1, default: 1.4 },
    { key: 'spacingMm', label: 'Avstand mellom ringene (mm)', type: 'range', min: 0.4, max: 8, step: 0.1, default: 1.8 },
    { key: 'twistMode', label: 'Rosetten vris', type: 'select', options: ['alternate', 'steady', 'wave'], labels: { alternate: 'Fram og tilbake, annenhver ring', steady: 'Litt videre for hver ring', wave: 'Fram og tilbake i store buer' }, default: 'alternate' },
    { key: 'twistPct', label: 'Hvor mye den vris (% av en bølge)', type: 'range', min: 0, max: 50, step: 1, default: 50 },
    { key: 'twistRings', label: 'Ringer per bue', type: 'range', min: 4, max: 60, step: 1, default: 20, showIf: { twistMode: 'wave' } },
    { key: 'secondWaves', label: 'Bølger på et ekstra kamhjul', type: 'range', min: 3, max: 144, step: 1, default: 72, showIf: (p) => p.secondPct > 0 },
    { key: 'secondPct', label: 'Styrke på det ekstra kamhjulet (%)', type: 'range', min: 0, max: 100, step: 1, default: 0 },
    { key: 'holePct', label: 'Hull i midten (%)', type: 'range', min: 0, max: 90, step: 1, default: 14, showIf: { work: 'disc' } },
    { key: 'fadeCentre', label: 'Mindre bølger mot midten', type: 'checkbox', default: true, showIf: { work: 'disc' } },
    { key: 'border', label: 'Tegn kanten', type: 'checkbox', default: true },
    { key: 'cuttersOnLayers', label: 'Annenhver ring på eget lag', type: 'checkbox', default: false },
  ],
};

export function generate({ boundsMm: b, params: p }) {
  const cam = CAMS[p.cam] || CAMS.sine;
  const [n, n2] = [Math.round(p.waves), Math.round(p.secondWaves)];
  const share = p.secondPct / 100;
  const twist = (k) => (p.twistPct / 100) * (p.twistMode === 'steady' ? k : p.twistMode === 'wave' ? 0.5 * p.twistRings * 0.5 * Math.sin((TAU * k) / p.twistRings) : k % 2);
  const push = (u, k) => ((1 - share) * cam(frac(u * n + twist(k))) + share * cam(frac(u * n2 - twist(k)))) * p.waveMm;
  const samples = (len) => Math.max(180, Math.min(6000, Math.max(Math.ceil(len / 0.5), Math.max(n, share ? n2 : 0) * 14)));
  const cuts = [];
  const edge = [];
  if (p.work === 'plate') {
    const rows = Math.max(1, Math.floor((b.h - 2 * p.waveMm) / p.spacingMm));
    const top = b.y + (b.h - rows * p.spacingMm) / 2;
    const N = samples(b.w);
    for (let k = 0; k <= rows; k++) cuts.push([Array.from({ length: N + 1 }, (_, i) => [b.x + (b.w * i) / N, top + k * p.spacingMm + push(i / N, k)])]);
    if (p.border) edge.push([[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h], [b.x, b.y]]);
  } else {
    const [cx, cy, R] = [b.x + b.w / 2, b.y + b.h / 2, (Math.min(b.w, b.h) / 2) * 0.98];
    const outer = R - p.waveMm - 0.5;
    const inner = Math.max(p.spacingMm, (R * p.holePct) / 100);
    for (let k = 0, r = outer; r >= inner; k++, r -= p.spacingMm) {
      const N = samples(TAU * r);
      const soft = p.fadeCentre ? r / outer : 1;
      const pl = [];
      for (let i = 0; i <= N; i++) {
        const u = (i % N) / N;
        const q = Math.max(0, r + push(u, k) * soft);
        pl.push([cx + q * Math.cos(u * TAU - 90 * DEG), cy + q * Math.sin(u * TAU - 90 * DEG)]);
      }
      cuts.push([pl]);
    }
    if (p.border) edge.push(ring(cx, cy, R));
    for (const c of cuts) c.splice(0, 1, ...clipToCircle(c, cx, cy, R));
  }
  const layers = onLayers(cuts, p.cuttersOnLayers, 'Ringer', 2);
  if (edge.length) layers.push({ layerIndex: layers.length, name: 'Kant', polylines: edge });
  return layers;
}
