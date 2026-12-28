// core/wildPlants.js
// Vanlige ville planter, sporet strek for strek fra gamle tresnitt og trestikk som er fri for opphavsrett.
// Dataene lages av tools/trace_plants.py og ligger i core/plantPlates/. Kildene står i generators/credits.js. DOM-fri.

import dulcamaraFitch from './plantPlates/dulcamaraFitch.js';
import nigrumFuchs from './plantPlates/nigrumFuchs.js';
import nigrumFitch from './plantPlates/nigrumFitch.js';
import tussilagoFuchs from './plantPlates/tussilagoFuchs.js';
import thapsusFuchs from './plantPlates/thapsusFuchs.js';
import verbascumNigrumFuchs from './plantPlates/verbascumNigrumFuchs.js';
import sambucusFuchs from './plantPlates/sambucusFuchs.js';
import taraxacumFuchs from './plantPlates/taraxacumFuchs.js';
import plantagoMajorFuchs from './plantPlates/plantagoMajorFuchs.js';
import plantagoLanceolataFuchs from './plantPlates/plantagoLanceolataFuchs.js';
import bellisFuchs from './plantPlates/bellisFuchs.js';
import callunaFuchs from './plantPlates/callunaFuchs.js';
import fragariaFuchs from './plantPlates/fragariaFuchs.js';
import papaverFuchs from './plantPlates/papaverFuchs.js';
import cyanusFuchs from './plantPlates/cyanusFuchs.js';
import { tracedDrawing } from './tracedDrawing.js';

export const WILD_PLANTS = { nigrumFuchs, nigrumFitch, dulcamaraFitch, tussilagoFuchs, thapsusFuchs, verbascumNigrumFuchs, sambucusFuchs, taraxacumFuchs, plantagoMajorFuchs, plantagoLanceolataFuchs, bellisFuchs, callunaFuchs, fragariaFuchs, papaverFuchs, cyanusFuchs };
export const WILD_PLANT_KINDS = Object.keys(WILD_PLANTS);

/** Strekene til en plantetegning: se tracedDrawing(). Ukjent valg gir svartsøtvieren hos Fuchs. */
export const wildPlant = (kind, options) => tracedDrawing(WILD_PLANTS[kind] ?? WILD_PLANTS.nigrumFuchs, options);
