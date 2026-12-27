// generators/graining.js
// Ådring: malte årer som etterligner treverk på møbler og dører. Åtte treslag og to pyntemønstre, lagt på plater, dører, kommoder
// eller speilstilt finér. Årene kan også tegne et foto, eller leses fra et foto av en ådret flate.

import { GRAINS, GRAIN_LAYOUTS, grainField, grainLayout, quietWood } from '../core/graining.js';
import { swirls, thinOut, toneLines } from '../core/marbling.js';
import { createNoise } from '../core/noise.js';
import { readBands } from '../core/photoBands.js';
import { createRng } from '../core/prng.js';
import { clipToShape } from '../core/shapes.js';
import { cutAway } from '../core/woodDetails.js';

const tone = (p) => p.source === 'motif';
const read = (p) => p.source === 'photo';
const drawn = (p) => !read(p);
const framed = (p) => drawn(p) && (p.layout === 'door' || p.layout === 'chest');
const WOODS = {
  oak: 'Eik med hjerte', oakFlakes: 'Eik med speil', pine: 'Furu med kvister', mahogany: 'Mahogni med flamme', walnut: 'Rotnøtt', birch: 'Flammebjørk', maple: 'Fugleøyelønn', ash: 'Ask',
  waves: 'Pynt: kammede bølger', fans: 'Pynt: vifter',
};

export const meta = {
  id: 'graining',
  name: 'Ådring',
  category: 'Kultur og håndverk',
  seedless: true, // «Variant av ådringen» bestemmer i stedet
  usesImage: (p) => p.source !== 'drawn',
  readsRawImage: true,
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Dør i furu og eik', params: {} },
    { name: 'Eikeplate med speil', params: { layout: 'boards', wood: 'oakFlakes', count: 3 } },
    { name: 'Speilstilt mahogni', params: { layout: 'mirrored', wood: 'mahogany', count: 2 } },
    { name: 'Kommode i rotnøtt', params: { layout: 'chest', wood: 'walnut', count: 4 } },
    { name: 'Rosett i flammebjørk', params: { layout: 'rosette', wood: 'birch', count: 6 } },
    { name: 'Eget foto av en ådret flate', params: { source: 'photo' } },
    { name: 'Eget foto i årene', params: { source: 'motif', layout: 'sheet', wood: 'oak', lineMm: 1.8, strokes: 4 } },
  ],
  params: [
    { key: 'source', label: 'Ådringen kommer fra', type: 'select', options: ['drawn', 'motif', 'photo'], labels: { drawn: 'Regnes ut', motif: 'Regnes ut, med flere streker der fotoet er mørkt', photo: 'Leses fra et foto av en ådret flate eller treverk' }, default: 'drawn', noRandom: true },
    { key: 'wood', label: 'Treslag eller pynt', type: 'select', options: GRAINS, labels: WOODS, default: 'pine', showIf: drawn, help: 'Ådringen etterligner treslaget, slik malerne gjorde med kam, pensel og klut. Mønstrene er tegnet for programmet, og er forenklet.' },
    { key: 'layout', label: 'Ådringen ligger på', type: 'select', options: GRAIN_LAYOUTS, labels: { sheet: 'Hele arket', boards: 'Bord ved siden av hverandre', mirrored: 'Speilstilt finér', door: 'Fyllingsdør', chest: 'Kommode', diamond: 'Ruter', rosette: 'Rosett' }, default: 'door', showIf: drawn },
    { key: 'count', label: 'Antall bord, fyllinger eller skuffer', type: 'range', min: 1, max: 12, step: 1, default: 2, showIf: (p) => drawn(p) && p.layout !== 'sheet' },
    { key: 'frameWood', label: 'Treslag i rammen', type: 'select', options: ['auto', ...GRAINS], labels: { auto: 'Velges etter fyllingen', ...WOODS }, default: 'oak', showIf: framed },
    { key: 'lineMm', label: 'Avstand mellom årene (mm)', type: 'range', min: 0.6, max: 8, step: 0.05, default: 1.3, showIf: drawn },
    { key: 'sizePct', label: 'Størrelse på mønsteret (%)', type: 'range', min: 40, max: 300, step: 5, default: 100, showIf: drawn },
    { key: 'grainVariation', label: 'Variant av ådringen', type: 'range', min: 1, max: 99, step: 1, default: 1, showIf: drawn },
    { key: 'fantasy', label: 'Fra virkelighet til fantasi (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, showIf: drawn, help: 'Årene snurrer seg opp i virvler inne i hvert felt.' },

    { type: 'heading', label: 'Hånden og verktøyet' },
    { key: 'wildPct', label: 'Urolig ved (%)', type: 'range', min: 0, max: 150, step: 5, default: 80, showIf: drawn },
    { key: 'contrastPct', label: 'Tette og åpne årer (%)', type: 'range', min: 0, max: 100, step: 5, default: 45, showIf: drawn },
    { key: 'wornPct', label: 'Slitt kam (%)', type: 'range', min: 0, max: 80, step: 1, default: 12, showIf: drawn, help: 'Kammen slipper fargen her og der, så årene får korte opphold.' },
    { key: 'edges', label: 'Tegn kanter og lister', type: 'checkbox', default: true, showIf: (p) => drawn(p) && p.layout !== 'sheet' },
    { key: 'gapMm', label: 'Luft mellom bordene (mm)', type: 'range', min: 0, max: 10, step: 0.5, default: 1.5, showIf: (p) => drawn(p) && p.layout === 'boards' },
    { key: 'minGapMm', label: 'Minste avstand mellom strekene (mm)', type: 'range', min: 0, max: 3, step: 0.05, default: 0.4, showIf: drawn, help: 'Der mønsteret blir trangere enn dette, tegnes ikke alle strekene, så papiret ikke slites.' },

    { type: 'heading', label: 'Fotoet i årene' },
    { key: 'strokes', label: 'Streker der fotoet er mørkest', type: 'range', min: 1, max: 6, step: 1, default: 3, showIf: tone },
    { key: 'palePct', label: 'Linjer i lyse deler av fotoet (%)', type: 'range', min: 0, max: 100, step: 1, default: 25, showIf: tone },

    { type: 'heading', label: 'Lese flaten i fotoet' },
    { key: 'readAs', label: 'Tegn det som er lest, som', type: 'select', options: ['flow', 'bands'], labels: { flow: 'Strømlinjer langs mønsteret', bands: 'Grensene mellom lyst og mørkt' }, default: 'flow', showIf: read },
    { key: 'flowMm', label: 'Avstand mellom strømlinjene (mm)', type: 'range', min: 0.8, max: 12, step: 0.1, default: 1.8, showIf: (p) => read(p) && p.readAs === 'flow' },
    { key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3', '4'], labels: { 1: 'Nivå 1: bare de store formene', 2: 'Nivå 2: også mindre former', 3: 'Nivå 3: også toner mellom lyst og mørkt', 4: 'Nivå 4: alt som kan leses' }, default: '2', noRandom: true, showIf: read },
    { key: 'sensitivity', label: 'Svake linjer (alle ← → bare de tydelige)', type: 'range', flip: true, min: 0, max: 1, step: 0.01, default: 0.5, showIf: read },
    { key: 'finePx', label: 'Tykkelse på de fineste linjene (piksler)', type: 'range', min: 1, max: 6, step: 0.1, default: 2, showIf: read },
    { key: 'minLengthMm', label: 'Korteste linje (mm)', type: 'range', min: 0.5, max: 20, step: 0.1, default: 4, showIf: read },
    { key: 'partLayers', label: 'Eget lag for hver del', type: 'checkbox', default: true, advanced: true },
  ],
};

const COLORS = ['#6b4423', '#8a5a2b', '#b08a4e', '#3b2f26', '#9a7b3c'];
const NAMES = ['Årer', 'Årer i rammen', 'Speil og kvister', 'Kanter og lister', 'Beslag'];

export function generate(ctx) {
  const p = ctx.params;
  const b = ctx.boundsMm;
  if (read(p)) {
    const got = readBands(p, b, ctx.imageSampler, { kind: 'grained', method: p.readAs, flowMm: p.flowMm, progress: ctx.progress });
    const layers = [
      { layerIndex: 0, name: 'Mønsteret i fotoet', color: COLORS[0], polylines: got.main, photo: got.info },
      { layerIndex: 1, name: 'Svakere linjer', color: COLORS[1], polylines: got.side },
      { layerIndex: 2, name: 'Fine detaljer', color: COLORS[2], polylines: got.fine },
    ];
    return p.partLayers ? layers.filter((l, i) => !i || l.polylines.length) : [{ ...layers[0], polylines: layers.flatMap((l) => l.polylines) }];
  }

  const seed = Math.round(p.grainVariation) * 67;
  const n = tone(p) ? Math.round(p.strokes) : 1;
  const { fields, edges, trims } = grainLayout(p.layout, b, { count: p.count, gap: p.gapMm });
  const frameWood = p.frameWood === 'auto' ? quietWood(p.wood) : p.frameWood;
  const groups = Array.from({ length: n }, () => ({ main: [], frame: [] }));
  const marks = [];
  const made = new Map();
  fields.forEach((f, i) => {
    ctx.progress?.(i / fields.length);
    const grain = f.frame ? frameWood : p.wood;
    // Speilstilte felt kommer fra samme finér, så de får samme årer
    const key = f.twin ? `${f.twin} ${f.W.toFixed(1)} ${f.H.toFixed(1)}` : `felt ${i}`;
    if (!made.has(key)) {
      const own = seed + (f.twin ?? 100 + i) * 17;
      const rng = createRng(own);
      const dream = p.fantasy / 100;
      const small = Math.min(f.W, f.H);
      const many = Math.max(1, Math.min(5, Math.round((f.W * f.H) / (small * small * 1.1))));
      const spots = dream > 0 && Array.from({ length: many }, (_, k) => ({ x: f.W * rng.range(0.35, 0.65), y: (f.H * (k + rng.range(0.35, 0.65))) / many, size: small * 0.45, turn: (k % 2 ? 1 : -1) * 5.5 * dream }));
      made.set(key, grainField({ W: f.W, H: f.H, grain, line: p.lineMm, size: p.sizePct / 100, wild: p.wildPct / 100, contrast: p.contrastPct / 100, worn: p.wornPct / 100, between: n - 1, flow: spots ? swirls(spots) : null, rng, noise: createNoise(own) }));
    }
    const got = made.get(key);
    const put = (list) => clipToShape(list.map((pl) => pl.map(f.place)), [f.ring], 'inside');
    got.groups.forEach((list, k) => groups[k][f.frame ? 'frame' : 'main'].push(...put(list)));
    marks.push(...put(got.marks));
  });
  const img = ctx.imageSampler;
  const dark = tone(p) && img ? (x, y) => img.sampleDarkness(x, y) : null;
  // Beslagene ligger utenpå, så årene stopper ved dem
  const holes = trims.map((ring) => ({ ring }));
  const finish = (part) => {
    const lists = groups.map((g, k) => (dark ? toneLines(g[part], k, n, dark, { base: p.palePct / 100 }) : g[part]));
    const lines = thinOut(lists, p.minGapMm, Math.min(2.5, p.lineMm * 1.5)).flat();
    return holes.length ? cutAway(lines, holes, 0.6) : lines;
  };
  const parts = [finish('main'), finish('frame'), marks, p.edges ? edges : [], trims];
  if (!p.partLayers) return [{ layerIndex: 0, name: NAMES[0], color: COLORS[0], polylines: parts.flat() }];
  return parts.map((polylines, k) => ({ layerIndex: k, name: NAMES[k], color: COLORS[k], polylines })).filter((l, k) => !k || l.polylines.length);
}
