// core/blochFish.js
// Fisken på Blochs plansje CCCCIII som ren strektegning. Omrisset og hodet følger skannet (core/blochFishData.js).
// Skjellene og finnestrålene regnes ut, så antallet kan endres: skjellene ligger i rader som følger rygg og buk,
// og strålene går fra festet til kanten av finnen, slik de gjør på plansjen.

import { FISH_BODY, FISH_FINS, FISH_PROFILE } from './blochFishData.js';

/** Jevn kurve gjennom punktene (Catmull–Rom). */
export function smoothLine(pts, per = 8, closed = false) {
  const n = pts.length;
  if (n < 3) return pts.map((q) => [...q]);
  const at = (i) => (closed ? pts[((i % n) + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  const out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < per; k++) {
      const t = k / per;
      const [t2, t3] = [t * t, t * t * t];
      out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
    }
  }
  out.push(closed ? [...out[0]] : [...pts[n - 1]]);
  return out;
}

export function insidePolygon(poly, x, y) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Deler en linje der `keep` slår om, og beholder bitene der den er sann. */
export function keepWhere(line, keep) {
  const out = [];
  let run = [];
  for (const q of line) {
    if (keep(q[0], q[1])) run.push(q);
    else {
      if (run.length > 1) out.push(run);
      run = [];
    }
  }
  if (run.length > 1) out.push(run);
  return out;
}

const circle = (cx, cy, r, n = 40) => Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.cos((i / n) * 2 * Math.PI), cy + r * Math.sin((i / n) * 2 * Math.PI)]);

// Satt for hånd etter skannet
const PECTORAL = [[1212, 278], [1260, 300], [1330, 350], [1400, 410], [1452, 462], [1442, 490], [1400, 497], [1340, 490], [1305, 470], [1285, 420], [1262, 350], [1235, 300]];
const PECTORAL_ROOT = [1449, 477];
const GILL_COVER = [[1524, 208], [1530, 250], [1500, 282], [1457, 315], [1447, 365], [1450, 410], [1470, 445], [1505, 475], [1560, 495], [1600, 500]];
const HEAD_LINES = [
  [[1570, 300], [1545, 350], [1540, 400], [1560, 435], [1610, 455], [1670, 460], [1700, 455]], // forgjellelokket
  [[1645, 295], [1615, 330], [1605, 370], [1615, 410], [1650, 430], [1695, 430], [1702, 410]], // kinnet
  [[1840, 300], [1815, 360], [1800, 390], [1710, 415], [1695, 408]], // overkjeven
  [[1845, 335], [1840, 385], [1800, 420], [1750, 445], [1700, 462], [1600, 495]], // underkjeven
];
const EYE = [1735, 307];
const LATERAL = [[352, 368], [500, 345], [800, 320], [1100, 297], [1480, 290]];
/** Festet til hver finne, og retningen strålene har forrest og bakerst. */
const FIN_RAYS = {
  dorsal: { from: [-190, -165], to: [-120, -80] },
  anal: { from: [-203, 153], to: [-100, 40] },
  pelvic: { from: [-163, 188], to: [-70, 117] },
  caudal: { from: [-305, -70], to: [-325, 60] },
};

const NOTCH = [12, FISH_PROFILE[12][0]];
const profileAt = (x) => {
  const P = FISH_PROFILE;
  const f = Math.max(0, Math.min(P.length - 1.0001, (x - P[0][0]) / 10));
  const i = Math.floor(f);
  const t = f - i;
  const top = P[i][1] + (P[i + 1][1] - P[i][1]) * t;
  // Bak gattfinnen har omrisset et hakk. Der følger buken en rett linje, slik halen gjør på plansjen.
  if (x < NOTCH[1]) return [top, P[0][2] + ((P[NOTCH[0]][2] - P[0][2]) * (x - P[0][0])) / (NOTCH[1] - P[0][0])];
  return [top, P[i][2] + (P[i + 1][2] - P[i][2]) * t];
};
const gillX = (() => {
  const g = smoothLine(GILL_COVER, 10);
  return (y) => {
    let best = Infinity;
    for (let i = 1; i < g.length; i++) {
      const [a, b] = [g[i - 1], g[i]];
      if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) best = Math.min(best, a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]));
    }
    return best === Infinity ? (y < g[0][1] ? g[0][0] + (g[0][1] - y) * 0.4 : g[g.length - 1][0]) : best;
  };
})();

function finRays(key, gap) {
  const edge = FISH_FINS[key];
  const [a, b] = [edge[0], edge[edge.length - 1]];
  const { from, to } = FIN_RAYS[key];
  const [a0, a1] = [Math.atan2(from[1], from[0]), Math.atan2(to[1], to[0])];
  let turn = a1 - a0;
  if (turn > Math.PI) turn -= 2 * Math.PI;
  if (turn < -Math.PI) turn += 2 * Math.PI;
  const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / gap));
  const rays = [];
  for (let i = 0; i <= n; i++) {
    const t = (i + 0.0) / n;
    const ang = a0 + turn * t;
    const [dx, dy] = [Math.cos(ang), Math.sin(ang)];
    const [x0, y0] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    let s = 4;
    let last = 0;
    let out = 0;
    // Følger strålen til den forlater finnen. Tåler at den starter et par enheter utenfor.
    for (; s < 900 && out < 8; s += 2) {
      if (insidePolygon(edge, x0 + dx * s, y0 + dy * s)) {
        last = s;
        out = 0;
      } else if (last) out++;
      else if (s > 30) break;
    }
    if (last > 12) rays.push([[x0, y0], [x0 + dx * last, y0 + dy * last]]);
  }
  return rays;
}

function pectoralRays(gap) {
  const [ox, oy] = PECTORAL_ROOT;
  const [a0, a1] = [Math.atan2(278 - oy, 1212 - ox), Math.atan2(492 - oy, 1330 - ox) - 2 * Math.PI];
  const n = Math.max(3, Math.round((Math.abs(a1 - a0) * 170) / gap));
  const poly = smoothLine(PECTORAL, 6, true);
  const rays = [];
  for (let i = 1; i < n; i++) {
    const ang = a0 + ((a1 - a0) * i) / n;
    const [dx, dy] = [Math.cos(ang), Math.sin(ang)];
    let last = 0;
    for (let s = 26; s < 400; s += 2) if (insidePolygon(poly, ox + dx * s, oy + dy * s)) last = s;
    if (last > 40) rays.push([[ox + dx * 24, oy + dy * 24], [ox + dx * last, oy + dy * last]]);
  }
  return { poly, rays };
}

/**
 * @param {object} o rows: rader med skjell fra rygg til buk · rayGap: avstand mellom finnestrålene (enheter i skannet) ·
 *   level: 1 omriss, 2 også skjell og stråler, 3 også striper i skjellene · lateral: sidelinjen
 * @returns {{main: number[][][], scales: number[][][], rays: number[][][], fine: number[][][]}}
 */
export function blochFish({ rows = 11, rayGap = 9, level = 2, lateral = true } = {}) {
  const pect = pectoralRays(rayGap);
  const freeOfFin = (x, y) => !insidePolygon(pect.poly, x, y);
  const gill = smoothLine(GILL_COVER, 10);
  const main = [smoothLine(FISH_BODY, 3, true), ...Object.values(FISH_FINS).map((f) => f.map((q) => [...q])), pect.poly, gill, circle(EYE[0], EYE[1], 33), circle(EYE[0], EYE[1], 21, 28)];
  const out = { main, scales: [], rays: [], fine: [] };
  if (level < 2) return out;

  out.main.push(...HEAD_LINES.map((l) => smoothLine(l, 8)));
  for (const key of Object.keys(FISH_FINS)) out.rays.push(...finRays(key, rayGap));
  out.rays.push(...pect.rays);
  if (lateral) out.scales.push(...keepWhere(smoothLine(LATERAL, 12), freeOfFin));

  // Skjell: kolonner fra gjellelokket mot halen, annenhver kolonne forskjøvet en halv rad. Buen er den frie kanten.
  const R = Math.max(3, Math.round(rows));
  const dv = 1 / R;
  const onBody = (x, y) => x < gillX(y) - 3 && freeOfFin(x, y);
  let x = 1500;
  for (let k = 0; x > FISH_PROFILE[0][0] + 12; k++) {
    const [top, bot] = profileAt(x);
    const s = Math.max(7, 0.62 * dv * (bot - top));
    for (let i = -1; i <= R; i++) {
      const vc = (i + 0.5 + (k % 2) / 2) * dv;
      const arc = [];
      for (let j = 0; j <= 12; j++) {
        const t = j / 12;
        const v = vc - dv / 2 + dv * t;
        const px = x - s * Math.sin(Math.PI * t) ** 0.8;
        const [tp, bt] = profileAt(px);
        arc.push([px, tp + v * (bt - tp), v]);
      }
      out.scales.push(...keepWhere(arc, (ax, ay) => onBody(ax, ay)).map((run) => run.filter((q) => q[2] >= 0.01 && q[2] <= 0.99).map(([ax, ay]) => [ax, ay])).filter((run) => run.length > 1));
      if (level >= 3 && s > 13 && vc > 0.06 && vc < 0.94) {
        const [tp, bt] = profileAt(x - s * 0.5);
        const cy = tp + vc * (bt - tp);
        for (const a of [-0.45, 0, 0.45]) {
          const line = [[x - s * 0.42, cy + a * 2], [x - s * 0.8, cy + Math.sin(a) * s * 0.4]];
          if (line.every(([ax, ay]) => onBody(ax, ay))) out.fine.push(line);
        }
      }
    }
    x -= s;
  }
  if (level >= 3) {
    out.fine.push(circle(EYE[0], EYE[1], 11, 20), circle(EYE[0], EYE[1], 40, 44).slice(6, 30));
    // Hver finnestråle deler seg i to mot kanten, som i stikket
    for (const [a, b] of out.rays.slice()) {
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const len = Math.hypot(dx, dy);
      if (len < 60) continue;
      const side = Math.min(2.2, rayGap * 0.25);
      out.fine.push([[a[0] + dx * 0.55, a[1] + dy * 0.55], [b[0] - (dy / len) * side - dx * 0.03, b[1] + (dx / len) * side - dy * 0.03]]);
    }
  }
  return out;
}
