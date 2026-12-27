// core/strokeForm.js
// Figurer bygget av brede strøk som smelter sammen til én form: helleristninger, figurer på mynter og utskjæringer.
// Et strøk er { pts: [[x, y], …], r: tall eller [tall, …] } der r er halve bredden. DOM-fri.

import { heightField, levelRings, regionsOf } from './heightField.js';

/** En myk linje gjennom punktene (Catmull-Rom), med bredden jevnet ut på samme måte. */
export function flow({ pts, r }, per = 6) {
  const n = pts.length;
  const width = (t) => {
    if (typeof r === 'number') return r;
    const u = t * (r.length - 1);
    const i = Math.min(r.length - 2, Math.floor(u));
    return r[i] + (r[i + 1] - r[i]) * (u - i);
  };
  if (n < 3) return pts.map((q, i) => [...q, width(n > 1 ? i / (n - 1) : 0)]);
  const closed = Math.hypot(pts[0][0] - pts[n - 1][0], pts[0][1] - pts[n - 1][1]) < 1e-9;
  const at = (i) => (closed ? pts[(i + n - 1) % (n - 1)] : pts[Math.max(0, Math.min(n - 1, i))]);
  const out = [];
  for (let i = 0; i < n - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < per; k++) {
      const t = k / per;
      const mix = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      out.push([mix(0), mix(1), width((i + t) / (n - 1))]);
    }
  }
  out.push([...pts[n - 1], width(1)]);
  return out;
}

/** Midtlinjen av et strøk, uten bredden. */
export const middle = (s) => flow(s).map(([x, y]) => [x, y]);

/** Flytter, dreier og forstørrer strøkene. */
export const moveStrokes = (list, { x = 0, y = 0, k = 1, turn = 0, flip = false }) => {
  const [c, s] = [Math.cos(turn) * k, Math.sin(turn) * k];
  return list.map((q) => ({ ...q, r: typeof q.r === 'number' ? q.r * k : q.r.map((v) => v * k), pts: q.pts.map(([u, v]) => {
    const w = flip ? -u : u;
    return [x + w * c - v * s, y + w * s + v * c];
  }) }));
};

export function strokeBox(list) {
  const m = [Infinity, Infinity, -Infinity, -Infinity];
  for (const s of list) for (const [x, y, r] of flow(s, 3)) {
    m[0] = Math.min(m[0], x - r);
    m[1] = Math.min(m[1], y - r);
    m[2] = Math.max(m[2], x + r);
    m[3] = Math.max(m[3], y + r);
  }
  return m;
}

/**
 * Formen som et felt av tall: over 0 er inne i figuren, og tallet er omtrent avstanden til kanten (mm).
 * cell: rutestørrelsen (mm). reach: hvor langt utenfor figuren tallene skal gjelde. wobble(x, y): gjør kanten ujevn (mm).
 */
export function formField(list, { cell, reach = 0, wobble = null }) {
  const [x0, y0, x1, y1] = strokeBox(list);
  const m = reach + cell * 2;
  const box = { x: x0 - m, y: y0 - m, w: x1 - x0 + 2 * m, h: y1 - y0 + 2 * m };
  const [g] = heightField(box, cell, () => -1e3);
  const each = (px, py, fn, far) => {
    const [i0, i1] = [Math.max(0, Math.floor((px[0] - far - g.x0) / cell)), Math.min(g.cols - 1, Math.ceil((px[1] + far - g.x0) / cell))];
    const [j0, j1] = [Math.max(0, Math.floor((py[0] - far - g.y0) / cell)), Math.min(g.rows - 1, Math.ceil((py[1] + far - g.y0) / cell))];
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) fn(j * g.cols + i, g.x0 + (i + 0.5) * cell, g.y0 + (j + 0.5) * cell);
  };
  for (const s of list) {
    const q = flow(s);
    if (q.length === 1) q.push(q[0]);
    for (let k = 1; k < q.length; k++) {
      const [ax, ay, ar] = q[k - 1];
      const [bx, by, br] = q[k];
      const [dx, dy] = [bx - ax, by - ay];
      const l2 = dx * dx + dy * dy;
      each([Math.min(ax, bx), Math.max(ax, bx)], [Math.min(ay, by), Math.max(ay, by)], (o, x, y) => {
        const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0;
        const v = ar + (br - ar) * t - Math.hypot(x - ax - dx * t, y - ay - dy * t);
        if (v > g.data[o]) g.data[o] = v;
      }, Math.max(ar, br) + m);
    }
  }
  if (wobble) for (let o = 0; o < g.data.length; o++) if (g.data[o] > -m) g.data[o] += wobble(g.x0 + ((o % g.cols) + 0.5) * cell, g.y0 + (Math.floor(o / g.cols) + 0.5) * cell);
  return g;
}

/** Omrissene ved en gitt avstand fra kanten, delt i felt med hull: [[ytre, hull, …], …]. */
export const formRegions = (g, at = 0, smallest = 0.4) => regionsOf(levelRings(g, at, smallest));
