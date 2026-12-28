// generators/turtleShell.js
// Skilpaddeskall fra navngitte arter, sett ovenfra, ett eller flere på arket.

import { gridSpots } from '../core/gridSpots.js';
import { withLatin } from '../core/latinNames.js';
import { fillFields, naturePattern } from '../core/naturePattern.js';
import { isLit, lightFields } from '../core/light.js';
import { createNoise } from '../core/noise.js';
import { createRng } from '../core/prng.js';
import { relief } from '../core/relief.js';
import { TURTLES, TURTLE_KINDS, turtleShell } from '../core/turtleShell.js';

const LABELS = {
  hermann: 'Gresk landskilpadde: tydelige vekstringer og mørke felt', radiated: 'Strålskilpadde: lyse stråler fra midten av hver plate', slider: 'Rødøreterrapin: glatt skall med bølgende striper', green: 'Grønn havskilpadde: hjerteformet med striper',
  hawksbill: 'Karett: plater som takstein og takket kant', loggerhead: 'Glattkarett: fem par sideplater', leatherback: 'Havlærskilpadde: sju kjøler og ingen plater', mixed: 'Ulike arter på samme ark',
};
const COLOR = '#5f5136';

export const meta = {
  id: 'turtleShell',
  name: 'Skilpaddeskall',
  category: 'Natur',
  seedless: true, // «Variant av skallet» bestemmer i stedet
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Gresk landskilpadde', params: {} },
    { name: 'Strålskilpadde', params: { species: 'radiated' } },
    { name: 'Karett', params: { species: 'hawksbill' } },
    { name: 'Havlærskilpadde', params: { species: 'leatherback' } },
    { name: 'Skjoldsamling', params: { species: 'mixed', count: 7, ringMm: 1.3 } },
    { name: 'Bare vekstringer', params: { marks: false, ringMm: 1.1 } },
  ],
  params: [
    { key: 'species', label: 'Art', type: 'select', options: [...TURTLE_KINDS, 'mixed'], labels: withLatin('turtleShell', LABELS), default: 'hermann', onPick: { mixed: { count: { min: 4 } } }, help: 'Antallet plater og formen følger beskrivelser av arten. Målene er anslag.' },
    {
      key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3', '4'],
      labels: { 1: 'Nivå 1: bare platene', 2: 'Nivå 2: også mønster og noen vekstringer', 3: 'Nivå 3: alle vekstringene', 4: 'Nivå 4: tettere ringer og streker' }, default: '3', noRandom: true,
      help: 'Nivå 1 passer til tykk tusj. Nivå 4 passer til en tynn penn og store skall.',
    },
    { key: 'count', label: 'Antall skall', type: 'range', min: 1, max: 30, step: 1, default: 1 },
    { key: 'marks', label: 'Tegn mønsteret på skallet', type: 'checkbox', default: true, showIf: (p) => p.detail !== '1' },
    { key: 'ringMm', label: 'Avstand mellom vekstringene (mm)', type: 'range', min: 0.5, max: 8, step: 0.1, default: 1.6, showIf: (p) => p.detail !== '1' },
    { key: 'shellVariation', label: 'Variant av skallet', type: 'range', min: 1, max: 99, step: 1, default: 1 },
    { key: 'fantasy', label: 'Fra virkelighet til fantasi (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, help: 'Vekstringene begynner å bølge, og platene kan dreies ut i en spiral.' },

    ...lightFields(),

    { type: 'heading', label: 'Form på skallet' },
    { key: 'unevenPct', label: 'Naturlig variasjon (%)', type: 'range', min: 0, max: 200, step: 5, default: 100, help: 'Hvor ulike høyre og venstre side er.' },
    { key: 'strokeMm', label: 'Avstand mellom strekene i mønsteret (mm)', type: 'range', min: 0.3, max: 3, step: 0.05, default: 0.8, showIf: (p) => p.detail !== '1' && p.marks },
    { key: 'turnDeg', label: 'Drei hvert skall (°)', type: 'range', min: -180, max: 180, step: 1, default: 0 },
    { key: 'airPct', label: 'Luft mellom skallene (%)', type: 'range', min: 0, max: 60, step: 1, default: 12, showIf: (p) => p.count > 1 },
    ...fillFields('shellFill', { share: true }),
  ],
};

function make(p, b) {
  const seed = Math.round(p.shellVariation) * 79;
  const n = Math.round(p.count);
  const level = Number(p.detail);
  const kindOf = (i) => (p.species === 'mixed' ? TURTLE_KINDS[(i + Math.round(p.shellVariation) - 1) % TURTLE_KINDS.length] : p.species);
  const turn = (p.turnDeg * Math.PI) / 180;
  const tight = level > 3 ? 0.75 : 1;
  const one = (i, size, lvl) => turtleShell(kindOf(i), { size, level: lvl, gap: p.strokeMm * tight, ringGap: p.ringMm * tight, uneven: p.unevenPct / 100, fantasy: p.fantasy / 100, marks: p.marks, rng: createRng(seed + i * 17), noise: createNoise(seed + i * 17) });
  const spin = ([x, y], extra = 0) => [x * Math.cos(turn + extra) - y * Math.sin(turn + extra), x * Math.sin(turn + extra) + y * Math.cos(turn + extra)];
  const frames = Array.from({ length: n }, (_, i) => one(i, 1, 1).outline.map((q) => spin(q)).reduce((m, [x, y]) => [Math.min(m[0], x), Math.min(m[1], y), Math.max(m[2], x), Math.max(m[3], y)], [Infinity, Infinity, -Infinity, -Infinity]));
  const spots = gridSpots(b, n, frames.reduce((m, [x0, y0, x1, y1]) => m + (y1 - y0) / (x1 - x0), 0) / n, n > 1 ? 1 - p.airPct / 100 : 1);
  const out = { main: [], rings: [], dark: [], cells: [], solids: [] };
  const domes = [];
  frames.forEach(([x0, y0, x1, y1], i) => {
    const s = Math.min(spots[i].w / (x1 - x0), spots[i].h / (y1 - y0)) * 0.96;
    const q = one(i, s, level);
    const [cx, cy] = [spots[i].x - ((x0 + x1) / 2) * s, spots[i].y - ((y0 + y1) / 2) * s];
    const put = (pt) => {
      // Fantasi: skallet vris mer jo nærmere midten
      const [x, y] = spin(pt, p.fantasy ? (p.fantasy / 100) * 1.5 * Math.max(0, 1 - Math.hypot(...pt) / (s * 0.36)) ** 1.5 : 0);
      return [x + cx, y + cy];
    };
    for (const key of ['main', 'rings', 'dark']) out[key].push(...q[key].map((pl) => pl.map(put)));
    const cells = q.cells.map((r) => r.map(put));
    out.cells.push(...cells.map((r) => [r]));
    domes.push(...cells.map((r) => ({ rings: [r] })));
  });
  if (isLit(p)) out.solids = relief(domes, { body: n > 1 ? 0.25 : 0.75, round: 6 });
  return out;
}

const partsOf = (p) => [['main', 'Plater'], ['rings', 'Vekstringer', '#7d7262'], ['dark', 'Mønster', TURTLES[p.species]?.color ?? COLOR]];

export const generate = (ctx) => naturePattern({ parts: partsOf(ctx.params), make, kind: 'shell', fillKey: 'shellFill', seedKey: 'shellVariation' })(ctx);
