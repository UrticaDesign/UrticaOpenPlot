// core/skeletonPlates.js
// Skjeletter sporet strek for strek fra gamle plansjer som er fri for opphavsrett. DOM-fri.

import adder from './skeletonPlates/adder.js';
import archaeopteryx from './skeletonPlates/archaeopteryx.js';
import barbel from './skeletonPlates/barbel.js';
import brontosaurus from './skeletonPlates/brontosaurus.js';
import capercaillie from './skeletonPlates/capercaillie.js';
import cat from './skeletonPlates/cat.js';
import cobra from './skeletonPlates/cobra.js';
import compsognathus from './skeletonPlates/compsognathus.js';
import draco from './skeletonPlates/draco.js';
import frog from './skeletonPlates/frog.js';
import haddock from './skeletonPlates/haddock.js';
import hypsilophodon from './skeletonPlates/hypsilophodon.js';
import ichthyosaur from './skeletonPlates/ichthyosaur.js';
import iguanodon from './skeletonPlates/iguanodon.js';
import lynx from './skeletonPlates/lynx.js';
import moonfish from './skeletonPlates/moonfish.js';
import pigeon from './skeletonPlates/pigeon.js';
import scelidosaurus from './skeletonPlates/scelidosaurus.js';
import stegosaurus from './skeletonPlates/stegosaurus.js';
import triceratops from './skeletonPlates/triceratops.js';
import trex from './skeletonPlates/trex.js';

/* Fossilet har omriss rundt hver knokkel (bones) og enkle ribbein (ribs). Kobberstikkene og pennetegningene har streker (main), streker langs ytterkanten (edge),
   ytterkanten som hele ringer (whole), korte kvister med en løs ende (twigs) og flatene mellom dem (cells).
   Litografiene har ett omriss rundt alt som henger sammen, og egne omriss for hver del (cut). */
const PLATES = { archaeopteryx, triceratops, stegosaurus, trex, brontosaurus, iguanodon, compsognathus, scelidosaurus, hypsilophodon, ichthyosaur, capercaillie, pigeon, cat, lynx, cobra, adder, draco, frog, moonfish, barbel, haddock };
/** Litografier med toner har ingen streker å spore. De finnes bare for oppsett fra før, og kan ikke velges lenger. */
export const TONE_KINDS = ['lynx', 'capercaillie'];
export const PLATE_KINDS = Object.keys(PLATES).filter((k) => !TONE_KINDS.includes(k));
const LAYERS = ['bones', 'ribs', 'main', 'edge', 'whole', 'cells', 'inner', 'twigs', 'shade', 'plume', 'stone'];

const points = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i], flat[2 * i + 1]]);
// De 88 tegnene tools/pack.py pakker tallene med: de 44 første avslutter et tall, de andre betyr at det kommer flere siffer
const SIGNS = Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i)).filter((c) => !'\'"\\`$<'.includes(c)).slice(0, 88).join('');
/** Linjene i en pakket tekst. Hvert punkt er lagret som avstanden fra punktet før. */
function unpack(text) {
  const lines = [];
  let [x, y] = [0, 0];
  for (const word of text ? text.split(' ') : []) {
    const line = [];
    let [v, unit, across] = [0, 1, null];
    for (const c of word) {
      const n = SIGNS.indexOf(c);
      v += (n % 44) * unit;
      unit *= 44;
      if (n >= 44) continue;
      const step = v % 2 ? -(v + 1) / 2 : v / 2;
      [v, unit] = [0, 1];
      if (across === null) across = step;
      else {
        line.push([(x += across), (y += step)]);
        across = null;
      }
    }
    lines.push(line);
  }
  return lines;
}
const opened = new Map();
/** Strekene i ett lag av en plansje. Punktene endres aldri, så de pakkes ut én gang. */
function layerOf(kind, key) {
  const raw = PLATES[kind][key];
  if (typeof raw !== 'string') return (raw ?? []).map(points);
  const id = `${kind} ${key}`;
  if (!opened.has(id)) opened.set(id, unpack(raw));
  return [...opened.get(id)];
}
export function insideRing(ring, [x, y]) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if ((ring[i][1] > y) !== (ring[j][1] > y) && x < ((ring[j][0] - ring[i][0]) * (y - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) hit = !hit;
  return hit;
}
/** Om punktet ligger innenfor rammen rundt en flat ring. */
const near = (flat, [x, y]) => {
  const box = frames.get(flat) ?? flat.reduce((b, v, i) => ((b[i % 2] = Math.min(b[i % 2], v)), (b[2 + (i % 2)] = Math.max(b[2 + (i % 2)], v)), b), [Infinity, Infinity, -Infinity, -Infinity]);
  frames.set(flat, box);
  return x > box[0] && x < box[2] && y > box[1] && y < box[3];
};
const frames = new Map();
const middle = (l) => l[l.length >> 1];

/** Småbiter av naboknoklene som ble med i utsnittet: klynger av streker som ligger for seg selv og er under to prosent av tegningen. */
function dropStrays(plate) {
  const items = ['main', 'edge', 'inner', 'twigs', 'shade'].flatMap((key) => plate[key].map((line) => {
    const [xs, ys] = [line.map((q) => q[0]), line.map((q) => q[1])];
    const size = line.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - line[i - 1][0], q[1] - line[i - 1][1]) : 0), 0);
    return { key, line, size, box: [Math.min(...xs) - 8, Math.min(...ys) - 8, Math.max(...xs) + 8, Math.max(...ys) + 8], group: -1 };
  }));
  const sizes = [];
  for (const first of items) {
    if (first.group >= 0) continue;
    const queue = [first];
    first.group = sizes.length;
    let sum = 0;
    while (queue.length) {
      const a = queue.pop();
      sum += a.size;
      for (const b of items) if (b.group < 0 && a.box[0] < b.box[2] && b.box[0] < a.box[2] && a.box[1] < b.box[3] && b.box[1] < a.box[3]) (b.group = first.group), queue.push(b);
    }
    sizes.push(sum);
  }
  const least = sizes.reduce((s, v) => s + v, 0) * 0.02;
  for (const key of ['main', 'edge', 'inner', 'twigs', 'shade']) plate[key] = items.filter((q) => q.key === key && sizes[q.group] >= least).map((q) => q.line);
}

/** Om ytterkanten finnes som hele ringer, så brudd i originalen kan lukkes. */
export const hasWhole = (kind, part = 'whole') => part === 'whole' && !!PLATES[kind]?.whole;

/** Delene plansjen er delt i. */
export const platePartsOf = (kind) => Object.keys(PLATES[kind].cut ?? PLATES[kind].parts);

/** Plansjen som punktlister, hele eller én del. Fjær og stein hører bare til hele skjelettet. Deler som mangler, gir hele skjelettet. */
export function skeletonPlate(kind, part = 'whole') {
  const src = PLATES[kind];
  const all = Object.fromEntries(LAYERS.map((key) => [key, layerOf(kind, key)]));
  if (part === 'whole' || (src.cut && !src.cut[part])) return all;
  const areas = Object.fromEntries(Object.entries(src.parts).map(([key, flat]) => [key, points(flat)]));
  // Det som ikke ligger i en av de andre delene, er ryggvirvler og ribbein
  const within = (a, l) => l.filter((q) => insideRing(a, q)).length > l.length / 2;
  const every = (a, l) => l.every((q) => insideRing(a, q));
  const mine = src.cut
    ? areas[part] ? (l) => every(areas[part], l) : (l) => l.every((q) => !Object.values(areas).some((a) => insideRing(a, q)) && src.cut[part].some((r) => near(r, q)))
    : areas[part] ? (l) => within(areas[part], l) : (l) => !Object.values(areas).some((a) => within(a, l));
  const some = Object.fromEntries(LAYERS.map((key) => [key, key === 'plume' || key === 'stone' || key === 'whole' ? [] : all[key].filter(mine)]));
  if (src.cut) some.bones = src.cut[part].map(points);
  if (some.main.length) dropStrays(some);
  else if (!src.cut) {
    // Streker i steinen rundt utsnittet hører ikke til knoklene i det
    const near = [...some.bones, ...some.ribs].map((l) => [Math.min(...l.map((q) => q[0])) - 6, Math.min(...l.map((q) => q[1])) - 6, Math.max(...l.map((q) => q[0])) + 6, Math.max(...l.map((q) => q[1])) + 6]);
    for (const key of ['inner', 'shade']) some[key] = some[key].filter((l) => l.every(([x, y]) => near.some((c) => x > c[0] && x < c[2] && y > c[1] && y < c[3])));
  }
  return some.bones.length + some.main.length ? some : all;
}

/** Omrissene delt i knokler med hullene sine: [{ ring, holes }] */
export function platesWithHoles(rings) {
  const outer = [];
  for (const ring of rings) {
    // Ringene er sortert med de lengste først, så et hull kommer etter knokkelen sin
    const home = outer.find((o) => insideRing(o.ring, middle(ring)));
    if (home) home.holes.push(ring);
    else outer.push({ ring, holes: [] });
  }
  return outer;
}

/** Flatene mellom strekene i et kobberstikk. En flate inne i en annen er et hull i den og en egen flate. */
export function cellsWithHoles(rings) {
  const cells = rings.map((ring) => ({ ring, holes: [] }));
  rings.forEach((ring, i) => {
    // Den minste flaten rundt er den siste, siden de lengste står først
    const home = cells.slice(0, i).findLast((c) => insideRing(c.ring, middle(ring)));
    if (home) home.holes.push(ring);
  });
  return cells;
}
