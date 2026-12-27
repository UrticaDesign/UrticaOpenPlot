// generators/oldPlates.js
// «Gamle naturplansjer»: motiver fra naturhistoriske plansjer som er eldre enn opphavsretten, tegnet på nytt som rene
// streker. Hvert motiv har sin egen utregning og sine egne innstillinger (core/haeckelForams.js, core/blochFish.js).
// Prøve (Urtica 27. des.): tre foraminiferer fra Haeckels tavle 2 og fisken på Blochs plansje 403. Originalbildene
// følger ikke med; lenkene til dem står i generators/credits.js og vises under «Om algoritmen».

import { blochFish } from '../core/blochFish.js';
import { globigerina, lagena, nodosaria } from '../core/haeckelForams.js';

export const PLATE_MOTIFS = ['nodosaria', 'globigerina', 'lagena', 'forams', 'fish'];
// Navnet som er gyldig i dag står først (WoRMS, slått opp 27. des. 2026), og navnet på plansjen etter (Urtica 27. des.)
const LABELS = {
  nodosaria: 'Amphicoryna spinicosta, på plansjen «Nodosaria spinicosta» (Haeckel, tavle 2, fig. 1)',
  globigerina: 'Globigerina bulloides (Haeckel, tavle 2, fig. 10)',
  lagena: 'Lagena interrupta (Haeckel, tavle 2, fig. 18)',
  forams: 'De tre foraminiferene på samme ark',
  fish: 'Megalops cyprinoides, på plansjen «Clupea cyprinoides» (Bloch, plansje 403)',
};
const is = (...motifs) => (p) => motifs.includes(p.motif);
const PARTS = [['main', 'Omriss'], ['second', 'Ribber, porer og skjell'], ['third', 'Pigger og finnestråler'], ['fine', 'Fine detaljer']];

export const meta = {
  id: 'oldPlates',
  name: 'Gamle naturplansjer',
  category: 'Natur og kultur',
  seedless: true, // ingenting er tilfeldig: tegningen følger plansjen
  fileVariant: 'motif',
  // En serie viser ett motiv i hver kopi, siden ingenting er tilfeldig
  series: () => ['motif', PLATE_MOTIFS.filter((m) => m !== 'forams')],
  maxLayers: 4,
  starts: [
    { name: 'Amphicoryna med seks kamre', params: {} },
    { name: 'Globigerina med kalknåler', params: { motif: 'globigerina' } },
    { name: 'Lagena, flasken', params: { motif: 'lagena' } },
    { name: 'Blochs tarpon', params: { motif: 'fish' } },
  ],
  params: [
    { key: 'motif', label: 'Motiv fra plansjen', type: 'select', options: PLATE_MOTIFS, labels: LABELS, default: 'nodosaria', help: 'Lenke til originalbildet står under «Om algoritmen». Formene er tegnet på nytt for programmet, og er ikke kopier av plansjen.' },
    {
      key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3'],
      labels: { 1: 'Nivå 1: bare omriss', 2: 'Nivå 2: også ribber, porer, skjell og stråler', 3: 'Nivå 3: også de fineste strekene' }, default: '2', noRandom: true,
      help: 'Nivå 1 passer til tykk tusj. Nivå 3 passer til en tynn penn og stort ark.',
    },
    { key: 'plateSizePct', label: 'Størrelse (% av arket)', type: 'range', min: 20, max: 100, step: 1, default: 92 },

    { type: 'heading', label: 'Foraminiferene', showIf: is('nodosaria', 'globigerina', 'lagena', 'forams') },
    { key: 'nodoChambers', label: 'Kamre på rad i Amphicoryna', type: 'range', min: 2, max: 10, step: 1, default: 6, showIf: is('nodosaria', 'forams'), help: 'Haeckels figur har seks. Dyret bygger et nytt og større kammer når det vokser.' },
    { key: 'plateRibs', label: 'Ribber rundt skallet', type: 'range', min: 8, max: 32, step: 2, default: 16, showIf: is('nodosaria', 'lagena', 'forams'), help: 'Haeckel teller 16 på begge. Halvparten vender mot oss og tegnes.' },
    { key: 'lagenaTeeth', label: 'Tagger på ribbene i Lagena', type: 'checkbox', default: true, showIf: is('lagena', 'forams') },
    { key: 'globChambers', label: 'Kamre i Globigerina', type: 'range', min: 1, max: 5, step: 1, default: 3, showIf: is('globigerina', 'forams') },
    { key: 'globPores', label: 'Porer på det største kammeret', type: 'range', min: 20, max: 200, step: 5, default: 70, showIf: (p) => is('globigerina', 'forams')(p) && p.detail !== '1' },
    { key: 'globSpines', label: 'Kalknåler', type: 'range', min: 0, max: 600, step: 10, default: 220, showIf: is('globigerina', 'forams'), help: 'Det levende dyret har tusenvis. De holder det svevende i havet.' },
    { key: 'globSpinePct', label: 'Lengde på kalknålene (%)', type: 'range', min: 20, max: 300, step: 5, default: 150, showIf: (p) => is('globigerina', 'forams')(p) && p.globSpines > 0 },

    { type: 'heading', label: 'Fisken', showIf: is('fish') },
    { key: 'fishRows', label: 'Rader med skjell fra rygg til buk', type: 'range', min: 5, max: 20, step: 1, default: 11, showIf: (p) => p.motif === 'fish' && p.detail !== '1', help: 'Plansjen har omtrent elleve. Færre rader gir større skjell.' },
    { key: 'fishRayMm', label: 'Avstand mellom finnestrålene (mm, tett ← → glissent)', type: 'range', min: 0.5, max: 5, step: 0.1, default: 1.2, showIf: (p) => p.motif === 'fish' && p.detail !== '1' },
    { key: 'fishLateral', label: 'Sidelinjen langs kroppen', type: 'checkbox', default: true, showIf: (p) => p.motif === 'fish' && p.detail !== '1' },
  ],
};

const boxOf = (lists) => {
  const m = [Infinity, Infinity, -Infinity, -Infinity];
  for (const pl of lists) for (const [x, y] of pl) {
    if (x < m[0]) m[0] = x;
    if (y < m[1]) m[1] = y;
    if (x > m[2]) m[2] = x;
    if (y > m[3]) m[3] = y;
  }
  return m;
};

/** Tegner ett motiv i sine egne enheter. `mmPerUnit` trengs bare av fisken, som har en avstand i millimeter. */
function drawMotif(motif, p, mmPerUnit) {
  const level = Number(p.detail);
  if (motif === 'nodosaria') return nodosaria({ chambers: p.nodoChambers, ribs: p.plateRibs, level });
  if (motif === 'lagena') return lagena({ ribs: p.plateRibs, teeth: p.lagenaTeeth, level });
  if (motif === 'globigerina') return globigerina({ chambers: p.globChambers, pores: p.globPores, spines: p.globSpines, spineLen: p.globSpinePct / 100, level });
  const got = blochFish({ rows: p.fishRows, rayGap: mmPerUnit ? p.fishRayMm / mmPerUnit : 9, level, lateral: p.fishLateral });
  return { main: got.main, ribs: got.scales, spines: got.rays, fine: got.fine };
}

const KEYS = ['main', 'ribs', 'spines', 'fine'];

export function generate({ boundsMm: b, params: p }) {
  const motifs = p.motif === 'forams' ? ['nodosaria', 'globigerina', 'lagena'] : [PLATE_MOTIFS.includes(p.motif) ? p.motif : 'nodosaria'];
  const size = Math.max(0.05, Math.min(1, p.plateSizePct / 100));
  const out = KEYS.map(() => []);
  // Flere motiver står ved siden av hverandre på liggende ark og under hverandre på stående, med like mye luft
  const wide = b.w >= b.h;
  const shares = motifs.length > 1 ? (wide ? [0.22, 0.5, 0.28] : [0.3, 0.42, 0.28]) : [1];
  let used = 0;
  motifs.forEach((motif, i) => {
    const cell = wide ? { x: b.x + b.w * used, y: b.y, w: b.w * shares[i], h: b.h } : { x: b.x, y: b.y + b.h * used, w: b.w, h: b.h * shares[i] };
    used += shares[i];
    // Nodosaria er lang og smal: på stående ark med flere motiver legges den på tvers
    const turn = motifs.length > 1 && !wide && motif === 'nodosaria';
    const fit = (parts) => {
      const all = KEYS.flatMap((k) => parts[k]);
      const box = boxOf(all);
      const [bw, bh] = turn ? [box[3] - box[1], box[2] - box[0]] : [box[2] - box[0], box[3] - box[1]];
      const k = Math.min(cell.w / bw, cell.h / bh) * size * (motifs.length > 1 ? 0.94 : 1);
      return { box, k };
    };
    let parts = drawMotif(motif, p, 0);
    let { box, k } = fit(parts);
    if (motif === 'fish') {
      parts = drawMotif(motif, p, k);
      ({ box, k } = fit(parts));
    }
    const [mx, my] = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
    const [cx, cy] = [cell.x + cell.w / 2, cell.y + cell.h / 2];
    const place = turn ? ([x, y]) => [cx - (y - my) * k, cy + (x - mx) * k] : ([x, y]) => [cx + (x - mx) * k, cy + (y - my) * k];
    KEYS.forEach((key, j) => out[j].push(...parts[key].map((pl) => pl.map(place))));
  });
  return PARTS.map(([, name], i) => ({ layerIndex: i, name, color: '#111111', polylines: out[i] })).filter((l, i) => i === 0 || l.polylines.length);
}
