// core/faces.js
// Felt mellom linjer som møtes: linjene settes sammen til et nett, og hvert lukket felt i nettet finnes. Feltene kan så
// deles i celler, slik vingene til en øyenstikker er delt. DOM-fri.

import { area, centroid } from './convex.js';
import { insideRings } from './fillEngine.js';
import { SpatialHash } from './spatialHash.js';

const key = ([x, y]) => `${Math.round(x * 1e5)},${Math.round(y * 1e5)}`;

/** Flytter et endepunkt til nærmeste punkt på en av de andre linjene, så linjene henger sammen. */
export function snapTo(point, lines) {
  let best = null;
  let near = Infinity;
  for (const pl of lines) for (const q of pl) {
    const d = Math.hypot(q[0] - point[0], q[1] - point[1]);
    if (d < near) [near, best] = [d, q];
  }
  return best ?? point;
}

/** Setter inn et felles punkt der to linjer krysser hverandre. */
function crossed(lines) {
  const segs = lines.flatMap((pl, l) => pl.slice(1).map((q, i) => ({ l, i, a: pl[i], b: q, at: [] })));
  segs.forEach((s) => (s.box = [Math.min(s.a[0], s.b[0]), Math.min(s.a[1], s.b[1]), Math.max(s.a[0], s.b[0]), Math.max(s.a[1], s.b[1])]));
  const order = [...segs].sort((p, q) => p.box[0] - q.box[0]);
  for (let i = 0; i < order.length; i++) for (let j = i + 1; j < order.length && order[j].box[0] <= order[i].box[2]; j++) {
    const [s, t] = [order[i], order[j]];
    if (s.box[1] > t.box[3] || t.box[1] > s.box[3] || (s.l === t.l && Math.abs(s.i - t.i) < 2)) continue;
    const [ux, uy, vx, vy] = [s.b[0] - s.a[0], s.b[1] - s.a[1], t.b[0] - t.a[0], t.b[1] - t.a[1]];
    const d = ux * vy - uy * vx;
    if (Math.abs(d) < 1e-15) continue;
    const [wx, wy] = [t.a[0] - s.a[0], t.a[1] - s.a[1]];
    const [u, v] = [(wx * vy - wy * vx) / d, (wx * uy - wy * ux) / d];
    if (u < 0 || u > 1 || v < 0 || v > 1) continue;
    const p = [s.a[0] + ux * u, s.a[1] + uy * u];
    s.at.push([u, p]);
    t.at.push([v, p]);
  }
  const out = lines.map((pl) => [pl[0]]);
  for (const s of segs) out[s.l].push(...s.at.sort((p, q) => p[0] - q[0]).map((q) => q[1]), s.b);
  return out;
}

/** Alle lukkede felt i et nett av polylinjer. Linjene kan dele punkter eller krysse hverandre. Ytterområdet er ikke med. */
export function facesOf(list) {
  const lines = crossed(list);
  const nodes = new Map();
  const at = (p) => {
    const k = key(p);
    if (!nodes.has(k)) nodes.set(k, { p, to: new Set() });
    return k;
  };
  for (const pl of lines) for (let i = 1; i < pl.length; i++) {
    const [a, b] = [at(pl[i - 1]), at(pl[i])];
    if (a === b) continue;
    nodes.get(a).to.add(b);
    nodes.get(b).to.add(a);
  }
  // Løse ender hører ikke til noe felt
  for (const start of [...nodes.keys()]) {
    let k = start;
    while (k && nodes.get(k)?.to.size === 1) {
      const [next] = nodes.get(k).to;
      nodes.get(next).to.delete(k);
      nodes.delete(k);
      k = next;
    }
  }
  for (const n of nodes.values()) {
    n.around = [...n.to].sort((a, b) => {
      const [p, q] = [nodes.get(a).p, nodes.get(b).p];
      return Math.atan2(p[1] - n.p[1], p[0] - n.p[0]) - Math.atan2(q[1] - n.p[1], q[0] - n.p[0]);
    });
  }
  const seen = new Set();
  const out = [];
  for (const [from, n] of nodes) for (const to of n.around) {
    if (seen.has(`${from}|${to}`)) continue;
    const ring = [];
    let [a, b] = [from, to];
    while (!seen.has(`${a}|${b}`)) {
      seen.add(`${a}|${b}`);
      ring.push(nodes.get(a).p);
      const { around } = nodes.get(b);
      const next = around[(around.indexOf(a) - 1 + around.length) % around.length];
      [a, b] = [b, next];
    }
    if (ring.length > 2 && area(ring) > 1e-9) out.push(ring);
  }
  return out;
}

/** Klipper et felt og husker hvilken nabo hver kant vender mot (−1 er kanten av feltet). */
function cut({ poly, to }, a, n, mark) {
  const side = (p) => (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1];
  const out = { poly: [], to: [] };
  for (let i = 0; i < poly.length; i++) {
    const [P, Q] = [poly[i], poly[(i + 1) % poly.length]];
    const [sp, sq] = [side(P), side(Q)];
    if (sp <= 0) out.poly.push(P), out.to.push(to[i]);
    if ((sp < 0 && sq > 0) || (sp > 0 && sq < 0)) {
      const t = sp / (sp - sq);
      out.poly.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]);
      out.to.push(sp < 0 ? mark : to[i]);
    }
  }
  return out;
}

function around(ring, points) {
  const reach = Math.max(1e-6, Math.sqrt(Math.abs(area(ring)) / Math.max(1, points.length)) * 1.6);
  const hash = new SpatialHash(reach);
  points.forEach(([x, y], i) => hash.insert(x, y, i));
  return points.map((p, i) => {
    let cell = { poly: ring, to: ring.map(() => -1) };
    for (let r = reach * 2.5; ; r *= 2.5) {
      const near = [];
      hash.forEachNear(p[0], p[1], r, (e) => {
        if (e.item !== i) near.push([Math.hypot(e.x - p[0], e.y - p[1]), e]);
        return false;
      });
      near.sort((q, s) => q[0] - s[0]);
      cell = { poly: ring, to: ring.map(() => -1) };
      let done = near.length >= points.length - 1;
      for (const [d, e] of near) {
        if (cell.poly.length < 3) break;
        if (d / 2 > Math.max(...cell.poly.map((q) => Math.hypot(q[0] - p[0], q[1] - p[1])))) {
          done = true;
          break;
        }
        cell = cut(cell, [(p[0] + e.x) / 2, (p[1] + e.y) / 2], [e.x - p[0], e.y - p[1]], e.item);
      }
      if (done || cell.poly.length < 3) break;
    }
    return cell;
  });
}

/**
 * Deler et felt i celler rundt jevnt spredte punkter (Voronoi, jevnet ut med Lloyds metode).
 * size(x, y): ønsket bredde på cellene. Smale felt får én rad med celler på tvers, som trinnene i en stige.
 * @returns {{cells: Array<Array<[number, number]>>, walls: Array<[[number, number], [number, number]]>}} walls: hver vegg mellom to celler én gang
 */
export function cellsIn(ring, { size, steps = 3, rng }) {
  const xs = ring.map((q) => q[0]);
  const ys = ring.map((q) => q[1]);
  const [x0, y0, x1, y1] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  const whole = Math.abs(area(ring));
  const edge = ring.reduce((s, p, i) => s + Math.hypot(ring[(i + 1) % ring.length][0] - p[0], ring[(i + 1) % ring.length][1] - p[1]), 0);
  const wide = (2 * whole) / edge; // bredden, når feltet er langt og smalt
  const mid = size(...centroid(ring));
  const goal = wide < mid * 1.25 ? wide * Math.max(wide, mid * 0.75) : mid * mid;
  const n = Math.max(1, Math.min(4000, Math.round(whole / goal)));
  if (n < 2) return { cells: [ring], walls: [] };
  let points = [];
  let small = Infinity;
  for (let i = 0; i < 40; i++) small = Math.min(small, size(rng.range(x0, x1), rng.range(y0, y1)));
  for (let tries = 0; points.length < n && tries < n * 400; tries++) {
    const [x, y] = [rng.range(x0, x1), rng.range(y0, y1)];
    if (rng.random() > (small / size(x, y)) ** 2 || !insideRings([ring], x, y)) continue;
    points.push([x, y]);
  }
  if (points.length < 2) return { cells: [ring], walls: [] };
  let cells;
  for (let k = 0; ; k++) {
    cells = around(ring, points);
    if (k >= steps) break;
    points = points.map((p, i) => {
      if (cells[i].poly.length < 3) return p;
      const c = centroid(cells[i].poly);
      return insideRings([ring], ...c) ? c : p;
    });
  }
  const walls = [];
  cells.forEach(({ poly, to }, i) => poly.forEach((p, j) => {
    const q = poly[(j + 1) % poly.length];
    if (to[j] > i && insideRings([ring], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) walls.push([p, q]);
  }));
  return { cells: cells.map((c) => c.poly).filter((c) => c.length > 2), walls };
}
