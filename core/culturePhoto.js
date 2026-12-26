// core/culturePhoto.js
// Gjør et foto av ristninger, malte figurer, relieff eller trykte streker klart til å leses. Hver sort trenger sin egen lesing:
// en fure i skrått lys har en lys og en mørk side, men skal bli én strek. DOM-fri.

import { srgbToLab } from '../generators/mapFromImage.js';
import { otsu } from './centerline.js';
import { levelRings, regionsOf } from './heightField.js';
import { gaussianBlur } from './imageFilters.js';
import { photoPlace } from './photoPlace.js';
import { readSurface, surfaceGrows } from './photoSurface.js';

const isPhoto = (p) => p.source === 'photo';
export const PHOTO_IS = ['side', 'paint', 'print', 'even'];
const LABELS = { side: 'Ristning eller relieff i skrått lys', paint: 'Malt figur eller oppmalt ristning', print: 'Strektegning, for eksempel fra en bok', even: 'Relieff i jevnt lys' };

/** Feltene som sier hva fotoet viser. is: standardvalget. */
export const culturePhotoFields = (is = 'side') => [
  { key: 'photoIs', label: 'Fotoet viser', type: 'select', options: PHOTO_IS, labels: LABELS, default: is, showIf: isPhoto, noRandom: true, help: 'I skrått lys har hver fure en lys og en mørk side. Programmet regner seg tilbake til formen, så furen blir én strek.' },
  { key: 'photoLight', label: 'Finn lysretningen i fotoet', type: 'checkbox', default: true, showIf: (p) => isPhoto(p) && p.photoIs === 'side' },
  { key: 'photoLightDeg', label: 'Lyset i fotoet kommer fra (°)', type: 'range', min: 0, max: 359, step: 1, default: 315, showIf: (p) => isPhoto(p) && p.photoIs === 'side' && !p.photoLight, help: '0 er ovenfra, 90 er fra høyre, 180 er nedenfra og 270 er fra venstre.' },
  { key: 'photoPaint', label: 'Fargen på figurene', type: 'select', options: ['auto', 'red', 'light', 'dark'], labels: { auto: 'Finn den ut av bildet', red: 'Rød', light: 'Hvit eller lys', dark: 'Svart eller mørk' }, default: 'auto', showIf: (p) => isPhoto(p) && p.photoIs === 'paint' },
];

/** Retningen lyset faller i, i piksler. Overflaten varierer mest i lysstyrke langs lyset. Gir ikke hvilken av de to veiene. */
export function lightAxis(lum, W, H) {
  const soft = gaussianBlur(lum, W, H, 2);
  let [xx, yy, xy] = [0, 0, 0];
  for (let y = 2; y < H - 2; y += 2) for (let x = 2; x < W - 2; x += 2) {
    const i = y * W + x;
    const gx = soft[i + 1] - soft[i - 1];
    const gy = soft[i + W] - soft[i - W];
    xx += gx * gx;
    yy += gy * gy;
    xy += gx * gy;
  }
  const a = 0.5 * Math.atan2(2 * xy, xx - yy);
  return [Math.cos(a), Math.sin(a)];
}

/**
 * Høyden på flaten ut fra lys og skygge: lysstyrken er omtrent hellingen langs lyset, så høyden finnes ved å legge sammen langs lyset.
 * reach: hvor langt en form kan strekke seg (piksler).
 */
export function heightFromLight(lum, W, H, [dx, dy], reach) {
  const wide = gaussianBlur(lum, W, H, reach);
  const slope = Float32Array.from(lum, (v, i) => v - wide[i]);
  // Går langs den aksen som er nærmest lyset, og henter verdien mellom to ruter på den andre
  const steep = Math.abs(dy) > Math.abs(dx);
  const [n, m] = steep ? [H, W] : [W, H];
  const drift = steep ? dx / dy : dy / dx;
  const at = (g, a, c) => {
    if (c < 0 || c > m - 1) return 0;
    const j = Math.min(m - 2, Math.floor(c));
    const t = c - j;
    const q = (k) => (steep ? g[a * W + k] : g[k * W + a]);
    return q(j) * (1 - t) + q(j + 1) * t;
  };
  const keep = Math.exp(-Math.hypot(1, drift) / reach);
  const run = (from, step) => {
    const h = new Float32Array(W * H);
    for (let a = from; a >= 0 && a < n; a += step) for (let c = 0; c < m; c++) {
      const i = steep ? a * W + c : c * W + a;
      h[i] = slope[i] + (a === from ? 0 : keep * at(h, a - step, c - step * drift));
    }
    return h;
  };
  const [f, g] = [run(0, 1), run(n - 1, -1)];
  const h = f.map((v, i) => v - g[i]);
  const calm = gaussianBlur(h, W, H, 1);
  const far = gaussianBlur(calm, W, H, reach * 1.4);
  return normal(calm.map((v, i) => v - far[i]));
}

/** Strekker tallene til 0–1, uten å la de få ytterste bestemme. */
function normal(h) {
  const some = [];
  for (let i = 0; i < h.length; i += 7) some.push(h[i]);
  some.sort((a, b) => a - b);
  const [lo, hi] = [some[Math.floor(some.length * 0.005)], some[Math.floor(some.length * 0.995)]];
  return h.map((v) => Math.max(0, Math.min(1, (v - lo) / (hi - lo || 1))));
}

/** Hvor mye hver piksel ligner malingen, 0–1, ut fra fargen mot berget rundt. */
export function paintMap(channels, W, H, colour) {
  const soft = channels.map((c) => gaussianBlur(c, W, H, 1.2));
  // Berget rundt: midtverdien i hele bildet, og en jevn overgang fra lys til skygge
  const wide = gaussianBlur(soft[1], W, H, Math.max(W, H) / 5);
  const mid = (g) => Float32Array.from({ length: Math.floor(g.length / 11) }, (_, i) => g[i * 11]).sort()[g.length / 22 | 0];
  const [l0m, a0, b0] = srgbToLab(...soft.map((c) => mid(c) * 255));
  const light = mid(wide);
  const out = new Float32Array(W * H);
  for (let i = 0; i < out.length; i++) {
    const [l, a, b] = srgbToLab(...soft.map((c) => c[i] * 255));
    const l0 = l0m + (wide[i] - light) * 50;
    out[i] = colour === 'red' ? a - a0 + 0.4 * (b - b0) : colour === 'light' ? l - l0 : colour === 'dark' ? l0 - l : Math.hypot((l - l0) * 0.5, (a - a0) * 1.7, (b - b0) * 1.2);
  }
  return normal(out);
}

/** Det samme som readSurface, for fotoene i «Kulturmønstre». */
export function readCulture(p, b, img, o) {
  const { width: W, height: H } = img;
  const raw = (c) => img.grids.raw(c);
  if (p.photoIs === 'paint') return readPaint(p, b, img, o);
  if (p.photoIs === 'print') return readSurface(p.tone === 'auto' ? { ...p, tone: 'dark' } : p, b, img, o);
  // Berg, metall og tre er ru, så de fineste linjene er mest korn. De kommer først med på nivå 4.
  p = { ...p, detail: String(Math.max(1, Number(p.detail) - 1)) };
  if (p.photoIs !== 'side') return readSurface(p, b, img, o);
  const lum = raw('grey');
  const a = (p.photoLightDeg * Math.PI) / 180;
  const axis = p.photoLight ? lightAxis(lum, W, H) : [-Math.sin(a), Math.cos(a)];
  const map = heightFromLight(lum, W, H, axis, Math.max(8, p.finePx * 9));
  const got = readSurface(p, b, { ...img, grids: { ...img.grids, raw: (c) => (p.area === 'whole' ? map : c === 'grey' ? map : raw(c)) } }, o);
  got.info.light = Math.round((Math.atan2(-axis[0], axis[1]) * 180) / Math.PI + 360) % 180;
  return got;
}

/** Malte figurer er flater, så omrisset av hver flate leses i stedet for linjer. */
function readPaint(p, b, img, { kind, minSize }) {
  const { width: W, height: H } = img;
  const level = Number(p.detail);
  const place = photoPlace(img, b, surfaceGrows(p) ? p.photoPct / 100 : null);
  const map = gaussianBlur(paintMap(['r', 'g', 'b'].map((c) => img.grids.raw(c)), W, H, p.photoPaint), W, H, [2.4, 1.6, 1, 0.7][level - 1]);
  const cut = otsu(map) * (1.45 - 0.9 * p.sensitivity);
  const rings = levelRings({ cols: W, rows: H, data: map, cellMm: 1, x0: 0, y0: 0, b: { x: 0, y: 0, w: W, h: H } }, cut, 6);
  const least = Math.max(0.3, (p.minLengthMm / 3) ** 2);
  const area = (r) => Math.abs(r.reduce((s, [x, y], i) => s + x * r[(i + 1) % r.length][1] - y * r[(i + 1) % r.length][0], 0) / 2) * place.perPx ** 2;
  const cells = regionsOf(rings.filter((r) => area(r) > least)).map((set) => set.map((r) => r.map((q) => place.toMm(...q))));
  const areas = cells.map((c) => area(c[0]) / place.perPx ** 2).sort((x, y) => x - y);
  // Hvor tydelig malingen skiller seg fra berget: gjennomsnittet i figurene mot resten
  let [inn, ut, n] = [0, 0, 0];
  for (const v of map) if (v > cut) { inn += v; n++; } else ut += v;
  const info = { place: { x: place.x, y: place.y, w: place.w, h: place.h, flip: place.flip }, [kind]: true, clarity: Math.max(0, Math.min(1, (inn / (n || 1) - ut / (map.length - n || 1)) * 1.3)), veins: cells.length, areas: true, dark: true, whole: true, cells: cells.length || undefined };
  return { place, W, H, mask: new Uint8Array(W * H).fill(1), main: cells.flat(), side: [], fine: [], rims: [], info, cells, size: Math.max(minSize, Math.sqrt(areas[areas.length >> 1] ?? 25)) };
}
