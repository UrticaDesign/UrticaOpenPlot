// generators/hootNanny.js
// Tegneskive med to armer, som leken Hoot-Nanny / Magic Designer (USA, 1930-årene): papiret ligger på et stort
// tannhjul (192 tenner), og to små tannhjul (32 tenner) i kanten har hver sin tapp. En arm fra hver tapp møtes i
// pennen. Målene er i tommer, som på leken: stort hjul 6", små hjul 1", tapp 3/8" fra midten, hull A–R med 1/4" mellom.

import { fitCentered, turnsToClose, joint, spin, onLayers, TAU, DEG } from '../core/machine.js';

const TABLE = 192;
const HOLES = 'ABCDEFGHIJKLMNOPQR'.split('');
const holeLength = (h) => 5.75 - 0.25 * Math.max(0, Math.min(17, h));

export const meta = {
  id: 'hootNanny',
  name: 'Tegneskive med to armer',
  category: 'Tegnemaskiner',
  seedless: true,
  series: () => ['angleDeg', [30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85]],
  fileVariant: false,
  starts: [
    { name: 'Rosett i seks', params: {} },
    { name: 'Stjerneblonde', params: { arm1: 'K', arm2: 'M', angleDeg: 45, teeth1: 40, teeth2: 40 } },
    { name: 'Ulike tannhjul', params: { teeth1: 36, teeth2: 27, copies: 1, angleDeg: 62 } },
    { name: 'Tett krans', params: { arm1: 'A', arm2: 'B', teeth1: 30, teeth2: 30, copies: 2, angleDeg: 80 } },
  ],
  params: [
    { key: 'angleDeg', label: 'Vinkel mellom de to små hjulene (°)', type: 'range', min: 30, max: 90, step: 1, default: 55 },
    { key: 'arm1', label: 'Hull i arm 1 (A er lengst)', type: 'select', options: HOLES, default: 'H', noRandom: false },
    { key: 'arm2', label: 'Hull i arm 2 (A er lengst)', type: 'select', options: HOLES, default: 'J', help: 'Er armene for korte til å møtes, brukes et hull lenger ute på arm 2.' },
    { key: 'pinOffset', label: 'Tappens avstand fra midten av hjulet (tommer)', type: 'range', min: 0.1, max: 0.5, step: 0.005, default: 0.375 },
    { key: 'phaseDeg', label: 'Vri hjul 2 før start (°)', type: 'range', min: 0, max: 360, step: 5, default: 0 },
    { key: 'teeth1', label: 'Tenner på hjul 1', type: 'range', min: 16, max: 64, step: 1, default: 32, help: 'Leken hadde 32 tenner på begge de små hjulene. Andre tall gir flere runder før linjen lukker seg.' },
    { key: 'teeth2', label: 'Tenner på hjul 2', type: 'range', min: 16, max: 64, step: 1, default: 32 },
    { key: 'maxTurns', label: 'Flest runder', type: 'range', min: 1, max: 60, step: 1, default: 24 },
    { key: 'copies', label: 'Antall figurer inni hverandre', type: 'range', min: 1, max: 12, step: 1, default: 7 },
    { key: 'copyStep', label: 'Flytt arm 2 per figur (hull)', type: 'range', min: 0.1, max: 3, step: 0.1, default: 0.7, showIf: (p) => p.copies > 1 },
    { key: 'separateLayers', label: 'Fordel figurene på flere lag', type: 'checkbox', default: false, showIf: (p) => p.copies > 1 },
  ],
};

export function generate({ boundsMm: b, params: p }) {
  const [t1, t2] = [Math.round(p.teeth1), Math.round(p.teeth2)];
  const turns = Math.min(Math.round(p.maxTurns), turnsToClose([[TABLE, t1], [TABLE, t2]]));
  const half = (p.angleDeg / 2) * DEG;
  // Små hjul med andre tenner er større eller mindre, så de flyttes ut eller inn for å gripe i bordet
  const centre = (a, teeth) => [(3 + teeth / 64) * Math.sin(a), (3 + teeth / 64) * Math.cos(a)];
  const [C1, C2] = [centre(-half, t1), centre(half, t2)];
  const pins = (turn) => {
    const a = TAU * turn;
    const [w1, w2] = [(-a * TABLE) / t1, (-a * TABLE) / t2 + p.phaseDeg * DEG];
    return [
      [C1[0] + p.pinOffset * Math.cos(w1), C1[1] + p.pinOffset * Math.sin(w1)],
      [C2[0] + p.pinOffset * Math.cos(w2), C2[1] + p.pinOffset * Math.sin(w2)],
    ];
  };
  const reach = Math.hypot(C1[0] - C2[0], C1[1] - C2[1]) + 2 * p.pinOffset + 0.05;
  const steps = turns * 720;
  const l1 = holeLength(HOLES.indexOf(p.arm1));
  const figures = [];
  let maxR = 0;
  for (let c = 0; c < Math.round(p.copies); c++) {
    const l2 = Math.max(holeLength(HOLES.indexOf(p.arm2) + c * p.copyStep), reach - l1);
    const pl = [];
    for (let i = 0; i <= steps; i++) {
      const turn = i / 720;
      const [A, B] = pins(turn);
      const pen = joint(A, B, l1, l2, -1);
      if (!pen) continue;
      maxR = Math.max(maxR, Math.hypot(...pen));
      pl.push(spin(pen, -TAU * turn)); // papiret går rundt under pennen
    }
    if (pl.length > 1) figures.push([pl]);
  }
  return onLayers(figures.map((f) => fitCentered(f, b, maxR)), p.separateLayers, 'Figur');
}
