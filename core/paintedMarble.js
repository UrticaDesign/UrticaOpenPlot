// core/paintedMarble.js
// Malt marmor: åtte marmortyper slik malerne etterligner dem, og en fri marmorering med fjær. Lokale mål i et felt: s på tvers og
// t langs, i mm. Et felt kan være en plate, en flis eller overflaten av en søyle. DOM-fri.

import { box, grainLayout, onceEach, rect } from './graining.js';
import { pointCells, splitCells } from './crackNet.js';
import { heightField, levelLines } from './heightField.js';
import { chaikin, length, resample, simplify } from './polyline.js';
import { SpatialHash } from './spatialHash.js';
import { cutAway, ribbon } from './woodDetails.js';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;

export const MARBLES = ['white', 'blackGold', 'florence', 'seaGreen', 'sienna', 'breche', 'verde', 'porphyry', 'feather'];
export const MARBLE_LAYOUTS = ['sheet', 'slabs', 'mirrored', 'blocks', 'tiles', 'columns', 'panels', 'table'];
/** Hvor mørk bunnen er i hver type, 0–1. */
const GROUND = { white: 0.45, blackGold: 1.8, florence: 0.7, seaGreen: 1.2, sienna: 0.6, breche: 1.5, verde: 1.4, porphyry: 1.2, feather: 0.4 };

/**
 * Årer som går samme vei, som om de kom fra ett sted langt unna. De greiner seg, møtes og tynnes ut.
 * @returns {Array<{pl, w, order, ends}>}  w: bredde i mm. ends: åren går ut av feltet
 */
function net(o, { gap, width, jag = 0.3, soft = 0.5, levels = 2, starts = null, spread = 0.5, side = 0.6, crossing = false }) {
  const { W, H, angle, branch, rng, noise } = o;
  const near = new SpatialHash(3);
  const off = rng.range(0, 400);
  const far = Math.hypot(W, H) / 2 + gap * 0.3;
  const out = [];
  const step = 0.9;
  const inside = (x, y) => x > -2 && y > -2 && x < W + 2 && y < H + 2;
  let id = 0;
  const follow = (x, y, dir, long, w, order, from) => {
    const me = ++id;
    const pl = [[x, y]];
    let been = false;
    let turn = 0;
    let next = 0;
    let ends = false;
    for (let d = 0; d < long; d += step) {
      if (d >= next) {
        // Pensel og fjær rykkes: åren går rett et stykke og slår så av i en ny retning
        turn = rng.range(-1, 1) * jag * o.jag;
        next = d + rng.range(0.05, 0.22) * gap + 1.5;
      }
      const a = dir + turn + soft * noise.simplex2(x / gap + off, y / gap) + 0.35 * noise.simplex2(x / 3.1 + me * 3, y / 3.1);
      x += Math.cos(a) * step;
      y += Math.sin(a) * step;
      pl.push([x, y]);
      if (inside(x, y)) been = true;
      else if (been) { ends = true; break; }
      else continue;
      let hit = null;
      if (d > 3 && !(crossing && order < 2)) near.hasNear(x, y, 1.3, (e) => (e.item !== me && (e.item !== from || d > gap * 0.4) ? ((hit = [e.x, e.y]), true) : false));
      if (hit) { pl.push(hit); break; }
    }
    for (const q of pl) near.insert(q[0], q[1], me);
    if (!been || pl.length < 5) return;
    out.push({ pl, w, order, ends });
    if (order >= levels || pl.length < 10) return;
    for (let i = rng.int(4, 14); i < pl.length - 4; i += Math.max(3, Math.round((gap * side * rng.range(0.5, 1.6)) / step / Math.max(0.15, branch)))) {
      if (!inside(...pl[i])) continue;
      follow(pl[i][0], pl[i][1], dir + rng.pick([-1, 1]) * rng.range(0.3, 0.95), gap * rng.range(0.5, order ? 1.1 : 2.2), w * rng.range(0.2, 0.5), order + 1, me);
    }
  };
  if (starts) for (const q of starts) follow(q.x, q.y, q.a, q.long, q.w, q.order ?? 0, 0);
  else {
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    for (let v = -far + gap * rng.range(0.15, 0.7); v < far; v += gap * rng.range(0.7, 1.5)) {
      const lean = (-v / far) * spread * 0.5;
      follow(W / 2 - c * far - s * v, H / 2 - s * far + c * v, angle + lean, far * 2.3, width * rng.range(0.5, 1.2), 0, 0);
    }
  }
  return out;
}

/** Årer med bredde blir lukkede bånd, tynne årer blir én strek. En tynnere åre stopper ved en bredere. */
function draw(o, list, { blobs = 0 } = {}) {
  const { rng, noise } = o;
  const got = { bands: [], lines: [], fine: [] };
  const taken = [];
  for (const { pl, w, order, ends } of [...list].sort((p, q) => p.order - q.order || q.w - p.w)) {
    const line = chaikin(simplify(pl, 0.12), 1);
    if (length(line) < 1.5) continue;
    const seed = rng.range(0, 99);
    const long = length(line);
    const wide = (t) => {
      const n = 0.5 + 0.5 * noise.simplex2(seed, (t * long) / 14);
      const body = blobs ? mix(0.55 + 0.6 * n, 0.12 + 2.6 * n ** 3.5, blobs) : 0.45 + 0.85 * n;
      return Math.max(0.12, w * body * (ends ? 1 : Math.min(1, (1 - t) * 5)) * (order ? Math.min(1, 0.4 + t * 6) : 1));
    };
    if (w > 0.7) {
      const ring = simplify(ribbon(resample(line, 0.8), wide).ring, 0.03);
      got.bands.push(...cutAway([ring], taken, 0.8));
      taken.push({ ring });
    } else (order < 2 && w > 0.18 ? got.lines : got.fine).push(...cutAway([line], taken, 0.8));
  }
  got.rings = taken.map((q) => q.ring);
  return got;
}

/** Kantet bit med ujevn kant. */
function chip(x, y, r, rng, long = 1, a = 0) {
  const n = rng.int(4, 7);
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const ring = Array.from({ length: n }, (_, i) => {
    const v = ((i + rng.range(-0.2, 0.2)) / n) * TAU;
    const [p, q] = [r * rng.range(0.82, 1) * long * Math.cos(v), (r * rng.range(0.82, 1) * Math.sin(v)) / long];
    return [x + p * c - q * s, y + p * s + q * c];
  });
  return [...ring, ring[0]];
}
/** Punkter uten overlapp: de store legges først. */
function scatter(W, H, sizes, air, rng) {
  const out = [];
  const big = Math.max(...sizes, 1);
  const near = new SpatialHash(big * 2);
  for (const r of [...sizes].sort((p, q) => q - p)) for (let k = 0; k < 14; k++) {
    const [x, y] = [rng.range(-r, W + r), rng.range(-r, H + r)];
    if (near.hasNear(x, y, r + big + air, (e) => Math.hypot(e.x - x, e.y - y) < r + e.item + air)) continue;
    near.insert(x, y, r);
    out.push([x, y, r]);
    break;
  }
  return out;
}
const roughen = (ring, noise, by, size, seed) => {
  const pts = resample(ring, Math.max(0.5, size * 0.3)).map(([x, y]) => [x + by * noise.simplex2(x / size + seed, y / size), y + by * noise.simplex2(x / size, y / size - seed)]);
  if (Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) > 1e-6) pts.push(pts[0]);
  return simplify(pts, 0.03);
};
const shrink = (poly, by) => {
  const m = poly.reduce(([a, b], q) => [a + q[0] / poly.length, b + q[1] / poly.length], [0, 0]);
  return poly.map((q) => { const d = Math.hypot(q[0] - m[0], q[1] - m[1]) || 1; const k = Math.max(0, 1 - by / d); return [m[0] + (q[0] - m[0]) * k, m[1] + (q[1] - m[1]) * k]; });
};

/** Hver type gir { bands, lines, fine, rings, pieces, solid }. pieces: biter og flekker. solid: ringer der bunnen ikke tegnes. */
const KINDS = {
  white: (o) => draw(o, net(o, { gap: 46 * o.size, width: o.width, jag: 0.45, soft: 0.45, levels: 3, spread: 0.7 })),
  blackGold: (o) => draw(o, net(o, { gap: 34 * o.size, width: o.width * 1.5, jag: 0.9, soft: 0.5, levels: 2, side: 0.42 }), { blobs: 1 }),
  florence(o) {
    // Årene ligger tett sammen i bunter, og bryter plutselig av
    const { W, H, size, rng } = o;
    const starts = [];
    const n = Math.max(2, Math.min(60, Math.round((W * H) / (2300 * size * size))));
    for (let i = 0; i < n; i++) {
      const [x, y] = [rng.range(-0.1, 1) * W, rng.range(-0.05, 1.05) * H];
      const a = o.angle + rng.range(-0.7, 0.7);
      const long = 55 * size * rng.range(0.6, 1.5);
      const many = rng.int(3, 7);
      for (let k = 0; k < many; k++) {
        const off = (k - many / 2) * size * rng.range(1.8, 4.2);
        const late = rng.range(-0.25, 0.25) * long;
        starts.push({ x: x + Math.cos(a) * late - Math.sin(a) * off, y: y + Math.sin(a) * late + Math.cos(a) * off, a, long: long * rng.range(0.6, 1), w: o.width * rng.range(0.15, 0.75), order: 0 });
      }
    }
    return draw(o, net(o, { gap: 26 * size, width: o.width, jag: 0.55, soft: 0.8, levels: 1, side: 1.1, starts }));
  },
  seaGreen(o) {
    // To sett med bølgende årer som møtes i et nett, som krusninger på havet
    const { W, H, size, rng } = o;
    const far = Math.hypot(W, H) / 2;
    const starts = [];
    for (const [k, gap] of [[0, 13], [1, 24]]) {
      const a = o.angle + (k ? 0.62 : 0);
      const [c, s] = [Math.cos(a), Math.sin(a)];
      for (let v = -far; v < far; v += gap * size * rng.range(0.6, 1.4)) starts.push({ x: W / 2 - c * far - s * v, y: H / 2 - s * far + c * v, a, long: far * 2.3, w: o.width * rng.range(k ? 0.2 : 0.35, k ? 0.5 : 1), order: k });
    }
    return draw(o, net(o, { gap: 19 * size, width: o.width, jag: 0.15, soft: 0.95, levels: 2, side: 2.2, starts, crossing: true }));
  },
  sienna(o) {
    // Avlange klumper med mørke årer rundt, og lysere partier med tynne årer
    const { W, H, size, width, angle, rng, noise } = o;
    const r = 21 * size;
    const pad = r * 2;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    const turn = ([x, y], k) => [x * c - k * y * s, k * x * s + y * c];
    const far = Math.hypot(W, H) / 2 + pad;
    const long = 1.75;
    const n = Math.round((4 * far * far) / long / (r * r));
    const pts = scatter(2 * far / long, 2 * far, Array(Math.min(4000, n)).fill(r * 0.42), 0, rng);
    const cells = pointCells(box(0, 0, (2 * far) / long, 2 * far).slice(0, 4), pts.map((q) => [q[0], q[1]]));
    const seed = rng.range(0, 300);
    const go = ([u, v]) => {
      const [x, y] = turn([(u * long - far), v - far], 1);
      const e = r * 0.26;
      return [x + W / 2 + e * noise.simplex2(x / r / 0.8 + seed, y / r / 0.8) + e * 0.22 * o.jag * noise.simplex2(x / r / 0.3, y / r / 0.3 + seed), y + H / 2 + e * noise.simplex2(x / r / 0.8, y / r / 0.8 - seed) + e * 0.22 * o.jag * noise.simplex2(x / r / 0.3 - seed, y / r / 0.3)];
    };
    const near = ([x, y]) => x > -r && y > -r && x < W + r && y < H + r;
    const seen = new Set();
    const list = [];
    const key = (q) => q.map((v) => v.toFixed(3)).join();
    const walk = (p, q) => resample([p, q], 0.9 / long).map(go);
    for (const cell of cells) {
      if (!cell.some((q) => near(go(q)))) continue;
      const dark = noise.simplex2(cell[0][0] / r / 2.4 + seed, cell[0][1] / r / 2.4) > -0.1;
      cell.forEach((q, i) => {
        const z = cell[(i + 1) % cell.length];
        const k = [key(q), key(z)].sort().join('|');
        if (seen.has(k)) return;
        seen.add(k);
        if (rng.random() < (dark ? 0.06 : 0.38)) return;
        const w = width * (dark ? rng.range(0.2, 0.95) : rng.range(0.08, 0.3));
        list.push({ pl: walk(q, z), w, order: w > width * 0.35 ? 0 : 1, ends: true });
      });
      const m = cell.reduce(([a, b], q) => [a + q[0] / cell.length, b + q[1] / cell.length], [0, 0]);
      const many = Math.round((dark ? 3 : 1.4) * o.branch * rng.range(0.6, 1.5));
      for (let k = 0; k < many; k++) {
        const i = rng.int(0, cell.length - 1);
        const z = cell[(i + 1) % cell.length];
        const t = rng.random();
        const from = [mix(cell[i][0], z[0], t), mix(cell[i][1], z[1], t)];
        const f = rng.range(0.6, 1.5);
        list.push({ pl: walk(from, [mix(from[0], m[0], f) + rng.range(-0.1, 0.1) * r, mix(from[1], m[1], f) + rng.range(-0.1, 0.1) * r]), w: 0.15, order: 2, ends: false });
      }
    }
    return draw(o, list);
  },
  breche(o) {
    // Bruddstykker i alle størrelser, med brede mørke årer mellom seg og hårfine årer på tvers
    const { W, H, size, rng, noise } = o;
    const pad = 14 * size;
    // Hele nettet bøyes litt, så sprekkene ikke blir lange rette streker
    const warp = ([x, y]) => [x + 6 * size * noise.simplex2(x / size / 42 + 7, y / size / 42), y + 6 * size * noise.simplex2(x / size / 42, y / size / 42 + 70)];
    const cells = splitCells(box(-pad, -pad, W + 2 * pad, H + 2 * pad).slice(0, 4), { size: 15 * size, uneven: 1.7, skew: 0.75, rng }).cells;
    const seed = rng.range(0, 300);
    const pieces = cells.flatMap(({ poly }) => {
      const wide = Math.sqrt(Math.abs(area(poly)));
      const q = shrink(poly, Math.min(wide * 0.3, o.width * rng.range(0.4, 1.3)));
      const ring = roughen(resample([...q, q[0]], 2).map(warp), noise, wide * 0.05 * (0.5 + o.jag), Math.max(2, wide * 0.35), seed);
      return Math.abs(area(ring)) > 1 ? [ring] : [];
    });
    const threads = net({ ...o, angle: o.angle + 0.9 }, { gap: 38 * size, width: 0.3, jag: 0.5, soft: 0.5, levels: 1 }).map((q) => ({ ...q, w: 0.15, order: 2 }));
    return { ...draw(o, threads), pieces, solid: pieces };
  },
  verde(o) {
    // Kantede biter, store og små om hverandre, i en mørk bunn med tynne årer
    const { W, H, size, rng, noise } = o;
    const sizes = Array.from({ length: Math.round((W * H) / (62 * size * size)) }, () => size * (0.9 + 11 * rng.random() ** 5));
    const pieces = scatter(W, H, sizes, 0.5 * size, rng).map(([x, y, r]) => roughen(chip(x, y, r, rng, rng.range(1, 1.3), o.angle + rng.range(-0.5, 0.5)), noise, r * 0.035, Math.max(1.5, r * 0.4), 9));
    const got = draw(o, net(o, { gap: 30 * size, width: o.width * 0.5, jag: 0.6, soft: 0.9, levels: 2, side: 0.7 }));
    const holes = pieces.map((ring) => ({ ring }));
    // Noen av de store bitene har egne sprekker
    const inner = pieces.filter((r) => Math.abs(area(r)) > 60 * size * size).flatMap((r) => { const k = rng.int(1, r.length - 2); const j = (k + (r.length >> 1)) % (r.length - 1); const m = [mix(r[k][0], r[j][0], 0.5) + rng.range(-1, 1) * size, mix(r[k][1], r[j][1], 0.5) + rng.range(-1, 1) * size]; return rng.bool(0.6 * Math.min(1, o.branch)) ? [chaikin([r[k], m, r[j]], 1)] : []; });
    return { bands: cutAway(got.bands, holes, 0.8), lines: cutAway(got.lines, holes, 0.8), fine: [...cutAway(got.fine, holes, 0.8), ...inner], rings: got.rings, pieces, solid: pieces };
  },
  porphyry(o) {
    // Små flekker sprutet fra penselen, i tre størrelser, og en smal lys åre
    const { W, H, size, rng } = o;
    const sizes = Array.from({ length: Math.min(5000, Math.round((W * H) / (11 * size * size))) }, () => size * rng.pick([0.4, 0.5, 0.75, 0.75, 1.3]) * rng.range(0.8, 1.2));
    const got = draw(o, net({ ...o, branch: o.branch * 0.5 }, { gap: Math.max(W, H) * 0.95, width: o.width * 0.9, jag: 0.4, soft: 0.35, levels: 1 }));
    const pieces = cutAway(scatter(W, H, sizes, 0.7 * size, rng).map(([x, y, r]) => chip(x, y, r, rng, rng.range(1, 1.35), rng.range(0, 3))), got.rings.map((ring) => ({ ring })), 0.5);
    return { ...got, pieces, solid: pieces.filter((r) => Math.abs(area(r)) > 1.2) };
  },
  feather(o) {
    // Drag med fjærfanen: streker som starter samlet, brer seg ut og bøyer av
    const { W, H, size, angle, rng, noise } = o;
    const r = 27 * size;
    const got = { bands: [], lines: [], fine: [], rings: [] };
    const taken = [];
    const touches = scatter(W, H, Array(Math.min(900, Math.round((7 * W * H) / (r * r)))).fill(r * 0.17), 0, rng);
    touches.forEach(([x, y]) => {
      const a = angle + 0.9 * noise.simplex2(x / r / 3.5, y / r / 3.5 + 40);
      const long = r * rng.range(0.8, 1.5);
      const open = r * rng.range(0.3, 0.6);
      const bend = rng.pick([-1, 1]) * rng.range(0.5, 1.3) * (0.5 + o.jag);
      const n = Math.max(3, Math.round((3 + 6 * Math.min(1.5, o.branch)) * rng.range(0.8, 1.2)));
      const lines = Array.from({ length: n }, (_, k) => {
        const off = k / (n - 1) - 0.5;
        const end = 1 - 0.35 * (2 * off) ** 2;
        return Array.from({ length: 13 }, (_, i) => {
          const u = (i / 12) * end;
          const across = open * (off * (0.12 + 0.88 * u ** 1.3)) + bend * r * 0.35 * u * u + 0.35 * noise.simplex2(k * 3 + x, i / 2.5);
          return [x + (u - 0.5) * long * Math.cos(a) - across * Math.sin(a), y + (u - 0.5) * long * Math.sin(a) + across * Math.cos(a)];
        });
      });
      const ring = [...lines[0], ...lines.slice(1, -1).map((l) => l.at(-1)), ...[...lines.at(-1)].reverse(), lines[0][0]];
      lines.forEach((l, k) => (k % 3 === 1 ? got.lines : got.fine).push(...cutAway([l], taken, 2)));
      taken.push({ ring });
    });
    got.rings = taken.map((q) => q.ring);
    return got;
  },
};
const area = (r) => r.reduce((s, [x, y], i) => s + x * r[(i + 1) % r.length][1] - y * r[(i + 1) % r.length][0], 0) / 2;

/**
 * Årer, biter og flekker i ett felt.
 * @param {object} o  W og H (mm), kind, size, width (bredde på årene), angle (rad), jag 0–1.5 (rykk), branch 0–1.5 (sideårer), rng, noise
 */
export function marbleField(o) {
  const size = Math.min(o.size, Math.max(0.3, Math.min(o.W, o.H) / 45)); // små felt får små mønstre
  return { pieces: [], solid: [], ...KINDS[o.kind]({ ...o, size, width: Math.min(o.width, o.width * 0.4 + size * o.width * 0.6) }) };
}

/** Sløret i bunnen: tynne, urolige linjer langs årene, i lag som kan legges tettere der det er mørkt. */
export function marbleVeil({ W, H, angle, size, line, layers, seed, noise }) {
  const r = 40 * Math.min(size, Math.max(0.3, Math.min(W, H) / 45));
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  // Penselen er dratt langs årene, så uroen er lang i den retningen og kort på tvers
  const at = (x, y) => {
    const [u, v] = [x * c + y * s, -x * s + y * c];
    return v + r * 0.3 * noise.simplex2(u / r / 1.8 + seed, v / r / 0.9) + r * 0.05 * noise.simplex2(u / r / 0.7, v / r / 0.3 + seed);
  };
  const [grid] = heightField({ x: 0, y: 0, w: W, h: H }, Math.max(0.5, Math.min(1.2, line * 0.6)), at);
  let [lo, hi] = [Infinity, -Infinity];
  for (const v of grid.data) [lo, hi] = [Math.min(lo, v), Math.max(hi, v)];
  const groups = Array.from({ length: layers }, () => []);
  for (let v = lo + line * 0.4; v < hi; v += line) groups.forEach((g, k) => g.push(...levelLines(grid, v + (k / layers) * line, 2)));
  return groups;
}
/** Hvor mørk bunnen er i et punkt, 0–1: skyer i lys marmor, nesten jevnt i mørk. */
export function marbleTone(kind, { W, H, amount, size, seed, noise, round = false }) {
  const g = GROUND[kind];
  const r = 34 * Math.min(size, Math.max(0.3, Math.min(W, H) / 45));
  const cloud = g > 1 ? 0.35 : 0.95;
  return (s, t) => {
    const n = noise.simplex2(s / r + seed + 60, t / r) + 0.4 * noise.simplex2(s / r / 0.4, t / r / 0.4 + seed);
    // En søyle er mørkest mot kantene
    const edge = round ? 0.55 * Math.abs((2 * s) / W - 1) ** 2.5 : 0;
    return Math.max(0, Math.min(1, amount * (g * (1 - cloud * 0.35 + cloud * n) + edge * 2)));
  };
}

/** Feltene på det som er malt: { ring, W, H, place, twin, second, round }. second: den andre marmoren. */
export function marbleLayout(kind, b, { count }) {
  const { x, y, w, h } = b;
  const n = Math.max(1, Math.round(count));
  const old = { sheet: 'sheet', slabs: 'boards', mirrored: 'mirrored', panels: 'door' }[kind];
  if (old) {
    const got = grainLayout(old, b, { count: n });
    return { fields: got.fields.map((f) => ({ ...f, second: f.frame })), edges: got.edges };
  }
  const [fields, edges] = [[], []];
  const put = (...a) => { const f = rect(...a); fields.push(f); edges.push(f.ring); };
  if (kind === 'blocks') {
    // Kvadermur: hver rekke er forskjøvet en halv stein
    const rows = n + 1;
    const tall = h / rows;
    const cols = Math.max(1, Math.round(w / (tall * 1.7)));
    const wide = w / cols;
    for (let j = 0; j < rows; j++) for (let i = 0; i <= (j % 2 ? cols : cols - 1); i++) {
      const [x0, x1] = [Math.max(0, i * wide - (j % 2 ? wide / 2 : 0)), Math.min(w, (i + 1) * wide - (j % 2 ? wide / 2 : 0))];
      put(x + x0, y + j * tall, x1 - x0, tall);
    }
  } else if (kind === 'tiles') {
    const cols = n + 1;
    const rows = Math.max(1, Math.round((h * cols) / w));
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) put(x + (i * w) / cols, y + (j * h) / rows, w / cols, h / rows, { second: (i + j) % 2 === 1 });
  } else if (kind === 'columns') {
    const each = w / n;
    const D = Math.min(each * 0.6, h * 0.24);
    for (let i = 0; i < n; i++) {
      const cx = x + (i + 0.5) * each;
      let top = y;
      /** Dreid del: half(u) er halve bredden for u fra 0 (øverst) til 1. */
      const turned = (tall, half, second = false) => {
        const from = top;
        const W = (Math.PI * D) / 2;
        const place = ([s, t]) => [cx + half(Math.max(0, Math.min(1, t / tall))) * Math.sin((Math.max(0, Math.min(1, s / W)) - 0.5) * Math.PI), from + t];
        const us = Array.from({ length: 25 }, (_, k) => k / 24);
        const ring = [...us.map((u) => [cx + half(u), from + u * tall]), ...us.reverse().map((u) => [cx - half(u), from + u * tall])];
        ring.push(ring[0]);
        const f = { ring, W, H: tall, place, second, round: true };
        fields.push(f);
        edges.push(ring);
        top += tall;
      };
      const block = (tall, wide) => { put(cx - wide / 2, top, wide, tall, { second: true }); top += tall; };
      const slim = 0.42 * D; // halve bredden øverst på skaftet
      block(D * 0.2, D * 1.45);
      turned(D * 0.26, (u) => mix(0.68 * D, slim, u ** 1.8));
      turned(D * 0.09, (u) => slim + D * 0.05 * Math.sin(Math.PI * u), true);
      const rest = y + h - top - D * 0.72;
      turned(rest, (u) => mix(slim, D / 2, 1 - (1 - u) ** 1.7));
      turned(D * 0.12, (u) => D / 2 + D * 0.06 * Math.sin(Math.PI * u), true);
      turned(D * 0.24, (u) => D * 0.58 + D * 0.1 * Math.sin(Math.PI * u));
      block(D * 0.36, D * 1.5);
    }
  } else {
    // Bordplate med innlagt stjerne: trekanter, ytterring og en rund midte
    const m = Math.max(5, n + 4);
    const [cx, cy, R] = [x + w / 2, y + h / 2, Math.min(w, h) / 2];
    const at = (r, a) => [cx + r * Math.cos(a - Math.PI / 2), cy + r * Math.sin(a - Math.PI / 2)];
    const arc = (r, a0, a1, k = 12) => Array.from({ length: k + 1 }, (_, i) => at(r, mix(a0, a1, i / k)));
    const add = (ring, mid, o = {}) => {
      const closed = [...ring, ring[0]];
      const [c, s] = [Math.cos(mid), Math.sin(mid)];
      // Lokale mål følger retningen ut fra midten, så hver del får sin egen vei på årene
      const local = closed.map(([p, q]) => [(p - cx) * c + (q - cy) * s, -(p - cx) * s + (q - cy) * c]);
      const [x0, x1, y0, y1] = [Math.min(...local.map((q) => q[0])), Math.max(...local.map((q) => q[0])), Math.min(...local.map((q) => q[1])), Math.max(...local.map((q) => q[1]))];
      fields.push({ ring: closed, W: x1 - x0, H: y1 - y0, place: ([p, q]) => [cx + (p + x0) * c - (q + y0) * s, cy + (p + x0) * s + (q + y0) * c], ...o });
      edges.push(closed);
    };
    const [r1, r2, r3] = [R * 0.8, R * 0.4, R * 0.2];
    for (let i = 0; i < m; i++) {
      const [a0, a1] = [(i / m) * TAU, ((i + 1) / m) * TAU];
      const mid = (a0 + a1) / 2;
      add([...arc(R, a0, a1), ...arc(r1, a1, a0)], mid, { second: true });
      add([...arc(r1, a0, a1), at(r2, mid)], mid);
      add([at(r1, a0), at(r2, a0 + Math.PI / m), ...arc(r3, a0 + Math.PI / m, a0 - Math.PI / m), at(r2, a0 - Math.PI / m)], a0, { second: true });
    }
    add(arc(r3, 0, TAU, 40).slice(0, -1), 0);
  }
  return { fields, edges: onceEach(edges) };
}
/** Motsetningen til hovedmarmoren, til ramme, sokkel og annenhver flis. */
export const otherMarble = (kind) => ({ white: 'verde', blackGold: 'white', florence: 'white', seaGreen: 'white', sienna: 'blackGold', breche: 'white', verde: 'white', porphyry: 'white', feather: 'porphyry' })[kind];
