// core/demTiles.js
// Høydedata for et eget område: hvilke fliser som hentes fra Mapterhorn (512 px, samler landenes egne terrengmodeller,
// i Danmark Danmarks Højdemodel), hvordan de settes sammen, og hvilke land som skal krediteres. DOM-fri.

import { lonLatToPixel } from './geoProjection.js';

const TILE = 512;
export const MAX_DEM_TILES = 42;

/** Fliser som dekker (lat, lon) ± radius, så detaljert som mulig uten å hente flere enn MAX_DEM_TILES.
 * Svaret er i piksler på 512 px-fliser, som er ett nivå finere enn vanlige 256 px-fliser. */
export function demPlan(lat, lon, radiusKm, maxZoom = 15) {
  const dlat = radiusKm / 110.54;
  const dlon = radiusKm / (111.32 * Math.cos((lat * Math.PI) / 180));
  let plan = null;
  for (let z = 6; z <= maxZoom; z++) {
    const [x0, y0] = lonLatToPixel(lon - dlon, lat + dlat, z + 1).map(Math.floor);
    const [x1, y1] = lonLatToPixel(lon + dlon, lat - dlat, z + 1).map(Math.ceil);
    const tiles = [];
    for (let y = Math.floor(y0 / TILE); y <= Math.floor((y1 - 1) / TILE); y++)
      for (let x = Math.floor(x0 / TILE); x <= Math.floor((x1 - 1) / TILE); x++) tiles.push({ z, x, y });
    if (plan && tiles.length > MAX_DEM_TILES) break;
    plan = { zoom: z + 1, x0, y0, w: x1 - x0, h: y1 - y0, tiles };
  }
  return plan;
}

/** Legger en ferdig dekodet flis inn i høydemodellen. */
export function placeTile(dem, { x, y }, heights, size = TILE) {
  const ox = x * size - dem.x0;
  const oy = y * size - dem.y0;
  const from = Math.max(0, -ox);
  const to = Math.min(size, dem.w - ox);
  if (to <= from) return;
  for (let py = Math.max(0, -oy); py < size && oy + py < dem.h; py++) dem.data.set(heights.subarray(py * size + from, py * size + to), (oy + py) * dem.w + ox + from);
}

/** Terrengmodellene har 0 i havet. Der settes dybden fra den grove modellen inn, når den har en. */
export function addDepths(dem, coarse) {
  const k = 2 ** (coarse.zoom - dem.zoom);
  for (let y = 0; y < dem.h; y++) {
    const cy = Math.floor((dem.y0 + y + 0.5) * k) - coarse.y0;
    if (cy < 0 || cy >= coarse.h) continue;
    for (let x = 0; x < dem.w; x++) {
      if (dem.data[y * dem.w + x] !== 0) continue;
      const cx = Math.floor((dem.x0 + x + 0.5) * k) - coarse.x0;
      if (cx >= 0 && cx < coarse.w) dem.data[y * dem.w + x] = Math.min(0, coarse.data[cy * coarse.w + cx]);
    }
  }
}

// Grovt omriss av Danmark og grensen mellom Norge og Sverige: bare for å vite hvilke land som skal krediteres
const DENMARK = [
  [[7.9, 57.0], [7.9, 55.4], [8.4, 54.95], [8.65, 54.9], [9.42, 54.82], [9.62, 54.87], [9.95, 54.82], [10.4, 54.72], [11, 54.56], [12.1, 54.5], [12.7, 54.9], [12.72, 55.4], [12.8, 55.6], [12.72, 55.9], [12.65, 56.03], [12.4, 56.25], [11.9, 56.6], [11.6, 57.3], [11.2, 57.9], [8.9, 57.9]],
  [[14.6, 54.9], [15.3, 54.9], [15.3, 55.4], [14.6, 55.4]],
];
const NORWAY_EAST = [[58.0, 9.9], [58.8, 10.6], [58.95, 11.1], [59.1, 11.5], [59.3, 11.8], [59.8, 11.9], [60.1, 12.5], [60.5, 12.6], [61.0, 12.3], [61.35, 12.85], [61.7, 12.15], [62.25, 12.3], [63.3, 12.0], [64.05, 13.0], [64.45, 14.1], [64.65, 13.7], [65.3, 14.5], [66.1, 14.6], [66.3, 15.5], [67.2, 16.4], [67.5, 16.1], [68.0, 17.3], [68.2, 18.1], [68.5, 18.1], [68.35, 19.9], [69.05, 20.6], [69.3, 21.3], [68.7, 22.4], [68.6, 24.9], [69.7, 26.0], [70.1, 28.0], [69.3, 28.9], [69.1, 29.2], [69.6, 30.2], [69.7, 31.0], [71.5, 31.5]];

const inRing = (ring, x, y) => ring.reduce((c, [x1, y1], i) => {
  const [x0, y0] = ring[(i || ring.length) - 1];
  return y1 > y !== y0 > y && x < ((x0 - x1) * (y - y1)) / (y0 - y1) + x1 ? !c : c;
}, false);

function countryAt(lat, lon) {
  if (DENMARK.some((r) => inRing(r, lon, lat))) return 'dk';
  if (lat >= 57.9) {
    const i = NORWAY_EAST.findIndex(([la]) => la >= lat);
    const [a, b] = [NORWAY_EAST[Math.max(0, i - 1)], NORWAY_EAST[Math.max(0, i)]];
    const t = b[0] > a[0] ? (lat - a[0]) / (b[0] - a[0]) : 0;
    if (lon <= a[1] + (b[1] - a[1]) * t) return 'no';
  }
  if (lat >= 55.3 && lon > 10.9 && lon < 24.2 && !(lat < 65.5 && lon > 19.5)) return 'se';
  return 'mapterhorn';
}

/** Landene som har land i utsnittet, som kildenavn til mapCreditText (core/mapGeometry.js). */
export function demCountries(dem) {
  const found = new Set();
  const n = 2 ** dem.zoom * 256;
  const step = Math.max(1, Math.floor(Math.min(dem.w, dem.h) / 24));
  for (let y = 0; y < dem.h; y += step)
    for (let x = 0; x < dem.w; x += step) {
      if (dem.data[y * dem.w + x] <= 0) continue;
      const lon = ((dem.x0 + x) / n) * 360 - 180;
      const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (dem.y0 + y)) / n))) * 180) / Math.PI;
      found.add(countryAt(lat, lon));
    }
  return found.size ? [...found].sort() : ['mapterhorn'];
}
