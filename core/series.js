// core/series.js
// Serier på ett ark: hver kopi viser et nytt trinn av den samme tegningen, med en liten etikett under. DOM-fri.

import { BASIC_FIELDS } from './basicFields.js';
import { isRelevant } from './relevance.js';
import { formatShown, sliderScale } from './sliderScale.js';
import { t } from './i18n.js';
import { hasLevels, levelSlider } from './gradualDetail.js';
import { textPolylines, textWidth } from './strokeFont.js';

const KINDS = ['species', 'kind', 'laying'];
const asks = (value, params) => (typeof value === 'function' ? !!value(params) : !!value);
const roleOf = ({ generator: g, params: own }, mode) => {
  const params = { ...Object.fromEntries(g.meta.params.filter((d) => d.key).map((d) => [d.key, d.default])), ...own };
  const defs = g.meta.params.filter((d) => d.key);
  // Feltene som gjelder nå, går foran: et verktøy kan ha egne felt for foto
  const now = defs.filter((d) => isRelevant(d, params));
  const find = (kind) => stepIn(now, kind) ?? (kind === 'fantasy' && asks(g.meta.usesImage, params) ? defs.find((d) => d.key === 'photoFantasy') : null) ?? (kind === 'fantasy' ? stepIn(defs, kind) : null);
  // En avlesning av et foto endrer seg ikke med frøet. Uten egne varianter vises fantasien i stedet.
  return find(mode) ?? (asks(g.meta.seedless, params) ? (ownSteps(g.meta, params) ?? find('fantasy')) : null);
};
/** Et verktøy uten tilfeldighet kan si hva som skal endres fra kopi til kopi: meta.series(params) → [felt, verdier]. */
const ownSteps = (meta, params) => {
  if (!meta.series) return null;
  const steps = meta.series(params);
  if (!steps) return null;
  const [key, values] = steps;
  return { key, values, labels: meta.params.find((d) => d.key === key)?.labels };
};
const stepIn = (defs, mode) => {
  if (mode === 'fantasy') return defs.find((d) => ['fantasy', 'photoFantasy'].includes(d.key));
  if (mode === 'detail') return defs.find((d) => ['detail', 'photoDetail'].includes(d.key) && d.type === 'select');
  if (mode === 'kind') return defs.find((d) => KINDS.includes(d.key) && d.type === 'select');
  if (mode === 'variation') return defs.find((d) => /Variation$/.test(d.key) && d.key !== 'fantasyVariation' && d.type === 'range' && d.step === 1);
  return null;
};

/** Innstillingene som kan endres litt for hver kopi: tallene som gjelder for designet slik det er nå. */
// Størrelse og dreining av hele designet (design…) styres heller av «Litt etter litt»
export function changeable({ generator: g, params: own }) {
  const params = { ...Object.fromEntries(g.meta.params.filter((d) => d.key).map((d) => [d.key, d.default])), ...own };
  return g.meta.params.map((d) => (hasLevels(d) ? levelSlider(d) : d)).filter((d) => d.key && d.type === 'range' && !d.key.startsWith('design') && isRelevant(d, params));
}
/** Innstillingen brukeren har valgt, eller den første av hovedinnstillingene når den ikke finnes i verktøyet. */
export function changeField(entries, key, fallback = true) {
  for (const [at, e] of entries.entries()) {
    const def = key && key !== 'auto' && changeable(e).find((d) => d.key === key);
    if (def) return { at, def };
  }
  if (!fallback) return null;
  const defs = changeable(entries[0]).filter((d) => d.flip !== 'percent'); // detaljnivået bare når det er valgt
  const def = (BASIC_FIELDS[entries[0].generator.meta.id] || []).map((k) => defs.find((d) => d.key === k)).find(Boolean) || defs[0];
  return def ? { at: 0, def } : null;
}
const valueAt = (def, fromPct, toPct, t) => {
  if (def.flip) {
    // Samme vei og samme skala som skyveren i panelet
    const { min, max, fromPos } = sliderScale(def);
    const v = fromPos(min + ((max - min) * (fromPct + (toPct - fromPct) * t)) / 100);
    return Math.max(def.min, Math.min(def.max, v));
  }
  const v = def.min + ((def.max - def.min) * (fromPct + (toPct - fromPct) * t)) / 100;
  const step = def.step || 1;
  return Number(Math.max(def.min, Math.min(def.max, def.min + Math.round((v - def.min) / step) * step)).toFixed(4));
};
/** «Rutestørrelse (mm)» blir «Rutestørrelse» på etiketten. */
const shortName = (def, lang) => t(def.label, lang).split(/[:(]/)[0].trim();

/** En eller to innstillinger som endres gradvis. I et rutenett endres den første bortover og den andre nedover. */
function changeStep(g, entries, k, n, progress) {
  const a = changeField(entries, g.seriesKeyA || 'auto');
  const picked = changeField(entries, g.seriesKeyB, false);
  const b = picked && a && picked.at === a.at && picked.def === a.def ? null : picked;
  if (!a) return null;
  let ta = progress ?? (n > 1 ? k / (n - 1) : 0), tb = ta;
  const cols = g.multiUpCols ?? 1, rows = g.multiUpRows ?? 1;
  if (b && ['grid', 'mirror', 'rotate'].includes(g.multiUpLayout || 'grid') && cols > 1 && rows > 1) {
    ta = (k % cols) / (cols - 1);
    tb = Math.floor(k / cols) / (rows - 1);
  }
  const lang = g.uiLang || 'nb';
  const out = entries.slice();
  const label = [];
  const put = ({ at, def }, from, to, t01) => {
    const v = valueAt(def, from, to, t01);
    out[at] = { ...out[at], params: { ...out[at].params, [def.key]: v } };
    label.push(`${shortName(def, lang)} ${def.flip ? formatShown(def, v) : v}`);
  };
  put(a, g.seriesFromA ?? 10, g.seriesToA ?? 90, ta);
  if (b) put(b, g.seriesFromB ?? 10, g.seriesToB ?? 90, tb);
  return { entries: out, newSeed: false, label: label.join(', ') };
}

export const seriesOn = (g) => !!g.series && g.series !== 'none';

// «Ulike arter på samme ark» er ikke en egen art
const choices = (def) => def.options.filter((o) => o !== 'mixed');

/** Hvor mange kopier serien trenger, og rutenettet når brukeren ikke har valgt kolonner og rader selv. */
export function seriesGrid(g, entries, b) {
  if (!seriesOn(g) || (g.multiUpLayout || 'grid') !== 'grid' || (g.multiUpCols ?? 1) * (g.multiUpRows ?? 1) > 1) return g;
  const role = entries.map((e) => roleOf(e, g.series)).find(Boolean);
  const n = g.series === 'change' ? (changeField(entries, g.seriesKeyB, false) ? 16 : 9) : role?.type === 'select' ? Math.min(12, choices(role).length) : role?.labels ? Math.min(12, role.values.length) : 6;
  // Rutene skal ha omtrent samme form som arket, og ingen rader skal stå tomme
  let best = null;
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const cost = Math.abs(Math.log((b.w / cols) / (b.h / rows) / 0.8)) + (cols * rows - n) * 0.35;
    if (!best || cost < best.cost) best = { cost, cols, rows };
  }
  return { ...g, multiUpCols: best.cols, multiUpRows: best.rows, cutMarks: false, seriesCount: n };
}

/** Trinn k av n: innstillingene til hver algoritme, frøet som skal brukes, og teksten under. */
export function seriesStep(g, entries, k, n, progress = null) {
  const change = g.series === 'change' ? changeStep(g, entries, k, n, progress) : null;
  if (change) return change;
  const at = entries.findIndex((e) => roleOf(e, g.series));
  const lang = g.uiLang || 'nb';
  const variant = `${t('Variant', lang)} ${k + 1}`;
  if (at < 0) return { entries, newSeed: true, label: variant };
  const e = entries[at];
  const def = roleOf(e, g.series);
  const params = { ...e.params };
  let label = variant;
  if (def.values) {
    params[def.key] = def.values[k % def.values.length];
    const name = def.labels?.[params[def.key]];
    if (name) label = t(name, lang).split(/[:(]/)[0].trim();
  } else if (/fantasy$/i.test(def.key)) {
    params[def.key] = n > 1 ? Math.round((100 * k) / (n - 1)) : 0;
    label = `${t('Fantasi', lang)} ${params[def.key]}`;
    // Uten en fiktiv del har fantasien ingenting å virke på i et foto
    const fiction = e.generator.meta.params.find((d) => d.key === (def.key === 'photoFantasy' ? 'photoFiction' : 'fiction'));
    const usesImage = typeof e.generator.meta.usesImage === 'function' ? e.generator.meta.usesImage(e.params) : e.generator.meta.usesImage;
    if (fiction && usesImage && (params[fiction.key] ?? 'none') === 'none') params[fiction.key] = ['grow', 'echo'].find((o) => fiction.options.includes(o)) ?? 'none';
  } else if (def.type === 'select') {
    const options = choices(def);
    params[def.key] = options[k % options.length];
    // Et treslag eller en art kan ha sitt eget sett med innstillinger
    if (def.preset) Object.assign(params, e.generator.meta.presets?.[params[def.key]]);
    // Navnet er nok: «Bøk: ovalt blad med bølget kant» blir «Bøk»
    label = /detail$/i.test(def.key) ? `${t('Nivå', lang)} ${(k % options.length) + 1}` : t(def.labels?.[params[def.key]] ?? params[def.key], lang).split(/[:(]/)[0].trim();
  } else {
    const span = def.max - def.min + 1;
    params[def.key] = def.min + ((((e.params?.[def.key] ?? def.default) - def.min + k) % span) + span) % span;
    label = `${t('Variant', lang)} ${params[def.key]}`;
  }
  return { entries: entries.map((q, i) => (i === at ? { ...q, params } : q)), newSeed: false, label };
}

/** Etiketten midt under en rute. Lange navn krympes så de får plass. */
export function seriesLabel(text, x, y, w, size) {
  const s = Math.min(size, (size * w) / Math.max(1, textWidth(text, size, { keepCase: true })));
  return textPolylines(text, x + (w - textWidth(text, s, { keepCase: true })) / 2, y - s * 0.4, s, { keepCase: true });
}
