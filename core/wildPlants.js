// core/wildPlants.js
// Vanlige ville planter, sporet strek for strek fra gamle tresnitt, trestikk og kobberstikk som er fri for opphavsrett.
// Dataene lages av tools/trace_plants.py og ligger i core/plantPlates/. Kildene står i generators/credits.js. DOM-fri.
// Hver tegning hentes først når den velges (core/tracedData.js).

import { tracedSet } from './tracedData.js';
import { tracedDrawing } from './tracedDrawing.js';

export const WILD_PLANTS = tracedSet('plantPlates', ['nigrumFuchs', 'nigrumFitch', 'dulcamaraFitch', 'tussilagoFuchs', 'thapsusFuchs', 'verbascumNigrumFuchs', 'sambucusFuchs', 'taraxacumFuchs', 'plantagoMajorFuchs', 'plantagoLanceolataFuchs', 'bellisFuchs', 'callunaFuchs', 'fragariaFuchs', 'papaverFuchs', 'cyanusFuchs',
  'rubusChamaemorusFD', 'cornusSuecicaFD', 'vacciniumVitisIdaeaFD', 'geraniumSylvaticumFD', 'parisQuadrifoliaFD', 'vacciniumUliginosumFD', 'epilobiumFD', 'maianthemumFD', 'callaFD', 'veronicaChamaedrysFD', 'irisPseudacorusFD', 'anemoneNemorosaFD', 'rosaCaninaFD', 'lychnisFD', 'leucanthemumLindman', 'vacciniumMyrtillusLindman', 'calthaLindman', 'anemoneNemorosaLindman', 'jacobaeaLindman', 'solidagoLindman', 'viburnumLindman', 'primulaVerisLindman', 'ranunculusAcrisLindman', 'hepaticaLindman', 'trolliusLindman', 'aquilegiaLindman', 'oxalisLindman', 'lotusLindman', 'trifoliumPratenseLindman', 'rubusIdaeusLindman', 'rubusSaxatilisLindman', 'lythrumLindman', 'convallariaLindman', 'nartheciumLindman', 'cypripediumLindman']);
export const WILD_PLANT_KINDS = Object.keys(WILD_PLANTS);

/** Strekene til en plantetegning: se tracedDrawing(). Ukjent valg gir svartsøtvieren hos Fuchs. */
export const wildPlant = (kind, options) => tracedDrawing(WILD_PLANTS[kind] ?? WILD_PLANTS.nigrumFuchs, options);
