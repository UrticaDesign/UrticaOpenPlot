// generators/oldPlates.js
// «Gamle naturplansjer»: motiver fra naturhistoriske plansjer som er eldre enn opphavsretten, sporet strek for strek
// fra skannene (Urtica 27. des.: «Skal alltid være trofast mot originalen og ikke stilisert»). Ingenting regnes ut:
// hver strek ligger der gravøren eller litografen satte den. Dataene lages av tools/build_plates.py og ligger i
// core/plates/. Et lite bilde av originalen (assets/plates/) kan vises bak tegningen med «🖼 Vis bildet».
// Kildene med lenker står i generators/credits.js og vises under «Om algoritmen».

import { groupLengths, lazyPlate, pickJoins, shadeLines } from '../core/tracedPlate.js';

// Urtica 27. des. 21:55 UTC om skyggene: «Nei, de er ikke håndtegnet, de er fortsatt stiliserte». Skyggelaget tilbys
// ikke før en skygge er god nok ved siden av originalen. Koden og tonen i plansjedataene står, så et nytt forsøk kan prøves.
export const SHADOWS_OFFERED = false;
import anarhichas from '../core/plates/anarhichas.js';
import bagre from '../core/plates/bagre.js';
import caranx from '../core/plates/caranx.js';
import clupea from '../core/plates/clupea.js';
import cyclopterus from '../core/plates/cyclopterus.js';
import esox from '../core/plates/esox.js';
import exocoetus from '../core/plates/exocoetus.js';
import gadus from '../core/plates/gadus.js';
import limosa from '../core/plates/limosa.js';
import lophius from '../core/plates/lophius.js';
import megalops from '../core/plates/megalops.js';
import mugil from '../core/plates/mugil.js';
import sphyraena from '../core/plates/sphyraena.js';
import trigla from '../core/plates/trigla.js';

// Nordiske fisker først, så de andre fiskene, så fugleskjelettet. Strekene pakkes ut når motivet brukes (lazyPlate).
const RAW = { anarhichas, cyclopterus, lophius, gadus, clupea, esox, megalops, caranx, sphyraena, mugil, exocoetus, trigla, bagre, limosa };
export const DATA = Object.fromEntries(Object.entries(RAW).map(([id, raw]) => [id, lazyPlate(raw)]));
export const PLATE_MOTIFS = Object.keys(DATA);
/** Bildet av originalen til et motiv, slik det ligger i programmet. */
export const plateImage = (motif) => `assets/plates/${motif}.jpg`;

// Dagens navn på språket og dagens latinske navn (Urtica 28. des.: «Navn på alle språkene og det må være det mest moderne»).
// Navnene er slått opp i GBIF 28. des. 2026; der GBIF ikke har navn på et språk, står bare det latinske. Navnet på selve
// plansjen står bare i kildelisten. Formen «Navn (latinsk navn): kort beskrivelse» er den velgeren leser.
const LABELS = {
  anarhichas: 'Gråsteinbit (Anarhichas lupus): Bloch, plansje 74',
  cyclopterus: 'Rognkjeks (Cyclopterus lumpus): Bloch, plansje 90',
  lophius: 'Breiflabb (Lophius piscatorius): Bloch, plansje 87',
  gadus: 'Torsk (Gadus morhua): Bloch, plansje 64',
  clupea: 'Sild (Clupea harengus): Bloch, plansje 29',
  esox: 'Gjedde (Esox lucius): Bloch, plansje 32',
  megalops: 'Megalops cyprinoides: Bloch, plansje 403',
  caranx: 'Caranx hippos: Bloch, plansje 340',
  sphyraena: 'Europeisk barrakuda (Sphyraena sphyraena): Bloch, plansje 389',
  mugil: 'Stripet multe (Mugil cephalus): Bloch, plansje 396',
  exocoetus: 'Flygefisk (Exocoetus volitans): Bloch, plansje 398',
  trigla: 'Lyreknurr (Trigla lyra): Bloch, plansje 350',
  bagre: 'Bagre bagre: Bloch, plansje 365',
  limosa: 'Lappspove (Limosa lapponica): skjelett, Eyton',
};
// Eldre oppsett fra den første prøven brukte andre navn på motivene
const OLD_NAMES = { fish: 'megalops' };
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
    { name: 'Gråsteinbit', params: { motif: 'anarhichas', detail: '3' } },
    { name: 'Rognkjeks', params: { motif: 'cyclopterus', detail: '3' } },
    { name: 'Breiflabb', params: { motif: 'lophius', detail: '2' } },
    { name: 'Torsk', params: { motif: 'gadus', detail: '3' } },
    { name: 'Gjedde', params: { motif: 'esox', detail: '3' } },
    { name: 'Flygefisk', params: { motif: 'exocoetus', detail: '3' } },
    { name: 'Lappspove', params: { motif: 'limosa', detail: '3' } },
  ],
  params: [
    { key: 'motif', label: 'Motiv fra plansjen', type: 'select', options: PLATE_MOTIFS, labels: LABELS, default: 'anarhichas', help: 'Strekene er sporet fra skannet av originalen, strek for strek. Trykk «🖼 Vis bildet» over arket for å se originalen bak tegningen. Lenke til hele plansjen står under «Om algoritmen». Et håndtegnet preg velges under «Håndtegnet uttrykk» lenger ned i panelet. Det er av fra start, så tegningen følger originalen.' },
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
