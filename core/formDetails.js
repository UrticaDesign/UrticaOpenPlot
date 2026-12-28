// core/formDetails.js
// Det i et bilde som ikke er form, men tegning: mørke felt med klar kant (øyne, flekker, sugekopper), små prikker,
// og retningen på strekene når bildet selv er et stikk eller en pennetegning. Skraveringen tegner feltene for seg,
// og lar linjene rundt gå rolig forbi.

import { sampleGrid } from './edgeTrace.js';
import { gaussianBlur, sobel } from './imageFilters.js';
import { isolines, polygonArea } from './marchingSquares.js';
import { chaikin, length, simplify } from './polyline.js';

const smoothstep = (a, b, v) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Lukkede linjer med rund nok form og riktig størrelse. */
function blobs(grid, level, minArea, maxArea, minRound) {
  const out = [];
  for (const l of isolines(grid, level)) {
    const [p, q] = [l[0], l[l.length - 1]];
    if (l.length < 5 || Math.hypot(p[0] - q[0], p[1] - q[1]) > grid.cellMm) continue;
    const area = polygonArea(l);
    if (area < minArea || area > maxArea || (4 * Math.PI * area) / length(l) ** 2 < minRound) continue;
    let x = 0;
    let y = 0;
    for (const pt of l) {
      x += pt[0] / l.length;
      y += pt[1] / l.length;
    }
    out.push({ line: l, x, y, area, r: Math.sqrt(area / Math.PI) });
  }
  return out;
}

/**
 * @param boundsMm  tegneområdet
 * @param dark      mørkhet (x, y) => 0..1
 * @returns {
 *   spots: [{ line, x, y, tone }]   mørke felt med omriss
 *   dots: [{ x, y, angle, len }]    små prikker i lyse flater
 *   dark(x, y)                      mørkheten når feltene og prikkene er tatt bort
 *   drawn(x, y) => [cos 2a, sin 2a, vekt]   retningen på strekene i et stikk, vekt 0 der det ikke er noen
 * }
 */
export function formDetails(boundsMm, dark, { spots: wantSpots = true, dots: wantDots = true, cellMm = 0.2 } = {}) {
  const grid = sampleGrid(boundsMm, cellMm, dark);
  const { cols: W, rows: H, x0, y0, data } = grid;
  const N = W * H;
  const soft = (a, mm) => gaussianBlur(a, W, H, mm / cellMm);
  const cellAt = (x, y) => Math.max(0, Math.min(H - 1, Math.floor((y - y0) / cellMm))) * W + Math.max(0, Math.min(W - 1, Math.floor((x - x0) / cellMm)));
  const minus = (a, b) => ({ ...grid, data: a.map((v, i) => v - b[i]) });

  const spots = [];
  if (wantSpots) {
    const tone = soft(data, 0.35);
    const rel = minus(tone, soft(data, 2.2));
    // Felt som ligger tett, flyter sammen ved lav grense. Da deles de ved å heve den
    for (const level of [0.1, 0.14, 0.19, 0.25, 0.32])
      for (const b of blobs(rel, level, 2.2, 60, 0.68)) {
        const i = cellAt(b.x, b.y);
        if (tone[i] < 0.42 || rel.data[i] < 0.2) continue;
        if (spots.some((s) => Math.hypot(s.x - b.x, s.y - b.y) < s.r + b.r * 0.5)) continue;
        // Feltet skal være mørkt over det hele, ikke bare en liten prikk i midten
        let sum = data[i];
        for (let k = 0; k < 16; k++) sum += data[cellAt(b.x + Math.cos(k * 2.4) * b.r * 0.75, b.y + Math.sin(k * 2.4) * b.r * 0.75)];
        if (sum / 17 < 0.42) continue;
        spots.push({ ...b, line: chaikin(simplify(b.line, 0.06), 2), tone: tone[i] });
      }
  }
  const small = [];
  const dots = [];
  if (wantDots) {
    const fine = soft(data, 0.12);
    const around = soft(data, 1.4);
    for (const b of blobs(minus(fine, soft(data, 0.9)), 0.13, 0.08, 1.4, 0.55)) {
      const i = cellAt(b.x, b.y);
      if (fine[i] < 0.35 || spots.some((s) => Math.hypot(s.x - b.x, s.y - b.y) < s.r + 0.5)) continue;
      // En prikk ligger for seg selv. Er det mørkt like ved, er den en bit av en strek eller en bokstav
      let close = 0;
      for (let k = 0; k < 12; k++) {
        const a = (k * Math.PI) / 6;
        const reach = b.r * 1.4 + 0.35;
        if (fine[cellAt(b.x + Math.cos(a) * reach, b.y + Math.sin(a) * reach)] > 0.3) close++;
      }
      if (close > 1) continue;
      small.push(b);
      if (around[i] > 0.3) continue; // i skraverte flater er prikkene en del av tonen
      // Lengste akse gir retningen på prikken, så den tegnes som en liten strek
      let [xx, yy, xy] = [0, 0, 0];
      for (const [px, py] of b.line) {
        xx += (px - b.x) ** 2;
        yy += (py - b.y) ** 2;
        xy += (px - b.x) * (py - b.y);
      }
      dots.push({ x: b.x, y: b.y, angle: Math.atan2(2 * xy, xx - yy) / 2, len: Math.max(0.65, Math.min(1.3, b.r * 2.2)) });
    }
    // Så mange prikker er korn eller raster i trykket, ikke noe som er tegnet
    if (dots.length > (boundsMm.w * boundsMm.h) / 25) dots.length = 0;
  }

  // Ta bort feltene og prikkene, og fyll hullene med tonen rundt
  let clean = data;
  if (spots.length || small.length) {
    const keep = new Float32Array(N).fill(1);
    for (const b of [...spots, ...small]) {
      let far = 0;
      for (const [px, py] of b.line) far = Math.max(far, Math.hypot(px - b.x, py - b.y));
      const grow = b.area > 1.4 ? 0.45 : 0.2;
      const n = Math.max(24, b.line.length);
      const reach = new Float32Array(n).fill(b.r * 0.5);
      for (const [px, py] of b.line) {
        const k = Math.floor(((Math.atan2(py - b.y, px - b.x) + Math.PI) / (2 * Math.PI)) * 24) % 24;
        reach[k] = Math.max(reach[k], Math.hypot(px - b.x, py - b.y));
      }
      const R = Math.ceil((far + grow) / cellMm);
      const ci = Math.floor((b.x - x0) / cellMm);
      const cj = Math.floor((b.y - y0) / cellMm);
      for (let j = Math.max(0, cj - R); j <= Math.min(H - 1, cj + R); j++)
        for (let i = Math.max(0, ci - R); i <= Math.min(W - 1, ci + R); i++) {
          const dx = x0 + (i + 0.5) * cellMm - b.x;
          const dy = y0 + (j + 0.5) * cellMm - b.y;
          const k = Math.floor(((Math.atan2(dy, dx) + Math.PI) / (2 * Math.PI)) * 24) % 24;
          if (Math.hypot(dx, dy) <= reach[k] + grow) keep[j * W + i] = 0;
        }
    }
    const sum = soft(data.map((v, i) => v * keep[i]), 1);
    const weight = soft(keep, 1);
    clean = data.map((v, i) => (keep[i] ? v : weight[i] > 0.01 ? sum[i] / weight[i] : 0));
  }

  // Retningen på strekene i et stikk: samme vei over et større område, og med tydelig kontrast
  const { gx, gy } = sobel(soft(clean, 0.12), W, H);
  const over = (f) => soft(Float32Array.from({ length: N }, (_, i) => f(i)), 1.3);
  const A = over((i) => gx[i] * gx[i]);
  const B = over((i) => gy[i] * gy[i]);
  const C = over((i) => gx[i] * gy[i]);
  return {
    spots,
    dots,
    dark: (x, y) => clean[cellAt(x, y)],
    drawn: (x, y) => {
      const i = cellAt(x, y);
      const sum = A[i] + B[i];
      const u = A[i] - B[i];
      const v = 2 * C[i];
      const l = Math.hypot(u, v);
      if (l < 1e-9) return [0, 0, 0];
      return [-u / l, -v / l, smoothstep(0.25, 0.55, l / sum) * (sum / (sum + 0.05))];
    },
  };
}

/** Parallelle strøk inne i et lukket felt, som begynner og slutter i omrisset. */
export function hatchSpot(line, angle, spacing) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const pts = line.map(([x, y]) => [x * c + y * s, y * c - x * s]);
  let lo = Infinity;
  let hi = -Infinity;
  for (const p of pts) {
    lo = Math.min(lo, p[1]);
    hi = Math.max(hi, p[1]);
  }
  const n = Math.max(1, Math.round((hi - lo) / spacing));
  const out = [];
  for (let k = 0; k < n; k++) {
    const v = lo + ((k + 0.5) * (hi - lo)) / n;
    const hits = [];
    for (let i = 0; i < pts.length; i++) {
      const [p, q] = [pts[i], pts[(i + 1) % pts.length]];
      if (p[1] <= v !== q[1] <= v) hits.push(p[0] + ((v - p[1]) / (q[1] - p[1])) * (q[0] - p[0]));
    }
    hits.sort((a, b) => a - b);
    for (let i = 0; i + 1 < hits.length; i += 2) if (hits[i + 1] - hits[i] > 0.5) out.push([hits[i], hits[i + 1]].map((u) => [u * c - v * s, u * s + v * c]));
  }
  return out;
}
