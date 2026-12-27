// generators/oldPlates.js
// «Gamle naturplansjer»: motiver fra naturhistoriske plansjer som er eldre enn opphavsretten, sporet strek for strek
// fra skannene (Urtica 27. des.: «Skal alltid være trofast mot originalen og ikke stilisert»). Ingenting regnes ut:
// hver strek ligger der gravøren eller litografen satte den. Dataene lages av tools/build_plates.py og ligger i
// core/plates/. Et lite bilde av originalen (assets/plates/) kan vises bak tegningen med «🖼 Vis bildet».
// Kildene med lenker står i generators/credits.js og vises under «Om algoritmen».

import amphicoryna from '../core/plates/amphicoryna.js';
import caranx from '../core/plates/caranx.js';
import globigerina from '../core/plates/globigerina.js';
import lagena from '../core/plates/lagena.js';
import limosa from '../core/plates/limosa.js';
import megalops from '../core/plates/megalops.js';
import mugil from '../core/plates/mugil.js';
import sphyraena from '../core/plates/sphyraena.js';

export const DATA = { megalops, caranx, sphyraena, mugil, amphicoryna, globigerina, lagena, limosa };
export const PLATE_MOTIFS = Object.keys(DATA);
/** Bildet av originalen til et motiv, slik det ligger i programmet. */
export const plateImage = (motif) => `assets/plates/${motif}.jpg`;

// Navnet som er gyldig i dag står først (WoRMS og GBIF, slått opp 27. des. 2026), og navnet på plansjen etter (Urtica 27. des.)
const LABELS = {
  megalops: 'Megalops cyprinoides, på plansjen «Clupea cyprinoides» (Bloch, plansje 403)',
  caranx: 'Caranx hippos, på plansjen «Scomber carangus» (Bloch, plansje 340)',
  sphyraena: 'Sphyraena sphyraena, på plansjen «Esox sphyraena» (Bloch, plansje 389)',
  mugil: 'Mugil cephalus, på plansjen «Mugil plumieri» (Bloch, plansje 396)',
  amphicoryna: 'Amphicoryna spinicosta, på plansjen «Nodosaria spinicosta» (Haeckel, tavle 2, fig. 1)',
  globigerina: 'Globigerina bulloides (Haeckel, tavle 2, fig. 10)',
  lagena: 'Lagena interrupta (Haeckel, tavle 2, fig. 18)',
  limosa: 'Limosa lapponica, skjelett, på plansjen «Limosa rufa» (Eyton, bind 2)',
};
// Eldre oppsett fra den første prøven brukte andre navn på motivene
const OLD_NAMES = { fish: 'megalops', nodosaria: 'amphicoryna', forams: 'globigerina' };
// Detaljnivå: hvor lang en gruppe av sammenhengende streker minst må være, i promille av motivets lengste side
const SHORTEST = { 1: 150, 2: 25, 3: 0 };

export const meta = {
  id: 'oldPlates',
  name: 'Gamle naturplansjer',
  category: 'Natur og kultur',
  seedless: true, // ingenting er tilfeldig: tegningen følger plansjen
  fileVariant: 'motif',
  // En serie viser ett motiv i hver kopi, siden ingenting er tilfeldig
  series: () => ['motif', PLATE_MOTIFS],
  maxLayers: 2,
  plateBehind: true, // originalen kan vises bak tegningen med «🖼 Vis bildet» (sketch.js)
  starts: [
    { name: 'Blochs tarpon, alle strekene', params: { detail: '3' } },
    { name: 'Blochs barrakuda', params: { motif: 'sphyraena', detail: '3' } },
    { name: 'Blochs hestemakrell', params: { motif: 'caranx', detail: '2' } },
    { name: 'Amphicoryna fra Haeckels strekark', params: { motif: 'amphicoryna', detail: '3' } },
    { name: 'Globigerina med kalknåler', params: { motif: 'globigerina', detail: '2' } },
    { name: 'Lagena, flasken', params: { motif: 'lagena', detail: '3' } },
    { name: 'Eytons spoveskjelett', params: { motif: 'limosa', detail: '3' } },
  ],
  params: [
    { key: 'motif', label: 'Motiv fra plansjen', type: 'select', options: PLATE_MOTIFS, labels: LABELS, default: 'megalops', help: 'Strekene er sporet fra skannet av originalen, strek for strek. Trykk «🖼 Vis bildet» over arket for å se originalen bak tegningen. Lenke til hele plansjen står under «Om algoritmen».' },
    {
      key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3'],
      labels: { 1: 'Nivå 1: bare strekene som henger sammen i store grupper', 2: 'Nivå 2: også de mindre gruppene', 3: 'Nivå 3: alle strekene fra plansjen' }, default: '2', noRandom: true,
      help: 'Strekene møtes ende mot ende eller ende mot strek, slik som i originalen. Nivået tar bort små, løse grupper av streker, aldri en strek som andre henger i. Nivå 3 trenger en tynn penn og et stort ark.',
    },
    { key: 'plateSizePct', label: 'Størrelse (% av arket)', type: 'range', min: 20, max: 100, step: 1, default: 92 },
    { key: 'plateOutline', label: 'Omriss rundt hele motivet', type: 'checkbox', default: true, showIf: (p) => DATA[p.motif]?.outline.length > 0, help: 'Omrisset følger kanten av det fargelagte motivet på plansjen. Det ligger i sitt eget lag.' },
    { key: 'plateStrokes', label: 'Strekene inni motivet', type: 'checkbox', default: true, showIf: (p) => DATA[p.motif]?.outline.length > 0 && p.plateOutline !== false, help: 'Uten dem tegnes bare omrisset, som en silhuett.' },
  ],
};

/** Oppsett fra den første prøven får motivet som svarer til det gamle navnet. */
export const upgradeParams = (p) => (OLD_NAMES[p.motif] ? { ...p, motif: OLD_NAMES[p.motif] } : p);

const lengths = new Map();
/** Lengden av hver strek, lagt sammen for gruppen den hører til (streker som møtes). Regnet én gang per motiv. */
function groupLengths(motif, d) {
  if (!lengths.has(motif)) {
    const own = d.lines.map((s) => {
      let sum = 0;
      for (let i = 2; i < s.length; i += 2) sum += Math.hypot(s[i] - s[i - 2], s[i + 1] - s[i - 1]);
      return sum;
    });
    const total = [];
    own.forEach((len, i) => { total[d.groups[i]] = (total[d.groups[i]] || 0) + len; });
    lengths.set(motif, own.map((_, i) => total[d.groups[i]]));
  }
  return lengths.get(motif);
}

export function generate({ boundsMm: b, params: p }) {
  const motif = DATA[p.motif] ? p.motif : OLD_NAMES[p.motif] || 'megalops';
  const d = DATA[motif];
  const size = Math.max(0.05, Math.min(1, p.plateSizePct / 100));
  const k = Math.min(b.w / d.w, b.h / d.h) * size; // mm per bildepunkt
  const x0 = b.x + (b.w - d.w * k) / 2, y0 = b.y + (b.h - d.h * k) / 2;
  const place = (s) => {
    const pl = new Array(s.length / 2);
    for (let i = 0; i < pl.length; i++) pl[i] = [x0 + s[2 * i] * k, y0 + s[2 * i + 1] * k];
    return pl;
  };
  const least = ((SHORTEST[p.detail] ?? SHORTEST[2]) / 1000) * Math.max(d.w, d.h);
  // Strekene møtes ende mot ende eller ende mot strek (Urtica 27. des.). Derfor velges hele grupper av streker som
  // henger sammen: ingen ende blir hengende løst fordi streken den møtte, er tatt bort.
  const strokes = d.lines;
  const len = groupLengths(motif, d);
  const hasOutline = p.plateOutline !== false && d.outline.length > 0;
  const lines = hasOutline && p.plateStrokes === false ? [] : strokes.filter((_, i) => len[i] >= least).map(place);
  // Hjørnene av originalbildet på arket (oppe til venstre, oppe til høyre, nede til venstre): plasseringen følger med
  // når designet flyttes og dreies, så bildet kan vises nøyaktig bak strekene
  const plate = { src: plateImage(motif), corners: [[x0, y0], [x0 + d.w * k, y0], [x0, y0 + d.h * k]] };
  const outline = hasOutline ? d.outline.map(place) : [];
  if (!outline.length) return [{ layerIndex: 0, name: 'Streker fra plansjen', color: '#111111', polylines: lines, plate }];
  return [
    { layerIndex: 0, name: 'Omriss', color: '#111111', polylines: outline, plate },
    { layerIndex: 1, name: 'Streker fra plansjen', color: '#111111', polylines: lines },
  ].filter((l) => l.layerIndex === 0 || l.polylines.length);
}
