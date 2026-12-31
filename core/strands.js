// core/strands.js
// Streker i rommet med over og under: der to krysser, får den bakerste en luke. Kan også tegnes som rør med
// kuler i hjørnene. Punktene er [x, y, z] i mm, der større z er nærmere. DOM-fri.

import { simplify } from './polyline.js';

/**
 * @param {Array<{ points: number[][], ends?: number[] }>} strands  ends: hjørnene (numre i balls) streken går mellom
 * @param {number[][]} balls  hjørnene [x, y, z]
 * @param {object} o  gap (luft på hver side der en strek går under), width (rørets bredde, 0 = én strek), ball (radius)
 * @returns {{ lines: number[][][][], balls: number[][][] }}  strekene for hver av strands, og omrissene av kulene
 */
export function overUnder(strands, balls, { gap = 1, width = 0, ball = 0, epsilon = 0.02 } = {}) {
  const half = width / 2;
  const reach = half + gap;
  const cell = Math.max(2, reach * 2);
  const grid = new Map();
  const key = (i, j) => i * 100003 + j;
  strands.forEach((s, id) => {
    for (let k = 0; k + 1 < s.points.length; k++) {
      const [A, B] = [s.points[k], s.points[k + 1]];
      // En lang bit legges bare i rutene den faktisk går forbi
      const n = Math.max(1, Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1]) / cell));
      const seg = { id, A, B, k };
      const put = new Set();
      for (let t = 0; t <= n; t++) {
        const x = A[0] + ((B[0] - A[0]) * t) / n;
        const y = A[1] + ((B[1] - A[1]) * t) / n;
        for (let i = Math.floor((x - reach) / cell); i <= Math.floor((x + reach) / cell); i++) for (let j = Math.floor((y - reach) / cell); j <= Math.floor((y + reach) / cell); j++) put.add(key(i, j));
      }
      for (const q of put) { if (!grid.has(q)) grid.set(q, []); grid.get(q).push(seg); }
    }
  });
  const share = (a, b) => !!a.ends && !!b.ends && a.ends.some((e) => b.ends.includes(e));
  const blocked = (x, y, z, id, k) => {
    const me = strands[id];
    for (const g of grid.get(key(Math.floor(x / cell), Math.floor(y / cell))) || []) {
      if (g.id === id && Math.abs(g.k - k) < 12) continue;
      const [dx, dy] = [g.B[0] - g.A[0], g.B[1] - g.A[1]];
      const L = dx * dx + dy * dy;
      const t = L ? Math.max(0, Math.min(1, ((x - g.A[0]) * dx + (y - g.A[1]) * dy) / L)) : 0;
      const d = Math.hypot(x - g.A[0] - dx * t, y - g.A[1] - dy * t);
      if (g.id !== id && share(me, strands[g.id])) {
        // Rør som møtes i et hjørne, går over i hverandre
        if (width > 0 && d < half - 0.02) return true;
        continue;
      }
      if (d < reach && g.A[2] + (g.B[2] - g.A[2]) * t > z + epsilon) return true;
    }
    if (ball > 0) for (let e = 0; e < balls.length; e++) {
      const q = balls[e];
      const d = Math.hypot(x - q[0], y - q[1]);
      if (me.ends?.includes(e) ? d < ball : d < ball + gap && q[2] > z + epsilon) return true;
    }
    return false;
  };
  const visible = (pts, id) => {
    const out = [];
    let run = [];
    const flush = () => { if (run.length > 1) out.push(simplify(run, 0.015)); run = []; };
    for (let k = 0; k + 1 < pts.length; k++) {
      const [A, B] = [pts[k], pts[k + 1]];
      const n = Math.max(1, Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1]) / 0.3));
      for (let t = k ? 1 : 0; t <= n; t++) {
        const f = t / n;
        const [x, y, z] = [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f];
        if (blocked(x, y, z, id, k)) flush();
        else run.push([x, y]);
      }
    }
    flush();
    return out;
  };
  const beside = (pts, d) => {
    const closed = pts.length > 3 && Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) < 1e-6;
    return pts.map((q, k) => {
      const A = k ? pts[k - 1] : closed ? pts.at(-2) : q;
      const B = k + 1 < pts.length ? pts[k + 1] : closed ? pts[1] : q;
      const L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
      return [q[0] - ((B[1] - A[1]) / L) * d, q[1] + ((B[0] - A[0]) / L) * d, q[2]];
    });
  };
  const lines = strands.map((s, id) => (width > 0 ? [half, -half].flatMap((d) => visible(beside(s.points, d), id)) : visible(s.points, id)));
  const outlines = ball > 0 ? balls.map((q, e) => {
    const n = Math.max(16, Math.ceil(ball * 12));
    const out = [];
    let run = [];
    for (let k = 0; k <= n; k++) {
      const x = q[0] + ball * Math.cos((2 * Math.PI * k) / n);
      const y = q[1] + ball * Math.sin((2 * Math.PI * k) / n);
      const behind = balls.some((o, m) => m !== e && o[2] > q[2] + epsilon && Math.hypot(x - o[0], y - o[1]) < ball + gap)
        || (grid.get(key(Math.floor(x / cell), Math.floor(y / cell))) || []).some((g) => {
          const [dx, dy] = [g.B[0] - g.A[0], g.B[1] - g.A[1]];
          const L = dx * dx + dy * dy;
          const t = L ? Math.max(0, Math.min(1, ((x - g.A[0]) * dx + (y - g.A[1]) * dy) / L)) : 0;
          return !strands[g.id].ends?.includes(e) && Math.hypot(x - g.A[0] - dx * t, y - g.A[1] - dy * t) < reach && g.A[2] + (g.B[2] - g.A[2]) * t > q[2] + epsilon;
        });
      if (behind) { if (run.length > 1) out.push(run); run = []; } else run.push([x, y]);
    }
    if (run.length > 1) out.push(run);
    return out;
  }) : [];
  return { lines, balls: outlines };
}
