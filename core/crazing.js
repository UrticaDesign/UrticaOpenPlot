// core/crazing.js
// Sprekker i glasur og i voks på stoff. En ny sprekk begynner der det er lengst til de andre, der spenningen er størst, og
// vokser begge veier den korteste veien til en eldre sprekk eller en kant. Derfor møtes de nesten alltid i T-kryss.
// Fremgangsmåten er beskrevet av Wyvill, van Overveld og Carpendale: Rendering Cracks in Batik (2004),
// https://cspages.ucalgary.ca/~blob/pdf/batik.pdf. Koden er skrevet på nytt. DOM-fri, 1 enhet = 1 mm.

import { insideRings } from './fillEngine.js';
import { simplify } from './polyline.js';

const TAU = Math.PI * 2;

/**
 * Et felt der sprekkene kan vokse. b: rammen. inside(x, y): er stedet glasur eller voks?
 * pull og angle: stoffet er krøllet langs én retning (0 = ingen), så sprekkene ligger mer på langs av den.
 */
export function crackField(b, { inside = () => true, pull = 0, angle = 0, cell = 0 } = {}) {
  const h = cell || Math.max(0.35, Math.sqrt((b.w * b.h) / 70000));
  const cols = Math.ceil(b.w / h) + 3;
  const rows = Math.ceil(b.h / h) + 3;
  const [x0, y0] = [b.x - h, b.y - h];
  const n = cols * rows;
  const open = new Uint8Array(n);
  const [fx, fy, d] = [new Float64Array(n), new Float64Array(n), new Float64Array(n).fill(Infinity)];
  // Avstanden på tvers av krøllene teller mindre, så sprekkene ligger tettere den veien
  const k = 1 + pull * 2;
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const far = (dx, dy) => Math.hypot((dx * c + dy * s) / k, -dx * s + dy * c);
  const px = (i) => x0 + (i % cols) * h;
  const py = (i) => y0 + Math.floor(i / cols) * h;
  /** Sprer nye kanter utover så lenge de er nærmere enn det som var der. */
  const spread = (points) => {
    const todo = [];
    const offer = (i, x, y) => {
      const v = far(px(i) - x, py(i) - y);
      if (v < d[i] - 1e-3) d[i] = v, fx[i] = x, fy[i] = y, todo.push(i);
    };
    for (const [x, y] of points) {
      const [u, v] = [Math.round((x - x0) / h), Math.round((y - y0) / h)];
      for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) if (u + q >= 0 && v + r >= 0 && u + q < cols && v + r < rows) offer((v + r) * cols + u + q, x, y);
    }
    for (let t = 0; t < todo.length; t++) {
      const i = todo[t];
      const u = i % cols;
      for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) {
        const j = i + q + r * cols;
        if ((q || r) && u + q >= 0 && u + q < cols && j >= 0 && j < n) offer(j, fx[i], fy[i]);
      }
    }
  };
  const edge = [];
  for (let i = 0; i < n; i++) {
    const [x, y] = [px(i), py(i)];
    open[i] = x > b.x && y > b.y && x < b.x + b.w && y < b.y + b.h && inside(x, y) ? 1 : 0;
    if (!open[i]) edge.push([x, y]);
  }
  spread(edge);
  const at = (x, y) => {
    const [u, v] = [Math.max(0, Math.min(cols - 1.001, (x - x0) / h)), Math.max(0, Math.min(rows - 1.001, (y - y0) / h))];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [a, e] = [u - i, v - j];
    const o = j * cols + i;
    return (d[o] * (1 - a) + d[o + 1] * a) * (1 - e) + (d[o + cols] * (1 - a) + d[o + cols + 1] * a) * e;
  };
  const cells = [];
  for (let i = 0; i < n; i++) if (open[i]) cells.push(i);
  return { h, cols, rows, open, d, fx, fy, cells, px, py, at, spread, x0, y0 };
}

/**
 * Lar sprekker vokse i feltet til det ikke er plass til flere.
 * size: vanlig bredde på en rute mellom sprekkene (mm). uneven 0–1: hvor ulike rutene blir. wiggle 0–1: uro. curl: buer (fantasi).
 * @returns {Array<{pts, age}>}  age går fra 1 (eldst) til 0 (nyest)
 */
export function growCracks(f, { size, uneven = 0.4, wiggle = 0.3, curl = 0, most = 5000, rng, noise }) {
  if (!f.cells.length) return [];
  const out = [];
  const least = size * 0.62; // så langt må det være til nærmeste sprekk der en ny begynner
  let misses = 0;
  let top = 0;
  let check = 0; // når største avstand skal måles på nytt
  while (out.length < most && misses < 400) {
    if (out.length >= check || misses === 200) {
      top = 1e-6;
      for (const i of f.cells) if (f.d[i] > top) top = f.d[i];
      check = Math.ceil(out.length * 1.25 + 1);
    }
    // Et tilfeldig sted, helst der det er god plass
    const pick = f.cells[rng.int(0, f.cells.length - 1)];
    const goal = least * Math.exp(rng.range(-1, 1) * uneven * 0.7);
    if (f.d[pick] < goal * 0.5 || rng.random() > (f.d[pick] / top) ** (1.6 * (1 - uneven * 0.6))) {
      misses++;
      continue;
    }
    let i = pick;
    for (;;) {
      let best = i;
      for (const j of [i - 1, i + 1, i - f.cols, i + f.cols, i - f.cols - 1, i - f.cols + 1, i + f.cols - 1, i + f.cols + 1]) if (f.open[j] && f.d[j] > f.d[best]) best = j;
      if (best === i) break;
      i = best;
    }
    if (f.d[i] < goal) {
      misses++;
      continue;
    }
    misses = 0;
    const start = [f.px(i), f.py(i)];
    const seed = rng.range(0, 900);
    // De første sprekkene har ingen å rette seg etter. Senere er retningen mot den nærmeste, med litt slingring
    const first = out.length < 5 ? rng.range(0, TAU) : Math.atan2(f.fy[i] - start[1], f.fx[i] - start[0]) + rng.gaussian() * (0.18 + 0.4 * uneven);
    const reach = f.d[i];
    const arm = (dir, side) => {
      let [x, y] = start;
      let a = dir;
      const pl = [];
      const step = f.h * 0.8;
      for (let t = 0; t < (reach * 14) / step; t++) {
        const e = f.h * 0.75;
        const [gx, gy] = [f.at(x - e, y) - f.at(x + e, y), f.at(x, y - e) - f.at(x, y + e)];
        const l = Math.hypot(gx, gy);
        // Nær toppen er bakken nesten flat, og sprekken holder retningen sin
        const steer = Math.min(1, l / e) * Math.min(1, (t * step) / (reach * 0.5)) * 0.35;
        if (l > 1e-6) {
          const turn = Math.atan2(Math.sin(Math.atan2(gy, gx) - a), Math.cos(Math.atan2(gy, gx) - a));
          a += turn * steer;
        }
        a += (step / size) * (0.35 + uneven * 0.8) * noise.simplex2(seed + (side * t * step) / (size * 1.4), seed + 40);
        const w = wiggle * 0.9 * noise.simplex2(seed + (side * t * step) / (size * 0.35), seed) + wiggle * 0.6 * noise.simplex2(seed, (side * t * step) / 1.6);
        a += (curl * step * 5 * (noise.simplex2(seed + 300, seed) > 0 ? 1 : -1)) / size;
        x += Math.cos(a + w) * step;
        y += Math.sin(a + w) * step;
        const o = Math.round((y - f.y0) / f.h) * f.cols + Math.round((x - f.x0) / f.h);
        if (!(o >= 0 && o < f.d.length)) break;
        const near = [f.fx[o], f.fy[o]];
        pl.push([x, y]);
        if (!f.open[o] || Math.hypot(near[0] - x, near[1] - y) < f.h * 1.3) {
          // Helt fram til den eldre sprekken
          pl.push(near);
          break;
        }
      }
      return pl;
    };
    const pts = [...arm(first + Math.PI, -1).reverse(), start, ...arm(first, 1)];
    f.spread(pts);
    if (pts.length > 3) out.push({ pts });
  }
  return out.map((q, i) => ({ pts: simplify(q.pts, 0.03), age: 1 - i / out.length }));
}

/** En ujevn ramme utenfor arket, så sprekkene ikke retter seg etter arkets kanter. Gir { box, inside } til crackField. */
export function looseEdge(b, size, noise) {
  const pad = Math.max(6, size * 1.2);
  const box = { x: b.x - pad * 1.6, y: b.y - pad * 1.6, w: b.w + pad * 3.2, h: b.h + pad * 3.2 };
  return { box, inside: (x, y) => {
    const out = Math.max(b.x - x, x - b.x - b.w, b.y - y, y - b.y - b.h);
    return out < pad * (0.75 + 0.7 * noise.simplex2(x / (size * 1.5), y / (size * 1.5) + 11));
  } };
}

/** Hurtig test for om et punkt er inni noen av ringene. */
export function ringTest(rings) {
  const list = rings.map((r) => ({ r: [r], x0: Math.min(...r.map((q) => q[0])), x1: Math.max(...r.map((q) => q[0])), y0: Math.min(...r.map((q) => q[1])), y1: Math.max(...r.map((q) => q[1])) }));
  return (x, y) => list.some((o) => x >= o.x0 && x <= o.x1 && y >= o.y0 && y <= o.y1 && insideRings(o.r, x, y));
}

/** Bredden på en sprekk (mm) et sted langs den, u fra 0 til 1. */
export const crackWidth = (age, mm, u, seed, noise) => {
  // Eldre sprekker er bredest. Ved kryssene smuldrer voksen og glasuren, så sprekken åpner seg litt der.
  const flare = 1 + 0.45 * Math.max(0, 1 - Math.min(u, 1 - u) * 9);
  return mm * (0.35 + 0.65 * age) * flare * (0.78 + 0.32 * noise.simplex2(seed * 7.3, u * 9));
};

/**
 * Snøflaksprekker: glasuren sprekker i skråstilte lag, som en bunke bøker som har sklidd. Flakene ligger delvis over hverandre.
 * @returns {{main: polylines, small: polylines}}  main: omrissene, small: lagene inni
 */
export function snowflakes(b, { size, uneven = 0.4, wiggle = 0.3, layers = 4, curl = 0, inside = () => true, rng, noise }) {
  const spots = [];
  const gap = size * 0.62;
  for (let miss = 0; miss < 900 && spots.length < 1500; ) {
    const q = [b.x + rng.random() * b.w, b.y + rng.random() * b.h];
    const s = Math.exp(rng.range(-1, 1) * uneven * 0.6);
    if (!inside(...q) || spots.some((o) => Math.hypot(o.x - q[0], o.y - q[1]) < gap * (o.s + s) * 0.5)) miss++;
    else spots.push({ x: q[0], y: q[1], s }), (miss = 0);
  }
  const over = [];
  const out = { main: [], small: [] };
  for (const { x, y, s } of spots) {
    const sides = rng.int(5, 7);
    const turn = rng.range(0, TAU);
    const slide = rng.range(0, TAU);
    const R = size * 0.68 * s;
    const corner = Array.from({ length: sides }, (_, i) => ({ a: turn + ((i + rng.range(-0.26, 0.26)) / sides) * TAU, r: rng.range(0.84, 1.16) }));
    const seed = rng.range(0, 900);
    const ring = (k) => {
      const r = R * (1 - k / (layers + 1.2));
      const [cx, cy] = [x + Math.cos(slide) * (R - r) * 0.45, y + Math.sin(slide) * (R - r) * 0.45];
      const pts = [];
      corner.forEach((q, i) => {
        const e = corner[(i + 1) % sides];
        const [ax, ay, bx, by] = [Math.cos(q.a) * q.r, Math.sin(q.a) * q.r, Math.cos(e.a) * e.r, Math.sin(e.a) * e.r];
        for (let t = 0; t < 1; t += 1 / 12) {
          // Kantene buler litt ut, som i et muslingbrudd
          const bulge = 1 + 0.06 * Math.sin(Math.PI * t) + wiggle * 0.05 * noise.simplex2(seed + i * 3 + t * 3, seed + k * 0.12);
          const spin = (curl * k) / (layers + 1);
          const [u, v] = [(ax + (bx - ax) * t) * bulge * r, (ay + (by - ay) * t) * bulge * r];
          pts.push([cx + u * Math.cos(spin) - v * Math.sin(spin), cy + u * Math.sin(spin) + v * Math.cos(spin)]);
        }
      });
      return [...pts, pts[0]];
    };
    const outer = ring(0);
    const near = over.filter((o) => Math.hypot(o.x - x, o.y - y) < o.R * 1.3 + R * 1.3);
    const seen = (pl) => {
      const parts = [];
      let run = [];
      for (const q of pl) {
        if (near.some((o) => insideRings([o.ring], ...q))) {
          if (run.length > 1) parts.push(run);
          run = [];
        } else run.push(q);
      }
      if (run.length > 1) parts.push(run);
      return parts;
    };
    out.main.push(...seen(outer));
    for (let k = 1; k <= layers; k++) out.small.push(...seen(ring(k)));
    over.push({ x, y, R, ring: outer });
  }
  return out;
}

// ---------------------------------------------------------------- det glasuren ligger på

const PROFILES = {
  // [høyde 0–1 ovenfra, radius 0–1]
  vase: [[0, 0.44], [0.03, 0.42], [0.1, 0.3], [0.2, 0.29], [0.32, 0.55], [0.46, 0.88], [0.58, 1], [0.72, 0.92], [0.86, 0.68], [0.95, 0.5], [1, 0.48]],
  jar: [[0, 0.5], [0.05, 0.5], [0.1, 0.56], [0.2, 0.84], [0.34, 1], [0.5, 1], [0.7, 0.88], [0.88, 0.66], [0.96, 0.58], [1, 0.58]],
  bowl: [[0, 1], [0.12, 0.985], [0.3, 0.93], [0.5, 0.82], [0.68, 0.64], [0.8, 0.46], [0.87, 0.38], [0.9, 0.37], [1, 0.39]],
};
const RATIO = { vase: 1.75, jar: 1.12, bowl: 0.62 };
export const VESSELS = ['plate', 'bowl', 'jar', 'vase'];

const smooth = (table, t) => {
  const n = table.length - 1;
  let i = 0;
  while (i < n - 1 && t > table[i + 1][0]) i++;
  const [p0, p1, p2, p3] = [table[Math.max(0, i - 1)], table[i], table[i + 1], table[Math.min(n, i + 2)]];
  const u = Math.max(0, Math.min(1, (t - p1[0]) / (p2[0] - p1[0])));
  const m = (a, c) => ((c[1] - a[1]) / (c[0] - a[0] || 1)) * (p2[0] - p1[0]);
  const [m1, m2] = [m(p0, p2), m(p1, p3)];
  return (2 * u ** 3 - 3 * u * u + 1) * p1[1] + (u ** 3 - 2 * u * u + u) * m1 + (-2 * u ** 3 + 3 * u * u) * p2[1] + (u ** 3 - u * u) * m2;
};

/**
 * En gjenstand i rammen b. flat: rammen sprekkene regnes ut i. place(pl): legger en linje på gjenstanden (delt der den går bak).
 * outline: omrisset. solid: legemet til skyggeleggingen. tilt 0–1: hvor mye vi ser ovenfra.
 */
export function vessel(kind, b, tilt = 0.2) {
  const [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2];
  if (kind === 'plate') {
    const R = Math.min(b.w, b.h) / 2;
    const ring = (r) => Array.from({ length: 145 }, (_, i) => [cx + r * Math.cos((i / 144) * TAU), cy + r * Math.sin((i / 144) * TAU)]);
    const facing = (x, y) => {
      const r = Math.hypot(x - cx, y - cy) / R;
      if (r > 1) return null;
      // Fanen skråner innover, og speilet i midten er flatt
      const slope = r > 0.62 ? 0.42 : 0.42 * Math.max(0, (r - 0.5) / 0.12);
      const l = Math.hypot(slope, 1);
      return { n: [(-(x - cx) / (r * R || 1)) * (slope / l), (-(y - cy) / (r * R || 1)) * (slope / l), 1 / l], z: R * 0.42 * Math.max(0, r - 0.56), id: 1, hollow: false };
    };
    return {
      flat: { x: cx - R, y: cy - R, w: 2 * R, h: 2 * R }, inside: (x, y) => Math.hypot(x - cx, y - cy) < R * 0.985, place: (pl) => [pl],
      outline: [ring(R), ring(R * 0.985), ring(R * 0.62)], solid: { box: { x: cx - R, y: cy - R, w: 2 * R, h: 2 * R }, facing },
    };
  }
  const table = PROFILES[kind];
  const lift = kind === 'bowl' ? tilt : tilt * 0.6; // hvor høye ellipsene er mot bredden
  const mouth = smooth(table, 0);
  const foot = smooth(table, 1);
  const ratio = RATIO[kind];
  const R = Math.min(b.w / 2, b.h / (2 * ratio + lift * (mouth + foot)));
  const H = 2 * R * ratio;
  const top = cy - (H + lift * R * (mouth + foot)) / 2 + lift * R * mouth;
  const r = (t) => smooth(table, t) * R;
  const steps = 160;
  const ellipse = (t, from, to) => Array.from({ length: 73 }, (_, i) => {
    const a = from + ((to - from) * i) / 72;
    return [cx + r(t) * Math.cos(a), top + t * H + r(t) * lift * Math.sin(a)];
  });
  const side = (s) => Array.from({ length: steps + 1 }, (_, i) => [cx + s * r(i / steps), top + (i / steps) * H]);
  const spread = 1.75; // litt mer enn det som synes, så sprekkene fortsetter rundt kanten
  const flat = { x: cx - R * spread, y: top, w: 2 * R * spread, h: H };
  // Der gjenstanden er smal, er det kortere rundt. Sprekkene trekkes sammen der, men ikke mer enn til halvparten.
  const bend = (t) => Math.max(0.5, r(t) / R);
  const place = (pl) => {
    const parts = [];
    let run = [];
    for (const [x, y] of pl) {
      const t = Math.max(0, Math.min(1, (y - top) / H));
      const a = ((x - cx) / R) * (bend(t) / Math.max(0.05, r(t) / R));
      if (Math.abs(a) > Math.PI / 2 || y < top || y > top + H) {
        if (run.length > 1) parts.push(run);
        run = [];
      } else run.push([cx + r(t) * Math.sin(a), y + r(t) * lift * Math.cos(a)]);
    }
    if (run.length > 1) parts.push(run);
    return parts;
  };
  const inMouth = (x, y) => ((x - cx) / r(0)) ** 2 + ((y - top) / (r(0) * lift || 1e-6)) ** 2 < 1;
  const facing = (x, y) => {
    if (Math.abs(x - cx) > R) return null;
    if (lift > 0 && inMouth(x, y)) return { n: [((x - cx) / r(0)) * -0.7, 0.35, 0.6], z: r(0) * 0.5, id: 2, hollow: true };
    // Høyden der overflaten går gjennom dette punktet
    let t = (y - top) / H;
    for (let k = 0; k < 6; k++) {
      const q = Math.max(0, Math.min(1, t));
      const w = 1 - ((x - cx) / r(q)) ** 2;
      if (w <= 0) break;
      t = (y - top - r(q) * lift * Math.sqrt(w)) / H;
    }
    if (t < 0 || t > 1) return null;
    const s = (x - cx) / r(t);
    if (Math.abs(s) >= 1) return null;
    const slope = (r(Math.min(1, t + 0.01)) - r(Math.max(0, t - 0.01))) / (0.02 * H);
    const l = Math.hypot(1, slope);
    return { n: [s / l, -slope / l, Math.sqrt(1 - s * s) / l], z: r(t) * Math.sqrt(1 - s * s), id: 1, hollow: false };
  };
  const rim = lift > 0.01 ? [ellipse(0, 0, TAU), ellipse(0.012, 0, Math.PI)] : [ellipse(0, 0, Math.PI)];
  return { flat, inside: () => true, place, outline: [side(-1), side(1), ...rim, ellipse(1, 0, Math.PI), ...(kind === 'bowl' ? [ellipse(0.89, 0, Math.PI)] : [])], solid: { box: { x: cx - R, y: top - r(0) * lift, w: 2 * R, h: H + (r(0) + r(1)) * lift }, facing } };
}

// ---------------------------------------------------------------- figurer på stoffet

const petal = (cx, cy, a, from, to, wide, sway, shape = 0.8) => {
  const pts = [];
  const line = (s) => Array.from({ length: 15 }, (_, i) => {
    const t = i / 14;
    const w = s * wide * Math.sin(Math.PI * t ** shape) ** 0.85;
    const [u, v] = [from + (to - from) * t, w + sway * t * t];
    return [cx + u * Math.cos(a) - v * Math.sin(a), cy + u * Math.sin(a) + v * Math.cos(a)];
  });
  pts.push(...line(1), ...line(-1).reverse());
  return [...pts, pts[0]];
};

export const MOTIFS = ['none', 'flowers', 'leaves', 'dots', 'stripes'];

/** Figurer tegnet for programmet: { rings (lukkede felt som ikke går over hverandre), lines (årer) } */
export function motifs(kind, b, { size, rng, noise }) {
  const out = { rings: [], lines: [] };
  if (kind === 'none') return out;
  if (kind === 'stripes') {
    const n = Math.max(2, Math.round(b.h / size));
    const wave = (y, k) => Array.from({ length: 81 }, (_, i) => [b.x + (b.w * i) / 80, y + size * 0.13 * noise.simplex2(i / 16, k * 5.1)]);
    for (let k = 0; k < n; k++) {
      const y = b.y + ((k + 0.3) * b.h) / n;
      const [top, low] = [wave(y, k), wave(y + (0.4 * b.h) / n, k + 0.4)];
      out.rings.push([...top, ...low.reverse(), top[0]]);
    }
    return out;
  }
  const spots = [];
  for (let miss = 0; miss < 1500; ) {
    const s = rng.range(0.72, 1.1);
    const q = { x: b.x + rng.random() * b.w, y: b.y + rng.random() * b.h, s };
    const r = size * s * 0.5;
    if (q.x < b.x + r || q.y < b.y + r || q.x > b.x + b.w - r || q.y > b.y + b.h - r || spots.some((o) => Math.hypot(o.x - q.x, o.y - q.y) < size * 0.52 * (o.s + s))) miss++;
    else spots.push(q), (miss = 0);
  }
  for (const { x, y, s } of spots) {
    const R = size * s * 0.5;
    const turn = rng.range(0, TAU);
    if (kind === 'dots') {
      const seed = rng.range(0, 900);
      const ring = Array.from({ length: 48 }, (_, i) => {
        const a = (i / 48) * TAU;
        const r = R * 0.8 * (1 + 0.07 * noise.simplex2(seed + Math.cos(a), Math.sin(a)));
        return [x + r * Math.cos(a), y + r * Math.sin(a)];
      });
      out.rings.push([...ring, ring[0]]);
    } else if (kind === 'flowers') {
      const n = rng.int(5, 8);
      const wide = R * Math.sin(Math.PI / n) * 0.6;
      for (let i = 0; i < n; i++) {
        const a = turn + ((i + rng.range(-0.08, 0.08)) / n) * TAU;
        const long = R * rng.range(0.9, 1);
        out.rings.push(petal(x, y, a, R * 0.24, long, wide, rng.range(-0.05, 0.05) * R, 1.35));
        out.lines.push([[x + Math.cos(a) * R * 0.34, y + Math.sin(a) * R * 0.34], [x + Math.cos(a) * long * 0.72, y + Math.sin(a) * long * 0.72]]);
      }
      out.rings.push(Array.from({ length: 25 }, (_, i) => [x + R * 0.17 * Math.cos((i / 24) * TAU), y + R * 0.17 * Math.sin((i / 24) * TAU)]));
    } else {
      const sway = rng.range(-0.22, 0.22) * R;
      const [sx, sy] = [x - Math.cos(turn) * R, y - Math.sin(turn) * R];
      out.rings.push(petal(sx, sy, turn, R * 0.12, R * 1.95, R * 0.42, sway));
      out.lines.push(Array.from({ length: 12 }, (_, i) => {
        const [u, v] = [(R * 1.8 * i) / 11, sway * ((i / 11) * 0.92) ** 2];
        return [sx + u * Math.cos(turn) - v * Math.sin(turn), sy + u * Math.sin(turn) + v * Math.cos(turn)];
      }));
    }
  }
  return out;
}
