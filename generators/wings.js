// generators/wings.js
// Vinger hos navngitte øyenstikkere og sommerfugler: hele dyret, vingene på én side eller en samling.

import { gridSpots } from '../core/gridSpots.js';
import { withLatin } from '../core/latinNames.js';
import { fillFields, naturePattern } from '../core/naturePattern.js';
import { createNoise } from '../core/noise.js';
import { createRng } from '../core/prng.js';
import { BUTTERFLIES, DRAGONFLIES, WING_SPECIES, isDragonfly, wings } from '../core/wings.js';
import { plateLines } from '../core/carvingPlates.js';
import holland87 from '../core/carvingPlates/holland87.js';

const LABELS = {
  bluehawker: 'Blågrønnlibelle: glassklare vinger', fourspot: 'Firflekkbredlibelle: mørke flekker', demoiselle: 'Blåpraktvannymfe: brede, blå vinger', banded: 'Båndpraktvannymfe: bredt, blått bånd', bluet: 'Spydblåvannymfe: smale vinger på stilk',
  nettle: 'Neslesommerfugl: oransje med blå prikker', peacock: 'Dagpåfugløye: fire store øyeflekker', admiral: 'Admiral: svart med røde bånd', swallowtail: 'Svalestjert: gul med svarte ribber og haler', cloak: 'Sørgekåpe: mørk med lys kant', emperor: 'Nattpåfugløye: øyeflekker og fjærformede antenner',
  mixed: 'Ulike arter på samme ark',
  dione: 'Dione: vingeribber, sporet etter Holland (1898)',
};
// Sporet strek for strek etter en gammel tegning: ingenting regnes ut, så feltene som styrer de bygde vingene, skjules
const traced = (p) => p.species === 'dione';
const built = (p) => !traced(p);
const netted = (p) => built(p) && (p.species === 'mixed' || isDragonfly(p.species) || p.fantasy > 0);
const MIXED = ['nettle', 'bluehawker', 'swallowtail', 'demoiselle', 'emperor', 'fourspot', 'peacock', 'banded', 'admiral', 'bluet', 'cloak'];
const BLUE = ['demoiselle', 'banded', 'bluet'];
const YELLOW = ['swallowtail', 'fourspot'];
const colorOf = (kind) => (DRAGONFLIES[kind] ?? BUTTERFLIES[kind])?.color ?? '#c8682a';

export const meta = {
  id: 'wings',
  name: 'Vinger',
  category: 'Natur',
  seedless: true, // «Variant av vingene» bestemmer i stedet
  maxLayers: 9,
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Øyenstikker', params: {} },
    { name: 'Neslesommerfugl', params: { species: 'nettle' } },
    { name: 'Én øyenstikkervinge', params: { part: 'hind', cellPct: 85 } },
    { name: 'Båndpraktvannymfe', params: { species: 'banded' } },
    { name: 'Nattpåfugløye', params: { species: 'emperor' } },
    { name: 'Insektsamling', params: { species: 'mixed', count: 12, detail: '2' } },
    { name: 'Vingeribber, sporet', params: { species: 'dione' } },
  ],
  params: [
    { key: 'species', label: 'Art', type: 'select', options: [...WING_SPECIES, 'dione', 'mixed'], labels: withLatin('wings', LABELS), default: 'bluehawker', onPick: { mixed: { count: { min: 6 } } }, help: 'Formen og mønsteret følger beskrivelser av arten. Målene er anslag.' },
    { key: 'part', label: 'Vis', type: 'select', options: ['whole', 'side', 'fore', 'hind'], labels: { whole: 'Hele dyret', side: 'Begge vingene på én side', fore: 'Bare forvingen', hind: 'Bare bakvingen' }, default: 'whole', help: 'Den sporede tegningen viser vingene på én side. «Hele dyret» legger et speilbilde ved siden av.' },
    {
      key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3', '4'],
      labels: { 1: 'Nivå 1: omriss, hovedribber og grensene i mønsteret', 2: 'Nivå 2: også celler og mønster', 3: 'Nivå 3: tettere streker', 4: 'Nivå 4: finest celler og streker' }, default: '3', noRandom: true,
      help: 'Nivå 1 passer til tykk tusj. Nivå 4 passer til en tynn penn og store vinger.',
    },
    { key: 'count', label: 'Antall', type: 'range', min: 1, max: 30, step: 1, default: 1, showIf: built },
    { key: 'cellPct', label: 'Størrelse på cellene i vingenettet (%) (fin ← → grov)', type: 'range', min: 50, max: 250, step: 5, default: 100, showIf: netted },
    { key: 'strokeMm', label: 'Avstand mellom strekene i mønsteret (mm)', type: 'range', min: 0.4, max: 3, step: 0.05, default: 0.9, showIf: (p) => built(p) && p.detail !== '1' },
    { key: 'wingVariation', label: 'Variant av vingene', type: 'range', min: 1, max: 99, step: 1, default: 1, showIf: built },
    { key: 'fantasy', label: 'Fra virkelighet til fantasi (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, help: 'Øyenstikkere får øyeflekker, og sommerfugler får nettet fra øyenstikkeren inn fra kanten.', showIf: built },

    { type: 'heading', label: 'Form på vingene' },
    { key: 'naturalPct', label: 'Naturlig variasjon (%)', type: 'range', min: 0, max: 200, step: 5, default: 80, help: 'Hvor ulike vingene er i form og ribber. Cellene er alltid ulike på høyre og venstre side, slik de er i naturen.', showIf: built },
    { key: 'spreadDeg', label: 'Åpning mellom vingeparene (°)', type: 'range', min: -15, max: 30, step: 1, default: 0, showIf: (p) => built(p) && (p.part === 'whole' || p.part === 'side') },
    { key: 'turnDeg', label: 'Drei hvert dyr (°)', type: 'range', min: -180, max: 180, step: 1, default: 0 },
    { key: 'airPct', label: 'Luft mellom dyrene (%)', type: 'range', min: 0, max: 60, step: 1, default: 10, showIf: (p) => built(p) && p.count > 1 },
    ...fillFields('wingFill', { share: true }),
  ],
};

const spin = (a, [x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const LEVEL_CELL = { 1: 1, 2: 1.2, 3: 1, 4: 0.8 };
const LEVEL_GAP = { 1: 1, 2: 1.25, 3: 1, 4: 0.75 };

function make(p, b) {
  if (traced(p)) return tracedWings(p, b);
  const seed = Math.round(p.wingVariation) * 67;
  const n = Math.round(p.count);
  const kindOf = (i) => (p.species === 'mixed' ? MIXED[(i + Math.round(p.wingVariation) - 1) % MIXED.length] : p.species);
  const turn = (p.turnDeg * Math.PI) / 180;
  const one = (i, size, level) => {
    // Små dyr får større celler og tettere streker, så både nettet og mønsteret kan leses
    return wings(kindOf(i), {
      part: p.part, size, level, cellPct: (p.cellPct / 100) * LEVEL_CELL[p.detail] * (size < 60 ? Math.min(2.2, 60 / size) ** 0.75 : 1), gap: p.strokeMm * LEVEL_GAP[p.detail] * Math.max(0.45, Math.min(1, size / 55)), natural: p.naturalPct / 100, spread: p.spreadDeg, fantasy: p.fantasy / 100,
      rng: createRng(seed + i * 17), noise: createNoise(seed + i * 17),
    });
  };
  const frame = (pls) => pls.flat().map((q) => spin(turn, q)).reduce((m, [x, y]) => [Math.min(m[0], x), Math.min(m[1], y), Math.max(m[2], x), Math.max(m[3], y)], [Infinity, Infinity, -Infinity, -Infinity]);
  // Grove utgaver med lengde 1 sier hvor stor plass hvert dyr tar
  const frames = Array.from({ length: n }, (_, i) => frame(one(i, 1, 1).main));
  const spots = gridSpots(b, n, frames.reduce((m, [x0, y0, x1, y1]) => m + (y1 - y0) / (x1 - x0), 0) / n * (n > 1 ? 1.1 : 1), n > 1 ? 1 - p.airPct / 100 : 1);
  const out = { main: [], veins: [], dark: [], gleam: [], blue: [], yellow: [], cells: [] };
  frames.forEach(([x0, y0, x1, y1], i) => {
    const s = Math.min(spots[i].w / (x1 - x0), spots[i].h / (y1 - y0)) * 0.96;
    const q = one(i, s, Number(p.detail));
    const [cx, cy] = [spots[i].x - ((x0 + x1) / 2) * s, spots[i].y - ((y0 + y1) / 2) * s];
    const put = (pt) => { const [x, y] = spin(turn, pt); return [x + cx, y + cy]; };
    out.main.push(...q.main.map((pl) => pl.map(put)));
    out.veins.push(...[...q.veins, ...q.net].map((pl) => pl.map(put)));
    // Med ulike arter på arket får blått og gult hvert sitt lag
    const hue = p.species !== 'mixed' ? 'gleam' : BLUE.includes(kindOf(i)) ? 'blue' : YELLOW.includes(kindOf(i)) ? 'yellow' : 'gleam';
    for (const key of ['dark', 'gleam', 'blue']) out[key === 'gleam' ? hue : key].push(...q[key].map((pl) => pl.map(put)));
    out.cells.push(...q.cells.map((rings) => rings.map((r) => r.map(put))));
  });
  return out;
}

/** Vingeribbene hos Dione, sporet etter Holland: vingene på høyre side, og et speilbilde til venstre for «Hele dyret». */
function tracedWings(p, b) {
  const out = { main: [], veins: [], dark: [], gleam: [], blue: [], yellow: [], cells: [] };
  const whole = p.part === 'whole';
  const gap = whole ? b.w * 0.015 : 0;
  const box = whole ? { x: b.x + b.w / 2 + gap, y: b.y, w: b.w / 2 - gap, h: b.h } : b;
  const right = plateLines(holland87, box, { fill: whole ? 1 : 0.94, shortest: [0.02, 0.01, 0, 0][Number(p.detail) - 1] });
  // Inntil midten, så de to sidene møtes der kroppen sitter
  const shift = whole ? box.x - Math.min(...right.flat().map((q) => q[0])) : 0;
  const side = right.map((pl) => pl.map(([x, y]) => [x + shift, y]));
  const mid = b.x + b.w / 2;
  const all = whole ? [...side, ...side.map((pl) => pl.map(([x, y]) => [2 * mid - x, y]))] : side;
  const turn = (p.turnDeg * Math.PI) / 180;
  const c = [b.x + b.w / 2, b.y + b.h / 2];
  out.veins = turn ? all.map((pl) => pl.map(([x, y]) => { const [u, v] = spin(turn, [x - c[0], y - c[1]]); return [u + c[0], v + c[1]]; })) : all;
  return out;
}

const partsOf = (p) => [['main', 'Omriss og kropp'], ['veins', 'Vingeribber', '#5b5348'], ['dark', 'Mørke felt', '#2b2622'], ['gleam', 'Fargefelt', colorOf(p.species)], ['blue', 'Blå felt', '#2b5fb0'], ...(p.species === 'mixed' ? [['yellow', 'Gule felt', '#d3aa14']] : [])];

export const generate = (ctx) => naturePattern({ parts: partsOf(ctx.params), make, kind: 'wing', fillKey: 'wingFill', seedKey: 'wingVariation' })(ctx);
