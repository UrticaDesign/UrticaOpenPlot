// generators/paintedMarble.js
// Malt marmor: åtte marmortyper slik malerne etterligner dem på tre og puss, og en fri marmorering med fjær. Lagt på plater, vegger,
// gulv, søyler eller en bordplate med innlagt stjerne. Bunnen kan også tegne et foto, eller årene kan leses fra et foto.

import { fillRings } from '../core/fillEngine.js';
import { foldLine } from '../core/fold.js';
import { swirls, thinOut, toneLines } from '../core/marbling.js';
import { createNoise } from '../core/noise.js';
import { MARBLES, MARBLE_LAYOUTS, marbleField, marbleLayout, marbleTone, marbleVeil, otherMarble } from '../core/paintedMarble.js';
import { readLines } from '../core/photoLines.js';
import { createRng } from '../core/prng.js';
import { clipToShape } from '../core/shapes.js';
import { cutAway } from '../core/woodDetails.js';

const tone = (p) => p.source === 'motif';
const read = (p) => p.source === 'photo';
const drawn = (p) => !read(p);
const two = (p) => drawn(p) && ['tiles', 'columns', 'panels', 'table'].includes(p.layout);
const STONES = {
  white: 'Hvit marmor med årer', blackGold: 'Svart marmor med gull', florence: 'Florentinsk marmor', seaGreen: 'Vert de mer (grønn med bølger)', sienna: 'Sienamarmor', breche: 'Brèche violette (bruddstykker)', verde: 'Verde antico (biter i mørk bunn)', porphyry: 'Porfyr med prikker', feather: 'Pynt: fri marmorering med fjær',
};

export const meta = {
  id: 'paintedMarble',
  name: 'Malt marmor',
  category: 'Kultur og håndverk',
  seedless: true, // «Variant av marmoren» bestemmer i stedet
  usesImage: (p) => p.source !== 'drawn',
  readsRawImage: true,
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Hvit plate med årer', params: {} },
    { name: 'Søyler i verde antico', params: { layout: 'columns', marble: 'verde', count: 2, sizePct: 80 } },
    { name: 'Gulv i hvitt og svart', params: { layout: 'tiles', marble: 'white', secondMarble: 'blackGold', count: 3 } },
    { name: 'Bordplate med stjerne', params: { layout: 'table', marble: 'sienna', count: 4, sizePct: 70 } },
    { name: 'Speilstilte plater', params: { layout: 'mirrored', marble: 'breche', count: 2 } },
    { name: 'Eget foto av marmor eller malt marmor', params: { source: 'photo' } },
    { name: 'Eget foto i marmoren', params: { source: 'motif', lineMm: 1.6, strokes: 4 } },
  ],
  params: [
    { key: 'source', label: 'Marmoren kommer fra', type: 'select', options: ['drawn', 'motif', 'photo'], labels: { drawn: 'Regnes ut', motif: 'Regnes ut, med flere streker der fotoet er mørkt', photo: 'Leses fra et foto av marmor eller malt marmor' }, default: 'drawn', noRandom: true },
    { key: 'marble', label: 'Slags marmor', type: 'select', options: MARBLES, labels: STONES, default: 'white', showIf: drawn, help: 'Marmoren etterlignes slik malerne gjorde med pensel, svamp og fjær. Mønstrene er tegnet for programmet, og er forenklet.' },
    { key: 'layout', label: 'Marmoren er malt på', type: 'select', options: MARBLE_LAYOUTS, labels: { sheet: 'Hele arket', slabs: 'Plater ved siden av hverandre', mirrored: 'Speilstilte plater', blocks: 'Mur av steinblokker', tiles: 'Rutete gulv', columns: 'Søyler', panels: 'Dør eller veggpanel', table: 'Rund bordplate med stjerne' }, default: 'sheet', showIf: drawn },
    { key: 'count', label: 'Antall plater, fliser, søyler eller spisser', type: 'range', min: 1, max: 12, step: 1, default: 3, showIf: (p) => drawn(p) && p.layout !== 'sheet' },
    { key: 'secondMarble', label: 'Den andre marmoren', type: 'select', options: ['auto', ...MARBLES], labels: { auto: 'Velges etter den første', ...STONES }, default: 'auto', showIf: two },
    { key: 'sizePct', label: 'Størrelse på mønsteret (%)', type: 'range', min: 40, max: 300, step: 5, default: 100, showIf: drawn },
    { key: 'marbleVariation', label: 'Variant av marmoren', type: 'range', min: 1, max: 99, step: 1, default: 1, showIf: drawn },
    { key: 'fantasy', label: 'Fra virkelighet til fantasi (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, showIf: drawn, help: 'Marmoren snurrer seg opp i virvler inne i hvert felt.' },

    { type: 'heading', label: 'Årer' },
    { key: 'veinMm', label: 'Bredde på årene (mm)', type: 'range', min: 0.2, max: 12, step: 0.1, default: 2.4, showIf: drawn },
    { key: 'veinDeg', label: 'Retning på årene (°)', type: 'range', min: -90, max: 90, step: 1, default: 58, showIf: drawn },
    { key: 'branchPct', label: 'Sideårer (%)', type: 'range', min: 0, max: 150, step: 5, default: 70, showIf: drawn },
    { key: 'jagPct', label: 'Rykk i penselen (%)', type: 'range', min: 0, max: 150, step: 5, default: 60, showIf: drawn, help: 'Lavt tall gir myke årer. Høyt tall gir årer som slår av i skarpe knekk.' },
    { key: 'fillVeins', label: 'Fyll de brede årene med streker', type: 'checkbox', default: true, showIf: drawn },

    { type: 'heading', label: 'Bunnen' },
    { key: 'veilPct', label: 'Slør i bunnen (%)', type: 'range', min: 0, max: 100, step: 1, default: 50, showIf: (p) => p.source === 'drawn', help: 'Tynne linjer som gjør bunnen mørkere, som skyer i lys marmor og nesten jevnt i mørk. 0 gir bare årene.' },
    { key: 'lineMm', label: 'Avstand mellom linjene i bunnen (mm)', type: 'range', min: 0.6, max: 8, step: 0.05, default: 1.6, showIf: drawn },
    { key: 'edges', label: 'Tegn kanter og profiler', type: 'checkbox', default: true, showIf: (p) => drawn(p) && p.layout !== 'sheet' },
    { key: 'minGapMm', label: 'Minste avstand mellom strekene (mm)', type: 'range', min: 0, max: 3, step: 0.05, default: 0.35, showIf: drawn, help: 'Der mønsteret blir trangere enn dette, tegnes ikke alle strekene, så papiret ikke slites.' },

    { type: 'heading', label: 'Fotoet i marmoren' },
    { key: 'strokes', label: 'Streker der fotoet er mørkest', type: 'range', min: 1, max: 6, step: 1, default: 4, showIf: tone },
    { key: 'palePct', label: 'Linjer i lyse deler av fotoet (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, showIf: tone },

    { type: 'heading', label: 'Lese marmoren i fotoet' },
    { key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3', '4'], labels: { 1: 'Nivå 1: bare de store formene', 2: 'Nivå 2: også mindre former', 3: 'Nivå 3: også toner mellom lyst og mørkt', 4: 'Nivå 4: alt som kan leses' }, default: '3', noRandom: true, showIf: read },
    { key: 'sensitivity', label: 'Svake linjer (alle ← → bare de tydelige)', type: 'range', flip: true, min: 0, max: 1, step: 0.01, default: 0.5, showIf: read },
    { key: 'finePx', label: 'Tykkelse på de fineste linjene (piksler)', type: 'range', min: 1, max: 6, step: 0.1, default: 2, showIf: read },
    { key: 'tone', label: 'Linjene er', type: 'select', options: ['auto', 'light', 'dark'], labels: { auto: 'Finn det ut av bildet', light: 'Lysere enn resten', dark: 'Mørkere enn resten' }, default: 'auto', showIf: read },
    { key: 'area', label: 'Bildet viser', type: 'select', options: ['auto', 'subject', 'whole'], labels: { auto: 'Finn det ut av bildet', subject: 'Hele motivet mot en bakgrunn', whole: 'Et nærbilde uten bakgrunn' }, default: 'whole', showIf: read },
    { key: 'minLengthMm', label: 'Korteste linje (mm)', type: 'range', min: 0.5, max: 20, step: 0.1, default: 3, showIf: read },
    { key: 'partLayers', label: 'Eget lag for hver del', type: 'checkbox', default: true, advanced: true },
  ],
};

const COLORS = ['#5b5f66', '#9aa0a6', '#7a5c61', '#a9a498', '#2f2f33'];
const NAMES = ['Årer', 'Tynne årer', 'Biter og flekker', 'Slør i bunnen', 'Kanter og profiler'];

export function generate(ctx) {
  const p = ctx.params;
  const b = ctx.boundsMm;
  if (read(p)) {
    const got = readLines(p, b, ctx.imageSampler, { kind: 'marbleVeins', progress: ctx.progress });
    const layers = [
      { layerIndex: 0, name: 'Mønsteret i fotoet', color: COLORS[0], polylines: [...got.rims, ...got.main], photo: got.info },
      { layerIndex: 1, name: 'Svakere linjer', color: COLORS[1], polylines: got.side },
      { layerIndex: 2, name: 'Fine detaljer', color: COLORS[2], polylines: got.fine },
    ];
    return p.partLayers ? layers.filter((l, i) => !i || l.polylines.length) : [{ ...layers[0], polylines: layers.flatMap((l) => l.polylines) }];
  }

  const seed = Math.round(p.marbleVariation) * 71;
  const { fields, edges } = marbleLayout(p.layout, b, { count: p.count });
  const second = p.secondMarble === 'auto' ? otherMarble(p.marble) : p.secondMarble;
  const n = tone(p) ? Math.round(p.strokes) : 2;
  const dream = p.fantasy / 100;
  const size = p.sizePct / 100;
  const img = tone(p) ? ctx.imageSampler : null;
  const parts = [[], [], []];
  const veils = Array.from({ length: n }, () => []);
  const made = new Map();
  fields.forEach((f, i) => {
    ctx.progress?.(i / fields.length);
    const kind = f.second && two(p) ? second : p.marble;
    // Speilstilte plater er saget ut av samme blokk, så de får samme årer
    const key = f.twin ? `${f.twin} ${f.W.toFixed(1)} ${f.H.toFixed(1)}` : `felt ${i}`;
    if (!made.has(key)) {
      const own = seed + (f.twin ?? 100 + i) * 17;
      const [rng, noise] = [createRng(own), createNoise(own)];
      const angle = (p.veinDeg * Math.PI) / 180 + (f.ring.length > 5 || p.layout !== 'sheet' ? rng.range(-0.25, 0.25) : 0);
      const got = marbleField({ W: f.W, H: f.H, kind, size, width: p.veinMm, angle, jag: p.jagPct / 100, branch: p.branchPct / 100, rng, noise });
      const holes = [...got.rings, ...got.solid].map((ring) => ({ ring }));
      const line = p.lineMm;
      const veil = marbleVeil({ W: f.W, H: f.H, angle, size, line: line * (img ? 1 : 2), layers: n, seed: own % 97, noise }).map((g) => cutAway(g, holes, 1.5));
      const inside = p.fillVeins && kind !== 'feather' ? got.rings.flatMap((ring) => fillRings([ring], { pattern: 'lines', spacingMm: Math.max(0.5, line * 0.55), angleDeg: p.veinDeg + 78 }, rng, noise)) : [];
      const small = Math.min(f.W, f.H);
      const many = Math.max(1, Math.min(5, Math.round((f.W * f.H) / (small * small * 1.1))));
      const flow = dream > 0 ? swirls(Array.from({ length: many }, (_, k) => ({ x: f.W * rng.range(0.35, 0.65), y: (f.H * (k + rng.range(0.35, 0.65))) / many, size: small * 0.45, turn: (k % 2 ? 1 : -1) * 5.5 * dream }))) : null;
      const bend = (list) => (flow ? list.map((pl) => foldLine(pl, flow, 1)) : list);
      // Tonen i sløret følger steinen, så den regnes ut før virvlene
      const dark = marbleTone(kind, { W: f.W, H: f.H, amount: p.veilPct / 100, size, seed: own % 89, noise, round: f.round });
      made.set(key, { lists: [[...got.bands, ...got.lines, ...inside], got.fine, got.pieces].map(bend), veil: (img ? veil : veil.map((g, k) => toneLines(g, k, n, dark))).map(bend) });
    }
    const got = made.get(key);
    const put = (list) => clipToShape(list.map((pl) => pl.map(f.place)), [f.ring], 'inside');
    got.lists.forEach((list, k) => parts[k].push(...put(list)));
    got.veil.forEach((list, k) => veils[k].push(...put(list)));
  });
  const ground = img ? veils.map((g, k) => toneLines(g, k, n, (x, y) => img.sampleDarkness(x, y), { base: p.palePct / 100 })) : veils;
  const [veins, pieces, fine, ...veil] = thinOut([parts[0], parts[2], parts[1], ...ground], p.minGapMm, 0.8);
  const all = [veins, fine, pieces, veil.flat(), p.edges ? edges : []];
  if (!p.partLayers) return [{ layerIndex: 0, name: NAMES[0], color: COLORS[0], polylines: all.flat() }];
  return all.map((polylines, k) => ({ layerIndex: k, name: NAMES[k], color: COLORS[k], polylines })).filter((l, k) => !k || l.polylines.length);
}
