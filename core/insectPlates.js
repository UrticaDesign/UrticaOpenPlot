// core/insectPlates.js
// Hele insekter og edderkopper sporet strek for strek fra gamle bøker som er fri for opphavsrett (tools/insects/). DOM-fri.
// Pakket som tekst på samme måte som fuglene (core/birdPlates.js). Filen til et dyr hentes først når det velges (core/tracedData.js).

import { region } from './birdPlates.js';
import { tracedData } from './tracedData.js';

export const INSECT_KINDS = ['bombusTerrestris', 'bombusLapidarius', 'bombusSylvarum', 'geotrupes', 'lucanus', 'melolontha', 'cetonia', 'trichius', 'anatis', 'pyrrhocoris', 'libellula', 'araneus', 'salticus', 'eratigena', 'tegenaria'];

const ready = new Map();
/** Dyret slik det er sporet: { w, h, penPx, animal }. */
export function insectPlate(kind) {
  const id = INSECT_KINDS.includes(kind) ? kind : INSECT_KINDS[0];
  if (!ready.has(id)) {
    const raw = tracedData('insects', id);
    ready.set(id, { w: raw.w, h: raw.h, penPx: raw.penPx, animal: region(raw, raw.w, raw.h) });
  }
  return ready.get(id);
}
