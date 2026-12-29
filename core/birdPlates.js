// core/birdPlates.js
// Fugler sporet strek for strek fra gamle tresnitt som er fri for opphavsrett (tools/birds/). DOM-fri.
// Dataene har formen core/tracedPlate.js leser: { w, h, penPx, outline, lines, groups, joins, dark } for fuglen, og `ground`
// med det samme for omgivelsene. Alt er pakket som tekst. Filen til en fugl hentes først når den velges (core/tracedData.js).

import { tracedData } from './tracedData.js';
import { unpackLines } from './tracedPlate.js';

export const BIRD_KINDS = [
  'tufted', 'mallard', 'muteswan', 'heron', 'gull', 'oystercatcher', 'lapwing', 'eagleowl', 'woodpecker', 'magpie', 'crow', 'raven', 'woodpigeon', 'stockdove',
  'blackbird', 'starling', 'robin', 'wren', 'bluetit', 'greattit', 'wagtail', 'swallow', 'sparrow', 'chaffinch', 'bullfinch',
];

export const region = (raw, w, h) => {
  const lines = unpackLines(raw.lines);
  const groups = unpackLines(raw.groups).flat().slice(0, lines.length);
  const ends = unpackLines(raw.ends).flat();
  const joins = unpackLines(raw.joins).map((j, i) => [...j, ends[2 * i], ends[2 * i + 1]]);
  return { w, h, lines, groups, joins, dark: raw.dark.map(unpackLines) };
};

const ready = new Map();
/** Fuglen og omgivelsene den er tegnet i: { w, h, penPx, outline, bird, ground }. */
export function birdPlate(kind) {
  const id = BIRD_KINDS.includes(kind) ? kind : 'tufted';
  if (!ready.has(id)) {
    const raw = tracedData('birds', id);
    ready.set(id, { w: raw.w, h: raw.h, penPx: raw.penPx, outline: raw.outline, bird: region(raw, raw.w, raw.h), ground: region(raw.ground, raw.w, raw.h) });
  }
  return ready.get(id);
}
