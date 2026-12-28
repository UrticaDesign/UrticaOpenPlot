// core/handHatch.js
// Skravering satt sammen av ekte pennestrøk (core/handStrokes.js). Strøkene legges i bånd slik en tegner gjør det: de
// begynner i kanten av flaten, står i samme rekkefølge og med samme ujevne avstand som på originalen, og slutter i
// kanten på den andre siden. Ingen strøk går utenfor flaten. DOM-fri, og lik hver gang med samme rng.

import { HAND_ROWS } from './handStrokes.js';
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
  return [key, { rows: read, len: median(all.map((s) => s.to - s.from)), from: median(all.map((s) => s.from)), to: median(all.map((s) => s.to)) }];
}));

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
 *      joined: strøkene bindes sammen i sikksakk, rng,
 *      face(x, y): hele flaten, når inside bare er den mørke delen av den. Mot den lyse delen slutter strøkene ujevnt }
 */
export function handHatch(inside, { box, spacingMm: sp, angle, set = 'A', joined = false, rng, face = inside }) {
  const hand = SETS[set];
  const V = [Math.cos(angle), Math.sin(angle)];
  const U = [V[1], -V[0]];
  const [cx, cy] = [box.x + box.w / 2, box.y + box.h / 2];
  const at = (u, v) => [cx + u * U[0] + v * V[0], cy + u * U[1] + v * V[1]];
  const half = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [(a * box.w) / 2, (b * box.h) / 2]);
  const R = [U, V].map((d) => Math.max(...half.map(([x, y]) => x * d[0] + y * d[1])));
  const step = Math.min(0.35, sp / 3);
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
  const uneven = (d) => Math.max(-0.09, Math.min(0.09, (0.5 * d) / hand.len)) * L;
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
      u += s.gap * sp;
      for (const [v0, v1] of spansAt(u)) {
        const n = Math.max(1, Math.round((v1 - v0) / L));
        if (k >= n || v1 - v0 < sp * 0.8) continue;
        const pitch = (v1 - v0) / n;
        // Slutter strøket i en kant, stopper det like innenfor. Mot lyset slutter strøkene ujevnt
        const loose = (v) => (face(...at(u, v)) ? 0.7 * L * (rng.random() ** 1.5 - 0.35) : rng.random() * 0.3);
        // To bånd møtes langs en skjøt som vandrer litt, og endene er ujevne slik de er på originalen
        const seam = (j) => v0 + (j + 0.2 * Math.sin(u / (L * (0.9 + 0.23 * (j % 3))) + turns[j % 7]) * (n > 2 ? 1 : 0.6)) * pitch;
        const top = k ? seam(k) + uneven(s.from - hand.from) : v0 + loose(v0 - step * 2);
        const end = k < n - 1 ? seam(k + 1) + uneven(s.to - hand.to) + 0.02 * L : v1 - loose(v1 + step * 2);
        if (end - top < sp * 0.8) continue;
        // Korte strøk får mindre bue enn lange
        const wide = Math.min(1, (end - top) / ((s.to - s.from) * sp)) * sp;
        const pts = s.pts.map(([x, y]) => at(u + x * wide, top + ((y - s.from) / (s.to - s.from)) * (end - top)));
        for (const bit of clip(pts, face, step)) {
          if (length(bit) < sp * 0.8) continue;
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
