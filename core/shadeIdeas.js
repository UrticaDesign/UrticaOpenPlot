// core/shadeIdeas.js
// «Foreslå skygge til designet»: måler flatene i tegningen og lager varianter av de ferdige uttrykkene som passer til dem. DOM-fri.
//
// Avstander, strøk og bølger får mål etter hvor store flatene er, og strekmåter som ikke får plass, foreslås ikke.
// Etterpå tegnes hver variant på ordentlig. Blir den for tett, får den større avstand, og blir den tom, vrakes den.

import { ADV_EXTRAS, LOOK_LABELS, hasOwnShade, linkShade, lookChanges, shadePlates } from './advShade.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const to05 = (v) => Math.round(v * 20) / 20;

/** Sidelengden regnet langs ringen, arealet, og andelen av omkretsen som er lange, rette sider. */
function ringSize(ring) {
  let [area, round, straight, run] = [0, 0, 0, 0];
  let last = null;
  const steps = ring.map((p, i) => [ring[(i + 1) % ring.length][0] - p[0], ring[(i + 1) % ring.length][1] - p[1], p]);
  const total = steps.reduce((s, [dx, dy]) => s + Math.hypot(dx, dy), 0);
  const end = () => {
    if (run > total * 0.12) straight += run;
    run = 0;
  };
  for (const [dx, dy, p] of steps) {
    const l = Math.hypot(dx, dy);
    area += p[0] * dy - p[1] * dx;
    if (l < 1e-6) continue;
    const a = Math.atan2(dy, dx);
    if (last !== null && Math.abs(Math.sin((a - last) / 2)) > 0.02) end();
    run += l;
    round += l;
    last = a;
  }
  end();
  return { area: Math.abs(area) / 2, round, straight };
}

/** En flate med hull: hullene trekkes fra arealet, men kantene deres teller med i omkretsen. */
function plateSize(rings) {
  const all = rings.map(ringSize);
  const sum = (k) => all.reduce((s, r) => s + r[k], 0);
  return { area: 2 * all[0].area - sum('area'), round: sum('round'), straight: sum('straight') };
}

/**
 * Måler tegningen. layers: lagene uten skygge og fyll. b: tegneområdet.
 * @returns {{ count, sizeMm, cover, straight, ink }} antall flater, bredden på den typiske flaten, hvor mye av området de dekker, hvor kantete de er, og mm strek per mm²
 */
export function measureDesign(layers, g, b) {
  const sheet = b.w * b.h;
  const sized = (advSource) => shadePlates(layers, { ...g, advSource }, b).map(plateSize).filter((p) => p.round > 0 && p.area > 0);
  let plates = sized('auto');
  // Former inni hverandre: da er det rommene mellom strekene som avgjør hvor stor plass skyggen har
  if (plates.reduce((s, p) => s + p.area, 0) > sheet * 1.1) plates = sized('faces');
  const area = plates.reduce((s, p) => s + p.area, 0);
  // Bredden midt i lista når store flater teller mer enn små
  const sizes = plates.map((p) => ({ size: (4 * p.area) / p.round, area: p.area })).sort((p, q) => p.size - q.size);
  let sum = 0;
  const mid = sizes.find((s) => (sum += s.area) >= area / 2);
  return {
    count: plates.length,
    sizeMm: mid?.size ?? 0,
    cover: Math.min(1, area / sheet),
    straight: plates.reduce((s, p) => s + p.straight, 0) / (plates.reduce((s, p) => s + p.round, 0) || 1),
    ink: inkOf(layers) / sheet,
  };
}

export const inkOf = (layers) => layers.reduce((s, l) => s + (l.screenOnly || l.guide ? 0 : l.polylines.reduce((m, pl) => {
  for (let i = 1; i < pl.length; i++) m += Math.hypot(pl[i][0] - pl[i - 1][0], pl[i][1] - pl[i - 1][1]);
  return m;
}, 0)), 0);

/** Rekkefølgen uttrykkene foreslås i. Naboene i lista er ulike, så hvert knippe spenner vidt. */
const ORDER = {
  small: ['soft', 'comic', 'stipple', 'penstrokes', 'whimsy', 'woodcut', 'etching', 'drama'],
  medium: ['copper', 'whimsy', 'etching', 'stipple', 'renaissance', 'comic', 'woodcut', 'soft', 'penstrokes', 'drama'],
  large: ['copper', 'sketchbook', 'woodcut', 'lozenge', 'renaissance', 'stipple', 'banknote', 'etching', 'whimsy', 'comic', 'soft', 'penstrokes', 'drama'],
};
/** Tettheten til uttrykket i forhold til en vanlig skravering: tette uttrykk trenger større avstand. */
const DENSE = { etching: 1.35, sketchbook: 1.3, copper: 1.1, lozenge: 1.15, stipple: 0.95, woodcut: 1.2 };

/** Alle forslagene til tegningen, de som passer best først. Hvert av dem er { look, name, globals }. */
export function shadeIdeas(m, g) {
  const pen = clamp(g.penWidthMm ?? 0.3, 0.1, 2);
  const none = m.count === 0 || m.cover < 0.03;
  // Trange tegninger med mye strek: annethvert forslag runder av det som henger sammen, som én kropp
  const tight = !none && m.sizeMm < 11 && m.ink > 0.4;
  const order = ORDER[none ? 'large' : m.sizeMm < 7 ? 'small' : m.sizeMm < 14 ? 'medium' : 'large'];
  // En tegning med mye strek fra før får en lettere skygge
  const busy = clamp((m.ink - 0.35) / 0.6, 0, 1);
  return order.map((id, i) => {
    const one = !none && (tight ? i % 2 === 0 : m.count > 25 && m.sizeMm < 9 && i % 3 === 2);
    // Avstanden på hele arket skal ikke bli så stor at skyggen ser ut som løse streker
    const size = none ? 34 : one ? Math.max(14, m.sizeMm) : m.sizeMm;
    const angular = !none && m.straight > 0.6;
    const change = lookChanges(id);
    // Streker som svulmer, må ha plass til å gjøre det
    const swells = id === 'copper' || id === 'woodcut';
    const spacing = to05(clamp((size / 26) * (DENSE[id] ?? 1), swells ? Math.max(0.8, pen * 2.8) : Math.max(0.45, pen * 1.5), 1.5) * (1 + 0.5 * busy));
    const k = clamp(size / 28, 0.25, 1.6);
    Object.assign(change, {
      advSpacingMm: clamp(spacing, 0.3, 4),
      advMidPct: Math.round((change.advMidPct * (1 - 0.6 * busy)) / 5) * 5,
      advStrokeMm: Math.round(clamp(change.advStrokeMm * k, 1.5, 12) * 2) / 2,
      advWeightMm: to05(clamp(spacing * (id === 'woodcut' ? 1 : 0.9), 0.3, 4)),
      advWaveMm: to05(clamp(spacing * 0.8, 0.1, 4)),
      advWaveLenMm: Math.round(clamp(size / 6, 2.5, 10) * 2) / 2,
      advDotMm: to05(clamp(spacing * 0.5, 0.2, 1.5)),
    });
    // Lyset som er valgt, beholdes, bortsett fra høyden på lampen, som følger arket
    if (id !== 'drama') change.advLightHeightDeg = g.advLightHeightDeg ?? 40;
    const body = none ? 'round' : one ? 'one' : angular ? ['edge', 'facet', 'round'][i % 3] : 'round';
    return {
      look: id,
      name: LOOK_LABELS[id],
      globals: {
        ...ADV_EXTRAS,
        ...change,
        advLayer: g.advLayer ?? 'own',
        advSource: none ? (g.shapeType && g.shapeType !== 'none' ? 'shape' : 'area') : 'auto',
        advLook: 'own',
        advBody: body,
        advRoundMm: Math.round(clamp(size / 5, 0.5, 30) * 2) / 2,
        advHeightPct: 100,
        advSharePct: 100,
        advMinAreaMm2: 10,
      },
    };
  });
}

/** Skyggen skal ikke bli tettere enn dette (mm strek per mm² flate), ellers flyter blekket sammen og plottet tar for lang tid. */
const MOST_INK = 0.95;

/**
 * Ser på en variant som er tegnet. shadeInk: mm strek i skyggen.
 * @returns {{ ok: boolean, retry: object|null }} retry: de samme valgene med større avstand
 */
export function judgeIdea(idea, m, shadeInk, b) {
  const area = (idea.globals.advSource === 'auto' ? Math.max(0.03, m.cover) : 0.8) * b.w * b.h;
  const density = shadeInk / area;
  if (density < (idea.look === 'stipple' ? 0.03 : 0.06)) return { ok: false, retry: null };
  const g = idea.globals;
  const f = clamp(density / MOST_INK, 1, 2.5);
  if (f < 1.1) return { ok: true, retry: null };
  return { ok: true, retry: { ...idea, globals: { ...g, advSpacingMm: to05(Math.min(4, g.advSpacingMm * f)), advWeightMm: to05(Math.min(4, g.advWeightMm * f)) } } };
}

/** Det samme oppdraget til workeren, med andre valg for skyggen. bare: tegningen uten skygge og fyll, til målingen. */
export function withShade(request, change, metaOf, bare = false) {
  const globals = { ...request.globals, ...change, ...(bare && { advSource: 'none', fillShow: 'design', handStyle: 'none' }) };
  const list = request.stack ?? [{ generatorId: request.generatorId, params: request.params }];
  const entries = list.map((e) => ({ ...e, meta: metaOf(e.generatorId), active: false }));
  const { params } = linkShade(globals, entries, 'globals');
  const next = entries.map((e) => ({ ...e.params, ...params.get(e), ...(bare && { layerFills: undefined }), ...(bare && hasOwnShade(e.meta, e.params) && { shade: 'none' }) }));
  return {
    ...request,
    globals,
    params: request.stack ? request.params : next[0],
    stack: request.stack ? request.stack.map((e, i) => ({ ...e, params: next[i] })) : null,
  };
}
