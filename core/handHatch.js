// core/handHatch.js
// Skravering satt sammen av ekte pennestrøk (core/handStrokes.js). Strøkene legges i bånd slik en tegner gjør det: de
// begynner i kanten av flaten, står i samme rekkefølge og med samme ujevne avstand som på originalen, og slutter i
// kanten på den andre siden. Ingen strøk går utenfor flaten. DOM-fri, og lik hver gang med samme rng.

import { HAND_DOTS, HAND_ROWS } from './handStrokes.js';
import { pointed } from './looseStrokes.js';
import { length } from './polyline.js';

const median = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];

/** Rekkene i en prøve, med strøkene som punkter rundt sitt eget midtpunkt og vanlig lengde på dem. */
const SETS = Object.fromEntries(Object.entries(HAND_ROWS).map(([key, rows]) => {
  const read = rows.map((row) => row.map(([gap, ...v]) => {
    const pts = [];
    for (let i = 0; i < v.length; i += 2) pts.push([v[i], v[i + 1]]);
    return { gap: Math.max(0.55, Math.min(1.6, gap)), pts, from: pts[0][1], to: pts.at(-1)[1] };
  }));
  const all = read.flat();
  const usual = { len: median(all.map((s) => s.to - s.from)), from: median(all.map((s) => s.from)), to: median(all.map((s) => s.to)) };
  for (const s of all) s.of = usual;
  return [key, { rows: read, len: usual.len }];
}));

/**
 * Strøkene å velge mellom. sets: prøvene de hentes fra (hver bokstav er en tegning i core/handStrokes.js), len: vanlig
 * lengde i linjeavstander, wider: grovere strøk står lenger fra hverandre, cross: to retninger fra første tone,
 * patches: små flekker med hver sin retning. lengthPct, uneven og twicePct (strøk med to drag) virker som i handShade.js.
 */
export const HAND_STYLES = {
  hand: { sets: [['A'], ['B'], ['H'], ['E']] },
  calm: { sets: [['K', 'A']], len: 19 },
  tremble: { sets: [['V', 'C', 'D']], len: 15 },
  rough: { sets: [['R', 'F']], len: 6, wider: 1.6 },
  short: { sets: [['G', 'E']], len: 3.6 },
  cross: { sets: [['A', 'B'], ['K', 'B']], len: 11, wider: 1.3, cross: true },
  patches: { sets: [['E', 'G'], ['E', 'H'], ['E', 'B']], len: 7, patches: true },
  press: { sets: [['R', 'F']], len: 6, wider: 1.6, twicePct: 60 },
  ragged: { sets: [['R', 'F']], len: 6, wider: 1.6, lengthPct: 55, uneven: 1.8 },
  open: { sets: [['V', 'C', 'D']], len: 24, wider: 1.8 },
  zigzag: { sets: [['H']], joined: true },
};

/** Navnene på strøkene i panelet. */
export const STROKE_NAMES = {
  hand: 'Tegnet for hånd (ekte pennestrøk)', calm: 'Lange, rolige strøk', tremble: 'Skjelvende linjer', open: 'Åpne, lange strøk',
  rough: 'Grove, løse strøk', press: 'Grove strøk med mer trykk', short: 'Korte strøk', ragged: 'Korte, ujevne strøk',
  cross: 'Kryssede strøk', patches: 'Flekker i flere retninger', zigzag: 'For hånd, uten å løfte pennen så ofte', dots: 'Prikker',
};

/** Strøkene etter hverandre: en rekke fra originalen av gangen, så en ny fra et tilfeldig sted. */
function* handOrder({ rows }, rng) {
  let last = -1;
  for (;;) {
    let r = Math.floor(rng.random() * rows.length);
    if (r === last) r = (r + 1) % rows.length;
    last = r;
    const row = rows[r];
    for (let i = Math.floor(rng.random() * row.length * 0.4); i < row.length; i++) yield row[i];
  }
}

/**
 * Skraverer der inside(x, y) er sann.
 * o: { box: { x, y, w, h }, spacingMm, angle (strøkenes retning i radianer), set: 'A' | 'B' | 'E' | 'H' | 'G',
 *      eller flere prøver i en liste, joined: strøkene bindes sammen i sikksakk, rng, len: lengden i linjeavstander,
 *      lengthPct: kortere eller lengre strøk, uneven: 0 (jevnt) til 2 (ujevnt), 1 er som på originalen, mirror: 1 eller -1,
 *      whole: hele flaten skal fylles, så også smale deler får korte strøk som går nesten helt ut i kanten,
 *      ragged: hvor ujevnt strøkene slutter mot den lyse delen,
 *      face(x, y): hele flaten, når inside bare er den mørke delen av den. Mot den lyse delen slutter strøkene ujevnt }
 */
export function handHatch(inside, { box, spacingMm: sp, angle, set = 'A', joined = false, rng, face = inside, len, lengthPct = 100, uneven: rough = 1, mirror = 1, ragged = 1, whole = false }) {
  const sets = [set].flat().map((k) => SETS[k]);
  const hand = { rows: sets.flatMap((s) => s.rows), len: ((len ?? median(sets.map((s) => s.len))) * lengthPct) / 100 };
  const V = [Math.cos(angle), Math.sin(angle)];
  const U = [V[1], -V[0]];
  const [cx, cy] = [box.x + box.w / 2, box.y + box.h / 2];
  const at = (u, v) => [cx + u * U[0] + v * V[0], cy + u * U[1] + v * V[1]];
  const half = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [(a * box.w) / 2, (b * box.h) / 2]);
  const R = [U, V].map((d) => Math.max(...half.map(([x, y]) => x * d[0] + y * d[1])));
  const step = Math.min(0.35, sp / (whole ? 6 : 3));
  const least = sp * (whole ? 0.35 : 0.8); // kortere strøk enn dette tegnes ikke
  /** Bitene av kolonnen u som ligger på flaten. */
  const memo = new Map();
  const spansAt = (u) => {
    const key = Math.round((u / sp) * 4);
    if (!memo.has(key)) {
      const spans = [];
      let from = null;
      for (let v = -R[1] - step; v <= R[1] + 2 * step; v += step) {
        const hit = inside(...at((key * sp) / 4, v));
        if (hit) from ??= v;
        else if (from !== null) {
          spans.push([from, v - step]);
          from = null;
        }
      }
      memo.set(key, spans);
    }
    return memo.get(key);
  };
  const L = hand.len * sp;
  const bands = Math.max(1, Math.round((2 * R[1]) / L) + 1);
  const uneven = (d, s) => Math.max(-0.09, Math.min(0.09, (0.5 * d) / s.of.len)) * Math.min(L, 9 * sp) * rough;
  const turns = Array.from({ length: 7 }, () => rng.random() * 6.28);
  const out = [];
  for (let k = 0; k < bands; k++) {
    const order = handOrder(hand, rng);
    let run = [];
    let rows = 0;
    let lastU = -Infinity;
    const flush = () => {
      // Vendingene blir spisser, som når hånden går fort fram og tilbake
      if (run.length) out.push(pointed(run, () => rng.random()));
      run = [];
    };
    for (let u = -R[0] + rng.random() * sp; u < R[0];) {
      const s = order.next().value;
      u += (1 + (s.gap - 1) * rough) * sp;
      for (const [v0, v1] of spansAt(u)) {
        const n = Math.max(1, Math.round((v1 - v0) / L));
        if (k >= n || v1 - v0 < least) continue;
        const pitch = (v1 - v0) / n;
        // Slutter strøket i en kant, stopper det like innenfor. Mot lyset slutter strøkene ujevnt
        const loose = (v) => (face(...at(u, v)) ? 0.7 * Math.min(L, 14 * sp) * (rng.random() ** 1.5 - 0.35) * Math.min(1, 0.4 + 0.6 * rough) * ragged : rng.random() * (whole ? Math.min(0.3, (v1 - v0) * 0.12) : 0.3));
        // To bånd møtes langs en skjøt som vandrer litt, og endene er ujevne slik de er på originalen
        const seam = (j) => v0 + (j + 0.2 * Math.sin(u / (L * (0.9 + 0.23 * (j % 3))) + turns[j % 7]) * (n > 2 ? 1 : 0.6)) * pitch;
        const top = k ? seam(k) + uneven(s.from - s.of.from, s) : v0 + loose(v0 - step * 2);
        const end = k < n - 1 ? seam(k + 1) + uneven(s.to - s.of.to, s) + 0.02 * L : v1 - loose(v1 + step * 2);
        if (end - top < least) continue;
        // Korte strøk får mindre bue enn lange
        const wide = Math.min(1, (end - top) / ((s.to - s.from) * sp)) * sp;
        const pts = s.pts.map(([x, y]) => at(u + x * wide * mirror, top + ((y - s.from) / (s.to - s.from)) * (end - top)));
        for (const bit of clip(pts, face, step)) {
          if (length(bit) < least) continue;
          if (!joined) out.push(bit);
          else {
            const back = rows % 2 ? [...bit].reverse() : bit;
            const near = run.length && u - lastU < sp * 2.2 && link(run.at(-1).at(-1), back[0], face, sp * 3.5);
            if (near && rows < 9 + rng.random() * 26) run.push(back);
            else {
              flush();
              rows = 0;
              run = [bit];
            }
            rows++;
            lastU = u;
          }
        }
      }
    }
    flush();
  }
  return out;
}

/**
 * Prikker der tone(x, y) er over null (0 til 1, hele tettheten ved 1). Prikkene står der de står på originalen, og
 * bladet dreies, speiles og legges ved siden av seg selv, så ingen del av det kjennes igjen fra flate til flate.
 */
export function handDots(tone, { box, spacingMm: sp, rng, uneven = 1 }) {
  const { w, h, at } = HAND_DOTS;
  const turn = rng.random() * 6.28;
  const [c, s, mx, my] = [Math.cos(turn), Math.sin(turn), rng.random() < 0.5 ? -1 : 1, rng.random() * h];
  const [cx, cy] = [box.x + box.w / 2, box.y + box.h / 2];
  const reach = Math.hypot(box.w, box.h) / 2 / sp;
  const near = new Map();
  const min = Math.max(0.3, sp * 0.42 * (1.6 - 0.6 * uneven));
  const out = [];
  for (let j = Math.floor((-reach - my) / h); j * h + my < reach; j++)
    for (let i = Math.floor(-reach / w); i * w < reach; i++)
      for (const [px, py, d] of at) {
        const keep = rng.random();
        const u = ((i & 1 ? w - px : px) + i * w) * mx;
        const v = (j & 1 ? h - py : py) + j * h + my;
        const [x, y] = [cx + (u * c - v * s) * sp, cy + (u * s + v * c) * sp];
        if (keep >= tone(x, y)) continue;
        const [gx, gy] = [Math.floor(x / min), Math.floor(y / min)];
        let free = true;
        for (let a = -1; a <= 1 && free; a++) for (let b = -1; b <= 1 && free; b++) free = !near.get(`${gx + a},${gy + b}`)?.some((q) => Math.hypot(q[0] - x, q[1] - y) < min);
        if (!free) continue;
        const cell = `${gx},${gy}`;
        if (near.has(cell)) near.get(cell).push([x, y]);
        else near.set(cell, [[x, y]]);
        // De store prikkene på originalen blir en liten runding, resten er bare et trykk med pennen
        const r = (d * sp) / 2 - 0.15;
        if (r < 0.12) out.push([[x, y], [x + 0.05, y]]);
        else out.push(Array.from({ length: 9 }, (_, k) => [x + r * Math.cos(k * 0.785 + turn), y + r * Math.sin(k * 0.785 + turn)]));
      }
  return out;
}

const link = (a, b, inside, reach) => Math.hypot(a[0] - b[0], a[1] - b[1]) < reach && [0.25, 0.5, 0.75].every((t) => inside(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t));

/** Bitene av strøket som ligger på flaten. */
function clip(pts, inside, step) {
  const out = [];
  let run = [];
  const end = () => {
    if (run.length > 1) out.push(run);
    run = [];
  };
  pts.forEach((q, i) => {
    const p = pts[i - 1] ?? q;
    const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step));
    let last = null;
    for (let k = i ? 1 : n; k <= n; k++) {
      const c = [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n];
      if (inside(...c)) {
        if (!run.length || k === n) run.push(c);
        last = c;
      } else {
        if (last && run.length && run.at(-1) !== last) run.push(last);
        last = null;
        end();
      }
    }
  });
  end();
  return out;
}
