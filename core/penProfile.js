// core/penProfile.js
// Profiler for penn og papir (fase 10). En profil er et navngitt sett av innstillinger for papir
// (format, retning, type, farge) og penn (type, bredde og pennens tilpasninger). Profilen kan
// lagres med navn, lastes ned som fil og lastes opp igjen.
//
// Tegningen sjekkes mot profilen: hvor tett strekene ligger, hvor mye av arket som blir nesten
// helt dekket, hvor mange korte strøk det er, og om papir og penn passer sammen. Resultatet er
// «passer godt», «ok» eller en advarsel, med forslag. Brukeren velger hver gang om forslagene
// bare er råd eller skal brukes. DOM-fri, bortsett fra localStorage (valgfritt).

import { PEN_TYPES } from './penTypes.js';
import { PAPER_TYPES, DARK_PAPERS } from './paper.js';
import { widthOf } from './penInfo.js';
import { measureCrowding } from './crowding.js';

export const PROFILE_KEYS = [
  'paperFormat',
  'paperCustomWidthMm',
  'paperCustomHeightMm',
  'orientation',
  'autoPaper',
  'paperType',
  'paperBackground',
  'penType',
  'penWidthMm',
  'penWidths',
  'penTypeAffects',
  'penMinStrokeMm',
  'drawTimes',
  'penStrokeDirection',
  'penStartFlourishMm',
];

export const PROFILE_VERSION = 1;
const STORE = 'penplotter-generator:profiles:v1';

/** Ferdige profiler. A4 med kulepenn først (det som brukes mest). */
export const BUILTIN_PROFILES = [
  { name: 'A4 tegnepapir + kulepenn', builtin: true, values: { paperFormat: 'A4', paperType: 'drawing', paperBackground: 'white', penType: 'ballpoint', penWidthMm: 0.35, penTypeAffects: true, penMinStrokeMm: 0.3 } },
  { name: 'A4 kopipapir + kulepenn', builtin: true, values: { paperFormat: 'A4', paperType: 'copy', paperBackground: 'white', penType: 'ballpoint', penWidthMm: 0.35, penTypeAffects: true, penMinStrokeMm: 0.3 } },
  { name: 'A4 bristol + fineliner 0,3', builtin: true, values: { paperFormat: 'A4', paperType: 'bristol', paperBackground: 'white', penType: 'fineliner', penWidthMm: 0.3, penTypeAffects: true, penMinStrokeMm: 0.2 } },
  { name: 'A3 tegnepapir + fineliner 0,5', builtin: true, values: { paperFormat: 'A3', paperType: 'drawing', paperBackground: 'white', penType: 'fineliner', penWidthMm: 0.5, penTypeAffects: true, penMinStrokeMm: 0.3 } },
  { name: 'Sort kartong + hvit gelpenn', builtin: true, values: { paperFormat: 'A4', paperType: 'black', paperBackground: 'black', penType: 'gel', penWidthMm: 0.5, penTypeAffects: true, penMinStrokeMm: 0.4 } },
  { name: 'A4 akvarellpapir + pensel', builtin: true, values: { paperFormat: 'A4', paperType: 'watercolorCold', paperBackground: 'white', penType: 'brush', penWidthMm: 3, penTypeAffects: true, penMinStrokeMm: 2, penStrokeDirection: 'down' } },
];

export function makeProfile(name, globals) {
  const values = {};
  for (const k of PROFILE_KEYS) if (globals[k] !== undefined) values[k] = globals[k];
  return { type: 'penplotter-profile', version: PROFILE_VERSION, name, values };
}

/** Profiler lagret før «Hvor mange ganger hver strek tegnes»: flere enn én gang var valgt med vilje, og beholdes. */
export const profileValues = (v) => ('drawTimes' in v || !(v.penPasses > 1) ? v : { ...v, drawTimes: String(Math.min(5, Math.round(v.penPasses))) });

/** Leser en profil fra tekst (JSON-fil). Kaster en feil med norsk tekst hvis filen ikke passer. */
export function parseProfileText(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Filen er ikke en profil (ikke gyldig JSON).');
  }
  if (!data || typeof data !== 'object' || !data.values || typeof data.values !== 'object') throw new Error('Filen mangler innstillinger for penn og papir.');
  const values = {};
  const given = profileValues(data.values);
  for (const k of PROFILE_KEYS) if (k in given) values[k] = given[k];
  if (!Object.keys(values).length) throw new Error('Filen mangler innstillinger for penn og papir.');
  return { type: 'penplotter-profile', version: PROFILE_VERSION, name: String(data.name || 'Profil').slice(0, 80), values };
}

// ---------------------------------------------------------------- lagring (nettleseren)
function readAll() {
  try {
    const v = JSON.parse(globalThis.localStorage?.getItem(STORE) || '{}');
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}
function writeAll(all) {
  try {
    globalThis.localStorage?.setItem(STORE, JSON.stringify(all));
    return true;
  } catch {
    return false;
  }
}
export function listProfiles() {
  const own = Object.values(readAll()).sort((a, b) => a.name.localeCompare(b.name, 'nb'));
  return [...BUILTIN_PROFILES, ...own];
}
export function getProfile(name) {
  return readAll()[name] || BUILTIN_PROFILES.find((p) => p.name === name) || null;
}
export function saveProfile(profile) {
  const all = readAll();
  all[profile.name] = { ...profile, saved: new Date().toISOString() };
  return writeAll(all);
}
export function deleteProfile(name) {
  const all = readAll();
  if (!(name in all)) return false;
  delete all[name];
  return writeAll(all);
}

// ---------------------------------------------------------------- analyse av tegningen

/**
 * Måler tegningen: total strek, korte strøk, hvor tett strekene ligger og hvor mye av arket
 * som blir nesten helt dekket (ruter på 5 mm der blekket dekker mer enn 85 %).
 */
export function analyzeDrawing(layers, paper, penWidthMm, samples = 12000) {
  const w = Math.max(0.05, penWidthMm || 0.4);
  const tile = 5;
  const W = Math.max(1, Math.ceil(paper.widthMm / tile));
  const H = Math.max(1, Math.ceil(paper.heightMm / tile));
  const ink = new Float32Array(W * H);
  let total = 0;
  let strokes = 0;
  let short = 0;
  for (const l of layers) {
    if (l.screenOnly) continue;
    // Dekningen regnes i pennebredder, så en penn med egen bredde teller mer eller mindre
    const rel = widthOf(l, w) / w;
    for (const pl of l.polylines) {
      strokes++;
      let len = 0;
      for (let i = 1; i < pl.length; i++) {
        const [x0, y0] = pl[i - 1];
        const [x1, y1] = pl[i];
        const d = Math.hypot(x1 - x0, y1 - y0);
        len += d;
        // Del lange segmenter så de fordeles på rutene de krysser
        const n = Math.max(1, Math.ceil(d / (tile / 2)));
        for (let k = 0; k < n; k++) {
          const t = (k + 0.5) / n;
          const i0 = Math.floor((x0 + (x1 - x0) * t) / tile);
          const j0 = Math.floor((y0 + (y1 - y0) * t) / tile);
          if (i0 >= 0 && j0 >= 0 && i0 < W && j0 < H) ink[j0 * W + i0] += (d / n) * rel;
        }
      }
      total += len;
      if (len < Math.max(1, w * 2)) short++;
    }
  }
  const area = tile * tile;
  const used = [];
  for (let k = 0; k < ink.length; k++) if (ink[k] > 0) used.push(Math.min(3, (ink[k] * w) / area));
  used.sort((a, b) => a - b);
  const solid = used.filter((v) => v > 0.85).length;
  const { crowd, overlap, spots } = measureCrowding(layers.filter((l) => !l.screenOnly), (l) => Math.max(0.05, widthOf(l, w)), samples);
  return {
    totalMm: total,
    strokes,
    shortShare: strokes ? short / strokes : 0,
    coverage: used.length ? used.reduce((s, v) => s + Math.min(1, v), 0) / used.length : 0,
    p95: used.length ? used[Math.floor(used.length * 0.95)] : 0,
    solidShare: used.length ? solid / used.length : 0,
    crowdShare: crowd,
    overlapShare: overlap,
    crowdSpots: spots,
    usedTiles: used.length,
  };
}

// Parametere som betyr «avstand mellom linjene» (mm) i algoritmene
const SPACING_KEY = /^(hatchSpacing|hatchSpacingMin|fillSpacing|ringSpacing|lineSpacing|minSpacing|rippleSpacing|washSpacing|spiralSpacing|spacing|spacingMin|shadeSpacing|secondFillSpacing|rowSpacing|crownFillSpacing|minDotDistance)Mm$/;

const PEN_INK_LIMIT = { none: 0.9, ballpoint: 1, fineliner: 0.8, gel: 0.8, marker: 0.55, brushpen: 0.6, pencil: 1.2, fountain: 0.7, dip: 0.7, brush: 0.5 };
const WET_PENS = new Set(['brush', 'brushpen', 'marker', 'fountain', 'dip']);
const SOAKED = 2; // lag blekk i gjennomsnitt over de tetteste rutene
/** Så stor andel av strekene må ligge for tett før det nevnes. */
export const CROWDED = 0.2;
const OPAQUE_PENS = new Set(['gel']);

/**
 * Sammenligner tegningen med profilen.
 * @returns {{ level: 'good'|'ok'|'warn', items: Array<{level, text}>, suggestions: Array<{scope, key, label, from, to}> }}
 */
export function evaluateProfile(analysis, globals, gen = null, params = {}, seconds = 0) {
  const items = [];
  const suggestions = [];
  const penId = globals.penType || 'none';
  const pen = PEN_TYPES[penId] || PEN_TYPES.none;
  const paper = PAPER_TYPES[globals.paperType] || PAPER_TYPES.copy;
  const w = globals.penWidthMm ?? pen.width ?? 0.4;
  const bleed = (pen.bleed ?? 0.1) + (paper.bleed ?? 0.2) * 0.5;
  const limit = (PEN_INK_LIMIT[penId] ?? 0.9) * (1 - (paper.bleed ?? 0.2) * 0.4) * (paper.wet < 0.1 && WET_PENS.has(penId) ? 0.8 : 1);
  const add = (level, text, more) => items.push({ level, text, ...more });
  const a = analysis;
  if (!a || !a.strokes) return { level: 'good', items: [], suggestions: [], crowdSpots: [] };

  // 1) Tette områder og streker som ligger tettere enn pennen er bred
  const dense = a.solidShare > 0.08 || a.p95 > limit * 1.15;
  const crowded = a.crowdShare > CROWDED;
  // En tørr penn kan dekke papiret helt uten å skade det. Med våt penn, eller to fulle lag blekk, kan det gå galt
  const soaked = WET_PENS.has(penId) || a.p95 > SOAKED;
  if (dense) add(soaked ? 'warn' : 'ok', `Omtrent ${Math.max(1, Math.round(a.solidShare * 100))} % av tegningen blir nesten helt dekket av blekk.`, { id: 'dense', effect: soaked ? 'Papiret kan bulke eller bli slitt, og blekket kan flyte utover.' : 'Det blir helt mørkt der. Papiret tåler det.' });
  else if (a.p95 > limit * 0.8) add('ok', 'Noen områder blir ganske mørke. Det går som regel bra, men test gjerne på et lite stykke først.');
  if (crowded) add('ok', `Omtrent ${Math.round(a.crowdShare * 100)} % av strekene ligger tettere enn pennen er bred.`, { id: 'crowded', effect: 'De flyter sammen, så skygger kan bli mørke flater i stedet for enkeltstreker.' });
  else if (a.crowdShare > 0.1) add('ok', `Omtrent ${Math.round(a.crowdShare * 100)} % av strekene ligger tettere enn pennen er bred.`);
  if (dense || crowded) {
    const target = Math.round(w * (1.6 + bleed * 2) * 100) / 100;
    for (const def of gen?.meta?.params || []) {
      if (!def.key || def.type !== 'range' || !SPACING_KEY.test(def.key)) continue;
      const v = params[def.key];
      if (typeof v !== 'number' || v >= target) continue;
      const to = Math.min(def.max, Math.max(def.min, Math.round(target / def.step) * def.step));
      if (to > v) suggestions.push({ scope: 'gen', key: def.key, label: def.label, from: v, to: Number(to.toFixed(3)) });
    }
    if (globals.fillShow && globals.fillShow !== 'design' && globals.fillSource !== 'own' && (globals.fillSpacingMm ?? 1.5) < target)
      suggestions.push({ scope: 'global', key: 'fillSpacingMm', label: 'Fyll: avstand (mm)', from: globals.fillSpacingMm, to: target });
    if (!suggestions.length) add('ok', 'Prøv en tynnere penn, større papir eller færre linjer i algoritmens innstillinger.');
  }

  if (a.overlapShare > 0.3) add('ok', `Omtrent ${Math.round(a.overlapShare * 100)} % av strekene går oppå en annen strek og tegnes to ganger. Det tar lengre tid og gir mørkere linjer der.`);

  // 2) Korte strøk med penner som trenger tid før blekket flyter
  const minStroke = pen.minStroke ?? 0;
  if (a.shortShare > 0.25 && minStroke >= 0.5) {
    add('ok', `Omtrent ${Math.round(a.shortShare * 100)} % av strøkene er svært korte. Med denne pennen blir de bare klatter.`);
    if ((globals.penMinStrokeMm ?? 0) < minStroke) suggestions.push({ scope: 'global', key: 'penMinStrokeMm', label: 'Fjern strøk kortere enn (mm)', from: globals.penMinStrokeMm ?? 0, to: minStroke });
  }

  // 3) Papir og penn sammen
  if ((penId === 'brush' && (paper.wet ?? 0) < 0.5) || ((penId === 'dip' || penId === 'brushpen') && (paper.wet ?? 0) < 0.15))
    add(penId === 'brush' ? 'warn' : 'ok', 'Papiret tåler lite væske. Våte penner og pensel kan få det til å bølge seg; velg tykkere papir.', { id: 'paperWet' });
  if ((paper.texture ?? 0) > 0.6 && w < 0.4 && penId !== 'brush') add('ok', 'Ru papir gir brutte, levende streker med tynne penner. Glatt papir gir jevnere linjer.');
  if (DARK_PAPERS.has(globals.paperBackground) && !OPAQUE_PENS.has(penId)) add('warn', 'Mørkt papir trenger en dekkende penn, for eksempel hvit gelpenn eller metallic.', { id: 'darkPaper' });
  if (penId === 'none') add('ok', 'Velg penntype under «Penner og lag» for en mer presis sjekk.');

  // 4) Tid
  if (seconds > 3 * 3600) add('ok', 'Plottet tar over tre timer. Sjekk at pennen har nok blekk, og vurder flere lag eller et større format.');

  const level = items.some((i) => i.level === 'warn') ? 'warn' : items.some((i) => i.level === 'ok') ? 'ok' : 'good';
  if (level === 'good') items.push({ level: 'good', text: 'Tegningen passer godt til pennen og papiret.' });
  return { level, items, suggestions, crowdSpots: a.crowdSpots || [] };
}
