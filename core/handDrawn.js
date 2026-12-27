// core/handDrawn.js
// Håndtegnet uttrykk: får hele tegningen til å se ut som den er tegnet med hånd, uansett algoritme. Kjøres til slutt, når
// mønster, fyll og skygge er ferdig. Hvert strøk får sin egen lille skjelving, hjørner tegnes som to strøk som møtes omtrent,
// lukkede former går litt forbi starten, og pennen løftes av og til. DOM-fri og lik hver gang med samme seed.

import { createNoise } from './noise.js';
import { isClosed, length } from './polyline.js';
import { createRng, hashSeed } from './prng.js';
import { layerSkipper } from './strokeEffects.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * Hendene. drift: rolig forskyvning av hele tegningen (mm), over driftMm. shake: skjelving i hvert strøk (mm).
 * ends: hvor langt strøkene bommer på hjørnene (mm). lift: omtrent hvor langt pennen går før den løftes (mm), og gap: luften der (mm).
 * again: andel av strøkene som tegnes en gang til. curl: antall krøller på hele tegningen.
 */
const HANDS = {
  calm: { drift: 0.4, driftMm: 32, shake: 0.12, ends: 0.35, lift: Infinity, gap: 0, again: 0, curl: 0 },
  sketch: { drift: 0.7, driftMm: 28, shake: 0.2, ends: 2.2, lift: 75, gap: 0.8, again: 0.5, curl: 0 },
  playful: { drift: 1.5, driftMm: 27, shake: 0.38, ends: 1.6, lift: 55, gap: 2.4, again: 0.12, curl: 14 },
};
export const HAND_STYLES = ['none', ...Object.keys(HANDS)];
export const HAND_LABELS = { none: 'Av', calm: 'Rolig hånd', sketch: 'Rask skisse', playful: 'Leken og løs' };

export const handOn = (g) => !!HANDS[g.handStyle] && (g.handAmountPct ?? 100) > 0;

/** Valgt hånd, justert med glidebryterne. */
function handOf(g) {
  const h = HANDS[g.handStyle];
  const all = (g.handAmountPct ?? 100) / 100;
  const part = (key) => (all * (g[key] ?? 100)) / 100;
  const gaps = part('handGapsPct');
  return {
    ...h,
    drift: h.drift * part('handShakePct'),
    shake: h.shake * part('handShakePct'),
    ends: h.ends * part('handEndsPct'),
    lift: gaps > 0 ? h.lift / gaps : Infinity,
    gap: h.gap * Math.sqrt(gaps),
    again: Math.min(1, h.again * part('handAgainPct')),
    curl: Math.round(h.curl * part('handCurlPct')),
  };
}

/** Lagene, tegnet for hånd. g: globale innstillinger. */
export function applyHandDrawn(layers, g, seed = 1) {
  if (!handOn(g)) return layers;
  const skip = layerSkipper(g.handLayers);
  const h = handOf(g);
  const rng = createRng(hashSeed(seed, 9101));
  const noise = createNoise(hashSeed(seed, 9102));
  const mine = layers.filter((l) => !l.screenOnly && !skip(l.layerIndex));
  // Punktavstand: fin nok til skjelvingen, men med et tak på antall punkter
  const total = mine.reduce((s, l) => s + l.polylines.reduce((m, pl) => m + length(pl), 0), 0);
  const step = Math.max(0.7, total / 350000);
  // Krøllene fordeles på de lange strøkene
  const roomy = mine.reduce((s, l) => s + l.polylines.reduce((m, pl) => m + Math.max(0, length(pl) - 20), 0), 0);
  const tools = { h, rng, noise, step, curls: roomy ? h.curl / Math.max(roomy, h.curl * 45) : 0, id: 0 };
  return layers.map((l) => (mine.includes(l) ? { ...l, polylines: l.polylines.flatMap((pl) => (pl.length < 2 ? [pl] : byHand(pl, tools))) } : l));
}

/** Rolig drift. Den avhenger bare av stedet, så streker som ligger inntil hverandre, følger hverandre. */
function drifted({ h, noise }) {
  const f = 1 / h.driftMm;
  return ([x, y]) => [x + h.drift * noise.simplex2(x * f + 31.7, y * f - 4.3), y + h.drift * noise.simplex2(x * f - 12.9, y * f + 57.1)];
}

function byHand(pl, tools) {
  const { h, rng, step } = tools;
  const len = length(pl);
  const drift = drifted(tools);
  // Prikker og ørsmå streker flyttes bare med resten
  if (len < 1.2) return [pl.map(drift)];
  const out = [];
  for (const side of sides(pl, h, rng)) {
    const l = length(side.pts);
    let pts = l > step * 1.5 ? finer(side.pts, step) : side.pts;
    if (side.closed && l > 6 && h.ends > 0) pts = pastStart(pts, Math.min(l * 0.06, h.ends * (0.6 + rng.random())), rng);
    else if (!side.closed) pts = ends(pts, side, l, h, rng);
    for (const run of lifts(pts, h, rng)) {
      out.push(shaken(run, 1, tools).map(drift));
      const again = length(run);
      if (again > 9 && rng.random() < h.again) {
        // En gang til over det meste av strøket
        const [a, b] = [rng.range(0, 0.3), rng.range(0.65, 1)];
        const part = run.slice(Math.floor(a * run.length), Math.ceil(b * run.length));
        if (part.length > 2) out.push(shaken(part, 2.2, tools).map(drift));
      }
    }
  }
  return out;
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
  if (h.ends <= 0) return [{ pts: pl, closed }];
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
function ends(pts, { from, to }, len, h, rng) {
  const most = Math.min(h.ends, len * 0.09);
  const miss = (corner) => most * (corner ? rng.range(-0.15, 1) : rng.range(-0.5, 0.25));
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

/** Skjelving på tvers av strøket. Hvert strøk får sin egen. more: hvor mye mer enn vanlig. */
function shaken(pts, more, tools) {
  const { h, rng, noise, curls } = tools;
  const row = ++tools.id * 7.31;
  const len = length(pts);
  // Små former skal fortsatt kunne kjennes igjen
  const size = h.shake * more * clamp(len / 22, 0.12, 1);
  const out = [];
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    if (i) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const [p, q] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const [ux, uy] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    const d = size * (0.8 * noise.simplex2(s / 16, row) + 0.3 * noise.simplex2(s / 4, row + 400));
    const [x, y] = [pts[i][0] - uy * d, pts[i][1] + ux * d];
    out.push([x, y]);
  }
  if (curls && len > 30 && rng.random() < (len - 20) * curls) out.push(...curl(out, rng));
  return out;
}

/** En krøll på slutten av strøket: en liten spiral innover. */
function curl(pts, rng) {
  const [p, q] = [pts[Math.max(0, pts.length - 3)], pts.at(-1)];
  const side = rng.random() < 0.5 ? -1 : 1;
  const wide = rng.range(1.6, 3.4);
  let a = Math.atan2(q[1] - p[1], q[0] - p[0]);
  let [x, y] = q;
  const out = [];
  const n = 34;
  for (let k = 1; k <= n; k++) {
    const r = wide * (1 - (0.75 * k) / n);
    const turn = (1.55 * TAU) / n;
    a += side * turn;
    out.push([(x += Math.cos(a) * r * turn), (y += Math.sin(a) * r * turn)]);
  }
  return out;
}
