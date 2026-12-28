// core/nettles.js
// Brennesler (slekten Urtica), sporet strek for strek fra gamle tresnitt og trestikk som er fri for opphavsrett.
// Dataene lages av tools/trace_plants.py og ligger i core/plantPlates/. Kildene står i generators/credits.js. DOM-fri.

import dioicaFuchs from './plantPlates/dioicaFuchs.js';
import urensFuchs from './plantPlates/urensFuchs.js';
import urensFitch from './plantPlates/urensFitch.js';
import urensLemaout from './plantPlates/urensLemaout.js';
import flowerMale from './plantPlates/flowerMale.js';
import flowerFemale from './plantPlates/flowerFemale.js';
import raceme from './plantPlates/raceme.js';
import fruit from './plantPlates/fruit.js';
import hairs from './plantPlates/hairs.js';
import hairTip from './plantPlates/hairTip.js';
import { tracedDrawing } from './tracedDrawing.js';

export const NETTLES = { dioicaFuchs, urensFuchs, urensFitch, urensLemaout, flowerMale, flowerFemale, raceme, fruit, hairs, hairTip };
export const NETTLE_KINDS = Object.keys(NETTLES);

/** Strekene til en brennesletegning: se tracedDrawing(). Ukjent valg gir storneslen hos Fuchs. */
export const nettle = (kind, options) => tracedDrawing(NETTLES[kind] ?? NETTLES.dioicaFuchs, options);
