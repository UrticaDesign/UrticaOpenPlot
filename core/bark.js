// core/bark.js
// Bark sett rett på stammen. Fire måter å sprekke på: ribber som fletter seg i hverandre (eik, ask), plater og skjell
// (furu, gran), flak som faller av (platan), og glatt bark med korkporer på tvers (bjørk, kirsebær, bøk).
// Fakta: se «Kreditering». Mål og antall er anslag. DOM-fri.

import { centroid, closed, inset } from './convex.js';
import { pointCells } from './crackNet.js';
import { heightField, levelRings } from './heightField.js';
import { boxOf } from './motifs.js';
import { length, simplify } from './polyline.js';
import { roundRing } from './shapes.js';
import { cutAway } from './woodDetails.js';
import { divide } from './woodFiction.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
export const BARKS = ['oak', 'ash', 'pine', 'spruce', 'plane', 'birch', 'cherry', 'beech'];

/**
 * @param {object} b  flaten i mm
 * @param {object} o  kind, size (bredden på ribber, plater eller flekker, mm), deep 0–1 (hvor brede sprekkene er), fine (avstand
 *   mellom de fine linjene, mm), marks 0–1 (korkporer, arr og gamle greiner), level 1–4, natural 0–1, fantasy 0–1, rng, noise
 * @returns {{ main, parts, dark, fine: polylines, cells: [[ring, ...hull]], plates: [ring] }}
 */
export function bark(b, o) {
  const out = { main: [], parts: [], dark: [], fine: [], cells: [], plates: [] };
  ({ oak: ridges, ash: ridges, pine: plates, spruce: plates, plane: flakes, birch: smooth, cherry: smooth, beech: smooth })[o.kind](out, b, o);
  return out;
}

/** Flytter punkter jevnt, så rette mønstre blir levende. */
const swayer = (noise, seed, amp, scale) => ([x, y]) => [x + amp * (noise.simplex2(x / scale + seed, y / scale / 1.8) + 0.3 * noise.simplex2((x / scale) * 3 + seed, (y / scale) * 1.7 + 40)), y + amp * 0.7 * noise.simplex2(x / scale + seed + 80, y / scale / 1.8 - 30)];

/** Streker på tvers eller på skrå inne i en ring, som skygge. */
function hatch(ring, gap, slope, wob, rng) {
  const [x0, y0, x1, y1] = boxOf([ring]);
  const out = [];
  for (let c = y0 - Math.abs(slope) * (x1 - x0) + gap * 0.5; c < y1 + Math.abs(slope) * (x1 - x0); c += gap * (1 + wob * rng.range(-0.3, 0.3))) {
    const xs = [];
    for (let i = 1; i < ring.length; i++) {
      const [p, q] = [ring[i - 1], ring[i]];
      const [f, g] = [p[1] - c - slope * (p[0] - x0), q[1] - c - slope * (q[0] - x0)];
      if (f > 0 !== g > 0) { const t = f / (f - g); xs.push([mix(p[0], q[0], t), mix(p[1], q[1], t)]); }
    }
    xs.sort((p, q) => p[0] - q[0]);
    for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1][0] - xs[i][0] > 0.35) out.push([xs[i], xs[i + 1]]);
  }
  return out;
}

/** Eik og ask: loddrette ribber som svinger mot naboen på hver side etter tur, så sprekkene mellom dem blir spisse felt. */
function ridges(out, b, { kind, size, deep, fine, level, natural, fantasy, rng, noise }) {
  const ash = kind === 'ash';
  const seed = rng.range(0, 99);
  const w = size;
  const L = size * (ash ? 5.2 : 9) * (1 - 0.35 * fantasy);
  const amp = w * (ash ? 0.36 : 0.3) * (1 + fantasy * 0.5);
  const half = w * (0.5 - 0.3 * deep);
  const pad = w * 2;
  const n = Math.ceil((b.w + pad * 2) / w) + 1;
  const step = 0.9;
  const m = Math.ceil((b.h + pad * 2) / step);
  const y = (i) => b.y - pad + i * step;
  const irregular = natural * (ash ? 0.8 : 1.5);
  const center = (k, i) => {
    const t = y(i) / L;
    const phase = irregular * 1.5 * noise.simplex2(seed + k * 0.9, t * 0.7);
    return b.x - pad + k * w + amp * Math.sin(TAU * t + k * Math.PI + phase) * (1 + irregular * 0.35 * noise.simplex2(seed + k * 2.3 + 50, t * 1.6));
  };
  const C = Array.from({ length: n + 1 }, (_, k) => Array.from({ length: m + 1 }, (_, i) => center(k, i)));
  const sway = swayer(noise, seed, w * (0.12 + 0.3 * natural + 0.6 * fantasy), w * 5);
  const rough = (x, yy) => natural * w * 0.055 * noise.simplex2(x / w * 3 + seed, yy / w * 1.6);
  // Kantene på hver ribbe. Der to ribber møtes, deler de samme kant.
  const right = (k, i) => { const [p, q] = [C[k][i], C[k + 1][i]]; const e = p + half; const mid = (p + q) / 2; return e < mid ? e + rough(e, y(i)) * clamp((mid - e) / (w * 0.1), 0, 1) : mid; };
  const left = (k, i) => { const [p, q] = [C[k - 1][i], C[k][i]]; const e = q - half; const mid = (p + q) / 2; return e > mid ? e + rough(e + 77, y(i)) * clamp((e - mid) / (w * 0.1), 0, 1) : mid; };
  const gapAt = (k, i) => left(k + 1, i) - right(k, i);
  const smoothLine = (pl) => simplify(pl.map(sway), 0.03);
  for (let k = 1; k + 1 < n; k++) {
    // Sprekkene mellom ribbe k og neste
    let from = -1;
    for (let i = 0; i <= m; i++) {
      const open = i < m && gapAt(k, i) > 1e-6;
      if (open && from < 0) from = i;
      if (open || from < 0) continue;
      const [a, z] = [Math.max(0, from - 1), i];
      if (z - a > 3) {
        const ring = [];
        for (let j = a; j <= z; j++) ring.push([right(k, j), y(j)]);
        for (let j = z; j >= a; j--) ring.push([left(k + 1, j), y(j)]);
        const r = closed(ring).map(sway);
        r[r.length - 1] = r[0];
        out.main.push(simplify(r, 0.03));
        out.cells.push([r]);
        if (level > 1) {
          // Bunnen av sprekken ligger i skygge
          const tight = level > 3 ? 0.8 : level > 2 ? 1.2 : 2;
          out.dark.push(...hatch(r, fine * tight, 0.25, natural, rng));
        }
      }
      from = -1;
    }
  }
  if (level < 3) return;
  // Langsgående riller følger ribbene, og eika har også sprekker på tvers
  const lanes = Math.max(2, Math.round((half * 2) / (fine * (level > 3 ? 0.9 : 1.5))));
  for (let k = 1; k + 1 < n; k++) for (let j = 1; j < lanes; j++) {
    let run = [];
    let rest = rng.range(5, 30);
    let hole = false;
    for (let i = 0; i <= m; i++) {
      if (--rest < 0) { hole = !hole; rest = hole ? rng.range(2, 7) : rng.range(12, 60); }
      const [p, q] = [left(k, i), right(k, i)];
      const at = [mix(p, q, j / lanes) + natural * fine * 0.3 * noise.simplex2(seed + k * 7 + j * 3, y(i) / 7), y(i)];
      if (hole || (q - p) / lanes < fine * 0.55 && j % 2) { if (run.length > 3) out.fine.push(smoothLine(run)); run = []; } else run.push(at);
    }
    if (run.length > 3) out.fine.push(smoothLine(run));
  }
  const cross = ash ? 0.35 : 1;
  for (let k = 1; k + 1 < n; k++) for (let i = Math.round(rng.range(2, 12)); i < m; i += Math.max(4, Math.round((w * rng.range(0.8, 2.6)) / cross / step))) {
    const [p, q] = [left(k, i), right(k, i)];
    const [u0, u1] = rng.random() < 0.5 ? [0, rng.range(0.3, 0.8)] : [rng.range(0.2, 0.7), 1];
    const tilt = rng.range(-0.18, 0.18) * w;
    out.parts.push(smoothLine(Array.from({ length: 7 }, (_, e) => { const u = mix(u0, u1, e / 6); return [mix(p, q, u), y(i) + tilt * u + w * 0.05 * noise.simplex2(seed + i, u * 6)]; })));
  }
}

/** Furu og gran: skjell og plater som slipper i kanten, i flere lag. */
function plates(out, b, { kind, size, deep, fine, level, natural, fantasy, rng, noise }) {
  const pine = kind === 'pine';
  const seed = rng.range(0, 99);
  const tall = pine ? 2.1 : 1.15;
  const [gx, gy] = [size, size * tall];
  // Spredte punkter i en flate som er trykket sammen i høyden, så platene blir avlange
  const box = { x: b.x - size, y: (b.y - gy) / tall, w: b.w + size * 2, h: (b.h + gy * 2) / tall };
  const pts = [];
  for (let j = 0, yy = box.y; yy < box.y + box.h; j++, yy += gx * 0.88) for (let x = box.x + (j % 2) * gx * 0.5; x < box.x + box.w; x += gx) pts.push([x + rng.range(-0.42, 0.42) * gx * mix(0.4, 1, natural), yy + rng.range(-0.42, 0.42) * gx * mix(0.4, 1, natural)]);
  const poly = [[box.x, box.y], [box.x + box.w, box.y], [box.x + box.w, box.y + box.h], [box.x, box.y + box.h]];
  const amp = size * (pine ? 0.1 : 0.07) * (0.4 + natural) * (1 + fantasy);
  const wob = ([x, y], k) => [x + amp * (noise.simplex2(x / size * 1.6 + seed + k, y / size) + 0.5 * noise.simplex2(x / size * 4 + seed, y / size * 3 + k)), y + amp * (noise.simplex2(x / size * 1.6 + 50 + k, y / size + seed) + 0.5 * noise.simplex2(x / size * 4 - 20, y / size * 3 + seed + k))];
  const shape = (poly2, k, step) => {
    // Tettere punkter, så kanten kan bli ujevn
    const r = closed(roundRing(poly2, size * (pine ? 0.16 : 0.3), { minTurnDeg: 10 }));
    const dense = [];
    for (let i = 1; i < r.length; i++) { const l = Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]); const n = Math.max(1, Math.ceil(l / step)); for (let e = 0; e < n; e++) dense.push([mix(r[i - 1][0], r[i][0], e / n), mix(r[i - 1][1], r[i][1], e / n)]); }
    const ring = dense.map((e) => wob(e, k));
    ring.push(ring[0]);
    return ring;
  };
  const crack = size * (pine ? 0.035 + 0.15 * deep : 0.015 + 0.1 * deep);
  for (const c of pointCells(poly, pts)) {
    const q = inset(c.map(([x, y]) => [x, y * tall]), crack);
    if (q.length < 3) continue;
    const mid = centroid(q);
    if (mid[0] < b.x - size || mid[0] > b.x + b.w + size) continue;
    const ring = shape(q, 0, size * 0.09);
    out.main.push(simplify(ring, 0.03));
    out.cells.push([ring]);
    if (level < 2) continue;
    // Eldre lag ligger øverst og er mindre. Hvert lag har sin egen skjeve kant.
    const layers = Math.max(1, Math.round((pine ? 2.6 : 1.4) * rng.range(0.5, 1.5) + fantasy * 4));
    let base = q;
    for (let k = 1; k <= layers; k++) {
      const off = [rng.range(-0.1, 0.1) * size, rng.range(-0.1, 0.1) * size];
      const smaller = inset(base, size * rng.range(0.07, 0.13));
      if (smaller.length < 3) break;
      const s = 1 - 0.1 * rng.random();
      base = smaller.map(([x, y]) => [mid[0] + (x - mid[0]) * s + off[0] * 0.4, mid[1] + (y - mid[1]) * s + off[1] * 0.4]);
      const inner = shape(base, k * 13 + rng.range(0, 5), size * 0.09);
      if (length(inner) < size * 0.8) break;
      // Bare en del av kanten synes: resten går i ett med platen under
      const from = Math.floor(rng.random() * inner.length);
      const long = Math.round(inner.length * rng.range(0.45, fantasy > 0.3 ? 1 : 0.85));
      const round = inner.slice(0, -1);
      out.parts.push(simplify(Array.from({ length: long }, (_, i) => round[(from + i) % round.length]), 0.03));
    }
    if (level > 2 && pine) {
      // Fine, korte riller på langs av platen
      const [x0, y0, x1, y1] = boxOf([ring]);
      for (let i = 0; i < (level > 3 ? 14 : 5); i++) {
        const [x, y] = [mix(x0, x1, rng.range(0.2, 0.8)), mix(y0, y1, rng.range(0.15, 0.75))];
        const l = size * rng.range(0.15, 0.5);
        out.fine.push(Array.from({ length: 5 }, (_, e) => [x + size * 0.04 * noise.simplex2(seed + x, e * 0.6), y + (l * e) / 4]));
      }
    } else if (level > 2) for (let i = 0; i < (level > 3 ? 9 : 3); i++) { const [x, y] = [mid[0] + rng.range(-0.3, 0.3) * size, mid[1] + rng.range(-0.3, 0.3) * size]; out.fine.push([[x, y], [x + 0.4, y + 0.15]]); }
    // Skygge langs nedre høyre kant, der platen løfter seg
    if (level > 2) {
      const [cx, cy] = mid;
      for (let i = 0; i < ring.length - 1; i += Math.max(1, Math.round((fine * (level > 3 ? 0.7 : 1.1)) / (size * 0.09)))) {
        const [x, y] = ring[i];
        const [dx, dy] = [x - cx, (y - cy) / tall];
        const l = Math.hypot(dx, dy) || 1;
        const lit = (dx * 0.6 + dy * 0.8) / l;
        if (lit < 0.25) continue;
        const d = size * 0.13 * lit * (1 + natural * rng.range(-0.4, 0.4));
        out.dark.push([[x, y], [x - (dx / l) * d, y - (dy / l) * d]]);
      }
    }
  }
}

/** Platan: flak faller av i flere omganger, så barken blir et lappeteppe. */
function flakes(out, b, { size, deep, fine, level, natural, fantasy, marks, rng, noise }) {
  const seed = rng.range(0, 99);
  const s = size * 2;
  const at = (x, y, k) => {
    const [u, v] = [x / s, y / s / 1.35];
    const [du, dv] = [0.14 * noise.simplex2(u * 1.3 + seed + k, v * 1.3), 0.14 * noise.simplex2(u * 1.3 - 40, v * 1.3 + seed + k)];
    return noise.simplex2(u + du + k * 3 + seed, v + dv) + (0.05 + 0.13 * natural) * noise.simplex2(u * 3.1 + seed, v * 3.1 + k) + fantasy * 0.5 * Math.sin((u + v) * 4 + 3 * noise.simplex2(u * 0.6, v * 0.6 + seed));
  };
  const cell = clamp(size / 22, 0.35, 0.9);
  const grids = heightField(b, cell, (x, y) => [at(x, y, 0), at(x, y, 17), at(x, y, 31)]);
  const layers = grids.map((g, k) => levelRings(g, [0.12, 0.34, 0.52][k] - 0.25 * (deep - 0.5), size * 1.6).map((r) => simplify(r, 0.04)));
  const shown = []; // det som synes av hvert lag
  // Det nyeste laget ligger øverst og dekker de eldre
  layers.forEach((rings, k) => {
    if (k >= Math.max(1, level)) return;
    const top = layers.slice(k + 1, Math.max(1, level)).flat().map((ring) => ({ ring }));
    // Ringene er lukket langs kanten av flaten, men kanten selv tegnes ikke
    const inside = (x, y) => x > b.x + 0.02 && y > b.y + 0.02 && x < b.x + b.w - 0.02 && y < b.y + b.h - 0.02;
    const seen = divide(top.length ? cutAway(rings, top, 0.8) : rings, inside, 0.5).yes;
    shown.push(seen);
    out[k ? 'parts' : 'main'].push(...seen);
    out.cells.push(...rings.map((r) => [r, ...top.map((q) => q.ring)]));
  });
  if (level > 2) {
    // Skygge under kanten på flakene
    for (const [k, rings] of shown.entries()) for (const r of rings) {
      let run = 0;
      for (let i = 1; i < r.length; i++) {
        const [p, q] = [r[i - 1], r[i]];
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        for (; run < l; run += fine * (level > 3 ? 0.8 : 1.3)) {
          const [x, y] = [mix(p[0], q[0], run / l), mix(p[1], q[1], run / l)];
          // Utover fra flaket er dit verdien synker
          const e = 0.4;
          const [gx, gy] = [at(x + e, y, [0, 17, 31][k]) - at(x - e, y, [0, 17, 31][k]), at(x, y + e, [0, 17, 31][k]) - at(x, y - e, [0, 17, 31][k])];
          const g = Math.hypot(gx, gy) || 1;
          const lit = (-gx * 0.6 - gy * 0.8) / g;
          if (lit > 0.35) out.dark.push([[x, y], [x - (gx / g) * size * 0.09 * lit, y - (gy / g) * size * 0.09 * lit]]);
        }
        run -= l;
      }
    }
  }
  const n = Math.round(((b.w * b.h) / size / size) * marks * (level > 2 ? 5 : level > 1 ? 2 : 0));
  for (let i = 0; i < n; i++) { const [x, y] = [rng.range(b.x, b.x + b.w), rng.range(b.y, b.y + b.h)]; const w = rng.range(0.4, 1.6); out.fine.push([[x, y], [x + w * 0.5, y + 0.15], [x + w, y]]); }
}

/** Bjørk, kirsebær og bøk: glatt bark med korkporer på tvers, avskalling, svarte sprekker eller arr etter greiner. */
function smooth(out, b, { kind, size, deep, fine, level, natural, fantasy, marks, rng, noise }) {
  const seed = rng.range(0, 99);
  const taken = [];
  const free = (x, y, w, h) => !taken.some((q) => Math.abs(q[0] - x) < q[2] + w && Math.abs(q[1] - y) < q[3] + h);
  // Alt på barken følger de samme svake bølgene rundt stammen
  const wave = (x, y) => y + size * (0.05 + 0.1 * natural + 0.5 * fantasy) * noise.simplex2(x / size / 5 + seed, y / size / 4);
  const put = (pl) => pl.map(([x, y]) => [x, wave(x, y)]);
  const ragged = (cx, cy, w, h, rough, m = 44) => {
    const s = rng.range(0, 99);
    const r = Array.from({ length: m }, (_, i) => {
      const a = (i / m) * TAU;
      const [c, d] = [Math.cos(a), Math.sin(a)];
      const k = (1 / (Math.abs(c) ** 1.25 + Math.abs(d) ** 1.25) ** 0.8) * (1 + rough * noise.simplex2(s + c * 1.6, d * 1.6) + rough * 0.5 * noise.simplex2(s + c * 5, d * 5));
      return [cx + c * w * k, cy + d * h * k];
    });
    return closed(r);
  };

  // Store merker først: svarte ruter på bjørk, arr etter greiner på bøk
  const area = (b.w * b.h) / size / size;
  if (kind !== 'cherry') {
    const n = Math.round(area * (kind === 'birch' ? 0.1 : 0.075) * marks * 2);
    for (let i = 0, tries = 0; i < n && tries < n * 30; tries++) {
      const w = size * rng.range(0.3, 1) * (kind === 'birch' ? 1 : 0.7);
      const h = w * (kind === 'birch' ? rng.range(0.35, 0.8) : rng.range(0.4, 0.62));
      const [x, y] = [rng.range(b.x + w, b.x + b.w - w), rng.range(b.y + h, b.y + b.h - h)];
      if (!free(x, y, w * 1.3, h * 1.7)) continue;
      taken.push([x, y, w * 1.25, h * 1.6]);
      i++;
      if (kind === 'birch') {
        // Svart, opprevet sprekk med grove biter i midten
        const ring = put(ragged(x, y, w, h, 0.2 + 0.3 * natural));
        out.main.push(ring);
        out.cells.push([ring]);
        out.plates.push(ring);
        if (level > 1) {
          const lumps = [];
          for (let k = 0; k < 5; k++) { const [px, py] = [x + rng.range(-0.45, 0.45) * w, y + rng.range(-0.4, 0.4) * h]; const r = put(ragged(px, py, w * rng.range(0.12, 0.24), h * rng.range(0.14, 0.28), 0.3, 20)); if (!lumps.some((q) => Math.hypot(q.at[0] - px, q.at[1] - py) < w * 0.32)) lumps.push({ ring: r, at: [px, py] }); }
          if (level > 2) out.parts.push(...lumps.map((q) => q.ring));
          out.dark.push(...cutAway(hatch(ring, fine * (level > 3 ? 0.6 : level > 2 ? 0.85 : 1.6), 0.12, natural, rng), level > 2 ? lumps : [], 0.4));
          // Sprekker som fortsetter ut til sidene
          for (const s of [-1, 1]) out.dark.push(put(Array.from({ length: 9 }, (_, k) => [x + s * w * (0.95 + k * 0.05 * rng.range(0.8, 1.2)), y + h * 0.18 * Math.sin(k + x)])));
        }
      } else {
        // Øyet etter en grein, med ringer rundt og en bue på hver side som en bart
        const rings = level > 2 ? 4 : level > 1 ? 3 : 1;
        for (let k = 0; k < rings; k++) {
          const f = 1 - k * 0.24;
          const ring = put(ragged(x, y, w * f, h * f, 0.05 + 0.08 * natural));
          (k ? out.parts : out.main).push(ring);
          if (!k) { out.cells.push([ring]); out.plates.push(ring); }
        }
        if (level > 1) for (let k = 0; k < (level > 2 ? 4 : 2); k++) for (const s of [-1, 1]) {
          const long = w * (1.9 - k * 0.22);
          out.parts.push(put(Array.from({ length: 15 }, (_, i) => { const t = i / 14; return [x + s * long * t, y - h * (1.12 + k * 0.2) + h * (1.9 + k * 0.12) * t ** 1.7]; })));
        }
      }
    }
  }

  // Avskalling på bjørk: papirtynne remser som slipper og ruller seg
  if (kind === 'birch' && deep > 0) {
    const n = Math.round((b.h / size) * deep * 2.4);
    for (let i = 0, tries = 0; i < n && tries < n * 30; tries++) {
      const w = size * rng.range(1.2, 4);
      const h = size * rng.range(0.08, 0.2);
      const [x, y] = [rng.range(b.x, b.x + b.w), rng.range(b.y + h * 2, b.y + b.h - h * 2)];
      if (!free(x, y, w * 0.55, h * 2.2)) continue;
      taken.push([x, y, w * 0.55, h * 2]);
      i++;
      const s = rng.range(0, 99);
      const m = Math.max(12, Math.round(w / 1.2));
      const upper = Array.from({ length: m + 1 }, (_, k) => { const t = k / m; return [x - w / 2 + w * t, y + size * 0.05 * noise.simplex2(s, t * 4)]; });
      const lower = upper.map(([px, py], k) => { const t = k / m; return [px + size * 0.03 * noise.simplex2(s + 9, t * 9), py + h * (1.2 + noise.simplex2(s + 20, t * 5)) * Math.sin(Math.PI * t) ** 0.6]; });
      const ring = put(closed([...upper, ...lower.reverse()]));
      out.main.push(ring);
      out.cells.push([ring]);
      if (level > 1) out.dark.push(...hatch(ring, fine * 1.2, 0, natural, rng).slice(0, 400));
      // Rullen: en krøll i den ene enden
      if (level > 2) {
        const side = rng.random() < 0.5 ? -1 : 1;
        const r = size * rng.range(0.08, 0.16);
        out.parts.push(put(Array.from({ length: 30 }, (_, k) => { const a = (k / 29) * TAU * 1.6; const q = r * (1 - k / 40); return [x + (side * w) / 2 + side * r - side * Math.cos(a) * q, y + Math.sin(a) * q]; })));
      }
    }
  }

  // Korkporer: korte streker på tvers. På kirsebær sitter de i brede bånd.
  if (level > 1) {
    const dash = (x, y, w, h) => {
      if (h < fine * 0.6) return [[[x - w, y], [x, y + h * 0.1], [x + w, y]]];
      const ring = Array.from({ length: 25 }, (_, i) => { const a = ((i % 24) / 24) * TAU; return [x + Math.cos(a) * w, y + Math.sin(a) * h * Math.abs(Math.sin(a)) ** 0.4]; });
      return [ring];
    };
    const dense = { birch: 5, cherry: 7, beech: 2.5 }[kind] * (0.3 + marks * 1.4) * (level > 2 ? 1 : 0.45);
    const lens = [];
    for (let i = 0, tries = 0; i < area * dense && tries < area * dense * 6; tries++) {
      let [x, y] = [rng.range(b.x, b.x + b.w), rng.range(b.y, b.y + b.h)];
      let [w, h] = [size * rng.range(0.05, 0.28), size * 0.018];
      if (kind === 'cherry') {
        const band = size * 1.15;
        const row = Math.round(y / band);
        if (rng.random() < 0.72) { y = row * band + rng.range(-0.12, 0.12) * band; [w, h] = [size * rng.range(0.16, 0.5), size * rng.range(0.03, 0.075)]; } else w *= 0.6;
      }
      if (kind === 'beech') w = size * rng.range(0.02, 0.06);
      if (!free(x, y, w, h * 1.5) || lens.some((q) => Math.abs(q[1] - y) < (q[3] + h) * 1.5 + 0.5 && Math.abs(q[0] - x) < q[2] + w + 0.8)) continue;
      lens.push([x, y, w, h]);
      i++;
      for (const pl of dash(x, y, w, h)) { const q = put(pl); (kind === 'cherry' && pl.length > 3 ? out.main : out.fine).push(q); if (pl.length > 3) { out.cells.push([q]); if (level > 2) out.dark.push(...hatch(q, Math.max(0.4, fine * 0.5), 0, 0, rng)); } }
    }
    taken.push(...lens);
  } else if (kind === 'cherry') {
    for (let y = b.y; y < b.y + b.h; y += size * 1.15) for (let x = b.x + rng.range(0, size); x < b.x + b.w; x += size * rng.range(0.9, 2.2)) out.main.push(put(ragged(x, y, size * rng.range(0.2, 0.45), size * 0.06, 0.1, 24)));
  }

  // Fine, lange linjer rundt stammen
  if (level > 2) {
    const gap = Math.max(fine * (level > 3 ? 1.6 : 3.2), kind === 'beech' ? size * 0.14 : 0);
    const lines = [];
    for (let y = b.y + gap / 2; y < b.y + b.h; y += gap * rng.range(0.7, 1.3)) for (let x = b.x + rng.range(-20, 10); x < b.x + b.w; ) {
      const w = size * rng.range(0.5, kind === 'beech' ? 2 : 4);
      const x1 = Math.min(b.x + b.w, x + w);
      const x0 = Math.max(b.x, x);
      if (x1 - x0 > 2) { const m = Math.ceil((x1 - x0) / 2); const s = rng.range(0, 99); lines.push(put(Array.from({ length: m + 1 }, (_, i) => { const px = mix(x0, x1, i / m); return [px, y + gap * 0.25 * noise.simplex2(s, px / size * 1.4)]; }))); }
      x += w + size * rng.range(0.3, 2.4);
    }
    // Linjene går ikke gjennom merkene
    const holes = taken.map(([x, y, w, h]) => { const r = put(closed(Array.from({ length: 18 }, (_, i) => [x + Math.cos((i / 18) * TAU) * w * 1.04, y + Math.sin((i / 18) * TAU) * (h + 0.4)]))); return { ring: r, box: boxOf([r]) }; });
    for (const pl of lines) {
      const c = boxOf([pl]);
      const near = holes.filter(({ box: d }) => d[0] < c[2] && d[2] > c[0] && d[1] < c[3] && d[3] > c[1]);
      out.fine.push(...(near.length ? cutAway([pl], near, 1) : [pl]));
    }
  }
}
