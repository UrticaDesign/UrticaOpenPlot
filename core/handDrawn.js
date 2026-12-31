// core/handDrawn.js
// Håndtegnet uttrykk: får hele tegningen til å se ut som den er tegnet med hånd, uansett algoritme. Kjøres til slutt, når
// mønster, fyll og skygge er ferdig, så den virker sammen med alle algoritmene. Hvert strøk får sin egen lille skjelving, hjørner tegnes som to strøk som møtes omtrent,
// lukkede former går litt forbi starten, og pennen løftes av og til. DOM-fri og lik hver gang med samme seed.

import { createNoise } from './noise.js';
import { chaikin, isClosed, length, simplify } from './polyline.js';
import { createRng, hashSeed } from './prng.js';
import { layerSkipper } from './strokeEffects.js';
import { blendTile } from './tiles.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * En hånd er et sett verdier, ett for hvert felt i modulet «Håndtegnet». Når man velger en hånd, skrives verdiene inn i feltene,
 * og derfra kan alt justeres. Mål i mm når ikke annet står.
 */
const BASE = {
  handDriftMm: 0.4, handDriftScaleMm: 32, handShakeMm: 0.12, handShakeScaleMm: 16, handLazyMm: 0, handBowPct: 0, handTiltDeg: 0, handPressMm: 0,
  handCornersMm: 0.35, handCornerRoundMm: 0, handEndsMm: 0.2, handClosePastMm: 0.5, handHookMm: 0,
  handLiftMm: 0, handGapMm: 1, handSkipPct: 0, handAgainPct: 0, handAgainCount: 1, handAgainMm: 0.25,
  handCurls: 0, handCurlStyle: 'spiral', handCurlMm: 2.5, handGuides: false, handGuideMm: 10, handDotsPct: 0,
};
export const HANDS = {
  calm: BASE,
  sketch: { ...BASE, handDriftMm: 0.7, handDriftScaleMm: 28, handShakeMm: 0.2, handCornersMm: 2.2, handEndsMm: 1.1, handClosePastMm: 3, handLiftMm: 75, handGapMm: 0.8, handAgainPct: 50, handAgainMm: 0.45 },
  playful: { ...BASE, handDriftMm: 1.5, handDriftScaleMm: 27, handShakeMm: 0.38, handCornersMm: 1.6, handEndsMm: 0.8, handClosePastMm: 2.2, handLiftMm: 55, handGapMm: 2.4, handAgainPct: 12, handAgainMm: 0.8, handCurls: 14 },
  architect: { ...BASE, handDriftMm: 0.12, handDriftScaleMm: 60, handShakeMm: 0.08, handCornersMm: 4.5, handEndsMm: 0.6, handClosePastMm: 5, handAgainPct: 15, handAgainMm: 0.3, handGuides: true },
  quick: { ...BASE, handDriftMm: 1, handDriftScaleMm: 45, handShakeMm: 0.15, handShakeScaleMm: 30, handLazyMm: 0.7, handBowPct: 45, handCornerRoundMm: 4, handEndsMm: 2, handClosePastMm: 6, handHookMm: 1.3, handLiftMm: 140, handGapMm: 2, handSkipPct: 4, handAgainPct: 10, handAgainMm: 0.9 },
  child: { ...BASE, handDriftMm: 2.6, handDriftScaleMm: 38, handShakeMm: 0.55, handShakeScaleMm: 9, handBowPct: 25, handTiltDeg: 2.5, handCornersMm: 1.4, handEndsMm: 2.4, handClosePastMm: 5 },
  nervous: { ...BASE, handDriftMm: 0.4, handShakeMm: 0.5, handShakeScaleMm: 5, handCornersMm: 0.8, handEndsMm: 0.5, handLiftMm: 30, handGapMm: 0.7, handAgainPct: 8 },
  ink: { ...BASE, handDriftMm: 0.5, handShakeMm: 0.1, handShakeScaleMm: 24, handBowPct: 10, handPressMm: 0.7, handCornersMm: 0.6, handEndsMm: 0.6, handHookMm: 0.7, handLiftMm: 110, handGapMm: 1.2, handDotsPct: 6 },
};
export const HAND_STYLES = ['none', ...Object.keys(HANDS)];
export const HAND_LABELS = { none: 'Av', calm: 'Rolig hånd', sketch: 'Rask skisse', playful: 'Leken og løs', architect: 'Arkitektskisse', quick: 'Rask gest', child: 'Barnetegning', nervous: 'Skjelvende hånd', ink: 'Fjærpenn og blekk' };
export const HAND_CURLS = ['spiral', 'loop', 'wave', 'heart', 'star', 'mixed'];
const SHADE_LAYER = /skygge|fyll/i;

/** Verdiene for en hånd, klare til å skrives inn i innstillingene. Tomt for «Av». */
export const handPreset = (style) => (HANDS[style] ? { ...HANDS[style] } : {});

/** En tilfeldig, men brukbar hånd: tar utgangspunkt i en av hendene og skrur på alt. rand: () → 0–1. */
export function randomHand(rand) {
  const names = Object.keys(HANDS);
  const style = names[Math.floor(rand() * names.length)];
  const other = HANDS[names[Math.floor(rand() * names.length)]];
  const out = {};
  for (const [key, v] of Object.entries(HANDS[style])) {
    if (typeof v !== 'number') out[key] = rand() < 0.7 ? v : other[key];
    else {
      const mix = v + (other[key] - v) * rand() * 0.6;
      out[key] = /Pct|Count|Curls$|ScaleMm|LiftMm/.test(key) ? Math.round(mix) : Math.round(mix * 20) / 20;
    }
  }
  return { handStyle: style, ...out, handCurlStyle: HAND_CURLS[Math.floor(rand() * HAND_CURLS.length)] };
}

const amountOf = (g) => (g.handAmountPct ?? 100) / 100;
export const handOn = (g) => !!HANDS[g.handStyle] && amountOf(g) > 0;

/** Hånden som brukes: feltene slik de står, eller en ferdig hånd når en algoritme på arket har sin egen (own). */
function handOf(g, own) {
  const all = amountOf(g);
  const base = HANDS[own ?? g.handStyle];
  const v = (key) => (own && own !== g.handStyle ? base[key] : (g[key] ?? base[key]));
  const mm = (key) => all * v(key);
  return {
    drift: mm('handDriftMm'), driftMm: Math.max(3, v('handDriftScaleMm')), shake: mm('handShakeMm'), shakeMm: Math.max(1, v('handShakeScaleMm')),
    lazy: mm('handLazyMm'), bow: mm('handBowPct') / 100, tilt: (mm('handTiltDeg') * Math.PI) / 180, press: mm('handPressMm'), pen: Math.max(0.1, Number(g.penWidthMm) || 0.4),
    corners: mm('handCornersMm'), round: mm('handCornerRoundMm'), ends: mm('handEndsMm'), past: mm('handClosePastMm'), hook: mm('handHookMm'),
    lift: v('handLiftMm') > 0 ? v('handLiftMm') : Infinity, gap: v('handGapMm') * Math.sqrt(all), skip: v('handSkipPct') / 100,
    again: Math.min(1, mm('handAgainPct') / 100), times: v('handAgainCount'), apart: mm('handAgainMm'),
    curl: v('handCurls'), curlStyle: v('handCurlStyle'), curlMm: v('handCurlMm'), guides: v('handGuides') && !(own && g.handGuidesOff) ? v('handGuideMm') : 0, dots: v('handDotsPct') / 100,
  };
}

/** Hvor løs hånden er på hvert sted (0–1), eller null når den er lik overalt. */
function fadeOf(g, b, noise) {
  const where = g.handFade ?? 'all';
  if (where === 'all' || !b) return null;
  const [cx, cy, R] = [b.x + b.w / 2, b.y + b.h / 2, Math.hypot(b.w, b.h) / 2];
  const far = (x, y) => clamp((Math.hypot(x - cx, y - cy) / R - 0.15) / 0.65, 0, 1);
  if (where === 'edges') return far;
  if (where === 'center') return (x, y) => 1 - far(x, y);
  if (where === 'top') return (x, y) => clamp(1 - (y - b.y) / b.h, 0, 1);
  if (where === 'bottom') return (x, y) => clamp((y - b.y) / b.h, 0, 1);
  return (x, y) => clamp(0.5 + noise.simplex2(x / 55 + 90, y / 55 - 40) * 0.9, 0, 1);
}

/**
 * Lagene, tegnet for hånd. g: globale innstillinger.
 * bounds: tegneområdet, til «Hvor det er løsest». hands: egen hånd for hver algoritme på arket ('global', 'none' eller navnet på en hånd).
 * tile: flisen når mønsteret er sømløst. Driften blir da lik på motsatte sider av den.
 * follow: { id, polylines }-lister med streker fra lagene. De får strekene slik hånden tegnet dem.
 */
export function applyHandDrawn(layers, g, seed = 1, { bounds = null, hands = [], follow = [], tile = null } = {}) {
  const own = (l) => (hands[l.stackIndex] && hands[l.stackIndex] !== 'global' ? hands[l.stackIndex] : null);
  if (!amountOf(g) || (!handOn(g) && !hands.some((h) => HANDS[h]))) return layers;
  const skip = layerSkipper(g.handLayers);
  const parts = g.handParts ?? 'all';
  const styleOf = (l) => {
    if (l.screenOnly || skip(l.layerIndex) || (parts !== 'all' && SHADE_LAYER.test(l.name ?? '') !== (parts === 'shade'))) return null;
    const style = own(l) ?? g.handStyle;
    return HANDS[style] ? style : null;
  };
  const start = hashSeed(seed, 9101 + 37 * ((g.handVariant ?? 1) - 1));
  const rng = createRng(start);
  const noise = createNoise(hashSeed(start, 1));
  const fade = fadeOf(g, bounds, noise);
  const styles = layers.map(styleOf);
  const mine = layers.filter((_, i) => styles[i]);
  // Punktavstand: fin nok til skjelvingen, men med et tak på antall punkter
  const total = mine.reduce((s, l) => s + l.polylines.reduce((m, pl) => m + length(pl), 0), 0);
  // Krøllene fordeles på de lange strøkene
  const roomy = mine.reduce((s, l) => s + l.polylines.reduce((m, pl) => m + Math.max(0, length(pl) - 20), 0), 0);
  const guides = [];
  const tools = new Map();
  let id = 0;
  const toolsFor = (style, l) => {
    const key = own(l) ?? 'global';
    if (!tools.has(key)) {
      const h = handOf(g, own(l));
      const step = Math.max(Math.min(0.7, h.shakeMm / 5), total / 350000);
      tools.set(key, { h, rng, noise, fade, tile, step, guides, next: () => ++id, curls: roomy ? h.curl / Math.max(roomy, h.curl * 45) : 0 });
    }
    return tools.get(key);
  };
  // Lagene er ofte kopiert på veien hit, så strekene kjennes igjen på punktene
  const mark = (pl) => `${pl.length}:${pl[0]}:${pl[pl.length >> 1]}`;
  const followed = follow.map((it) => ({ it, marks: new Set(it.polylines.map(mark)) }));
  const out = layers.map((l, i) => {
    if (!styles[i]) return l;
    const t = toolsFor(styles[i], l);
    const follow = (pl, drawn) => {
      for (const { it, marks } of followed) if (marks.has(mark(pl))) it.polylines = it.polylines.concat(drawn);
      return drawn;
    };
    // Ekte pennestrøk (core/handHatch.js) er håndtegnet fra før. De følger bare med når resten av tegningen forskyves
    if (l.handMade) return { ...l, polylines: l.polylines.map((pl) => follow(pl, [pl.map(drifted(t))])[0]) };
    return { ...l, polylines: l.polylines.flatMap((pl) => (pl.length < 2 ? [pl] : follow(pl, byHand(pl, t)))) };
  });
  if (guides.length) out.push({ layerIndex: Math.min(11, Math.max(...layers.map((l) => l.layerIndex)) + 1), name: 'Hjelpestreker', color: '#9a9a9a', polylines: guides });
  return out;
}

/** Rolig drift. Den avhenger bare av stedet, så streker som ligger inntil hverandre, følger hverandre. */
function drifted({ h, noise, fade, tile }) {
  const f = 1 / h.driftMm;
  if (tile) {
    const [dx, dy] = [[31.7, -4.3], [-12.9, 57.1]].map(([p, q]) => blendTile((x, y) => noise.simplex2(x * f + p, y * f + q), tile));
    return ([x, y]) => [x + h.drift * dx(x, y), y + h.drift * dy(x, y)];
  }
  return ([x, y]) => {
    const d = h.drift * (fade ? fade(x, y) : 1);
    return [x + d * noise.simplex2(x * f + 31.7, y * f - 4.3), y + d * noise.simplex2(x * f - 12.9, y * f + 57.1)];
  };
}

function byHand(raw, tools) {
  const { h, rng, step, fade } = tools;
  const len = length(raw);
  const drift = drifted(tools);
  // Prikker og ørsmå streker flyttes bare med resten
  if (len < 1.2) return [raw.map(drift)];
  // Korte streker kan bli glemt, men ikke de som bærer tegningen
  if (h.skip && len < 60 && rng.random() < h.skip) return [];
  let pl = raw;
  if (h.lazy > 0) pl = lazy(pl, Math.min(h.lazy, len * 0.03));
  if (h.round > 0) pl = rounded(pl, h.round);
  const out = [];
  for (const side of sides(pl, h, rng)) {
    if (h.guides && (side.from || side.to)) guide(side.pts, tools, drift);
    const l = length(side.pts);
    let pts = l > step * 1.5 ? finer(side.pts, step) : side.pts;
    const loose = fade ? fade(...pts[pts.length >> 1]) : 1;
    if (side.closed && l > 6 && h.past > 0) pts = pastStart(pts, Math.min(l * 0.12, h.past * loose * (0.4 + 0.6 * rng.random())), rng);
    else if (!side.closed) pts = lean(ends(pts, side, l, h, rng, loose), h, rng, loose);
    for (const run of lifts(pts, h, rng)) {
      const far = length(run);
      out.push(...finish(shaken(run, h.shake, tools), far, tools).map((q) => q.map(drift)));
      if (far <= 9 || rng.random() >= h.again * loose) continue;
      for (let k = 0; k < h.times; k++) {
        // En gang til over det meste av strøket
        const [a, b] = [rng.range(0, 0.3), rng.range(0.65, 1)];
        const part = run.slice(Math.floor(a * run.length), Math.ceil(b * run.length));
        if (part.length > 2) out.push(shaken(part, Math.hypot(h.shake, h.apart * 1.6), tools).map(drift));
      }
    }
  }
  return out;
}

/** Små detaljer hoppes over, og resten blir mykere, som når hånden går fort. */
function lazy(pl, mm) {
  const less = simplify(pl, mm);
  // Former av lange, rette sider beholder sidene sine
  return less.length > 2 && length(less) / less.length < 6 ? chaikin(less, 2) : less;
}

/** Tydelige hjørner blir til buer, så pennen går rundt uten å stoppe. */
function rounded(pl, mm) {
  const closed = pl.length > 3 && isClosed(pl, 1e-3);
  const pts = closed ? pl.slice(0, -1) : pl;
  const n = pts.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const b = pts[i];
    if (!closed && (i === 0 || i === n - 1)) {
      out.push(b);
      continue;
    }
    const [a, c] = [pts[(i + n - 1) % n], pts[(i + 1) % n]];
    const [u, v] = [[a[0] - b[0], a[1] - b[1]], [c[0] - b[0], c[1] - b[1]]];
    const [lu, lv] = [Math.hypot(...u), Math.hypot(...v)];
    const d = Math.min(mm, lu / 2, lv / 2);
    if (d < 0.15 || -(u[0] * v[0] + u[1] * v[1]) / (lu * lv) > 0.9) {
      out.push(b);
      continue;
    }
    const [p, q] = [[b[0] + (u[0] / lu) * d, b[1] + (u[1] / lu) * d], [b[0] + (v[0] / lv) * d, b[1] + (v[1] / lv) * d]];
    for (let k = 0; k <= 6; k++) {
      const t = k / 6;
      out.push([0, 1].map((e) => p[e] * (1 - t) ** 2 + 2 * b[e] * t * (1 - t) + q[e] * t * t));
    }
  }
  return closed ? [...out, out[0]] : out;
}

/** Rette strøk får litt bue og litt skjev retning. */
function lean(pts, h, rng, loose) {
  if (!h.bow && !h.tilt) return pts;
  const [a, b] = [pts[0], pts.at(-1)];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (l < 3 || length(pts) > l * 1.03) return pts;
  const turn = Math.min(h.tilt, 6 / l) * loose * rng.range(-1, 1);
  const bow = Math.min(h.bow * l * 0.06, 9) * loose * rng.range(-1, 1);
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const [mx, my] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  return pts.map(([x, y], i) => {
    const d = bow * Math.sin((Math.PI * i) / (pts.length - 1));
    return [mx + (x - mx) * c - (y - my) * s + n[0] * d, my + (x - mx) * s + (y - my) * c + n[1] * d];
  });
}

/** En tynn hjelpestrek gjennom en rett side, forbi begge hjørnene. */
function guide(pts, { h, rng, guides }, drift) {
  if (guides.length >= 300) return;
  const [a, b] = [pts[0], pts.at(-1)];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (l < 14 || length(pts) > l * 1.002) return;
  const [ux, uy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  const [m, n, off] = [h.guides * rng.range(0.5, 1.2), h.guides * rng.range(0.5, 1.2), rng.range(-0.3, 0.3)];
  const line = [[a[0] - ux * m - uy * off, a[1] - uy * m + ux * off], [b[0] + ux * n - uy * off, b[1] + uy * n + ux * off]];
  // Doble streker tett inntil hverandre får én felles hjelpestrek
  if (guides.some(({ [0]: p, [1]: q }) => away(line[0], p, q) < 1.6 && away(line[1], p, q) < 1.6)) return;
  guides.push(line.map(drift));
}
function away([x, y], p, q) {
  const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
  const l2 = dx * dx + dy * dy || 1;
  const t = clamp(((x - p[0]) * dx + (y - p[1]) * dy) / l2, 0, 1);
  return Math.hypot(x - p[0] - dx * t, y - p[1] - dy * t);
}

/** Det siste på hvert strøk: trykk, krok, krøll og blekkprikk. */
function finish(pts, len, tools) {
  const { h, rng, curls } = tools;
  let line = pts;
  if (curls && len > 30 && rng.random() < (len - 20) * curls) line = [...line, ...curl(line, h, rng)];
  else if (h.hook > 0 && len > 5 && !isClosed(pts, 0.5)) line = [...line, ...hook(line, Math.min(h.hook, len * 0.12) * rng.range(0.5, 1.2), rng)];
  if (h.press > h.pen * 0.3 && len > 4) line = pressed(line, h, len);
  const out = [line];
  if (h.dots && len > 6 && rng.random() < h.dots) {
    const [x, y] = pts[0];
    const r = h.pen * rng.range(0.4, 0.8);
    out.push(Array.from({ length: 13 }, (_, k) => [x + r * (1 - k / 16) * Math.cos((k / 6) * TAU), y + r * (1 - k / 16) * Math.sin((k / 6) * TAU)]));
  }
  return out;
}

/** Trykk: strøket går fram og tilbake ved siden av seg selv og er bredest på midten, som med en splittpenn. */
function pressed(pts, h, len) {
  const wide = Math.min(h.press, len * 0.06);
  const rows = Math.min(9, Math.ceil(wide / (h.pen * 0.85)) + 1);
  const out = [];
  for (let k = 0; k < rows; k++) {
    const side = wide * (k / (rows - 1) - 0.5);
    const row = pts.map(([x, y], i) => {
      const [p, q] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const d = side * Math.max(0, Math.sin((Math.PI * i) / (pts.length - 1))) ** 0.8;
      return [x - ((q[1] - p[1]) / l) * d, y + ((q[0] - p[0]) / l) * d];
    });
    out.push(...(k % 2 ? row.reverse() : row));
  }
  return out;
}

/** Pennen slenger litt til siden når den løftes. */
function hook(pts, mm, rng) {
  const [p, q] = [pts[Math.max(0, pts.length - 3)], pts.at(-1)];
  let a = Math.atan2(q[1] - p[1], q[0] - p[0]);
  const side = rng.random() < 0.5 ? -1 : 1;
  let [x, y] = q;
  return Array.from({ length: 5 }, () => {
    a += side * 0.42;
    return [(x += (Math.cos(a) * mm) / 5), (y += (Math.sin(a) * mm) / 5)];
  });
}

/** Punkter med jevn avstand, men de opprinnelige punktene er med, så knekkene beholdes. */
function finer(pl, step) {
  const out = [pl[0]];
  for (let i = 1; i < pl.length; i++) {
    const [[ax, ay], [bx, by]] = [pl[i - 1], pl[i]];
    const n = Math.floor(Math.hypot(bx - ax, by - ay) / step);
    for (let k = 1; k <= n; k++) out.push([ax + ((bx - ax) * k) / (n + 1), ay + ((by - ay) * k) / (n + 1)]);
    out.push(pl[i]);
  }
  return out;
}

/** Deler streken i tydelige hjørner mellom lange sider. from og to sier om enden er et slikt hjørne. */
function sides(pl, h, rng) {
  const closed = pl.length > 3 && isClosed(pl, 1e-3);
  if (h.corners <= 0 || h.round > 0) return [{ pts: pl, closed }];
  const cuts = [];
  const n = pl.length - 1;
  const at = (i) => (closed ? pl[((i % n) + n) % n] : pl[i]);
  for (let i = closed ? 0 : 1; i < n; i++) {
    const [a, b, c] = [at(i - 1), at(i), at(i + 1)];
    const [u, v] = [[b[0] - a[0], b[1] - a[1]], [c[0] - b[0], c[1] - b[1]]];
    const [lu, lv] = [Math.hypot(...u), Math.hypot(...v)];
    if (lu < 6 || lv < 6) continue;
    if ((u[0] * v[0] + u[1] * v[1]) / (lu * lv) < 0.82) cuts.push(i);
  }
  if (!cuts.length) {
    // En lukket form starter et tilfeldig sted, så skjøtene ikke ligger på rad
    if (!closed) return [{ pts: pl, closed }];
    const k = Math.floor(rng.random() * n);
    return [{ pts: [...pl.slice(k, n), ...pl.slice(0, k + 1)], closed }];
  }
  const out = [];
  if (closed) {
    cuts.forEach((from, i) => {
      const to = cuts[i + 1] ?? cuts[0] + n;
      out.push({ pts: Array.from({ length: to - from + 1 }, (_, k) => at(from + k)), from: true, to: true });
    });
    return out;
  }
  const marks = [0, ...cuts, n];
  for (let i = 1; i < marks.length; i++) out.push({ pts: pl.slice(marks[i - 1], marks[i] + 1), from: i > 1, to: i < marks.length - 1 });
  return out;
}

/** Endene bommer litt: forbi i hjørnene, og oftest litt for kort ellers. */
function ends(pts, { from, to }, len, h, rng, loose) {
  const miss = (corner) => loose * (corner ? Math.min(h.corners, len * 0.12) * rng.range(-0.15, 1) : Math.min(h.ends, len * 0.09) * rng.range(-1, 0.5));
  const [a, b] = [miss(from), miss(to)];
  let out = pts;
  if (a < 0 || b < 0) out = cut(out, Math.max(0, -a), Math.max(0, -b));
  if (out.length < 2) return pts;
  if (a > 0) out = [ahead(out, a), ...out];
  if (b > 0) out = [...out, ahead([...out].reverse(), b)];
  return out;
}

/** Punktet mm foran starten av streken. */
function ahead(pts, mm) {
  const p = pts[0];
  const q = pts.find(([x, y]) => Math.hypot(x - p[0], y - p[1]) > 0.5) ?? pts.at(-1);
  const l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
  return [p[0] + ((p[0] - q[0]) / l) * mm, p[1] + ((p[1] - q[1]) / l) * mm];
}

/** Tar bort a mm i starten og b mm i slutten. */
function cut(pts, a, b) {
  const front = (list, mm) => {
    let left = mm;
    for (let i = 1; i < list.length; i++) {
      const [p, q] = [list[i - 1], list[i]];
      const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (d > left) return [[p[0] + ((q[0] - p[0]) * left) / d, p[1] + ((q[1] - p[1]) * left) / d], ...list.slice(i)];
      left -= d;
    }
    return [];
  };
  let out = a > 0 ? front(pts, a) : pts;
  if (b > 0) out = front([...out].reverse(), b).reverse();
  return out;
}

/** En lukket form: hånden går litt forbi der den begynte, og treffer ikke helt. */
function pastStart(pts, mm, rng) {
  const extra = [];
  let sum = 0;
  for (let i = 1; i < pts.length && sum < mm; i++) {
    sum += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    extra.push(pts[i]);
  }
  const all = [...pts, ...extra];
  const n = Math.min(all.length - 1, Math.max(3, Math.round(all.length * 0.12)));
  const [p, q] = [all.at(-2), all.at(-1)];
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  const off = Math.min(0.5, mm * 0.45) * (rng.random() < 0.5 ? -1 : 1);
  return all.map(([x, y], i) => {
    const t = clamp((i - (all.length - 1 - n)) / n, 0, 1) ** 2 * off;
    return [x - ((q[1] - p[1]) / l) * t, y + ((q[0] - p[0]) / l) * t];
  });
}

/** Pennen løftes av og til i lange strøk. */
function lifts(pts, h, rng) {
  if (!Number.isFinite(h.lift) || h.gap <= 0) return [pts];
  const out = [];
  let run = [pts[0]];
  let left = h.lift * rng.range(0.5, 1.6);
  let skip = 0;
  let rest = length(pts);
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    rest -= d;
    if (skip > 0) {
      skip -= d;
      if (skip <= 0) run = [pts[i]];
      continue;
    }
    run.push(pts[i]);
    left -= d;
    // Ikke en luke rett før slutten
    if (left > 0 || rest < 8) continue;
    out.push(run);
    run = [];
    skip = h.gap * rng.range(0.5, 1.5);
    left = h.lift * rng.range(0.5, 1.6);
  }
  if (run.length > 1) out.push(run);
  return out;
}

/** Skjelving på tvers av strøket, mm: hvor mye. Hvert strøk får sin egen. */
function shaken(pts, mm, tools) {
  const { h, noise, fade } = tools;
  const row = tools.next() * 7.31;
  // Små former skal fortsatt kunne kjennes igjen
  const size = mm * clamp(length(pts) / 22, 0.12, 1);
  let s = 0;
  return pts.map(([x, y], i) => {
    if (i) s += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]);
    const [p, q] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const d = size * (fade ? fade(x, y) : 1) * (0.8 * noise.simplex2(s / h.shakeMm, row) + 0.3 * noise.simplex2((s * 4) / h.shakeMm, row + 400));
    return [x - ((q[1] - p[1]) / l) * d, y + ((q[0] - p[0]) / l) * d];
  });
}

/** En krøll på slutten av strøket. */
function curl(pts, h, rng) {
  const [p, q] = [pts[Math.max(0, pts.length - 3)], pts.at(-1)];
  const side = rng.random() < 0.5 ? -1 : 1;
  const wide = h.curlMm * rng.range(0.65, 1.35);
  const a0 = Math.atan2(q[1] - p[1], q[0] - p[0]);
  const style = h.curlStyle === 'mixed' ? rng.pick(HAND_CURLS.slice(0, -1)) : h.curlStyle;
  // Tegnes med u langs strøket og v på tvers av det
  const put = ([u, v]) => [q[0] + Math.cos(a0) * u - Math.sin(a0) * v * side, q[1] + Math.sin(a0) * u + Math.cos(a0) * v * side];
  const many = (n, f) => Array.from({ length: n }, (_, k) => put(f((k + 1) / n)));
  if (style === 'loop') return many(44, (t) => [wide * 2.6 * t + wide * Math.sin(t * 2 * TAU), wide * (1 - Math.cos(t * 2 * TAU))]);
  if (style === 'wave') return many(30, (t) => [wide * 4 * t, wide * 0.6 * (1 - t * 0.5) * Math.sin(t * 2.5 * TAU)]);
  if (style === 'heart') return many(40, (t) => {
    // Hjertet begynner og slutter i spissen, og ligger i forlengelsen av strøket
    const a = Math.PI + t * TAU;
    return [(wide / 9) * (17 + 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)), (wide / 9) * 16 * Math.sin(a) ** 3];
  });
  if (style === 'star') return Array.from({ length: 6 }, (_, k) => put([wide * 1.4 * (1 - Math.cos((k * 2 * TAU) / 5)), wide * 1.4 * Math.sin((k * 2 * TAU) / 5)]));
  let a = 0;
  let [u, v] = [0, 0];
  const n = 34;
  return Array.from({ length: n }, (_, k) => {
    const turn = (1.55 * TAU) / n;
    const r = wide * (1 - (0.75 * (k + 1)) / n);
    a += turn;
    return put([(u += Math.cos(a) * r * turn), (v += Math.sin(a) * r * turn)]);
  });
}
