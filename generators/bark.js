// generators/bark.js
// Bark fra ulike trær: ribber, plater, flak og korkporer, tegnet etter art eller lest fra et foto.

import { BARKS, bark } from '../core/bark.js';
import { withLatin } from '../core/latinNames.js';
import { isLit, lightFields } from '../core/light.js';
import { fillFields, isPhoto, isShaped, naturePattern, photoFields } from '../core/naturePattern.js';
import { createNoise } from '../core/noise.js';
import { surfaceGrows } from '../core/photoSurface.js';
import { createRng } from '../core/prng.js';
import { relief } from '../core/relief.js';
import { divide } from '../core/woodFiction.js';

const LABELS = {
  oak: 'Eik: dype furer og ribber på langs', ash: 'Ask: ribber som fletter seg i ruter', pine: 'Furu: store plater i flere lag', spruce: 'Gran: små, runde skjell', plane: 'Platan: flak som faller av',
  birch: 'Bjørk: svarte sprekker og papirtynn never', cherry: 'Kirsebær: korkporer i bånd', beech: 'Bøk: glatt, med arr etter greiner', mixed: 'Alle åtte, side om side',
};
const has = (...kinds) => (p) => isShaped(p) && (p.species === 'mixed' || kinds.includes(p.species));

export const meta = {
  id: 'bark',
  name: 'Bark fra ulike trær',
  category: 'Natur',
  maxLayers: 7, // også «Lys og skygge»
  seedless: true, // «Variant av barken» bestemmer i stedet
  usesImage: isPhoto,
  wholeSheet: surfaceGrows,
  readsRawImage: true,
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Eikebark', params: {} },
    { name: 'Furubark', params: { species: 'pine', sizeMm: 26 } },
    { name: 'Never på bjørk', params: { species: 'birch', sizeMm: 24 } },
    { name: 'Lappeteppe av platan', params: { species: 'plane', sizeMm: 22, detail: '2' } },
    { name: 'Åtte slags bark', params: { species: 'mixed', sizeMm: 13 } },
    { name: 'Askebark i bølger', params: { species: 'ash', fantasy: 90 } },
    { name: 'Eget foto av bark', params: { source: 'photo' } },
  ],
  params: [
    { key: 'source', label: 'Barken kommer fra', type: 'select', options: ['drawn', 'photo'], labels: { drawn: 'Regnes ut', photo: 'Leses fra et foto' }, default: 'drawn', noRandom: true },
    { key: 'species', label: 'Slags tre', type: 'select', options: [...BARKS, 'mixed'], labels: withLatin('bark', LABELS), default: 'oak', showIf: isShaped, help: 'Stammen vokser utover, så den gamle barken må sprekke. Hvordan den sprekker, er ulikt fra art til art. Mål og antall er anslag.' },
    {
      key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3', '4'],
      labels: { 1: 'Nivå 1: bare de store sprekkene', 2: 'Nivå 2: også skygge og flere lag', 3: 'Nivå 3: også riller og små merker', 4: 'Nivå 4: tette riller og skygge' }, default: '3', noRandom: true,
      help: 'Nivå 1 passer til tykk tusj og kutting. Nivå 4 passer til en tynn penn og store ark.',
    },
    { key: 'sizeMm', label: 'Størrelse på ribber, plater og flekker (mm)', type: 'range', min: 4, max: 60, step: 0.5, default: 16, showIf: isShaped },
    { key: 'deepPct', label: 'Hvor mye barken har sprukket eller skallet av (%)', type: 'range', min: 0, max: 100, step: 1, default: 50, showIf: has('oak', 'ash', 'pine', 'spruce', 'plane', 'birch'), help: 'Gamle trær har videre sprekker enn unge.' },
    { key: 'barkVariation', label: 'Variant av barken', type: 'range', min: 1, max: 99, step: 1, default: 1, showIf: isShaped },
    { key: 'fantasy', label: 'Fra virkelighet til fantasi (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, showIf: isShaped, help: 'Barken bølger, og platene får mange lag.' },

    { type: 'heading', label: 'Form på barken' },
    { key: 'marksPct', label: 'Korkporer, svarte sprekker og arr (%)', type: 'range', min: 0, max: 100, step: 1, default: 50, showIf: has('birch', 'cherry', 'beech', 'plane') },
    { key: 'naturalPct', label: 'Naturlige ulikheter (%)', type: 'range', min: 0, max: 100, step: 1, default: 50, showIf: isShaped, help: '0 gir et jevnt mønster.' },
    { key: 'grainMm', label: 'Avstand mellom riller og skyggestreker (mm)', type: 'range', min: 0.5, max: 5, step: 0.05, default: 1.2, showIf: (p) => isShaped(p) && Number(p.detail) > 1 },
    { key: 'turn', label: 'Stammen ligger', type: 'select', options: ['up', 'side'], labels: { up: 'Loddrett', side: 'Vannrett' }, default: 'up', showIf: isShaped },

    ...photoFields({ heading: 'Lese barken i fotoet', tone: 'dark', grow: 'Fiktiv del: barken fortsetter utenfor fotoet' }),
    ...lightFields(),
    ...fillFields('barkFill', { share: true }),
  ],
};

function make(p, b) {
  const side = p.turn === 'side';
  // Vannrett stamme: alt regnes ut loddrett og legges ned
  const box = side ? { x: b.y, y: b.x, w: b.h, h: b.w } : b;
  const seed = Math.round(p.barkVariation) * 53;
  const out = { main: [], parts: [], dark: [], fine: [], cells: [], plates: [] };
  const mixed = p.species === 'mixed';
  const cols = mixed ? 4 : 1;
  const rows = mixed ? 2 : 1;
  const gap = mixed ? 5 : 0;
  for (let i = 0; i < cols * rows; i++) {
    const [w, h] = [(box.w - gap * (cols - 1)) / cols, (box.h - gap * (rows - 1)) / rows];
    const c = { x: box.x + (i % cols) * (w + gap), y: box.y + Math.floor(i / cols) * (h + gap), w, h };
    const q = bark(c, {
      kind: mixed ? BARKS[(i + Math.round(p.barkVariation) - 1) % BARKS.length] : p.species, size: Math.min(p.sizeMm, Math.min(w, h) * 0.6), deep: p.deepPct / 100, fine: p.grainMm, marks: p.marksPct / 100, level: Number(p.detail), natural: p.naturalPct / 100, fantasy: p.fantasy / 100,
      rng: createRng(seed + i * 31), noise: createNoise(seed + i * 31),
    });
    const inside = mixed ? (lines) => clipBox(lines, c) : (lines) => lines;
    for (const key of ['main', 'parts', 'dark', 'fine']) out[key].push(...inside(q[key]));
    out.cells.push(...(mixed ? q.cells.map((r) => r.map((e) => clampRing(e, c))) : q.cells));
    if (mixed) out.main.push([[c.x, c.y], [c.x + c.w, c.y], [c.x + c.w, c.y + c.h], [c.x, c.y + c.h], [c.x, c.y]]);
  }
  if (!side) return out;
  const lay = (pl) => pl.map(([x, y]) => [y, x]);
  return Object.fromEntries(Object.entries(out).map(([k, l]) => [k, k === 'cells' ? l.map((r) => r.map(lay)) : l.map(lay)]));
}

const clipBox = (lines, c) => divide(lines, (x, y) => x >= c.x && y >= c.y && x <= c.x + c.w && y <= c.y + c.h, 0.5).yes;
const clampRing = (r, c) => r.map(([x, y]) => [Math.max(c.x, Math.min(c.x + c.w, x)), Math.max(c.y, Math.min(c.y + c.h, y))]);

export const generate = naturePattern({
  parts: [['main', 'Sprekker og kanter'], ['parts', 'Lag og tverrsprekker', '#6b4a34'], ['dark', 'Skygge i sprekkene', '#2b2b2b'], ['fine', 'Riller og korkporer', '#9a8468']],
  make: (p, b) => {
    const q = make(p, b);
    // Furene i eik og ask er groper, de andre feltene buer ut
    return { ...q, solids: isLit(p) ? relief(q.cells.map((r) => ({ rings: [r[0]] })), { sign: ['oak', 'ash'].includes(p.species) ? -1 : 1 }) : [] };
  },
  kind: 'lichen', photoRelief: {}, fillKey: 'barkFill', seedKey: 'barkVariation',
});
