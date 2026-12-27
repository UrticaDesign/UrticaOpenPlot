// generators/latticework.js
// Gitterverk og blyglass: rammeverket i smijern, bly, stein eller tråd, og feltene mellom som kan fylles med farge for
// farge. Regnes ut (core/lattice.js), eller leses fra et foto.

import { LATTICES } from '../core/lattice.js';
import { fillFields, isDrawn, isPhoto, isShaped, naturePattern, photoFields, withHoles } from '../core/naturePattern.js';
import { createNoise } from '../core/noise.js';
import { rgbHex } from '../core/paintSegment.js';
import { cellAt } from '../core/photoPlace.js';
import { readSurface, surfaceGrows } from '../core/photoSurface.js';
import { resample, simplify } from '../core/polyline.js';
import { createRng } from '../core/prng.js';
import { flow, formField, formRegions } from '../core/strokeForm.js';
import { divide } from '../core/woodFiction.js';
import { deepen, kmeans, srgbToLab } from './mapFromImage.js';

export const LATTICE_KINDS = Object.keys(LATTICES);
export const LATTICE_FANTASIES = ['swirl', 'grow', 'wave'];
const LABELS = { gate: 'Port i smijern', fence: 'Gjerde med krøller', diamond: 'Blyglass med skrå ruter', flower: 'Blyglass med tulipaner', rose: 'Rosevindu', gothic: 'Spissbuet kirkevindu', star: 'Stjernegitter', lace: 'Blondeduk' };
const FORMS = { swirl: 'Gitteret virvler', grow: 'Gitteret får blader', wave: 'Gitteret bølger' };
const LOOKS = { outline: 'Omriss på begge sider', center: 'Én strek langs midten', solid: 'Mørkt, fylt med tette streker' };

export const meta = {
  id: 'latticework',
  name: 'Gitterverk og blyglass',
  category: 'Kultur og håndverk',
  seedless: true, // «Variant av gitteret» bestemmer i stedet
  usesImage: isPhoto,
  wholeSheet: surfaceGrows,
  readsRawImage: true,
  maxLayers: 12,
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Port i smijern', params: {} },
    { name: 'Rosevindu i farger', params: { lattice: 'rose', latticeFill: 'parallel' } },
    { name: 'Blyglass med tulipaner', params: { lattice: 'flower', latticeFill: 'parallel', barMm: 1.2 } },
    { name: 'Spissbuet kirkevindu', params: { lattice: 'gothic' } },
    { name: 'Blondeduk', params: { lattice: 'lace', barMm: 0.9 } },
    { name: 'Fantasi: port med blader', params: { fantasy: 60, fantasyForm: 'grow' } },
    { name: 'Eget foto av et vindu', params: { source: 'photo' } },
  ],
  params: [
    { key: 'source', label: 'Gitteret kommer fra', type: 'select', options: ['drawn', 'photo'], labels: { drawn: 'Regnes ut', photo: 'Leses fra et foto' }, default: 'drawn', noRandom: true, help: 'Glassmalerier og porter kan være vernet til 70 år etter at kunstneren døde. Eldre arbeider kan brukes fritt.' },
    { key: 'lattice', label: 'Type', type: 'select', options: LATTICE_KINDS, labels: LABELS, default: 'gate', showIf: isShaped },
    { key: 'look', label: 'Rammeverket tegnes som', type: 'select', options: Object.keys(LOOKS), labels: LOOKS, default: 'outline', showIf: isDrawn },
    { key: 'barMm', label: 'Bredde på rammeverket (mm)', type: 'range', min: 0.4, max: 6, step: 0.1, default: 1.6, showIf: isShaped },
    { key: 'sizeMm', label: 'Størrelse på feltene (mm)', type: 'range', min: 8, max: 60, step: 1, default: 22, showIf: isShaped },
    {
      key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3', '4'],
      labels: { 1: 'Nivå 1: bare rammeverket', 2: 'Nivå 2: også nagler og loddepunkter', 3: 'Nivå 3: også glasset i feltene', 4: 'Nivå 4: også bobler og riper' }, default: '2', noRandom: true,
    },
    { key: 'latticeVariation', label: 'Variant av gitteret', type: 'range', min: 1, max: 99, step: 1, default: 1, showIf: isShaped },
    { key: 'fantasy', label: 'Fra virkelighet til fantasi (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, showIf: isShaped },
    { key: 'fantasyForm', label: 'Slags fantasi', type: 'select', options: LATTICE_FANTASIES, labels: FORMS, default: 'swirl', showIf: (p) => isShaped(p) && p.fantasy > 0 },

    { type: 'heading', label: 'Farger, ujevnheter og størrelse' },
    { key: 'glassColors', label: 'Antall farger på glasset', type: 'range', min: 1, max: 5, step: 1, default: 3, help: 'Feltene fordeles på fargene, og hver farge får sitt eget lag når fyll er slått på.' },
    { key: 'clearPct', label: 'Felt uten farge (%)', type: 'range', min: 0, max: 90, step: 1, default: 15, showIf: isShaped },
    { key: 'naturalPct', label: 'Naturlig variasjon (%)', type: 'range', min: 0, max: 200, step: 5, default: 60, showIf: isShaped, help: 'Smidde stenger og støpt bly er aldri helt jevne.' },
    { key: 'heightPct', label: 'Høyde i forhold til bredden (%)', type: 'range', min: 40, max: 160, step: 1, default: 130, showIf: (p) => isDrawn(p) && !['rose', 'lace'].includes(p.lattice) },

    ...photoFields({ heading: 'Lese gitteret i fotoet', tone: 'dark', grow: 'Fiktiv del: gitteret fortsetter utenfor fotoet' }),
    ...fillFields('latticeFill'),
  ],
};

const area = (r) => r.reduce((s, [x, y], i) => s + x * r[(i + 1) % r.length][1] - y * r[(i + 1) % r.length][0], 0) / 2;
const TINTS = [['#b03a2e', '#2f5d8c', '#c9973f', '#3f7a55', '#6d4a86'], ['#2f5d8c', '#c9973f', '#a33b52', '#3f7a55', '#54606b'], ['#3f7a55', '#c0652f', '#2f5d8c', '#b03a2e', '#8a6a3c']];

/** Bøyer hele gitteret. */
function warper(p, b, noise, r) {
  const f = p.fantasy / 100;
  const n = (p.naturalPct / 100) * Math.min(0.5, r * 0.28);
  const [cx, cy, R] = [b.x + b.w / 2, b.y + b.h / 2, Math.hypot(b.w, b.h) / 2];
  const keep = (v, a, c) => Math.max(a + r * 1.6, Math.min(c - r * 1.6, v));
  return ([x, y]) => {
    let [u, w] = [x + n * noise.simplex2(x / 14, y / 14), y + n * noise.simplex2(x / 14 + 50, y / 14)];
    if (f && p.fantasyForm === 'swirl') {
      const d = Math.hypot(u - cx, w - cy) / R;
      const a = f * 2.4 * Math.max(0, 1 - d) ** 1.5;
      [u, w] = [cx + (u - cx) * Math.cos(a) - (w - cy) * Math.sin(a), cy + (u - cx) * Math.sin(a) + (w - cy) * Math.cos(a)];
    }
    if (f && p.fantasyForm === 'wave') {
      const calm = Math.min(1, (u - b.x) / (b.w * 0.2), (b.x + b.w - u) / (b.w * 0.2), (w - b.y) / (b.h * 0.12), (b.y + b.h - w) / (b.h * 0.12));
      const k = f * Math.min(b.w, b.h) * 0.075 * Math.max(0, calm);
      [u, w] = [u + k * Math.sin(w / 15 + noise.simplex2(u / 70, w / 70) * 2), w + k * Math.sin(u / 17 + 2 * noise.simplex2(u / 70, w / 70 + 9))];
    }
    return [keep(u, b.x - r, b.x + b.w + r), keep(w, b.y - r, b.y + b.h + r)];
  };
}

/** Blader og slyngtråder som vokser ut av stengene. */
function sprouts(strokes, f, r, rng, box) {
  const out = [];
  const every = 34 - 22 * f;
  for (const s of strokes) {
    if (s.pts.length < 2) continue;
    const pts = resample(flow(s).map(([x, y]) => [x, y]), 1);
    for (let i = Math.round(rng.range(4, every)); i < pts.length - 3; i += Math.round(every * rng.range(0.6, 1.4))) {
      const a = Math.atan2(pts[i + 2][1] - pts[i][1], pts[i + 2][0] - pts[i][0]) + (rng.random() < 0.5 ? 1 : -1) * rng.range(0.6, 1.2);
      const l = r * rng.range(4, 6.5) * (0.6 + 0.6 * f);
      const at = (t, k) => [pts[i][0] + Math.cos(a) * l * t - Math.sin(a) * l * k, pts[i][1] + Math.sin(a) * l * t + Math.cos(a) * l * k];
      const tip = at(1, 0.1);
      if (tip[0] < box.x || tip[1] < box.y || tip[0] > box.x + box.w || tip[1] > box.y + box.h) continue;
      out.push({ r: [r * 0.3, l * 0.2, l * 0.17, r * 0.08], pts: [at(0, 0), at(0.35, 0.04), at(0.65, 0.09), tip], vein: [at(0.1, 0.01), at(0.45, 0.06), at(0.8, 0.09)] });
    }
  }
  return out;
}

function make(p, sheet, { alone }) {
  const out = { main: [], fine: [], glass: [], c1: [], c2: [], c3: [], c4: [], c5: [], cells: [], colors: [] };
  const seed = Math.round(p.latticeVariation) * 43;
  const rng = createRng(seed);
  const noise = createNoise(seed);
  const natural = p.naturalPct / 100;
  const level = Number(p.detail);
  const r = p.barMm / 2;
  const round = ['rose', 'lace'].includes(p.lattice);
  let b = sheet;
  if (isDrawn(p) && !alone) {
    const tall = round ? 1 : p.heightPct / 100;
    const w = Math.min(sheet.w, sheet.h / tall);
    b = { x: sheet.x + (sheet.w - w) / 2, y: sheet.y + (sheet.h - w * tall) / 2, w, h: w * tall };
  }
  const m = r * 2.4;
  const inner = { x: b.x + m, y: b.y + m, w: b.w - 2 * m, h: b.h - 2 * m };
  if (Math.min(inner.w, inner.h) < 15) return out;
  const bend = warper(p, inner, noise, r);
  let strokes = LATTICES[p.lattice](inner, { r, size: p.sizeMm, v: (mid, spread) => mid + spread * natural * rng.range(-1, 1), rng })
    .map((s) => ({ ...s, pts: s.pts.map(bend) }));
  const leaves = p.fantasy > 0 && p.fantasyForm === 'grow' ? sprouts(strokes, p.fantasy / 100, r, rng, inner) : [];
  strokes = [...strokes, ...leaves];
  const cell = Math.max(0.16, Math.min(0.4, r * 0.42, Math.sqrt(b.w * b.h) / 500));
  const hammer = natural * r * 0.1;
  const g = formField(strokes, { cell, wobble: hammer ? (x, y) => hammer * noise.simplex2(x / 2.6, y / 2.6) : null });
  const regions = formRegions(g, 0, 0.5);
  if (p.look === 'center') out.main.push(...strokes.map((s) => simplify(flow(s).map(([x, y]) => [x, y]), 0.03)).filter((l) => l.length > 1));
  else {
    out.main.push(...regions.flat());
    if (p.look === 'solid') for (let d = 0.35; d < r * 1.8; d += 0.35) out.main.push(...formRegions(g, d, 0.05).flat());
  }
  // Hullene i rammeverket er feltene
  const holes = regions.flatMap(([, ...h]) => h).filter((h) => Math.abs(area(h)) > 2.5);
  const mid = [b.x + b.w / 2, b.y + b.h / 2];
  const tints = TINTS[Math.round(p.latticeVariation) % 3];
  const n = Math.round(p.glassColors);
  tints.forEach((c, i) => { out.colors[3 + i] = c; });
  const dice = (a, c) => { const v = Math.sin(a * 12.9898 + c * 78.233 + seed) * 43758.5453; return v - Math.floor(v); };
  for (const h of holes) {
    const [x, y] = [0, 1].map((k) => h.reduce((s, q) => s + q[k], 0) / h.length);
    // Like felt på hver side av midten får samme farge
    const step = Math.max(3, p.sizeMm * 0.22);
    const key = round ? [Math.round(Math.hypot(x - mid[0], y - mid[1]) / step), Math.round(Math.sqrt(Math.abs(area(h))) / step)] : [Math.round(Math.abs(x - mid[0]) / step), Math.round(y / step)];
    if (dice(key[0] + 0.5, key[1] + 0.25) >= p.clearPct / 100) out.cells.push(Object.assign([h], { layer: 3 + Math.floor(dice(...key) * n) }));
    if (level > 2) glass(out, h, [x, y], level, rng, r);
  }
  if (level > 1) {
    // Nagler og loddepunkter der stengene ender eller møtes
    const seen = [];
    for (const s of strokes) if (!s.vein) for (const q of [s.pts[0], s.pts.at(-1)]) {
      if (seen.some((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) < r * 3)) continue;
      seen.push(q);
      const k = r * 0.45;
      if (k > 0.2) out.fine.push(Array.from({ length: 13 }, (_, i) => [q[0] + Math.cos((i / 12) * Math.PI * 2) * k, q[1] + Math.sin((i / 12) * Math.PI * 2) * k]));
    }
    out.fine.push(...leaves.map((s) => s.vein));
  }
  return out;
}

/** Glasset i et felt: en strek langs kanten, og på nivå 4 bobler og riper. */
function glass(out, h, [x, y], level, rng, r) {
  const size = Math.sqrt(Math.abs(area(h)));
  if (size < 5) return;
  const box = h.reduce((m, q) => [Math.min(m[0], q[0]), Math.min(m[1], q[1]), Math.max(m[2], q[0]), Math.max(m[3], q[1])], [Infinity, Infinity, -Infinity, -Infinity]);
  const lines = [];
  // Gjenskinn: to skrå streker i hvert felt
  const [w, t] = [box[2] - box[0], box[3] - box[1]];
  for (const d of [-0.05, 0.05]) lines.push([[x - w * 0.2 + d * w, y + t * 0.05], [x + w * 0.06 + d * w, y - t * 0.24]]);
  if (level > 3) for (let i = 0; i < Math.min(5, size / 5); i++) {
    const [u, v, k] = [rng.range(box[0], box[2]), rng.range(box[1], box[3]), rng.range(0.25, 0.7)];
    if (i % 2) lines.push([[u, v], [u + rng.range(-3, 3), v + rng.range(-2, 2)]]);
    else lines.push(Array.from({ length: 11 }, (_, j) => [u + Math.cos((j / 10) * Math.PI * 2) * k, v + Math.sin((j / 10) * Math.PI * 2) * k * 1.4]));
  }
  out.glass.push(...inside(lines, h));
}
const inside = (lines, h) => {
  const within = ([x, y]) => {
    let c = false;
    for (let i = 0, j = h.length - 1; i < h.length; j = i++) if ((h[i][1] > y) !== (h[j][1] > y) && x < ((h[j][0] - h[i][0]) * (y - h[i][1])) / (h[j][1] - h[i][1]) + h[i][0]) c = !c;
    return c;
  };
  return divide(lines, (x, y) => within([x, y]), 0.3).yes;
};

/** Linjene er rammeverket, og hvert felt får fargen glasset har i fotoet. */
function readLattice(p, b, img, o) {
  const got = readSurface(p, b, img, o);
  got.info.culture = 'lattice';
  if (!got.cells.length) return got;
  const { W, H, place } = got;
  const ch = ['r', 'g', 'b'].map((c) => img.grids.raw(c));
  const sets = withHoles(got.cells);
  const samples = sets.map(([ring]) => {
    const [cx, cy] = [0, 1].map((k) => ring.reduce((s, q) => s + q[k], 0) / ring.length);
    const sum = [0, 0, 0];
    let n = 0;
    for (const t of [0, 0.25, 0.5]) for (let i = 0; i < ring.length; i += Math.max(1, Math.floor(ring.length / 12))) {
      const c = cellAt(place, W, H, cx + (ring[i][0] - cx) * t, cy + (ring[i][1] - cy) * t);
      if (c < 0) continue;
      ch.forEach((g, k) => { sum[k] += g[c]; });
      n++;
    }
    const rgb = sum.map((v) => v / (n || 1));
    return [...srgbToLab(...rgb), ...rgb];
  });
  const centers = kmeans(samples, Math.min(Math.round(p.glassColors), samples.length), createRng(7)).filter((c) => c.rgb).sort((a, c) => c[0] - a[0]);
  got.colors = [];
  centers.forEach((c, i) => { got.colors[3 + i] = rgbHex(deepen(c.rgb)); });
  sets.forEach((set, i) => {
    const d = centers.map((c) => Math.hypot(c[0] - samples[i][0], c[1] - samples[i][1], c[2] - samples[i][2]));
    set.layer = 3 + d.indexOf(Math.min(...d));
  });
  got.sets = sets;
  got.lists = [[...got.rims, ...got.main], got.side, got.fine, [], [], [], [], []];
  return got;
}

const NAMES = ['Rammeverk', 'Nagler og ledd', 'Glass', 'Farge 1', 'Farge 2', 'Farge 3', 'Farge 4', 'Farge 5'];
const COLOURS = [undefined, '#4a4f57', '#8fa7b3', ...TINTS[0]];
export const generate = naturePattern({
  parts: ['main', 'fine', 'glass', 'c1', 'c2', 'c3', 'c4', 'c5'].map((key, i) => [key, NAMES[i], COLOURS[i]]),
  photoNames: ['Rammeverk', 'Svakere linjer', 'Fine detaljer', ...NAMES.slice(3)],
  make, read: readLattice, kind: 'lattice', fillKey: 'latticeFill', seedKey: 'latticeVariation', minCell: 2,
});
