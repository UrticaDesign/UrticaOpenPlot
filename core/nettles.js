// core/nettles.js
// Brennesler (slekten Urtica), sporet strek for strek fra gamle tresnitt og trestikk som er fri for opphavsrett.
// Dataene lages av tools/trace_plants.py og ligger i core/plantPlates/. Kildene står i generators/credits.js. DOM-fri.
// Hver tegning hentes først når den velges (core/tracedData.js).

import { tracedSet } from './tracedData.js';
import { tracedDrawing } from './tracedDrawing.js';

export const NETTLES = tracedSet('plantPlates', ['dioicaFuchs', 'urensFuchs', 'urensFitch', 'urensLemaout', 'flowerMale', 'flowerFemale', 'raceme', 'fruit', 'hairs', 'hairTip']);
export const NETTLE_KINDS = Object.keys(NETTLES);

/** Strekene til en brennesletegning: se tracedDrawing(). Ukjent valg gir storneslen hos Fuchs. */
export const nettle = (kind, options) => tracedDrawing(NETTLES[kind] ?? NETTLES.dioicaFuchs, options);
