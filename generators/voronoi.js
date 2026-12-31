// generators/voronoi.js
// Voronoi og Delaunay (Kategori 4 #1): frøpunkter, Delaunay-triangulering og Voronoi-celler
// (klippet mot margen), Lloyd-avslapning, innrykk, nøstede ringer, avrunding og skravering i cellene.

import { aroundTile } from '../core/tiles.js';
import { delaunay } from '../core/delaunay.js';
import { clipHalfPlane, centroid, inset, hatchConvex, closed, area } from '../core/convex.js';
import { chaikin } from '../core/polyline.js';
import { patternFill, MIXED_EXTRA_FILLS, FILL_PATTERNS, FILL_LABELS } from '../core/fillEngine.js';
import { ownFiller } from '../core/ownFill.js';

export const meta = {
  id: 'voronoi',
  name: 'Voronoi og Delaunay',
  // Kan lages som en flis uten synlig skjøt (core/tiles.js)
  tiles: (p) => p.distribution !== 'radial',
  category: 'Organisk og fraktal',
  params: [
    { key: 'pointCount', label: 'Antall punkter', type: 'range', min: 10, max: 800, step: 1, default: 120 },
    { key: 'distribution', label: 'Fordeling', type: 'select', options: ['random', 'jittered-grid', 'poisson-disc', 'radial', 'noise-weighted'], labels: { random: 'Tilfeldig', 'jittered-grid': 'Rutenett med skjelving', 'poisson-disc': 'Jevn (Poisson)', radial: 'Ringer fra midten', 'noise-weighted': 'Klynger (støy)' }, default: 'poisson-disc' },
    { key: 'relaxationSteps', label: 'Lloyd-avslapning (steg)', type: 'range', min: 0, max: 10, step: 1, default: 1 },
    { key: 'mode', label: 'Tegn', type: 'select', options: ['voronoi', 'delaunay', 'both', 'dual-nested'], labels: { voronoi: 'Voronoi-celler', delaunay: 'Delaunay-trekanter', both: 'Begge', 'dual-nested': 'Nøstede celler' }, default: 'voronoi' },
    { key: 'insetMm', label: 'Innrykk i cellene (mm)', type: 'range', min: 0, max: 6, step: 0.1, default: 0 },
    { key: 'nestedRings', label: 'Nøstede ringer', type: 'range', min: 0, max: 8, step: 1, default: 3, showIf: (p) => p.mode === 'dual-nested' || p.insetMm > 0 },
    { key: 'ringSpacingMm', label: 'Avstand mellom ringer (mm)', type: 'range', min: 0.4, max: 5, step: 0.1, default: 1.5, showIf: (p) => (p.mode === 'dual-nested' || p.insetMm > 0) && p.nestedRings > 0 },
    { key: 'cornerRounding', label: 'Avrunding av hjørner', type: 'range', min: 0, max: 3, step: 1, default: 0 },
    { key: 'cellHatching', label: 'Skraver cellene', type: 'checkbox', default: false },
    { key: 'cellFillPattern', label: 'Mønster i cellene', type: 'select', options: [...FILL_PATTERNS, 'mixed'], labels: { ...FILL_LABELS, mixed: 'Blandet' }, default: 'hand', showIf: { cellHatching: true } },
    { key: 'hatchSpacingMm', label: 'Skraveringsavstand (mm)', type: 'range', min: 0.4, max: 4, step: 0.05, default: 1.2, showIf: { cellHatching: true } },
    { key: 'hatchAngleMode', label: 'Skraveringsvinkel', type: 'select', options: ['fixed', 'random-per-cell', 'radial'], labels: { fixed: 'Fast vinkel', 'random-per-cell': 'Tilfeldig per celle', radial: 'Ut fra midten' }, default: 'random-per-cell', showIf: { cellHatching: true } },
    { key: 'hatchAngleDeg', label: 'Fast vinkel (°)', type: 'range', min: -90, max: 90, step: 1, default: 45, showIf: { cellHatching: true, hatchAngleMode: 'fixed' } },
    { key: 'hatchDensityByArea', label: 'Tettere skravering i små celler', type: 'checkbox', default: false, showIf: { cellHatching: true } },
    { key: 'hatchProbability', label: 'Andel celler som skraveres', type: 'range', min: 0, max: 1, step: 0.01, default: 0.5, showIf: { cellHatching: true } },
    { key: 'drawSeedPoints', label: 'Tegn frøpunktene', type: 'checkbox', default: false },
    { key: 'layerMode', label: 'Lag', type: 'select', options: ['single', 'edges-and-hatch', 'random-cells'], labels: { single: 'Ett lag', 'edges-and-hatch': 'Kanter og skravering hver for seg', 'random-cells': 'Cellene fordelt på tre lag' }, default: 'edges-and-hatch' },
  ],
};

function seeds(b, p, rng, noise) {
  const n = Math.round(p.pointCount);
  const pts = [];
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  if (p.distribution === 'jittered-grid') {
    const cols = Math.max(1, Math.round(Math.sqrt((n * b.w) / b.h)));
    const rows = Math.max(1, Math.round(n / cols));
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) pts.push([b.x + ((i + 0.5 + rng.range(-0.35, 0.35)) * b.w) / cols, b.y + ((j + 0.5 + rng.range(-0.35, 0.35)) * b.h) / rows]);
  } else if (p.distribution === 'radial') {
    pts.push([cx, cy]);
    const R = Math.hypot(b.w, b.h) / 2;
    const rings = Math.max(2, Math.round(Math.sqrt(n / 3)));
    for (let r = 1; r <= rings; r++) {
      const m = Math.round((n * r) / ((rings * (rings + 1)) / 2));
      const off = rng.range(0, 1);
      for (let k = 0; k < m; k++) {
        const a = ((k + off) / m) * Math.PI * 2;
        pts.push([cx + ((R * r) / rings) * Math.cos(a), cy + ((R * r) / rings) * Math.sin(a)]);
      }
    }
  } else if (p.distribution === 'poisson-disc') {
    const minD = Math.sqrt((b.w * b.h) / n) * 0.75;
    for (let t = 0; t < n * 40 && pts.length < n; t++) {
      const q = [b.x + rng.random() * b.w, b.y + rng.random() * b.h];
      if (pts.every((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) >= minD)) pts.push(q);
    }
  } else {
    for (let t = 0; pts.length < n && t < n * 50; t++) {
      const q = [b.x + rng.random() * b.w, b.y + rng.random() * b.h];
      if (p.distribution === 'noise-weighted' && rng.random() > noise.noise01(q[0] * 0.02, q[1] * 0.02, { octaves: 2 }) ** 3 * 2.5) continue;
      pts.push(q);
    }
  }
  return pts.filter(([x, y]) => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h);
}

/** Sømløs flis: cellene regnes ut med de samme punktene i alle nabofliser, og kan stikke ut over kanten. */
function tileCells(pts, b) {
  const wide = { x: b.x - b.w, y: b.y - b.h, w: 3 * b.w, h: 3 * b.h };
  const res = cells(aroundTile(pts, b), wide);
  return { ...res, cells: res.cells.slice(0, pts.length) };
}

function cells(pts, b) {
  const tris = delaunay(pts);
  const nb = pts.map(() => new Set());
  for (const [i, j, k] of tris) {
    nb[i].add(j).add(k);
    nb[j].add(i).add(k);
    nb[k].add(i).add(j);
  }
  const rect = [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]];
  return {
    tris,
    cells: pts.map((p, i) => {
      let poly = rect;
      for (const j of nb[i]) {
        const q = pts[j];
        const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
        poly = clipHalfPlane(poly, m, [q[0] - p[0], q[1] - p[1]]);
        if (poly.length < 3) break;
      }
      return poly;
    }),
  };
}

export function generate(ctx) {
  const { boundsMm: b, params: p, rng, noise } = ctx;
  const own = ownFiller(ctx);
  let pts = seeds(b, p, rng, noise);
  const all = ctx.tile ? tileCells : cells;
  const home = ([x, y]) => (ctx.tile ? [b.x + ((((x - b.x) % b.w) + b.w) % b.w), b.y + ((((y - b.y) % b.h) + b.h) % b.h)] : [x, y]);
  /** Samme nøkkel for en strek og for den samme streken i en naboflis. */
  const lineKey = (A, B) => {
    const [mx, my] = home([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]);
    const near = (v, a, size) => { const k = Math.round((v - a) * 50); return k >= Math.round(size * 50) ? 0 : k; };
    return `${near(mx, b.x, b.w)},${near(my, b.y, b.h)},${Math.round(Math.abs(A[0] - B[0]) * 50)},${Math.round(Math.abs(A[1] - B[1]) * 50)}`;
  };
  let res = all(pts, b);
  for (let s = 0; s < p.relaxationSteps; s++) {
    pts = res.cells.map((c, i) => (c.length >= 3 ? home(centroid(c)) : pts[i]));
    res = all(pts, b);
  }
  const edges = [];
  const hatch = [];
  const groups = [[], [], []];
  const round = (poly) => (p.cornerRounding > 0 ? chaikin(closed(poly), Math.round(p.cornerRounding)) : closed(poly));
  const drawVor = p.mode !== 'delaunay';
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const meanArea = (b.w * b.h) / Math.max(1, pts.length);
  const shared = new Map();
  res.cells.forEach((c, i) => {
    if (c.length < 3) return;
    const g = p.layerMode === 'random-cells' ? rng.int(0, 2) : 0;
    const target = p.layerMode === 'random-cells' ? groups[g] : edges;
    let base = inset(c, p.insetMm);
    if (drawVor && base.length >= 3) {
      if (p.insetMm === 0 && p.cornerRounding === 0 && p.layerMode !== 'random-cells') {
        // Felles kanter tegnes bare én gang
        for (let e = 0; e < base.length; e++) {
          const A = base[e];
          const B = base[(e + 1) % base.length];
          const ka = `${A[0].toFixed(3)},${A[1].toFixed(3)}`;
          const kb = `${B[0].toFixed(3)},${B[1].toFixed(3)}`;
          const key = ctx.tile ? lineKey(A, B) : ka < kb ? ka + '|' + kb : kb + '|' + ka;
          if (!shared.has(key)) shared.set(key, [A, B]);
        }
      } else target.push(round(base));
      const rings = p.mode === 'dual-nested' ? Math.max(1, Math.round(p.nestedRings)) : p.insetMm > 0 ? Math.round(p.nestedRings) : 0;
      for (let r = 1; r <= rings; r++) {
        const q = inset(base, r * p.ringSpacingMm);
        if (q.length < 3) break;
        target.push(round(q));
      }
    }
    if (p.cellHatching && base.length >= 3 && rng.random() < p.hatchProbability) {
      let ang = ((p.hatchAngleDeg ?? 45) * Math.PI) / 180;
      if (p.hatchAngleMode === 'random-per-cell') ang = rng.range(0, Math.PI);
      else if (p.hatchAngleMode === 'radial') ang = Math.atan2(pts[i][1] - cy, pts[i][0] - cx);
      const sp = p.hatchDensityByArea ? p.hatchSpacingMm * Math.max(0.5, Math.min(2.5, Math.sqrt(Math.abs(area(base)) / meanArea))) : p.hatchSpacingMm;
      const pat = p.cellFillPattern === 'mixed' ? rng.pick(['parallel', ...MIXED_EXTRA_FILLS]) : p.cellFillPattern || 'parallel';
      const cell = inset(base, 0.3);
      const split = p.layerMode === 'edges-and-hatch';
      own.fill({
        to: split ? hatch : target, layer: split ? 1 : g, name: split ? 'Skravering' : p.layerMode === 'random-cells' ? `Celler ${g + 1}` : 'Voronoi', rings: [cell], pattern: pat, spacing: sp, angle: ang,
        draw: () => (pat === 'parallel' ? hatchConvex(cell, ang, sp, rng.range(0, sp)) : patternFill(cell, pat, sp, ang, rng, noise)),
      });
    }
  });
  edges.push(...shared.values());
  if (p.mode === 'delaunay' || p.mode === 'both') {
    const seen = new Set();
    const at = ctx.tile ? aroundTile(pts, b) : pts;
    for (const [i, j, k] of res.tris)
      for (const [a, c] of [[i, j], [j, k], [k, i]]) {
        if (ctx.tile && a >= pts.length && c >= pts.length) continue;
        const key = ctx.tile ? lineKey(at[a], at[c]) : a < c ? `${a},${c}` : `${c},${a}`;
        if (seen.has(key)) continue;
        seen.add(key);
        (p.layerMode === 'edges-and-hatch' && p.mode === 'both' ? hatch : edges).push([at[a], at[c]]);
      }
  }
  if (p.drawSeedPoints) for (const [x, y] of pts) edges.push(Array.from({ length: 9 }, (_, k) => [x + 0.4 * Math.cos((k / 8) * 2 * Math.PI), y + 0.4 * Math.sin((k / 8) * 2 * Math.PI)]));
  if (p.layerMode === 'random-cells') return groups.map((g, i) => ({ layerIndex: i, name: `Celler ${i + 1}`, polylines: i === 0 ? [...g, ...edges, ...hatch] : g })).filter((l) => l.polylines.length).concat(own.guides);
  if (p.layerMode === 'edges-and-hatch') return [{ layerIndex: 0, name: 'Kanter', polylines: edges }, { layerIndex: 1, name: p.mode === 'both' ? 'Trekanter og skravering' : 'Skravering', polylines: hatch }].filter((l) => l.polylines.length).concat(own.guides);
  return [{ layerIndex: 0, name: 'Voronoi', polylines: [...edges, ...hatch] }, ...own.guides];
}
