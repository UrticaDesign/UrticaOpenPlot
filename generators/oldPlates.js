// generators/oldPlates.js
// «Gamle naturplansjer»: motiver fra naturhistoriske plansjer som er eldre enn opphavsretten, sporet strek for strek
// fra skannene (Urtica 27. des.: «Skal alltid være trofast mot originalen og ikke stilisert»). Ingenting regnes ut:
// hver strek ligger der gravøren eller litografen satte den. Dataene lages av tools/build_plates.py og ligger i
// core/plates/. Et lite bilde av originalen (assets/plates/) kan vises bak tegningen med «🖼 Vis bildet».
// Kildene med lenker står i generators/credits.js og vises under «Om algoritmen».

import { groupLengths, pickJoins, shadeLines } from '../core/tracedPlate.js';

// Urtica 27. des. 21:55 UTC om skyggene: «Nei, de er ikke håndtegnet, de er fortsatt stiliserte». Skyggelaget tilbys
// ikke før en skygge er god nok ved siden av originalen. Koden og tonen i plansjedataene står, så et nytt forsøk kan prøves.
export const SHADOWS_OFFERED = false;
import amphicoryna from '../core/plates/amphicoryna.js';
import caranx from '../core/plates/caranx.js';
import globigerina from '../core/plates/globigerina.js';
import lagena from '../core/plates/lagena.js';
import limosa from '../core/plates/limosa.js';
import megalops from '../core/plates/megalops.js';
import mugil from '../core/plates/mugil.js';
import sphyraena from '../core/plates/sphyraena.js';
import eucyrtidium from '../core/plates/eucyrtidium.js';
import eucecryphalus from '../core/plates/eucecryphalus.js';
import eucecryphalusTop from '../core/plates/eucecryphalusTop.js';
import rhaphidococcus from '../core/plates/rhaphidococcus.js';
import cladococcus from '../core/plates/cladococcus.js';
import surirella from '../core/plates/surirella.js';
import asterolampra from '../core/plates/asterolampra.js';
import astroschema from '../core/plates/astroschema.js';
import theopilium from '../core/plates/theopilium.js';
import theopiliumTop from '../core/plates/theopiliumTop.js';

export const DATA = { megalops, caranx, sphyraena, mugil, amphicoryna, globigerina, lagena, theopilium, theopiliumTop, eucyrtidium, eucecryphalus, eucecryphalusTop, rhaphidococcus, cladococcus, surirella, asterolampra, astroschema, limosa };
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
  theopilium: 'Theopilium cranoides, på plansjen «Eucyrtidium cranoides» (Haeckel 1862, tavle VII, fig. 2)',
  theopiliumTop: 'Theopilium cranoides sett ovenfra, på plansjen «Eucyrtidium cranoides» (Haeckel 1862, tavle VII, fig. 3)',
  eucyrtidium: 'Eucyrtidium carinatum, navnet på plansjen (Haeckel 1862, tavle VII, fig. 4)',
  eucecryphalus: 'Eucecryphalus gegenbauri (Haeckel 1862, tavle V, fig. 13)',
  eucecryphalusTop: 'Eucecryphalus gegenbauri sett ovenfra (Haeckel 1862, tavle V, fig. 14)',
  rhaphidococcus: 'Rhaphidococcus simplex, navnet på plansjen (Haeckel 1862, tavle XIII, fig. 5)',
  cladococcus: 'Cladococcus bifurcus, navnet på plansjen (Haeckel 1862, tavle XIII, fig. 7)',
  surirella: 'Surirella macraeana, kiselalge (Haeckel, «Kunstformen der Natur», tavle 4, fig. 14)',
  asterolampra: 'Asterolampra eximia, kiselalge (Haeckel, «Kunstformen der Natur», tavle 4, fig. 16)',
  astroschema: 'Asteroschema brachiatum, slangestjerne, på plansjen «Astroschema brachiatum» (Haeckel, «Kunstformen der Natur», tavle 10, fig. 4)',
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
  maxLayers: 4,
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
    { key: 'motif', label: 'Motiv fra plansjen', type: 'select', options: PLATE_MOTIFS, labels: LABELS, default: 'megalops', help: 'Strekene er sporet fra skannet av originalen, strek for strek. Trykk «🖼 Vis bildet» over arket for å se originalen bak tegningen. Lenke til hele plansjen står under «Om algoritmen». Et håndtegnet preg velges under «Håndtegnet uttrykk» lenger ned i panelet. Det er av fra start, så tegningen følger originalen.' },
    {
      key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3'],
      labels: { 1: 'Nivå 1: bare strekene som henger sammen i store grupper', 2: 'Nivå 2: også de mindre gruppene', 3: 'Nivå 3: alle strekene fra plansjen' }, default: '2', noRandom: true,
      help: 'Strekene møtes ende mot ende eller ende mot strek, slik som i originalen. Nivået tar bort små, løse grupper av streker, aldri en strek som andre henger i. Nivå 3 trenger en tynn penn og et stort ark.',
    },
    { key: 'plateSizePct', label: 'Størrelse (% av arket)', type: 'range', min: 20, max: 100, step: 1, default: 92 },
    {
      key: 'plateJoin', label: 'Hull mellom streker', type: 'select', options: ['scan', 'ink', 'near', 'whole'], default: 'ink',
      labels: { scan: 'Som i skannet: ingen hull lukkes', ink: 'Lukk der skannet viser blekk i hullet', near: 'Lukk også der en ende peker mot en strek like ved', whole: 'Sammenhengende linjer: helt omriss og hele ringer' },
      help: 'Gamle trykk har små brudd i strekene. Det midterste valget lukker bare brudd der skannet viser svakt blekk, så det er tryggest mot originalen. Det siste valget gjetter mer. Forbindelsene ligger i sitt eget lag med egen farge, så de kan sammenlignes med originalen bak.',
    },
    { key: 'plateJoinMm', label: 'Største hull som lukkes (mm, små ← → store)', type: 'range', min: 0.2, max: 8, step: 0.1, default: 1, showIf: (p) => p.plateJoin === 'near' || p.plateJoin === 'whole' },
    { key: 'plateShade', label: 'Svake skygger fra originalen', type: 'checkbox', default: true, showIf: (p) => SHADOWS_OFFERED && !!DATA[p.motif]?.tone, help: 'Den myke tonen i originalen tegnes som fin skravering i sitt eget lag: tettere der originalen er mørkere. Selve strekene endres ikke.' },
    { key: 'plateShadeMm', label: 'Avstand mellom skyggestrekene (mm, tett ← → glissent)', type: 'range', min: 0.3, max: 2.5, step: 0.1, default: 1, showIf: (p) => SHADOWS_OFFERED && !!DATA[p.motif]?.tone && p.plateShade !== false },
    { key: 'plateDots', label: 'Skygge som prikker', type: 'checkbox', default: false, noRandom: true, showIf: (p) => !!DATA[p.motif]?.dots?.length, help: 'Prikkene ligger der originalen er mørk, tettere jo mørkere, slik prikketegning med penn gjøres. De ligger i sitt eget lag. Bruk en tynn penn.' },
    { key: 'plateOutline', label: 'Omriss rundt hele motivet', type: 'checkbox', default: true, showIf: (p) => DATA[p.motif]?.outline.length > 0, help: 'Omrisset følger kanten av det fargelagte motivet på plansjen. Det ligger i sitt eget lag.' },
    { key: 'plateStrokes', label: 'Strekene inni motivet', type: 'checkbox', default: true, showIf: (p) => DATA[p.motif]?.outline.length > 0 && p.plateOutline !== false, help: 'Uten dem tegnes bare omrisset, som en silhuett.' },
  ],
};

/** Oppsett fra den første prøven får motivet som svarer til det gamle navnet. */
export const upgradeParams = (p) => (OLD_NAMES[p.motif] ? { ...p, motif: OLD_NAMES[p.motif] } : p);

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
  const kept = strokes.map((_, i) => len[i] >= least && !(hasOutline && p.plateStrokes === false));
  const mode = ['scan', 'ink', 'near', 'whole'].includes(p.plateJoin) ? p.plateJoin : 'ink';
  // «Sammenhengende linjer» (Urtica 27. des. 22:11): det ytre omrisset tegnes som én lukket strek fra kanten av motivet
  // i skannet og erstatter bitene som ligger langs kanten. Ringer som nesten er lukket, lukkes.
  const whole = mode === 'whole' && d.contour;
  const edge = new Set(whole ? d.edge : []), rings = new Set(mode === 'whole' && d.rings ? d.rings : []);
  const lines = strokes.map((s, i) => (kept[i] && !edge.has(i) ? place(rings.has(i) ? [...s, s[0], s[1]] : s) : null)).filter(Boolean);
  if (whole && !(hasOutline && p.plateStrokes === false)) lines.unshift(place(d.contour));
  // Den tykke, mørke siden av hver pore i et gitterskall, sporet som egen strek innenfor ringen
  if (d.rims && least <= 0.025 * Math.max(d.w, d.h)) lines.push(...d.rims.map(place));
  // Forbindelsene over hull (Urtica 27. des.): der skannet viser blekk, og etter valg der en løs ende peker mot en strek
  const bridge = (j) => [[x0 + j[0] * k, y0 + j[1] * k], [x0 + j[2] * k, y0 + j[3] * k]];
  const joins = pickJoins(d, mode === 'whole' ? 'near' : mode, kept.map((on, i) => on && !edge.has(i)), (p.plateJoinMm ?? 1) / k).map(bridge);
  // Skygge som prikker der tonen i skannet er mørk. Hver prikk er en ørliten strek, så pennen setter et punkt.
  const dots = [];
  if (p.plateDots === true && d.dots) for (let i = 0; i < d.dots.length; i += 2) {
    const x = x0 + d.dots[i] * k, y = y0 + d.dots[i + 1] * k;
    dots.push([[x, y], [x + 0.12, y]]);
  }
  const shade = SHADOWS_OFFERED && d.tone && p.plateShade !== false ? shadeLines(d, k, x0, y0, p.plateShadeMm ?? 1) : [];
  // Hjørnene av originalbildet på arket (oppe til venstre, oppe til høyre, nede til venstre): plasseringen følger med
  // når designet flyttes og dreies, så bildet kan vises nøyaktig bak strekene
  const plate = { src: plateImage(motif), corners: [[x0, y0], [x0 + d.w * k, y0], [x0, y0 + d.h * k]] };
  const outline = hasOutline ? d.outline.map(place) : [];
  const extra = [
    { layerIndex: 2, name: 'Forbindelser over hull', color: '#c0392b', polylines: joins },
    { layerIndex: 3, name: 'Skygger', color: '#111111', polylines: shade.length ? shade : dots },
  ].filter((l) => l.polylines.length);
  if (!outline.length) return [{ layerIndex: 0, name: 'Streker fra plansjen', color: '#111111', polylines: lines, plate }, ...extra];
  return [
    { layerIndex: 0, name: 'Omriss', color: '#111111', polylines: outline, plate },
    ...(lines.length ? [{ layerIndex: 1, name: 'Streker fra plansjen', color: '#111111', polylines: lines }] : []),
    ...extra,
  ];
}
