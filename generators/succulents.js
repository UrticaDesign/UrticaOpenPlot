// generators/succulents.js
// Sukkulenter og kaktus: bladrosetter, ribbekaktus, vortekaktus, fikenkaktus og saguaro, tegnet eller lest fra et foto.

import { withLatin } from '../core/latinNames.js';
import { isLit, lightFields } from '../core/light.js';
import { motifSpots, placeMotif } from '../core/motifs.js';
import { fillFields, isDrawn, isPhoto, isShaped, naturePattern, photoFields } from '../core/naturePattern.js';
import { createNoise } from '../core/noise.js';
import { surfaceGrows } from '../core/photoSurface.js';
import { createRng } from '../core/prng.js';
import { relief } from '../core/relief.js';
import { ROSETTES, SUCCULENTS, succulent } from '../core/succulents.js';

const LABELS = {
  echeveria: 'Echeveria: rosett med brede blader', houseleek: 'Takløk: mange spisse blader', aeonium: 'Aeonium: flat rosett av runde blader', agave: 'Agave: lange blader med torner',
  barrel: 'Tønnekaktus: kule med ribber', star: 'Stjernekaktus: åtte brede ribber', nipple: 'Vortekaktus: vorter i spiraler', pear: 'Fikenkaktus: flate ledd', saguaro: 'Saguaro: søyle med armer', mixed: 'Ulike planter på samme ark',
};
const has = (...kinds) => (p) => isShaped(p) && (p.species === 'mixed' || kinds.includes(p.species));
const drawnMany = (p) => isDrawn(p) && (p.arrange === 'bed' || p.count > 1);

export const meta = {
  id: 'succulents',
  name: 'Sukkulenter og kaktus',
  category: 'Natur',
  maxLayers: 8, // fem deler, fyll, fiktiv del og skygge
  seedless: true, // «Variant av planten» bestemmer i stedet
  usesImage: isPhoto,
  wholeSheet: surfaceGrows,
  readsRawImage: true,
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Echeveria', params: {} },
    { name: 'Tønnekaktus med torner', params: { species: 'barrel', tiltDeg: 35 } },
    { name: 'Vortekaktus med blomster', params: { species: 'nipple', tiltDeg: 30, flowerPct: 70 } },
    { name: 'Saguaro', params: { species: 'saguaro' } },
    { name: 'Bed av takløk', params: { species: 'houseleek', arrange: 'bed', bedMm: 80, detail: '2' } },
    { name: 'Ni planter', params: { species: 'mixed', count: 9, detail: '2' } },
    { name: 'Eget foto av en plante', params: { source: 'photo' } },
  ],
  params: [
    { key: 'source', label: 'Planten kommer fra', type: 'select', options: ['drawn', 'photo'], labels: { drawn: 'Regnes ut', photo: 'Leses fra et foto' }, default: 'drawn', noRandom: true },
    { key: 'species', label: 'Slags plante', type: 'select', options: [...SUCCULENTS, 'mixed'], labels: withLatin('succulents', LABELS), default: 'echeveria', onPick: { mixed: { count: { min: 9 } } }, showIf: isShaped, help: 'I rosettene står hvert nytt blad 137,5° fra det forrige. Tønnekaktus har oftest 8 eller 13 ribber. Resten av formen er anslag.' },
    {
      key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3', '4'],
      labels: { 1: 'Nivå 1: bare omrissene', 2: 'Nivå 2: også ribber og noen torner', 3: 'Nivå 3: alle torner og kanter', 4: 'Nivå 4: også fine streker på bladene' }, default: '3', noRandom: true,
      help: 'Nivå 1 passer til tykk tusj og kutting. Nivå 4 passer til en tynn penn og store planter.',
    },
    { key: 'arrange', label: 'Plassering', type: 'select', options: ['rows', 'bed'], labels: { rows: 'På rekke', bed: 'Tett i et bed, i ulike størrelser' }, default: 'rows', showIf: isDrawn },
    { key: 'count', label: 'Antall planter', type: 'range', min: 1, max: 30, step: 1, default: 1, showIf: (p) => isDrawn(p) && p.arrange !== 'bed' },
    { key: 'bedMm', label: 'Bredde på de største plantene (mm)', type: 'range', min: 25, max: 200, step: 1, default: 80, showIf: (p) => isDrawn(p) && p.arrange === 'bed' },
    { key: 'succulentVariation', label: 'Variant av planten', type: 'range', min: 1, max: 99, step: 1, default: 1, showIf: isShaped },
    { key: 'fantasy', label: 'Fra virkelighet til fantasi (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, showIf: isShaped, help: 'Blader og ribber vrir seg i en virvel, og armene på saguaroen ruller seg sammen.' },

    { type: 'heading', label: 'Form på planten' },
    { key: 'tiltDeg', label: 'Se planten på skrå (0° = rett ovenfra)', type: 'range', min: 0, max: 80, step: 1, default: 0, showIf: has(...Object.keys(ROSETTES), 'barrel', 'star', 'nipple'), help: 'Fikenkaktus og saguaro ses alltid fra siden.' },
    { key: 'sizePct', label: 'Antall blader, ledd og armer (% av det vanlige)', type: 'range', min: 30, max: 200, step: 5, default: 100, showIf: has(...Object.keys(ROSETTES), 'nipple', 'pear', 'saguaro') },
    { key: 'ribs', label: 'Antall ribber (0 = som hos arten)', type: 'range', min: 0, max: 30, step: 1, default: 0, showIf: has('barrel', 'star', 'saguaro') },
    { key: 'spineMm', label: 'Lengde på tornene (mm)', type: 'range', min: 1, max: 15, step: 0.1, default: 5, showIf: has('barrel', 'star', 'nipple', 'pear', 'saguaro') },
    { key: 'flowerPct', label: 'Blomster (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, showIf: isShaped },
    { key: 'naturalPct', label: 'Naturlige ulikheter (%)', type: 'range', min: 0, max: 100, step: 1, default: 50, showIf: isShaped, help: '0 gir en helt regelmessig plante.' },
    { key: 'airPct', label: 'Luft mellom plantene (%)', type: 'range', min: 0, max: 60, step: 1, default: 8, showIf: drawnMany },

    ...photoFields({ heading: 'Lese planten i fotoet', area: 'auto', tone: 'dark', grow: 'Fiktiv del: flere planter rundt fotoet' }),
    ...lightFields(),
    ...fillFields('succulentFill', { share: true }),
  ],
};

function make(p, b, { alone }) {
  const seed = Math.round(p.succulentVariation) * 71;
  const bed = !alone && (isPhoto(p) || p.arrange === 'bed');
  const n = alone ? 1 : Math.round(p.count);
  const tall = p.species === 'saguaro' ? 1.7 : 1;
  const spots = motifSpots(b, { layout: bed ? 'bed' : 'rows', count: n, size: p.bedMm, ratio: tall, air: p.airPct / 100, rng: createRng(seed) });
  const out = { main: [], parts: [], spines: [], flowers: [], fine: [], cells: [] };
  spots.forEach((s, i) => {
    const kind = p.species === 'mixed' ? SUCCULENTS[(i + Math.round(p.succulentVariation) - 1) % SUCCULENTS.length] : p.species;
    const mm = Math.min(s.w * tall, s.h);
    const q = succulent(kind, {
      mm, level: Math.min(Number(p.detail), mm < 25 ? 2 : 4), tilt: (p.tiltDeg * Math.PI) / 180, natural: p.naturalPct / 100, size: p.sizePct / 100, ribs: Math.round(p.ribs), swirl: p.fantasy / 100, flowers: p.flowerPct / 100, spineMm: Math.min(p.spineMm, mm * 0.055),
      rng: createRng(seed + i * 23), noise: createNoise(seed + i * 23),
    });
    placeMotif(out, q, Object.entries(q).flatMap(([k, l]) => (k === 'cells' ? [] : l)), s);
  });
  return out;
}

export const generate = naturePattern({
  parts: [['main', 'Omriss'], ['parts', 'Ribber og midtlinjer', '#4f7a5a'], ['fine', 'Fine detaljer', '#8aa58a'], ['spines', 'Torner', '#8a5a3a'], ['flowers', 'Blomster', '#b8447a']],
  make: (p, b, o) => {
    const q = make(p, b, o);
    return { ...q, solids: isLit(p) ? relief([...q.cells].reverse().map(([r]) => ({ rings: [r] })), { body: 0.35 }) : [] };
  },
  kind: 'cone', photoRelief: { body: 0.5 }, fillKey: 'succulentFill', seedKey: 'succulentVariation', minCell: 1.5, joined: true,
});
