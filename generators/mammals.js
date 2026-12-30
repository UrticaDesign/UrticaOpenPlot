// generators/mammals.js
// «Pattedyr»: hele dyr sporet strek for strek fra tresnittene i Thomas Bells «A History of British Quadrupeds» (1874)
// og Brehms «Thierleben» (rein 1877, elg 1891).
// Ingenting regnes ut og ingenting er tegnet om: hver strek ligger der den er i originalen. Dyret og omgivelsene er skilt
// fra hverandre, og fra start tegnes dyret alene på ren bunn. Dataene lages av tools/mammals/ og ligger i core/mammals/.
// Et lite bilde av originalen (assets/plates/) kan vises bak tegningen med «🖼 Vis bildet».

import { MAMMAL_KINDS, mammalPlate } from '../core/mammalPlates.js';
import { withLatin } from '../core/latinNames.js';
import { tracedParams, tracedStrokes, joinedTraces, tracedGapMm } from '../core/tracedPlate.js';

/** Bildet av originalen, slik det ligger i programmet. */
export const mammalImage = (species) => `assets/plates/mammal-${species}.jpg`;

const LABELS = {
  fox: 'Rødrev',
  badger: 'Grevling',
  otter: 'Oter',
  hedgehog: 'Piggsvin',
  squirrel: 'Ekorn',
  hare: 'Sørhare',
  mhare: 'Fjellhare',
  seal: 'Steinkobbe',
  elk: 'Elg',
  reddeer: 'Hjort',
  reindeer: 'Rein',
  roedeer: 'Rådyr',
};

export const meta = {
  id: 'mammals',
  name: 'Pattedyr',
  category: 'Natur og kultur',
  seedless: true, // ingenting er tilfeldig: tegningen følger originalen
  fileVariant: 'species',
  // En serie viser et nytt dyr i hver kopi, siden ingenting er tilfeldig
  series: () => ['species', MAMMAL_KINDS],
  traced: { folder: 'mammals', key: 'species' }, // strekene hentes når dyret velges (core/tracedData.js)
  maxLayers: 5,
  plateBehind: true, // originalen kan vises bak tegningen med «🖼 Vis bildet» (sketch.js)
  starts: [
    { name: 'Rødrev', params: { species: 'fox' } },
    { name: 'Rødrev med omgivelser', params: { species: 'fox', mammalGround: true } },
    { name: 'Elg', params: { species: 'elk' } },
    { name: 'Hjort', params: { species: 'reddeer' } },
    { name: 'Rein', params: { species: 'reindeer' } },
    { name: 'Fjellhare', params: { species: 'mhare' } },
    { name: 'Steinkobbe', params: { species: 'seal' } },
  ],
  closeGaps: tracedGapMm,
  params: [
    { key: 'species', label: 'Art', type: 'select', options: MAMMAL_KINDS, labels: withLatin('mammals', LABELS), default: 'fox', help: 'Strekene er sporet fra skannet av originalen, strek for strek. Trykk «🖼 Vis bildet» over arket for å se originalen bak tegningen. Lenke til siden i boken står under «Om algoritmen».' },
    { key: 'mammalGround', label: 'Omgivelsene i bildet', type: 'checkbox', default: false, help: 'Planter, steiner, bakke og himmel slik de står i originalen. Uten dem tegnes bare dyret, og det fyller arket. Der det bare er omgivelsene som viser hvor dyret slutter, tegnes kanten som en linje. Med omgivelsene blir det mange flere penneløft.' },
    ...tracedParams(),
    { key: 'mammalSizePct', label: 'Størrelse (% av arket)', type: 'range', min: 20, max: 100, step: 1, default: 100 },
  ],
};

/** Utsnittet som skal fylle arket: hele bildet, eller bare dyret når omgivelsene er tatt bort. */
function frameOf(d, whole) {
  if (whole) return { x: 0, y: 0, w: d.w, h: d.h };
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of [...d.outline, ...d.animal.lines, ...d.animal.dark.flat()]) {
    for (let i = 0; i < s.length; i += 2) {
      x0 = Math.min(x0, s[i]); x1 = Math.max(x1, s[i]);
      y0 = Math.min(y0, s[i + 1]); y1 = Math.max(y1, s[i + 1]);
    }
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

export function generate({ boundsMm: b, params: p }) {
  const species = MAMMAL_KINDS.includes(p.species) ? p.species : 'fox';
  const d = mammalPlate(species);
  const withGround = p.mammalGround === true;
  const f = frameOf(d, withGround);
  const size = Math.max(0.05, Math.min(1, (p.mammalSizePct ?? 100) / 100));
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
  const animal = drawn(d.animal);
  const ground = withGround ? drawn(d.ground) : { lines: [], joins: [], dark: [] };
  // Hjørnene av originalbildet på arket (oppe til venstre, oppe til høyre, nede til venstre), så bildet kan vises bak strekene
  const plate = { src: mammalImage(species), corners: [[x0, y0], [x0 + d.w * k, y0], [x0, y0 + d.h * k]] };
  const more = [
    { layerIndex: 1, name: 'Omgivelser', polylines: ground.lines.map(place) },
    { layerIndex: 2, name: 'Svarte flater', polylines: [...animal.dark, ...ground.dark].map(place) },
    { layerIndex: 3, name: 'Forbindelser over hull', polylines: [...animal.joins, ...ground.joins].map(place) },
    { layerIndex: 4, name: 'Omriss', polylines: withGround ? [] : d.outline.map(place) },
  ].filter((l) => l.polylines.length);
  return [{ layerIndex: 0, name: 'Dyret', polylines: animal.lines.map(place), plate }, ...more].map((l) => ({ color: '#111111', ...l }));
}
