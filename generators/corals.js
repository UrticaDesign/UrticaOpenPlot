// generators/corals.js
// Koraller: hjernekorall, stjernekorall, soppkorall, hjortehornkorall, sjøvifte og øyekorall.

import { CORAL_KINDS, coral } from '../core/corals.js';
import { withLatin } from '../core/latinNames.js';
import { isLit, lightFields } from '../core/light.js';
import { fillFields, naturePattern } from '../core/naturePattern.js';
import { createNoise } from '../core/noise.js';
import { createRng } from '../core/prng.js';
import { relief } from '../core/relief.js';

const LABELS = {
  brain: 'Hjernekorall: buktende daler', star: 'Stjernekorall: runde kopper tett i tett', mushroom: 'Soppkorall: én stor skive', staghorn: 'Hjortehornkorall: greiner med små rør', seafan: 'Sjøvifte: et nett av tynne greiner', lophelia: 'Øyekorall fra norske fjorder',
};
const COLOR = { brain: '#a8743a', star: '#a8743a', mushroom: '#9c5a4a', staghorn: '#a8743a', seafan: '#7a3f8a', lophelia: '#b05a4a' };
const is = (...kinds) => (p) => kinds.includes(p.kind);

export const meta = {
  id: 'corals',
  name: 'Koraller',
  category: 'Natur',
  seedless: true, // «Variant av korallen» bestemmer i stedet
  maxLayers: 6,
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Hjernekorall', params: {} },
    { name: 'Stjernekorall', params: { kind: 'star', sizeMm: 14 } },
    { name: 'Soppkorall', params: { kind: 'mushroom', sizeMm: 180 } },
    { name: 'Hjortehornkorall', params: { kind: 'staghorn', sizeMm: 11 } },
    { name: 'Sjøvifte', params: { kind: 'seafan', sizeMm: 4 } },
    { name: 'Øyekorall', params: { kind: 'lophelia', sizeMm: 15 } },
    { name: 'Fantasikorall', params: { form: 'sheet', sizeMm: 9, fantasy: 90 } },
  ],
  params: [
    { key: 'kind', label: 'Slags korall', type: 'select', options: CORAL_KINDS, labels: withLatin('corals', LABELS), default: 'brain', onPick: { mushroom: { sizeMm: 150 }, brain: { sizeMm: 9 }, star: { sizeMm: 9 }, staghorn: { sizeMm: 9 }, seafan: { sizeMm: 9 }, lophelia: { sizeMm: 9 } }, help: 'Øyekorallen bygger store rev i kaldt og mørkt vann langs norskekysten. De andre lever i varmt vann.' },
    { key: 'form', label: 'Vis', type: 'select', options: ['whole', 'sheet'], labels: { whole: 'Hele korallen', sheet: 'Et utsnitt over hele arket' }, default: 'whole', showIf: (p) => p.kind !== 'mushroom' },
    {
      key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3', '4'],
      labels: { 1: 'Nivå 1: bare hovedformene', 2: 'Nivå 2: også kalkplatene', 3: 'Nivå 3: også riller og skygge', 4: 'Nivå 4: alle platene, tettest' }, default: '3', noRandom: true,
      help: 'Nivå 1 passer til tykk tusj og kutting. Nivå 4 passer til en tynn penn og store former.',
    },
    { key: 'sizeMm', label: 'Størrelse på daler, kopper og greiner (mm)', type: 'range', min: 3, max: 200, step: 0.5, default: 9, help: 'I soppkorallen er dette bredden på hele skiven. Små skiver gir flere på arket. Hjortehornkorallen får aldri tynnere greiner enn 5 mm.' },
    { key: 'densePct', label: 'Hvor tett den vokser (%)', type: 'range', min: 30, max: 200, step: 5, default: 100, showIf: is('star', 'staghorn', 'seafan', 'lophelia') },
    { key: 'coralVariation', label: 'Variant av korallen', type: 'range', min: 1, max: 99, step: 1, default: 1 },
    { key: 'fantasy', label: 'Fra virkelighet til fantasi (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, help: 'Dalene, platene og greinene vrir seg i spiraler.' },

    ...lightFields(),

    { type: 'heading', label: 'Form på korallen' },
    { key: 'unevenPct', label: 'Naturlig variasjon (%)', type: 'range', min: 0, max: 200, step: 5, default: 100 },
    { key: 'strokeMm', label: 'Avstand mellom platene (mm)', type: 'range', min: 0.3, max: 3, step: 0.05, default: 0.8 },
    ...fillFields('coralFill', { share: true }),
  ],
};

function make(p, b) {
  const seed = Math.round(p.coralVariation) * 89;
  // En hel korall med greiner blir for grov eller for liten når målet er langt utenfor det arket har plass til
  const most = Math.min(b.w, b.h) * (p.kind === 'mushroom' ? 1 : p.kind === 'brain' || p.kind === 'star' ? 0.4 : 0.16);
  const least = p.kind === 'mushroom' ? 12 : p.kind === 'staghorn' ? 5 : 3;
  const q = coral(p.kind, b, { size: Math.max(least, Math.min(most, p.sizeMm)), whole: p.form === 'whole' || p.kind === 'mushroom', level: Number(p.detail), gap: p.strokeMm, dense: p.densePct / 100, uneven: p.unevenPct / 100, fantasy: p.fantasy / 100, rng: createRng(seed), noise: createNoise(seed) });
  const cups = p.kind === 'star';
  const plates = p.kind === 'brain' ? q.cells.map((rings) => ({ rings })) : [...q.cells].reverse().map(([ring]) => ({ rings: [ring] }));
  return { ...q, solids: isLit(p) && p.kind !== 'seafan' ? relief(plates, { sign: cups ? -1 : 1, body: p.kind === 'brain' ? 0.6 : 0 }) : [] };
}

const partsOf = (p) => [['main', 'Hovedformer'], ['septa', p.kind === 'seafan' ? 'Nett' : 'Kalkplater', COLOR[p.kind]], ['fine', 'Riller og skygge', '#7b6f63']];

export const generate = (ctx) => naturePattern({ parts: partsOf(ctx.params), make, kind: 'coral', fillKey: 'coralFill', seedKey: 'coralVariation' })(ctx);
