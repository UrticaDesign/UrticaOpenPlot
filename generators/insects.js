// generators/insects.js
// «Insekter og edderkopper»: hele dyr sporet strek for strek fra bøker fra 1800-tallet (Spry og Shuckard, Blackwall, Shuckard, Brehm).
// Ingenting regnes ut og ingenting er tegnet om: hver strek ligger der den er i originalen. Fargen i de håndkolorerte bildene
// er ikke med, bare trykket. Dataene lages av tools/insects/ og ligger i core/insects/.
// Et lite bilde av originalen (assets/plates/) kan vises bak tegningen med «🖼 Vis bildet».

import { INSECT_KINDS, insectPlate } from '../core/insectPlates.js';
import { withLatin } from '../core/latinNames.js';
import { tracedParams, tracedStrokes, joinedTraces, tracedGapMm } from '../core/tracedPlate.js';

/** Bildet av originalen, slik det ligger i programmet. */
export const insectImage = (species) => `assets/plates/insect-${species}.jpg`;

const LABELS = {
  bombusTerrestris: 'Mørk jordhumle',
  bombusLapidarius: 'Steinhumle',
  bombusSylvarum: 'Enghumle',
  geotrupes: 'Engtordivel',
  lucanus: 'Eikehjort',
  melolontha: 'Vanlig oldenborre',
  cetonia: 'Hårgullbasse',
  trichius: 'Humlebille',
  anatis: 'Øyeflekket marihøne',
  pyrrhocoris: 'Ildtege',
  libellula: 'Blåbredlibelle',
  araneus: 'Korsedderkopp',
  salticus: 'Sebrahopper',
  eratigena: 'Stor husedderkopp',
  tegenaria: 'Liten husedderkopp',
};

export const meta = {
  id: 'insects',
  name: 'Hele insekter og edderkopper',
  category: 'Natur og kultur',
  seedless: true, // ingenting er tilfeldig: tegningen følger originalen
  fileVariant: 'species',
  // En serie viser et nytt dyr i hver kopi, siden ingenting er tilfeldig
  series: () => ['species', INSECT_KINDS],
  traced: { folder: 'insects', key: 'species' }, // strekene hentes når dyret velges (core/tracedData.js)
  maxLayers: 3,
  plateBehind: true, // originalen kan vises bak tegningen med «🖼 Vis bildet» (sketch.js)
  starts: [
    { name: 'Mørk jordhumle', params: { species: 'bombusTerrestris' } },
    { name: 'Enghumle', params: { species: 'bombusSylvarum' } },
    { name: 'Eikehjort', params: { species: 'lucanus' } },
    { name: 'Blåbredlibelle', params: { species: 'libellula' } },
    { name: 'Korsedderkopp', params: { species: 'araneus' } },
    { name: 'Stor husedderkopp', params: { species: 'eratigena' } },
  ],
  closeGaps: tracedGapMm,
  params: [
    { key: 'species', label: 'Art', type: 'select', options: INSECT_KINDS, labels: withLatin('insects', LABELS), default: 'bombusTerrestris', help: 'Strekene er sporet fra skannet av originalen, strek for strek. Trykk «🖼 Vis bildet» over arket for å se originalen bak tegningen. Lenke til siden i boken står under «Om algoritmen».' },
    ...tracedParams(),
    { key: 'insectSizePct', label: 'Størrelse (% av arket)', type: 'range', min: 20, max: 100, step: 1, default: 100 },
  ],
};

/** Dyret fyller arket, uten den tomme kanten rundt det i skannet. */
function frameOf({ lines, dark }) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of [...lines, ...dark.flat()]) {
    for (let i = 0; i < s.length; i += 2) {
      x0 = Math.min(x0, s[i]); x1 = Math.max(x1, s[i]);
      y0 = Math.min(y0, s[i + 1]); y1 = Math.max(y1, s[i + 1]);
    }
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

export function generate({ boundsMm: b, params: p }) {
  const species = INSECT_KINDS.includes(p.species) ? p.species : INSECT_KINDS[0];
  const d = insectPlate(species), f = frameOf(d.animal);
  const size = Math.max(0.05, Math.min(1, (p.insectSizePct ?? 100) / 100));
  const k = Math.min(b.w / f.w, b.h / f.h) * size; // mm per bildepunkt
  const x0 = b.x + (b.w - f.w * k) / 2 - f.x * k, y0 = b.y + (b.h - f.h * k) / 2 - f.y * k;
  const place = (s) => {
    const pl = new Array(s.length / 2);
    for (let i = 0; i < pl.length; i++) pl[i] = [x0 + s[2 * i] * k, y0 + s[2 * i + 1] * k];
    return pl;
  };
  const t = tracedStrokes(d.animal, p, k), { lines, joins } = { ...t, ...joinedTraces(p, t.lines, t.joins) };
  // Hjørnene av originalbildet på arket (oppe til venstre, oppe til høyre, nede til venstre), så bildet kan vises bak strekene
  const plate = { src: insectImage(species), corners: [[x0, y0], [x0 + d.w * k, y0], [x0, y0 + d.h * k]] };
  const more = [
    { layerIndex: 1, name: 'Svarte flater', polylines: t.dark.map(place) },
    { layerIndex: 2, name: 'Forbindelser over hull', polylines: joins.map(place) },
  ].filter((l) => l.polylines.length);
  return [{ layerIndex: 0, name: 'Dyret', polylines: lines.map(place), plate }, ...more].map((l) => ({ color: '#111111', ...l }));
}
