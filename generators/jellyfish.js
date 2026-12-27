// generators/jellyfish.js
// Maneter (dansk: gopler): glassmanet eller vannmann, brennmaneter, kompassmanet, lungemanet, kronemanet og sjøstikkelsbær.

import { gridSpots } from '../core/gridSpots.js';
import { JELLY, JELLY_KINDS, TOP_KINDS, jellyfish } from '../core/jellyfish.js';
import { isLit, lightFields } from '../core/light.js';
import { fillFields, naturePattern } from '../core/naturePattern.js';
import { createNoise } from '../core/noise.js';
import { createRng } from '../core/prng.js';
import { relief } from '../core/relief.js';

const LABELS = {
  moon: 'Glassmanet eller vannmann (Aurelia aurita): fire ringer i en klar klokke', lion: 'Rød brennmanet (Cyanea capillata): lange tråder og foldete munnarmer', blue: 'Blå brennmanet (Cyanea lamarckii): mindre, med færre tråder', compass: 'Kompassmanet (Chrysaora hysoscella): 16 brune V-er på klokka',
  barrel: 'Lungemanet (Rhizostoma octopus): høy klokke og åtte tykke armer', crown: 'Kronemanet (Periphylla periphylla): spiss klokke og tolv stive tentakler', gooseberry: 'Sjøstikkelsbær (Pleurobrachia pileus): en ribbemanet med to lange tentakler', mixed: 'Ulike arter på samme ark',
};
const COLOR = { moon: '#6a63b5', lion: '#a8472e', blue: '#3a62b0', compass: '#8a4f2a', barrel: '#4a5fa8', crown: '#9c3524', gooseberry: '#3f8f8a', mixed: '#6a63b5' };
const TRAIL = { moon: '#7d8fb0', lion: '#b5652f', blue: '#5a78c0', compass: '#a35a3a', barrel: '#7d8fb0', crown: '#c2582a', gooseberry: '#5aa39c', mixed: '#7d8fb0' };
const canTop = (p) => p.species === 'mixed' || JELLY[p.species]?.top;
const fromTop = (p) => p.view === 'top' && canTop(p);

export const meta = {
  id: 'jellyfish',
  name: 'Maneter',
  category: 'Natur',
  seedless: true, // «Variant av maneten» bestemmer i stedet
  maxLayers: 6,
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Vannmann', params: {} },
    { name: 'Vannmann ovenfra', params: { view: 'top' } },
    { name: 'Rød brennmanet', params: { species: 'lion' } },
    { name: 'Kompassmanet', params: { species: 'compass' } },
    { name: 'Lungemanet', params: { species: 'barrel' } },
    { name: 'Stim av vannmenn', params: { count: 9, detail: '2', pulsePct: 45 } },
    { name: 'Fantasimanet', params: { species: 'compass', fantasy: 60 } },
  ],
  params: [
    { key: 'species', label: 'Art', type: 'select', options: [...JELLY_KINDS, 'mixed'], labels: LABELS, default: 'moon', onPick: { mixed: { count: { min: 5 } } }, help: 'Glassmanet heter også vannmann, og på dansk vandmand eller øregople. Formen og antallet lapper, armer og tentakler følger beskrivelser av arten. Målene er anslag.' },
    { key: 'view', label: 'Sett', type: 'select', options: ['side', 'top'], labels: { side: 'Fra siden, mens den svømmer', top: 'Rett ovenfra' }, default: 'side', showIf: canTop, help: 'Kronemanet og sjøstikkelsbær tegnes bare fra siden.' },
    {
      key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3', '4'],
      labels: { 1: 'Nivå 1: omriss og noen få tråder', 2: 'Nivå 2: også mønsteret i klokka', 3: 'Nivå 3: også folder og kanaler', 4: 'Nivå 4: flest tråder og folder' }, default: '3', noRandom: true,
      help: 'Nivå 1 passer til tykk tusj. Nivå 4 passer til en tynn penn og én stor manet.',
    },
    { key: 'count', label: 'Antall maneter', type: 'range', min: 1, max: 30, step: 1, default: 1 },
    { key: 'pulsePct', label: 'Hvor sammentrukket klokka er (%)', type: 'range', min: 0, max: 100, step: 1, default: 30, showIf: (p) => !fromTop(p) && p.species !== 'gooseberry', help: 'Maneten svømmer ved å trekke klokka sammen. 0 er helt utslått, 100 er midt i et svømmetak.' },
    { key: 'reachPct', label: 'Lengde på tentakler og munnarmer (%)', type: 'range', min: 20, max: 200, step: 5, default: 100 },
    { key: 'jellyVariation', label: 'Variant av maneten', type: 'range', min: 1, max: 99, step: 1, default: 1 },
    { key: 'fantasy', label: 'Fra virkelighet til fantasi (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, help: 'Tentaklene og munnarmene ruller seg sammen til spiraler.' },

    ...lightFields(),

    { type: 'heading', label: 'Form og bevegelse' },
    { key: 'unevenPct', label: 'Naturlig variasjon (%)', type: 'range', min: 0, max: 200, step: 5, default: 100, help: 'Hvor ulike manetene er, og hvor mye hver av dem er dreid.' },
    { key: 'swayPct', label: 'Bølger i tentakler og munnarmer (%)', type: 'range', min: 0, max: 200, step: 5, default: 100 },
    { key: 'driftDeg', label: 'Strømmen drar tentaklene til siden (°)', type: 'range', min: -60, max: 60, step: 1, default: 10 },
    { key: 'strokeMm', label: 'Avstand mellom strekene i mønsteret (mm)', type: 'range', min: 0.4, max: 3, step: 0.05, default: 0.9, showIf: (p) => p.detail !== '1' },
    { key: 'turnDeg', label: 'Drei hver manet (°)', type: 'range', min: -180, max: 180, step: 1, default: 0 },
    { key: 'airPct', label: 'Luft mellom manetene (%)', type: 'range', min: 0, max: 60, step: 1, default: 8, showIf: (p) => p.count > 1 },
    ...fillFields('jellyFill', { share: true }),
  ],
};

const spin = (a, [x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const KEYS = ['main', 'inner', 'trail'];

function make(p, b) {
  const seed = Math.round(p.jellyVariation) * 61;
  const n = Math.round(p.count);
  const top = fromTop(p);
  const kinds = top ? TOP_KINDS : JELLY_KINDS;
  const kindOf = (i) => (p.species === 'mixed' ? kinds[(i + Math.round(p.jellyVariation) - 1) % kinds.length] : p.species);
  const uneven = p.unevenPct / 100;
  const one = (i, size) => {
    const pick = createRng(seed + i * 17 + 5);
    // I en stim er hver manet et annet sted i svømmetaket, og litt dreid
    const pulse = Math.max(0, Math.min(1, p.pulsePct / 100 + (n > 1 ? pick.range(-0.3, 0.3) * uneven : 0)));
    const lean = (p.turnDeg * Math.PI) / 180 + (n > 1 ? pick.range(-0.35, 0.35) * uneven : 0);
    const q = jellyfish(kindOf(i), {
      size, view: top ? 'top' : 'side', level: Number(p.detail), gap: p.strokeMm, pulse, reach: p.reachPct / 100, sway: p.swayPct / 100, drift: (p.driftDeg * Math.PI) / 180 + (top ? 0 : lean * 0.6),
      uneven, fantasy: p.fantasy / 100, rng: createRng(seed + i * 17), noise: createNoise(seed + i * 17),
    });
    return { q, lean };
  };
  const frame = ({ q, lean }) => KEYS.flatMap((k) => q[k]).flat().map((pt) => spin(lean, pt)).reduce((m, [x, y]) => [Math.min(m[0], x), Math.min(m[1], y), Math.max(m[2], x), Math.max(m[3], y)], [Infinity, Infinity, -Infinity, -Infinity]);
  // En utgave med klokke på 100 mm sier hvor stor plass hver manet tar med alt som henger under
  const frames = Array.from({ length: n }, (_, i) => frame(one(i, 100)));
  const spots = gridSpots(b, n, frames.reduce((m, [x0, y0, x1, y1]) => m + (y1 - y0) / (x1 - x0), 0) / n, n > 1 ? 1 - p.airPct / 100 : 1);
  const out = { main: [], inner: [], trail: [], cells: [], solids: [] };
  const domes = [];
  frames.forEach(([x0, y0, x1, y1], i) => {
    const s = Math.min(spots[i].w / (x1 - x0), spots[i].h / (y1 - y0)) * 0.96;
    const made = one(i, 100 * s);
    const [u0, v0, u1, v1] = frame(made);
    const [cx, cy] = [spots[i].x - (u0 + u1) / 2, spots[i].y - (v0 + v1) / 2];
    const put = (pt) => { const [x, y] = spin(made.lean, pt); return [x + cx, y + cy]; };
    for (const key of KEYS) out[key].push(...made.q[key].map((pl) => pl.map(put)));
    out.cells.push(...made.q.cells.map((rings) => rings.map((r) => r.map(put))));
    domes.push(...made.q.domes.map(({ rings }) => ({ rings: rings.map((r) => r.map(put)) })));
  });
  if (isLit(p)) out.solids = relief(domes);
  return out;
}

const partsOf = (p) => [['main', 'Klokke og munnarmer'], ['inner', 'Mønster og indre deler', COLOR[p.species]], ['trail', 'Tentakler', TRAIL[p.species]]];

export const generate = (ctx) => naturePattern({ parts: partsOf(ctx.params), make, kind: 'jellyfish', fillKey: 'jellyFill', seedKey: 'jellyVariation' })(ctx);
