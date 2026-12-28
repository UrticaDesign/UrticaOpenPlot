// generators/scales.js
// Skjell hos navngitte slanger, øgler og fisker: som hud over hele arket, eller en hel kropp som bukter eller kveiler seg.

import { withLatin } from '../core/latinNames.js';
import { fillFields, naturePattern } from '../core/naturePattern.js';
import { isLit, lightFields } from '../core/light.js';
import { createNoise } from '../core/noise.js';
import { createRng } from '../core/prng.js';
import { relief } from '../core/relief.js';
import { SCALE_KINDS, scales } from '../core/scales.js';

const LABELS = {
  adder: 'Hoggorm: skjell med kjøl og sikksakkstripe', grass: 'Buorm: skjell med kjøl og små flekker', python: 'Pyton: små, glatte skjell og store flekker', viviparous: 'Nordfirfisle: små skjell og mørke striper', slowworm: 'Stålorm: blanke, runde skjell', chameleon: 'Kameleon: runde korn i ulik størrelse',
  carp: 'Karpe: store skjell med vekstringer', perch: 'Abbor: skjell med kam og mørke tverrbånd', salmon: 'Laks: små skjell og prikker over sidelinjen',
};
const longBodied = (p) => ['adder', 'grass', 'python', 'slowworm'].includes(p.species);
const whole = (p) => longBodied(p) && p.form !== 'skin';

export const meta = {
  id: 'scales',
  name: 'Skinn og skjell',
  category: 'Natur',
  seedless: true, // «Variant av skjellene» bestemmer i stedet
  maxLayers: 7,
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Hoggorm som kveiler seg', params: {} },
    { name: 'Hoggormskinn', params: { form: 'skin', sizeMm: 9 } },
    { name: 'Buktende buorm', params: { species: 'grass', form: 'winding' } },
    { name: 'Karpeskjell', params: { species: 'carp', sizeMm: 18 } },
    { name: 'Abborskinn', params: { species: 'perch', sizeMm: 9 } },
    { name: 'Kameleonskinn', params: { species: 'chameleon', sizeMm: 6 } },
    { name: 'Fantasiskjell', params: { species: 'carp', sizeMm: 16, fantasy: 80 } },
  ],
  params: [
    { key: 'species', label: 'Art', type: 'select', options: SCALE_KINDS, labels: withLatin('scales', LABELS), default: 'adder', help: 'Formen på skjellene og mønsteret følger beskrivelser av arten. Målene er anslag.' },
    { key: 'form', label: 'Vis', type: 'select', options: ['coil', 'winding', 'skin'], labels: { coil: 'Hele dyret, kveilet sammen', winding: 'Hele dyret, buktende', skin: 'Skinnet over hele arket' }, default: 'coil', showIf: longBodied },
    {
      key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3', '4'],
      labels: { 1: 'Nivå 1: bare omrisset av skjellene', 2: 'Nivå 2: også mønster og kjøl', 3: 'Nivå 3: også vekstringer og skygge', 4: 'Nivå 4: også fine striper i skjellene' }, default: '3', noRandom: true,
      help: 'Nivå 1 passer til tykk tusj. Nivå 4 passer til en tynn penn og store skjell.',
    },
    { key: 'sizeMm', label: 'Størrelse på skjellene (mm)', type: 'range', min: 2, max: 60, step: 0.5, default: 9, showIf: (p) => !whole(p) },
    { key: 'bodyMm', label: 'Bredde på kroppen (mm)', type: 'range', min: 10, max: 90, step: 1, default: 21, showIf: whole },
    { key: 'marks', label: 'Tegn mønsteret i skinnet', type: 'checkbox', default: true, showIf: (p) => p.detail !== '1' && p.species !== 'carp' },
    { key: 'scaleVariation', label: 'Variant av skjellene', type: 'range', min: 1, max: 99, step: 1, default: 1 },
    { key: 'fantasy', label: 'Fra virkelighet til fantasi (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, help: 'Radene bukter seg, og hvert skjell får ringer inni seg.' },

    ...lightFields(),

    { type: 'heading', label: 'Form på skjellene' },
    { key: 'unevenPct', label: 'Naturlig variasjon (%)', type: 'range', min: 0, max: 200, step: 5, default: 80 },
    { key: 'angleDeg', label: 'Retning på skinnet (°)', type: 'range', min: -90, max: 90, step: 1, default: 0, showIf: (p) => !whole(p) },
    { key: 'strokeMm', label: 'Avstand mellom strekene i mørke skjell (mm)', type: 'range', min: 0.3, max: 3, step: 0.05, default: 0.7, showIf: (p) => p.detail !== '1' },
    ...fillFields('scaleFill', { share: true }),
  ],
};

function make(p, b) {
  const seed = Math.round(p.scaleVariation) * 73;
  const q = scales(p.species, b, {
    form: longBodied(p) ? p.form : 'skin', size: whole(p) ? null : p.sizeMm, width: p.bodyMm, level: Number(p.detail), gap: p.strokeMm, uneven: p.unevenPct / 100, angle: p.angleDeg, marks: p.marks, fantasy: p.fantasy / 100, rng: createRng(seed), noise: createNoise(seed),
  });
  return { ...q, solids: isLit(p) ? relief(q.cells.map(([ring]) => ({ rings: [ring] })), { body: whole(p) ? 0 : 0.1 }) : [] };
}

const COLORS = { adder: '#2b2622', grass: '#3f4a3a', python: '#6b4a2c', viviparous: '#5a4330', slowworm: '#7a4f2e', chameleon: '#3f7f52', perch: '#3c4a34', salmon: '#2f3a42' };
const partsOf = (p) => [['main', 'Skjell'], ['inner', 'Kjøl og vekstringer', '#6d665c'], ['dark', 'Mønster', COLORS[p.species] ?? '#2b2622'], ['fine', 'Skygge mellom skjellene', '#8a8176']];

export const generate = (ctx) => naturePattern({ parts: partsOf(ctx.params), make, kind: 'scale', fillKey: 'scaleFill', seedKey: 'scaleVariation' })(ctx);
