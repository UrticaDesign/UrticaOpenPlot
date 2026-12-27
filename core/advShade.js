// core/advShade.js
// Avansert skyggelegging: skygge på alle tegninger, også dem som ikke har «Lys og skygge» selv. DOM-fri.
//
// Mønstre med egne flater i rommet (brostein, skjell, knokler …) har allerede skyggelegging (core/light.js). Da er de to
// stedene én og samme skygge: strekmåte, lys, styrke, avstand og retning skrives begge steder (linkShade), mønsteret tegner
// skyggen selv, og valgene som bare finnes her, følger med som params.shadeMore. Så lenge ingen av dem er endret, blir
// tegningen nøyaktig som før. For andre tegninger får flatene buk her (core/relief.js) og skyggelegges med den samme koden.

import { faceRegions, knotRegions } from './globalFill.js';
import { isLit } from './light.js';
import { ringsBounds } from './fillEngine.js';
import { joinPolylines } from './optimizer.js';
import { createRng, hashSeed } from './prng.js';
import { isRelevant } from './relevance.js';
import { relief } from './relief.js';
import { shadeTones, toneLayers } from './shade.js';
import { STROKE_DEFAULTS, isCrafted } from './shadeStyles.js';
import { shapeRings } from './shapes.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const MAX_INDEX = 11;
const MAX_PLATES = 4000;

/** Feltene som er de samme her og i mønstrene: [her, i mønsteret]. */
const LIGHT = [['advLightDeg', 'lightDeg'], ['advLightHeightDeg', 'lightHeightDeg']];
const BASICS = [['advStyle', 'shade'], ...LIGHT, ['advPct', 'shadePct'], ['advSpacingMm', 'shadeSpacingMm'], ['advAngleDeg', 'shadeAngleDeg'], ['advCast', 'castShadow']];

/** Valgene som bare finnes her, med verdien som ikke endrer noe. */
export const ADV_EXTRAS = { advFollowLight: false, advCrossCount: 2, advCrossDeg: 72, advSoftPct: 0, advLamp: false, advLampMm: 60, advMidPct: 0, advHighlightPct: 40, advReflectPct: 0, advEdgePct: 0, advContrastPct: 100, advTones: 0, advWobblePct: 0, ...STROKE_DEFAULTS, advLayer: 'own' };

/** Ferdige uttrykk. Hvert av dem setter alle feltene under, så et nytt valg aldri arver noe fra det forrige. */
const look = (o) => ({ ...ADV_EXTRAS, advLayer: undefined, advStyle: 'form', advLightHeightDeg: 40, advPct: 100, advSpacingMm: 0.7, advAngleDeg: 30, advCast: false, ...o });
export const SHADE_LOOKS = {
  soft: look({ advSpacingMm: 0.8, advMidPct: 45, advHighlightPct: 45, advReflectPct: 40, advSoftPct: 60 }),
  etching: look({ advStyle: 'cross', advCrossCount: 3, advCrossDeg: 60, advSpacingMm: 0.6, advMidPct: 35, advHighlightPct: 35, advReflectPct: 35, advEdgePct: 40 }),
  comic: look({ advStyle: 'straight', advAngleDeg: 45, advSpacingMm: 0.8, advTones: 2, advContrastPct: 130, advCast: true }),
  whimsy: look({ advStyle: 'scribble', advSpacingMm: 0.9, advSoftPct: 60, advPct: 115 }),
  stipple: look({ advStyle: 'dots', advSpacingMm: 0.7, advMidPct: 30, advHighlightPct: 50, advReflectPct: 40, advEdgePct: 30 }),
  copper: look({ advStyle: 'engrave', advSpacingMm: 0.75, advWeightMm: 0.8, advAngleDeg: 20, advMidPct: 30, advHighlightPct: 40, advReflectPct: 45, advEdgePct: 20 }),
  lozenge: look({ advStyle: 'lozenge', advSpacingMm: 0.75, advAngleDeg: 25, advCrossDeg: 50, advReflectPct: 25, advEdgePct: 25 }),
  banknote: look({ advStyle: 'waves', advSpacingMm: 0.7, advAngleDeg: 0, advWaveMm: 0.6, advWaveLenMm: 5, advMidPct: 55, advHighlightPct: 25 }),
  woodcut: look({ advStyle: 'woodcut', advSpacingMm: 0.9, advWeightMm: 1.4, advAngleDeg: 35, advTaperPct: 90, advContrastPct: 130, advVaryPct: 60 }),
  renaissance: look({ advStyle: 'bracelet', advSpacingMm: 0.7, advStrokeMm: 6, advBendPct: 45, advTurnDeg: 12, advReflectPct: 30, advWobblePct: 15 }),
  sketchbook: look({ advStyle: 'patches', advSpacingMm: 0.8, advStrokeMm: 7, advTurnDeg: 35, advBendPct: 15, advOverlapPct: 45, advWobblePct: 25, advMidPct: 25 }),
  penstrokes: look({ advStyle: 'ticks', advSpacingMm: 0.7, advStrokeMm: 2.5, advTurnDeg: 25, advVaryPct: 60, advMidPct: 20 }),
  drama: look({ advLightHeightDeg: 25, advPct: 110, advSpacingMm: 0.6, advContrastPct: 125, advLamp: true, advLampMm: 80, advCast: true }),
};
export const LOOK_LABELS = { own: 'Egne valg', soft: 'Myk blyant', etching: 'Radering med krysskravering', comic: 'Tegneserie med harde toner', whimsy: 'Løs og leken', stipple: 'Prikket', copper: 'Kobberstikk', lozenge: 'Gravering med ruter og prikker', banknote: 'Pengeseddel', woodcut: 'Tresnitt', renaissance: 'Renessansetegning', sketchbook: 'Skissebok', penstrokes: 'Små pennestrøk', drama: 'Dramatisk lampelys' };

/** Feltene som et ferdig uttrykk bestemmer. Endres ett av dem, er det «Egne valg». */
export const LOOK_KEYS = new Set(Object.keys(SHADE_LOOKS.soft).filter((k) => SHADE_LOOKS.soft[k] !== undefined));
/** Endringene et uttrykk gir. */
export const lookChanges = (id) => Object.fromEntries(Object.entries(SHADE_LOOKS[id] ?? {}).filter(([, v]) => v !== undefined));

export const advOn = (g) => !!g.advSource && g.advSource !== 'none';
export const advUsesImage = (g) => g.advSource === 'image';

/** Har mønsteret egen skyggelegging, og kan den brukes med disse innstillingene? */
export function hasOwnShade(meta, params) {
  const def = meta.params.some((d) => d.key === 'lightHeightDeg') && meta.params.find((d) => d.key === 'shade');
  return !!def && isRelevant(def, params);
}

/**
 * Holder skyggen her og skyggen i mønsteret like. entries: [{ meta, params, active }], lagene i stabelen.
 * from: 'globals' når noe er endret her, 'params' når noe er endret i mønsteret (eller et mønster er åpnet).
 * @returns {{ globals: object, params: Map, own: boolean }} endringene, og om det aktive mønsteret tegner skyggen selv
 */
export function linkShade(g, entries, from = 'params') {
  const globals = {};
  const params = new Map();
  const now = (key) => globals[key] ?? g[key];
  const auto = g.advSource === 'auto';
  const put = (e, change) => {
    const diff = Object.fromEntries(Object.entries(change).filter(([k, v]) => e.params[k] !== v));
    if (Object.keys(diff).length) params.set(e, { ...params.get(e), ...diff });
  };
  const lit = entries.filter((e) => hasOwnShade(e.meta, e.params));
  const active = lit.find((e) => e.active);
  // Skygge som ble slått på herfra, slås av igjen når den ikke lenger styres herfra
  if (!auto) for (const e of lit) if (e.params.shadeByAdv) put(e, { shade: 'none', shadeByAdv: false });
  if (!advOn(g)) return { globals, params, own: false };
  const pairs = auto ? BASICS : LIGHT;
  // Mønsteret som er åpent, viser sine egne verdier også her
  if (from === 'params' && active && isLit(active.params)) for (const [a, b] of pairs) if (g[a] !== active.params[b]) globals[a] = active.params[b];
  for (const e of lit) {
    if (auto && !isLit(e.params)) put(e, { shadeByAdv: true });
    // Skjelettene fra plansjer har originalens skygge til noe endres her. Da følger skyggen lyset
    if (auto && from === 'globals' && e.params.plateTone === 'plate') put(e, { plateTone: 'light' });
    if (auto || isLit(e.params)) put(e, Object.fromEntries(pairs.map(([a, b]) => [b, now(a)])));
  }
  return { globals, params, own: auto && !!active };
}

/** Hvor lampen henger. Det samme stedet som sola tegnes på arket. */
export function lampAt(g, b) {
  const far = Math.cos((g.advLightHeightDeg * Math.PI) / 180) * Math.min(b.w, b.h) * 0.48;
  const a = (g.advLightDeg * Math.PI) / 180;
  return { x: b.x + b.w / 2 + Math.sin(a) * far, y: b.y + b.h / 2 - Math.cos(a) * far, z: g.advLampMm, reach: Math.min(b.w, b.h) };
}

/** Valgene som legges oppå den vanlige skyggen (core/shade.js), eller null når ingen av dem er endret. */
export function shadeMoreOf(g, b) {
  if (!advOn(g)) return null;
  const v = { ...ADV_EXTRAS };
  for (const k of Object.keys(v)) v[k] = g[k] ?? v[k];
  // Høylyset synes bare sammen med mellomtonene, og høyden på lampen bare når den er på
  // Målene på strøkene brukes bare av strekmåtene i core/shadeStyles.js
  const idle = new Set(['advLayer', 'advLampMm', 'advHighlightPct', ...Object.keys(STROKE_DEFAULTS)]);
  if (Object.keys(v).every((k) => idle.has(k) || v[k] === ADV_EXTRAS[k]) && v.advLayer !== 'tones' && !isCrafted(g.advStyle)) return null;
  return {
    sheet: b,
    followLight: v.advFollowLight,
    crossCount: v.advCrossCount,
    crossDeg: v.advCrossDeg,
    soft: v.advSoftPct / 100,
    lamp: v.advLamp ? lampAt(g, b) : null,
    mid: v.advMidPct / 100,
    highlight: v.advHighlightPct / 100,
    reflect: v.advReflectPct / 100,
    edge: v.advEdgePct / 100,
    contrast: v.advContrastPct / 100,
    tones: v.advTones,
    wobble: v.advWobblePct / 100,
    stroke: Object.fromEntries(Object.keys(STROKE_DEFAULTS).map((k) => [k, v[k]])),
    penMm: clamp(g.penWidthMm ?? 0.3, 0.1, 2),
    split: v.advLayer === 'tones',
  };
}

/** Innstillingene i den formen core/shade.js bruker. */
const shadeParams = (g, b) => ({ ...Object.fromEntries(BASICS.map(([a, k]) => [k, g[a]])), shadeMore: shadeMoreOf(g, b) });

/**
 * Legger skyggen på tegningen.
 * @param {Array} layers  lagene som skal ha skygge (med fyll)
 * @param {object} o  drawn: lagene uten fyll, der flatene hentes. ownShade(stackIndex): mønsteret har tegnet skyggen selv. sampler: bildet
 */
export function applyAdvShade(layers, g, b, seed = 1, { drawn = layers, ownShade = () => false, sampler = null } = {}) {
  if (!advOn(g)) return layers;
  const rest = drawn.filter((l) => l.guide !== 'own' && !l.shade && !(g.advSource === 'auto' && ownShade(l.stackIndex)));
  const p = shadeParams(g, b);
  const solids = isLit(p) ? solidsOf(rest, g, b, seed, sampler) : [];
  const made = solids.length ? toneLayers(shadeTones(p, solids, { seed })) : [];
  if (g.advLayer !== 'same') return addLayers(layers, made);
  // Samme penn som mønsteret: skyggen legges i det første laget fra samme algoritme
  const out = layers.filter((l) => !l.shade).map((l) => ({ ...l }));
  for (const l of [...layers.filter((q) => q.shade), ...made]) {
    const to = out.find((q) => !q.guide && l.stackIndex !== undefined && q.stackIndex === l.stackIndex) ?? out.find((q) => !q.guide);
    if (to) to.polylines = [...to.polylines, ...l.polylines];
    else out.push(l);
  }
  return out;
}

/** Nye lag etter de andre. Er alle plassene brukt, havner de i det siste. */
export function addLayers(layers, more) {
  const out = [...layers];
  for (const l of more) {
    const layerIndex = Math.min(MAX_INDEX, out.reduce((m, q) => Math.max(m, q.layerIndex ?? -1), -1) + 1);
    const at = out.findIndex((q) => !q.guide && q.layerIndex === layerIndex);
    if (at < 0) out.push({ ...l, layerIndex });
    else out[at] = { ...out[at], polylines: [...out[at].polylines, ...l.polylines] };
  }
  return out;
}

function solidsOf(input, g, b, seed, sampler) {
  if (g.advSource === 'image') return sampler ? [imageSolid(sampler, b)] : [];
  if (g.advSource === 'area' && !['edge', 'facet'].includes(g.advBody)) return [dome(b, ((g.advHeightPct ?? 100) / 100) * (g.advBody === 'hollow' ? -1 : 1))];
  return bodies(shadePlates(input, g, b, seed), g, seed);
}

/** Flatene som skyggen legges på, som ringer. */
export function shadePlates(input, g, b, seed = 1) {
  const least = g.advMinAreaMm2 ?? 10;
  const sheet = [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]];
  const guides = g.advSource === 'auto' ? input.filter((l) => l.guide) : [];
  const knots = new Set(guides.map((l) => l.group));
  const layers = input.filter((l) => !l.guide && !knots.has(l.stackIndex));
  /** Rommet rundt hele tegningen når ut til kanten på alle sider. */
  const around = (r) => {
    const q = ringsBounds(r.rings);
    return r.touches && q.w > b.w * 0.8 && q.h > b.h * 0.8;
  };
  const faces = () => faceRegions(layers, null, b, { fillMinAreaMm2: least, fillBackground: !!g.advBackground }).filter((r) => g.advBackground || !around(r)).map((r) => r.rings);
  let plates;
  if (g.advSource === 'area') plates = [[sheet]];
  else if (g.advSource === 'shape') plates = [(g.shapeType && g.shapeType !== 'none' && shapeRings(g, b, seed, 0)) || [sheet]];
  else if (g.advSource === 'faces') plates = faces();
  else {
    plates = closedShapes(layers, least);
    if (g.advSource === 'auto') {
      // Er de fleste formene tegnet i biter eller delvis skjult, brukes rommene mellom strekene i stedet
      const sum = (list) => list.reduce((m, rings) => m + areaOf(rings[0]), 0);
      const rooms = faces();
      if (sum(plates) < sum(rooms) * 0.5) plates = rooms;
    }
    // I keltiske knuter er det båndene som buer
    if (guides.length) plates = [...plates, ...knotRegions(guides, 'band', b, { fillSpacingMm: g.advSpacingMm }).map((r) => r.rings)];
  }
  const share = (g.advSharePct ?? 100) / 100;
  if (share < 1) {
    const rng = createRng(hashSeed(seed, 7301));
    plates = plates.filter(() => rng.random() < share);
  }
  return plates.slice(0, MAX_PLATES);
}

const areaOf = (ring) => Math.abs(ring.reduce((s, [x, y], i) => s + x * ring[(i + 1) % ring.length][1] - y * ring[(i + 1) % ring.length][0], 0)) / 2;

/** De lukkede formene, de største først, så de små ligger oppå dem. */
function closedShapes(layers, least) {
  const out = [];
  const closed = (pl) => pl.length > 3 && Math.hypot(pl[0][0] - pl.at(-1)[0], pl[0][1] - pl.at(-1)[1]) < 0.05;
  const put = (pl) => {
    const area = areaOf(pl);
    if (area >= least) out.push({ area, rings: [pl] });
  };
  for (const l of layers) {
    l.polylines.filter(closed).forEach(put);
    // Former som er tegnet i flere biter
    joinPolylines(l.polylines.filter((pl) => pl?.length > 1 && !closed(pl)), 0.05).filter(closed).forEach(put);
  }
  return out.sort((p, q) => q.area - p.area).map((r) => r.rings);
}

/** Flatene med valgt form. */
function bodies(plates, g, seed) {
  const body = g.advBody || 'round';
  const round = body === 'edge' ? g.advRoundMm ?? 3 : Infinity;
  const steep = (g.advHeightPct ?? 100) / 100;
  const rng = createRng(hashSeed(seed, 7302));
  // Skrå flater: hver av dem heller sin egen vei
  const tilt = body === 'facet' ? plates.map(() => [rng.range(0, 2 * Math.PI), rng.range(0.35, 1.1)]) : null;
  return relief(plates.map((rings) => ({ rings })), { round, sign: body === 'hollow' ? -1 : 1, body: body === 'one' ? 1 : 0 }).map(({ box, facing }) => ({
    box,
    facing(x, y) {
      const q = facing(x, y);
      if (!q) return null;
      if (tilt) {
        const [a, t] = tilt[q.id];
        return { ...q, n: unit(Math.cos(a) * t * steep, Math.sin(a) * t * steep, 1), z: 2 * steep };
      }
      return steep === 1 ? q : { ...q, n: unit(q.n[0] * steep, q.n[1] * steep, q.n[2]), z: q.z * steep };
    },
  }));
}
const unit = (x, y, z) => {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
};

/** Hele tegneområdet som én jevn pute, uten rygger inn fra hjørnene. */
function dome(b, steep) {
  const [rx, ry] = [b.w / 2, b.h / 2];
  const top = Math.min(rx, ry) * steep;
  return {
    box: { ...b },
    facing(x, y) {
      const [u, v] = [(x - b.x) / rx - 1, (y - b.y) / ry - 1];
      const [p, q] = [1 - u * u, 1 - v * v];
      if (p <= 0 || q <= 0) return null;
      const h = Math.sqrt(p * q);
      return { n: unit((top * u * q) / h / rx, (top * v * p) / h / ry, 1), z: top * h, id: 0, hollow: false };
    },
  };
}

/** Bildet som en flat flate, der mørket i bildet er skyggen. */
const imageSolid = (sampler, b) => ({
  box: { ...b },
  facing: (x, y) => (x < b.x || y < b.y || x > b.x + b.w || y > b.y + b.h ? null : { n: [0, 0, 1], z: 0, id: 0, hollow: false, tone: sampler.sampleDarkness(x, y) }),
});
