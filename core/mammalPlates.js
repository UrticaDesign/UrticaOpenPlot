// core/mammalPlates.js
// Hele pattedyr sporet strek for strek fra gamle tresnitt som er fri for opphavsrett (tools/mammals/). DOM-fri.
// Samme form som fuglene (core/birdPlates.js): dyret og omgivelsene hver for seg, pakket som tekst. Filen til et dyr hentes
// først når det velges (core/tracedData.js).

import { region } from './birdPlates.js';
import { tracedData } from './tracedData.js';

export const MAMMAL_KINDS = ['fox', 'badger', 'otter', 'hedgehog', 'squirrel', 'hare', 'mhare', 'seal', 'elk', 'reddeer', 'reindeer', 'roedeer'];

const ready = new Map();
/** Dyret og omgivelsene det er tegnet i: { w, h, penPx, outline, animal, ground }. */
export function mammalPlate(kind) {
  const id = MAMMAL_KINDS.includes(kind) ? kind : 'fox';
  if (!ready.has(id)) {
    const raw = tracedData('mammals', id);
    ready.set(id, { w: raw.w, h: raw.h, penPx: raw.penPx, outline: raw.outline, animal: region(raw, raw.w, raw.h), ground: region(raw.ground, raw.w, raw.h) });
  }
  return ready.get(id);
}
