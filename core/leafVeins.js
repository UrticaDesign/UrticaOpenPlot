// core/leafVeins.js
// Blader med nerver. Nervene bestemmer formen, slik de gjør i et ekte blad: sidenervene går ut til hver sin tann eller
// flik, kanten legges mellom dem, og tverrnerver og nett fyller feltene. De to halvdelene regnes ut hver for seg, så de
// kan være ulike. Bladet tegnes i egne mål (lengde 1, stilken i origo, spissen opp), og legges så på arket.
// Tallene for hver art er anslag etter beskrivelser. DOM-fri.

import { insideRings } from './fillEngine.js';
import { length, resample } from './polyline.js';
import { createRng } from './prng.js';
import { divide } from './woodFiction.js';
import { cutAway, ribbon } from './woodDetails.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const lerp = (p, q, t) => [mix(p[0], q[0], t), mix(p[1], q[1], t)];

/**
 * half: kanten av ett halvt blad [bredde, høyde] fra stilken til spissen. width: halv bredde (til plassen på arket).
 * pairs: par av sidenerver. lean: vinkel mellom hovednerve og sidenerve (radianer). arch: hvor mye sidenerven buer.
 * base: ekstra nerver fra stilkfestet. edge: serrate (sagtenner), wavy (bølger), crenate (runde tenner), lobed (fliker),
 * smooth (hel), slit (hel, med spalter og hull). tooth: størrelsen på tennene. minor: små tenner mellom to sidenerver. loops: nervene møtes i buer
 * innenfor kanten. skew: ulikhet mellom halvdelene { wide: bredde, foot: hvor skjevt grunnen sitter, shift: hvor mye
 * nervene er forskjøvet for hverandre (1 = annenhver) }. rough: lokale skjevheter langs kanten og i nervene.
 */
export const LEAVES = {
  birch: { width: 0.38, half: [[0, 0], [0.15, 0.012], [0.32, 0.12], [0.375, 0.25], [0.325, 0.43], [0.2, 0.65], [0.09, 0.83], [0.03, 0.94], [0, 1]], pairs: 7, lean: 0.82, arch: 0.16, edge: 'serrate', tooth: 0.026, minor: 3, stalk: 0.42, skew: { wide: 0.06, foot: 0.02, shift: 0.7 }, rough: 0.8 },
  beech: { width: 0.33, half: [[0, 0], [0.12, 0.045], [0.265, 0.21], [0.322, 0.42], [0.285, 0.64], [0.165, 0.84], [0.055, 0.955], [0, 1]], pairs: 8, lean: 0.78, arch: 0.2, edge: 'wavy', tooth: 0.01, stalk: 0.14, skew: { wide: 0.05, foot: 0.025, shift: 0.8 }, rough: 0.5 },
  oak: { width: 0.33, half: [[0, 0.02], [0.07, 0.03], [0.13, 0.14], [0.235, 0.36], [0.325, 0.6], [0.3, 0.78], [0.19, 0.93], [0.08, 0.99], [0, 1]], pairs: 5, lean: 0.88, arch: 0.12, edge: 'lobed', tooth: 0.5, stalk: 0.05, skew: { wide: 0.09, foot: 0.02, shift: 0.9 }, rough: 1 },
  hazel: { width: 0.44, half: [[0, 0], [0.09, -0.045], [0.24, -0.015], [0.375, 0.15], [0.435, 0.4], [0.42, 0.62], [0.3, 0.8], [0.13, 0.9], [0.045, 0.945], [0, 1]], pairs: 7, lean: 0.76, arch: 0.2, base: [1.75], edge: 'serrate', tooth: 0.03, minor: 3, stalk: 0.15, skew: { wide: 0.08, foot: 0.05, shift: 0.6 }, rough: 1 },
  alder: { width: 0.41, half: [[0, 0], [0.1, 0.045], [0.27, 0.23], [0.385, 0.48], [0.405, 0.7], [0.32, 0.88], [0.17, 0.968], [0.05, 0.955], [0, 0.925]], pairs: 7, lean: 0.86, arch: 0.12, edge: 'serrate', tooth: 0.017, minor: 3, stalk: 0.25, top: 0.925, skew: { wide: 0.07, foot: 0.03, shift: 0.7 }, rough: 1 },
  lime: { width: 0.46, half: [[0, 0], [0.06, -0.06], [0.19, -0.1], [0.35, -0.03], [0.45, 0.16], [0.445, 0.36], [0.35, 0.6], [0.2, 0.79], [0.075, 0.905], [0.028, 0.95], [0, 1]], pairs: 6, lean: 0.8, arch: 0.24, base: [2.25, 1.45], edge: 'serrate', tooth: 0.022, minor: 4, stalk: 0.5, skew: { wide: 0.1, foot: 0.055, shift: 0.7 }, rough: 0.7 },
  maple: { width: 0.75, palm: true, lean: 0.8, arch: 0.12, stalk: 0.75, skew: { wide: 0.07, foot: 0.02, shift: 0.5 }, rough: 1.1 },
  willow: { width: 0.1, half: [[0, 0], [0.03, 0.045], [0.08, 0.22], [0.1, 0.42], [0.085, 0.64], [0.045, 0.85], [0.015, 0.95], [0, 1]], pairs: 17, lean: 0.85, arch: 0.42, edge: 'serrate', tooth: 0.007, minor: 2, loops: true, stalk: 0.08, sickle: 0.05, skew: { wide: 0.05, foot: 0.02, shift: 1 }, rough: 0.6 },
  aspen: { width: 0.49, half: [[0, 0], [0.14, -0.012], [0.35, 0.1], [0.48, 0.34], [0.465, 0.58], [0.33, 0.8], [0.14, 0.935], [0.045, 0.965], [0, 1]], pairs: 5, lean: 0.86, arch: 0.3, base: [1.3], edge: 'crenate', tooth: 0.032, minor: 1, stalk: 0.85, skew: { wide: 0.06, foot: 0.04, shift: 0.7 }, rough: 1 },
  elm: { width: 0.37, half: [[0, 0], [0.1, 0], [0.25, 0.1], [0.355, 0.32], [0.375, 0.55], [0.29, 0.77], [0.13, 0.905], [0.045, 0.95], [0, 1]], pairs: 14, lean: 0.86, arch: 0.14, edge: 'serrate', tooth: 0.032, minor: 2, stalk: 0.07, skew: { wide: 0.12, foot: 0.085, shift: 0.5 }, rough: 0.8 },
  // Sammensatte blader: leaflet er ett småblad, pairs: antall par av småblader
  rowan: { width: 0.33, stalk: 0.2, compound: { pairs: 7, long: 0.34, lean: 1.12, low: 0.8, high: 0.86, end: 0.93, from: 0.05, top: 0.24 }, leaflet: { half: [[0, 0], [0.07, 0.025], [0.115, 0.18], [0.125, 0.5], [0.095, 0.78], [0.035, 0.95], [0, 1]], pairs: 11, lean: 0.85, arch: 0.16, edge: 'serrate', tooth: 0.032, minor: 1, stalk: 0.015, bare: 0.2, skew: { wide: 0.08, foot: 0.05, shift: 0.7 }, rough: 0.7 }, skew: { wide: 0.06, foot: 0.1, shift: 0.12 }, rough: 0.8 },
  ash: { width: 0.4, stalk: 0.24, compound: { pairs: 5, long: 0.42, lean: 0.98, low: 0.74, high: 0.95, end: 0.86, from: 0.05, top: 0.36 }, leaflet: { half: [[0, 0], [0.035, 0.03], [0.105, 0.2], [0.135, 0.4], [0.105, 0.67], [0.042, 0.88], [0.014, 0.96], [0, 1]], pairs: 9, lean: 0.95, arch: 0.34, edge: 'serrate', tooth: 0.014, minor: 1, loops: true, stalk: 0.02, bare: 0.12, skew: { wide: 0.1, foot: 0.05, shift: 0.8 }, rough: 0.8 }, skew: { wide: 0.06, foot: 0.1, shift: 0.12 }, rough: 0.8 },
  // Hestekastanje: småbladene sitter i en vifte rundt enden av stilken. deg: vinkelen på hvert par, long: lengden
  chestnut: { width: 0.88, stalk: 0.62, hand: { deg: [36, 73, 112], long: [0.93, 0.76, 0.5] }, leaflet: { half: [[0, 0], [0.012, 0.03], [0.045, 0.22], [0.1, 0.45], [0.158, 0.66], [0.165, 0.78], [0.115, 0.89], [0.04, 0.95], [0, 1]], pairs: 17, lean: 0.86, arch: 0.14, edge: 'serrate', tooth: 0.016, minor: 2, stalk: 0.012, bare: 0.2, skew: { wide: 0.08, foot: 0.02, shift: 0.7 }, rough: 0.7 }, skew: { wide: 0.06, foot: 0, shift: 0 }, rough: 0.9 },
  // Vifteblader: nervene går ut fra stilken og deler seg i to. reach: hvor langt ut viften går til hver side (grader)
  ginkgo: { width: 0.78, stalk: 0.62, fan: 'ginkgo', reach: 66, skew: { wide: 0.07, foot: 0, shift: 0 }, rough: 1 },
  waterlily: { width: 0.95, stalk: 0.92, fan: 'waterlily', reach: 168, skew: { wide: 0.05, foot: 0, shift: 0 }, rough: 0.8 },
  // Monstera: spalter fra kanten og hull nær hovednerven, i feltene mellom sidenervene
  monstera: { width: 0.5, half: [[0, 0], [0.09, -0.13], [0.24, -0.17], [0.41, -0.07], [0.49, 0.16], [0.475, 0.42], [0.38, 0.68], [0.22, 0.87], [0.08, 0.965], [0, 1]], pairs: 8, lean: 1.02, arch: 0.24, base: [2.1], edge: 'slit', stalk: 0.5, skew: { wide: 0.08, foot: 0.03, shift: 0.7 }, rough: 1 },
  lily: { width: 0.215, half: [[0, 0], [0.045, 0.07], [0.16, 0.28], [0.213, 0.5], [0.175, 0.74], [0.075, 0.92], [0, 1]], arcs: 6, edge: 'smooth', stalk: 0.3, skew: { wide: 0.08, foot: 0, shift: 0 }, rough: 0.35 },
};

/** Høyre halvdel av et lønneblad: flikene fra midten og ned, med tennene langs hver side [langs, på tvers]. */
const MAPLE = [
  { deg: 0, long: 1, low: [[0.71, 0.235], [0.86, 0.1]] },
  { deg: 47, long: 0.9, up: [[0.7, 0.2], [0.87, 0.085]], low: [[0.6, 0.24], [0.83, 0.115]] },
  { deg: 103, long: 0.62, up: [[0.68, 0.17]], low: [[0.44, 0.22], [0.76, 0.13]] },
];
const MAPLE_BAYS = [[25, 0.5], [76, 0.4]]; // bukta mellom flikene: vinkel og avstand fra stilken

/** Jevn kurve gjennom punktene. Gir en funksjon av andelen av lengden, 0–1. */
function spline(pts, per = 14) {
  const out = [pts[0]];
  const at = (i) => pts[clamp(i, 0, pts.length - 1)];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    // Sentripetal Catmull–Rom: ingen løkker selv om punktene ligger ujevnt
    const gap = (p, q) => Math.max(1e-4, Math.hypot(q[0] - p[0], q[1] - p[1]) ** 0.5);
    const [t1, t2, t3] = [gap(a, b), gap(a, b) + gap(b, c), gap(a, b) + gap(b, c) + gap(c, d)];
    for (let k = 1; k <= per; k++) {
      const t = mix(t1, t2, k / per);
      const [p, q, r] = [lerp(a, b, t / t1), lerp(b, c, (t - t1) / (t2 - t1)), lerp(c, d, (t - t2) / (t3 - t2))];
      out.push(lerp(lerp(p, q, t / t2), lerp(q, r, (t - t1) / (t3 - t1)), (t - t1) / (t2 - t1)));
    }
  }
  return out;
}

/** En linje som funksjon av andelen av lengden. */
function track(pl) {
  const run = [0];
  for (let i = 1; i < pl.length; i++) run.push(run[i - 1] + Math.hypot(pl[i][0] - pl[i - 1][0], pl[i][1] - pl[i - 1][1]));
  const all = run.at(-1);
  const at = (u) => {
    if (all < 1e-9) return pl[0];
    const d = clamp(u, 0, 1) * all;
    let [lo, hi] = [0, run.length - 1];
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (run[m] <= d) lo = m;
      else hi = m;
    }
    return lerp(pl[lo], pl[hi], (d - run[lo]) / (run[hi] - run[lo] || 1));
  };
  /** Stykket fra a til b, med endene nøyaktig der */
  const part = (a, b, n = Math.max(2, Math.ceil(Math.abs(b - a) * pl.length))) => Array.from({ length: n + 1 }, (_, i) => at(mix(a, b, i / n)));
  return { at, part, all };
}

/** Et felt med fire sider: a og b er nervene på hver side (innenfra og ut), inner og outer binder endene. P(f, v). */
function patch(a, b, inner, outer) {
  const [A, B, I, O] = [a, b, inner, outer].map(track);
  const [p00, p01, p10, p11] = [A.at(0), B.at(0), A.at(1), B.at(1)];
  return (f, v) => {
    const [l, r, i, o] = [A.at(f), B.at(f), I.at(v), O.at(v)];
    return [0, 1].map((e) => (1 - v) * l[e] + v * r[e] + (1 - f) * i[e] + f * o[e] - ((1 - f) * ((1 - v) * p00[e] + v * p01[e]) + f * ((1 - v) * p10[e] + v * p11[e])));
  };
}

/** Bue fra p til q. turn: hvor mye starten er dreid ut fra den rette linjen (radianer). */
function arc(p, q, turn, n = 18) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const a = Math.atan2(q[1] - p[1], q[0] - p[0]) + turn;
  const c = [p[0] + Math.cos(a) * l * 0.48, p[1] + Math.sin(a) * l * 0.48];
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return [0, 1].map((e) => (1 - t) ** 2 * p[e] + 2 * t * (1 - t) * c[e] + t * t * q[e]);
  });
}

/**
 * Ett halvt blad på høyre side av hovednerven (speilvendes etterpå).
 * @returns {{ rim, veins: [{ pl, u }], bands: [{ a, b, inner, outer }], twigs }}
 */
function halfPinnate(o, { rng, noise, side, local, skew, sides }) {
  const s = side;
  // Skjevhet mellom halvdelene: bredden, hvor kanten begynner på stilken, og hvor nervene sitter
  const wide = 1 + s * skew.wide;
  const foot = (y) => s * skew.foot * Math.max(0, 1 - Math.max(0, y) / 0.42) ** 1.5;
  const rough = (u, k, f) => local * noise.simplex2(o.seed + (local ? s * 31 : 0) + k * 17, u * f);
  const pts = o.half.map(([x, y], i) => [x * wide * (o.widen ?? 1), i === 0 ? y + foot(0) * 0.35 : y + foot(y) * Math.min(1, x / 0.06)]);
  const raw = track(spline(pts));
  // Kanten er aldri helt jevn: noen steder har bladet vokst mer enn andre
  const line = raw.part(0, 1, 220).map(([x, y], i) => {
    const u = i / 220;
    const k = 1 + ((o.edge === 'lobed' ? 0.06 : 0.1) * rough(u, 1, 2.3) + 0.045 * rough(u, 2, 7)) * Math.min(1, u * 5, (1 - u) * 5);
    return [x * k, y + 0.012 * rough(u, 3, 3) * Math.min(1, u * 5, (1 - u) * 5)];
  });
  const rim = track(line);
  const top = o.top ?? 1;
  const n = Math.max(2, Math.round(o.pairs * sides));
  const space = 1 / n;
  const starts = (o.base ?? []).map((lean, i) => ({ t: 0.004 + i * 0.012, lean }));
  const from = o.edge === 'lobed' ? 0.1 : 0.05;
  for (let k = 0; k < n; k++) {
    const g = clamp((k + 0.25 + (s > 0 ? 0.5 * skew.shift : 0) + 0.5 * local * rng.range(-0.42, 0.42)) * space, 0.002, 0.99);
    starts.push({ t: (from + (0.93 - from) * g ** 0.96) * top, lean: null });
  }
  starts.sort((a, b) => a.t - b.t);
  const veins = [];
  let least = o.base ? 0.05 : 0.1;
  for (const { t, lean } of starts) {
    const root = [0, t];
    const want = (lean ?? o.lean * (1.1 - 0.28 * t)) * (1 + 0.13 * Math.min(o.edge === 'lobed' ? 0.8 : 2, local) * rng.range(-1, 1));
    // Enden: der kanten ligger i riktig retning fra festet
    let u = least;
    while (u < 0.985) {
      const [x, y] = rim.at(u);
      if (Math.atan2(x, y - t) <= want) break;
      u += 0.004;
    }
    if (u >= 0.975) break;
    if (lean !== null) {
      // En nerve fra stilkfestet som bare ville fulgt kanten, finnes ikke
      const [p, q] = [lerp(root, rim.at(u), 0.5), rim.at(u * 0.5)];
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.045) continue;
    }
    veins.push({ t, u, root, bow: (o.arch * (1 + 0.5 * local * rng.range(-1, 1)))  });
    least = u + (o.edge === 'lobed' ? 0.3 / n : 0.028);
  }
  let edge = rim.part(0, 1, 260);
  const teeth = [];
  const marks = [0, ...veins.map((v) => v.u), 1];
  if (o.edge === 'lobed') {
    // Fliker: runde topper rundt enden av hver nerve, og bukter inn mot hovednerven mellom dem
    const pull = (u, d, y) => lerp(rim.at(u), [0, y], d);
    const knots = [rim.at(0), pull(marks[1] * 0.3, 0.12, 0.1), pull(marks[1] * 0.62, 0.2, 0.15)];
    veins.forEach((v, k) => {
      const lo = k ? veins[k - 1].u : 0;
      const last = k + 1 === veins.length;
      const hi = last ? 1 : veins[k + 1].u;
      const small = local * rng.range(-0.05, 0.09); // noen fliker er kortere enn de andre
      if (k) knots.push(pull(v.u - (v.u - lo) * 0.2, 0.1 + small, v.t));
      knots.push(pull(v.u, small, v.t), pull(v.u + (hi - v.u) * 0.2, 0.04 + small, v.t));
      const deep = o.tooth * (1 + 0.32 * local * rng.range(-1, 1)) * (last ? 0.34 : k ? 1 : 0.8);
      const y = last ? mix(v.t, 1, 0.4) : mix(v.t, veins[k + 1].t, 0.75);
      knots.push(pull(v.u + (hi - v.u) * (last ? 0.42 : 0.5 + 0.05 * local * rng.range(-1, 1)), clamp(deep, 0, 0.78), y));
    });
    knots.push(pull(mix(veins.at(-1).u, 1, 0.72), 0.02, 0.9), rim.at(1));
    edge = spline(knots, 10);
  } else if (o.edge !== 'smooth' && o.edge !== 'slit') {
    for (let k = 0; k + 1 < marks.length; k++) {
      const [lo, hi] = [marks[k], marks[k + 1]];
      const many = o.edge === 'wavy' ? 0 : Math.max(0, Math.round((o.minor ?? 0) * clamp((hi - lo) / (0.75 / (n + 1)), 0.4, 4) * clamp(Math.sqrt(1 / sides), 0.5, 1.6)));
      for (let j = 1; j <= many; j++) teeth.push({ u: mix(lo, hi, (j + 0.22 * local * rng.range(-1, 1)) / (many + 1)), big: 0.62, band: k });
      if (k + 2 < marks.length) teeth.push({ u: hi, big: 1, vein: k });
    }
    for (const t of teeth) {
      const calm = Math.min(1, (t.u - (o.bare ?? 0.02)) * 9, (1 - t.u) * 9);
      t.size = o.tooth * t.big * Math.max(0, calm) * (1 + 0.45 * local * rng.range(-1, 1)) * (o.edge === 'wavy' ? 1 : clamp(rim.at(t.u)[0] / 0.12, 0.45, 1));
    }
    // En tann blir aldri lengre enn avstanden til den neste tåler
    teeth.sort((a, b) => a.u - b.u).forEach((t, i) => {
      const room = Math.min(t.u - (teeth[i - 1]?.u ?? 0), (teeth[i + 1]?.u ?? 1) - t.u) * rim.all;
      t.size = Math.min(t.size, room * 0.62);
    });
    edge = toothed(rim, teeth.filter((t) => t.size > 0), o.edge);
  }
  // Nervene. Den ytterste biten går helt ut i tannen.
  for (const v of veins) {
    const end = o.edge === 'lobed' ? rim.at(v.u) : rim.at(v.u);
    v.end = end;
    v.pl = arc(v.root, end, -v.bow);
  }
  return { rim, edge, veins, teeth };
}

/** Kanten med tenner. Hver tann stiger langsomt på siden mot stilken, og faller bratt på siden mot spissen. */
function toothed(rim, teeth, edge) {
  const out = [rim.at(0)];
  const normal = (u) => {
    const [a, b] = [rim.at(u - 0.006), rim.at(u + 0.006)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return { n: [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], t: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] };
  };
  const list = [...teeth].sort((a, b) => a.u - b.u);
  let from = 0;
  list.forEach((t, i) => {
    const next = list[i + 1]?.u ?? 1;
    const { n, t: along } = normal(t.u);
    const q = rim.at(t.u);
    const soft = edge !== 'serrate';
    const push = soft ? 0 : t.size * 0.6;
    t.tip = [q[0] + n[0] * t.size + along[0] * push, q[1] + n[1] * t.size + along[1] * push];
    const back = t.u + (next - t.u) * (soft ? 0.5 : 0.2);
    const valley = rim.at(back);
    if (soft) {
      // Runde bølger: jevn overgang mellom topp og dal
      const steps = 9;
      for (let k = 1; k <= steps; k++) {
        const u = mix(from, t.u, k / steps);
        const w = (0.5 - 0.5 * Math.cos((Math.PI * k) / steps)) ** (edge === 'crenate' ? 0.8 : 1) * t.size;
        const m = normal(u).n;
        const p = rim.at(u);
        out.push([p[0] + m[0] * w, p[1] + m[1] * w]);
      }
      for (let k = 1; k <= steps; k++) {
        const u = mix(t.u, back, k / steps);
        const w = (0.5 + 0.5 * Math.cos((Math.PI * k) / steps)) * t.size;
        const m = normal(u).n;
        const p = rim.at(u);
        out.push([p[0] + m[0] * w, p[1] + m[1] * w]);
      }
    } else {
      // Når avstanden er stor, følger kanten bladet først
      const start = Math.max(from, t.u - Math.max(0.02, t.size * 2.4));
      for (let u = from + 0.012; u < start - 0.004; u += 0.012) out.push(rim.at(u));
      const p0 = rim.at(start);
      const c = [mix(p0[0], t.tip[0], 0.55) + n[0] * t.size * 0.34, mix(p0[1], t.tip[1], 0.55) + n[1] * t.size * 0.34];
      for (let k = 0; k <= 7; k++) {
        const e = k / 7;
        out.push([0, 1].map((d) => (1 - e) ** 2 * p0[d] + 2 * e * (1 - e) * c[d] + e * e * t.tip[d]));
      }
      const c2 = [mix(t.tip[0], valley[0], 0.6) - n[0] * t.size * 0.12, mix(t.tip[1], valley[1], 0.6) - n[1] * t.size * 0.12];
      for (let k = 1; k <= 4; k++) {
        const e = k / 4;
        out.push([0, 1].map((d) => (1 - e) ** 2 * t.tip[d] + 2 * e * (1 - e) * c2[d] + e * e * valley[d]));
      }
    }
    from = back;
  });
  for (let u = from + 0.008; u < 1; u += 0.008) out.push(rim.at(u));
  out.push(rim.at(1));
  return out;
}

/** Ett halvt lønneblad (høyre side), i samme form som halfPinnate, men med en hovednerve i hver flik. */
function halfPalm(o, { rng, side, local, skew, teeth }) {
  const s = side;
  const wide = 1 + s * skew.wide;
  const wiggle = (k) => 1 + k * local * rng.range(-1, 1);
  const rows = MAPLE.map((lobe, i) => {
    const a = ((lobe.deg * wide * wiggle(i ? 0.06 : 0)) * Math.PI) / 180;
    const long = lobe.long * (i ? wiggle(0.09) * (1 + s * skew.wide * 0.6) : 1);
    const tip = [Math.sin(a) * long, Math.cos(a) * long];
    const pl = i ? arc([0, 0], tip, -0.1 * wiggle(1), 30) : arc([0, 0], tip, 0, 30);
    const line = track(pl);
    /** langs: 0–1 av fliken. på tvers: positivt mot spissen av bladet når up er sant */
    const at = (along, across, up) => {
      const [p, q] = [line.at(along - 0.02), line.at(along + 0.02)];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const [tx, ty] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
      const m = line.at(along);
      const w = across * (up ? 1 : -1);
      return [m[0] - ty * w, m[1] + tx * w];
    };
    const row = (list = [], up) => list.map(([x, y]) => ({ along: clamp(x * wiggle(0.05), 0.2, 0.94), across: y * wiggle(0.16) * (0.55 + 0.45 * teeth), up }));
    return { line, at, up: row(lobe.up, true), low: row(lobe.low, false) };
  });
  // Kanten bygges fra stilken og opp til den øverste spissen. ends: der en nerve når kanten.
  const edge = [[0, 0]];
  const ends = [];
  const curve = (c, q, n = 10) => {
    const p = edge.at(-1);
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      edge.push([0, 1].map((e) => (1 - t) ** 2 * p[e] + 2 * t * (1 - t) * c[e] + t * t * q[e]));
    }
  };
  const smooth = (list) => edge.push(...spline([edge.at(-1), ...list], 8).slice(1));
  const mark = (axis, along, back = 0) => ends.push({ axis, along, i: edge.length - 1 - back });
  const root = (t) => clamp(t.along - t.across * 1.15, 0.1, 0.9);
  for (let i = rows.length - 1; i >= 0; i--) {
    const { at, up, low } = rows[i];
    const bay = MAPLE_BAYS[i] && [(MAPLE_BAYS[i][0] * wide * wiggle(0.05) * Math.PI) / 180, MAPLE_BAYS[i][1] * wiggle(0.12) * mix(1.25, 1, clamp(teeth, 0, 2))];
    const first = at(low[0].along, low[0].across, false);
    if (!bay) {
      // Hjerteformet grunn
      const y = -0.075 + skew.foot * s;
      smooth([[0.07, y], [0.17, y * 0.9], lerp([0.2, y * 0.6], first, 0.55), first]);
    } else {
      const b = [Math.sin(bay[0]) * bay[1], Math.cos(bay[0]) * bay[1]];
      const p = edge.at(-1);
      const here = edge.length;
      const sag = (q, k) => lerp(lerp(q, b, 0.62), [0, 0], k);
      smooth([sag(p, 0.05), b, sag(first, 0.05), first]);
      // En nerve til midten av hver side av bukta
      ends.push({ axis: i + 1, along: clamp(rows[i + 1].up.at(-1)?.along - 0.42 || 0.2, 0.14, 0.6), i: here + 6 });
      ends.push({ axis: i, along: clamp(low[0].along - 0.42, 0.16, 0.6), i: edge.length - 8 });
    }
    mark(i, root(low[0]));
    for (let k = 1; k < low.length; k++) {
      const [a, b] = [low[k - 1], low[k]];
      curve(at(mix(a.along, b.along, 0.3), Math.min(a.across, b.across) * 0.38, false), at(b.along, b.across, false));
      mark(i, root(b));
    }
    curve(at(mix(low.at(-1).along, 1, 0.42), low.at(-1).across * 0.05, false), rows[i].line.at(1), 12);
    ends.push({ axis: i, along: 1, i: edge.length - 1 });
    const outer = [...up].reverse();
    outer.forEach((b, k) => {
      const a = k ? outer[k - 1] : { along: 1, across: 0 };
      curve(k ? at(mix(a.along, b.along, 0.7), Math.min(a.across, b.across) * 0.38, true) : at(mix(b.along, 1, 0.42), b.across * 0.05, true), at(b.along, b.across, true), 12);
      mark(i, root(b));
    });
  }
  const strong = ends.map((e) => {
    const { line } = rows[e.axis];
    const from = line.at(e.along);
    const to = edge[e.i];
    // Nervene i øvre og nedre side av fliken buer hver sin vei, ut mot spissen av fliken
    const [p, q] = [line.at(e.along - 0.02), line.at(Math.min(1, e.along + 0.02))];
    const turn = Math.sign((q[0] - p[0]) * (to[1] - from[1]) - (q[1] - p[1]) * (to[0] - from[0])) || 1;
    return { ...e, pl: e.along >= 1 ? null : arc(from, to, turn * 0.16 * wiggle(0.5)) };
  });
  const bands = [];
  const between = (a, b) => edge.slice(a, b + 1);
  strong.forEach((b, k) => {
    const a = strong[k - 1];
    const B = rows[b.axis].line;
    if (!a) {
      const half = Math.round(b.i * 0.5);
      bands.push({ a: between(0, half), b: [...B.part(0, b.along, 14), ...b.pl.slice(1)], inner: [[0, 0], [0, 0]], outer: between(half, b.i) });
      return;
    }
    const A = rows[a.axis].line;
    const outer = between(a.i, b.i);
    if (a.axis !== b.axis) bands.push({ wide: true, a: [...A.part(0, a.along, 14), ...a.pl.slice(1)], b: [...B.part(0, b.along, 14), ...b.pl.slice(1)], inner: [[0, 0], [0, 0]], outer });
    else if (!b.pl) bands.push({ a: a.pl, b: A.part(a.along, 1, 14), inner: [a.pl[0], a.pl[0]], outer });
    else if (!a.pl) bands.push({ a: B.part(b.along, 1, 14), b: b.pl, inner: [b.pl[0], b.pl[0]], outer });
    else bands.push({ a: a.pl, b: b.pl, inner: A.part(a.along, b.along, 4), outer });
  });
  return { edge, axes: rows.map((r) => r.line.part(0, 0.985, 30)), side: strong.filter((v) => v.pl).map((v) => v.pl), bands, twigs: [] };
}

/** Feltene mellom nervene i et halvt fjærnervet blad, og grenene ut til de små tennene. */
function pinnateBands(o, h) {
  const { rim, edge, veins, teeth } = h;
  const top = o.top ?? 1;
  const axis = (a, b) => Array.from({ length: 9 }, (_, i) => [0, mix(a, b, i / 8)]);
  let cut = (a, b) => rim.part(a, b, Math.max(8, Math.round((b - a) * 220)));
  if (o.edge === 'lobed') {
    // Feltene følger flikene
    const idx = new Map([[0, 0], [1, edge.length - 1]]);
    let from = 0;
    for (const v of veins) {
      const near = edge.reduce((m, q, i) => (i >= from && Math.hypot(q[0] - v.end[0], q[1] - v.end[1]) < Math.hypot(edge[m][0] - v.end[0], edge[m][1] - v.end[1]) ? i : m), from);
      idx.set(v.u, near);
      v.pl = arc(v.root, edge[near], -v.bow);
      from = near + 1;
    }
    cut = (a, b) => edge.slice(idx.get(a) ?? Math.round(mix(0, idx.get(b), 0.4)), (idx.get(b) ?? Math.round(mix(0, idx.get(veins[0].u), 0.4))) + 1);
  }
  const low = veins[0].u * 0.4;
  const bands = [{ a: cut(0, low), b: veins[0].pl, inner: [rim.at(0), veins[0].root], outer: cut(low, veins[0].u), u0: low, u1: veins[0].u }];
  veins.forEach((v, k) => {
    const n = veins[k + 1];
    if (n) bands.push({ a: v.pl, b: n.pl, inner: axis(v.t, n.t), outer: cut(v.u, n.u), u0: v.u, u1: n.u });
    else bands.push({ last: true, a: v.pl, b: axis(v.t, top), inner: [v.root, v.root], outer: cut(v.u, 1), u0: v.u, u1: 1 });
  });
  return { bands, small: teeth.filter((t) => t.band !== undefined && t.size > 0) };
}

/** Tverrnerver og fint nett i ett felt. Alt regnes ut i feltets egne mål, så ingenting stikker utenfor. */
function fillBand(band, { gap, cell, level, rng, lean, reach = 1, rough }) {
  const P = patch(band.a, band.b, band.inner, band.outer);
  const [la, lb] = [length(band.a), length(band.b)];
  const long = (la + lb) / 2;
  if (long < gap * 0.8) return { fine: [], net: [] };
  const step = gap / long;
  // Tverrnervene står omtrent vinkelrett på sidenervene
  const shift = clamp((length(band.inner) * Math.cos(lean)) / long, 0, 0.6) * (band.last || band.wide ? 0 : 1);
  const width = (f) => { const [p, q] = [P(clamp(f, 0, 1), 0.02), P(clamp(f, 0, 1), 0.98)]; return Math.hypot(p[0] - q[0], p[1] - q[1]); };
  const fine = [];
  const net = [];
  const rows = [];
  for (let f0 = step * rng.range(0.4, 0.9); f0 < reach + shift; f0 += step * rng.range(0.78, 1.25)) {
    const w = width(f0 - shift / 2);
    if (w < gap * 0.55) continue;
    const n = clamp(Math.round(w / cell), 1, 60);
    // Knekkpunktene: der nettet fester seg, trekkes nerven litt til siden
    const kink = Array.from({ length: n + 1 }, (_, i) => (i === 0 || i === n ? 0 : ((i % 2) * 2 - 1) * step * 0.13 + step * 0.16 * rough * rng.range(-1, 1)));
    const bow = step * 0.5 * rough * rng.range(-1, 1);
    const knots = Array.from({ length: n + 1 }, (_, i) => (i === 0 || i === n ? i / n : (i + 0.22 * rng.range(-1, 1)) / n));
    const at = (v) => {
      let i = 0;
      while (i < n - 1 && knots[i + 1] < v) i++;
      const u = clamp((v - knots[i]) / (knots[i + 1] - knots[i]), 0, 1);
      return f0 - shift * v + bow * Math.sin(Math.PI * v) + mix(kink[i], kink[i + 1], u * u * (3 - 2 * u));
    };
    rows.push({ at, knots, n, w });
  }
  // Der feltet smalner, tynnes nervene ut, så de ikke klumper seg
  const tight = (f, v) => {
    const [p, q] = [P(clamp(f, 0, 1), v), P(clamp(f + step * 0.5, 0, 1), v)];
    return Math.hypot(p[0] - q[0], p[1] - q[1]) / (gap * 0.5);
  };
  const draw = (at, v0, v1, n, least = 0) => {
    // Bare den delen som ligger i feltet
    const out = [];
    let run = [];
    for (let i = 0; i <= n; i++) {
      const v = mix(v0, v1, i / n);
      const f = at(v);
      if (f > 0.004 && f < Math.min(reach, 0.985) && (!least || tight(f, v) > least)) run.push(P(f, v));
      else if (run.length) {
        out.push(run);
        run = [];
      }
    }
    if (run.length) out.push(run);
    return out.filter((q) => q.length > 1);
  };
  rows.forEach((r, k) => {
    fine.push(...draw(r.at, 0, 1, Math.max(6, r.n * 3), k % 2 ? 0.62 : k % 4 ? 0.33 : 0.16));
    const next = rows[k + 1];
    if (!next) return;
    // Forbindelser på langs. På nivå 3 bare noen få, på nivå 4 et helt nett med frie ender i maskene.
    const share = level > 3 ? 1 : 0.22;
    for (let i = 1; i < r.n; i++) {
      if (level < 4 && rng.random() > share) continue;
      const v = r.knots[i];
      const to = next.knots.reduce((m, q) => (Math.abs(q - v) < Math.abs(m - v) ? q : m), 9);
      const end = to > 0 && to < 1 ? to : v;
      const wob = 0.18 / r.n * rng.range(-1, 1);
      const [f0, f1] = [r.at(v), next.at(end)];
      const link = Array.from({ length: 5 }, (_, j) => { const u = j / 4; return [mix(f0, f1, u), mix(v, end, u) + wob * Math.sin(Math.PI * u)]; });
      if (link.some(([f, w]) => tight(f, w) < 0.62 || f < 0.004 || f > Math.min(reach, 0.985))) continue;
      (level > 3 ? net : fine).push(link.map(([f, w]) => P(f, w)));
      if (level > 3 && rng.random() < 0.75) {
        const m = link[2];
        const way = rng.random() < 0.5 ? -1 : 1;
        const l = (0.3 + 0.25 * rng.random()) / r.n;
        const g = (f1 - f0) * rng.range(-0.22, 0.22);
        net.push([P(...m), P(m[0] + g * 0.4, m[1] + way * l * 0.6), P(m[0] + g, m[1] + way * l)]);
      }
    }
  });
  return { fine, net };
}

/**
 * Ett blad i egne mål.
 * @param {object} q  species, level 1–4, sides (faktor for antall sidenerver), cell (nettet, i bladlengder),
 *   gap (avstand mellom tverrnerver), teeth (faktor), fantasy 0–1, form, natural 0–1 (ulikhet fra blad til blad),
 *   skew (ulikhet mellom halvdelene, 1 = som hos arten), local (lokale skjevheter, 1 = som hos arten),
 *   curl 0–1 (hvor bølget bladet ligger), rng, noise
 * @returns {{rim, rims, stalk, main, side, fine, net, fields}}  alt i bladets mål
 */
export function makeLeaf(q) {
  const o = LEAVES[q.species];
  if (o.fan) return fanLeaf(o, q);
  return o.compound || o.hand ? compoundLeaf(o, q) : simpleLeaf(o, q);
}

function simpleLeaf(spec, { level = 3, sides = 1, cell = 0.03, gap = 0.03, teeth = 1, fantasy = 0, form = 'curl', natural = 0, skew = 1, local = 1, curl = 0, rng, noise, way = 0 }) {
  const seed = rng.range(0, 900);
  const o = { ...spec, seed, tooth: (spec.tooth ?? 0) * teeth };
  // Fra blad til blad: likt på begge sider
  const own = (k) => natural * clamp(noise.simplex2(seed + 60 + k * 11, 3.7) * 1.3, -1, 1);
  if (natural > 0) {
    o.widen = 1 + 0.22 * own(1);
    if (o.half) o.half = o.half.map(([x, y], i, l) => (i && i < l.length - 1 ? [x, y > 0 ? y ** (1 + 0.2 * own(2)) : y] : [x, y]));
    if (o.lean) o.lean *= 1 + 0.13 * own(4);
    o.stalk *= 1 + 0.4 * own(5);
    if (o.pairs && o.edge !== 'lobed') o.pairs = Math.max(2, Math.round(o.pairs * (1 + 0.24 * own(7))));
  }
  const rough = local * (o.rough ?? 1);
  // Hvilken side som er størst, veksler
  const hand = way || (rng.random() < 0.5 ? -1 : 1);
  const some = (k) => 0.75 + 0.5 * rng.random() * k;
  const tilt = { wide: o.skew.wide * skew * hand * some(1), foot: o.skew.foot * skew * hand * some(0.6), shift: clamp(o.skew.shift * skew, 0, 1) };
  const stream = Math.floor(rng.random() * 1e9);
  const roll = form === 'curl' ? fantasy : 0;

  const halves = [1, -1].map((s) => {
    const args = { rng: createRng(stream + (local && s < 0 ? 977 : 0)), noise, side: s, local: rough, skew: tilt, sides, teeth };
    const flip = (pl) => (s > 0 ? pl : pl.map(([x, y]) => [-x, y]));
    let h;
    if (o.palm) h = halfPalm(o, args);
    else {
      const raw = halfPinnate(o, args);
      const { bands, small } = o.arcs ? { bands: [], small: [] } : pinnateBands(o, raw);
      const slit = o.edge === 'slit' ? slits(bands, { rng: args.rng, local: rough, deep: teeth }) : null;
      if (slit) raw.edge = slit.edge;
      const side = [];
      if (!o.arcs) {
        raw.veins.forEach((v, k) => {
          const tooth = raw.teeth.find((t) => t.vein === k && t.tip);
          if (o.loops) {
            // Nerven svinger opp innenfor kanten og møter den neste
            const P = patch(bands[k + 1].a, bands[k + 1].b, bands[k + 1].inner, bands[k + 1].outer);
            const e = bands[k + 1].last ? 0.55 : 0.88;
            side.push([...track(v.pl).part(0, 0.86, 16), ...Array.from({ length: 8 }, (_, i) => { const w = (i + 1) / 8; return P(mix(0.86, e, w) + 0.06 * Math.sin(Math.PI * w), w * (bands[k + 1].last ? 0.7 : 1)); })]);
          } else side.push(tooth ? [...v.pl, lerp(v.pl.at(-1), tooth.tip, 0.85)] : v.pl);
        });
        // De små tennene får hver sin gren fra nerven over
        const twigs = [];
        for (const t of small) {
          const b = bands[t.band];
          if (!b || length(b.b) < 0.05) continue;
          const m = clamp((t.u - b.u0) / (b.u1 - b.u0), 0, 1);
          if (m <= 0.02 || m >= 0.97) continue;
          const P = patch(b.a, b.b, b.inner, b.outer);
          const f0 = o.loops ? 0.9 : clamp(0.97 - (1 - m) * (b === bands[0] ? 0.7 : 0.42), 0.15, 0.93);
          const v0 = o.loops ? m : 1;
          const pl = Array.from({ length: 9 }, (_, i) => { const u = i / 8; return P(mix(f0, 1, u), mix(v0, m, u ** 0.85)); });
          if (t.tip) pl.push(lerp(pl.at(-1), t.tip, 0.8));
          if (length(pl) > 0.012) twigs.push(pl);
        }
        h = { edge: raw.edge, axes: [], side, bands, twigs, holes: slit?.holes ?? [], fingers: slit?.fingers };
      } else h = { edge: raw.edge, rim: raw.rim, axes: [], side: [], bands: [], twigs: [] };
    }
    // Fra virkelighet til fantasi: endene av sidenervene ruller seg sammen
    if (roll > 0) h.side = h.side.map((pl) => coil(pl, roll, -1));
    const fine = [];
    const net = [];
    if (level > 2 && roll < 0.6) for (const band of h.bands) {
      const r = fillBand(band, { gap, cell, level, rng: args.rng, lean: o.lean, reach: (o.loops ? 0.86 : 1) * (1 - roll * 0.6), rough: 0.4 + 0.6 * Math.min(2, rough) });
      fine.push(...r.fine);
      net.push(...r.net);
    }
    return {
      s, rim: h.rim, holes: (h.holes ?? []).map(flip), edge: flip(h.edge), axes: h.axes.slice(1).map(flip), mid: h.axes[0], side: h.side.map(flip), twigs: (roll > 0.05 ? [] : h.twigs).map(flip), fine: fine.map(flip), net: net.map(flip),
      fields: h.fingers ? h.fingers.map((ring, k) => ({ side: s, k, m: 0, ring: flip(ring) })) : roll < 0.02 ? h.bands.map((b, k) => ({ side: s, k, m: 0, ring: flip([...b.a, ...b.outer, ...[...b.b].reverse(), ...[...b.inner].reverse()]) })) : [],
    };
  });

  let rim = [...halves[0].edge, ...[...halves[1].edge].reverse().slice(1)];
  if (Math.hypot(rim[0][0] - rim.at(-1)[0], rim[0][1] - rim.at(-1)[1]) > 1e-9) rim.push(rim[0]);
  else rim[rim.length - 1] = rim[0];
  const strange = fantasy > 0 && form !== 'curl';
  if (strange) rim = strangeRim(rim, form, fantasy * (o.palm || o.edge === 'lobed' ? 0.6 : 1), seed);
  let main = o.palm ? [halves[0].mid, ...halves.flatMap((h) => h.axes)] : [Array.from({ length: 41 }, (_, i) => [0, (i / 40) * (o.top ?? 1) * 0.995])];
  let [side, twigs, fine, net, fields] = ['side', 'twigs', 'fine', 'net', 'fields'].map((k) => halves.flatMap((h) => h[k]));
  let holes = halves.flatMap((h) => h.holes);
  if (o.arcs) ({ side, fine } = arcVeins(o, halves, { level, sides, gap, rng }));
  if (level < 2) [side, twigs, fine, net] = [[], [], [], []];
  return settle({ rim, holes, main, side, twigs, fine, net, fields }, { o, strange, natural, rough, skew, curl, noise, seed, hand, deep: o.palm || o.edge === 'lobed' || o.edge === 'slit' });
}

/** Som insideRings, men med kantene sortert i rader, så mange punkter kan prøves raskt. */
function rowTest(rings) {
  const ys = rings.flat().map((q) => q[1]);
  const [low, high] = [Math.min(...ys), Math.max(...ys)];
  const n = 200;
  const row = (y) => Math.floor(((y - low) / (high - low || 1)) * n);
  const rows = Array.from({ length: n + 1 }, () => []);
  for (const r of rings) for (let i = 1; i < r.length; i++) {
    const [a, b] = [r[i - 1], r[i]];
    if (a[1] !== b[1]) for (let k = row(Math.min(a[1], b[1])); k <= row(Math.max(a[1], b[1])); k++) rows[k].push([a, b]);
  }
  return (x, y) => {
    let is = false;
    for (const [a, b] of rows[row(y)] ?? []) if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) is = !is;
    return is;
  };
}

/** Siste steg for ett blad: klipper nervene mot kanten, bøyer og vrir hele bladet litt, og legger til stilken. */
function settle({ rim, holes, main, side, twigs, fine, net, fields }, { o, strange, natural, rough, skew, curl, noise, seed, hand, deep }) {
  const inside = rowTest([rim, ...holes]);
  // En fantasikant kan skjære av nervene
  if (strange) {
    holes = holes.filter((r) => r.every((q) => insideRings([rim], ...q)));
    [main, side, twigs, fine, net] = [main, side, twigs, fine, net].map((l) => divide(l, inside, 0.004).yes);
    if (!main.length) main = [[[0, 0], [0, 0.5]]];
    fields = [];
  }
  // Dype bukter, spalter og hull skjærer av de fine nervene
  if (!strange && deep) [fine, net] = [fine, net].map((l) => l.flatMap((pl) => (pl.every((q) => inside(...q)) ? [pl] : divide([pl], inside, 0.004).yes)));

  // Hele bladet bøyer og vrir seg litt, og nervene følger med
  const sway = (0.012 + 0.03 * natural) * rough;
  const sickle = (o.sickle ?? 0) * hand * Math.min(2, skew);
  const phase = seed % TAU;
  const wide = o.width || 0.4;
  const warp = ([x, y]) => {
    let [a, b] = [x, y];
    a += sway * Math.sin(y * 4.6 + phase) * Math.max(0, y) + sickle * (y > 0 ? Math.sin(Math.PI * Math.min(1, y)) : 0);
    a += 0.022 * Math.min(1.4, rough) * noise.simplex2(seed + x * 1.4, y * 1.4);
    b += 0.022 * Math.min(1.4, rough) * noise.simplex2(seed + 50 + x * 1.4, y * 1.4) * Math.min(1, Math.hypot(x, y) * 5);
    if (curl > 0) {
      // Kanten løfter og senker seg, sett litt på skrå
      const r = Math.min(1.3, Math.abs(x) / wide) ** 2;
      const lift = curl * wide * 0.2 * r * Math.sin(y * 11 + (x > 0 ? 0 : 2.1) + phase + 0.8 * noise.simplex2(seed + 80, y * 2));
      a -= curl * 0.22 * x * (x * hand > 0 ? 1 : 0.15) * (0.6 + 0.4 * Math.sin(y * 3 + phase));
      b += lift;
    }
    return [a, b];
  };
  const zero = warp([0, 0]);
  const move = (list) => list.map((pl) => pl.map((p) => { const [x, y] = warp(p); return [x - zero[0], y - zero[1]]; }));
  [rim] = move([rim]);
  rim[rim.length - 1] = rim[0];
  [main, side, twigs, fine, net, holes] = [main, side, twigs, fine, net, holes].map(move);
  for (const r of holes) r[r.length - 1] = r[0];
  fields = fields.map((f) => {
    const [ring] = move([f.ring]);
    // Et felt med hull i
    const cut = holes.filter((h) => h.some((e) => insideRings([ring], ...e)));
    return { ...f, ring, ...(cut.length && { rings: subtract(ring, cut) }) };
  });
  const stalk = Array.from({ length: 13 }, (_, i) => {
    const t = o.fan === 'waterlily' ? 0.001 * (i / 12) : i / 12; // stilken på nøkkerosen er skjult under bladet
    return [Math.sin(t * 2) * o.stalk * 0.12 * Math.sin(seed), -t * o.stalk];
  }).reverse();
  return { rim, rims: [rim, ...holes], rimLines: [rim, ...holes], parts: [{ ring: rim, veins: [...main, ...side] }], stalk, main, side: [...side, ...twigs], strong: side.length, fine, net, spores: [], fields };
}

/** Monstera: en spalte fra kanten i hvert felt mellom to sidenerver, og hull nærmere hovednerven. deep: hvor dype (1 = vanlig). */
function slits(bands, { rng, local, deep }) {
  const edge = [];
  const holes = [];
  const fingers = [];
  let low = []; // nedre side av fingeren som bygges, fra hovednerven og ut
  edge.push(...bands[0].a);
  low.push(...bands[0].a);
  bands.forEach((band, k) => {
    const P = patch(band.a, band.b, band.inner, band.outer);
    const line = (f0, f1, v0, v1, n) => Array.from({ length: n + 1 }, (_, i) => P(mix(f0, f1, i / n), typeof v0 === 'function' ? v0(mix(f0, f1, i / n)) : mix(v0, v1, i / n)));
    const wide = length(band.outer);
    const r = (a) => local * rng.range(-a, a);
    const v = clamp(0.5 + r(0.1), 0.3, 0.7);
    const some = k > 0 && !band.last && deep > 0 && wide > 0.045;
    // Innerst i spalten, regnet fra hovednerven
    const f0 = clamp(mix(1, 0.4 + 0.12 * Math.abs(2 * (k / bands.length) - 1) + r(0.12), Math.min(1.3, deep)), 0.2, 0.96);
    const w = (f) => Math.min(0.21, 0.03 / wide) * Math.sqrt(clamp((f - f0) / (1 - f0) * 2.6, 0, 1)) * mix(1, 0.62, clamp((f - f0) / (1 - f0), 0, 1) ** 2);
    const mid = line(0.02, some ? f0 : 0.97, v, v, 12);
    if (some) {
      const [down, up] = [line(1, f0, (f) => v - w(f), 0, 26), line(f0, 1, (f) => v + w(f), 0, 26)];
      const [first, last] = [line(1, 1, 0, v - w(1), 10), line(1, 1, v + w(1), 1, 10)];
      edge.push(...first, ...down, ...up, ...last);
      fingers.push([...low, ...first, ...down, ...[...mid].reverse()]);
      low = [...mid, ...up, ...last];
      // Hull innenfor spalten, og av og til ett til
      const count = f0 > 0.34 ? (rng.random() < 0.35 + 0.2 * local ? 2 : 1) : 0;
      for (let j = 0; j < count; j++) {
        const long = (f0 - 0.1) / count;
        const c = 0.07 + long * (j + 0.5) + r(0.02);
        const [a, h] = [long * rng.range(0.27, 0.36), Math.min(0.25, 0.04 / wide) * rng.range(0.7, 1.1) * (count > 1 && !j ? 0.7 : 1)];
        holes.push(Array.from({ length: 37 }, (_, i) => { const t = ((i % 36) / 36) * TAU; return P(c + Math.cos(t) * a, v + Math.sin(t) * h * (1 + 0.25 * Math.cos(t))); }));
      }
    } else {
      edge.push(...line(1, 1, 0, 1, 24));
      low.push(...line(1, 1, 0, 1, 24));
    }
  });
  fingers.push(low);
  return { edge: edge.filter((q, i) => !i || Math.hypot(q[0] - edge[i - 1][0], q[1] - edge[i - 1][1]) > 1e-7), holes, fingers };
}

/** Ginkgo og hvit nøkkerose: nervene går ut fra stilken som en vifte og deler seg i to, igjen og igjen. */
function fanLeaf(o, { species, level = 3, sides = 1, gap = 0.03, cell = 0.03, teeth = 1, fantasy = 0, form = 'curl', natural = 0, skew = 1, local = 1, curl = 0, rng, noise, way = 0 }) {
  const seed = rng.range(0, 900);
  const lily = species === 'waterlily';
  const own = (k) => natural * clamp(noise.simplex2(seed + 60 + k * 11, 3.7) * 1.3, -1, 1);
  const rough = local * o.rough;
  const hand = way || (rng.random() < 0.5 ? -1 : 1);
  const wide = (v) => 1 + clamp(v * 3, -1, 1) * hand * o.skew.wide * skew;
  const open = (o.reach * (lily ? 1 - 0.03 * own(1) : 1 + 0.2 * own(1)) * Math.PI) / 180;
  const n = (k, u, f) => noise.simplex2(seed + k * 17, u * f);
  // Ginkgo: hakket i midten er dypt hos noen blader og nesten borte hos andre
  const cleft = lily ? 0 : clamp((0.42 + 0.4 * own(2) + 0.12 * n(9, 1, 1) * local) * teeth, 0, 0.85);
  const side = lily ? 0 : 0.05 * rough * n(8, 1, 1);
  /** Avstanden fra stilken til kanten. v: −1 til 1 */
  const R = (v) => {
    const a = Math.abs(v);
    if (lily) return (1 - 0.13 * Math.sin((a * Math.PI) / 2) ** 2 + 0.02 * Math.cos(a * 5)) * wide(v) * (1 + 0.02 * rough * n(1, v + 3, 2.2) + 0.008 * rough * n(2, v, 9)) * (1 - 0.32 * Math.max(0, (a - 0.93) / 0.07) ** 2.4);
    const round = 1 - 0.1 * a ** 2 - 0.3 * Math.max(0, (a - 0.86) / 0.14) ** 2.2;
    const notch = 1 - cleft * Math.exp(-((Math.abs(v - side) / (0.05 + 0.05 * cleft)) ** 1.25));
    // Uten lokale skjevheter er bølgene i kanten like på begge sider
    const both = (k, f) => mix(n(k, a, f), n(k, v, f), Math.min(1, local));
    const frill = 0.03 * rough * n(1, v + 3, 3) + teeth * (0.016 * both(2, 9) + 0.012 * both(3, 21));
    return round * notch * wide(v) * (1 + frill);
  };
  // Sidene av viften er litt hule: den er smalest ved stilken
  const angle = (v, r) => open * v * (lily ? 1 : 0.7 + 0.3 * Math.min(1, r * 1.5) ** 0.8) * wide(v) ** 0.5;
  const at = (v, r) => { const a = angle(v, r); return [Math.sin(a) * r, Math.cos(a) * r]; };
  const steps = 720;
  const arcOf = (v0, v1, m) => Array.from({ length: m + 1 }, (_, i) => { const v = mix(v0, v1, i / m); return at(v, R(v)); });
  const flank = (v) => Array.from({ length: 24 }, (_, i) => at(v, (R(v) * i) / 24));
  let rim = [...flank(1), ...arcOf(1, -1, steps), ...flank(-1).reverse()];
  rim[rim.length - 1] = rim[0];

  const [strong, fine, net] = [[], [], []];
  const forks = [];
  const need = gap * (lily ? [6, 4, 1.9, 1.1] : [6, 2.2, 1, 0.6])[level - 1] / Math.max(0.3, sides);
  const roll = form === 'curl' ? fantasy : 0;
  /** Én nerve fra r0 og ut. Den ene grenen fortsetter i samme strek, den andre blir en ny. */
  const grow = (pl, v0, v1, from, r0, depth) => {
    let [lo, hi, v, r] = [v0, v1, from, r0];
    for (;;) {
      const goal = (lo + hi) / 2;
      const span = open * (hi - lo);
      const fork = Math.max(r + 0.05, (need * 1.9 * (1 + 0.35 * rough * rng.range(-1, 1))) / span);
      const end = R(goal) * (lily ? 0.985 : 1);
      const stop = Math.min(fork, end);
      const ease = Math.min(stop - r, 0.09 + span * r * 0.9);
      const m = Math.max(4, Math.ceil((stop - r) / 0.02));
      for (let i = 1; i <= m; i++) {
        const q = mix(r, stop, i / m);
        const u = clamp((q - r) / ease, 0, 1);
        pl.push(at(mix(v, goal, u * u * (3 - 2 * u)) + (u < 1 ? 0 : 0.004 * rough * Math.min(1, (q - r - ease) * 12) * noise.simplex2(seed + goal * 40, q * 5)), q));
      }
      if (stop >= end - 1e-6 || fork > end - need * 0.7) {
        if (stop < end) for (let i = 1; i <= 4; i++) pl.push(at(goal, mix(stop, end, i / 4)));
        (depth < (lily ? 1 : 3) ? strong : fine).push(roll > 0 ? coil(pl, roll, goal > 0 ? -1 : 1) : pl);
        return;
      }
      forks.push([goal, stop]);
      const w = 0.5 + 0.08 * rough * rng.range(-1, 1);
      const cutAt = mix(lo, hi, w);
      const other = goal > 0 ? [lo, cutAt] : [cutAt, hi]; // den ytterste grenen fortsetter
      grow([pl.at(-1)], other[0], other[1], goal, stop, depth + 1);
      if (goal > 0) lo = cutAt;
      else hi = cutAt;
      [v, r] = [goal, stop];
    }
  };
  let main;
  const roots = lily ? Math.max(8, Math.round(20 * Math.min(1.6, sides))) : 2;
  const cuts = Array.from({ length: roots + 1 }, (_, i) => clamp(-1 + (2 * (i + (i && i < roots ? 0.3 * rough * rng.range(-0.5, 0.5) : 0))) / roots, -1, 1));
  for (let i = 0; i < roots; i++) grow([[0, 0]], cuts[i], cuts[i + 1], lily ? (cuts[i] + cuts[i + 1]) / 2 : 0, 0, 0);
  if (lily) main = [Array.from({ length: 41 }, (_, i) => at(cuts[roots / 2 | 0] ?? 0, (i / 40) * 0.97))];
  else main = [[[0, 0], [0, 0.004]]];
  if (lily && level > 2) {
    // Korte tverrnerver binder hver nerve til naboen
    const step = gap * (level > 3 ? 1.3 : 2.4);
    const lines = [...strong, ...fine].map((pl) => pl.map(([x, y]) => [Math.atan2(x, y) / Math.abs(angle(Math.sign(x) || 1, 1)), Math.hypot(x, y)]));
    const where = (r) => lines.flatMap((pl) => {
      const i = pl.findIndex(([, q]) => q >= r);
      if (i < 1) return [];
      return [mix(pl[i - 1][0], pl[i][0], (r - pl[i - 1][1]) / (pl[i][1] - pl[i - 1][1] || 1))];
    }).sort((p, q) => p - q);
    for (let r = 0.2; r < 0.95; r += step) {
      const [near, far] = [where(r), where(r + step * 0.45)];
      for (let i = 0; i + 1 < near.length; i++) {
        const dv = near[i + 1] - near[i];
        if (dv * open * r < gap * 0.6 || rng.random() < 0.3) continue;
        const to = far.reduce((m, q) => (Math.abs(q - near[i + 1]) < Math.abs(m - near[i + 1]) ? q : m), 9);
        const up = Math.abs(to - near[i + 1]) < dv * 0.4;
        const k = up ? step * 0.45 : 0;
        net.push([at(near[i], r), at(near[i] + dv * 0.5, r + k * 0.5 + gap * 0.3 * rng.range(-1, 1)), at(up ? to : near[i + 1], r + k)]);
      }
    }
  }
  const strange = fantasy > 0 && form !== 'curl';
  if (strange) rim = strangeRim(rim, form, fantasy * 0.6, seed);
  const sectors = lily ? roots : Math.max(4, 2 * Math.round(5 * sides));
  const fields = Array.from({ length: sectors }, (_, k) => {
    const [a, b] = lily ? [cuts[k], cuts[k + 1]] : [-1 + (2 * k) / sectors, -1 + (2 * (k + 1)) / sectors];
    const ring = [...flank(b), ...arcOf(b, a, Math.max(6, Math.round(steps / sectors))), ...flank(a).reverse()];
    ring[ring.length - 1] = ring[0];
    return { side: -1, k, m: 0, ring };
  });
  const all = level < 2 ? { side: [], fine: [], net: [] } : { side: strong, fine, net };
  return settle({ rim, holes: [], main, twigs: [], fields, ...all }, { o: { ...o, stalk: o.stalk * (lily ? 1 : 1 + 0.4 * own(5)) }, strange, natural: natural * (lily ? 0.4 : 1), rough, skew, curl: curl * (lily ? 0.5 : 1), noise, seed, hand, deep: true });
}

/** Ruller sammen enden av en nerve. */
function coil(pl, roll, s) {
  const l = length(pl);
  const out = track(pl).part(0, 1 - 0.42 * roll, 16);
  const [p, q] = [out.at(-2), out.at(-1)];
  let a = Math.atan2(q[1] - p[1], q[0] - p[0]);
  let r = Math.min(0.035, l * 0.2) * (0.6 + 0.4 * roll);
  let [x, y] = q;
  const turns = 1 + roll * 1.2;
  const n = Math.round(turns * 22);
  const shrink = 0.12 ** (1 / n);
  for (let i = 0; i < n; i++) {
    const da = (TAU * turns) / n;
    a -= s * da;
    x += Math.cos(a) * r * da;
    y += Math.sin(a) * r * da;
    r *= shrink;
    out.push([x, y]);
  }
  return out;
}

/** Buenervet blad: nervene går side om side fra grunnen til spissen, med korte tverrnerver mellom. */
function arcVeins(o, halves, { level, sides, gap, rng }) {
  const [side, fine] = [[], []];
  const n = Math.max(1, Math.round(o.arcs * sides));
  for (const h of halves) {
    const at = (j, u) => { const [x, y] = h.rim.at(u); return [h.s * x * (j / (n + 1)), mix(u, y, j / (n + 1))]; };
    for (let k = 1; k <= n; k++) side.push(Array.from({ length: 49 }, (_, i) => at(k, 0.004 + (i / 48) * 0.985)));
    if (level > 2) for (let k = 0; k <= n; k++) for (let u = 0.08 + rng.range(0, gap); u < 0.93; u += gap * (level > 3 ? 0.8 : 1.6) * rng.range(0.6, 1.5)) {
      const slant = rng.range(0.002, 0.016);
      fine.push([at(k, u), at(k + 0.5, u + slant * 0.7), at(k + 1, u + slant)]);
    }
  }
  return { side, fine };
}

/** Rogn og ask: småblader langs en midtstilk, eller i en vifte som hos hestekastanje, hvert med egne tenner, nerver og skjevheter. */
function compoundLeaf(o, q) {
  const { natural = 0, skew = 1, local = 1, rng, noise, fantasy = 0, form = 'curl' } = q;
  const c = o.compound ?? { pairs: o.hand.deg.length, top: 1 };
  const seed = rng.range(0, 900);
  const own = (k) => natural * clamp(noise.simplex2(seed + 60 + k * 11, 3.7) * 1.3, -1, 1);
  const pairs = o.hand ? c.pairs - (own(1) < -0.25 ? 1 : 0) : Math.max(2, c.pairs + Math.round(1.4 * own(1)));
  const bow = o.hand ? 0 : 0.05 * own(2) + 0.03 * local * rng.range(-1, 1);
  const tall = 1 - c.top; // endebladet når opp til 1
  const axis = track(Array.from({ length: 41 }, (_, i) => { const t = i / 40; return [bow * Math.sin(t * 2.6), t * (tall || 0.004)]; }));
  const spots = [];
  const rough = local * o.rough;
  for (let k = 0; k < pairs; k++) for (const s of [1, -1]) {
    const r = (a) => rough * rng.range(-a, a);
    const wide = 1 + s * o.skew.wide * skew * Math.sign(own(3) || 1);
    if (o.hand) {
      // Det nederste paret er minst og ligger underst
      const j = pairs - 1 - k;
      spots.push({ s, k, t: 0, size: o.hand.long[j] * wide * (1 + r(0.08)), lean: (o.hand.deg[j] * Math.PI * (1 + 0.06 * own(4) + r(0.06))) / 180, bend: s * (0.16 + r(0.2)) });
      continue;
    }
    const u = k / (pairs - 1);
    const t = clamp(c.from + (c.end - c.from) * u ** 0.96 + (s * o.skew.shift * skew * 0.5) / pairs + r(0.12) / pairs, 0, 0.99);
    const shape = u < 0.45 ? mix(c.low, 1, Math.sin((Math.PI / 2) * (u / 0.45))) : mix(1, c.high, ((u - 0.45) / 0.55) ** 1.6);
    spots.push({ s, k, t, size: c.long * shape * wide * (1 + 0.16 * own(4)) * (1 + r(0.09)), lean: c.lean * (1.08 - 0.3 * u) * (1 + r(0.09)), bend: s * (0.28 + r(0.22)) });
  }
  spots.push({ s: 0, k: pairs, t: 1, size: c.top * 1.02, lean: 0.06 * rough * rng.range(-1, 1), bend: 0.1 * rough * rng.range(-1, 1) });
  const leaves = spots.map((p) => {
    const at = axis.at(p.t);
    const [a, b] = [axis.at(p.t - 0.02), axis.at(p.t + 0.02)];
    const up = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const one = simpleLeaf(o.leaflet, { ...q, cell: q.cell / p.size, gap: q.gap / p.size, fantasy: form === 'curl' ? fantasy : fantasy * 0.6, way: p.s || undefined, curl: (q.curl ?? 0) * 0.7 });
    const dir = up - p.s * p.lean;
    const st = o.leaflet.stalk;
    return { p, l: placeLeaf(one, { at: [at[0] + Math.cos(dir) * st * p.size, at[1] + Math.sin(dir) * st * p.size], dir, size: p.size, bend: p.bend }) };
  });
  // Småblader som når bort til hverandre: det som sitter nærmest spissen, ligger øverst
  const out = { rims: [], rimLines: [], parts: [], side: [], fine: [], net: [], fields: [] };
  leaves.forEach(({ p, l }, i) => {
    const over = leaves.filter((n, j) => j > i && (n.p.s === p.s || !n.p.s || Math.abs(n.p.k - p.k) < 2)).map((n) => ({ ring: n.l.rim }));
    const cut = (list) => (list.length ? cutAway(list, over, 0.003) : list);
    out.rims.push(l.rim);
    out.rimLines.push(...cut([l.rim]));
    // Midtnerven i småbladene er en sidenerve i hele bladet, og tegnes på alle nivåer
    const mid = cut(l.main);
    out.parts.push({ ring: l.rim, veins: [...mid, ...l.side] });
    out.side.push(...mid, ...cut(l.side));
    out.fine.push(...cut(l.fine));
    out.net.push(...cut(l.net));
    out.fields.push(...l.fields.map((f) => ({ ...f, k: f.k + p.k })));
  });
  const stalk = Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [-0.1 * bow * t, -t * o.stalk * (1 + 0.3 * own(5))]; }).reverse();
  if ((q.level ?? 3) < 2) out.side = [];
  return { ...out, rim: out.rims[0], stalk, main: [axis.part(0, 1, 30)], spores: [] };
}

/** Fantasikant: pigger, krusninger eller dype fliker lagt på omrisset av et vanlig blad. */
function strangeRim(rim, form, amount, seed) {
  const all = length(rim);
  const count = { spikes: 24, frill: 34, lobes: 13 }[form];
  const deep = { spikes: 0.1, frill: 0.05, lobes: 0.13 }[form] * amount;
  const pts = resample(rim, all / 900);
  let run = 0;
  return unloop(pts.map((q, i) => {
    const [a, b] = [pts[Math.max(0, i - 7)], pts[Math.min(pts.length - 1, i + 7)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    if (i) run += Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]);
    const u = (run / all) * count;
    const c = 0.5 + 0.5 * Math.cos(TAU * u);
    const w = form === 'spikes' ? c ** 5 * (0.7 + 0.3 * Math.sin(Math.floor(u + 0.5) * 2.7 + seed)) : form === 'frill' ? 0.5 * Math.sin(TAU * u) + 0.35 * Math.sin(TAU * u * 0.37 + seed) : -((1 - c) ** 2.5) * 0.8;
    // Rolig ved stilken, og aldri helt inn til hovednerven
    const calm = Math.min(1, (run / all) * 30, (1 - run / all) * 30) * (w < 0 ? Math.min(1, Math.abs(q[0]) / 0.16) : 1);
    // Høyre side går oppover, så utover er til høyre for retningen
    return [q[0] + ((b[1] - a[1]) / l) * w * deep * calm, q[1] - ((b[0] - a[0]) / l) * w * deep * calm];
  }));
}

/** Tar bort små løkker der en linje krysser seg selv. */
function unloop(pts, reach = 90) {
  const out = [pts[0]];
  const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [out.at(-1), pts[i + 1]];
    let to = 0;
    for (let j = Math.min(pts.length - 2, i + reach); j > i + 1; j--) {
      const [c, d] = [pts[j], pts[j + 1]];
      const [s1, s2, s3, s4] = [side(a, b, c), side(a, b, d), side(c, d, a), side(c, d, b)];
      if (s1 * s2 >= 0 || s3 * s4 >= 0) continue;
      const u = s3 / (s3 - s4);
      out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
      to = j;
      break;
    }
    if (to) i = to - 1;
    else out.push(b);
  }
  return out;
}

/** Legger bladet på arket. at: festet av stilken, dir: retningen mot spissen, size: lengden i mm, bend: bøy sidelengs. */
export function placeLeaf(leaf, { at, dir, size, bend = 0, mainMm = 0, sideMm = 0 }) {
  const [c, s] = [Math.cos(dir), Math.sin(dir)];
  const put = ([x, y]) => {
    // Bøyen følger hovednerven som en bue
    const a = bend * Math.max(0, y);
    const k = bend ? 1 / bend : 0;
    const [u, v] = bend && y > 0 ? [k * Math.sin(a) - x * Math.sin(a), k * (1 - Math.cos(a)) + x * Math.cos(a)] : [y, x];
    return [at[0] + (u * c - v * s) * size, at[1] + (u * s + v * c) * size];
  };
  const all = (list) => list.map((pl) => pl.map(put));
  const [rims, rimLines, stalk, main, side, fine, net, spores] = [leaf.rims, leaf.rimLines, [leaf.stalk], leaf.main, leaf.side, leaf.fine, leaf.net, leaf.spores].map(all);
  const axis = [...stalk[0], ...main[0].slice(1)];
  let thick = [axis, ...main.slice(1)];
  if (mainMm > 0) {
    // Hovednerven har bredde, smalere mot spissen
    const foot = length(stalk[0]) / length(axis);
    thick = [ribbon(axis, (t) => mainMm * (t < foot ? 1 : 1 - (0.93 * (t - foot)) / (1 - foot))).ring, ...main.slice(1).map((pl) => ribbon(pl, (t) => mainMm * 0.7 * (1 - 0.92 * t)).ring)];
  }
  // De kraftigste sidenervene får også bredde, og smalner til én strek
  const wideSide = sideMm > 0 && leaf.strong ? side.map((pl, i) => (i < leaf.strong ? taper(pl, sideMm) : [pl])).flat() : side;
  return { rim: rims[0], rims, rimLines, parts: leaf.parts.map((q, i) => ({ ring: rims[i], veins: all(q.veins) })), main: thick, side: wideSide, fine, net, spores, fields: leaf.fields.map((f) => ({ ...f, ring: f.ring.map(put), ...(f.rings && { rings: all(f.rings) }) })) };
}

/** En nerve med bredde ved festet som smalner til én strek: én linje fram, og én tilbake dit bredden blir borte. */
function taper(pl, mm) {
  const l = length(pl);
  const part = Math.min(0.7, l / 25);
  if (l * part < mm * 4) return [pl];
  const t = track(pl);
  const n = 14;
  return [pl, Array.from({ length: n + 1 }, (_, i) => {
    const u = (part * i) / n;
    const [a, b] = [t.at(u), t.at(u + 0.02)];
    const k = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const w = mm * (1 - i / n) ** 0.8;
    return [a[0] + ((b[1] - a[1]) / k) * w, a[1] - ((b[0] - a[0]) / k) * w];
  })];
}

/** Gnag og hull i et blad: biter tatt fra kanten og hull mellom nervene. Gir lukkede ringer i bladets mål. */
export function bites(rims, amount, { rng, noise, base = null }) {
  const big = rims.reduce((m, q) => (length(q) > length(m) ? q : m), rims[0]);
  const xs = big.map((q) => q[0]);
  const ys = big.map((q) => q[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const out = [];
  const want = Math.round(2 + amount * 20);
  for (let tries = 0; out.length < want && tries < want * 12; tries++) {
    const onEdge = rng.random() < 0.45;
    const q = onEdge ? big[Math.floor(rng.random() * big.length)] : [rng.range(x0, x1), rng.range(y0, y1)];
    const r = (x1 - x0 + y1 - y0) * rng.range(0.008, 0.02 + 0.03 * amount) * (onEdge ? 1.5 : 1);
    // Festet av stilken får stå, ellers faller bladet av
    if (base && Math.hypot(q[0] - base[0], q[1] - base[1]) < r * 1.5 + (x1 - x0 + y1 - y0) * 0.05) continue;
    if (out.some((o) => Math.hypot(o.q[0] - q[0], o.q[1] - q[1]) < (o.r + r) * 1.5)) continue;
    if (!onEdge && ![0, 1, 2, 3, 4, 5, 6, 7].every((k) => insideRings([big], q[0] + Math.cos(k * 0.785) * r * 1.6, q[1] + Math.sin(k * 0.785) * r * 1.6))) continue;
    const s = rng.range(0, 99);
    const n = 40;
    const ring = Array.from({ length: n + 1 }, (_, i) => {
      const a = ((i % n) / n) * TAU;
      const d = r * (1 + 0.35 * noise.simplex2(s + Math.cos(a) * 0.9, Math.sin(a) * 0.9) + 0.08 * Math.sin(a * 7));
      return [q[0] + Math.cos(a) * d, q[1] + Math.sin(a) * d];
    });
    out.push({ q, r, ring });
  }
  return out.map((o) => o.ring);
}

/** Trekker hullene fra en lukket form. Gir lukkede ringer, der hull inne i formen er egne ringer. */
export function subtract(ring, holes) {
  if (!holes.length) return [ring];
  const step = length(ring) / 500;
  const loose = [...cutAway([ring], holes.map((h) => ({ ring: h }))), ...divide(holes, (x, y) => insideRings([ring], x, y), step).yes];
  const out = [];
  const shut = (pl) => Math.hypot(pl[0][0] - pl.at(-1)[0], pl[0][1] - pl.at(-1)[1]) < step;
  const open = [];
  for (const pl of loose) {
    if (!shut(pl)) open.push([...pl]);
    else if (length(pl) > step * 4) out.push([...pl.slice(0, -1), pl[0]]); // små smuler tas ikke med
  }
  while (open.length) {
    const run = open.shift();
    for (;;) {
      const e = run.at(-1);
      let best = { d: Math.hypot(run[0][0] - e[0], run[0][1] - e[1]), i: -1 };
      open.forEach((pl, i) => {
        for (const back of [false, true]) {
          const q = back ? pl.at(-1) : pl[0];
          const d = Math.hypot(q[0] - e[0], q[1] - e[1]);
          if (d < best.d) best = { d, i, back };
        }
      });
      if (best.i < 0) break;
      const [next] = open.splice(best.i, 1);
      run.push(...(best.back ? next.reverse() : next));
    }
    run.push(run[0]);
    if (run.length > 4) out.push(run);
  }
  return out;
}
