// generators/harmonicSynth.js
// Harmonisk synthesizer, som Michelson og Strattons harmoniske analysator (1898): 80 tannhjul gir hver sin sinusbølge,
// fjærer legger dem sammen, og pennen tegner summen. Med mange nok bølger blir runde svingninger til firkanter.

import { hideBehind, onLayers, TAU, DEG } from '../core/machine.js';

const CAMS = {
  square: (n) => (n % 2 ? 1 / n : 0),
  saw: (n) => (n % 2 ? 1 : -1) / n,
  triangle: (n) => (n % 2 ? (((n - 1) / 2) % 2 ? -1 : 1) / (n * n) : 0),
  pulse: () => 1,
  beats: (n, N) => Math.exp(-(((n - N * 0.7) / Math.max(1, N * 0.12)) ** 2)),
};

export const meta = {
  id: 'harmonicSynth',
  name: 'Harmonisk synthesizer (sum av bølger)',
  category: 'Tegnemaskiner',
  seedless: (p) => p.wave !== 'random',
  series: () => ['waves', [1, 3, 5, 7, 9, 13, 17, 23, 31, 45, 61, 79]],
  fileVariant: 'wave',
  starts: [
    { name: 'Firkantbølgen vokser fram', params: {} },
    { name: 'Interferens', params: { wave: 'beats', build: 'phase', waves: 24, rows: 60, periods: 1 } },
    { name: 'Rundt en sirkel', params: { layout: 'ring', wave: 'saw', periods: 5, rows: 34, waves: 12 } },
    { name: 'Tilfeldig landskap', params: { wave: 'random', build: 'phase', rows: 56, waves: 9, periods: 1 } },
  ],
  params: [
    { key: 'wave', label: 'Bølgen som bygges', type: 'select', options: ['square', 'saw', 'triangle', 'pulse', 'beats', 'random'], labels: { square: 'Firkantbølge', saw: 'Sagtannbølge', triangle: 'Trekantbølge', pulse: 'Korte støt', beats: 'Bølgepakker (interferens)', random: 'Tilfeldig (ny for hver seed)' }, default: 'square' },
    { key: 'waves', label: 'Antall sinusbølger (tannhjul)', type: 'range', min: 1, max: 80, step: 1, default: 30, help: 'Maskinen fra 1898 hadde 80.' },
    { key: 'periods', label: 'Antall gjentakelser', type: 'range', min: 1, max: 20, step: 1, default: 2 },
    { key: 'build', label: 'Fra rad til rad', type: 'select', options: ['add', 'phase', 'parts'], labels: { add: 'Én bølge til for hver rad', phase: 'Hjulene vris litt', parts: 'Hver sinusbølge for seg, og summen nederst' }, default: 'add' },
    { key: 'rows', label: 'Antall rader', type: 'range', min: 1, max: 120, step: 1, default: 32, showIf: { build: ['add', 'phase'] } },
    { key: 'phaseStepDeg', label: 'Vri per rad (°)', type: 'range', min: 0.5, max: 30, step: 0.5, default: 6, showIf: { build: 'phase' } },
    { key: 'heightMm', label: 'Høyde på bølgene (mm)', type: 'range', min: 1, max: 60, step: 0.5, default: 14 },
    { key: 'layout', label: 'Oppsett', type: 'select', options: ['rows', 'ring'], labels: { rows: 'Rader', ring: 'Rundt en sirkel' }, default: 'rows' },
    { key: 'hide', label: 'Skjul linjer bak de fremre', type: 'checkbox', default: true, showIf: { layout: 'rows' } },
  ],
};

export function generate({ boundsMm: b, params: p, rng }) {
  const N = Math.round(p.waves);
  const pick = CAMS[p.wave];
  const amp = Array.from({ length: N }, (_, i) => (pick ? pick(i + 1, N) : rng.range(-1, 1) / Math.sqrt(i + 1)));
  const phase = Array.from({ length: N }, () => (pick ? 0 : rng.range(0, TAU)));
  const cos = p.wave === 'pulse' || p.wave === 'beats';
  const M = Math.min(3000, Math.max(600, Math.round(p.periods) * N * 12));
  const parts = p.build === 'parts';
  const used = amp.map((a, i) => i).filter((i) => Math.abs(amp[i]) > 1e-6);
  const rows = parts ? Math.min(used.length, 40) + 1 : Math.round(p.rows);
  const sums = [];
  for (let r = 0; r < rows; r++) {
    const last = parts && r === rows - 1;
    const count = p.build === 'add' ? Math.max(1, Math.round(((r + 1) / rows) * used.length)) : used.length;
    const list = parts && !last ? [used[r]] : used.slice(0, count);
    const turn = p.build === 'phase' ? r * p.phaseStepDeg * DEG : 0;
    const v = new Float64Array(M + 1);
    for (const i of list) {
      // Vridningen er størst for de raske hjulene, akkurat som når sveiven dreies litt
      const ph = phase[i] + turn * (cos ? 1 + (i % 7) * 0.35 : Math.sqrt(i + 1));
      for (let m = 0; m <= M; m++) {
        const a = (TAU * Math.round(p.periods) * (i + 1) * m) / M + ph;
        v[m] += amp[i] * (cos ? Math.cos(a) : Math.sin(a));
      }
    }
    sums.push(v);
  }
  let peak = 1e-9;
  for (const v of sums) for (const q of v) peak = Math.max(peak, Math.abs(q));
  if (p.layout === 'ring') {
    const [cx, cy, R] = [b.x + b.w / 2, b.y + b.h / 2, (Math.min(b.w, b.h) / 2) * 0.98];
    const h = Math.min(p.heightMm, R * 0.35);
    const hole = R * 0.22;
    return onLayers([sums.map((v, r) => {
      const share = rows > 1 ? r / (rows - 1) : 1;
      const mid = hole + (R - h - hole) * share;
      return Array.from(v, (q, m) => {
        const a = (TAU * m) / M - Math.PI / 2;
        const rad = Math.max(0.5, mid + (q / peak) * h * (0.35 + 0.65 * share));
        return [cx + rad * Math.cos(a), cy + rad * Math.sin(a)];
      });
    })], false, 'Bølger');
  }
  const h = Math.min(p.heightMm, b.h / 2 - 1);
  const lines = sums.map((v, r) => Array.from(v, (q, m) => [b.x + (b.w * m) / M, b.y + h + (rows > 1 ? ((b.h - 2 * h) * r) / (rows - 1) : (b.h - 2 * h) / 2) - (q / peak) * h]));
  if (parts) return [{ layerIndex: 0, name: 'Bølger', polylines: lines.slice(0, -1) }, { layerIndex: 1, name: 'Summen', polylines: lines.slice(-1) }].filter((l) => l.polylines.length);
  return onLayers([p.hide ? hideBehind(lines) : lines], false, 'Bølger');
}
