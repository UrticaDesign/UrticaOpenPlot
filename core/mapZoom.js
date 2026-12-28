// core/mapZoom.js
// Zoomer kartet inn til én ting: øya eller stedet kartet viser, eller det brukeren peker på. DOM-fri.

import { localMeters } from './geoProjection.js';
import { distanceInside } from './fillEngine.js';

/** Ligger punktet [lat, lon] inne i ringen? */
function inRing(ring, lat, lon) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [y0, x0] = ring[j], [y1, x1] = ring[i];
    if (y1 > lat !== y0 > lat && lon < ((x0 - x1) * (lat - y1)) / (y0 - y1) + x1) inside = !inside;
  }
  return inside;
}

const areaOf = (ring) => {
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
  return Math.abs(a / 2);
};

/** Øya punktet ligger på, eller null når landet fortsetter ut av kartdataene. */
export function islandAt(mapData, lat, lon) {
  const land = mapData?.land;
  if (!land?.rings?.length) return null;
  const [s, w, n, e] = land.frame;
  const edge = 1e-5;
  let best = null;
  for (const ring of land.rings) {
    if (!inRing(ring, lat, lon)) continue;
    // Land som når kanten av kartdataene, er ikke en hel øy
    if (ring.some(([la, lo]) => la <= s + edge || la >= n - edge || lo <= w + edge || lo >= e - edge)) return null;
    if (!best || areaOf(ring) > areaOf(best)) best = ring;
  }
  return best;
}

/** Den største hele øya som har noe av seg innenfor halve radien fra midten av kartet. */
function mainIsland(mapData, lat, lon, radiusKm) {
  const { toMeters } = localMeters(lat, lon);
  let best = null;
  for (const ring of mapData?.land?.rings || []) {
    if (!ring.some(([la, lo]) => Math.hypot(...toMeters(la, lo)) < radiusKm * 500)) continue;
    if ((!best || areaOf(ring) > areaOf(best)) && islandAt(mapData, ...insidePoint(ring))) best = ring;
  }
  return best;
}

/** Et punkt like innenfor kanten av ringen. */
function insidePoint(ring) {
  for (let i = 1; i < ring.length; i++) {
    const [a, b] = [ring[i - 1], ring[i]];
    for (const k of [1e-6, -1e-6]) {
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const p = [(a[0] + b[0]) / 2 + ((b[1] - a[1]) / d) * k, (a[1] + b[1]) / 2 - ((b[0] - a[0]) / d) * k];
      if (inRing(ring, ...p)) return p;
    }
  }
  return ring[0];
}

/** Det kartet handler om: øya i midten, ellers den største hele øya nær midten. null når kartet ikke viser én øy. */
export const mainObject = (mapData, lat, lon, radiusKm) => {
  const island = islandAt(mapData, lat, lon);
  if (island) return island;
  // Er det fastland i midten, finnes det ingen enkelt ting å velge
  if ((mapData?.land?.rings || []).some((r) => inRing(r, lat, lon))) return null;
  return mainIsland(mapData, lat, lon, radiusKm);
};

/** Det brukeren peker på: den minste flaten (bygning, innsjø, skog, park …) under punktet, ellers øya. */
export function objectAt(mapData, lat, lon) {
  let best = null, size = Infinity;
  for (const w of mapData?.ways || []) {
    if (!w.closed || w.coords.length < 4 || !['building', 'water', 'nature', 'park', 'other'].includes(w.kind)) continue;
    if (!inRing(w.coords, lat, lon)) continue;
    const a = areaOf(w.coords);
    if (a < size) [best, size] = [w.coords, a];
  }
  return best || islandAt(mapData, lat, lon);
}

/**
 * Formen uten lange, smale odder: en sandtange på noen få meter skal ikke bestemme hvor stor øya blir på arket.
 * Returnerer punkter langs kanten av det som er igjen (pts er i meter). Er odden en stor del av formen, tas alt med.
 */
function bodyOf(pts) {
  const N = 180;
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = xs.reduce((p, q) => Math.min(p, q)), x1 = xs.reduce((p, q) => Math.max(p, q)), y0 = ys.reduce((p, q) => Math.min(p, q)), y1 = ys.reduce((p, q) => Math.max(p, q));
  const cell = Math.max(x1 - x0, y1 - y0) / N;
  if (!(cell > 0)) return pts;
  const W = Math.ceil((x1 - x0) / cell) + 2, H = Math.ceil((y1 - y0) / cell) + 2;
  const at = (i, j) => [x0 + (i - 0.5) * cell, y0 + (j - 0.5) * cell];
  const inside = new Uint8Array(W * H);
  let whole = 0;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (inRing(pts, ...at(i, j))) whole += inside[j * W + i] = 1;
  const r = cell * 4;
  const dist = distanceInside(inside, W, H, cell);
  // Avstanden til kjernen: det som ligger nærmere enn r, hører til selve formen
  const away = distanceInside(Uint8Array.from(dist, (d) => (d >= r ? 0 : 1)), W, H, cell);
  const kept = [];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (inside[j * W + i] && away[j * W + i] <= r * 1.5) kept.push(at(i, j));
  return kept.length > whole * 0.95 ? kept : pts;
}

/**
 * Midtpunktet og radien som får formen til å fylle feltet. o: { boundsMm, rotationDeg, round (sirkel eller
 * sekskant), roundMm (radien på sirkelen), minKm, maxKm }
 */
export function fitObject(ring, { boundsMm: b, rotationDeg = 0, round = false, roundMm = Math.min(b.w, b.h) / 2, minKm = 0.1, maxKm = 30 }) {
  const [lat, lon] = ring[0];
  const geo = localMeters(lat, lon);
  const a = (rotationDeg * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
  // Samme akser som arket: x mot høyre, y nedover
  const pts = bodyOf(ring.map(([la, lo]) => {
    const [e, n] = geo.toMeters(la, lo);
    return [e * ca + n * sa, e * sa - n * ca];
  }));
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const [x0, x1, y0, y1] = [xs.reduce((p, q) => Math.min(p, q)), xs.reduce((p, q) => Math.max(p, q)), ys.reduce((p, q) => Math.min(p, q)), ys.reduce((p, q) => Math.max(p, q))];
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const air = 0.97; // litt luft mot kanten
  const far = pts.reduce((m, [x, y]) => Math.max(m, Math.hypot(x - cx, y - cy)), 0);
  const mmPerMeter = air * (round ? roundMm / Math.max(1, far) : Math.min(b.w / Math.max(1, x1 - x0), b.h / Math.max(1, y1 - y0)));
  const [clat, clon] = geo.toLatLon(cx * ca + cy * sa, cx * sa - cy * ca);
  return { lat: clat, lon: clon, radiusKm: Math.max(minKm, Math.min(maxKm, Math.min(b.w, b.h) / 2 / mmPerMeter / 1000)) };
}
