// core/birdPlates.js
// Fugler sporet strek for strek fra gamle tresnitt som er fri for opphavsrett (tools/birds/). DOM-fri.
// Dataene har formen core/tracedPlate.js leser: { w, h, penPx, outline, lines, groups, joins, dark } for fuglen, og `ground`
// med det samme for omgivelsene. Alt er pakket som tekst og pakkes ut første gang fuglen tegnes.

import bluetit from './birds/bluetit.js';
import eagleowl from './birds/eagleowl.js';
import greattit from './birds/greattit.js';
import lapwing from './birds/lapwing.js';
import muteswan from './birds/muteswan.js';
import raven from './birds/raven.js';
import robin from './birds/robin.js';
import stockdove from './birds/stockdove.js';
import tufted from './birds/tufted.js';
import woodpigeon from './birds/woodpigeon.js';
import wren from './birds/wren.js';
import { unpackLines } from './tracedPlate.js';

const RAW = { tufted, eagleowl, robin, bluetit, greattit, muteswan, wren, raven, lapwing, woodpigeon, stockdove };
export const BIRD_KINDS = Object.keys(RAW);

const region = (raw, w, h) => {
  const lines = unpackLines(raw.lines);
  const groups = unpackLines(raw.groups).flat().slice(0, lines.length);
  const ends = unpackLines(raw.ends).flat();
  const joins = unpackLines(raw.joins).map((j, i) => [...j, ends[2 * i], ends[2 * i + 1]]);
  return { w, h, lines, groups, joins, dark: raw.dark.map(unpackLines) };
};

const ready = new Map();
/** Fuglen og omgivelsene den er tegnet i: { w, h, penPx, outline, bird, ground }. */
export function birdPlate(kind) {
  const raw = RAW[kind] ?? RAW.tufted;
  if (!ready.has(raw)) ready.set(raw, { w: raw.w, h: raw.h, penPx: raw.penPx, outline: raw.outline, bird: region(raw, raw.w, raw.h), ground: region(raw.ground, raw.w, raw.h) });
  return ready.get(raw);
}
