import { DICE_RECIPES } from './diceRecipes.js';
import { snapToRule } from './proportions.js';
// core/harmony.js
// «Terningen» under hver algoritme: et nytt, harmonisk design i stedet for helt tilfeldige innstillinger.
// - Hver algoritme har håndplukkede oppskrifter (core/diceRecipes.js). Ett kast velger én av dem og trekker tallene
//   innenfor smale grenser, så innstillingene alltid passer sammen.
// - Alt oppskriften ikke nevner, får standardverdien.
// - Innstillinger som er låst, eller som brukeren selv har endret, blir stående.
// DOM-fri.

/** Innstillinger som gjør beregningen tung eller tegningen tett når de øker. */
export const HEAVY_KEY = /count|steps|points|iterations|iter|samples|nodes|resolution|grid|particles|depth|levels|lines|rings|passes|seeds|nails|strokes|density|octaves|maxCircles|threads|agents|cells/i;

function triangular(rng) {
  return (rng() + rng()) / 2; // topp i midten
}

function snap(v, def) {
  const step = def.step || 0;
  let out = step ? Math.round((v - def.min) / step) * step + def.min : v;
  out = Math.max(def.min, Math.min(def.max, out));
  const dec = step && step < 1 ? Math.min(6, String(step).split('.')[1]?.length || 0) : 0;
  return dec ? Number(out.toFixed(dec)) : Math.round(out);
}

function randomRange(def, current, rng, spread = 0.35) {
  const span = def.max - def.min;
  const center = def.default ?? current ?? (def.min + def.max) / 2;
  let lo = Math.max(def.min, center - span * spread);
  let hi = Math.min(def.max, center + span * spread);
  if (HEAVY_KEY.test(def.key)) {
    // Tunge innstillinger: fra litt under til litt over standard, aldri mye mer
    lo = Math.max(def.min, center * 0.5);
    hi = Math.min(def.max, Math.max(center * 1.3, lo + (def.step || 0)));
  }
  // Egne grenser for terningen (diceMin/diceMax): holder den innenfor det som blir harmonisk
  if (def.diceMin != null) lo = Math.max(lo, def.diceMin);
  if (def.diceMax != null) hi = Math.min(hi, def.diceMax);
  if (hi < lo) hi = lo;
  let v = lo + (hi - lo) * triangular(rng);
  // Harmoniske verdier: terningen lander på hele forhold (f.eks. frekvenser 1, 2, 3 …), pluss en
  // liten fast forskyvning der det gir den langsomme vandringen (diceOffset)
  if (def.diceStep) v = Math.round(v / def.diceStep) * def.diceStep + (def.diceOffset || 0);
  return snap(v, def);
}

const between = (v, a, b) => Math.max(Math.min(a, b), Math.min(Math.max(a, b), v));

/** Ett tall mellom a og b, på feltets egne trinn. Med en proporsjonsregel velges et harmonisk tall når det finnes et innenfor. */
function pickNumber(def, [a, b], rng, rule) {
  const [lo, hi] = [Math.max(def.min, Math.min(a, b)), Math.min(def.max, Math.max(a, b))];
  let v = snap(lo + (hi - lo) * rng(), def);
  if (v < lo - 1e-9 || v > hi + 1e-9) v = snap(between(v, lo, hi), def);
  if (rule) {
    const s = snap(snapToRule(def, v, rule), def);
    if (s >= lo && s <= hi) v = s;
  }
  return v;
}

/** Kan feltet ha denne verdien i oppskriften? Brukes for å finne oppskrifter som passer med det brukeren har låst. */
function allows(spec, v) {
  if (Array.isArray(spec)) return true;
  if (spec && typeof spec === 'object') return spec.of.includes(v);
  return spec === v;
}

/** Oppskriftene som passer til det som er låst eller endret av brukeren. De med færrest konflikter vinner. */
function fittingSets(recipe, params, keep) {
  const whens = recipe.sets.filter((s) => s.when);
  // Kilden (egen tegning eller foto), snittet og lignende er brukerens valg: bare oppskriftene for det valget gjelder
  let sets = recipe.sets.filter((s) => s.when && Object.entries(s.when).every(([k, v]) => params[k] === v));
  if (!sets.length) sets = recipe.sets.filter((s) => !s.when);
  if (!sets.length) sets = whens;
  const clash = (s) => [...keep].filter((k) => k in s && !allows(s[k], params[k])).length;
  const least = Math.min(...sets.map(clash));
  return sets.filter((s) => clash(s) === least);
}

/**
 * Trekker et nytt design: en håndplukket oppskrift (core/diceRecipes.js) med tall innenfor de smale grensene i den.
 * Resten av feltene får standardverdien, så ett kast aldri bærer med seg rester fra det forrige.
 * @param {object} meta     generatorens meta
 * @param {object} params   nåværende innstillinger
 * @param {object} o
 * @param {Set<string>} [o.keep]  nøkler som ikke skal endres (låst eller endret av brukeren)
 * @param {Set<string>} [o.hidden]  nøkler som ikke vises nå (enkel visning); bare en stil eller en oppskrift kan endre dem
 * @param {number|null} [o.avoid]  nummeret på oppskriften fra forrige kast, som helst ikke skal komme to ganger på rad
 * @param {() => number} [o.random]  tilfeldighetskilde 0..1
 * @returns {{ params: object, changed: string[], preset: string|null, recipe: number|null }}
 */
export function harmonize(meta, params, { keep = new Set(), hidden = new Set(), random = Math.random, rule = null, avoid = null } = {}) {
  const recipe = DICE_RECIPES[meta.id];
  if (!recipe) return nudgeDesign(meta, params, { keep, hidden, random, rule });
  const defs = meta.params.filter((d) => d.key && d.type !== 'heading' && d.type !== 'text' && !d.hidden);
  const byKey = new Map(defs.map((d) => [d.key, d]));
  const presetDef = defs.find((d) => d.preset && meta.presets);
  // Det brukeren selv eier (kilde, sted, dato …) er merket noRandom og blir stående, med mindre oppskriftene bruker feltet
  const used = new Set([recipe.base || {}, ...recipe.sets].flatMap((r) => Object.keys(r)));
  const out = { ...params };
  for (const d of defs) if (!keep.has(d.key) && (!d.noRandom || used.has(d.key)) && d.default !== undefined) out[d.key] = d.default;
  const fits = fittingSets(recipe, params, keep);
  const others = fits.filter((s) => recipe.sets.indexOf(s) !== avoid);
  const list = others.length ? others : fits;
  const set = list[Math.floor(random() * list.length)];
  const spec = { ...recipe.base, ...set };
  delete spec.when;
  const draw = (key, s) => {
    const def = byKey.get(key);
    if (s && typeof s === 'object' && !Array.isArray(s)) return s.of[Math.floor(random() * s.of.length)];
    return Array.isArray(s) && def ? pickNumber(def, s, random, rule) : s;
  };
  // Stilen først: verdiene som hører til den, kan oppskriften så justere
  if (presetDef && presetDef.key in spec && !keep.has(presetDef.key)) out[presetDef.key] = draw(presetDef.key, spec[presetDef.key]);
  const preset = presetDef && presetDef.key in spec && meta.presets[out[presetDef.key]] ? out[presetDef.key] : null;
  if (preset) for (const [k, v] of Object.entries(meta.presets[preset])) if (!keep.has(k) && k !== 'label') out[k] = v;
  for (const [k, s] of Object.entries(spec)) if (k !== presetDef?.key && !keep.has(k)) out[k] = draw(k, s);
  const changed = Object.keys(out).filter((k) => out[k] !== params[k]);
  return { params: out, changed, preset, recipe: recipe.sets.indexOf(set) };
}

/** Reserve for algoritmer uten oppskrifter: standardverdiene med små endringer i tallene. */
function nudgeDesign(meta, params, { keep, hidden, random, rule }) {
  const out = { ...params };
  for (const def of meta.params) {
    if (!def.key || def.type === 'heading' || def.type === 'text' || def.hidden || def.noRandom || keep.has(def.key) || def.default === undefined) continue;
    out[def.key] = def.default;
    if (hidden.has(def.key) || def.type !== 'range') continue;
    const v = randomRange(def, def.default, random, 0.06);
    const s = rule && !def.diceStep ? snapToRule(def, v, rule) : v;
    out[def.key] = HEAVY_KEY.test(def.key) && s > v ? v : s;
  }
  return { params: out, changed: Object.keys(out).filter((k) => out[k] !== params[k]), preset: null, recipe: null };
}

/** Er verdien så høy at beregningen kan bli treg? (tung nøkkel og over 2× standard) */
export function isHeavyValue(def, v) {
  if (!def || def.type !== 'range' || !HEAVY_KEY.test(def.key)) return false;
  const d = def.default ?? (def.min + def.max) / 2;
  return d > 0 && v > d * 2.5 && v > def.min + (def.max - def.min) * 0.4;
}
