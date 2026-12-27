// core/succulents.js
// Sukkulenter og kaktus. Bladrosettene bygges innenfra: hvert nytt blad står 137,5° fra det forrige, og de innerste
// ligger øverst. Ribbekaktusene er en kule med ribber i rommet, vortekaktusen har vorter i spiraler, og fikenkaktus og
// saguaro ses fra siden. Tallet på ribber og vinkelen er fra kildene i «Kreditering», resten er anslag. DOM-fri.

import { insideRings } from './fillEngine.js';
import { length } from './polyline.js';
import { makeScene, turner } from './surface3d.js';
import { boxOf } from './motifs.js';
import { cutAway } from './woodDetails.js';

const TAU = Math.PI * 2;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;

/**
 * Rosetter. leaves: antall blader, wide: bredden (del av lengden), shape: [hvor bladet er bredest, hvor brått det
 * smalner mot festet, hvor rund toppen er], tip: spissen, up: hvor bratt de innerste bladene står, last: hvor flatt de ytterste ligger.
 */
export const ROSETTES = {
  echeveria: { leaves: 34, wide: 0.52, shape: [0.72, 1.1, 0.5], tip: 0.07, up: 1.4, last: 0.2, inner: 0.55 },
  houseleek: { leaves: 72, wide: 0.36, shape: [0.66, 0.75, 0.8], tip: 0.05, up: 1.45, last: 0.1, inner: 0.5, hairs: true },
  aeonium: { leaves: 105, wide: 0.5, shape: [0.86, 1.5, 0.42], tip: 0, up: 1.25, last: 0, inner: 0.3, hairs: true },
  agave: { leaves: 38, wide: 0.24, shape: [0.45, 0.55, 1.15], tip: 0.09, up: 1.5, last: 0.12, inner: 0.7, teeth: true },
};
/** Kuleformede kaktuser. ribs: antall, deep: hvor dype furene er, tall: høyden, spines: torner i hver areole. */
export const GLOBES = {
  barrel: { ribs: 13, deep: 0.24, tall: 0.95, spines: 9 },
  star: { ribs: 8, deep: 0.3, tall: 0.62, spines: 0, flecks: true },
};
export const SUCCULENTS = ['echeveria', 'houseleek', 'aeonium', 'agave', 'barrel', 'star', 'nipple', 'pear', 'saguaro'];

const empty = () => ({ main: [], parts: [], spines: [], flowers: [], fine: [], cells: [] });
const shut = (pl) => [...pl, pl[0]];

/** Tar bort det som ligger under formene i covers. Bare former i nærheten prøves. */
function hide(lines, covers, shortest) {
  return lines.flatMap((pl) => {
    const [x0, y0, x1, y1] = boxOf([pl]);
    const near = covers.filter(({ box: b }) => b[0] < x1 && b[2] > x0 && b[1] < y1 && b[3] > y0);
    return near.length ? cutAway([pl], near, shortest) : [pl];
  });
}
const cover = (ring) => ({ ring, box: boxOf([ring]) });

/** En liten blomst sett ovenfra, med kronblader rundt en midte. */
function flower(x, y, r, { level, rng }) {
  const n = 11;
  const a0 = rng.range(0, TAU);
  const ring = [];
  const lines = [];
  for (let k = 0; k < n; k++) {
    const a = a0 + (k / n) * TAU;
    const long = r * rng.range(0.88, 1.05);
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const b = a + (t - 0.5) * (TAU / n) * 0.96;
      ring.push([x + Math.cos(b) * mix(r * 0.52, long, Math.sin(Math.PI * t) ** 0.6), y + Math.sin(b) * mix(r * 0.52, long, Math.sin(Math.PI * t) ** 0.6)]);
    }
    if (level > 2) lines.push([[x + Math.cos(a) * r * 0.36, y + Math.sin(a) * r * 0.36], [x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78]]);
  }
  lines.push(shut(Array.from({ length: 16 }, (_, i) => [x + Math.cos((i / 16) * TAU) * r * 0.26, y + Math.sin((i / 16) * TAU) * r * 0.26])));
  return { ring: shut(ring), lines };
}

/** Ett blad i egne mål: [langs, på tvers], fra festet og rundt. */
function leafShape(o, { fat, bumps, n = 22 }) {
  const [peak, slim, round] = o.shape;
  const half = (t) => {
    const w = t < peak ? Math.sin((Math.PI / 2) * (0.16 + 0.84 * (t / peak))) ** slim : Math.max(0, 1 - ((t - peak) / (1 - peak)) ** (round < 0.7 ? 2.1 : 1.6)) ** round;
    return (o.wide / 2) * fat * w;
  };
  const end = o.tip ? 0.975 : 1; // en spiss begynner før toppen er helt rund
  const right = Array.from({ length: n + 1 }, (_, i) => { const t = end * Math.sin((Math.PI / 2) * (i / n)) ** 0.9; return [t, half(t) * (1 + bumps(t, 1))]; });
  const left = right.map(([t]) => [t, -half(t) * (1 + bumps(t, -1))]).reverse();
  // Spissen stikker litt ut
  const tip = o.tip ? [[1, half(0.975) * 0.4], [1 + o.tip, 0], [1, -half(0.975) * 0.4]] : [];
  return { half, ring: [...right, ...tip, ...left] };
}

function rosette(kind, { mm, level, tilt, natural, size, swirl, flowers, rng, noise }) {
  const o = ROSETTES[kind];
  const out = empty();
  const n = Math.max(8, Math.round(o.leaves * size));
  const covers = [];
  const a0 = rng.range(0, TAU);
  const [ct, st] = [Math.cos(tilt), Math.sin(tilt)];
  const R = mm / 2;
  const list = Array.from({ length: n }, (_, i) => {
    const u = i / (n - 1); // 0 innerst, 1 ytterst
    const r = (k) => natural * rng.range(-k, k);
    return { i, u, a: a0 + i * GOLDEN * (1 + 0) + r(0.16), long: R * mix(o.inner, 1, Math.sqrt(u)) * (1 + r(0.14)), rise: mix(o.up, o.last, u ** 0.6) + r(0.1), fat: (1 + 0.25 * (1 - u)) * (1 + r(0.16)), bend: r(0.2) + swirl * 1.1, seed: rng.range(0, 99) };
  });
  // Innerst først: det som er tegnet, dekker de neste
  for (const q of list) {
    const bumps = (t, s) => natural * 0.1 * noise.simplex2(q.seed + s * 7, t * 2.6);
    const { ring, half } = leafShape(o, { fat: q.fat, bumps });
    const thin = mix(0.62, 1, Math.min(1, q.u * 5)); // de innerste er små og foldet
    const put = ([t, w0]) => {
      const w = w0 * thin;
      // Bladet løfter seg fra midten, og spissen bøyer seg litt opp
      const up = q.rise + 0.35 * t * (1 - q.u * 0.5);
      const run = t * q.long * Math.max(0.3, Math.cos(up));
      const z = t * q.long * Math.sin(up) - 0.35 * Math.abs(w) * q.long;
      const b = q.a + (q.bend * run) / R;
      const [x, y] = [Math.cos(b) * run - Math.sin(b) * w * q.long, Math.sin(b) * run + Math.cos(b) * w * q.long];
      return [x, y * ct - z * st];
    };
    const line = (list2) => list2.map(put);
    const rim = shut(line(ring));
    const see = (l) => hide(l, covers, 0.25);
    const seen = see([rim]);
    if (!seen.length || seen.reduce((s, pl) => s + length(pl), 0) < length(rim) * 0.04) { covers.push(cover(rim)); continue; }
    out.main.push(...seen);
    out.cells.push([rim, ...covers.filter((c) => c.box[0] < Math.max(...rim.map((e) => e[0])) && c.box[2] > Math.min(...rim.map((e) => e[0]))).map((c) => c.ring)]);
    const side = (f, t0, t1, m = 14) => Array.from({ length: m + 1 }, (_, i) => { const t = mix(t0, t1, i / m); return [t, half(t) * f]; });
    if (level > 1) out.parts.push(...see(kind === 'agave' ? [line(side(0.3, 0.1, 0.9)), line(side(-0.3, 0.1, 0.9))] : [line(side(0, 0.35, 0.97))]));
    if (level > 2) {
      if (o.teeth) for (let t = 0.16; t < 0.95; t += 3.2 / q.long) for (const s of [1, -1]) {
        const w = half(t) * s;
        out.spines.push(...see([line([[t - 0.012, w], [t + 0.012, w + (s * 1.5) / q.long], [t + 0.016, w]])]));
      }
      else out.fine.push(...see([line([...side(0.8, 0.45, 0.93), ...side(-0.8, 0.45, 0.93).reverse()])]));
      if (o.hairs && level > 3) for (let t = 0.3; t < 0.98; t += 1.3 / q.long) for (const s of [1, -1]) {
        const w = half(t) * s;
        out.spines.push(...see([line([[t, w], [t + 0.7 / q.long, w + (s * 1.1) / q.long]])]));
      }
    }
    if (level > 3) for (const f of [-0.6, -0.4, -0.2, 0.2, 0.4, 0.6]) out.fine.push(...see([line(side(f, 0.5 + Math.abs(f) * 0.3, 0.97 - Math.abs(f) * 0.12))]));
    covers.push(cover(rim));
  }
  if (flowers > 0) {
    const all = [];
    for (let k = 0; k < Math.round(1 + flowers * 9); k++) {
      const [a, d] = [k * GOLDEN, R * 0.1 * Math.sqrt(k)];
      all.push(flower(Math.cos(a) * d, Math.sin(a) * d * ct - R * 0.75 * st, R * 0.09, { level, rng }));
    }
    addFlowers(out, all);
  }
  return out;
}

/** Blomstene ligger øverst og dekker det som er under. */
function addFlowers(out, all) {
  const done = [];
  for (const f of all) {
    out.flowers.push(...hide([f.ring, ...f.lines], done, 0.2));
    done.push(cover(f.ring));
  }
  for (const key of ['main', 'parts', 'spines', 'fine']) out[key] = hide(out[key], done, 0.2);
  out.cells = out.cells.map((c) => [...c, ...all.map((f) => f.ring)]);
}

/** Torner fra ett punkt: en stjerne rundt, og én lengre i midten. */
function spikes([x, y], [dx, dy], long, n, { rng }) {
  const a0 = rng.range(0, TAU);
  const out = Array.from({ length: n }, (_, k) => {
    const a = a0 + (k / n) * TAU + rng.range(-0.2, 0.2);
    const l = long * rng.range(0.75, 1.1);
    return [[x, y], [x + Math.cos(a) * l + dx * long * 0.35, y + Math.sin(a) * l + dy * long * 0.35]];
  });
  return out;
}

/** Ribbekaktus: en kule med ribber, dreid i rommet. */
function globe(kind, { mm, level, tilt, natural, ribs, swirl, flowers, spineMm, rng, noise }) {
  const o = GLOBES[kind];
  const n = ribs || o.ribs;
  const R = mm / 2;
  const seed = rng.range(0, 99);
  const turn = turner(-tilt, 0, 0);
  const off = rng.range(0, TAU);
  const own = Array.from({ length: n }, () => 1 + natural * rng.range(-0.09, 0.09));
  // u: fra toppen og ned. v: rundt. Ribben er rund ytterst og furen er spiss.
  const at = (u, v) => {
    const phi = u * Math.PI * 0.93;
    const th = v * TAU + swirl * 2.4 * u + natural * 0.05 * noise.simplex2(seed + Math.cos(v * TAU), Math.sin(v * TAU) + u * 2);
    const c = Math.abs(Math.cos(((v % 1) * n * TAU) / 2));
    const k = Math.floor((((v * n + 0.5) % n) + n) % n);
    const deep = o.deep * Math.sin(phi) ** 0.8 * (13 / Math.max(8, n)) ** 0.5;
    const r = R * (1 - deep * (1 - c ** 0.75)) * mix(own[k], 1, 1 - c) * (1 - 0.07 * Math.exp(-((u / 0.09) ** 2)));
    return turn([Math.cos(th + off) * Math.sin(phi) * r, -Math.cos(phi) * r * o.tall, Math.sin(th + off) * Math.sin(phi) * r]);
  };
  const scene = makeScene([{ point: at, nu: 90, nv: n * 14, wrap: true }], { px: 700 });
  const out = empty();
  const meridian = (v, u0 = 0.004, u1 = 1, m = 110) => Array.from({ length: m + 1 }, (_, i) => at(mix(u0, u1, i / m), v));
  out.main.push(...scene.silhouette(0));
  const grooves = Array.from({ length: n }, (_, k) => scene.show(meridian((k + 0.5) / n, 0.03), { more: 0.5 }));
  out.main.push(...grooves.flat());
  // Hver synlig ribbe er et felt mellom to furer
  for (let k = 0; k < n; k++) {
    const [a, b] = [grooves[k][0], grooves[(k + 1) % n][0]];
    if (a && b && a.length > 25 && b.length > 25) {
      const top = scene.show(meridian((k + 1) / n, 0.03))[0];
      const end = top ? [top.at(-1)] : [];
      out.cells.push([shut([...a, ...end, ...[...b].reverse()])]);
    }
  }
  if (level > 1 && !o.flecks) for (let k = 0; k < n; k++) out.parts.push(...scene.show(meridian(k / n, 0.02), { more: 0.5 }));
  if (level > 3) for (let k = 0; k < n; k++) for (const w of [-0.3, -0.16, 0.16, 0.3]) out.fine.push(...scene.show(meridian((k + w) / n, 0.12), { more: 0.4 }));
  const mid = at(0.001, 0);
  const space = clamp((spineMm * 1.35) / (R * 2.6), 0.022, 0.12);
  if (level > 1) for (let k = 0; k < n; k++) for (let u = 0.05 + (k % 2) * space * 0.3; u < 0.97; u += space * (1 + natural * rng.range(-0.15, 0.15))) {
    const p = at(u, k / n);
    if (!scene.visible(p, 0.6)) continue;
    if (o.flecks) {
      out.spines.push(shut(Array.from({ length: 10 }, (_, i) => [p[0] + Math.cos((i / 10) * TAU) * spineMm * 0.17, p[1] + Math.sin((i / 10) * TAU) * spineMm * 0.17])));
      continue;
    }
    const l = Math.hypot(p[0] - mid[0], p[1] - mid[1]) || 1;
    const long = spineMm * mix(0.45, 1, Math.min(1, u * 5));
    out.spines.push(...spikes(p, [(p[0] - mid[0]) / l, (p[1] - mid[1]) / l], long, level > 2 ? o.spines : 4, { rng }));
  }
  if (o.flecks && level > 2) for (let i = 0; i < 500 * (level - 2); i++) {
    // Stjernekaktusen har små, lyse fnugg over hele overflaten
    const [u, v] = [rng.range(0.08, 0.95), rng.random()];
    const p = at(u, v);
    if (scene.visible(p, 0.3)) out.fine.push([[p[0], p[1]], [p[0] + 0.35, p[1] + 0.12]]);
  }
  if (flowers > 0) {
    const m = Math.max(1, Math.round(flowers * 9));
    addFlowers(out, Array.from({ length: m }, (_, k) => { const p = at(m === 1 ? 0.01 : 0.12, k / m); return flower(p[0], p[1], R * (m === 1 ? 0.24 : 0.15), { level, rng }); }));
  }
  return out;
}

/** Vortekaktus: vorter i spiraler over en kule. De nærmeste dekker dem bak. */
function nipple({ mm, level, tilt, natural, size, swirl, flowers, spineMm, rng }) {
  const out = empty();
  const R = mm / 2;
  const n = Math.round(230 * size);
  const turn = turner(-tilt, 0, 0);
  const a0 = rng.range(0, TAU);
  const deep = 2.35; // hvor langt ned kula har vorter
  const wart = R * Math.sqrt(((1 - Math.cos(deep)) * 2) / n) * 0.78;
  const list = [];
  for (let i = 0; i < n; i++) {
    const phi = Math.acos(1 - ((i + 0.5) / n) * (1 - Math.cos(deep)));
    const th = a0 + i * (GOLDEN + swirl * 0.012);
    const j = natural * rng.range(-0.02, 0.02);
    const dir = turn([Math.cos(th) * Math.sin(phi + j), -Math.cos(phi + j), Math.sin(th) * Math.sin(phi + j)]);
    if (dir[2] < -0.42) continue;
    list.push({ dir, r: wart * mix(0.62, 1, Math.min(1, phi * 1.4)) * (1 + natural * rng.range(-0.1, 0.1)), phi, i });
  }
  // Nærmest den som ser, ligger øverst
  list.sort((a, b) => b.dir[2] - a.dir[2]);
  const covers = [];
  const tops = [];
  for (const { dir: [x, y, z], r, phi } of list) {
    // Vorten er en kjegle som peker ut fra kula: foten og den runde toppen
    const flat = Math.hypot(x, y) || 1e-6;
    const [ux, uy] = [x / flat, y / flat];
    const high = r * 1.25;
    const ring = shut(Array.from({ length: 26 }, (_, i) => {
      const a = (i / 26) * TAU;
      const [p, q] = [Math.cos(a), Math.sin(a)];
      // Halvsirkel innerst (foten, sammentrykt mot kanten av kula), og en smalere topp ytterst
      const along = p > 0 ? p * mix(r * 0.95, high, flat) : p * r * mix(0.95, 0.5, flat);
      const across = q * r * (p > 0 ? 1 - 0.22 * p * flat : 1);
      return [x * R + ux * along - uy * across, y * R + uy * along + ux * across];
    }));
    const see = hide([ring], covers, 0.3);
    if (see.length && see.reduce((s, pl) => s + length(pl), 0) > r * 0.6) {
      out.main.push(...see);
      out.cells.push([ring, ...covers.filter((c) => Math.hypot(c.at[0] - x * R, c.at[1] - y * R) < r * 4).map((c) => c.ring)]);
      const tip = [x * R + ux * high * 0.62 * flat, y * R + uy * high * 0.62 * flat];
      if (!covers.some((c) => Math.hypot(c.at[0] - tip[0], c.at[1] - tip[1]) < r * 3 && insideRings([c.ring], ...tip))) tops.push({ tip, u: [ux * flat, uy * flat], r, phi });
      if (level > 3) out.fine.push(...hide([-0.5, 0, 0.5].map((q) => [[x * R - uy * r * q, y * R + ux * r * q], [x * R + ux * r * 0.5 * flat - uy * r * q * 0.7, y * R + uy * r * 0.5 * flat + ux * r * q * 0.7]]), covers, 0.2));
    }
    covers.push({ ...cover(ring), at: [x * R, y * R] });
  }
  if (level > 1) for (const t of tops) out.spines.push(...spikes(t.tip, t.u, Math.min(spineMm, t.r * 1.5), level > 2 ? 10 : 5, { rng }));
  if (level > 2) for (const t of tops) out.parts.push(shut(Array.from({ length: 10 }, (_, i) => [t.tip[0] + Math.cos((i / 10) * TAU) * t.r * 0.16, t.tip[1] + Math.sin((i / 10) * TAU) * t.r * 0.16])));
  if (flowers > 0) {
    // Blomstene står i en krans rundt toppen
    const m = Math.round(4 + flowers * 16);
    addFlowers(out, Array.from({ length: m }, (_, k) => {
      const [phi, th] = [0.52, (k / m) * TAU];
      const p = turn([Math.cos(th) * Math.sin(phi), -Math.cos(phi), Math.sin(th) * Math.sin(phi)]);
      return p[2] > -0.1 ? flower(p[0] * R, p[1] * R, R * 0.115, { level, rng }) : null;
    }).filter(Boolean));
  }
  return out;
}

/** Setter sammen flate deler som ligger foran og bak hverandre. parts: bakerst først, { ring, lines: { navn: linjer } }. */
function stack(parts) {
  const out = empty();
  const covers = [];
  for (const q of [...parts].reverse()) {
    out.main.push(...hide([q.ring], covers, 0.3));
    out.cells.push([q.ring, ...covers.map((c) => c.ring)]);
    for (const [key, list] of Object.entries(q.lines)) out[key].push(...hide(list, covers, 0.2));
    covers.push(cover(q.ring));
  }
  return out;
}

/** Fikenkaktus: flate ledd som vokser ut fra kanten av hverandre. */
function pear({ mm, level, natural, size, swirl, flowers, spineMm, rng, noise }) {
  const pads = [];
  const L = mm * 0.36;
  const grow = (x, y, dir, long, depth) => {
    const seed = rng.range(0, 99);
    const fat = 0.36 * (1 + natural * rng.range(-0.16, 0.16));
    const put = ([t, w]) => [x + (Math.cos(dir) * t - Math.sin(dir) * w) * long, y + (Math.sin(dir) * t + Math.cos(dir) * w) * long];
    const half = (t) => fat * Math.sin(Math.PI * clamp(t, 0, 1) ** 1.18) ** 0.62;
    const edge = (s) => Array.from({ length: 31 }, (_, i) => { const t = 0.5 - 0.5 * Math.cos((Math.PI * i) / 30); return [t - swirl * 0.2 * Math.max(0, 1 - Math.abs(half(t)) / (fat * 0.75)) * (t > 0.6 ? 1 : 0), s * (half(t) + 0.02 * natural * noise.simplex2(seed + s, t * 3)) + 0.03 * natural * Math.sin(t * 3 + seed)]; });
    const ring = shut([...edge(1), ...edge(-1).reverse().slice(1, -1)].map(put));
    const lines = { spines: [], fine: [], parts: [], flowers: [] };
    // Areolene sitter i skrå rekker
    const gap = Math.max(0.075, (spineMm * 1.5) / long);
    if (level > 1) for (let j = 0, t = gap * 0.6; t < 0.98; t += gap * 0.62, j++) for (let w = (j % 2 ? 0.5 : 0) * gap - Math.ceil(fat / gap) * gap; w < fat; w += gap) {
      if (Math.abs(w) > half(t) - gap * 0.22) continue;
      const p = put([t + 0.12 * gap * Math.cos(w * 9), w]);
      lines.parts.push(shut(Array.from({ length: 8 }, (_, i) => [p[0] + Math.cos((i / 8) * TAU) * spineMm * 0.09, p[1] + Math.sin((i / 8) * TAU) * spineMm * 0.09])));
      if (level > 2) for (let k = 0; k < (level > 3 ? 4 : 2); k++) {
        const a = Math.PI / 2 + rng.range(-1.1, 1.1) + (k % 2 ? 0 : -0.3);
        lines.spines.push([p, [p[0] + Math.cos(a) * spineMm * rng.range(0.6, 1), p[1] + Math.sin(a) * spineMm * rng.range(0.6, 1)]]);
      }
    }
    if (level > 2) lines.fine.push([...edge(1).slice(8, 24), ...[]].map(([t, w]) => put([t, w - 0.035])));
    const pad = { ring, lines, order: depth + rng.random() * 0.8 };
    pads.push(pad);
    const last = depth >= 2 + Math.round(size) || long < mm * 0.09;
    const kids = last ? 0 : depth === 0 ? 2 + (rng.random() < 0.6 * size ? 1 : 0) : rng.random() < 0.5 + 0.25 * size ? (rng.random() < 0.55 ? 2 : 1) : 0;
    for (let k = 0; k < kids; k++) {
      const s = kids === 1 ? rng.range(-0.5, 0.5) : -1 + (2 * k) / (kids - 1) + rng.range(-0.14, 0.14);
      const t = 0.95 - 0.2 * s * s;
      const from = put([t, half(t) * clamp(s, -1, 1) * 0.93]);
      grow(from[0], from[1], mix(dir, -Math.PI / 2, 0.45) + s * 0.72, long * rng.range(0.68, 0.88), depth + 1);
    }
    // Blomster og frukter langs den øverste kanten
    if (!kids && flowers > 0) for (let k = 0; k < Math.round(flowers * 6); k++) {
      const s = ((k + 0.5) / Math.round(flowers * 6)) * 2 - 1;
      const t = 0.965 - 0.17 * s * s;
      const [p, q] = [put([t, half(t) * s]), put([t + 0.17 - 0.05 * s * s, half(t) * s * 1.28])];
      const [ux, uy] = [q[0] - p[0], q[1] - p[1]];
      const w = 0.3;
      const fruit = Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * TAU; const e = 0.5 - 0.5 * Math.cos(a); return [p[0] + ux * e - uy * Math.sin(a) * w, p[1] + uy * e + ux * Math.sin(a) * w]; });
      pads.push({ ring: shut(fruit), lines: { flowers: [[-0.5, 0, 0.5].map((f) => [q[0] - uy * f * 0.42, q[1] + ux * f * 0.42 + 0])] }, order: pad.order + 0.01 });
    }
  };
  grow(0, 0, -Math.PI / 2 + natural * rng.range(-0.12, 0.12), L, 0);
  return stack(pads.sort((a, b) => a.order - b.order));
}

/** Saguaro: en ribbet søyle med armer som bøyer seg oppover. */
function saguaro({ mm, level, natural, size, ribs, swirl, flowers, spineMm, rng, noise }) {
  const H = mm;
  const W = H * 0.15;
  const n = Math.max(3, Math.round((ribs || 14) / 2)); // de som synes fra denne siden
  const tube = (path, w0, order) => {
    const run = [0];
    for (let i = 1; i < path.length; i++) run.push(run[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    const all = run.at(-1);
    const seed = rng.range(0, 99);
    const wide = (d) => {
      const top = clamp((all - d) / (w0 * 0.75), 0, 1);
      return (w0 / 2) * Math.sqrt(1 - (1 - top) ** 2) * (1 - 0.2 * Math.max(0, 1 - d / (all * 0.35))) * (1 + 0.05 * natural * noise.simplex2(seed, d / w0));
    };
    const line = (f, from = 0) => path.map(([x, y], i) => {
      const [a, b] = [path[Math.max(0, i - 1)], path[Math.min(path.length - 1, i + 1)]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const w = wide(run[i]) * f;
      return [x - ((b[1] - a[1]) / l) * w, y + ((b[0] - a[0]) / l) * w];
    }).filter((_, i) => run[i] >= from);
    const ring = shut([...line(1), ...line(-1).reverse()]);
    const lines = { parts: [], spines: [], fine: [], flowers: [] };
    for (let k = 1; k < n; k++) {
      const f = Math.sin(-Math.PI / 2 + (Math.PI * k) / n);
      if (level > 1) lines.parts.push(line(f, (k % 2) * w0 * 0.12));
    }
    // Tornene sitter på ryggen av hver ribbe, midt mellom furene
    if (level > 2) for (let k = 0; k < n; k++) {
      const f = Math.sin(-Math.PI / 2 + (Math.PI * (k + 0.5)) / n);
      const crest = line(f);
      if (level > 3) lines.fine.push(crest);
      let next = spineMm * rng.range(0.4, 1.2);
      crest.forEach((p, i) => {
        if (run[i] < next || run[i] > all - w0 * 0.08) return;
        next = run[i] + spineMm * 1.25;
        for (const a of [-0.6, 0.6, -2.5, 2.5]) lines.spines.push([p, [p[0] + Math.sin(a) * spineMm * 0.45 + f * spineMm * 0.15, p[1] - Math.cos(a) * spineMm * 0.45]]);
      });
    }
    return { ring, lines, order, tip: path.at(-1), w: w0 };
  };
  const path = (pts, m = 26) => {
    const out = [];
    for (let i = 0; i + 1 < pts.length; i++) {
      const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
      for (let k = i ? 1 : 0; k <= m; k++) { const t = k / m; out.push([0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3))); }
    }
    return out;
  };
  const sway = natural * H * 0.012;
  const parts = [tube(path([[0, 0], [sway, -H * 0.35], [-sway, -H * 0.7], [0, -H]], 34), W, 0)];
  const arms = Math.round(3 * size);
  let s = rng.random() < 0.5 ? 1 : -1;
  for (let k = 0; k < arms; k++, s = -s) {
    const y = -H * (0.34 + (0.3 * (k + rng.range(0, 0.6))) / Math.max(1, arms));
    const out = W * (1.25 + 0.75 * (Math.floor(k / 2)) + rng.range(0, 0.4));
    const top = Math.max(-H * 0.96, y - H * rng.range(0.2, 0.42));
    const w = W * rng.range(0.62, 0.78);
    const pts = [[s * W * 0.2, y], [s * out * 0.72, y + W * 0.12], [s * out, y - W * 0.75], [s * out * 1.02, mix(y, top, 0.7)], [s * out, top]];
    if (swirl > 0) {
      // Fantasi: armen ruller seg sammen
      const r = W * 0.75 * swirl;
      for (let i = 1; i <= 7; i++) { const a = (i / 7) * Math.PI * 1.7 * swirl; pts.push([s * (out - r * (1 - Math.cos(a)) * (1 - i * 0.05)), top - r * Math.sin(a) * (1 - i * 0.05)]); }
    }
    parts.push(tube(path(pts, 14), w, -1 - k));
  }
  parts.sort((a, b) => a.order - b.order);
  const out = stack(parts);
  if (flowers > 0) addFlowers(out, parts.flatMap((q) => Array.from({ length: Math.round(1 + flowers * 5) }, (_, k, l) => { const f = l.length > 1 ? (k / (l.length - 1)) * 2 - 1 : 0; return flower(q.tip[0] + f * q.w * 0.42, q.tip[1] + f * f * q.w * 0.3, q.w * 0.2, { level, rng }); })));
  return out;
}

/**
 * Én plante. Høyden på arket er omtrent mm.
 * @param {object} q  mm, level 1–4, tilt (0 = rett ovenfra for rosetter, radianer), natural 0–1, size (hvor mange blader, ledd
 *   eller armer, 1 = vanlig), ribs (0 = som hos arten), swirl 0–1 (fantasi), flowers 0–1, spineMm, rng, noise
 */
export function succulent(kind, q) {
  if (ROSETTES[kind]) return rosette(kind, q);
  // Kulene ses rett ovenfra når tilt er 0
  const ball = { ...q, tilt: Math.PI / 2 - q.tilt };
  if (GLOBES[kind]) return globe(kind, ball);
  if (kind === 'nipple') return nipple(ball);
  return kind === 'pear' ? pear(q) : saguaro(q);
}
