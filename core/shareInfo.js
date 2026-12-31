// core/shareInfo.js
// Hva en delt lenke forteller om den som deler: steder, tidspunkter og tekst (Urtica 27. des.: «Er det
// noen fare med dette?»). Det som ikke er i bruk i tegningen, tas aldri med. Resten vises før deling og
// kan utelates. DOM-fri.

import { GLOBAL_PARAMS } from './settings.js';
import { MAP_SECTION } from './mapContext.js';
import { isRelevant } from './relevance.js';

/** Felt i mønstrene som kan si noe om et sted eller et tidspunkt. Alle andre tekstfelt regnes som egen tekst. */
const PLACE_FIELDS = { starMap: ['place', 'lat', 'lon'], tideMachine: ['harbour'], circleMap: ['title', 'subtitleText'] };
const DATE_FIELDS = { starMap: ['year', 'month', 'day', 'hour', 'minute'], planetLoops: ['startYear', 'startMonth', 'startDay', 'endYear', 'endMonth', 'endDay'], tideMachine: ['startDate'], seismograph: ['day', 'startTime'] };
/** Kartet: området, midtpunktet og alle tekstfeltene, også dem som er skjult i panelet. */
const mapPlace = (d) => ['mapPreset', 'mapLat', 'mapLon'].includes(d.key) || d.type === 'text';
/** Tekstfelt med tekniske verdier: punkter, regler, toner, fart og fargekoder. De sier ikke noe om hvem som har laget tegningen. */
export const TECHNICAL_TEXT = ['customAxiom', 'customRules', 'tapEdits', 'threadEdits', 'photoPithPoint', 'photoBarkPoints', 'tones', 'layerSpeeds', 'keyColors', 'keyNumbers', 'keyPaints', 'wheelTeeth'];

export const PRIVATE_KINDS = ['place', 'date', 'text'];

const GLOBAL_FIELDS = [
  ...MAP_SECTION.params.filter(mapPlace).map((def) => ({ kind: 'place', def, map: true })),
  ...GLOBAL_PARAMS.filter((d) => d.type === 'text' && !TECHNICAL_TEXT.includes(d.key)).map((def) => ({ kind: 'text', def })),
];

/** Feltene i et mønster som kan være private: [{ kind, def }]. */
export function privateFields(meta) {
  const place = PLACE_FIELDS[meta.id] || [];
  const date = DATE_FIELDS[meta.id] || [];
  return meta.params.filter((d) => d.key).flatMap((def) => {
    const kind = place.includes(def.key) ? 'place' : date.includes(def.key) ? 'date' : def.type === 'text' && !TECHNICAL_TEXT.includes(def.key) ? 'text' : null;
    return kind ? [{ kind, def }] : [];
  });
}

/**
 * Gjør et oppsett klart til å deles. drop: hva som skal utelates ('place', 'date', 'text').
 * Returnerer { preset, found }, der found er det private som blir med: [{ kind, label, value }].
 * Er noe utelatt, står det ikke i found.
 */
export function prepareShare(source, getGenerator, drop = []) {
  const found = [];
  const add = (kind, label, value) => {
    if (!found.some((f) => f.label === label && f.value === value)) found.push({ kind, label, value });
  };
  const clean = (fields, values, inUse) => {
    const out = { ...values };
    for (const f of fields) {
      const { def, kind } = f;
      const v = out[def.key];
      if (v === undefined || v === def.default) continue;
      if (drop.includes(kind) || !inUse(f)) out[def.key] = def.default;
      else if (v !== '') add(kind, def.label, def.labels?.[v] ?? String(v));
    }
    return out;
  };
  const params = (id, p) => {
    const { meta } = getGenerator(id);
    return clean(privateFields(meta), p, ({ def }) => isRelevant(def, p));
  };

  const g = source.globals;
  const layers = source.stack?.length > 1 ? source.stack : [source];
  const usesMap = layers.some((e) => getGenerator(e.generatorId).meta.usesMap);
  // Kartet kan stå på et sted fra et tidligere kart, også når tegningen nå ikke er et kart
  const globals = clean(GLOBAL_FIELDS, g, ({ def, map }) => (map ? usesMap : true) && isRelevant(def, g));

  if (globals.designName) {
    if (drop.includes('text')) delete globals.designName;
    else add('text', 'Designnavn', globals.designName);
  }
  if (globals.signatureSvg) {
    if (drop.includes('text') || !g.showSignature || g.signatureSource !== 'svg') {
      delete globals.signatureSvg;
      globals.signatureSource = 'text';
    } else {
      add('text', 'Signatur', '✍');
      globals.signatureSvg = { ...globals.signatureSvg, name: '–' }; // filnavnet angår ingen andre
    }
  }
  // Uten den egne signaturen skal det ikke stå en annen i stedet
  if (drop.includes('text') && g.showSignature) globals.showSignature = false;
  if (globals.customShape) {
    if (g.shapeType !== 'custom') delete globals.customShape;
    else globals.customShape = { ...globals.customShape, name: '–' };
  }

  const preset = { ...source, params: params(source.generatorId, source.params), globals };
  if (source.stack) preset.stack = source.stack.map((e) => ({ ...e, params: params(e.generatorId, e.params) }));
  return { preset, found };
}
