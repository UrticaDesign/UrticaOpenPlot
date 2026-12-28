// core/layerFill.js
// Eget fyll for hvert lag (Urtica 26. des.: «det må være mulig å endre fyllet i hvert lag hvis det er
// flere lag»). «Fyll og skravering» gjelder alle lagene, til et lag får sitt eget. DOM-fri.
//
// Det som er valgt for et lag, ligger i params.layerFills i mønsteret laget kommer fra, med nummeret på
// laget som nøkkel. Da følger det med når laget flyttes, angres, lagres og deles. Bare det som er ulikt
// standarden, lagres. I keltiske knuter er 'band' og 'holes' båndet og rommene mellom båndene.
//
// Har mønsteret sitt eget fyll (core/ownFill.js), er mønster, avstand og vinkel fortsatt innstillingene i
// panelet når bare ett lag har fyllet. Er det flere, legges avviket for laget oppå.

import { GLOBAL_SECTIONS } from './settings.js';
import { OLD_GLOBAL_FILL } from './oldFill.js';
import { isKnotSource } from './knotFill.js';
import { autoSizes, ownFillExtended, ownFillLinked, ownFillOf } from './ownFill.js';

const FILL_SECTION = GLOBAL_SECTIONS.find((s) => s.params.some((d) => d.key === 'fillShow'));
/** Feltene i «Fyll og skravering» som kan være ulike fra lag til lag. */
export const LAYER_FILL_DEFS = FILL_SECTION.params.filter((d) => d.key !== 'fillLayers');
const DEFS = LAYER_FILL_DEFS.filter((d) => d.key);
// Fyllet i et lag tegnes med pennen til laget, til noe annet velges
const DEFAULTS = { ...Object.fromEntries(DEFS.map((d) => [d.key, d.default])), fillLayer: 'same' };
const BASE_KEYS = ['fillPattern', 'fillSpacingMm', 'fillAngleDeg'];
const SIZE_KEYS = ['fillWaveAmpMm', 'fillWaveLenMm', 'fillDotSizeMm', 'fillTileMm'];
/** Feltene som gjelder når laget er båndet eller rommene i en keltisk knute. */
const PART_SKIP = new Set(['fillShow', 'fillSource', 'fillLayer', 'fillHoles', 'fillMinAreaMm2', 'fillBackground', 'fillFaceResolutionMm']);
export const isPart = (sub) => sub === 'band' || sub === 'holes';
export const PART_DEFS = LAYER_FILL_DEFS.filter((d) => !PART_SKIP.has(d.key));

const same = (a, b) => a === b || (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < 1e-6);
const active = (g) => !!g.fillShow && g.fillShow !== 'design';

/** Fyllet som er valgt for laget, eller null. Oppsett kan komme fra en lenke, så ukjente verdier tas bort. */
export function layerFillOf(params, sub) {
  const all = params?.layerFills;
  const o = all && typeof all === 'object' && Object.hasOwn(all, sub) ? all[sub] : null;
  if (!o || typeof o !== 'object') return null;
  const out = {};
  for (const d of DEFS) {
    if (!Object.hasOwn(o, d.key)) continue;
    const v = o[d.key];
    if (d.type === 'range' ? Number.isFinite(v) : d.type === 'checkbox' ? typeof v === 'boolean' : d.options.includes(v)) out[d.key] = v;
  }
  return Object.keys(out).length ? out : null;
}
export const hasLayerFills = (params) => !!params?.layerFills && Object.keys(params.layerFills).some((sub) => layerFillOf(params, sub));

/** Setter (eller fjerner, med null) fyllet for ett lag. Returnerer den nye verdien av params.layerFills. */
export function withLayerFill(params, sub, fill) {
  const all = { ...(params.layerFills || {}) };
  delete all[sub];
  if (fill) all[sub] = fill;
  return Object.keys(all).length ? all : undefined;
}

/** Oppsett fra før «Håndtegnet» ble standard, har ikke lagret fyllet når det var parallelle linjer. */
const oldPattern = (o) => (o.fillSource === 'own' || o.fillPattern ? o : { ...o, ...OLD_GLOBAL_FILL });

/** Fyllet laget får, som et sett av de felles innstillingene. own: hva som avviker fra mønsterets eget fyll. */
function resolve(o, id, params, globals) {
  const base = { ...DEFAULTS };
  const spec = o.fillSource === 'own' ? ownFillOf(id, params) : null;
  let own = null;
  if (spec) {
    base.fillPattern = spec.pattern(params);
    base.fillSpacingMm = params[spec.spacing];
    base.fillAngleDeg = spec.angle(params) ?? 0;
    own = {
      pattern: o.fillPattern && o.fillPattern !== 'own' && o.fillPattern !== base.fillPattern ? o.fillPattern : null,
      spacingK: o.fillSpacingMm > 0 && base.fillSpacingMm > 0 ? o.fillSpacingMm / base.fillSpacingMm : 1,
      turnDeg: o.fillAngleDeg != null ? o.fillAngleDeg - base.fillAngleDeg : 0,
    };
    Object.assign(base, autoSizes(o.fillSpacingMm ?? base.fillSpacingMm, o.fillPattern ?? base.fillPattern));
  }
  return { ...globals, ...base, ...oldPattern(o), fillLayers: 'all', ownLayer: own };
}

/** Fyllet laget har nå, enten det er sitt eget eller det felles. own: mønsteret tegner fyll i dette laget. */
export function layerFillValues({ generatorId: id, params }, sub, globals, own = false) {
  const o = layerFillOf(params, sub);
  if (isPart(sub)) return { ...(layerFillOf(params, '0') ? resolve(layerFillOf(params, '0'), id, params, globals) : globals), ...o };
  if (o) return resolve(o, id, params, globals);
  if (own) {
    const v = resolve({ fillShow: 'both', fillSource: 'own' }, id, params, globals);
    if (!ownFillLinked(globals)) return v;
    for (const d of DEFS) if (!BASE_KEYS.includes(d.key) && !SIZE_KEYS.includes(d.key) && d.key !== 'fillLayer') v[d.key] = globals[d.key];
    return v;
  }
  const shared = active(globals) && globals.fillSource !== 'own' && (!isKnotSource(globals.fillSource) || id === 'celticKnot');
  return shared ? { ...globals, fillLayer: 'same' } : { ...globals, ...DEFAULTS };
}

const prune = (o) => Object.fromEntries(Object.entries(o).filter(([k, v]) => k === 'fillShow' || k === 'fillSource' || k === 'fillPattern' || !same(v, DEFAULTS[k])));

/**
 * Et valg er endret for ett lag. single: bare dette laget har mønsterets eget fyll. solo: mønsteret har
 * bare dette laget. Returnerer { fill, params }: det nye fyllet for laget, og endringer i mønsterets
 * egne innstillinger.
 */
export function changeLayerFill(entry, sub, key, value, globals, { own = false, single = true, solo = true } = {}) {
  const { generatorId: id, params } = entry;
  const old = layerFillOf(params, sub);
  if (isPart(sub)) return { fill: { ...old, [key]: value }, params: {} };
  const cur = layerFillValues(entry, sub, globals, own);
  const spec = ownFillOf(id, params);
  const canOwn = !!spec && (own || solo);
  let fill;
  if (old) fill = { ...old };
  else {
    fill = prune(Object.fromEntries(DEFS.map((d) => [d.key, cur[d.key]])));
    if (cur.fillSource === 'own') for (const k of [...BASE_KEYS, ...SIZE_KEYS]) delete fill[k];
    else if (!active(cur)) fill = { fillPattern: DEFAULTS.fillPattern };
  }
  const extra = {};
  // Fyllet kan ligge i et annet lag enn strekene: da er det slått på herfra, og slås av herfra
  const turn = (on) => { if ((solo || !own) && spec && !!spec.on(params) !== on) Object.assign(extra, on ? spec.turnOn() : spec.turnOff()); };
  if (key === 'fillShow') {
    fill.fillShow = value;
    fill.fillSource ??= canOwn ? 'own' : 'faces';
    if (fill.fillSource === 'own') turn(value !== 'design');
  } else if (key === 'fillSource') {
    fill.fillSource = value;
    if (value === 'own') {
      for (const k of [...BASE_KEYS, ...SIZE_KEYS]) delete fill[k];
      turn(true);
    } else if (cur.fillSource === 'own') {
      Object.assign(fill, { fillPattern: cur.fillPattern === 'own' ? 'hand' : cur.fillPattern, fillSpacingMm: cur.fillSpacingMm, fillAngleDeg: cur.fillAngleDeg });
      turn(false);
    }
  } else if (cur.fillSource === 'own' && spec && BASE_KEYS.includes(key)) {
    if (single) {
      delete fill[key];
      if (key === 'fillPattern' && value !== 'own') Object.assign(extra, spec.setPattern(value));
      if (key === 'fillSpacingMm') Object.assign(extra, { [spec.spacing]: value }, spec.spacingMax && params[spec.spacingMax] < value ? { [spec.spacingMax]: value } : {});
      if (key === 'fillAngleDeg') Object.assign(extra, spec.setAngle(value));
    } else if (key === 'fillPattern' && value === 'own') delete fill[key];
    else fill[key] = value;
  } else fill[key] = value;
  fill.fillShow ??= cur.fillShow;
  fill.fillSource ??= cur.fillSource;
  // Avvik fra mønsterets eget fyll lagres som de er; resten bare når de er ulike standarden
  return { fill: fill.fillSource === 'own' ? fill : prune(fill), params: extra };
}

/** Fyllet er endret i panelet for mønsteret: det siste valget gjelder, også i lag med eget fyll. */
export function panelFillChanged(id, params, key) {
  const spec = ownFillOf(id, params);
  if (!spec || !params.layerFills) return;
  const keys = new Set([spec.spacing, ...Object.keys({ ...spec.turnOn(), ...spec.turnOff(), ...spec.setPattern('parallel'), ...spec.setAngle(0) })]);
  if (!keys.has(key)) return;
  for (const sub of Object.keys(params.layerFills)) {
    const o = layerFillOf(params, sub);
    if (o?.fillSource !== 'own') continue;
    const next = { ...o };
    for (const k of BASE_KEYS) delete next[k];
    if (next.fillShow === 'design' && spec.on(params)) next.fillShow = 'both';
    params.layerFills = withLayerFill(params, sub, next);
  }
}

/** Fyllet for alle lagene i tegningen, eller null når ingen lag har sitt eget. */
export function layerFillPlan(entries, globals) {
  if (!entries.some((e) => hasLayerFills(e.params))) return null;
  const seen = new Map();
  const of = (key) => {
    if (typeof key !== 'string' || key === 'all') return null;
    if (!seen.has(key)) {
      const [k, sub] = key.split(':');
      const e = entries[k];
      const o = e && !isPart(sub) ? layerFillOf(e.params, sub) : null;
      seen.set(key, o ? resolve(o, e.generator.meta.id, e.params, globals) : null);
    }
    return seen.get(key);
  };
  const all = entries.flatMap((e, k) => Object.keys(e.params?.layerFills || {}).map((sub) => [k, sub]));
  const fills = all.map(([k, sub]) => (isPart(sub) ? { ...globals, ...layerFillOf(entries[k].params, sub) } : of(`${k}:${sub}`))).filter(Boolean);
  return {
    of,
    /** Båndet eller rommene i en knute kan ha noe annet enn resten av fyllet g. */
    part: (k, kind, g) => {
      const o = layerFillOf(entries[k]?.params, kind);
      return o ? { ...g, ...Object.fromEntries(Object.entries(o).filter(([key]) => !PART_SKIP.has(key))) } : null;
    },
    /** Må mønsterets eget fyll i laget lages (eller tas bort) i stedet for at mønsteret tegner det selv? */
    collects: (k, sub) => {
      const g = of(`${k}:${sub}`);
      if (!g) return ownFillExtended(globals);
      return !ownFillLinked(g) || ownFillExtended(g) || !!g.ownLayer?.pattern || g.ownLayer?.spacingK !== 1 || !!g.ownLayer?.turnDeg;
    },
    knots: fills.some((g) => active(g) && isKnotSource(g.fillSource)),
    usesImage: fills.some((g) => active(g) && g.fillDensityVariation === 'image'),
  };
}

/** Følger fyllet i noen av lagene et bilde? */
export const layerFillsUseImage = (params) => Object.keys(params?.layerFills || {}).some((sub) => {
  const o = layerFillOf(params, sub);
  return o?.fillDensityVariation === 'image' && (isPart(sub) || active(o));
});
