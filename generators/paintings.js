// generators/paintings.js
// Malerier og veggmalerier i to til fem farger: penselstrøk, skravering eller konturer med lukkede felt. Motivene er
// laget for programmet (core/paintScenes.js), eller fargene leses fra et foto.

import { frame, roughen, splitCells } from '../core/crackNet.js';
import { insideRings } from '../core/fillEngine.js';
import { regionsOf } from '../core/heightField.js';
import { gaussianBlur } from '../core/imageFilters.js';
import { isolines } from '../core/marchingSquares.js';
import { fillFields, isDrawn, isPhoto, isShaped, naturePattern, photoFields } from '../core/naturePattern.js';
import { createNoise } from '../core/noise.js';
import { BORDERS, framesOut, grown, ornamentFrame } from '../core/ornamentFrame.js';
import { boundaryPolylines, brushFill, distanceInside, segmentImage } from '../core/paintSegment.js';
import { bounds, rasterScene, SCENES } from '../core/paintScenes.js';
import { cellAt, photoPlace } from '../core/photoPlace.js';
import { surfaceGrows } from '../core/photoSurface.js';
import { chaikin, resample, simplify } from '../core/polyline.js';
import { createRng } from '../core/prng.js';
import { cutAway } from '../core/woodDetails.js';
import { divide } from '../core/woodFiction.js';

export const PAINTINGS = Object.keys(SCENES);
export const PAINTING_FANTASIES = ['swirl', 'echo', 'mosaic'];
const LABELS = { fjord: 'Fjord med båt og fjell', still: 'Stilleben med mugge og frukt', flowers: 'Blomster i en vase', vine: 'Ranker og stjerner, som i et kirkehvelv', sea: 'Fisk i havet, som på en vegg', tree: 'Tre med fugler', shapes: 'Rene former og farger' };
const FORMS = { swirl: 'Alt virvler', echo: 'Ringer brer seg ut fra motivet', mosaic: 'Bildet blir en mosaikk' };
const FRAMES = { none: 'Ingen', line: 'Enkle linjer', beads: 'Perler', meander: 'Meander', scroll: 'Løpende bølger', leaves: 'Blader', twist: 'Tvunnet snor' };
const stroked = (p) => p.look === 'strokes' || p.look === 'hatch';

export const meta = {
  id: 'paintings',
  name: 'Malerier og veggmalerier',
  category: 'Kultur og håndverk',
  seedless: true, // «Variant av motivet» bestemmer i stedet
  usesImage: isPhoto,
  wholeSheet: surfaceGrows,
  readsRawImage: true,
  maxLayers: 12,
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Fjord i penselstrøk', params: {} },
    { name: 'Veggmaleri med fisk', params: { painting: 'sea', look: 'fields', paintingFill: 'parallel', frame: 'scroll' } },
    { name: 'Kirkehvelv med ranker', params: { painting: 'vine', look: 'fields', paintingFill: 'parallel', agePct: 25 } },
    { name: 'Blomster til fargelegging', params: { painting: 'flowers', look: 'fields' } },
    { name: 'Fantasi: virvlende stilleben', params: { painting: 'still', fantasy: 60 } },
    { name: 'Fantasi: mosaikk', params: { painting: 'tree', look: 'fields', fantasy: 60, fantasyForm: 'mosaic', paintingFill: 'parallel' } },
    { name: 'Eget foto av et maleri', params: { source: 'photo' } },
  ],
  params: [
    { key: 'source', label: 'Bildet kommer fra', type: 'select', options: ['drawn', 'photo'], labels: { drawn: 'Regnes ut', photo: 'Leses fra et foto' }, default: 'drawn', noRandom: true, help: 'Et maleri er vernet til 70 år etter at kunstneren døde. Bruk egne bilder, eller malerier som er fri for vern.' },
    { key: 'painting', label: 'Motiv', type: 'select', options: PAINTINGS, labels: LABELS, default: 'fjord', showIf: isShaped, help: 'Motivene er laget for programmet. Ingen bestemte malerier er tegnet av.' },
    { key: 'look', label: 'Slik er det malt', type: 'select', options: ['strokes', 'hatch', 'fields'], labels: { strokes: 'Penselstrøk', hatch: 'Skravering, én retning for hver farge', fields: 'Konturer og lukkede felt, som på en vegg' }, default: 'strokes', onPick: { fields: { contour: true } }, help: 'I konturer og lukkede felt kan hver farge fylles for seg under «Fyll».' },
    { key: 'colorCount', label: 'Antall farger', type: 'range', min: 2, max: 5, step: 1, default: 4, help: 'Hver farge får sitt eget lag. Tegn den lyseste først.' },
    {
      key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3', '4'],
      labels: { 1: 'Nivå 1: store flater', 2: 'Nivå 2: også mindre flater', 3: 'Nivå 3: også streker inni motivet', 4: 'Nivå 4: alt, med lys og skygge' }, default: '3', noRandom: true,
    },
    { key: 'paintingVariation', label: 'Variant av motivet', type: 'range', min: 1, max: 99, step: 1, default: 1, showIf: isShaped },
    { key: 'fantasy', label: 'Fra virkelighet til fantasi (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, showIf: isShaped },
    { key: 'fantasyForm', label: 'Slags fantasi', type: 'select', options: PAINTING_FANTASIES, labels: FORMS, default: 'swirl', showIf: (p) => isShaped(p) && p.fantasy > 0 },

    { type: 'heading', label: 'Strøk og konturer' },
    { key: 'strokeMm', label: 'Avstand mellom strøkene (mm)', type: 'range', min: 0.4, max: 8, step: 0.1, default: 1.5, showIf: stroked },
    { key: 'strokeLenMm', label: 'Lengste strøk (mm)', type: 'range', min: 3, max: 80, step: 1, default: 16, showIf: stroked },
    { key: 'strokeAngleDeg', label: 'Retning på strøkene (°)', type: 'range', min: -90, max: 90, step: 1, default: 12, showIf: stroked },
    { key: 'paperTone', label: 'Den lyseste fargen er papiret', type: 'checkbox', default: true, help: 'Da tegnes det ingenting i de lyseste flatene.' },
    { key: 'contour', label: 'Tegn konturer', type: 'checkbox', default: true },
    { key: 'naturalPct', label: 'Naturlig variasjon (%)', type: 'range', min: 0, max: 200, step: 5, default: 70, showIf: isShaped },
    { key: 'agePct', label: 'Sprekker og avflassing (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, showIf: isShaped, help: 'Gammel maling får fine sprekker, og biter av den kan ha falt av.' },

    { type: 'heading', label: 'Ramme og størrelse' },
    { key: 'frame', label: 'Border rundt bildet', type: 'select', options: ['none', ...BORDERS], labels: FRAMES, default: 'none', showIf: isDrawn },
    { key: 'frameMm', label: 'Bredde på borden (mm)', type: 'range', min: 3, max: 25, step: 0.5, default: 9, showIf: (p) => (isDrawn(p) && p.frame !== 'none') || p.fiction === 'grow' },
    { key: 'heightPct', label: 'Høyde i forhold til bredden (%)', type: 'range', min: 50, max: 150, step: 1, default: 125, showIf: isDrawn },

    ...photoFields({ heading: 'Lese fargene i fotoet', grow: 'Fiktiv del: border rundt fotoet' }).filter((f) => !['tone', 'area', 'sensitivity', 'finePx', 'minLengthMm'].includes(f.key)).flatMap((f) => (f.label === 'Lese fargene i fotoet' ? [f, { key: 'softenPx', label: 'Utjevning av fotoet', type: 'range', min: 0, max: 6, step: 0.1, default: 1.5, showIf: isPhoto, help: 'Mer utjevning gir større og roligere flater.' }, { key: 'leastMm2', label: 'Minste flate (mm²)', type: 'range', min: 1, max: 200, step: 1, default: 14, showIf: isPhoto }] : [f])),
    ...fillFields('paintingFill'),
  ],
};

/** Laget til en farge. Fargene ligger fra lys til mørk etter konturen. */
const layerOf = (seg, k, p) => 1 + Math.round((k * (Math.round(p.colorCount) - 1)) / Math.max(1, seg.centers.length - 1));

/** Fargene som flater, strøk og lukkede felt. seg: fra segmentImage. */
function paintLayers(out, seg, p, rng, { skipMask = null } = {}) {
  const { W, H, labels, centers } = seg;
  const level = Number(p.detail);
  // Strøkene følger kantene i bildet også et stykke unna dem
  const lum = gaussianBlur(seg.lum, W, H, Math.max(1.5, 2.6 / seg.res)).map((v) => v * 6);
  centers.forEach((c, k) => {
    const layer = layerOf(seg, k, p);
    out.colors[layer] = k === 0 ? '#b9a98c' : c.deep;
    const mask = new Uint8Array(W * H);
    for (let i = 0; i < mask.length; i++) mask[i] = labels[i] === k && !(skipMask && skipMask[i]) ? 1 : 0;
    if (p.paperTone && k === 0) return;
    if (stroked(p)) {
      // De mørke fargene ligger tettest
      const spacing = p.strokeMm * (1 + 0.9 * (1 - k / Math.max(1, centers.length - 1)));
      const lines = brushFill(seg, mask, { spacingMm: spacing, style: p.look === 'hatch' ? 'hatch' : 'flow', angleDeg: p.strokeAngleDeg + (p.look === 'hatch' ? k * 47 : 0), strokeLenMm: p.look === 'hatch' ? 400 : p.strokeLenMm, rng, lumBlur: lum });
      out[`c${layer}`].push(...lines.filter((l) => l.length > 1));
    }
    if (p.paintingFill !== 'none') for (const set of regionsOf(ringsOf(mask, seg, level))) out.cells.push(Object.assign(set, { layer }));
  });
}

/** Omrissene av en maske, jevnet ut. */
function ringsOf(mask, { W, H, res, x0, y0 }, level) {
  const soft = gaussianBlur(Float32Array.from(mask), W, H, 0.8);
  return isolines({ cols: W, rows: H, data: soft, cellMm: res, x0, y0 }, 0.5, { padValue: 0 })
    .filter((r) => r.length > 6 && Math.abs(r.reduce((s, [x, y], i) => s + x * r[(i + 1) % r.length][1] - y * r[(i + 1) % r.length][0], 0) / 2) > [12, 6, 3, 1.5][level - 1])
    .map((r) => simplify(chaikin(r), 0.06));
}

/** Virvler: hvert punkt dreies rundt noen få sentre. back: den andre veien, for å slå opp fargen. */
function swirler(b, f, rng) {
  const m = Math.min(b.w, b.h);
  const list = Array.from({ length: 5 }, (_, i) => {
    const [x, y] = [b.x + b.w * (i === 4 ? 0.5 : 0.3 + 0.4 * ((i % 2) + rng.range(-0.15, 0.15))), b.y + b.h * (i === 4 ? 0.5 : 0.27 + 0.46 * ((i >> 1) + rng.range(-0.15, 0.15)))];
    // Virvlene når ikke kanten av bildet
    return { x, y, r: Math.min(m * 0.46, x - b.x, y - b.y, b.x + b.w - x, b.y + b.h - y), a: f * rng.range(2, 3.4) * (i % 2 ? 1 : -1) };
  });
  const turn = ([x, y], q, s) => {
    const [dx, dy] = [x - q.x, y - q.y];
    const d = Math.hypot(dx, dy) / q.r;
    if (d >= 1) return [x, y];
    const a = s * q.a * (1 - d) ** 2 * (1 + 2 * d);
    return [q.x + dx * Math.cos(a) - dy * Math.sin(a), q.y + dx * Math.sin(a) + dy * Math.cos(a)];
  };
  return { go: (q) => list.reduce((s, c) => turn(s, c, 1), q), back: (q) => list.reduceRight((s, c) => turn(s, c, -1), q) };
}

function make(p, sheet, { alone, avoid = null }) {
  const out = { main: [], c1: [], c2: [], c3: [], c4: [], c5: [], line: [], frame: [], crack: [], cells: [], colors: [] };
  if (avoid) {
    out.frame = framesOut(avoid, sheet, p.frameMm, Math.round(p.paintingVariation));
    return out;
  }
  const seed = Math.round(p.paintingVariation) * 47;
  const rng = createRng(seed);
  const noise = createNoise(seed);
  const natural = p.naturalPct / 100;
  const level = Number(p.detail);
  const f = p.fantasy / 100;
  let b = sheet;
  if (!alone) {
    const edge = p.frame === 'none' ? 0 : p.frameMm;
    const w = Math.min(sheet.w - 2 * edge, (sheet.h - 2 * edge) / (p.heightPct / 100));
    const h = (w * p.heightPct) / 100;
    if (w < 20) return out;
    b = { x: sheet.x + (sheet.w - w) / 2, y: sheet.y + (sheet.h - h) / 2, w, h };
    if (edge) out.frame = ornamentFrame(b, edge, p.frame);
  }
  const inside = (x, y) => x >= b.x && y >= b.y && x <= b.x + b.w && y <= b.y + b.h;
  const shapes = SCENES[p.painting](b, { v: (mid, spread) => mid + spread * natural * rng.range(-1, 1), rng, noise }).filter((s) => s.ring.length > 3);
  const swirl = f > 0 && p.fantasyForm === 'swirl' ? swirler(b, f, createRng(seed + 9)) : null;

  // Bildet males i et rutenett, og deles i farger på samme måte som et foto
  const res = Math.max(0.3, Math.sqrt(b.w * b.h) / 420);
  const depth = level > 3 || (level > 2 && stroked(p)) ? 0.2 : level > 1 && stroked(p) ? 0.1 : 0;
  const { W, H, R, G, B, top } = rasterScene(shapes, b, res, depth);
  const channel = { r: R, g: G, b: B };
  const look = (x, y) => {
    if (swirl) [x, y] = swirl.back([x, y]);
    return Math.max(0, Math.min(H - 1, Math.floor((y - b.y) / res))) * W + Math.max(0, Math.min(W - 1, Math.floor((x - b.x) / res)));
  };
  const seg = segmentImage({ sampleChannel: (x, y, c) => channel[c][look(x, y)] }, b, { resMm: res, colors: Math.round(p.colorCount), blur: 0.6, cleanup: 1, minAreaMm2: [30, 12, 5, 2][level - 1], rng: createRng(seed + 1) });

  if (f > 0 && p.fantasyForm === 'mosaic') {
    // Bitene er små felt med fargen fra midten, og en fuge mellom
    const size = 3 + 6 * f;
    const uneven = roughen({ noise, seed, amount: size * 0.05 * (1 + natural), size: size * 1.5, b });
    for (const { poly } of splitCells(frame(b), { size, uneven: 0.25 + 0.3 * natural, skew: 0.12 + 0.2 * f, rng }).cells) {
      const [cx, cy] = [0, 1].map((k) => poly.reduce((s, q) => s + q[k], 0) / poly.length);
      const k = seg.labels[Math.min(seg.H - 1, Math.max(0, Math.floor((cy - seg.y0) / seg.res))) * seg.W + Math.min(seg.W - 1, Math.max(0, Math.floor((cx - seg.x0) / seg.res)))];
      const layer = layerOf(seg, k, p);
      out.colors[layer] = k === 0 ? '#b9a98c' : seg.centers[k].deep;
      const piece = poly.map(([x, y]) => uneven([cx + (x - cx) * 0.88, cy + (y - cy) * 0.88]));
      const ring = [...piece, piece[0]];
      (k === 0 ? out.main : out[`c${layer}`]).push(ring);
      if (p.paperTone && k === 0) continue;
      if (stroked(p)) for (const t of [0.72, 0.45]) out[`c${layer}`].push(ring.map(([x, y]) => [cx + (x - cx) * t, cy + (y - cy) * t]));
      if (p.paintingFill !== 'none') out.cells.push(Object.assign([ring], { layer }));
    }
    out.main.push([...frame(b), frame(b)[0]]);
  } else {
    let still = null;
    if (f > 0 && p.fantasyForm === 'echo') {
      // Ringene går ut fra omrisset av motivet, og tar plassen til bakgrunnen
      const free = Uint8Array.from({ length: seg.W * seg.H }, (_, i) => (top[look(seg.x0 + ((i % seg.W) + 0.5) * seg.res, seg.y0 + (Math.floor(i / seg.W) + 0.5) * seg.res)] ? 0 : 1));
      const own = Uint8Array.from(free);
      const far = distanceInside(own, seg.W, seg.H).map((v) => v * seg.res);
      // Kanten av bildet skal ikke lage ringer
      const rings = echo(free, seg, Math.max(1.4, p.strokeMm * 1.3), f * Math.min(b.w, b.h) * 0.6, noise);
      out.line.push(...rings.lines);
      still = Uint8Array.from(far, (v, i) => (free[i] && rings.near[i] ? 1 : 0));
    }
    paintLayers(out, seg, p, rng, { skipMask: still });
    if (p.contour) contours(out, shapes, b, level, swirl, inside);
  }
  if (p.agePct > 0) {
    const age = p.agePct / 100;
    const size = 26 - 18 * age;
    const bend = roughen({ noise, seed: seed + 3, amount: size * 0.12, size: size * 1.2, b });
    const net = splitCells(frame(b), { size, uneven: 0.7, skew: 0.35, rng: createRng(seed + 4) }).cuts.map((c) => resample(c.line, 1).map(bend));
    out.crack = divide(net, (x, y) => noise.simplex2(x / 38, y / 38 + 60) < age * 1.5 - 0.35, 0.6).yes;
    const fallen = (x, y) => noise.simplex2(x / 17, y / 17 + 90) + 0.35 * noise.simplex2(x / 4, y / 4 + 20) > 1.25 - 0.85 * age;
    for (const key of ['main', 'c1', 'c2', 'c3', 'c4', 'c5', 'line', 'crack']) out[key] = divide(out[key], fallen, 0.5).no;
  }
  return out;
}

/** Ringer utover fra motivet: { lines, near: rutene ringene dekker }. */
function echo(free, { W, H, res, x0, y0 }, step, reach, noise) {
  // Avstanden til motivet, uten å regne kanten av bildet med
  const d = new Float32Array(W * H);
  const D = Math.SQRT2;
  for (let i = 0; i < d.length; i++) d[i] = free[i] ? 1e6 : 0;
  const pull = (o, n, by) => { if (d[n] + by < d[o]) d[o] = d[n] + by; };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const o = j * W + i; if (i) pull(o, o - 1, 1); if (j) { pull(o, o - W, 1); if (i) pull(o, o - W - 1, D); if (i < W - 1) pull(o, o - W + 1, D); } }
  for (let j = H - 1; j >= 0; j--) for (let i = W - 1; i >= 0; i--) { const o = j * W + i; if (i < W - 1) pull(o, o + 1, 1); if (j < H - 1) { pull(o, o + W, 1); if (i < W - 1) pull(o, o + W + 1, D); if (i) pull(o, o + W - 1, D); } }
  const soft = gaussianBlur(d.map((v, i) => v * res + (v ? 1.2 * noise.simplex2((i % W) * res / 22, Math.floor(i / W) * res / 22) : 0)), W, H, 1.2);
  const lines = [];
  const grid = { cols: W, rows: H, cellMm: res, x0, y0, data: soft };
  for (let t = step, k = 0; t < reach; t += step * (1 + k * 0.05), k++) lines.push(...isolines(grid, t).filter((l) => l.length > 5).map((l) => simplify(chaikin(l), 0.05)));
  return { lines, near: Uint8Array.from(d, (v) => (v * res < reach ? 1 : 0)) };
}

/** Omrissene av flatene, der ikke noe ligger foran, og strekene inni dem. */
function contours(out, shapes, b, level, swirl, inside) {
  const clean = (l) => divide(swirl ? l.map((pl) => simplify(resample(pl, 0.8).map(swirl.go), 0.03)) : l, inside, 0.5).yes;
  shapes.forEach((s, i) => {
    const covers = shapes.slice(i + 1).filter((q) => q.ring !== s.ring).map((q) => ({ ring: q.ring }));
    const main = s.soft ? [] : cutAway([s.ring], covers, 0.6);
    const [x0, y0, x1, y1] = bounds(s.ring);
    const small = Math.max(x1 - x0, y1 - y0) < [12, 6, 0, 0][level - 1];
    if (!small) out.main.push(...clean(main));
    if (level > 2 && s.lines?.length) out.line.push(...clean(cutAway(divide(s.lines, (x, y) => insideRings([s.ring], x, y), 0.4).yes, covers, 0.6)));
  });
  out.main.push([...frame(b), frame(b)[0]]);
}

/** Fargene i et foto. */
function readPainting(p, b, img, { kind, progress }) {
  const share = surfaceGrows(p) ? p.photoPct / 100 : null;
  const place = photoPlace(img, b, share);
  const { width: W, height: H } = img;
  const box = { x: place.x, y: place.y, w: place.w, h: place.h };
  const level = Number(p.detail);
  const grids = { r: img.grids.raw('r'), g: img.grids.raw('g'), b: img.grids.raw('b') };
  const soft = Object.fromEntries(Object.entries(grids).map(([k, g]) => [k, gaussianBlur(g, W, H, Math.max(0.6, (p.softenPx * Math.max(W, H)) / 1000))]));
  const seg = segmentImage({ sampleChannel: (x, y, c) => soft[c][Math.max(0, cellAt(place, W, H, Math.min(place.x + place.w - 1e-3, x), Math.min(place.y + place.h - 1e-3, y)))] }, box, { resMm: Math.max(0.3, Math.sqrt(box.w * box.h) / 420), colors: Math.round(p.colorCount), blur: 0.8, cleanup: [3, 2, 1, 1][level - 1], minAreaMm2: p.leastMm2 * [4, 2, 1, 0.5][level - 1], rng: createRng(3) });
  progress?.(0.4);
  const out = { main: [], c1: [], c2: [], c3: [], c4: [], c5: [], cells: [], colors: [] };
  paintLayers(out, seg, p, createRng(5));
  const edge = [...frame(box), frame(box)[0]];
  if (p.contour) out.main.push(...boundaryPolylines(seg, { smooth: 2, tolMm: 0.05 }).filter((l) => l.length > 2), edge);
  const info = { place: { ...box, flip: place.flip }, culture: kind, clarity: 1, veins: seg.centers.length, cells: out.cells.length || undefined, whole: true, colours: seg.centers.map((c) => c.hex) };
  return { place, W, H, mask: new Uint8Array(W * H).fill(1), main: out.main, side: [], fine: [], rims: [edge], info, cells: [], size: 10, lists: [out.main, out.c1, out.c2, out.c3, out.c4, out.c5, [], [], []], sets: out.cells, colors: out.colors };
}

const NAMES = ['Kontur', 'Farge 1, lysest', 'Farge 2', 'Farge 3', 'Farge 4', 'Farge 5', 'Streker inni', 'Border', 'Sprekker'];
const COLOURS = [undefined, '#b9a98c', '#8d9a7a', '#7c6a55', '#4f5b66', '#2f2f33', '#4a453f', '#6b4a2b', '#8a8378'];
export const generate = naturePattern({
  parts: ['main', 'c1', 'c2', 'c3', 'c4', 'c5', 'line', 'frame', 'crack'].map((key, i) => [key, NAMES[i], COLOURS[i]]),
  photoNames: NAMES, make, read: readPainting, kind: 'painting', fillKey: 'paintingFill', seedKey: 'paintingVariation',
});
