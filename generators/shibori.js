// generators/shibori.js
// Shibori: brettet, surret, bundet og sydd stoff som farges. Strekene følger kanten av fargen og hvor dyp den er. Fargen kan
// også følge et eget foto, eller mønsteret leses fra et foto av farget stoff.

import { clipPolyline } from '../core/clipper.js';
import { FILL_LABELS, FILL_PATTERNS, fillRings } from '../core/fillEngine.js';
import { hatchRegion } from '../core/hatching.js';
import { heightField, levelRings, regionsOf, valueAt } from '../core/heightField.js';
import { longGrain } from '../core/longGrain.js';
import { createNoise } from '../core/noise.js';
import { ownFiller } from '../core/ownFill.js';
import { readBands } from '../core/photoBands.js';
import { createRng } from '../core/prng.js';
import { BLOCKS, creases, dyeing, FOLDS, SEAMS, SHIBORI } from '../core/shibori.js';
import { divide } from '../core/woodFiction.js';

const tone = (p) => p.source === 'motif';
const read = (p) => p.source === 'photo';
const drawn = (p) => !read(p);
const folded = (p) => drawn(p) && p.kind === 'itajime';
const filled = (p) => p.indigoFill !== 'none';

export const meta = {
  id: 'shibori',
  name: 'Shibori, brettet og bundet stoff',
  category: 'Natur og kultur',
  seedless: true, // «Variant av mønsteret» bestemmer i stedet
  usesImage: (p) => p.source !== 'drawn',
  readsRawImage: true,
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Brettet i trekanter', params: {} },
    { name: 'Brettet i ruter med kloss', params: { fold: 'square', block: 'square', sizeMm: 38 } },
    { name: 'Storm: surret rundt en stang', params: { kind: 'arashi', sizeMm: 70, gapMm: 7 } },
    { name: 'Edderkoppnett', params: { kind: 'kumo', sizeMm: 62, gapMm: 5 } },
    { name: 'Sydde bølger', params: { kind: 'nui', sizeMm: 24, gapMm: 5 } },
    { name: 'Eget foto av farget stoff', params: { source: 'photo' } },
    { name: 'Eget foto i mønsteret', params: { source: 'motif', kind: 'arashi', gapMm: 5, sizeMm: 60 } },
  ],
  params: [
    { key: 'source', label: 'Mønsteret kommer fra', type: 'select', options: ['drawn', 'motif', 'photo'], labels: { drawn: 'Regnes ut', motif: 'Regnes ut, med mest farge der fotoet er mørkt', photo: 'Leses fra et foto av farget stoff' }, default: 'drawn', noRandom: true },
    {
      key: 'kind', label: 'Måte', type: 'select', options: SHIBORI,
      labels: { itajime: 'Brettet og klemt (itajime)', arashi: 'Surret rundt en stang (arashi)', kumo: 'Bundet som edderkoppnett (kumo)', kanoko: 'Små bundne ruter (kanoko)', mokume: 'Rader med sting, som treårer (mokume)', nui: 'Sydd langs en linje (nui)' },
      default: 'itajime', showIf: drawn, help: 'Stoffet presses sammen før det farges. Der det er klemt, bundet eller sydd, slipper fargen ikke inn.',
    },
    { key: 'fold', label: 'Brettes til', type: 'select', options: FOLDS, labels: { triangle: 'Likesidete trekanter', square: 'Kvadrater', corner: 'Kvadrater brettet på skrå' }, default: 'triangle', showIf: folded },
    { key: 'block', label: 'Klemt med', type: 'select', options: BLOCKS, labels: { none: 'Bare snor: fargen kommer inn langs brettene', square: 'Firkantet kloss', circle: 'Rund kloss', triangle: 'Trekantet kloss', bar: 'Smal pinne' }, default: 'none', showIf: folded },
    { key: 'seam', label: 'Sømmen går i', type: 'select', options: SEAMS, labels: { waves: 'Bølger', diamonds: 'Ruter utenpå hverandre', circles: 'Ringer utenpå hverandre' }, default: 'waves', showIf: (p) => drawn(p) && p.kind === 'nui' },
    { key: 'sizeMm', label: 'Størrelse på mønsteret (mm)', type: 'range', min: 8, max: 160, step: 1, default: 52, showIf: drawn, help: 'Bredden på brettene, avstanden mellom ringene eller mellom radene.' },
    { key: 'gapMm', label: 'Avstand mellom foldene (mm)', type: 'range', min: 2, max: 30, step: 0.5, default: 6, showIf: (p) => drawn(p) && !['itajime', 'kanoko'].includes(p.kind) },
    { key: 'bleedPct', label: 'Hvor langt fargen trekker inn (%)', type: 'range', min: 0, max: 100, step: 1, default: 40, showIf: drawn },
    { key: 'dyeVariation', label: 'Variant av mønsteret', type: 'range', min: 1, max: 99, step: 1, default: 1, showIf: drawn },
    { key: 'fantasy', label: 'Fra virkelighet til fantasi (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, showIf: drawn, help: 'Hele mønsteret trekkes ut i buer.' },

    { type: 'heading', label: 'Brettene og fargen' },
    { key: 'blockPct', label: 'Størrelse på klossen (%)', type: 'range', min: 5, max: 100, step: 1, default: 60, showIf: (p) => folded(p) && p.block !== 'none' },
    { key: 'handPct', label: 'Ujevn hånd (%)', type: 'range', min: 0, max: 100, step: 1, default: 40, showIf: drawn },
    { key: 'turnDeg', label: 'Drei mønsteret (°)', type: 'range', min: -90, max: 90, step: 1, default: 0, showIf: drawn },
    { key: 'edgeLines', label: 'Linjer der fargen tynnes ut', type: 'range', min: 0, max: 5, step: 1, default: 1, showIf: drawn, help: 'Én linje følger kanten av det hvite. Flere viser overgangen fra lys til mørk farge.' },
    { key: 'creaseLines', label: 'Tegn brettene', type: 'checkbox', default: false, showIf: folded, help: 'Viser hvor stoffet eller papiret skal brettes.' },
    { key: 'palePct', label: 'Farge i lyse deler av fotoet (%)', type: 'range', min: 0, max: 100, step: 1, default: 15, showIf: tone },

    { type: 'heading', label: 'Lese stoffet i fotoet' },
    { key: 'readAs', label: 'Tegn det som er lest, som', type: 'select', options: ['bands', 'flow'], labels: { bands: 'Grensene mellom lyst og mørkt', flow: 'Strømlinjer langs mønsteret' }, default: 'bands', showIf: read },
    { key: 'flowMm', label: 'Avstand mellom strømlinjene (mm)', type: 'range', min: 0.8, max: 12, step: 0.1, default: 2.5, showIf: (p) => read(p) && p.readAs === 'flow' },
    { key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3', '4'], labels: { 1: 'Nivå 1: bare de store formene', 2: 'Nivå 2: også mindre former', 3: 'Nivå 3: også toner mellom lyst og mørkt', 4: 'Nivå 4: alt som kan leses' }, default: '2', noRandom: true, showIf: read },
    { key: 'sensitivity', label: 'Svake linjer (alle ← → bare de tydelige)', type: 'range', flip: true, min: 0, max: 1, step: 0.01, default: 0.5, showIf: read },
    { key: 'finePx', label: 'Tykkelse på de fineste linjene (piksler)', type: 'range', min: 1, max: 6, step: 0.1, default: 2, showIf: read },
    { key: 'minLengthMm', label: 'Korteste linje (mm)', type: 'range', min: 0.5, max: 20, step: 0.1, default: 3, showIf: read },

    { type: 'heading', label: 'Fyll' },
    { key: 'indigoFill', label: 'Fyll i fargen', type: 'select', options: ['none', 'toneLines', ...FILL_PATTERNS], labels: { none: 'Ingen', toneLines: 'Linjer, flest der fargen er dyp', ...FILL_LABELS }, default: 'toneLines' },
    { key: 'indigoFillSpacingMm', label: 'Avstand i fyllet (mm)', type: 'range', min: 0.2, max: 10, step: 0.05, default: 0.9, showIf: filled },
    { key: 'indigoFillAngleDeg', label: 'Vinkel på fyllet (°)', type: 'range', min: -90, max: 90, step: 1, default: 45, showIf: filled },
    { key: 'partLayers', label: 'Eget lag for hver del', type: 'checkbox', default: true, advanced: true },
  ],
};

const COLOURS = { main: '#1f3a6e', pale: '#5d7db3', fill: '#2f4f8a', crease: '#a08a6c' };

/** Fargen i et foto av farget stoff: 0 i det lyseste stoffet og 1 i den dypeste fargen. */
function photoDye(img, b, place) {
  const cell = Math.max(0.5, Math.sqrt(place.w * place.h) / 260);
  const inside = (x, y) => x >= place.x && y >= place.y && x <= place.x + place.w && y <= place.y + place.h;
  const [g] = heightField(b, cell, (x, y) => (inside(x, y) ? [0, 1, 2, 3, 4].reduce((s, i) => s + img.sampleDarkness(x + (i % 3 - 1) * cell * 0.5 * (i > 0), y + (Math.floor(i / 2) - 1) * cell * 0.5 * (i > 0)), 0) / 5 : -1));
  const sorted = g.data.filter((v) => v >= 0).sort();
  const [low, high] = [sorted[Math.floor(sorted.length * 0.05)] ?? 0, sorted[Math.floor(sorted.length * 0.95)] ?? 1];
  return { ...g, data: g.data.map((v) => (v < 0 ? 0 : Math.max(0, Math.min(1, (v - low) / (high - low || 1))))) };
}

export function generate(ctx) {
  const p = ctx.params;
  const b = ctx.boundsMm;
  const own = ownFiller(ctx);
  const seed = Math.round(p.dyeVariation) * 67;
  const [pattern, sp, deg] = [p.indigoFill, p.indigoFillSpacingMm, p.indigoFillAngleDeg];
  const angle = (deg * Math.PI) / 180;
  const fills = [];
  const plain = (rings) => () => (pattern === 'grain' ? longGrain(rings, { spacing: sp, angle, noise: createNoise(seed) }) : fillRings(rings, { pattern: pattern === 'toneLines' ? 'parallel' : pattern, spacingMm: sp, angleDeg: deg, waveAmpMm: sp * 0.45, waveLenMm: sp * 4, dotSizeMm: pattern === 'circles' ? sp * 0.6 : Math.min(0.5, sp * 0.35), tileMm: sp * 5 }, createRng(seed), createNoise(seed)));
  const fill = (rings, main, draw, special = false) => own.fill({ to: fills, layer: p.partLayers ? 3 : 0, name: p.partLayers ? 'Fyll' : main, color: p.partLayers ? COLOURS.fill : COLOURS.main, rings, pattern: special ? 'parallel' : pattern, spacing: sp, angle, special, draw });
  const finish = (layers) => {
    if (!p.partLayers) return [{ ...layers[0], polylines: layers.flatMap((l) => l.polylines) }, ...own.guides];
    return [...layers.filter((l, i) => i === 0 || l.polylines.length), ...own.guides];
  };

  /** Fyller der det er farge. g: feltet med farge fra 0 til 1. */
  const smallest = 0.6;
  const inner = (x, y) => x > b.x + 0.02 && y > b.y + 0.02 && x < b.x + b.w - 0.02 && y < b.y + b.h - 0.02;
  const colour = (g, name) => {
    if (pattern === 'toneLines') {
      fill(levelRings(g, 0.4, smallest), name, () => [0, 2, 1, 3].flatMap((phase, i) => hatchRegion(b, angle, sp * 4, (x, y) => inner(x, y) && valueAt(g, x, y) > 0.42 + i * 0.13, { sampleMm: 0.3, phase: phase * sp }).map((l) => [l[0], l.at(-1)]).filter(([q, r]) => Math.hypot(q[0] - r[0], q[1] - r[1]) > 0.5)), true);
    } else for (const rings of regionsOf(levelRings(g, 0.4, smallest))) fill(rings, name, plain(rings));
  };

  if (read(p)) {
    const got = readBands(p, b, ctx.imageSampler, { kind: 'marbled', method: p.readAs, flowMm: p.flowMm, byPart: true, progress: ctx.progress });
    if (filled(p)) colour(photoDye(ctx.imageSampler, b, got.info.place), 'Mønsteret i fotoet');
    return finish([
      { layerIndex: 0, name: 'Mønsteret i fotoet', color: COLOURS.main, polylines: got.main, photo: got.info },
      { layerIndex: 1, name: 'Svakere linjer', color: '#7a5a34', polylines: got.side },
      { layerIndex: 2, name: 'Fine detaljer', color: '#a08a6c', polylines: got.fine },
      { layerIndex: 3, name: 'Fyll', color: COLOURS.fill, polylines: fills },
    ]);
  }

  const mid = [b.x + b.w / 2, b.y + b.h / 2];
  const turn = (p.turnDeg * Math.PI) / 180;
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const at = dyeing(p.kind, b, { size: p.sizeMm, gap: p.gapMm, bleed: p.bleedPct / 100, fold: p.fold, clampBy: p.block, blockSize: p.blockPct / 100, seam: p.seam, hand: p.handPct / 100, dream: p.fantasy / 100, mid, rng: createRng(seed), noise: createNoise(seed) });
  const img = tone(p) ? ctx.imageSampler : null;
  const pale = p.palePct / 100;
  // Et foto virker som et lyst felt i bunken: der det er lyst, kommer det lite farge inn
  const seen = (x, y) => (img ? Math.max(0, Math.min(1, (pale + (1 - pale) * img.sampleDarkness(x, y) - 0.5) * 1.5 + 0.5)) : 1);
  const cell = Math.max(0.35, Math.min(0.7, Math.min(p.gapMm / 7, p.kind === 'kanoko' ? p.sizeMm / 18 : 1), Math.sqrt(b.w * b.h) / 260));
  const [g] = heightField(b, cell, (x, y) => {
    const [u, v] = [x - mid[0], y - mid[1]];
    const dye = at(mid[0] + u * c + v * s, mid[1] - u * s + v * c);
    if (!img) return dye;
    const k = seen(x, y);
    return Math.max(0, Math.min(1, dye * 0.75 + k * 1.1 - 0.75));
  });
  ctx.progress?.(0.5);

  // Kanten av selve arket er ikke en kant i mønsteret
  const clean = (list) => divide(list, inner, 0.6).yes.filter((pl) => pl.length > 1);
  const n = Math.round(p.edgeLines);
  const main = [];
  const paler = [];
  for (let k = 0; k < n; k++) (k ? paler : main).push(...clean(levelRings(g, k ? 0.5 + (0.45 * k) / n : 0.4, smallest)));

  if (filled(p)) colour(g, 'Kanten av fargen');
  const folds = folded(p) && p.creaseLines ? creases(p.fold, p.sizeMm, b, mid).map((l) => l.map(([x, y]) => [mid[0] + (x - mid[0]) * c - (y - mid[1]) * s, mid[1] + (x - mid[0]) * s + (y - mid[1]) * c])).flatMap((l) => clipPolyline(l, b)).filter((l) => l.length > 1) : [];
  return finish([
    { layerIndex: 0, name: 'Kanten av fargen', color: COLOURS.main, polylines: main },
    { layerIndex: 1, name: 'Svakere farge', color: COLOURS.pale, polylines: paler },
    { layerIndex: 2, name: 'Bretter', color: COLOURS.crease, polylines: folds },
    { layerIndex: 3, name: 'Fyll', color: COLOURS.fill, polylines: fills },
  ]);
}
