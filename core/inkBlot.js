// core/inkBlot.js
// Blekk-klatter: regnet ut som dråper som treffer papiret, renner, blåses eller brettes, eller lest fra et bilde.
// Klatten er et rutenett av avstander til kanten: negativt inne i blekket, positivt utenfor. DOM-fri.

import { gaussianBlur } from './imageFilters.js';
import { heightField, valueAt } from './heightField.js';
import { distanceTo } from './treePhoto.js';

export const BLOTS = ['drop', 'pool', 'throw', 'run', 'fold', 'blown', 'ring', 'speckle'];

const TAU = Math.PI * 2;
const FAR = 9;
const lerp = (a, b, t) => a + (b - a) * t;

/** Rutenett av avstander til kanten, der former kan legges til og hull skjæres ut. */
export function blotField(b) {
  const cell = Math.max(0.3, Math.max(b.w, b.h) / 900);
  const [g] = heightField(b, cell, () => FAR);
  const each = ([x0, y0, x1, y1], fn) => {
    const i0 = Math.max(0, Math.floor((x0 - g.x0) / cell) - 1);
    const i1 = Math.min(g.cols - 1, Math.ceil((x1 - g.x0) / cell));
    const j0 = Math.max(0, Math.floor((y0 - g.y0) / cell) - 1);
    const j1 = Math.min(g.rows - 1, Math.ceil((y1 - g.y0) / cell));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) fn(j * g.cols + i, g.x0 + (i + 0.5) * cell, g.y0 + (j + 0.5) * cell);
  };
  return Object.assign(g, {
    /** Legger til blekk. soft: hvor mye formene flyter sammen (mm). */
    add({ box, at }, soft = 0) {
      each(box, (p, x, y) => {
        const [a, d] = [g.data[p], at(x, y)];
        const h = soft > 0 ? Math.max(soft - Math.abs(a - d), 0) / soft : 0;
        g.data[p] = Math.min(a, d) - (h * h * soft) / 4;
      });
    },
    /** Skjærer ut et tørt sted. */
    cut({ box, at }) {
      each(box, (p, x, y) => (g.data[p] = Math.max(g.data[p], -at(x, y))));
    },
  });
}

/** En rund form. edge(a) gir radien i retning a. */
function round(x, y, r, edge = () => r) {
  const m = r * 1.9 + 3;
  return { box: [x - m, y - m, x + m, y + m], at: (u, v) => Math.hypot(u - x, v - y) - edge(Math.atan2(v - y, u - x)) };
}

/** En stripe langs en linje av [x, y, radius]. */
function stripe(pts) {
  const m = Math.max(...pts.map((q) => q[2])) + 3;
  const xs = pts.map((q) => q[0]);
  const ys = pts.map((q) => q[1]);
  return {
    box: [Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m],
    at(u, v) {
      let best = Infinity;
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay, ar] = pts[i - 1];
        const [bx, by, br] = pts[i];
        const [dx, dy] = [bx - ax, by - ay];
        const t = Math.max(0, Math.min(1, ((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy || 1)));
        const d = Math.hypot(u - ax - dx * t, v - ay - dy * t) - lerp(ar, br, t);
        if (d < best) best = d;
      }
      return best;
    },
  };
}

/** Kanten på en klatt: store buler og små ujevnheter, aldri helt like. */
function lumpy(r, noise, seed, rough) {
  return (a) => {
    const [c, s] = [Math.cos(a), Math.sin(a)];
    return r * (1 + rough * (0.62 * noise.simplex2(c * 0.9 + seed, s * 0.9) + 0.26 * noise.simplex2(c * 2.2 + seed, s * 2.2 + 40) + 0.06 * noise.simplex2(c * 6 + seed, s * 6 + 80)));
  };
}

/** En dråpe i flukt: rund foran, med en hale mot stedet den kom fra. */
function flyer(x, y, r, a, tail) {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const l = r * tail;
  return stripe([0, 0.18, 0.4, 0.65, 0.85, 1].map((t) => [x - c * l * t, y - s * l * t, r * Math.max(0.1, Math.cos((t * Math.PI) / 2) ** 0.75)]));
}

/** En arm ut fra kanten: smal hals og ofte en liten kule ytterst. curl: hvor mye den krøller seg. */
function arm([x, y], a, length, base, { rng, curl = 0, bulb = true, bend = 0.25 }) {
  const n = curl > 0.05 ? 26 : 9;
  const side = rng.random() < 0.5 ? -1 : 1;
  const sway = rng.range(-bend, bend);
  const tip = bulb ? base * rng.range(0.42, 0.8) : base * 0.12;
  const pts = [];
  let [px, py, dir] = [x, y, a];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const neck = lerp(base, base * 0.2, Math.min(1, t * 1.7) ** 0.65);
    pts.push([px, py, bulb && t > 0.82 ? lerp(neck, tip, Math.sin(((t - 0.82) / 0.18) * (Math.PI / 2))) : lerp(neck, base * 0.13, t)]);
    dir += (sway * 1.4) / n + (curl * side * 7.5 * t ** 1.6) / n;
    px += (Math.cos(dir) * length) / n;
    py += (Math.sin(dir) * length) / n;
  }
  return { shape: stripe(pts), end: [px, py], dir };
}

/** Rennende blekk: en stripe rett ned som blir tynnere og ender i en tung dråpe. */
export function drip(x, y, length, r, rng) {
  const n = 12;
  const lean = rng.range(-0.05, 0.05);
  const [w1, p1] = [rng.range(0.1, 0.5) * r, rng.range(0, 6)];
  return stripe(Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const neck = r * (0.62 + 0.75 * Math.exp(-t * 9));
    return [x + lean * length * t + w1 * Math.sin(t * 7 + p1) * t, y - r + (length + r) * t, t > 0.86 ? lerp(neck, r * 1.12, Math.sin(((t - 0.86) / 0.14) * (Math.PI / 2))) : neck];
  }));
}

/** Nederste kant av blekket rett under x, eller null. */
function under(g, x) {
  const i = Math.round((x - g.x0) / g.cellMm - 0.5);
  if (i < 0 || i >= g.cols) return null;
  for (let j = g.rows - 1; j >= 0; j--) if (g.data[j * g.cols + i] < 0) return g.y0 + (j + 0.5) * g.cellMm;
  return null;
}

/** Drypp fra underkanten av det som er tegnet mellom x0 og x1. Det er lengst langt fra naboen. */
export function addDrips(g, [x0, x1], { count, length, size, rng, to = g }) {
  for (let i = 0; i < count; i++) {
    const x = lerp(x0, x1, (i + rng.range(0.15, 0.85)) / count);
    const y = under(g, x);
    if (y !== null) to.add(drip(x, y, length * rng.range(0.25, 1) ** 1.3, size * rng.range(0.65, 1.25), rng), size * 2.4);
  }
}

/**
 * Tegner én klatt i rutenettet.
 * o: { x, y, r, splash 0–1.., fly (retning, radianer), rough, holes 0–1, fantasy 0–1, rng, noise }
 */
export function addBlot(g, kind, { x, y, r, splash = 0.6, fly = -0.6, rough = 0.5, holes = 0, fantasy = 0, rng, noise }) {
  const seed = rng.range(0, 90);
  const curl = fantasy;
  const soft = Math.max(0.8, r * 0.09);
  const small = () => r * lerp(0.012, 0.085, rng.random() ** 3.2);
  const visible = (q) => Math.max(0.35, q);
  const dry = (n, at) => {
    for (let i = 0; i < n; i++) {
      const [u, v] = at();
      const s = visible(r * lerp(0.02, 0.12, rng.random() ** 2));
      g.cut(round(u, v, s, lumpy(s, noise, rng.range(0, 90), 0.22)));
    }
  };
  /** Sprut rundt et sted: armer fra kanten, og dråper som slapp. */
  const burst = (edge, count, long, { from = 0, to = TAU, mirror = null } = {}) => {
    const put = (shape, k) => g.add(shape, k);
    for (let i = 0; i < count; i++) {
      const a = lerp(from, to, (i + rng.range(0.05, 0.95)) / count);
      const e = edge(a);
      const start = [x + Math.cos(a) * e * 0.93, y + Math.sin(a) * e * 0.93];
      const far = rng.random() ** 2.4;
      const length = r * (0.1 + long * far) * (1 + curl * 0.8);
      const base = visible(r * lerp(0.075, 0.035, far) * rng.range(0.7, 1.4));
      const s = arm(start, a + rng.range(-0.12, 0.12), length, base, { rng, curl: curl * rng.range(0.4, 1), bulb: rng.random() < 0.62 });
      put(s.shape, base * 1.6);
      // Noen armer brister, og det ytterste flyr videre
      if (rng.random() < 0.5 * splash) {
        const q = r * rng.range(0.07, 0.4);
        const d = visible(base * rng.range(0.5, 1.1));
        put(flyer(s.end[0] + Math.cos(s.dir) * q, s.end[1] + Math.sin(s.dir) * q, d, s.dir, rng.range(0.6, 3)), 0);
      }
    }
    if (mirror) mirror();
  };
  const loose = (n, dir) => {
    for (let i = 0; i < n; i++) {
      const [a, q, tail] = dir();
      g.add(flyer(x + Math.cos(a) * q, y + Math.sin(a) * q, visible(small()), a, tail), 0);
    }
  };

  if (kind === 'drop') {
    const edge = lumpy(r * 0.62, noise, seed, rough * 0.16);
    g.add(round(x, y, r * 0.62, edge));
    burst(edge, Math.round(26 * splash), 0.75);
    loose(Math.round(46 * splash), () => [rng.range(0, TAU), r * rng.range(0.85, 1.75), rng.range(0.3, 3.2)]);
    dry(Math.round(holes * 14), () => [x + rng.range(-0.4, 0.4) * r, y + rng.range(-0.4, 0.4) * r]);
  } else if (kind === 'pool') {
    const main = lumpy(r * 0.66, noise, seed, rough * 0.4);
    g.add(round(x, y, r * 0.66, main));
    for (let i = 0; i < 6; i++) {
      const a = rng.range(0, TAU);
      const s = r * rng.range(0.16, 0.34);
      g.add(round(x + Math.cos(a) * main(a) * 0.95, y + Math.sin(a) * main(a) * 0.95, s, lumpy(s, noise, seed + i * 7, rough * 0.3)), soft * 2.4);
    }
    loose(Math.round(16 * splash), () => [rng.range(0, TAU), r * rng.range(0.95, 1.6), rng.range(0, 0.8)]);
    burst((a) => main(a), Math.round(5 * splash + 8 * curl), 0.35 + 0.5 * curl);
    dry(Math.round(holes * 22), () => {
      const [a, q] = [rng.range(0, TAU), rng.range(0, 0.62) * r];
      return [x + Math.cos(a) * q, y + Math.sin(a) * q];
    });
  } else if (kind === 'throw') {
    // Blekket kommer i en retning: klatten er spiss bakover, og spruten går framover i en vifte
    const [c, s] = [Math.cos(fly), Math.sin(fly)];
    x -= c * r * 0.6;
    y -= s * r * 0.6;
    const back = [x - c * r * 0.5, y - s * r * 0.5];
    const body = Array.from({ length: 11 }, (_, i) => {
      const t = i / 10;
      const w = r * 0.3 * Math.sin(Math.PI * t ** 1.5) ** 0.7 + r * 0.03;
      const off = r * 0.06 * noise.simplex2(seed, t * 3);
      return [back[0] + c * r * t - s * off, back[1] + s * r * t + c * off, w];
    });
    g.add(stripe(body), soft);
    for (let i = 0; i < 7; i++) {
      const q = body[3 + (i % 7)];
      g.add(round(q[0] + rng.range(-0.16, 0.16) * r, q[1] + rng.range(-0.16, 0.16) * r, r * rng.range(0.08, 0.2)), soft * 1.6);
    }
    const fan = () => fly + (rng.random() + rng.random() + rng.random() - 1.5) * 0.62;
    for (let i = 0; i < Math.round(20 * splash); i++) {
      const a = fan();
      const base = visible(r * rng.range(0.025, 0.07));
      const from = r * rng.range(0.1, 0.5);
      const k = arm([x + Math.cos(a) * from, y + Math.sin(a) * from], a, r * (0.25 + 0.8 * rng.random() ** 1.6), base, { rng, curl: curl * rng.range(0.4, 1), bend: 0.12, bulb: rng.random() < 0.7 });
      g.add(k.shape, base * 1.5);
    }
    loose(Math.round(90 * splash), () => [fan(), r * (0.6 + 1.7 * rng.random() ** 1.3), rng.range(1, 5.5)]);
    dry(Math.round(holes * 12), () => {
      const q = rng.pick(body.slice(3, 9));
      return [q[0] + rng.range(-0.1, 0.1) * r, q[1] + rng.range(-0.1, 0.1) * r];
    });
  } else if (kind === 'run') {
    const top = y - r * 0.45;
    const edge = lumpy(r * 0.42, noise, seed, rough * 0.35);
    g.add(round(x, top, r * 0.42, edge));
    for (let i = 0; i < 5; i++) {
      const u = x + ((i - 2) / 2) * r * 0.55 + rng.range(-0.08, 0.08) * r;
      const s = r * rng.range(0.13, 0.27);
      g.add(round(u, top + rng.range(-0.16, 0.2) * r, s, lumpy(s, noise, seed + i * 5, rough * 0.35)), soft * 2.6);
    }
    addDrips(g, [x - r * 0.68, x + r * 0.68], { count: 9, length: r * 1.45, size: visible(r * 0.05), rng });
    y = top;
    loose(Math.round(24 * splash), () => [rng.range(Math.PI, TAU), r * rng.range(0.6, 1.1), rng.range(0, 1.6)]);
    burst(edge, Math.round(9 * curl), 0.6, { from: Math.PI, to: TAU });
    dry(Math.round(holes * 12), () => [x + rng.range(-0.4, 0.4) * r, y + rng.range(-0.25, 0.25) * r]);
  } else if (kind === 'fold') {
    // Papiret brettes: alt på den ene siden får et avtrykk på den andre, nesten likt, og blekket møtes i bretten
    const both = (make, k) => {
      for (const m of [1, -1]) g.add(make((u) => x + m * u, m), k);
    };
    const parts = 5 + Math.round(rough * 4);
    for (let i = 0; i < parts; i++) {
      const v = lerp(-0.85, 0.85, (i + rng.range(0.1, 0.9)) / parts) * r;
      const wide = Math.sqrt(1 - (v / r) ** 2);
      const s = r * rng.range(0.13, 0.3) * (0.5 + 0.5 * wide);
      const u = rng.range(0, 0.55) * r * wide;
      const own = rng.range(0, 90);
      both((mx, m) => {
        const w = s * (1 + 0.05 * m * rough);
        const e = lumpy(w, noise, own, rough * 0.7);
        return round(mx(u), y + v, w, (a) => e(m > 0 ? a : Math.PI - a));
      }, soft * 2.8);
      // Vinger og horn som presses utover
      if (rng.random() < 0.85) {
        const pts = [];
        const [turn, long] = [rng.range(-0.9, 0.9), r * rng.range(0.25, 0.7) * (0.5 + 0.5 * wide)];
        let [px, py, dir] = [u, v, turn];
        const bend = rng.range(-1.3, 1.3) * (1 + 2.4 * curl);
        for (let k = 0; k <= 14; k++) {
          const t = k / 14;
          pts.push([px, py, visible(s * 0.62 * (1 - t) ** 0.7 * (1 + 0.35 * noise.simplex2(own + 9, t * 4)))]);
          dir += (bend * t * 2) / 14;
          px += (Math.cos(dir) * long) / 14;
          py += (Math.sin(dir) * long) / 14;
        }
        both((mx) => stripe(pts.map(([a, c, w]) => [mx(Math.max(0, a)), y + c, w])), soft * 1.8);
      }
    }
    // Midtlinjen der blekket ble presset sammen
    g.add(stripe(Array.from({ length: 13 }, (_, i) => [x, y + lerp(-0.72, 0.72, i / 12) * r, visible(r * 0.05 * (0.5 + Math.abs(noise.simplex2(seed, i * 0.6))))])), soft * 1.6);
    for (let i = 0; i < Math.round(26 * splash); i++) {
      const [a, q, s, tail] = [rng.range(-1.4, 1.4), r * rng.range(0.55, 1.1), visible(small()), rng.range(0, 1.2)];
      both((mx, m) => flyer(mx(Math.cos(a) * q), y + Math.sin(a) * q, s * (1 + 0.08 * m), m > 0 ? a : Math.PI - a, tail), 0);
    }
    for (let i = 0; i < Math.round(holes * 9); i++) {
      const [u, v, s, own] = [rng.range(0.08, 0.5) * r, rng.range(-0.55, 0.55) * r, visible(r * rng.range(0.03, 0.1)), rng.range(0, 90)];
      for (const m of [1, -1]) {
        const e = lumpy(s, noise, own, 0.6);
        g.cut(round(x + m * u, y + v, s, (a) => e(m > 0 ? a : Math.PI - a)));
      }
    }
  } else if (kind === 'blown') {
    // Blåst med sugerør: lange, vandrende greiner som deler seg
    const edge = lumpy(r * 0.2, noise, seed, rough * 0.5);
    g.add(round(x, y, r * 0.2, edge));
    const grow = (px, py, dir, length, w, level) => {
      const n = 14;
      const pts = [[px, py, w]];
      const own = rng.range(0, 90);
      const turn = curl * rng.range(-1, 1) * 5;
      const forks = level < 3 ? [rng.int(3, 7), rng.int(8, 12)] : [];
      for (let i = 1; i <= n; i++) {
        const t = i / n;
        dir += 0.42 * rough * noise.simplex2(own, t * 5) + (turn * t) / n;
        px += (Math.cos(dir) * length) / n;
        py += (Math.sin(dir) * length) / n;
        pts.push([px, py, visible(w * (1 - 0.72 * t) * (1 + 0.4 * noise.simplex2(own + 20, t * 6)))]);
        if (forks.includes(i) && rng.random() < 0.8) grow(px, py, dir + (rng.random() < 0.5 ? -1 : 1) * rng.range(0.35, 1), length * rng.range(0.3, 0.6), w * (1 - 0.6 * t) * 0.75, level + 1);
      }
      g.add(stripe(pts), w * 1.2);
      if (rng.random() < 0.6 * splash) g.add(flyer(px + Math.cos(dir) * r * 0.06, py + Math.sin(dir) * r * 0.06, visible(w * 0.4), dir, 2), 0);
    };
    const n = 7 + Math.round(rough * 4);
    for (let i = 0; i < n; i++) {
      const a = ((i + rng.range(0.1, 0.9)) / n) * TAU;
      grow(x + Math.cos(a) * edge(a) * 0.8, y + Math.sin(a) * edge(a) * 0.8, a, r * rng.range(0.45, 0.95), r * rng.range(0.035, 0.06), 1);
    }
    loose(Math.round(18 * splash), () => [rng.range(0, TAU), r * rng.range(0.4, 1.15), rng.range(0.5, 4)]);
    dry(Math.round(holes * 4), () => [x + rng.range(-0.12, 0.12) * r, y + rng.range(-0.12, 0.12) * r]);
  } else if (kind === 'ring') {
    // Bunnen av et glass: en smal ring som er tykk på én side og har tørre brudd
    for (let k = 0; k < 2; k++) {
      const [cx, cy, q] = [x + k * r * rng.range(-0.35, 0.35), y + k * r * rng.range(-0.35, 0.35), r * 0.74];
      const heavy = rng.range(0, TAU);
      const n = 96;
      let run = [];
      const flush = () => {
        if (run.length > 1) g.add(stripe(run), 0.5);
        run = [];
      };
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * TAU;
        const wet = 0.5 + 0.5 * Math.cos(a - heavy);
        const w = r * (0.012 + 0.05 * wet ** 2) * (1 + rough * noise.simplex2(Math.cos(a) * 2.5 + seed + k * 9, Math.sin(a) * 2.5)) * (k ? 0.6 : 1);
        const gap = noise.simplex2(Math.cos(a) * 1.8 + seed, Math.sin(a) * 1.8 + 30 + k * 9) > 0.72 - 0.35 * holes - (k ? 0.3 : 0);
        if (gap && wet < 0.75) flush();
        else run.push([cx + Math.cos(a) * q * (1 + 0.012 * noise.simplex2(seed + 50, a)), cy + Math.sin(a) * q, visible(w)]);
      }
      flush();
      if (k === 0) burst(() => r * 0.79, Math.round(5 * splash + 12 * curl), 0.2 + 0.4 * curl);
    }
    loose(Math.round(26 * splash), () => [rng.range(0, TAU), r * rng.range(0.15, 1.3), rng.range(0, 1)]);
  } else {
    // Sprut fra en børste: mange små og noen få store, uten noen hovedklatt
    const n = Math.round(40 + 260 * splash);
    for (let i = 0; i < n; i++) {
      const [a, q] = [rng.range(0, TAU), r * Math.sqrt(rng.random()) * 1.15];
      const s = visible(r * lerp(0.007, 0.075, rng.random() ** 5));
      const [u, v] = [x + Math.cos(a) * q, y + Math.sin(a) * q];
      if (s > r * 0.03 && curl > 0) {
        for (let k = 0; k < 5; k++) g.add(arm([u, v], rng.range(0, TAU), s * rng.range(1, 5) * curl, s * 0.4, { rng, curl }).shape, s * 0.4);
      }
      g.add(rng.random() < 0.3 ? flyer(u, v, s, fly, rng.range(1, 4)) : round(u, v, s, s > 1 ? lumpy(s, noise, i, rough * 0.16) : undefined), 0.3);
    }
  }
}

/** Armer og dråper ut fra kanten av noe som alt ligger i rutenettet from. De legges i to. */
export function splashFrom(from, to, { x, y, r, count, long, curl, rng }) {
  const reach = Math.hypot(from.b.w, from.b.h);
  for (let i = 0; i < count; i++) {
    const a = ((i + rng.range(0.05, 0.95)) / count) * TAU;
    let e = null;
    for (let q = reach; q > 0; q -= from.cellMm) if (valueAt(from, x + Math.cos(a) * q, y + Math.sin(a) * q) < 0 && inBox(from.b, x + Math.cos(a) * q, y + Math.sin(a) * q)) {
      e = q;
      break;
    }
    if (e === null) continue;
    const base = Math.max(0.4, r * rng.range(0.02, 0.05));
    const s = arm([x + Math.cos(a) * (e - base), y + Math.sin(a) * (e - base)], a, r * (0.08 + long * rng.random() ** 1.8) * (1 + curl), base, { rng, curl: curl * rng.range(0.4, 1), bulb: rng.random() < 0.65 });
    to.add(s.shape, base);
    if (rng.random() < 0.6) {
      const q = r * rng.range(0.06, 0.3);
      to.add(flyer(s.end[0] + Math.cos(s.dir) * q, s.end[1] + Math.sin(s.dir) * q, Math.max(0.35, base * rng.range(0.4, 0.9)), s.dir, rng.range(0.5, 3)), 0);
    }
  }
}
const inBox = (b, x, y) => x >= b.x && y >= b.y && x <= b.x + b.w && y <= b.y + b.h;

// ---------------------------------------------------------------- fra et bilde

/** Terskelen som skiller to grupper best (Otsu 1979). */
function otsu(values) {
  const hist = new Float64Array(256);
  for (const v of values) hist[Math.max(0, Math.min(255, Math.round(v * 255)))]++;
  const sum = hist.reduce((s, n, i) => s + n * i, 0);
  let [n0, s0, best, first, last] = [0, 0, -1, 0, 0];
  for (let i = 0; i < 255; i++) {
    n0 += hist[i];
    s0 += hist[i] * i;
    const n1 = values.length - n0;
    if (!n0 || !n1) continue;
    const v = n0 * n1 * (s0 / n0 - (sum - s0) / n1) ** 2;
    if (v > best * (1 + 1e-9)) [best, first, last] = [v, i, i];
    else if (v >= best * (1 - 1e-9)) last = i;
  }
  return ((first + last) / 2 + 0.5) / 255;
}

/** Papiret som en jevn flate: et andregradspolynom gjennom alt som ikke er blekk. */
function paperLight(tone, ink, w, h) {
  const m = Array.from({ length: 6 }, () => new Float64Array(7));
  const terms = (i, j) => {
    const [x, y] = [(2 * i) / w - 1, (2 * j) / h - 1];
    return [1, x, y, x * x, x * y, y * y];
  };
  const step = Math.max(1, Math.floor(Math.sqrt((w * h) / 20000)));
  for (let j = 0; j < h; j += step) for (let i = 0; i < w; i += step) {
    const p = j * w + i;
    if (ink[p]) continue;
    const t = terms(i, j);
    for (let a = 0; a < 6; a++) {
      for (let c = 0; c < 6; c++) m[a][c] += t[a] * t[c];
      m[a][6] += t[a] * tone[p];
    }
  }
  for (let a = 0; a < 6; a++) {
    m[a][a] += 1e-6;
    for (let r = 0; r < 6; r++) {
      if (r === a) continue;
      const f = m[r][a] / m[a][a];
      for (let c = a; c < 7; c++) m[r][c] -= f * m[a][c];
    }
  }
  const k = m.map((row, a) => row[6] / row[a]);
  return (i, j) => terms(i, j).reduce((s, t, a) => s + t * k[a], 0);
}

/**
 * Leser en klatt i et bilde. Papiret jevnes ut først, så skygger og ujevnt lys ikke blir med.
 * o: { ink: 'auto' | 'dark' | 'light', threshold 0–1, even 0–1, blurPx }
 * Gir { w, h, k, ink: 0 = papir og 1 = blekk, clarity }.
 */
export function readBlot(lum, W, H, { ink = 'auto', threshold = 0.5, even = 1, blurPx = 0 } = {}) {
  const k = Math.max(1, Math.max(W, H) / 1000);
  const [w, h] = [Math.max(2, Math.round(W / k)), Math.max(2, Math.round(H / k))];
  const soft = gaussianBlur(lum, W, H, Math.max(0.4, k * 0.45, blurPx));
  const tone = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) tone[j * w + i] = soft[Math.min(H - 1, Math.floor((j + 0.5) * k)) * W + Math.min(W - 1, Math.floor((i + 0.5) * k))];
  let light = ink === 'light';
  if (ink === 'auto') {
    // Papiret er det som ligger langs kanten av bildet
    const t = otsu(tone);
    let [n, dark] = [0, 0];
    for (let i = 0; i < w; i++) for (const p of [i, (h - 1) * w + i]) n++, (dark += tone[p] < t);
    for (let j = 0; j < h; j++) for (const p of [j * w, j * w + w - 1]) n++, (dark += tone[p] < t);
    light = dark > n / 2;
  }
  if (light) for (let p = 0; p < tone.length; p++) tone[p] = 1 - tone[p];
  const flat = Float32Array.from(tone);
  const on = new Uint8Array(w * h);
  let cut = otsu(flat);
  for (let p = 0; p < flat.length; p++) on[p] = flat[p] < cut;
  if (even > 0) for (let round = 0; round < 4; round++) {
    const paper = paperLight(tone, on, w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) flat[j * w + i] = lerp(tone[j * w + i], tone[j * w + i] / Math.max(0.08, paper(i, j)), even);
    cut = otsu(flat);
    for (let p = 0; p < flat.length; p++) on[p] = flat[p] < cut;
  }
  const mean = [[0, 0], [0, 0]];
  flat.forEach((v, p) => (mean[on[p]][0] += v, mean[on[p]][1]++));
  const [bright, dark] = mean.map(([s, n]) => (n ? s / n : 0));
  const wide = bright - dark;
  const out = new Float32Array(w * h);
  // Grensen settes midt mellom papir og blekk, og flyttes av terskelen
  for (let p = 0; p < out.length; p++) out[p] = wide > 0.02 ? (bright - flat[p]) / wide - threshold : -1;
  return { w, h, k, ink: out, clarity: Math.max(0, Math.min(1, wide * 1.4)) };
}

/** Legger det som er lest, i rutenettet. place: se photoPlace. smooth: utjevning av kanten (mm). Gir tonen i blekket. */
export function addRead(g, read, place, { smooth = 0 }) {
  const { w, h, k, ink } = read;
  const tone = new Float32Array(g.data.length).fill(-1);
  for (let j = 0; j < g.rows; j++) for (let i = 0; i < g.cols; i++) {
    const x = g.x0 + (i + 0.5) * g.cellMm;
    const y = g.y0 + (j + 0.5) * g.cellMm;
    let u = (x - place.x) / place.perPx;
    if (place.flip) u = place.w / place.perPx - u;
    const [fx, fy] = [u / k - 0.5, (y - place.y) / place.perPx / k - 0.5];
    if (fx < -0.5 || fy < -0.5 || fx > w - 0.5 || fy > h - 0.5) continue;
    const [i0, j0] = [Math.max(0, Math.min(w - 2, Math.floor(fx))), Math.max(0, Math.min(h - 2, Math.floor(fy)))];
    const [s, t, p] = [Math.max(0, Math.min(1, fx - i0)), Math.max(0, Math.min(1, fy - j0)), j0 * w + i0];
    tone[j * g.cols + i] = (ink[p] * (1 - s) + ink[p + 1] * s) * (1 - t) + (ink[p + w] * (1 - s) + ink[p + w + 1] * s) * t;
  }
  const calm = gaussianBlur(tone, g.cols, g.rows, Math.max(0.5, smooth / g.cellMm));
  for (let p = 0; p < calm.length; p++) g.data[p] = -calm[p];
  return tone;
}

// ---------------------------------------------------------------- avstand og blekkets dybde

/** Avstand i mm fra hvert sted til blekket (ut) eller til papiret (inn). */
export function distances(g, inwards = false) {
  const d = distanceTo((p) => g.data[p] < 0 !== inwards, g.cols, g.rows);
  const data = gaussianBlur(Float32Array.from(d, (v) => Math.min(v, 1e5)), g.cols, g.rows, 1.4);
  for (let p = 0; p < data.length; p++) data[p] *= g.cellMm;
  return { ...g, data };
}

/**
 * Hvor mørkt blekket er, 0–1. Blekk som tørker, blir mørkest langs kanten og der det lå tykkest.
 * read: tonene fra et bilde, brukes når det er forskjell på dem.
 */
export function inkDepth(g, inner, { read = null, noise, seed = 0 }) {
  if (read) {
    const got = [];
    for (let p = 0; p < read.length; p += 7) if (inner.data[p] > 0.8) got.push(read[p]);
    got.sort((a, b) => a - b);
    const [low, high] = [0.04, 0.96].map((q) => got[Math.floor(got.length * q)] ?? 0);
    if (high - low > 0.12) return { ...g, data: Float32Array.from(read, (v, p) => (inner.data[p] > 0 ? 0.12 + 0.88 * Math.max(0, Math.min(1, (v - low) / (high - low))) : 0)) };
  }
  let deep = 1;
  for (const v of inner.data) if (v > deep) deep = v;
  const data = new Float32Array(g.data.length);
  for (let j = 0; j < g.rows; j++) for (let i = 0; i < g.cols; i++) {
    const p = j * g.cols + i;
    const d = inner.data[p];
    if (d <= 0) continue;
    const [x, y] = [g.x0 + i * g.cellMm, g.y0 + j * g.cellMm];
    const pools = 0.5 + 0.5 * noise.fbm2(x * 0.022 + seed, y * 0.022, { octaves: 3 });
    data[p] = Math.max(0.1, Math.min(1, 0.62 * Math.exp(-d / Math.max(1.2, deep * 0.12)) + 0.95 * pools ** 1.6));
  }
  return { ...g, data };
}
