// generators/combs.js
// Bikake, vepsekake, vepsebol (utenpå og i snitt) og humlebol.

import { withLatin } from '../core/latinNames.js';
import { COMB_KINDS, combs } from '../core/nestCombs.js';
import { fillFields, naturePattern } from '../core/naturePattern.js';
import { isLit, lightFields } from '../core/light.js';
import { createNoise } from '../core/noise.js';
import { createRng } from '../core/prng.js';
import { relief } from '../core/relief.js';

const LABELS = {
  bee: 'Bikake: honning, pollen og yngel', waspcomb: 'Vepsekake sett nedenfra', waspnest: 'Vepsebol utenpå: lag av stripet papir', waspcut: 'Vepsebol i snitt: kaker i etasjer', bumble: 'Humlebol: runde krukker av voks',
};
const is = (...kinds) => (p) => kinds.includes(p.kind);

export const meta = {
  id: 'combs',
  name: 'Bikake og vepsebol',
  category: 'Natur',
  seedless: true, // «Variant av bolet» bestemmer i stedet
  maxLayers: 8,
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Bikake', params: {} },
    { name: 'Vepsebol', params: { kind: 'waspnest', cellMm: 8 } },
    { name: 'Vepsebol i snitt', params: { kind: 'waspcut', cellMm: 8 } },
    { name: 'Vepsekake', params: { kind: 'waspcomb', cellMm: 9 } },
    { name: 'Humlebol', params: { kind: 'bumble', cellMm: 14 } },
    { name: 'Tomme celler over hele arket', params: { form: 'sheet', filledPct: 0, cellMm: 14 } },
    { name: 'Fantasikake', params: { form: 'sheet', filledPct: 20, cellMm: 16, fantasy: 80 } },
  ],
  params: [
    { key: 'kind', label: 'Slags bol', type: 'select', options: COMB_KINDS, labels: withLatin('combs', LABELS), default: 'bee', help: 'I en bikake ligger yngelen i midten, så et bånd med pollen, og honningen øverst og ytterst.' },
    { key: 'form', label: 'Vis', type: 'select', options: ['whole', 'sheet'], labels: { whole: 'Hele bolet eller kaken', sheet: 'Et utsnitt over hele arket' }, default: 'whole', showIf: (p) => p.kind !== 'waspcut' },
    {
      key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3', '4'],
      labels: { 1: 'Nivå 1: bare cellene', 2: 'Nivå 2: også innhold og dybde', 3: 'Nivå 3: også bunnen i cellene og flere striper', 4: 'Nivå 4: tettest skygge og striper' }, default: '3', noRandom: true,
      help: 'Nivå 1 passer til tykk tusj og kutting. Nivå 4 passer til en tynn penn og store celler.',
    },
    { key: 'cellMm', label: 'Størrelse på cellene (mm)', type: 'range', min: 3, max: 50, step: 0.5, default: 9, help: 'En ekte celle for arbeiderbier er omtrent 5 mm.' },
    { key: 'filledPct', label: 'Celler med innhold (%)', type: 'range', min: 0, max: 100, step: 1, default: 70, showIf: (p) => p.kind !== 'waspnest' },
    { key: 'combVariation', label: 'Variant av bolet', type: 'range', min: 1, max: 99, step: 1, default: 1 },
    { key: 'fantasy', label: 'Fra virkelighet til fantasi (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, showIf: is('bee', 'waspcomb', 'bumble'), help: 'Cellene får dreide ringer inni seg.' },

    ...lightFields(),

    { type: 'heading', label: 'Form på bolet' },
    { key: 'unevenPct', label: 'Naturlig variasjon (%)', type: 'range', min: 0, max: 200, step: 5, default: 100 },
    { key: 'largePct', label: 'Andel store celler (%)', type: 'range', min: 0, max: 100, step: 1, default: 25, showIf: is('bee', 'waspcomb'), help: 'Celler for droner er større. Der store og små celler møtes, blir noen femkantet og noen sjukantet.' },
    { key: 'bandMm', label: 'Avstand mellom papirstripene (mm)', type: 'range', min: 0.5, max: 6, step: 0.1, default: 1.5, showIf: is('waspnest') },
    { key: 'strokeMm', label: 'Avstand mellom strekene (mm)', type: 'range', min: 0.3, max: 3, step: 0.05, default: 0.8, showIf: (p) => p.detail !== '1' },
    ...fillFields('combFill', { share: true }),
  ],
};

function make(p, b) {
  const seed = Math.round(p.combVariation) * 83;
  const q = combs(p.kind, b, {
    size: p.cellMm, shape: p.form, level: Number(p.detail), gap: p.strokeMm, filled: p.filledPct / 100, large: p.largePct / 100, bands: p.bandMm, uneven: p.unevenPct / 100, fantasy: p.fantasy / 100, rng: createRng(seed), noise: createNoise(seed),
  });
  // Cellene er groper, mens krukkene og papiret buler ut
  const hollow = ['bee', 'waspcomb', 'waspcut'].includes(p.kind);
  return { ...q, solids: isLit(p) ? relief([...q.cells].reverse().map(([ring]) => ({ rings: [ring] })), { sign: hollow ? -1 : 1, body: p.kind === 'waspnest' ? 0.7 : 0 }) : [] };
}

const partsOf = (p) => [['main', p.kind === 'waspnest' ? 'Papirlag' : 'Celler'], ['depth', p.kind === 'waspnest' ? 'Lyse striper' : 'Dybde', '#8a7a62'], ['honey', 'Honning og pollen', '#d9921c'], ['brood', 'Yngel', '#a8743a'], ['paper', 'Mørke striper', '#5d5548']];

export const generate = (ctx) => naturePattern({ parts: partsOf(ctx.params), make, kind: 'comb', fillKey: 'combFill', seedKey: 'combVariation' })(ctx);
