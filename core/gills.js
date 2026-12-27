// core/gills.js
// Undersiden av sopphatter: skiver fra stilken til kanten med kortere skiver mellom, ribber som deler seg i to, porer
// eller pigger. Festet til stilken følger arten. Antall og mål er anslag. DOM-fri.

import { closed, inset } from './convex.js';
import { pointCells } from './crackNet.js';
import { boxOf } from './motifs.js';
import { length } from './polyline.js';
import { roundRing } from './shapes.js';
import { cutAway } from './woodDetails.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;

/**
 * gills: antall hele skiver. tiers: hvor mange ganger mellomrommet deles av kortere skiver. stem: radius på stilken
 * (hatten har radius 1). foot: hvor skivene begynner, regnet fra stilken (positivt: fri fra stilken, negativt: nedover den).
 * wave: hvor bølget kanten er. ring: ring på stilken. thick: tykkelsen på skivene.
 */
export const CAPS = {
  field: { gills: 74, tiers: 2, stem: 0.17, foot: 0.06, wave: 0.03, ring: true, thick: 0.4 },
  agaric: { gills: 66, tiers: 2, stem: 0.12, foot: 0.03, wave: 0.015, ring: true, thick: 0.4, comb: true },
  russula: { gills: 92, tiers: 0, stem: 0.21, foot: 0, wave: 0.03, thick: 0.4 },
  waxcap: { gills: 26, tiers: 2, stem: 0.13, foot: -0.02, wave: 0.05, thick: 1 },
  rollrim: { gills: 60, tiers: 1, stem: 0.17, foot: -0.12, wave: 0.05, thick: 0.4, joined: true },
  chanterelle: { ribs: 30, stem: 0.2, foot: -0.16, wave: 0.15, thick: 0.8 },
  bolete: { pores: true, stem: 0.24, wave: 0.03 },
  hedgehog: { teeth: true, stem: 0.24, wave: 0.09 },
};
export const CAP_KINDS = Object.keys(CAPS);

/**
 * Én hatt sett fra undersiden. Hatten har bredde mm, med midten i origo.
 * @param {object} q  mm, level 1–4, dense (faktor for antall skiver), tilt (radianer, 0 = rett nedenfra), stemLong (lengde på
 *   stilken, i hattebredder), natural 0–1, wave (faktor), swirl 0–1 (fantasi), gapMm (minste avstand mellom linjer), rng, noise
 */
export function capBelow(kind, { mm, level, dense = 1, tilt = 0, stemLong = 0.6, natural = 0.5, wave = 1, swirl = 0, gapMm = 0.5, rng, noise }) {
  const o = CAPS[kind];
  const R = mm / 2;
  const seed = rng.range(0, 99);
  const out = { main: [], gills: [], short: [], fine: [], stem: [], cells: [], furrows: [] };
  const [ct, st] = [Math.cos(tilt), Math.sin(tilt)];
  const S = o.stem * R * (1 + natural * rng.range(-0.15, 0.15));
  const deep = o.wave * wave * (0.4 + 0.6 * natural * 2);
  const ripple = (a) => noise.simplex2(seed + Math.cos(a) * 0.9, Math.sin(a) * 0.9) + 0.45 * noise.simplex2(seed + 30 + Math.cos(a) * 2.6, Math.sin(a) * 2.6);
  const petals = swirl * 0.09;
  const edge = (a) => R * (1 + deep * ripple(a) + petals * Math.cos(a * 7 + seed));
  /** Fra vinkel og avstand til arket. Stilken og de nedløpende skivene kommer mot den som ser. */
  const flat = (x, y, z = 0) => [x, y * ct + z * st];
  const twist = (r) => swirl * 1.5 * (r / R) ** 1.3;
  /** Kanten der en skive som begynner i vinkelen a, ender. */
  const end = (a) => [0, 1, 2].reduce((r) => edge(a + twist(r)), R);
  const at = (a, r, wob = 0) => {
    const b = a + twist(r) + wob;
    return flat(Math.cos(b) * r, Math.sin(b) * r, r < S ? S - r : 0);
  };
  const rim = (k, m = 220) => Array.from({ length: m + 1 }, (_, i) => { const a = ((i % m) / m) * TAU; const r = edge(a) * k; return flat(Math.cos(a) * r, Math.sin(a) * r); });
  const outer = rim(1);
  // Selve hatten går litt utenfor skivene
  out.main.push(outer);
  if (level > 1) out.main.push(rim(0.965));

  // Stilken: et rør som kommer mot den som ser, kuttet av i enden
  const long = stemLong * mm * st;
  const oval = (r, z, m = 60) => Array.from({ length: m + 1 }, (_, i) => { const a = ((i % m) / m) * TAU; return [Math.cos(a) * r, Math.sin(a) * r * ct + z]; });
  const thinner = 1.02;
  const tube = long > S * 0.2;
  const cutEnd = oval(S * thinner, long);
  let body = oval(S, 0);
  if (tube) {
    const [h0, h1] = [S, S * thinner];
    body = [...Array.from({ length: 31 }, (_, i) => { const a = Math.PI + (i / 30) * Math.PI; return [Math.cos(a) * h0, Math.sin(a) * S * ct]; }), ...Array.from({ length: 31 }, (_, i) => { const a = (i / 30) * Math.PI; return [Math.cos(a) * h1, Math.sin(a) * h1 * ct + long]; })];
    body.push(body[0]);
  }
  const covers = [{ ring: body }];
  out.stem.push(body);
  if (tube) out.stem.push(cutEnd);
  let skirt = null;
  if (o.ring) {
    // Ringen henger som et skjørt rundt stilken
    const n = 90;
    const z = long * 0.34;
    skirt = Array.from({ length: n + 1 }, (_, i) => { const a = ((i % n) / n) * TAU; const r = S * (1.62 + 0.1 * Math.sin(a * 11 + seed) + 0.12 * natural * noise.simplex2(seed + 60 + Math.cos(a), Math.sin(a))); return [Math.cos(a) * r, Math.sin(a) * r * ct + z + r * 0.12 * st]; });
    out.stem = cutAway(out.stem, [{ ring: skirt }], 0.2);
    out.stem.push(skirt);
    // Den delen av stilken som står foran ringen
    const front = tube ? [...Array.from({ length: 31 }, (_, i) => { const a = Math.PI + (i / 30) * Math.PI; return [Math.cos(a) * S, Math.sin(a) * S * ct + z]; }), ...Array.from({ length: 31 }, (_, i) => { const a = (i / 30) * Math.PI; return [Math.cos(a) * S * thinner, Math.sin(a) * S * thinner * ct + long]; })] : oval(S, z);
    front.push(front[0]);
    const folds = level > 1 ? Array.from({ length: 34 }, (_, i) => { const a = (i / 34) * TAU; const p = [Math.cos(a) * S, Math.sin(a) * S * ct + z]; const q = skirt[Math.round((i / 34) * n)]; return [[mix(p[0], q[0], 0.12), mix(p[1], q[1], 0.12)], [mix(p[0], q[0], 0.9), mix(p[1], q[1], 0.9)]]; }) : [];
    out.stem = [...cutAway([body], [{ ring: skirt }, { ring: front }], 0.3), ...cutAway([skirt], [{ ring: front }], 0.2), ...cutAway(folds, [{ ring: front }], 0.3), front, ...(tube ? [cutEnd] : [])];
    covers.push({ ring: skirt }, { ring: front });
  }
  // Trevler langs stilken og ringer i snittet
  if (level > 2) {
    if (tube) for (let k = 1; k < 7; k++) {
      const x = Math.cos((k / 7) * Math.PI) * S;
      const y0 = o.ring ? long * 0.34 + S * ct * 0.4 : Math.sqrt(S * S - x * x) * ct * 0.2;
      const y1 = long - Math.sqrt(Math.max(0, S * S - x * x)) * ct;
      if (y1 - y0 > 2) out.stem.push(Array.from({ length: 12 }, (_, i) => [x + S * 0.05 * noise.simplex2(seed + k * 9, i * 0.4), mix(y0, y1, 0.08 + (0.86 * i) / 11)]));
    }
    out.stem.push(oval(S * 0.55, tube ? long : o.ring ? long * 0.34 : 0, 36));
    if (level > 3) for (let i = 0; i < 40; i++) { const [a, r] = [rng.range(0, TAU), S * 0.9 * Math.sqrt(rng.random())]; const [x, y] = [Math.cos(a) * r, Math.sin(a) * r * ct + (tube ? long : 0)]; out.stem.push([[x, y], [x + 0.3, y + 0.15]]); }
  }
  const hide = (lines, least = 0.3) => lines.flatMap((pl) => {
    const b = boxOf([pl]);
    const near = covers.filter((c) => { const d = (c.box ??= boxOf([c.ring])); return d[0] < b[2] && d[2] > b[0] && d[1] < b[3] && d[3] > b[1]; });
    return near.length ? cutAway([pl], near, least) : [pl];
  });
  const put = (key, lines, least) => { if (level > 1) out[key].push(...hide(lines, least)); };

  if (o.pores) pores();
  else if (o.teeth) teeth();
  else if (o.ribs) ribs();
  else plates();
  out.main = hide(out.main);
  // Et felt som stilken dekker litt av, fylles bare utenfor den
  out.cells = [...out.cells.map((c) => [...c, ...covers.map((q) => q.ring)])];
  return { ...out, body: { cap: outer, covers: covers.map((c) => c.ring) } };

  /** En skive fra r0 (0 = stilken, 1 = kanten) ut til kanten. */
  function blade(a, from, k) {
    const s = rng.range(0, 99);
    const wild = natural * 0.028 + deep * 0.12;
    const n = Math.max(6, Math.round(26 * (1 - from)));
    const r0 = from > 0 ? mix(S, R, from) : S + o.foot * R;
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n;
      const r = mix(r0, end(a) * 0.965, t);
      return at(a, r, (wild * noise.simplex2(s, t * 2.2) * Math.min(1, t * 3) * R * 0.35) / Math.max(r, R * 0.2) + k);
    });
  }

  function plates() {
    // Aldri tettere ved stilken enn at linjene kan tegnes hver for seg
    const most = Math.floor((TAU * Math.max(S + o.foot * R, S * 0.75)) / gapMm);
    const n = clamp(Math.round(o.gills * dense * (1 + natural * rng.range(-0.06, 0.06))), 8, Math.max(8, most));
    const step = TAU / n;
    const spots = Array.from({ length: n }, (_, k) => (k + natural * rng.range(-0.22, 0.22)) * step);
    const long = spots.map((a) => blade(a, 0, 0));
    // Bladets tykkelse: en ekstra strek tett inntil, fra kanten og innover
    const width = (a, pl) => {
      if (level < 3 || o.thick < 0.8) return [];
      return [pl.map((q, i) => { const t = i / (pl.length - 1); const w = R * 0.02 * Math.sin(Math.PI * Math.min(1, 0.12 + t)) ** 0.5; const p = pl[Math.max(0, i - 1)]; const e = pl[Math.min(pl.length - 1, i + 1)]; const l = Math.hypot(e[0] - p[0], e[1] - p[1]) || 1; return [q[0] - ((e[1] - p[1]) / l) * w, q[1] + ((e[0] - p[0]) / l) * w]; })];
    };
    long.forEach((pl, k) => {
      put('gills', [pl, ...width(spots[k], pl)]);
      const next = spots[(k + 1) % n] + (k + 1 === n ? TAU : 0);
      const gap = next - spots[k];
      out.cells.push([closed([...pl, ...[...long[(k + 1) % n]].reverse()])]);
      // Noen skiver møtes ved stilken
      if (o.joined && rng.random() < 0.4) { const j = pl[Math.round(pl.length * 0.2)]; const m = long[(k + 1) % n][Math.round(pl.length * 0.08)]; put('gills', [[m, j]]); }
      // Kortere skiver: den midterste er lengst, og de neste er kortere
      for (let tier = 1; tier <= o.tiers && tier < level + 0; tier++) for (let j = 0; j < 2 ** (tier - 1); j++) {
        const from = clamp(1 - 0.62 / 1.75 ** (tier - 1) + natural * rng.range(-0.12, 0.12), 0.15, 0.95);
        const a = spots[k] + gap * ((2 * j + 1) / 2 ** tier + natural * rng.range(-0.05, 0.05));
        if ((gap / 2 ** tier) * R < gapMm * 0.8) continue;
        const pl2 = blade(a, from, 0);
        put('short', [pl2, ...width(a, pl2)]);
      }
      if (kind === 'russula' && rng.random() < 0.08) put('short', [blade(spots[k] + gap / 2, rng.range(0.5, 0.75), 0)]);
      // Skygge innerst mellom skivene
      if (level > 3 && gap * R > gapMm * 2) for (const f of [0.25, 0.75]) { const pl3 = blade(spots[k] + gap * f, 1 - rng.range(0.1, 0.22), 0); put('fine', [pl3]); }
    });
    if (o.comb && level > 2) {
      // Riper ytterst på kanten av hatten
      const m = Math.round(110 * clamp(dense, 0.6, 1.3));
      put('fine', Array.from({ length: m }, (_, k) => { const a = (k / m) * TAU; const e = edge(a); return [flat(Math.cos(a) * e * 0.968, Math.sin(a) * e * 0.968), flat(Math.cos(a) * e * 0.996, Math.sin(a) * e * 0.996)]; }), 0);
    }
    out.furrows = long;
  }

  /** Kantarell: butte ribber som går nedover stilken, deler seg i to og er bundet sammen på tvers. */
  function ribs() {
    const need = (R * 0.075) / Math.max(0.35, dense);
    const n = clamp(Math.round(o.ribs * dense), 6, 60);
    const lines = [];
    const fork = (pl, lo, hi, from, r0, depth) => {
      let [a, b, v, r] = [lo, hi, from, r0];
      for (;;) {
        const goal = (a + b) / 2 + natural * rng.range(-0.06, 0.06) * (b - a);
        const last = end(goal) * 0.965;
        const next = Math.max(r + R * 0.12, (need * 1.9 * (1 + natural * rng.range(-0.4, 0.4))) / (b - a));
        const stop = Math.min(next, last);
        const ease = Math.min(stop - r, R * 0.16);
        const m = Math.max(4, Math.ceil((stop - r) / (R * 0.03)));
        const s = rng.range(0, 99);
        for (let i = 1; i <= m; i++) { const q = mix(r, stop, i / m); const u = clamp((q - r) / ease, 0, 1); pl.push({ a: mix(v, goal, u * u * (3 - 2 * u)) + natural * 0.02 * noise.simplex2(s, q / R * 5) * Math.sin((Math.PI * i) / m), r: q }); }
        if (stop >= last - 1e-6) { lines.push({ pl, depth }); return; }
        const mid = (a + b) / 2;
        const left = rng.random() < 0.5;
        fork([pl.at(-1)], left ? a : mid, left ? mid : b, goal, stop, depth + 1);
        if (left) a = mid;
        else b = mid;
        [v, r] = [goal, stop];
      }
    };
    for (let k = 0; k < n; k++) { const [a, b] = [(k / n) * TAU, ((k + 1) / n) * TAU]; fork([{ a: (a + b) / 2, r: S + o.foot * R }], a, b, (a + b) / 2, S + o.foot * R, 0); }
    const draw = (pl) => pl.map((q) => at(q.a, q.r));
    // Ribbene er tykke: to streker som møtes i hver ende
    for (const { pl, depth } of lines) {
      const body = draw(pl);
      const lens = (s) => pl.map((q, i) => at(q.a + (s * R * 0.011 * Math.sin((Math.PI * i) / (pl.length - 1)) ** 0.5) / q.r, q.r));
      put(depth ? 'short' : 'gills', level > 2 ? [lens(1), lens(-1)] : [body]);
      out.furrows.push(body);
    }
    if (level > 2) {
      // Tverrgående årer mellom naboer
      const where = (r) => lines.flatMap(({ pl }) => { const i = pl.findIndex((q) => q.r >= r); if (i < 1) return []; const [p, q] = [pl[i - 1], pl[i]]; return [mix(p.a, q.a, (r - p.r) / (q.r - p.r || 1))]; }).sort((p, q) => p - q);
      for (let r = S * 1.35; r < R * 0.9; r += R * (level > 3 ? 0.045 : 0.085)) {
        const near = where(r);
        for (let i = 0; i + 1 < near.length; i++) {
          if (rng.random() > 0.34) continue;
          const [p, q] = [near[i], near[i + 1]];
          if ((q - p) * r < gapMm * 1.5 || q - p > 0.5) continue;
          const k = R * 0.035 * rng.range(-1, 1);
          put('fine', [[at(p, r), at(mix(p, q, 0.5), r + k), at(q, r + k * 0.6)]]);
        }
      }
    }
    for (let k = 0; k < n; k++) {
      const m = 16;
      const wedge = [];
      for (let i = 0; i <= m; i++) wedge.push(at((k / n) * TAU, mix(S, end((k / n) * TAU) * 0.965, i / m)));
      for (let i = m; i >= 0; i--) wedge.push(at(((k + 1) / n) * TAU, mix(S, end(((k + 1) / n) * TAU) * 0.965, i / m)));
      out.cells.push([closed(wedge)]);
    }
  }

  /** Punkter jevnt over hatten, tettere mot kanten. */
  function field(gap) {
    const pts = [];
    pts.around = []; // punkter like utenfor, så de ytterste feltene blir like store som resten
    for (let j = -Math.ceil(R / gap / 0.86) - 2, k = 0; j * gap * 0.86 < R * 1.2; j++, k++) for (let i = -Math.ceil(R / gap) - 2; i * gap < R * 1.2; i++) {
      const [x, y] = [(i + (k % 2) * 0.5 + (0.12 + natural * 0.26) * rng.range(-1, 1)) * gap, (j * 0.86 + (0.12 + natural * 0.26) * rng.range(-1, 1)) * gap];
      const [a, r] = [Math.atan2(y, x), Math.hypot(x, y)];
      if (r > S + gap * 0.3 && r < end(a) * 0.955 - gap * 0.35) pts.push({ x, y, a, r });
      else if (r > S - gap * 1.6 && r < end(a) + gap * 1.6) pts.around.push({ x, y });
    }
    return pts;
  }

  function pores() {
    const gap = Math.max(gapMm * 3, (R * 0.052) / Math.max(0.3, dense), R * 0.02);
    const pts = field(gap);
    if (level < 2) return;
    const box = [[-R * 1.3, -R * 1.3], [R * 1.3, -R * 1.3], [R * 1.3, R * 1.3], [-R * 1.3, R * 1.3]];
    for (const c of pointCells(box, [...pts, ...pts.around].map((q) => [q.x, q.y]), 0, pts.length)) {
      const q = inset(c, gap * 0.09);
      const [cx, cy] = [q.reduce((s, e) => s + e[0], 0) / (q.length || 1), q.reduce((s, e) => s + e[1], 0) / (q.length || 1)];
      const r = Math.hypot(cx, cy);
      if (q.length < 3 || Math.max(...q.map((e) => Math.hypot(e[0] - cx, e[1] - cy))) > gap * 1.1) continue;
      const turn = twist(r);
      const [co, si] = [Math.cos(turn), Math.sin(turn)];
      const ring = closed(roundRing(q, gap * 0.3, { minTurnDeg: 10 })).map(([x, y]) => flat(x * co - y * si, x * si + y * co));
      const see = hide([ring], 0.4);
      out.gills.push(...see);
      if (see.length && see[0].length === ring.length) out.cells.push([ring]);
      // Rørene er dype: en ekstra bue på innsiden
      if (level > 2) { const [mx, my] = flat(cx * co - cy * si, cx * si + cy * co); const arc = ring.slice(0, Math.ceil(ring.length * (level > 3 ? 1 : 0.5))).map(([x, y]) => [mix(mx, x, 0.62), mix(my, y, 0.62)]); put('fine', [arc]); }
    }
  }

  function teeth() {
    const gap = Math.max(gapMm * 3, (R * 0.06) / Math.max(0.3, dense));
    if (level < 2) return;
    // De nærmeste piggene dekker dem bak: ytterst mot kanten ligger bakerst
    const spikes = field(gap).sort((p, q) => q.y - p.y);
    const done = new Map();
    const key = (x, y) => `${Math.floor(x / gap / 2)},${Math.floor(y / gap / 2)}`;
    for (const { x, y, a, r } of spikes) {
      const w = gap * 0.36;
      const long2 = gap * (1.5 + natural * rng.range(-0.4, 0.4)) * mix(1, 0.6, r / R);
      // Piggene henger mot den som ser, og heller litt utover
      const dir = a + twist(r) + natural * rng.range(-0.35, 0.35);
      const [bx, by] = flat(Math.cos(a + twist(r)) * r, Math.sin(a + twist(r)) * r);
      const lean = 0.55 + 0.45 * (r / R);
      const [ux, uy] = [Math.cos(dir) * long2 * lean, Math.sin(dir) * long2 * lean * ct + long2 * st];
      const l = Math.hypot(ux, uy) || 1;
      const [nx, ny] = [-uy / l, ux / l];
      const side = (s) => [[bx + nx * w * s, by + ny * w * s], [bx + ux * 0.55 + nx * w * 0.62 * s, by + uy * 0.55 + ny * w * 0.62 * s], [bx + ux * 0.92 + nx * w * 0.2 * s, by + uy * 0.92 + ny * w * 0.2 * s]];
      const line = [...side(1), [bx + ux, by + uy], ...side(-1).reverse()];
      const near = [];
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) near.push(...(done.get(key(bx + i * gap * 2, by + j * gap * 2)) ?? []));
      const see = hide(near.length ? cutAway([line], near, 0.3) : [line], 0.3);
      out.gills.push(...see);
      const ring = closed(line);
      if (see.length === 1 && length(see[0]) > length(line) * 0.98) out.cells.push([ring]);
      if (level > 2) put('fine', near.length ? cutAway([[[bx + ux * 0.2, by + uy * 0.2], [bx + ux * 0.8, by + uy * 0.8]]], near, 0.3) : [[[bx + ux * 0.2, by + uy * 0.2], [bx + ux * 0.8, by + uy * 0.8]]]);
      // Skygge langs den ene siden av piggen
      if (level > 3) { const dark = [0.15, 0.45, 0.75].map((t) => [bx + ux * t + nx * w * 0.45 * (1 - t * 0.7), by + uy * t + ny * w * 0.45 * (1 - t * 0.7)]); put('fine', near.length ? cutAway([dark], near, 0.3) : [dark]); }
      const k = key(bx, by);
      if (!done.has(k)) done.set(k, []);
      done.get(k).push({ ring });
    }
  }
}
