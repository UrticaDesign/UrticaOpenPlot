// generators/gills.js
// Undersiden av sopphatter: skiver, ribber, porer og pigger, tegnet etter art eller lest fra et foto.

import { CAP_KINDS, capBelow } from '../core/gills.js';
import { withLatin } from '../core/latinNames.js';
import { isLit, lightFields } from '../core/light.js';
import { motifSpots, placeMotif } from '../core/motifs.js';
import { fillFields, isDrawn, isPhoto, isShaped, naturePattern, photoFields } from '../core/naturePattern.js';
import { createNoise } from '../core/noise.js';
import { surfaceGrows } from '../core/photoSurface.js';
import { createRng } from '../core/prng.js';
import { relief } from '../core/relief.js';

const LABELS = {
  field: 'Sjampinjong: tette, frie skiver og ring', agaric: 'Fluesopp: frie skiver og ring', russula: 'Kremle: like lange skiver', waxcap: 'Vokssopp: få og tykke skiver', rollrim: 'Pluggsopp: skiver nedover stilken',
  chanterelle: 'Kantarell: ribber som deler seg', bolete: 'Steinsopp: porer', hedgehog: 'Piggsopp: pigger', mixed: 'Ulike sopper på samme ark',
};
const drawnMany = (p) => isDrawn(p) && (p.arrange === 'bed' || p.count > 1);

export const meta = {
  id: 'gills',
  name: 'Skiver under sopphatter',
  category: 'Natur',
  maxLayers: 8, // fem deler, fyll, fiktiv del og skygge
  seedless: true, // «Variant av soppen» bestemmer i stedet
  usesImage: isPhoto,
  wholeSheet: surfaceGrows,
  readsRawImage: true,
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Sjampinjong', params: {} },
    { name: 'Kantarell', params: { species: 'chanterelle' } },
    { name: 'Fluesopp på skrå', params: { species: 'agaric', tiltDeg: 50 } },
    { name: 'Steinsopp med porer', params: { species: 'bolete', tiltDeg: 35 } },
    { name: 'Åtte sopper', params: { species: 'mixed', count: 8, detail: '2' } },
    { name: 'Skiver i virvel', params: { species: 'russula', fantasy: 100 } },
    { name: 'Eget foto av en sopp', params: { source: 'photo' } },
  ],
  params: [
    { key: 'source', label: 'Soppen kommer fra', type: 'select', options: ['drawn', 'photo'], labels: { drawn: 'Regnes ut', photo: 'Leses fra et foto' }, default: 'drawn', noRandom: true },
    { key: 'species', label: 'Slags sopp', type: 'select', options: [...CAP_KINDS, 'mixed'], labels: withLatin('gills', LABELS), default: 'field', onPick: { mixed: { count: { min: 8 } } }, showIf: isShaped, help: 'Tegningen viser mønsteret under hatten, og kan ikke brukes til å avgjøre om en sopp er spiselig. Antall skiver er anslag.' },
    {
      key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3', '4'],
      labels: { 1: 'Nivå 1: hatt og stilk', 2: 'Nivå 2: også skiver, porer eller pigger', 3: 'Nivå 3: også de korteste skivene og tykkelsen', 4: 'Nivå 4: også skygge mellom skivene' }, default: '3', noRandom: true,
      help: 'Nivå 1 passer til tykk tusj og kutting. Nivå 4 passer til en tynn penn og store sopper.',
    },
    { key: 'densePct', label: 'Antall skiver, porer eller pigger (% av det vanlige)', type: 'range', min: 30, max: 200, step: 5, default: 100, showIf: isShaped },
    { key: 'arrange', label: 'Plassering', type: 'select', options: ['rows', 'bed'], labels: { rows: 'På rekke', bed: 'Tett i tett, i ulike størrelser' }, default: 'rows', showIf: isDrawn },
    { key: 'count', label: 'Antall sopper', type: 'range', min: 1, max: 30, step: 1, default: 1, showIf: (p) => isDrawn(p) && p.arrange !== 'bed' },
    { key: 'capMm', label: 'Bredde på de største hattene (mm)', type: 'range', min: 25, max: 200, step: 1, default: 80, showIf: (p) => isDrawn(p) && p.arrange === 'bed' },
    { key: 'gillVariation', label: 'Variant av soppen', type: 'range', min: 1, max: 99, step: 1, default: 1, showIf: isShaped },
    { key: 'fantasy', label: 'Fra virkelighet til fantasi (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, showIf: isShaped, help: 'Skivene svinger i en virvel, og hatten får sju buer.' },

    { type: 'heading', label: 'Form på soppen' },
    { key: 'tiltDeg', label: 'Se soppen på skrå (0° = rett nedenfra)', type: 'range', min: 0, max: 75, step: 1, default: 0, showIf: isShaped },
    { key: 'stemPct', label: 'Lengde på stilken (% av hatten)', type: 'range', min: 10, max: 150, step: 5, default: 65, showIf: (p) => isShaped(p) && p.tiltDeg > 0 },
    { key: 'wavePct', label: 'Bølget kant (% av det vanlige for arten)', type: 'range', min: 0, max: 300, step: 5, default: 100, showIf: isShaped },
    { key: 'naturalPct', label: 'Naturlige ulikheter (%)', type: 'range', min: 0, max: 100, step: 1, default: 50, showIf: isShaped, help: '0 gir helt jevne skiver.' },
    { key: 'gapMm', label: 'Minste avstand mellom skivene ved stilken (mm)', type: 'range', min: 0.3, max: 3, step: 0.05, default: 0.6, showIf: isShaped, help: 'Skivene samler seg ved stilken. Høyere tall gir færre skiver, så blekket ikke flyter sammen.' },
    { key: 'airPct', label: 'Luft mellom soppene (%)', type: 'range', min: 0, max: 60, step: 1, default: 8, showIf: drawnMany },

    ...photoFields({ heading: 'Lese soppen i fotoet', area: 'auto', grow: 'Fiktiv del: flere sopper rundt fotoet' }),
    ...lightFields(),
    ...fillFields('gillFill', { share: true }),
  ],
};

function make(p, b, { alone }) {
  const seed = Math.round(p.gillVariation) * 67;
  const bed = !alone && (isPhoto(p) || p.arrange === 'bed');
  const n = alone ? 1 : Math.round(p.count);
  const tilt = (p.tiltDeg * Math.PI) / 180;
  const tall = Math.max(0.35, Math.cos(tilt) * 0.5 + Math.max(Math.cos(tilt) * 0.5, (p.stemPct / 100) * Math.sin(tilt)));
  const spots = motifSpots(b, { layout: bed ? 'bed' : 'rows', count: n, size: p.capMm, ratio: tall, air: p.airPct / 100, rng: createRng(seed) });
  const out = { main: [], gills: [], short: [], fine: [], stem: [], cells: [], furrows: [], caps: [], covers: [] };
  spots.forEach((s, i) => {
    const kind = p.species === 'mixed' ? CAP_KINDS[(i + Math.round(p.gillVariation) - 1) % CAP_KINDS.length] : p.species;
    const mm = Math.min(s.w, s.h / tall);
    const { body, ...q } = capBelow(kind, {
      mm, level: Math.min(Number(p.detail), mm < 30 ? 2 : 4), dense: p.densePct / 100, tilt, stemLong: p.stemPct / 100, natural: p.naturalPct / 100, wave: p.wavePct / 100, swirl: p.fantasy / 100, gapMm: p.gapMm,
      rng: createRng(seed + i * 29), noise: createNoise(seed + i * 29),
    });
    placeMotif(out, { ...q, caps: [body.cap], covers: body.covers }, [body.cap, ...body.covers], s);
  });
  return out;
}

export const generate = naturePattern({
  parts: [['main', 'Hatten'], ['gills', 'Skiver, porer eller pigger', '#7a4f36'], ['short', 'Korte skiver', '#a8794f'], ['fine', 'Fine detaljer', '#a89a86'], ['stem', 'Stilk og ring', '#4d4a44']],
  make: (p, b, o) => {
    const q = make(p, b, o);
    return { ...q, solids: isLit(p) ? relief([...q.caps.map((r) => ({ rings: [r], furrows: q.furrows })), ...q.covers.map((r) => ({ rings: [r] }))]) : [] };
  },
  kind: 'shell', photoRelief: { body: 0.6 }, fillKey: 'gillFill', seedKey: 'gillVariation', minCell: 1.5, joined: true,
});
