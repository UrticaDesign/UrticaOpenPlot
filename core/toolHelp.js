// core/toolHelp.js
// «Slik bruker du den» i «Om algoritmen». Trinnene regnes ut fra det algoritmen selv oppgir (bilde, kart, lyd …)
// og feltene i core/basicFields.js, så også nye algoritmer får en forklaring. DOM-fritt.

import { needsAudio } from './audioSampler.js';
import { BASIC_FIELDS } from './basicFields.js';
import { isRelevant } from './relevance.js';

const SOURCES = [
  [(m) => m.needs?.includes('gpx'), 'Last opp turen din som GPX-fil i kartdelen.'],
  [(m) => m.usesMap, 'Velg et sted i kartdelen, og hent kartdata.'],
  [needsAudio, 'Velg en lydfil, ta opp lyd, eller bruk demolyden.'],
  [(m) => m.usesVector, 'Last opp filen fra den andre maskinen.'],
  [(m, p) => m.usesSeismic && p.source === 'date', 'Velg dag og seismograf under «Seismograf», og trykk «Hent målinger».'],
  [(m) => m.usesModel, 'Velg en ferdig figur, eller last opp din egen modell.'],
];
const HOW_MANY = 3;

/** { source, fields }: hva som trengs først (eller null), og navnene på de feltene som endrer mest. */
export function howToUse(gen, params, needsImage) {
  const { id, params: defs } = gen.meta;
  const source = needsImage ? 'Last opp et bilde, eller bruk demobildet.' : SOURCES.find(([has]) => has(gen.meta, params))?.[1] ?? null;
  const byKey = new Map(defs.filter((d) => d.key && d.label && !d.hidden).map((d) => [d.key, d]));
  const fields = [];
  for (const key of BASIC_FIELDS[id] || []) {
    const def = byKey.get(key);
    if (def && isRelevant(def, params) && !fields.includes(def.label)) fields.push(def.label);
    if (fields.length === HOW_MANY) break;
  }
  return { source, fields };
}
