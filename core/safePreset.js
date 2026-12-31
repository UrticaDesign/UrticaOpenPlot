// core/safePreset.js
// Oppsett fra lenker, QR-koder og filer kan være laget av hvem som helst. cleanSetup() slipper bare
// gjennom innstillinger programmet kjenner, med riktig type og innenfor rimelige grenser. Farger må være
// ekte fargekoder, ellers brukes standardfargen.

import { GLOBAL_PARAMS } from './settings.js';
import { IMAGE_SECTION } from './imageSampler.js';
import { MAP_SECTION, splitScaleMode } from './mapContext.js';
import { LAYER_FILL_DEFS } from './layerFill.js';
import { SHAPES } from './shapes.js';
import { cleanWidth } from './penInfo.js';
import { oldStrokes } from './penTypes.js';
import { oldTiles } from './tiles.js';
import { HAND_STYLES } from './handDrawn.js';
import { areaFillsOf, removedLayersOf, removedPensOf } from './stageEdits.js';
import { cleanLineEdits } from './lineEdits.js';
import { withOldFill } from './oldFill.js';
import { withOldGaps } from './closeGaps.js';
import { haloOf } from './halo.js';
import { hasLevels, storedLevel } from './gradualDetail.js';
import { mapPlaceOf } from './mapAreas.js';

export const isHexColor = (c) => typeof c === 'string' && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(c);

/** Verdier der standarden er en fargekode, må selv være en fargekode. */
export function safeColors(values, defaults) {
  const out = { ...(values || {}) };
  for (const [k, d] of Object.entries(defaults || {})) {
    if (isHexColor(d) && k in out && !isHexColor(out[k])) out[k] = d;
  }
  return out;
}

/**
 * Stedslistene (kartområde og stjernekart) kan endres. Står et ukjent sted i et lagret oppsett, en lenke
 * eller en fil, blir det «eget sted»: koordinatene i oppsettet gjelder fortsatt. Endrer values.
 */
export function knownPlaces(values, defs) {
  for (const d of defs || []) {
    if ((d.key === 'mapPreset' || d.key === 'place') && values && d.key in values && d.options.includes('custom') && !d.options.includes(values[d.key])) values[d.key] = 'custom';
  }
  return values;
}

const FERN_SPECIES = ['bracken', 'maleFern', 'ladyFern', 'ostrichFern', 'oakFern', 'polypody', 'hardFern', 'spleenwort', 'hartsTongue', 'mixedFerns'];

/** Bregnene fikk sin egen algoritme (Urtica 27. des.): oppsett med en bregne fra «Blader og bregner» åpnes der. */
export function movedDesign(e) {
  return e?.generatorId === 'leafVeins' && FERN_SPECIES.includes(e.params?.species) ? { ...e, generatorId: 'ferns' } : e;
}

/** Flere lag enn dette i ett oppsett er neppe en tegning. */
export const MAX_LAYERS = 60;
const MAX_TEXT = 500_000; // filer kan ha lange tekster; koder er allerede små
const GLOBAL_DEFS = [...GLOBAL_PARAMS, ...IMAGE_SECTION.params, ...MAP_SECTION.params];
const PAPER_BACKGROUND = GLOBAL_DEFS.find((d) => d.key === 'paperBackground');
const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : undefined);
const number = (v, lo, hi) => {
  const n = typeof v === 'number' || (typeof v === 'string' && v.trim()) ? Number(v) : NaN;
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : undefined;
};

/**
 * Hvor langt utenfor glidebryteren et tall kan ligge. Man kan skrive inn verdier utenfor spennet, så litt
 * må slippe gjennom. Mot null stoppes det før: en avstand på 0 mm kan gi uendelig mange streker.
 */
export function numberLimits(def) {
  if (def.type === 'number') return [def.min, def.max];
  const span = def.max - def.min;
  return [def.min > 0 ? def.min / 2 : def.min === 0 ? 0 : def.min - span, def.max + span];
}

/** Verdien slik den kan brukes, eller undefined når den ikke passer feltet. */
export function cleanValue(def, v) {
  if (def.type === 'range' || def.type === 'number') return number(v, ...numberLimits(def));
  if (def.type === 'checkbox') return typeof v === 'boolean' ? v : v === 1 || v === 0 ? !!v : undefined;
  if (hasLevels(def)) return storedLevel(def, v);
  if (def.type === 'select') return typeof v === 'string' || typeof v === 'number' ? [...def.options, ...(def.legacy ?? [])].find((o) => String(o) === String(v)) : undefined;
  if (def.type === 'text') return text(v, MAX_TEXT);
  return undefined;
}

function cleanValues(defs, values) {
  const out = {};
  if (!isObject(values)) return out;
  for (const d of defs) {
    if (!d.key || !Object.hasOwn(values, d.key)) continue;
    const v = cleanValue(d, values[d.key]);
    if (v !== undefined) out[d.key] = v;
  }
  return out;
}

const point = (p, max) => (Array.isArray(p) && Math.abs(p[0]) <= max && Math.abs(p[1]) <= max ? [Number(p[0]), Number(p[1])] : null);
/** Linjer som lister av punkter. Ugyldige punkter tas bort. */
function cleanLines(lines, max) {
  let left = 400_000;
  return (Array.isArray(lines) ? lines.slice(0, 20_000) : []).map((l) => {
    const pts = (Array.isArray(l) ? l.slice(0, left) : []).map((p) => point(p, max)).filter(Boolean);
    left -= pts.length;
    return pts;
  }).filter((l) => l.length > 1);
}

const filled = (list) => (list.length ? list : undefined);

/** Det som ligger i de felles innstillingene uten et vanlig felt i panelet. */
const EXTRA_GLOBALS = {
  seed: (v) => number(v, -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER),
  singleColorHex: (v) => (isHexColor(v) ? v : undefined),
  penColors: (v) => (Array.isArray(v) ? v.slice(0, 200).map((c) => (isHexColor(c) ? c : '')) : undefined),
  penWidths: (v) => (Array.isArray(v) ? v.slice(0, 200).map((w) => cleanWidth(w)) : undefined),
  eraseMarks: (v) => (Array.isArray(v) ? v.slice(0, 50_000).filter((m) => point(m, 5000) && m[2] > 0 && m[2] <= 200).map((m) => [Number(m[0]), Number(m[1]), Number(m[2]), m[3] ? 1 : 0, ...(Number.isInteger(m[4]) && m[4] >= 0 && m[4] < MAX_LAYERS ? [m[4]] : [])]) : undefined),
  // Det som er tatt bort eller endret for hånd i designvinduet
  areaFills: (v) => filled(areaFillsOf({ areaFills: v })),
  removedPens: (v) => filled(removedPensOf({ removedPens: v })),
  handGuidesOff: (v) => (v === true ? true : undefined),
  lineEdits: (v) => (Array.isArray(v) ? cleanLineEdits(v) : undefined),
  tidyReachMm: (v) => number(v, 0.2, 3),
  customShape: (v) => {
    const rings = cleanLines(v?.rings, 10_000);
    return rings.length ? { name: text(v.name, 200) ?? '', source: text(v.source, 20) ?? '', rings } : undefined;
  },
  signatureSvg: (v) => {
    const lines = cleanLines(v?.lines, 1000);
    return lines.length ? { name: text(v.name, 200) ?? '', aspect: number(v.aspect, 0.01, 200) ?? 1, lines } : undefined;
  },
  designName: (v) => text(v, 200),
  profileCheck: (v) => (typeof v === 'boolean' ? v : undefined),
  paperTurnWait: (v) => (typeof v === 'boolean' ? v : undefined),
  paperBeforeInvert: (v) => cleanValue(PAPER_BACKGROUND, v),
  toneSizeMm: (v) => number(v, 0.1, 500),
  toneStrength: (v) => number(v, 0, 1),
  toneSoftness: (v) => number(v, 0, 1),
  eraserSizeMm: (v) => number(v, 0.1, 500),
};
export const EXTRA_GLOBAL_KEYS = Object.keys(EXTRA_GLOBALS);

// Knuten hadde sitt eget fyll en kort tid. moveKnotFill() flytter det til de felles innstillingene
const fillDef = (key) => LAYER_FILL_DEFS.find((d) => d.key === key);
const OLD_KNOT_DEFS = [
  { key: 'knotFill', type: 'select', options: ['none', 'band', 'holes', 'both'] },
  { ...fillDef('fillPattern'), key: 'knotFillPattern' },
  { ...fillDef('fillSpacingMm'), key: 'knotFillSpacingMm' },
  { ...fillDef('fillAngleDeg'), key: 'knotFillAngleDeg' },
];

function cleanParams(gen, params) {
  const { meta } = gen;
  const own = withOldFill(meta.id, isObject(params) ? params : {});
  const values = knownPlaces({ ...withOldGaps(meta.id, gen.upgradeParams ? gen.upgradeParams(own) : own) }, meta.params);
  const out = cleanValues(meta.id === 'celticKnot' ? [...meta.params, ...OLD_KNOT_DEFS] : meta.params, values);
  if (isObject(values.layerFills)) {
    const fills = Object.entries(values.layerFills)
      .filter(([sub]) => /^(\d{1,3}|band|holes)$/.test(sub))
      .map(([sub, fill]) => [sub, cleanValues(LAYER_FILL_DEFS, fill)])
      .filter(([, fill]) => Object.keys(fill).length);
    if (fills.length) out.layerFills = Object.fromEntries(fills);
  }
  const removed = filled(removedLayersOf(values));
  if (removed) out.removedLayers = removed;
  return out;
}

function cleanArea(v) {
  if (['global', 'inside', 'outside', 'all'].includes(v) || mapPlaceOf(v)) return v;
  const own = /^shape(?:out)?:(\w+)$/.exec(typeof v === 'string' ? v : '');
  return own && SHAPES.includes(own[1]) ? v : 'global';
}

/** Det et lag i stabelen har for seg selv utenom innstillingene: område, farge, hånd og luft rundt. */
export const layerLook = (e) => ({
  shapeArea: cleanArea(e.shapeArea),
  color: isHexColor(e.color) ? e.color : undefined,
  hand: HAND_STYLES.includes(e.hand) ? e.hand : undefined,
  haloMm: haloOf(e.haloMm) || undefined,
});

/**
 * Et oppsett fra en lenke, kode eller fil, med bare kjente innstillinger og gyldige verdier.
 * getGenerator(id) slår opp algoritmen. Kaster feil når algoritmen er ukjent.
 */
export function cleanSetup(preset, getGenerator) {
  const known = (id) => typeof id === 'string' && getGenerator(id).meta.id === id;
  const at = movedDesign(preset);
  if (!known(at?.generatorId)) throw new Error(`Ukjent algoritme: ${String(at?.generatorId).slice(0, 60)}`);
  const g = isObject(preset.globals) ? knownPlaces(splitScaleMode(oldTiles(oldStrokes({ ...preset.globals }), preset.generatorId)), MAP_SECTION.params) : {};
  const globals = cleanValues(GLOBAL_DEFS, g);
  for (const [key, clean] of Object.entries(EXTRA_GLOBALS)) {
    const v = Object.hasOwn(g, key) ? clean(g[key]) : undefined;
    if (v !== undefined) globals[key] = v;
  }
  const out = { app: 'UrticaOpenPlot', generatorId: at.generatorId, params: cleanParams(getGenerator(at.generatorId), at.params), globals };
  if (Array.isArray(preset.stack)) {
    const stack = preset.stack.slice(0, MAX_LAYERS).map(movedDesign).filter((e) => known(e?.generatorId));
    if (stack.length > 1) {
      out.stack = stack.map((e) => ({ generatorId: e.generatorId, params: cleanParams(getGenerator(e.generatorId), e.params), enabled: e.enabled !== false, ...layerLook(e) }));
    }
  }
  return out;
}
