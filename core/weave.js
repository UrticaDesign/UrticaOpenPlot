// core/weave.js
// Bånd som slynger seg over og under hverandre langs frie linjer: treenighetsknuten, dyr i slyng og bånd på portaler. DOM-fri.

import { cutAway } from './woodDetails.js';

const hit = (a, b, c, d) => {
  const [rx, ry, sx, sy] = [b[0] - a[0], b[1] - a[1], d[0] - c[0], d[1] - c[1]];
  const k = rx * sy - ry * sx;
  if (Math.abs(k) < 1e-12) return null;
  const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / k;
  const u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / k;
  return t >= 0 && t < 1 && u >= 0 && u < 1 ? [t, u] : null;
};
const closed = (pl) => Math.hypot(pl[0][0] - pl.at(-1)[0], pl[0][1] - pl.at(-1)[1]) < 1e-6;

/** Kanten på hver side av linjen. width(u): halve bredden, u fra 0 til 1. */
function sides(pl, width) {
  const n = pl.length;
  const loop = closed(pl);
  const [left, right] = [[], []];
  for (let i = 0; i < n; i++) {
    const a = i ? pl[i - 1] : loop ? pl[n - 2] : pl[0];
    const c = i < n - 1 ? pl[i + 1] : loop ? pl[1] : pl[n - 1];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
    const w = width(i / (n - 1));
    left.push([pl[i][0] + (-(c[1] - a[1]) / l) * w, pl[i][1] + ((c[0] - a[0]) / l) * w]);
    right.push([pl[i][0] - (-(c[1] - a[1]) / l) * w, pl[i][1] - ((c[0] - a[0]) / l) * w]);
  }
  return [left, right];
}

/**
 * @param {Array<{ pts: number[][], width: (u:number)=>number, middle?: boolean }>} bands  tett punkterte linjer. Like endepunkter gir et lukket bånd.
 * @returns {{ edges: polylines, middles: polylines, cells: rings }} edges: kantene, brutt der båndet går under
 */
export function weave(bands) {
  // Kryssene. Hvert kryss har to merker, ett på hver linje, og de peker på hverandre
  const marks = bands.map(() => []);
  bands.forEach((A, i) => bands.slice(i).forEach((B, off) => {
    const j = i + off;
    for (let s = 1; s < A.pts.length; s++) for (let t = i === j ? s + 2 : 1; t < B.pts.length; t++) {
      if (i === j && s === 1 && t === A.pts.length - 1 && closed(A.pts)) continue;
      const q = hit(A.pts[s - 1], A.pts[s], B.pts[t - 1], B.pts[t]);
      if (!q) continue;
      const [m, twin] = [{ at: s - 1 + q[0] }, { at: t - 1 + q[1] }];
      [m.twin, twin.twin] = [twin, m];
      marks[i].push(m);
      marks[j].push(twin);
    }
  }));
  // Annenhver gang over og under. Er et kryss alt bestemt fra det andre båndet, retter dette båndet seg etter det.
  for (const list of marks) {
    list.sort((x, y) => x.at - y.at);
    const known = list.findIndex((m) => m.over !== undefined);
    let over = known < 0 || (known % 2 === 0) === list[known].over;
    for (const m of list) {
      if (m.over === undefined) [m.over, m.twin.over] = [over, !over];
      over = !m.over;
    }
  }
  const edges = [];
  const middles = [];
  const cells = [];
  const pieces = [];
  bands.forEach(({ pts, width, middle }, i) => {
    const [left, right] = sides(pts, width);
    const n = pts.length;
    const list = marks[i];
    const cuts = [0, ...list.slice(1).map((m, k) => Math.round((m.at + list[k].at) / 2)), n - 1];
    for (let k = 0; k + 1 < cuts.length; k++) {
      const [a, c] = [cuts[k], cuts[k + 1]];
      if (c <= a) continue;
      const m = list[k];
      const [l, r] = [left.slice(a, c + 1), right.slice(a, c + 1)];
      const cell = [...l, ...r.slice().reverse(), l[0]];
      const piece = { lines: [l, r], mid: middle ? pts.slice(a, c + 1) : null, m };
      pieces.push(piece);
      if (m) m.cell = cell;
      cells.push(cell);
    }
    if (!closed(pts)) for (const e of [0, n - 1]) if (width(e ? 1 : 0) > 1e-3) edges.push([left[e], right[e]]);
  });
  for (const { lines, mid, m } of pieces) {
    const above = m && !m.over && m.twin.cell ? [{ ring: m.twin.cell }] : [];
    edges.push(...cutAway(lines, above));
    if (mid) middles.push(...cutAway([mid], above));
  }
  return { edges, middles, cells };
}
