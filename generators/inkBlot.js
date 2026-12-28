// generators/inkBlot.js
// Blekk-klatt: søl, sprut, drypp og brettede klatter som regnes ut, eller en svart-hvitt form fra Krita, Procreate, papir eller
// foto. Klatten kan få omriss, ringer, fyll som følger blekkets dybde og mønster i bakgrunnen, og bli form for andre mønstre.

import { FILL_LABELS, FILL_PATTERNS, fillRings } from '../core/fillEngine.js';
import { hatchRegion } from '../core/hatching.js';
import { levelRings, regionsOf, valueAt } from '../core/heightField.js';
import { BLOTS, addBlot, addDrips, addRead, blotField, distances, inkDepth, readBlot, splashFrom } from '../core/inkBlot.js';
import { longGrain } from '../core/longGrain.js';
import { polygonArea } from '../core/marchingSquares.js';
import { createNoise } from '../core/noise.js';
import { ownFiller } from '../core/ownFill.js';
import { photoPlace } from '../core/photoPlace.js';
import { createRng } from '../core/prng.js';
import { densityPoints, relaxPoints } from '../core/stipple.js';
import { modulateGuide } from '../core/waveModulation.js';
import { divide } from '../core/woodFiction.js';

const read = (p) => p.source === 'photo';
const drawn = (p) => !read(p);
const made = (p) => drawn(p) || p.fiction === 'grow';
const TONES = { toneLines: 'Linjer, flest der blekket er mørkt', toneWave: 'Bølger, størst der blekket er mørkt', toneDots: 'Prikker, tettest der blekket er mørkt' };
const byTone = (p) => p.blotFill in TONES;
const filled = (p) => p.blotFill !== 'none';
const ground = (p) => p.groundFill !== 'none';
const PENS = ['#1c2f4a', '#8a3b4a', '#2f6f73', '#b0803a'];

export const meta = {
  id: 'inkBlot',
  name: 'Blekk-klatt',
  category: 'Pensel og maling',
  seedless: true, // «Variant av klatten» bestemmer i stedet
  usesImage: read,
  readsRawImage: true,
  maxLayers: 10,
  fileVariant: 'blot',
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Dråpe med sprut', params: {} },
    { name: 'Brettet papir', params: { blot: 'fold', sizeMm: 170, blotFill: 'toneWave', blotFillSpacingMm: 1.4 } },
    { name: 'Rennende blekk', params: { blot: 'run', sizeMm: 170, blotFill: 'parallel', blotFillAngleDeg: 90, blotFillSpacingMm: 0.9 } },
    { name: 'Klatt med ringer rundt', params: { blot: 'pool', sizeMm: 90, blotFill: 'none', echoCount: 26, echoMm: 2.6 } },
    { name: 'Hvit klatt i et mønster', params: { blot: 'drop', blotFill: 'none', groundFill: 'wavy', groundMm: 1.8, outline: 'none' } },
    { name: 'Blåst blekk med krøller', params: { blot: 'blown', sizeMm: 200, blotFill: 'concentric', blotFillSpacingMm: 0.7, fantasy: 60 } },
    { name: 'Egen klatt fra bilde', params: { source: 'photo' } },
  ],
  params: [
    { key: 'source', label: 'Klatten kommer fra', type: 'select', options: ['drawn', 'photo'], labels: { drawn: 'Regnes ut', photo: 'Leses fra et bilde: Krita, Procreate, papir eller foto' }, default: 'drawn', noRandom: true },
    {
      key: 'blot', label: 'Slags klatt', type: 'select', options: BLOTS,
      labels: { drop: 'Dråpe som traff papiret', pool: 'Søl: en stor, rolig flekk', throw: 'Kast: sprut i én retning', run: 'Rennende blekk', fold: 'Klekksografi: brettet papir', blown: 'Blåst med sugerør', ring: 'Ringer etter et glass', speckle: 'Fine sprut fra en børste' },
      default: 'drop', showIf: drawn,
    },
    { key: 'sizeMm', label: 'Størrelse (mm)', type: 'range', min: 15, max: 400, step: 1, default: 130, showIf: drawn },
    { key: 'count', label: 'Antall klatter', type: 'range', min: 1, max: 12, step: 1, default: 1, showIf: drawn },
    { key: 'blotVariation', label: 'Variant av klatten', type: 'range', min: 1, max: 99, step: 1, default: 1, showIf: made },
    { key: 'splashPct', label: 'Sprut (%)', type: 'range', min: 0, max: 150, step: 1, default: 70, showIf: made },
    { key: 'drips', label: 'Drypp', type: 'range', min: 0, max: 24, step: 1, default: 0, showIf: made },
    { key: 'dripMm', label: 'Lengde på dryppene (mm)', type: 'range', min: 5, max: 200, step: 1, default: 60, showIf: (p) => made(p) && p.drips > 0 },
    { key: 'fantasy', label: 'Fra virkelighet til fantasi (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, showIf: made, help: 'Armene blir lengre og krøller seg som ranker.' },
    { key: 'roughPct', label: 'Ujevn kant (%)', type: 'range', min: 0, max: 100, step: 1, default: 50, showIf: drawn },
    { key: 'holesPct', label: 'Tørre steder i blekket (%)', type: 'range', min: 0, max: 100, step: 1, default: 25, showIf: drawn },
    { key: 'flyDeg', label: 'Retning på kastet (°)', type: 'range', min: -180, max: 180, step: 1, default: -35, showIf: (p) => drawn(p) && ['throw', 'speckle'].includes(p.blot) },

    { type: 'heading', label: 'Lese klatten i bildet' },
    { key: 'inkIs', label: 'Klatten er', type: 'select', options: ['auto', 'dark', 'light'], labels: { auto: 'Finn det ut av bildet', dark: 'Mørkere enn resten', light: 'Lysere enn resten' }, default: 'auto', showIf: read },
    { key: 'threshold', label: 'Grense mellom blekk og papir', type: 'range', min: 0.05, max: 0.95, step: 0.01, default: 0.5, showIf: read, help: 'Lavere tall tar med svakt blekk. Høyere tall tar bare med det mørkeste.' },
    { key: 'evenPct', label: 'Jevn ut lys og skygge på papiret (%)', type: 'range', min: 0, max: 100, step: 1, default: 100, showIf: read },
    { key: 'smoothMm', label: 'Jevn ut kanten (mm)', type: 'range', min: 0, max: 4, step: 0.05, default: 0.3, showIf: read },
    { key: 'fiction', label: 'Tegningen viser', type: 'select', options: ['none', 'grow'], labels: { none: 'Kun bilde: bare det bildet viser', grow: 'Fiktiv del: sprut og drypp vokser ut av klatten' }, default: 'none', showIf: read, help: 'Det som er lest i bildet, ligger alltid urørt i sine egne lag. Den fiktive delen får sitt eget lag.' },
    { key: 'photoPct', label: 'Størrelse på bildet (%)', type: 'range', min: 15, max: 100, step: 1, default: 65, showIf: (p) => read(p) && p.fiction === 'grow' },

    { type: 'heading', label: 'Klatt og dråper' },
    { key: 'parts', label: 'Ta med', type: 'select', options: ['all', 'main', 'drops'], labels: { all: 'Både klatten og dråpene', main: 'Bare klatten', drops: 'Bare dråpene' }, default: 'all' },
    { key: 'dropMm2', label: 'Regnes som dråpe når den er mindre enn (mm²)', type: 'range', min: 0, max: 400, step: 1, default: 60 },
    { key: 'dustMm2', label: 'Fjern flekker og hull mindre enn (mm²)', type: 'range', min: 0, max: 40, step: 0.1, default: 0.3 },
    { key: 'outline', label: 'Omriss', type: 'select', options: ['line', 'double', 'none'], labels: { line: 'Én linje', double: 'Dobbel linje', none: 'Uten omriss' }, default: 'line' },

    { type: 'heading', label: 'Fyll' },
    { key: 'blotFill', label: 'Fyll i klatten', type: 'select', options: ['none', ...Object.keys(TONES), ...FILL_PATTERNS], labels: { none: 'Ingen', ...TONES, ...FILL_LABELS }, default: 'toneLines', help: 'De tre første følger blekkets dybde. I et bilde leses den av gråtonene.' },
    { key: 'blotFillSpacingMm', label: 'Avstand i fyllet (mm)', type: 'range', min: 0.2, max: 10, step: 0.05, default: 0.7, showIf: filled },
    { key: 'blotFillAngleDeg', label: 'Vinkel på fyllet (°)', type: 'range', min: -90, max: 90, step: 1, default: 35, showIf: filled },
    { key: 'pens', label: 'Penner i fyllet', type: 'range', min: 1, max: 4, step: 1, default: 1, showIf: (p) => p.blotFill === 'toneLines', help: 'Hver penn får sin egen vinkel og sitt eget lag, så fargene blandes på papiret.' },

    { type: 'heading', label: 'Rundt klatten' },
    { key: 'echoCount', label: 'Ringer rundt klatten', type: 'range', min: 0, max: 80, step: 1, default: 0 },
    { key: 'echoMm', label: 'Avstand mellom ringene (mm)', type: 'range', min: 0.6, max: 20, step: 0.1, default: 2.5, showIf: (p) => p.echoCount > 0 },
    { key: 'groundFill', label: 'Mønster i bakgrunnen', type: 'select', options: ['none', ...FILL_PATTERNS], labels: { none: 'Ingen', ...FILL_LABELS }, default: 'none' },
    { key: 'groundMm', label: 'Avstand i bakgrunnen (mm)', type: 'range', min: 0.4, max: 15, step: 0.1, default: 2, showIf: ground },
    { key: 'groundDeg', label: 'Vinkel på bakgrunnen (°)', type: 'range', min: -90, max: 90, step: 1, default: 0, showIf: ground },
    { key: 'airMm', label: 'Luft mellom klatten og bakgrunnen (mm)', type: 'range', min: 0, max: 20, step: 0.1, default: 1, showIf: ground },
    { key: 'cutMm', label: 'Skjærelinje utenfor klatten (mm, 0 = ingen)', type: 'range', min: 0, max: 30, step: 0.5, default: 0, help: 'En hel linje i eget lag, til Silhouette Cameo, laser eller saks.' },
    { key: 'partLayers', label: 'Eget lag for hver del', type: 'checkbox', default: true, advanced: true },
  ],
};

/** Steder til klattene. De store ligger så langt fra hverandre som plassen tillater. */
function places(b, count, r, rng) {
  if (count === 1) return [{ x: b.x + b.w / 2, y: b.y + b.h / 2, r }];
  const out = [];
  for (let i = 0; i < count; i++) {
    const own = r * (i ? rng.range(0.35, 1) : 1);
    let best = null;
    for (let t = 0; t < 30; t++) {
      const q = { x: rng.range(b.x + b.w * 0.12, b.x + b.w * 0.88), y: rng.range(b.y + b.h * 0.1, b.y + b.h * 0.9), r: own };
      const free = Math.min(...out.map((o) => Math.hypot(o.x - q.x, o.y - q.y) / (o.r + own)), 9);
      if (!best || free > best.free) best = { ...q, free };
    }
    out.push(best);
  }
  return out;
}

/** Linjene langs retningen a, bølget etter hvor mørkt blekket er. */
export function waves(b, a, sp, depth) {
  const ds = 0.25;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const mid = [b.x + b.w / 2, b.y + b.h / 2];
  const half = Math.hypot(b.w, b.h) / 2;
  const n = Math.ceil((half * 2) / ds);
  const out = [];
  for (let o = -half; o <= half; o += sp) {
    const xs = Float64Array.from({ length: n }, (_, i) => mid[0] + c * (i * ds - half) - s * o);
    const ys = Float64Array.from({ length: n }, (_, i) => mid[1] + s * (i * ds - half) + c * o);
    const [nx, ny] = [new Float64Array(n).fill(-s), new Float64Array(n).fill(c)];
    out.push(...modulateGuide({ xs, ys, nx, ny }, { ds, sample: (x, y) => depth(x, y) || NaN, ampMin: 0, ampMax: sp * 0.48, fLight: 0.12 / sp, fDark: 0.62 / sp, mode: 'wave', waveShape: 'sine', smoothingMm: 1, minSegmentMm: 0.6 }));
  }
  return out;
}

export function generate(ctx) {
  const p = ctx.params;
  const b = ctx.boundsMm;
  const own = ownFiller(ctx);
  const seed = Math.round(p.blotVariation) * 53;
  const [rng, noise] = [createRng(seed), createNoise(seed)];
  const splash = p.splashPct / 100;
  const fantasy = p.fantasy / 100;
  const g = blotField(b);
  let all = g;
  let grown = null;
  let tones = null;
  let info;

  if (drawn(p)) {
    for (const q of places(b, Math.round(p.count), p.sizeMm / 2, rng)) {
      addBlot(g, p.blot, { ...q, splash, fly: (p.flyDeg * Math.PI) / 180, rough: p.roughPct / 100, holes: p.holesPct / 100, fantasy, rng, noise });
      if (p.drips > 0) addDrips(g, [q.x - q.r * 0.6, q.x + q.r * 0.6], { count: Math.round(p.drips), length: p.dripMm, size: Math.max(0.5, q.r * 0.035), rng });
    }
  } else {
    const img = ctx.imageSampler;
    const grow = p.fiction === 'grow';
    const place = photoPlace(img, b, grow ? p.photoPct / 100 : null);
    const got = readBlot(img.grids.raw('grey'), img.width, img.height, { ink: p.inkIs, threshold: p.threshold, even: p.evenPct / 100 });
    ctx.progress?.(0.3);
    tones = addRead(g, got, place, { smooth: p.smoothMm });
    info = { place: { x: place.x, y: place.y, w: place.w, h: place.h, flip: place.flip }, blot: true, clarity: got.clarity, veins: 0, whole: true };
    if (grow) {
      // Midten og størrelsen av det som er lest
      let [n, sx, sy, x0, x1] = [0, 0, 0, Infinity, -Infinity];
      g.data.forEach((v, i) => {
        if (v >= 0) return;
        const x = g.x0 + (i % g.cols) * g.cellMm;
        n++, (sx += x), (sy += g.y0 + Math.floor(i / g.cols) * g.cellMm), (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x));
      });
      if (n) {
        const r = Math.sqrt((n * g.cellMm ** 2) / Math.PI);
        grown = blotField(b);
        splashFrom(g, grown, { x: sx / n, y: sy / n, r, count: Math.round(34 * splash), long: 0.9, curl: fantasy, rng });
        if (p.drips > 0) addDrips(g, [x0, x1], { count: Math.round(p.drips), length: p.dripMm, size: Math.max(0.5, r * 0.035), rng, to: grown });
        all = { ...g, data: g.data.map((v, i) => Math.min(v, grown.data[i])) };
      }
    }
  }
  ctx.progress?.(0.45);

  // Klatten og dråpene hver for seg. Alt som er mindre enn støvgrensen, blir borte, også hull.
  const area = (r) => Math.abs(polygonArea(r));
  const wanted = (rings) => {
    const main = area(rings[0]) >= p.dropMm2;
    return p.parts === 'all' || (p.parts === 'main') === main;
  };
  const fields = (grid) => regionsOf(levelRings({ ...grid, data: grid.data.map((v) => -v) }, 0, p.dustMm2)).filter(wanted);
  const found = fields(g);
  const whole = grown ? fields(all) : found;
  if (info) info.veins = found.reduce((s, r) => s + (area(r[0]) >= p.dropMm2), 0), info.drops = found.length - info.veins;
  // Bare det som er valgt, får ringer, bakgrunn og fyll
  const keep = p.parts === 'all' && p.dustMm2 <= 0 ? all : onlyThese(all, whole);

  const inner = (x, y) => x > b.x + 0.02 && y > b.y + 0.02 && x < b.x + b.w - 0.02 && y < b.y + b.h - 0.02;
  const clean = (list) => (list.every((pl) => pl.every((q) => inner(...q))) ? list : divide(list, inner, 0.6).yes);
  const needIn = byTone(p) || p.outline === 'double';
  const inside = needIn ? distances(keep, true) : null;
  const main = [];
  const drops = [];
  if (p.outline !== 'none') for (const rings of found) (area(rings[0]) >= p.dropMm2 ? main : drops).push(...rings);
  if (p.outline === 'double') main.push(...levelRings(inside, 0.8, 0.5));
  const fiction = grown && p.outline !== 'none' ? divide(fields(all).flat(), (x, y) => valueAt(g, x, y) > 0.06, 0.4).yes.filter((pl) => pl.length > 2) : [];

  const outside = p.echoCount > 0 || ground(p) || p.cutMm > 0 ? distances(keep) : null;
  /** Grensen d mm utenfor klatten. */
  const around = (d) => levelRings({ ...outside, data: outside.data.map((v) => -v) }, -Math.max(0.05, d), 1);
  const echo = [];
  for (let i = 1; i <= Math.round(p.echoCount); i++) echo.push(...around(i * p.echoMm));
  const reach = p.echoCount > 0 ? Math.round(p.echoCount) * p.echoMm : 0;
  ctx.progress?.(0.6);

  const fills = [[], [], [], []];
  const [sp, angle] = [p.blotFillSpacingMm, (p.blotFillAngleDeg * Math.PI) / 180];
  const pattern = p.blotFill;
  if (byTone(p) && whole.length) {
    const deep = inkDepth(keep, inside, { read: grown ? null : tones, noise, seed: seed % 89 });
    const depth = (x, y) => (valueAt(inside, x, y) > 0.25 ? valueAt(deep, x, y) : 0);
    const pens = pattern === 'toneLines' ? Math.round(p.pens) : 1;
    for (let k = 0; k < pens; k++) {
      const a = angle + (k * Math.PI) / Math.max(2, pens);
      own.fill({
        to: fills[k], layer: p.partLayers ? 3 + k : 0, name: p.partLayers ? (k ? `Fyll ${k + 1}` : 'Fyll') : 'Klatten', color: PENS[p.partLayers ? k : 0], rings: whole.flat(), pattern: 'parallel', spacing: sp, angle: a, special: true,
        draw: () => {
          if (pattern === 'toneWave') return waves(b, a, sp * 1.5, depth);
          if (pattern === 'toneDots') {
            const dots = { ...keep, data: Float32Array.from(deep.data, (v, i) => (inside.data[i] > 0.3 ? v : 0)) };
            const size = Math.min(0.45, sp * 0.4);
            return relaxPoints(dots, densityPoints(dots, sp, seed + 5), 2).map(([x, y]) => Array.from({ length: 7 }, (_, i) => [x + (Math.cos((i / 6) * Math.PI * 2) * size) / 2, y + (Math.sin((i / 6) * Math.PI * 2) * size) / 2]));
          }
          // Fire sett linjer mellom hverandre: ett over hele klatten, og resten bare der blekket er mørkt
          return [0, 2, 1, 3].flatMap((phase, n) => hatchRegion(b, a, sp * 4, (x, y) => depth(x, y) > n * 0.2 + k * 0.13, { sampleMm: 0.3, phase: phase * sp }).map((l) => [l[0], l.at(-1)]));
        },
      });
    }
  } else if (filled(p)) {
    for (const rings of whole) {
      own.fill({
        to: fills[0], layer: p.partLayers ? 3 : 0, name: p.partLayers ? 'Fyll' : 'Klatten', color: PENS[0], rings, pattern, spacing: sp, angle,
        draw: () => pour(rings, pattern, sp, p.blotFillAngleDeg, seed, noise),
      });
    }
  }
  ctx.progress?.(0.8);
  const back = [];
  if (ground(p)) {
    const sheet = [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h], [b.x, b.y]];
    back.push(...pour([sheet, ...around(reach + p.airMm)], p.groundFill, p.groundMm, p.groundDeg, seed + 1, noise));
  }
  // Skjærelinjen går bare utenpå, ikke rundt lommer inne i formen
  const cut = p.cutMm > 0 ? regionsOf(around(reach + p.cutMm)).map((rings) => rings[0]) : [];

  const layers = [
    { layerIndex: 0, name: 'Klatten', color: PENS[0], polylines: clean(main), blot: { rings: found.flat() }, ...(info && { photo: info }) },
    { layerIndex: 1, name: 'Dråper og sprut', color: '#3b5573', polylines: clean(drops) },
    { layerIndex: 2, name: 'Ringer rundt', color: '#6d8aa3', polylines: clean(echo) },
    ...fills.map((polylines, k) => ({ layerIndex: 3 + k, name: k ? `Fyll ${k + 1}` : 'Fyll', color: PENS[k], polylines })),
    { layerIndex: 7, name: 'Bakgrunn', color: '#9a8f80', polylines: back },
    { layerIndex: 8, name: 'Fiktiv del', color: '#1f6f8b', polylines: clean(fiction) },
    { layerIndex: 9, name: 'Skjærelinje', color: '#d0342c', polylines: cut },
  ];
  if (!p.partLayers) return [{ ...layers[0], polylines: layers.filter((l) => l.layerIndex !== 9).flatMap((l) => l.polylines) }, ...layers.filter((l) => l.layerIndex === 9 && l.polylines.length), ...own.guides];
  return [...layers.filter((l, i) => i === 0 || l.polylines.length), ...own.guides];
}

/** Fyller et felt med et av de felles mønstrene. */
function pour(rings, pattern, sp, deg, seed, noise) {
  if (pattern === 'grain') return longGrain(rings, { spacing: sp, angle: (deg * Math.PI) / 180, noise });
  return fillRings(rings, { pattern, spacingMm: sp, angleDeg: deg, waveAmpMm: sp * 0.45, waveLenMm: sp * 4, dotSizeMm: pattern === 'circles' ? sp * 0.6 : Math.min(0.5, sp * 0.35), tileMm: sp * 5 }, createRng(seed), noise);
}

/** Rutenettet med bare de valgte feltene. Hull som er tatt bort, fylles igjen. */
function onlyThese(g, regions) {
  const data = new Float32Array(g.data.length).fill(9);
  for (const rings of regions) {
    // Kryssninger med hver rad av ruter
    const rows = new Map();
    for (const r of rings) for (let i = 0; i < r.length; i++) {
      const [a, c] = [r[i], r[(i + 1) % r.length]];
      // Hjørnene ligger ofte nøyaktig midt i en rute, så radene flyttes bitte litt og telles likt i begge ender
      const row = (y) => Math.ceil((y - g.y0) / g.cellMm - 0.5 + 1e-3);
      for (let j = row(Math.min(a[1], c[1])); j < row(Math.max(a[1], c[1])); j++) {
        const y = g.y0 + (j + 0.499) * g.cellMm;
        if (!rows.has(j)) rows.set(j, []);
        rows.get(j).push(a[0] + ((c[0] - a[0]) * (y - a[1])) / (c[1] - a[1]));
      }
    }
    for (const [j, xs] of rows) {
      if (j < 0 || j >= g.rows) continue;
      xs.sort((a, c) => a - c);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.max(0, Math.ceil((xs[k] - g.x0) / g.cellMm - 0.5)); i < g.cols && g.x0 + (i + 0.5) * g.cellMm <= xs[k + 1]; i++) data[j * g.cols + i] = Math.min(-0.01, g.data[j * g.cols + i]);
    }
  }
  return { ...g, data };
}
