// generators/birds.js
// «Fugler»: sporet strek for strek fra tresnittene i William Yarrells «A History of British Birds» (1871–1885).
// Ingenting regnes ut og ingenting er tegnet om: hver strek ligger der den er i originalen. Fuglen og omgivelsene er
// skilt fra hverandre, så fuglen kan tegnes alene. Dataene lages av tools/birds/ og ligger i core/birds/.
// Et lite bilde av originalen (assets/plates/) kan vises bak tegningen med «🖼 Vis bildet».

import { BIRD_KINDS, birdPlate } from '../core/birdPlates.js';
import { withLatin } from '../core/latinNames.js';
import { tracedParams, tracedStrokes, joinedTraces, tracedGapMm } from '../core/tracedPlate.js';

/** Bildet av originalen, slik det ligger i programmet. */
export const birdImage = (species) => `assets/plates/bird-${species}.jpg`;

// Vannfugler og vadere først, så ugle, spett, kråkefugler, duer og småfugler
const LABELS = {
  tufted: 'Toppand',
  mallard: 'Stokkand',
  muteswan: 'Knoppsvane: hode og hals',
  heron: 'Gråhegre',
  gull: 'Fiskemåke',
  oystercatcher: 'Tjeld',
  lapwing: 'Vipe',
  eagleowl: 'Hubro',
  woodpecker: 'Flaggspett',
  magpie: 'Skjære',
  crow: 'Kråke',
  raven: 'Ravn',
  woodpigeon: 'Ringdue',
  stockdove: 'Skogdue',
  blackbird: 'Svarttrost',
  starling: 'Stær',
  robin: 'Rødstrupe',
  wren: 'Gjerdesmett',
  bluetit: 'Blåmeis',
  greattit: 'Kjøttmeis',
  wagtail: 'Linerle',
  swallow: 'Låvesvale',
  sparrow: 'Gråspurv',
  chaffinch: 'Bokfink',
  bullfinch: 'Dompap',
};

export const meta = {
  id: 'birds',
  name: 'Fugler',
  category: 'Natur og kultur',
  seedless: true, // ingenting er tilfeldig: tegningen følger originalen
  fileVariant: 'species',
  // En serie viser en ny fugl i hver kopi, siden ingenting er tilfeldig
  series: () => ['species', BIRD_KINDS],
  motifParams: { birdGround: false }, // som gjentatt motiv er bare fuglen tydelig
  traced: { folder: 'birds', key: 'species' }, // strekene hentes når fuglen velges (core/tracedData.js)
  maxLayers: 5,
  plateBehind: true, // originalen kan vises bak tegningen med «🖼 Vis bildet» (sketch.js)
  starts: [
    { name: 'Toppand', params: { species: 'tufted' } },
    { name: 'Toppand uten omgivelser', params: { species: 'tufted', birdGround: false } },
    { name: 'Hubro', params: { species: 'eagleowl' } },
    { name: 'Rødstrupe', params: { species: 'robin' } },
    { name: 'Gjerdesmett', params: { species: 'wren', birdGround: false } },
    { name: 'Vipe', params: { species: 'lapwing' } },
  ],
  closeGaps: tracedGapMm,
  params: [
    { key: 'species', label: 'Art', type: 'select', options: BIRD_KINDS, labels: withLatin('birds', LABELS), default: 'tufted', help: 'Strekene er sporet fra skannet av originalen, strek for strek. Trykk «🖼 Vis bildet» over arket for å se originalen bak tegningen. Lenke til siden i boken står under «Om algoritmen».' },
    { key: 'birdGround', label: 'Omgivelsene i bildet', type: 'checkbox', default: true, help: 'Grener, vann, gress og bakgrunn slik de står i originalen. Uten dem tegnes bare fuglen, og den fyller arket. Der det bare er omgivelsene som viser hvor fuglen slutter, tegnes kanten som en linje.' },
    ...tracedParams(),
    { key: 'birdSizePct', label: 'Størrelse (% av arket)', type: 'range', min: 20, max: 100, step: 1, default: 100 },
  ],
};

/** Utsnittet som skal fylle arket: hele bildet, eller bare fuglen når omgivelsene er tatt bort. */
function frameOf(d, whole) {
  if (whole) return { x: 0, y: 0, w: d.w, h: d.h };
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of [...d.outline, ...d.bird.lines, ...d.bird.dark.flat()]) {
    for (let i = 0; i < s.length; i += 2) {
      x0 = Math.min(x0, s[i]); x1 = Math.max(x1, s[i]);
      y0 = Math.min(y0, s[i + 1]); y1 = Math.max(y1, s[i + 1]);
    }
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

export function generate({ boundsMm: b, params: p }) {
  const species = BIRD_KINDS.includes(p.species) ? p.species : 'tufted';
  const d = birdPlate(species);
  const withGround = p.birdGround !== false;
  const f = frameOf(d, withGround);
  const size = Math.max(0.05, Math.min(1, (p.birdSizePct ?? 100) / 100));
  const k = Math.min(b.w / f.w, b.h / f.h) * size; // mm per bildepunkt
  const x0 = b.x + (b.w - f.w * k) / 2 - f.x * k, y0 = b.y + (b.h - f.h * k) / 2 - f.y * k;
  const place = (s) => {
    const pl = new Array(s.length / 2);
    for (let i = 0; i < pl.length; i++) pl[i] = [x0 + s[2 * i] * k, y0 + s[2 * i + 1] * k];
    return pl;
  };
  const drawn = (part) => {
    const t = tracedStrokes(part, p, k);
    return { ...t, ...joinedTraces(p, t.lines, t.joins) };
  };
  const bird = drawn(d.bird);
  const ground = withGround ? drawn(d.ground) : { lines: [], joins: [], dark: [] };
  // Hjørnene av originalbildet på arket (oppe til venstre, oppe til høyre, nede til venstre), så bildet kan vises bak strekene
  const plate = { src: birdImage(species), corners: [[x0, y0], [x0 + d.w * k, y0], [x0, y0 + d.h * k]] };
  const more = [
    { layerIndex: 1, name: 'Omgivelser', polylines: ground.lines.map(place) },
    { layerIndex: 2, name: 'Svarte flater', polylines: [...bird.dark, ...ground.dark].map(place) },
    { layerIndex: 3, name: 'Forbindelser over hull', polylines: [...bird.joins, ...ground.joins].map(place) },
    { layerIndex: 4, name: 'Omriss', polylines: withGround ? [] : d.outline.map(place) },
  ].filter((l) => l.polylines.length);
  return [{ layerIndex: 0, name: 'Fuglen', polylines: bird.lines.map(place), plate }, ...more].map((l) => ({ color: '#111111', ...l }));
}
