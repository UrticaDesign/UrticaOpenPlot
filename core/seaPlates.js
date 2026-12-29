// core/seaPlates.js
// Sjøstjerner, krepsdyr, andre havdyr og alger sporet strek for strek fra gamle tresnitt og strektegninger som er fri for opphavsrett
// (Urtica 27. des. 2026: dyr skal tegnes etter en ekte original og ikke være stilisert). Ingenting regnes ut her:
// strekene ligger der blekket ligger i skanningen. Dataene lages av tools/trace_sea_plates.py og ligger i
// core/seaPlates/, pakket som tekst (se unpack). Filen til et motiv hentes først når det velges. DOM-fri.

import { tracedData } from './tracedData.js';

/** Rekkefølgen i menyen: sjøstjerner, slangestjerner og andre pigghuder, andre dyr, krepsdyrene, så algene. */
export const SEA_KINDS = [
  'asterias', 'crossaster', 'astropecten', 'luidia', 'ophiothrix', 'gorgonocephalus', 'antedonYoung', 'echinus', 'thyone',
  'virgularia', 'serpula',
  'cancer', 'liocarcinus', 'corystes', 'hyas', 'macropodia', 'pagurus', 'galathea', 'nephrops', 'pandalus',
  'bryopsis', 'cladophora', 'corallina', 'griffithsia', 'deltalsia', 'laminaria',
];
export const SEA_ALGAE = ['bryopsis', 'cladophora', 'corallina', 'griffithsia', 'deltalsia', 'laminaria'];

// Alfabetet i de pakkede dataene: tegnene 35–126 uten omvendt skråstrek
const CODE = new Int16Array(128).fill(-1);
{
  let n = 0;
  for (let c = 35; c < 127; c++) if (c !== 92) CODE[c] = n++;
}
const BASE = 91;

/**
 * Pakker ut strekene. En strek er start x og y (to tegn hver), så for hvert neste punkt enten to tegn
 * (dx + 45, dy + 45) eller «!» og fire tegn med hele koordinaten. Mellomrom skiller strekene.
 * Enheten er halve bildepunkter i skanningen. Gir flate lister [x, y, x, y, ...].
 */
export function unpack(s) {
  const lines = [];
  let i = 0;
  const two = () => CODE[s.charCodeAt(i++)] * BASE + CODE[s.charCodeAt(i++)];
  while (i < s.length) {
    let x = two(), y = two();
    const l = [x, y];
    while (i < s.length && s.charCodeAt(i) !== 32) {
      if (s.charCodeAt(i) === 33) {
        i++;
        x = two();
        y = two();
      } else {
        x += CODE[s.charCodeAt(i++)] - 45;
        y += CODE[s.charCodeAt(i++)] - 45;
      }
      l.push(x, y);
    }
    i++;
    lines.push(l);
  }
  return lines;
}

const ready = new Map();
/**
 * Strekene til et motiv slik core/tracedPlate.js leser dem: { w, h, pen, lines }. Filen hentes først når motivet
 * velges (core/tracedData.js). Hvilke streker som møtes, og hvor løse ender kan bindes sammen, finner tracedStrokes() selv.
 */
export function seaPlate(kind) {
  const id = SEA_KINDS.includes(kind) ? kind : SEA_KINDS[0];
  if (!ready.has(id)) {
    const raw = tracedData('seaPlates', id);
    ready.set(id, { w: raw.w, h: raw.h, pen: raw.pen, lines: unpack(raw.s) });
  }
  return ready.get(id);
}
