// core/coats.js
// Pelsmønstre: striper som deler seg i gafler, rutene til sjiraffen og rosettene til leoparden. Mønsteret regnes ut som en
// jevn flate av tall (større enn 0 er mørk pels), og tegnes med hår, så kantene blir myke som på et ekte dyr. DOM-fri.

import { centroid } from './convex.js';
import { frame, pointCells } from './crackNet.js';
import { heightField, levelRings, regionsOf, valueAt } from './heightField.js';
import { clipPolyline } from './clipper.js';
import { SpatialHash } from './spatialHash.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/*
 * kind: 'stripes' | 'patches' | 'spots'. size: vanlig avstand mellom stripene, eller bredden på en flekk, i forhold til
 * størrelsen brukeren velger. Formene er anslag etter beskrivelser av arten, ikke målinger.
 */
export const COATS = {
  plains: { kind: 'stripes', size: 1.15, duty: 0.53, forks: 0.5, wave: 0.34, shadow: true },
  grevy: { kind: 'stripes', size: 0.55, duty: 0.55, forks: 0.42, wave: 0.42 },
  mountain: { kind: 'stripes', size: 0.8, duty: 0.6, forks: 0.4, wave: 0.28 },
  tiger: { kind: 'stripes', size: 0.95, duty: 0.4, forks: 0.8, wave: 0.55, broken: 0.85, color: '#d07a2a' },
  reticulated: { kind: 'patches', size: 1.6, gap: 0.055, round: 0.07, rough: 0.025, uneven: 0.5, color: '#96502a' },
  masai: { kind: 'patches', size: 1.45, gap: 0.07, round: 0.12, rough: 0.26, uneven: 0.75, color: '#7d4526' },
  leopard: { kind: 'spots', size: 0.92, form: 'rosette', color: '#c08a3e' },
  jaguar: { kind: 'spots', size: 1.5, form: 'dotted', color: '#c08a3e' },
  cheetah: { kind: 'spots', size: 0.6, form: 'solid' },
  snowleopard: { kind: 'spots', size: 1.35, form: 'open', color: '#8d9197' },
};
export const COAT_KINDS = Object.keys(COATS);

/** Punkter med jevn avstand. gap(x, y) er avstanden der. */
function scatter(b, gap, rng, tries = 14) {
  const least = Math.min(...Array.from({ length: 9 }, (_, i) => gap(b.x + ((i % 3) / 2) * b.w, b.y + (Math.floor(i / 3) / 2) * b.h)));
  const hash = new SpatialHash(least);
  const out = [];
  const add = (x, y) => (hash.insert(x, y, out.length), out.push([x, y]));
  add(b.x + rng.random() * b.w, b.y + rng.random() * b.h);
  for (let i = 0; i < out.length && out.length < 20000; i++) for (let k = 0; k < tries; k++) {
    const [a, d] = [rng.range(0, TAU), gap(...out[i]) * rng.range(1, 1.7)];
    const [x, y] = [out[i][0] + Math.cos(a) * d, out[i][1] + Math.sin(a) * d];
    if (x < b.x || y < b.y || x > b.x + b.w || y > b.y + b.h || hash.hasNear(x, y, gap(x, y))) continue;
    add(x, y);
  }
  return out;
}

/**
 * Pelsen i rammen b.
 * @param {object} o  size (mm), angle (retning på stripene og hårene, °), uneven 0–2, forks 0–2, grade −1–1 (mønsteret blir mindre nedover eller oppover),
 *   fantasy 0–1, rng, noise
 * @returns {{dark, mid, flow, unit}} dark og mid: rutenett der verdier over 0 er mørk pels og mellomtone. flow(x, y): retningen på hårene
 */
export function coat(kind, b, { size, angle = 0, uneven = 1, forks = 1, grade = 0, fantasy = 0, rng, noise }) {
  const s = COATS[kind];
  const unit = size * s.size;
  const k = rng.range(0, 500);
  const turn = (angle * Math.PI) / 180;
  const cell = clamp(unit / 26, 0.22, 0.8);
  // Mønsteret kan bli mindre mot magen eller ryggen
  const scaleAt = (y) => Math.exp(-grade * 0.75 * ((y - b.y) / b.h - 0.5) * 2);
  const swirl = (x, y) => fantasy * 2.6 * noise.simplex2(x / (size * 9) + k, y / (size * 9) - k);
  const flow = (x, y) => turn + 0.4 * uneven * noise.simplex2(x / (size * 6) - k, y / (size * 6) + k) + swirl(x, y);
  const [ca, sa] = [Math.cos(turn), Math.sin(turn)];

  if (s.kind === 'stripes') {
    // Fasen øker på tvers av stripene. Hver gaffel er et punkt der én stripe blir til to.
    const gap = unit * 3.6;
    const grown = { x: b.x - gap, y: b.y - gap, w: b.w + 2 * gap, h: b.h + 2 * gap };
    const amount = s.forks * forks;
    const at = amount > 0 ? scatter(grown, () => gap / Math.sqrt(Math.max(0.05, amount)), rng) : [];
    // Annenhver gaffel åpner seg hver sin vei, så stripene verken blir tettere eller åpnere over arket
    const signs = at.map((_, i) => (i % 2 ? 1 : -1));
    const phase = (x, y) => {
      const [u, v] = [x * ca + y * sa, -x * sa + y * ca];
      const w = unit * scaleAt(y);
      let f = (v + s.wave * uneven * unit * (1.9 * noise.simplex2(u / (unit * 7) + k, v / (unit * 9)) + 0.5 * noise.simplex2(u / (unit * 2.4) - k, v / (unit * 4))) + fantasy * unit * 3 * noise.simplex2(x / (size * 7), y / (size * 7) + k)) / w;
      for (let i = 0; i < at.length; i++) {
        const [dx, dy] = [x - at[i][0], y - at[i][1]];
        f += (signs[i] * Math.atan2(-dx * sa + dy * ca, dx * ca + dy * sa)) / TAU;
      }
      return [f, u, v];
    };
    const base = Math.cos(Math.PI * s.duty);
    const [dark, mid] = heightField(b, cell, (x, y) => {
      const [f, u, v] = phase(x, y);
      let level = base + 0.16 * uneven * noise.simplex2(u / (unit * 5) + 40, v / (unit * 1.2) + k);
      // Tigerens striper er brutt opp i spisse, doble strøk
      if (s.broken) level += s.broken * (0.35 + 0.95 * noise.simplex2(u / (unit * 4.2) - k, Math.round(f) * 7.3 + k));
      const wave = Math.cos(f * TAU);
      const spike = s.broken ? 0.3 * Math.cos(f * TAU * 2) * (noise.simplex2(u / (unit * 5), Math.round(f) * 3.1) > 0.1 ? 1 : 0) : 0;
      return [wave - spike - level, s.shadow ? -wave - 0.86 + 0.25 * noise.simplex2(u / (unit * 4), v / (unit * 3) - k) : s.broken ? level - wave - 0.12 : -1];
    });
    return { dark, mid, flow: (x, y) => flow(x, y) + Math.PI / 2, unit, tint: !!s.broken };
  }

  if (s.kind === 'patches') {
    const pad = unit * 1.6;
    const big = { x: b.x - pad, y: b.y - pad, w: b.w + 2 * pad, h: b.h + 2 * pad };
    const seeds = scatter(big, (x, y) => unit * scaleAt(y) * mix(0.92, 0.6 + 0.7 * (0.5 + 0.5 * noise.simplex2(x / (unit * 1.3) + k, y / (unit * 1.3))), s.uneven * Math.min(1, uneven)), rng);
    const cells = pointCells(frame(big), seeds, uneven < 1.2 ? 1 : 0);
    // Avstanden inn fra kanten av nærmeste flekk
    const hash = new SpatialHash(unit);
    const info = cells.map((poly) => {
      const c = [poly.reduce((q, p) => q + p[0], 0) / poly.length, poly.reduce((q, p) => q + p[1], 0) / poly.length];
      const edges = poly.map((p, i) => {
        const q = poly[(i + 1) % poly.length];
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        const n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
        const sgn = Math.sign((c[0] - p[0]) * n[0] + (c[1] - p[1]) * n[1]) || 1;
        return [p, [n[0] * sgn, n[1] * sgn]];
      });
      const e = { c, edges, phase: rng.range(0, 99), r: Math.max(...poly.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1]))) };
      hash.insert(...c, e);
      return e;
    });
    const far = Math.max(...info.map((e) => e.r));
    const deep = (x, y) => {
      let best = -Infinity;
      let own = null;
      hash.forEachNear(x, y, far, ({ item }) => {
        // Myk minste avstand gir runde hjørner
        const round = s.round * unit * (1 + fantasy);
        let sum = 0;
        let low = Infinity;
        for (const [p, n] of item.edges) low = Math.min(low, (x - p[0]) * n[0] + (y - p[1]) * n[1]);
        if (low < -unit * 0.1) return false;
        for (const [p, n] of item.edges) sum += Math.exp(-((x - p[0]) * n[0] + (y - p[1]) * n[1] - low) / round);
        const d = low - round * Math.log(sum) * 0.75;
        if (d > best) [best, own] = [d, item];
        return false;
      });
      return [best, own];
    };
    const [dark, mid] = heightField(b, cell, (x, y) => {
      const n1 = noise.simplex2(x / (unit * 0.9) + k, y / (unit * 0.9));
      const n2 = noise.simplex2(x / (unit * 0.3) - k, y / (unit * 0.3));
      const [d, own] = deep(x + n1 * unit * 0.05, y + n2 * unit * 0.03);
      if (!own) return [-1, -1];
      // Hos masaisjiraffen har flekkene fliker som et vinblad
      const a = Math.atan2(y - own.c[1], x - own.c[0]);
      const lobes = s.rough > 0.1 ? noise.simplex2(Math.cos(a) * 1.7 + own.phase, Math.sin(a) * 1.7) * 0.9 + 0.55 * noise.simplex2(Math.cos(a) * 4.2 - own.phase, Math.sin(a) * 4.2) : 0;
      const w = unit * (s.gap * 0.5 * (1 + 0.35 * uneven * n1) + s.rough * uneven * (0.1 + 0.7 * lobes) * 0.7 + 0.008 * n2);
      return [(d - w) / unit, fantasy ? 0.14 * Math.cos((d / unit) * 34) : -1];
    });
    return { dark, mid: fantasy ? { ...mid, data: mid.data.map((v, i) => (dark.data[i] > 0.05 ? v - (1 - fantasy) * 0.2 : -1)) } : null, flow: (x, y) => flow(x, y) + Math.PI / 2, unit, centre: dark, dome: 0.32 };
  }

  // Flekker: punkter med jevn avstand, og en ring av små, uregelmessige klatter rundt hvert av dem
  const pad = unit * 1.5;
  const big = { x: b.x - pad, y: b.y - pad, w: b.w + 2 * pad, h: b.h + 2 * pad };
  const loose = scatter(big, (x, y) => unit * scaleAt(y) * 0.88 * (1 + 0.14 * uneven * noise.simplex2(x / (unit * 1.5) - k, y / (unit * 1.5) + k)), rng);
  // Jevnes ut, så rosettene ligger tett uten å dekke hverandre
  const spots = pointCells(frame(big), loose, uneven > 1.5 ? 0 : 1).map(centroid);
  const hash = new SpatialHash(unit * 0.6);
  const blobs = [];
  const put = (list, x, y, r, stretch, a) => {
    const e = { x, y, r, stretch, c: Math.cos(a), s: Math.sin(a), n: rng.range(0, 99), list };
    blobs.push(e);
    // Stor nok hash-celle for den største klatten
    hash.insert(x, y, e);
  };
  for (const [x, y] of spots) {
    const u = unit * scaleAt(y);
    const long = rng.range(1, 1 + 0.45 * uneven);
    const a = flow(x, y) + rng.range(-0.4, 0.4) * uneven;
    if (s.form === 'solid') {
      put('dark', x, y, u * rng.range(0.24, 0.34), long * 1.05, a);
      if (rng.bool(0.3)) put('dark', x + Math.cos(a + 1.4) * u * 0.56, y + Math.sin(a + 1.4) * u * 0.56, u * 0.1, 1.2, a);
      continue;
    }
    const R = u * 0.345 * rng.range(1 - 0.16 * uneven, 1 + 0.14 * uneven);
    // Noen steder går rosetten i oppløsning og blir én hel flekk
    if (s.form === 'rosette' && rng.bool(0.1 * uneven)) {
      put('dark', x, y, R * 0.62, long, a);
      continue;
    }
    const n = s.form === 'dotted' ? rng.int(6, 9) : s.form === 'open' ? rng.int(5, 8) : rng.int(3, 5);
    const start = rng.range(0, TAU);
    for (let i = 0; i < n; i++) {
      if (n > 4 && rng.bool(0.1 * uneven)) continue;
      const t = start + ((i + rng.range(-0.18, 0.18) * uneven) / n) * TAU;
      const [ex, ey] = [Math.cos(t) * R * long, Math.sin(t) * R];
      const wide = (TAU * R) / n;
      put('dark', x + ex * Math.cos(a) - ey * Math.sin(a), y + ex * Math.sin(a) + ey * Math.cos(a), R * (s.form === 'dotted' ? 0.25 : s.form === 'open' ? 0.27 : 0.36) * rng.range(0.85, 1.2), clamp((wide * 0.5) / (R * 0.3), 1, 1.9) * rng.range(0.9, 1.2), a + t + Math.PI / 2);
    }
    if (s.form === 'dotted') for (let i = rng.int(0, 3); i > 0; i--) put('dark', x + rng.range(-0.4, 0.4) * R, y + rng.range(-0.4, 0.4) * R, R * 0.12, 1.3, rng.range(0, 3));
    put('mid', x, y, R * 1.02, long, a);
    // Små, hele flekker fyller rommet mellom rosettene
    if (rng.bool(0.6)) {
      const t = rng.range(0, TAU);
      put('dark', x + Math.cos(t) * u * 0.68, y + Math.sin(t) * u * 0.68, u * rng.range(0.06, 0.11), 1.3, t);
    }
  }
  const largest = Math.max(...blobs.map((e) => e.r * e.stretch)) * 1.5;
  const [dark, mid] = heightField(b, cell, (x, y) => {
    const v = { dark: -1, mid: -1 };
    hash.forEachNear(x, y, largest, ({ item: e }) => {
      const [dx, dy] = [x - e.x, y - e.y];
      const [p, q] = [(dx * e.c + dy * e.s) / e.stretch, -dx * e.s + dy * e.c];
      const t = Math.atan2(q, p);
      const r = e.r * (1 + 0.3 * uneven * noise.simplex2(Math.cos(t) * 0.9 + e.n, Math.sin(t) * 0.9 - e.n) + 0.12 * noise.simplex2(Math.cos(t) * 2.6 - e.n, Math.sin(t) * 2.6));
      // Klatter som møtes, flyter sammen
      const d = 1 - Math.hypot(p, q) / r;
      v[e.list] = e.list === 'dark' && v.dark > -0.35 && d > -0.35 ? Math.max(v.dark, d) + 0.22 * Math.max(0, Math.min(v.dark, d) + 0.35) : Math.max(v[e.list], d);
      return false;
    });
    if (fantasy > 0) v.dark = mix(v.dark, 0.4 * Math.cos((1 - v.mid) * 9), fantasy * (v.mid > -0.6 ? 1 : 0));
    return [v.dark, v.mid];
  });
  return { dark, mid, flow: (x, y) => flow(x, y), unit, tint: s.form !== 'solid' };
}

/**
 * Hår i feltene der grid er større enn 0: korte, svakt buede strøk i rader som følger retningen på pelsen.
 * @param {object} o  gap (mm mellom hårene), length (mm), rng, noise, keep(x, y): sannsynligheten for at et hår tegnes
 */
export function fur(grid, b, flow, { gap, length, rng, noise, keep = () => 1 }) {
  const out = [];
  const along = length * 0.8;
  // Rutenettet av røtter dreies med pelsen, så hårene ligger i rader uten å danne synlige linjer
  const main = flow(b.x + b.w / 2, b.y + b.h / 2);
  const [c, s] = [Math.cos(main), Math.sin(main)];
  const R = Math.hypot(b.w, b.h) / 2;
  const [mx, my] = [b.x + b.w / 2, b.y + b.h / 2];
  let row = 0;
  for (let v = -R; v <= R; v += gap, row++) for (let u = -R + (row % 5) * 0.2 * along; u <= R; u += along) {
    const [pu, pv] = [u + rng.range(-0.35, 0.35) * along, v + rng.range(-0.4, 0.4) * gap];
    const [x, y] = [mx + pu * c - pv * s, my + pu * s + pv * c];
    const [l0, turn, luck] = [rng.range(0.6, 1.15), rng.range(-0.12, 0.12), rng.random()];
    if (x < b.x || y < b.y || x > b.x + b.w || y > b.y + b.h || valueAt(grid, x, y) <= 0 || luck > keep(x, y)) continue;
    const l = length * l0;
    const steps = Math.max(2, Math.ceil(l / 1.1));
    const pl = [[x, y]];
    let [px, py] = [x, y];
    for (let i = 0; i < steps; i++) {
      const a = flow(px, py) + turn * (i + 1) + 0.12 * noise.simplex2(px / 9, py / 9);
      px += (Math.cos(a) * l) / steps;
      py += (Math.sin(a) * l) / steps;
      // Håret stikker litt utenfor kanten av feltet, men ikke langt
      if (i > 0 && valueAt(grid, px, py) < -0.22) break;
      pl.push([px, py]);
    }
    if (pl.length > 1) out.push(...clipPolyline(pl, b));
  }
  return out;
}

/** Omrissene av de mørke feltene, og feltene med hull til fyll. */
export function coatShapes(grid, smallest) {
  const rings = levelRings(grid, 0, smallest);
  return { rings, cells: regionsOf(rings) };
}
