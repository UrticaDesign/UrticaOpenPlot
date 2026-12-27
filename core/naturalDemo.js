// core/naturalDemo.js
// Testbilder av stein, vann, barkbillespor, lav, skjell, fjær, skjeletter, marmorert papir, klisterpapir, shibori, ådring, malt marmor og blekk-klatter, regnet ut av programmet selv (ingen foto, ingen kilder å klarere). Fasiten følger med.

import { bark } from './bark.js';
import { beetleTracks } from './beetleTracks.js';
import { paint, strokes } from './cutDemo.js';
import { feather, placeFeather } from './feathers.js';
import { capBelow } from './gills.js';
import { placeMotif } from './motifs.js';
import { marbleMoves, sprinkle } from './combs.js';
import { grainField } from './graining.js';
import { drag, pasteStrokes, wetPaste } from './pastePaper.js';
import { marbleField } from './paintedMarble.js';
import { fillMask } from './leafDemo.js';
import { lichens } from './lichens.js';
import { dropParents, dropRing } from './marbling.js';
import { addBlot, addDrips, blotField } from './inkBlot.js';
import { heightField, levelRings, regionsOf } from './heightField.js';
import { createNoise } from './noise.js';
import { createRng } from './prng.js';
import { layered, marble, pebbles } from './rock.js';
import { placeShell, shell } from './shells.js';
import { urchin } from './seaUrchins.js';
import { dyeing } from './shibori.js';
import { skeleton } from './skeletons.js';
import { succulent } from './succulents.js';
import { drops, reflection } from './water.js';
import { cutAway } from './woodDetails.js';

export const NATURAL_DEMOS = {
  gneiss: { seed: 7, light: [206, 198, 186], dark: [78, 74, 74], grain: 12, draw: (b, o) => layered(b, { band: 11, angle: 0.25, fold: 0.7, level: 2, ...o }), shapes: 'dark' },
  marble: { seed: 5, light: [232, 230, 226], dark: [112, 114, 120], grain: 5, cloud: 0.01, draw: (b, o) => marble(b, { size: 48, width: 4.5, angle: 0.8, level: 2, ...o }), shapes: 'inVeins' },
  pebbles: { seed: 5, light: [72, 66, 60], dark: [168, 162, 152], grain: 9, draw: (b, o) => pebbles(b, { size: 34, marked: 0, level: 2, ...o }), shapes: 'light' },
  drops: { seed: 9, light: [96, 122, 138], dark: [186, 204, 212], grain: 5, draw: (b, o) => drops(b, { count: 3, wave: 13, level: 2, ...o }), shapes: 'rings' },
  posts: { seed: 5, light: [178, 194, 202], dark: [54, 58, 60], grain: 6, draw: (b, o) => reflection(b, { what: 'trees', wave: 16, rough: 0.25, level: 2, ...o }), shapes: 'rings' },
  tracks: { seed: 4, light: [204, 172, 128], dark: [104, 70, 42], grain: 10, draw: (b, o) => tracks(b, 'spruce', o), shapes: 'sets' },
  starTracks: { seed: 6, light: [198, 180, 150], dark: [92, 66, 46], grain: 9, draw: (b, o) => tracks(b, 'star', o), shapes: 'sets' },
  mapLichen: { seed: 8, light: [44, 42, 40], dark: [186, 194, 92], grain: 9, draw: (b, o) => lichen(b, { kind: 'map', size: 46, cover: 0.95, ...o }), shapes: 'sets' },
  leafLichen: { seed: 3, light: [92, 90, 88], dark: [214, 164, 60], ink: [104, 74, 24], inkW: 1.5, grain: 8, draw: (b, o) => lichen(b, { kind: 'leafy', size: 70, cover: 0.9, ...o }), shapes: 'sets' },
  scallop: { seed: 2, light: [66, 78, 84], dark: [228, 200, 172], ink: [142, 92, 66], inkW: 2.2, grain: 5, draw: (b, o) => oneShell(b, 'scallop', o), shapes: 'sets' },
  snail: { seed: 5, light: [58, 66, 58], dark: [222, 206, 170], ink: [110, 78, 50], inkW: 2.2, grain: 5, draw: (b, o) => oneShell(b, 'snail', o), shapes: 'sets' },
  owlFeather: { seed: 4, light: [70, 92, 84], dark: [226, 212, 186], ink: [92, 64, 42], inkW: 2, grain: 5, draw: (b, o) => oneFeather(b, 'tawnyowl', o), shapes: 'sets' },
  peacockFeather: { seed: 3, light: [226, 222, 212], dark: [132, 160, 126], ink: [30, 62, 54], inkW: 2.4, grain: 5, draw: (b, o) => oneFeather(b, 'peacock', o), shapes: 'sets' },
  dinoSkull: { seed: 5, light: [104, 88, 70], dark: [226, 210, 178], ink: [70, 50, 34], inkW: 2.2, grain: 8, draw: (b) => bones(b, 'trex', 'skull'), shapes: 'sets' },
  frogBones: { seed: 6, light: [64, 72, 76], dark: [230, 220, 196], ink: [70, 56, 44], inkW: 1.4, grain: 4, draw: (b) => bones(b, 'frog', 'whole'), shapes: 'sets' },
  urchinTest: { seed: 7, light: [58, 74, 84], dark: [214, 170, 160], ink: [96, 52, 58], inkW: 1.8, grain: 4, draw: (b, q) => oneUrchin(b, 'edible', q), shapes: 'sets' },
  oakBark: { seed: 6, light: [150, 134, 116], dark: [52, 42, 36], grain: 9, draw: (b, q) => barkSpot(b, 'oak', 26, q), shapes: 'sets' },
  pineBark: { seed: 4, light: [64, 44, 36], dark: [190, 128, 94], grain: 8, draw: (b, q) => barkSpot(b, 'pine', 34, q), shapes: 'sets' },
  rosette: { seed: 5, light: [74, 62, 52], dark: [156, 188, 160], ink: [52, 82, 66], inkW: 2.2, grain: 5, draw: (b, q) => onePlant(b, 'echeveria', q), shapes: 'sets' },
  pearCactus: { seed: 5, light: [226, 214, 194], dark: [112, 150, 96], ink: [48, 76, 44], inkW: 2.2, grain: 5, draw: (b, q) => onePlant(b, 'pear', q), shapes: 'sets' },
  capGills: { seed: 4, light: [54, 62, 46], dark: [226, 204, 178], ink: [120, 84, 64], inkW: 1.8, grain: 4, draw: (b, q) => oneCap(b, 'waxcap', q), shapes: 'sets' },
  capRibs: { seed: 7, light: [58, 60, 44], dark: [232, 178, 72], ink: [142, 90, 24], inkW: 2.2, grain: 4, draw: (b, q) => oneCap(b, 'chanterelle', q), shapes: 'sets' },
  sandDollar: { seed: 8, light: [168, 140, 104], dark: [232, 226, 212], ink: [92, 78, 62], inkW: 1.8, grain: 7, draw: (b, q) => oneUrchin(b, 'dollar', q), shapes: 'sets' },
  whiteMarble: { seed: 6, light: [232, 230, 224], dark: [120, 122, 128], ink: [128, 130, 136], inkW: 1.6, grain: 6, draw: (b, q) => veined(b, 'white', q), shapes: 'sets' },
  darkMarble: { seed: 3, light: [40, 38, 38], dark: [206, 168, 92], ink: [198, 160, 88], inkW: 1.8, grain: 6, draw: (b, q) => veined(b, 'blackGold', q), shapes: 'sets' },
  screenBlot: { seed: 5, light: [255, 255, 255], dark: [12, 12, 14], grain: 0, calm: true, draw: (b, q) => inked(b, 'drop', q), shapes: 'sets' },
  paperBlot: { seed: 11, light: [240, 235, 222], dark: [34, 36, 46], grain: 9, tint: 0.5, draw: (b, q) => inked(b, 'run', q), shapes: 'sets' },
  photoBlot: { seed: 8, light: [226, 216, 196], dark: [52, 46, 52], grain: 8, lamp: 0.62, tint: 0.35, draw: (b, q) => inked(b, 'fold', q), shapes: 'sets' },
  paintedPine: { seed: 4, light: [214, 170, 108], dark: [120, 74, 36], ink: [118, 72, 36], inkW: 1.8, grain: 7, draw: (b, q) => painted(b, 'pine', q), shapes: 'sets' },
  paintedOak: { seed: 7, light: [204, 164, 104], dark: [120, 84, 44], ink: [112, 78, 42], inkW: 1.8, grain: 7, draw: (b, q) => painted(b, 'oakFlakes', q), shapes: 'sets' },
  marbledPaper: { seed: 6, light: [236, 224, 200], dark: [46, 70, 104], ink: [150, 60, 50], inkW: 1.2, grain: 6, draw: (b, q) => paper(b, 'nonpareil', q), shapes: 'sets' },
  turkishPaper: { seed: 9, light: [228, 214, 190], dark: [150, 58, 48], ink: [70, 40, 36], inkW: 1.2, grain: 6, draw: (b, q) => paper(b, 'stone', q), shapes: 'sets' },
  foldedCloth: { seed: 5, light: [232, 234, 236], dark: [38, 58, 110], grain: 8, cloud: 0.06, tint: 0.25, draw: (b, q) => cloth(b, { kind: 'itajime', size: 74, gap: 6, clampBy: 'none' }, q), shapes: 'sets' },
  poleCloth: { seed: 12, light: [232, 234, 236], dark: [38, 58, 110], grain: 8, cloud: 0.06, tint: 0.25, draw: (b, q) => cloth(b, { kind: 'arashi', size: 90, gap: 13 }, q), shapes: 'sets' },
  combedPaste: { seed: 3, light: [66, 92, 128], dark: [66, 92, 128], ink: [226, 220, 202], inkW: 5, grain: 6, cloud: 0.06, draw: (b, q) => paste(b, 'waves', q), shapes: 'sets' },
  basketPaste: { seed: 8, light: [150, 70, 56], dark: [150, 70, 56], ink: [236, 222, 196], inkW: 5, grain: 6, cloud: 0.06, draw: (b, q) => paste(b, 'basket', q), shapes: 'sets' },
};

function tracks(b, kind, o) {
  const q = beetleTracks([{ kind, x: b.x + b.w / 2, y: b.y + b.h / 2, size: kind === 'star' ? 82 : 84, angle: 0, arms: kind === 'star' ? 6 : 3 }], { level: 2, density: 0.55, ...o });
  return { main: [...q.mothers, ...q.larvae], sets: q.rings.map((r) => [r]) };
}
function lichen(b, o) {
  const q = lichens(b, { areole: 13, edge: 3.4, fruits: 0, lobe: 13, uneven: 0.4, fantasy: 0, ...o, level: o.kind === 'map' ? 1 : 2 });
  return { main: [...q.main, ...(o.kind === 'map' ? [] : q.parts)], sets: q.cells.length ? q.cells.map((r) => [r]) : q.main.map((r) => [r]) };
}
function oneShell(b, kind, o) {
  const s = shell(kind, { ribs: 0, lines: 7, level: 2, wobble: 0.4, fantasy: 0, ...o });
  const q = placeShell(s, { x: b.x + b.w / 2, y: b.y + b.h / 2, h: Math.min(b.h, b.w / s.width) * 0.84 });
  return { main: q.rim, veins: [...q.ribs, ...q.growth], sets: [q.outline] };
}

function oneFeather(b, kind, o) {
  const loose = kind === 'peacock';
  const q = placeFeather(feather(kind, { size: b.h * 0.86, level: 2, barbMm: loose ? 3.2 : 1.1, natural: 0.4, ...o }), { x: b.x + b.w / 2, y: b.y + b.h / 2, a: 0.25 });
  return { main: [...q.main, ...q.dark, ...q.gleam], veins: loose ? q.barbs : q.down, sets: [[q.ring]] };
}

function barkSpot(b, kind, size, q) {
  const r = bark(b, { kind, size, deep: 0.5, fine: 2, marks: 0, level: 1, natural: 0.5, fantasy: 0, ...q });
  return { main: r.main, sets: r.cells };
}

/** Ett motiv midt i bildet. sets: feltene som farges. */
function centred(b, q, edge, sets) {
  const out = {};
  placeMotif(out, { ...q, sets }, edge, { x: b.x + b.w / 2, y: b.y + b.h / 2, w: b.w * 0.86, h: b.h * 0.86 });
  return out;
}
function onePlant(b, kind, q) {
  const { main, cells } = succulent(kind, { mm: b.h * 0.86, level: 1, tilt: 0, natural: 0.4, size: 1, ribs: 0, swirl: 0, flowers: 0, spineMm: 5, ...q });
  const got = centred(b, { main }, main, cells.map(([ring]) => ring));
  return { ...got, sets: got.sets.map((r) => [r]) };
}
function oneCap(b, kind, q) {
  const { main, gills, short, stem, body } = capBelow(kind, { mm: b.h * 0.86, level: 2, dense: 0.7, natural: 0.4, ...q });
  const got = centred(b, { main, veins: [...gills, ...short, ...stem] }, main, [body.cap]);
  return { ...got, sets: got.sets.map((r) => [r]) };
}

function oneUrchin(b, kind, { rng, noise }) {
  const r = Math.min(b.w, b.h) * 0.41;
  const body = urchin(kind, { mm: r, level: 2, dressed: 'bare', view: 'top', rng, noise }).find((q) => q.body);
  const go = (l) => l.map(([x, y]) => [b.x + b.w / 2 + x * r, b.y + b.h / 2 + y * r]);
  const by = (key) => body.lines.filter(([k]) => k === key).map(([, l]) => go(l));
  return { main: [go(body.ring), ...by('main')], veins: by('knobs'), sets: [[body.ring, ...body.holes].map(go)] };
}

/** En blekk-klatt på papir. */
function inked(b, kind, { rng, noise }) {
  const g = blotField(b);
  addBlot(g, kind, { x: b.x + b.w / 2, y: b.y + b.h / 2, r: b.w * (kind === 'drop' ? 0.33 : 0.44), splash: 0.7, rough: 0.5, holes: 0.3, fantasy: 0, rng, noise });
  if (kind === 'fold') addDrips(g, [b.x + b.w * 0.4, b.x + b.w * 0.6], { count: 2, length: 24, size: 1.6, rng });
  const sets = regionsOf(levelRings({ ...g, data: g.data.map((v) => -v) }, 0, 0.4));
  return { main: sets.flat(), sets };
}

/** En malt marmorplate. */
function veined(b, kind, { rng, noise }) {
  const got = marbleField({ W: b.w, H: b.h, kind, size: 1.3, width: 2.6, angle: 0.9, jag: 0.6, branch: 0.6, rng, noise });
  return { main: [...got.bands, ...got.lines, ...got.fine], sets: got.rings.map((r) => [r]) };
}

/** En ådret plate. */
function painted(b, grain, { rng, noise }) {
  const { groups, marks } = grainField({ W: b.w, H: b.h, grain, line: 3.4, size: 1.6, wild: 0.8, contrast: 0.4, worn: 0.1, rng, noise });
  return { main: [...groups[0], ...(grain === 'pine' ? marks : [])], sets: [] };
}

/** Marmorert papir i to farger. */
function paper(b, pattern, { rng }) {
  const drops = sprinkle(b, { size: 36, colors: 2, cover: 1.7, vary: 0.5, rng });
  const moves = marbleMoves(pattern, b, { gap: 15, deep: 0.7, rng });
  const flow = moves.length ? (q) => moves.reduce((r, f) => f(r), q) : null;
  const rings = drops.map((_, i) => dropRing(drops, i, { flow, fine: 0.1 }));
  const above = drops.map(() => []);
  dropParents(drops).forEach((q, i) => q >= 0 && above[q].push(rings[i]));
  return { main: rings, sets: drops.flatMap((d, i) => (d.color ? [] : [[rings[i], ...above[i]]])) };
}

function bones(b, kind, part) {
  const list = skeleton(kind, { part }).filter((q) => q.ring);
  const all = list.flatMap((q) => q.ring);
  const [xs, ys] = [0, 1].map((i) => all.map((q) => q[i]));
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min(b.w / (x1 - x0), b.h / (y1 - y0)) * 0.86;
  const go = (l) => l.map(([x, y]) => [b.x + b.w / 2 + (x - (x0 + x1) / 2) * k, b.y + b.h / 2 + (y - (y0 + y1) / 2) * k]);
  const front = [];
  const main = [];
  for (const q of list) {
    main.push(...cutAway([q.ring, ...q.holes].map(go), front, 0.3));
    front.push({ ring: go(q.ring) });
  }
  return { main, sets: list.map((q) => [q.ring, ...q.holes].map(go)) };
}

/** Testbilde: { data, width, height, truth: { lines, rings } }, der tallene er piksler. */
function paste(b, pattern, { rng, noise }) {
  const [n, gap] = pattern === 'basket' ? [6, 5.6] : [7, 5.4];
  const wet = wetPaste(b, 0.4);
  const { strokes: drawn } = pasteStrokes(pattern, b, { W: n * gap, wave: pattern === 'basket' ? 4 : 18, long: 84, hand: 0.4, dream: 0, stampMm: 20, rng, noise });
  return { main: drag(wet, drawn, Array.from({ length: n }, (_, i) => (i + 0.5 - n / 2) * gap))(), sets: [] };
}
function cloth(b, o, { rng, noise }) {
  const dye = dyeing(o.kind, b, { ...o, hand: 0.4, mid: [b.x + b.w / 2, b.y + b.h / 2], rng, noise });
  const sets = regionsOf(levelRings(heightField(b, 0.7, dye)[0], 0.5, 4));
  return { main: sets.flat(), sets };
}
export function naturalDemo(kind = 'gneiss', width = 840, height = 840) {
  const o = NATURAL_DEMOS[kind] || NATURAL_DEMOS.gneiss;
  const [W, H] = [width, height];
  const k = W / 200;
  const noise = createNoise(o.seed);
  const got = o.draw({ x: 0, y: 0, w: 200, h: (200 * H) / W }, { rng: createRng(o.seed), noise });
  const big = (list) => list.map((pl) => pl.map(([x, y]) => [x * k, y * k]));
  const lines = big([...got.main, ...(got.veins ?? [])]);
  const sets = got[o.shapes].map(big);
  const on = new Uint8Array(W * H);
  // Hull i et felt slår av igjen det som er fylt
  for (const rings of sets) {
    const own = new Uint8Array(W * H);
    for (const r of rings) fillMask(r, W, H).forEach((v, i) => { if (v) own[i] ^= 1; });
    own.forEach((v, i) => { if (v) on[i] = 1; });
  }
  const thin = kind === 'marble' ? strokes(big([...got.main, ...got.fine]), W, H, 1.1 * (W / 840)) : null;
  const ink = o.ink ? strokes(lines, W, H, o.inkW * (W / 840)) : null;
  return paint(`natural-${kind}`, o, W, H, (p, x, y) => {
    // tint: blekket er ujevnt mørkt. lamp: lyset faller fra øverst til venstre
    const v = Math.max(on[p], thin ? thin[p] * 0.75 : 0) * (o.tint ? 1 - o.tint * (0.5 + 0.5 * noise.simplex2(x / 70, y / 70)) : 1);
    const lamp = o.lamp ? 1 - o.lamp * ((x / W) * 0.6 + (y / H) * 0.4) ** 1.2 : 1;
    const shade = o.calm ? 1 : lamp + 0.08 * noise.simplex2(x / 200, y / 200) + (o.cloud ?? 0.03) * noise.simplex2(x / 12, y / 12);
    return o.light.map((c, i) => {
      const base = c * (1 - v) + o.dark[i] * v;
      return (ink ? base * (1 - ink[p]) + o.ink[i] * ink[p] : base) * shade;
    });
  }, { lines, rings: sets });
}
