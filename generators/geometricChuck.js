// generators/geometricChuck.js
// Tannhjul på tannhjul: geometrisk kjoks (Ibbetson og Holtzapffel, 1800-tallet), geometrisk penn (Suardi, 1752) og
// episykloidramme. I kjoksen sitter en eksentrisk skive oppå en annen, og hver går rundt med sin egen fart. Pennens
// bane er summen av de roterende armene, og tannhjulene bestemmer hvor mange løkker det blir.

import { fitCentered, gcd, onLayers, TAU } from '../core/machine.js';

const isFrame = (p) => p.machine === 'frame';

export const meta = {
  id: 'geometricChuck',
  name: 'Geometrisk kjoks (løkker av tannhjul)',
  category: 'Tegnemaskiner',
  seedless: true,
  series: () => ['loops', [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]],
  fileVariant: 'machine',
  starts: [
    { name: 'Tredelt kjoks', params: {} },
    { name: 'Geometrisk penn', params: { machine: 'pen', loops: 17, turns: 5, arm2: 62, copies: 3, copyStep: 9 } },
    { name: 'Krans av små figurer', params: { machine: 'frame', loops: 5, turns: 1, arm2: 55, repeats: 18, figurePct: 34 } },
    { name: 'Spisser innover', params: { machine: 'pen', loops: 24, turns: 7, side: 'out', arm2: 41, copies: 1 } },
  ],
  params: [
    { key: 'machine', label: 'Maskin', type: 'select', options: ['chuck', 'pen', 'frame'], labels: { chuck: 'Geometrisk kjoks (tre skiver)', pen: 'Geometrisk penn (to armer)', frame: 'Episykloidramme (små figurer rundt)' }, default: 'chuck' },
    { key: 'loops', label: 'Antall løkker', type: 'range', min: 2, max: 150, step: 1, default: 8 },
    { key: 'turns', label: 'Runder før linjen lukker seg', type: 'range', min: 1, max: 40, step: 1, default: 1 },
    { key: 'side', label: 'Løkkene vender', type: 'select', options: ['in', 'out'], labels: { in: 'Innover', out: 'Utover' }, default: 'out', help: 'Går hjulene samme vei, kommer løkkene på innsiden. Et ekstra tannhjul snur retningen, og da kommer de på utsiden.' },
    { key: 'arm2', label: 'Størrelse på løkkene (%)', type: 'range', min: 1, max: 150, step: 1, default: 42 },
    { key: 'loops3', label: 'Løkker fra den tredje skiven', type: 'range', min: 2, max: 200, step: 1, default: 40, showIf: { machine: 'chuck' } },
    { key: 'arm3', label: 'Størrelse på de små løkkene (%)', type: 'range', min: 0, max: 60, step: 1, default: 10, showIf: { machine: 'chuck' } },
    { key: 'side3', label: 'Den tredje skiven går', type: 'select', options: ['same', 'opposite'], labels: { same: 'Samme vei', opposite: 'Motsatt vei' }, default: 'opposite', showIf: { machine: 'chuck' } },
    { key: 'copies', label: 'Antall figurer inni hverandre', type: 'range', min: 1, max: 20, step: 1, default: 6, showIf: (p) => !isFrame(p) },
    { key: 'copyStep', label: 'Større løkker per figur (%)', type: 'range', min: -15, max: 15, step: 0.5, default: 4, showIf: (p) => !isFrame(p) && p.copies > 1 },
    { key: 'repeats', label: 'Antall små figurer rundt', type: 'range', min: 2, max: 72, step: 1, default: 16, showIf: isFrame },
    { key: 'figurePct', label: 'Størrelse på de små figurene (%)', type: 'range', min: 5, max: 90, step: 1, default: 36, showIf: isFrame },
    { key: 'separateLayers', label: 'Fordel figurene på flere lag', type: 'checkbox', default: false },
  ],
};

export function generate({ boundsMm: b, params: p }) {
  const chuck = p.machine === 'chuck';
  const frame = isFrame(p);
  let turns = Math.round(p.turns);
  let loops = Math.round(p.loops);
  while (gcd(loops, turns) !== 1) loops++;
  const dir = p.side === 'out' ? -1 : 1;
  const loops3 = Math.round(p.loops3) * (p.side3 === 'opposite' ? -1 : 1);
  const w2 = 1 + (dir * loops) / turns;
  // Den tredje skiven sitter på den andre. Hele løkker over alle rundene gjør at linjen lukker seg.
  const w3 = 1 + loops3 / turns;
  const steps = Math.min(60000, Math.max(turns * 360, loops * 60, chuck && p.arm3 ? Math.abs(loops3) * 40 : 0));
  const figure = (arm2, arm3) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const t = (TAU * turns * i) / steps;
      return [Math.cos(t) + arm2 * Math.cos(w2 * t) + arm3 * Math.cos(w3 * t), Math.sin(t) + arm2 * Math.sin(w2 * t) + arm3 * Math.sin(w3 * t)];
    });
  const arm3 = chuck ? p.arm3 / 100 : 0;
  const figures = [];
  let maxR = 0;
  if (frame) {
    const small = figure(p.arm2 / 100, 0);
    const size = p.figurePct / 100;
    const own = Math.max(...small.map((q) => Math.hypot(...q)));
    const n = Math.round(p.repeats);
    for (let k = 0; k < n; k++) {
      const a = (TAU * k) / n;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      figures.push([small.map(([x, y]) => {
        const [X, Y] = [1 - size + (x / own) * size, (y / own) * size];
        return [X * c - Y * s, X * s + Y * c];
      })]);
    }
    maxR = 1;
  } else {
    for (let c = 0; c < Math.round(p.copies); c++) figures.push([figure((p.arm2 + c * p.copyStep) / 100, arm3)]);
    for (const [pl] of figures) for (const q of pl) maxR = Math.max(maxR, Math.hypot(...q));
  }
  return onLayers(figures.map((f) => fitCentered(f, b, maxR)), p.separateLayers, 'Figur');
}
