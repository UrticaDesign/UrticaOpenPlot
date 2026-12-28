// generators/oldPlates.js
// «Gamle naturplansjer»: motiver fra naturhistoriske plansjer som er eldre enn opphavsretten, sporet strek for strek
// fra skannene (Urtica 27. des.: «Skal alltid være trofast mot originalen og ikke stilisert»). Ingenting regnes ut:
// hver strek ligger der gravøren eller litografen satte den. Dataene lages av tools/build_plates.py og ligger i
// core/plates/. Et lite bilde av originalen (assets/plates/) kan vises bak tegningen med «🖼 Vis bildet».
// Kildene med lenker står i generators/credits.js og vises under «Om algoritmen».

import { lazyPlate, shadeLines, tracedParams, tracedStrokes } from '../core/tracedPlate.js';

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
import rayKitt from '../core/plates/rayKitt.js';
import rayWhiff from '../core/plates/rayWhiff.js';
import rayGoldsinny from '../core/plates/rayGoldsinny.js';
import rayCook from '../core/plates/rayCook.js';
import rayComber from '../core/plates/rayComber.js';
import rayPoorCod from '../core/plates/rayPoorCod.js';
import rayForkbeard from '../core/plates/rayForkbeard.js';
import rayTadpoleFish from '../core/plates/rayTadpoleFish.js';
import rayRockling from '../core/plates/rayRockling.js';
import rayShanny from '../core/plates/rayShanny.js';
import rayGurnard from '../core/plates/rayGurnard.js';
import raySandeel from '../core/plates/raySandeel.js';
import sphyraena from '../core/plates/sphyraena.js';
import trigla from '../core/plates/trigla.js';

// Nordiske fisker først, så de andre fiskene, så fiskene fra Cornwall hos Ray (tools/build_ray_plates.py), så fugleskjelettet. Strekene pakkes ut når motivet brukes (lazyPlate).
const RAW = { anarhichas, cyclopterus, lophius, gadus, clupea, esox, megalops, caranx, sphyraena, mugil, exocoetus, trigla, bagre, rayKitt, rayWhiff, rayGoldsinny, rayCook, rayComber, rayPoorCod, rayForkbeard, rayTadpoleFish, rayRockling, rayShanny, rayGurnard, raySandeel, limosa };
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
  rayKitt: 'Lomre (Microstomus kitt): Ray, plansjen fra Cornwall',
  rayWhiff: 'Glassvar (Lepidorhombus whiffiagonis): Ray, plansjen fra Cornwall',
  rayGoldsinny: 'Bergnebb (Ctenolabrus rupestris): Ray, plansjen fra Cornwall',
  rayCook: 'Blåstål (Labrus mixtus): Ray, plansjen fra Cornwall',
  rayComber: 'Leppefisk (Labrus, arten er usikker): Ray, plansjen fra Cornwall',
  rayPoorCod: 'Sypike (Trisopterus minutus): Ray, plansjen fra Cornwall',
  rayForkbeard: 'Skjellbrosme (Phycis blennoides): Ray, plansjen fra Cornwall',
  rayTadpoleFish: 'Paddetorsk (Raniceps raninus): Ray, plansjen fra Cornwall',
  rayRockling: 'Tretrådet tangbrosme (Gaidropsarus vulgaris): Ray, plansjen fra Cornwall',
  rayShanny: 'Tangkvabbe (Lipophrys pholis): Ray, plansjen fra Cornwall',
  rayGurnard: 'Taggknurr (Chelidonichthys lastoviza): Ray, plansjen fra Cornwall',
  raySandeel: 'Storsil (Hyperoplus lanceolatus): Ray, plansjen fra Cornwall',
  limosa: 'Lappspove (Limosa lapponica): skjelett, Eyton',
};
// Eldre oppsett fra den første prøven brukte andre navn på motivene
const OLD_NAMES = { fish: 'megalops' };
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
    { name: 'Gråsteinbit', params: { motif: 'anarhichas', traceDetail: 0 } },
    { name: 'Rognkjeks', params: { motif: 'cyclopterus', traceDetail: 0 } },
    { name: 'Breiflabb', params: { motif: 'lophius', traceDetail: 40 } },
    { name: 'Torsk', params: { motif: 'gadus', traceDetail: 0 } },
    { name: 'Gjedde', params: { motif: 'esox', traceDetail: 0 } },
    { name: 'Lomre', params: { motif: 'rayKitt', traceDetail: 0 } },
    { name: 'Lappspove', params: { motif: 'limosa', traceDetail: 0 } },
  ],
  params: [
    { key: 'motif', label: 'Motiv fra plansjen', type: 'select', options: PLATE_MOTIFS, labels: LABELS, default: 'anarhichas', help: 'Strekene er sporet fra skannet av originalen, strek for strek. Trykk «🖼 Vis bildet» over arket for å se originalen bak tegningen. Lenke til hele plansjen står under «Om algoritmen». Et håndtegnet preg velges under «Håndtegnet uttrykk» lenger ned i panelet. Det er av fra start, så tegningen følger originalen.' },
    ...tracedParams({ onPick: { faithful: { plateStrokes: true }, sketch: { plateStrokes: true }, outline: { plateStrokes: true } } }),
    { key: 'plateSizePct', label: 'Størrelse (% av arket)', type: 'range', min: 20, max: 100, step: 1, default: 92 },
    { key: 'plateShade', label: 'Svake skygger fra originalen', type: 'checkbox', default: true, showIf: (p) => SHADOWS_OFFERED && !!DATA[p.motif]?.tone, help: 'Den myke tonen i originalen tegnes som fin skravering i sitt eget lag: tettere der originalen er mørkere. Selve strekene endres ikke.' },
    { key: 'plateShadeMm', label: 'Avstand mellom skyggestrekene (mm, tett ← → glissent)', type: 'range', min: 0.3, max: 2.5, step: 0.1, default: 1, showIf: (p) => SHADOWS_OFFERED && !!DATA[p.motif]?.tone && p.plateShade !== false },
    { key: 'plateOutline', label: 'Omriss rundt hele motivet', type: 'checkbox', default: true, showIf: (p) => DATA[p.motif]?.outline.length > 0, help: 'Omrisset følger kanten av det fargelagte motivet på plansjen. Det ligger i sitt eget lag.' },
    { key: 'plateStrokes', label: 'Strekene inni motivet', type: 'checkbox', default: true, showIf: (p) => DATA[p.motif]?.outline.length > 0 && p.plateOutline !== false, help: 'Uten dem tegnes bare omrisset, som en silhuett.' },
  ],
};

/** Oppsett fra den første prøven får motivet som svarer til det gamle navnet. */
const OLD_DETAIL = { 1: 100, 2: 40, 3: 0 };
const OLD_JOIN = { scan: 0, ink: 20, whole: 80 };
/** Oppsett fra før de felles glidebryterne: detaljnivå og valget for hull blir til «Detaljer» og «Sammenheng». */
export function upgradeParams(p) {
  let q = OLD_NAMES[p.motif] ? { ...p, motif: OLD_NAMES[p.motif] } : p;
  if ('detail' in q || 'plateJoin' in q) {
    const { detail, plateJoin, plateJoinMm, ...rest } = q;
    q = rest;
    if (detail != null) q.traceDetail = OLD_DETAIL[detail] ?? 40;
    if (plateJoin != null) q.traceJoin = plateJoin === 'near' ? Math.round(20 + Math.min(1, plateJoinMm ?? 1) * 80) : OLD_JOIN[plateJoin] ?? 20;
  }
  return q;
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
  // Strekene velges og bindes sammen av de felles glidebryterne for sporede tegninger (core/tracedPlate.js)
  const hasOutline = p.plateOutline !== false && d.outline.length > 0;
  const traced = tracedStrokes(d, p, k);
  const lines = hasOutline && p.plateStrokes === false ? [] : traced.lines.map(place);
  const joins = lines.length ? traced.joins.map((j) => [[x0 + j[0] * k, y0 + j[1] * k], [x0 + j[2] * k, y0 + j[3] * k]]) : [];
  const dots = [];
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
