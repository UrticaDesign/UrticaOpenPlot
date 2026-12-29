// tools/statue-from-photo.mjs
// Lager dataene til en statue i «Statuer» fra et fritt lisensiert foto av en ekte skulptur (CC0).
// Fotoet selv legges ikke i repoet: bare strekene som er lest ut av det, og et lite kart over lys og skygge.
// Strekene lagres slik de er lest. Glippene lukkes når statuen tegnes (core/meetEnds.js), så det kan velges av og på.
//
//   node tools/statue-from-photo.mjs <id> <foto.jpg> '<JSON med valg>'
//
// Filen skrives til core/statues/, der statuene hentes først når de velges (core/tracedData.js). De seks første
// statuene ligger i core/statueData/ og lastes ved start, fordi testbildet for eget foto bygger på en av dem.
//
// Valg: bg (lysere enn dette er statuen, 0–255), warm (varmere enn bakgrunnen), dark: true (statuen er mørkere enn
// bakgrunnen), cutY (alt under denne raden er sokkel og tas bort), crop [x0, y0, x1, y1] (del av bildet, 0–1),
// keep [[x, y], …] (grov ramme rundt statuen, 0–1), drop [[[x, y], …], …] (bakgrunn som synes gjennom), cool (kaldere enn dette er ikke statuen, med dark),
// k0, k1, k2, eq (tonene), sens og fineSens (hvor mange streker), minLen og fineLen (korteste strek, mm på en 250 mm høy statue). Kilde og lisens står i generators/credits.js.

import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { gaussianBlur } from '../core/imageFilters.js';
import { createImageSampler, defaultImageSettings } from '../core/imageSampler.js';
import { isolines } from '../core/marchingSquares.js';
import { chaikin, length, simplify } from '../core/polyline.js';
import { preciseLines } from '../core/preciseLines.js';
import { statueTones } from '../core/statueTone.js';
import { meta as preciseMeta } from '../generators/preciseLines.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const [, , id, file, optText] = process.argv;
const O = { bg: 110, warm: 8, dark: false, k0: 0.1, k1: 0.44, k2: 1.3, eq: 0.4, sens: 0.6, fineSens: 0.74, ...(optText ? JSON.parse(optText) : {}) };
const SIZE = 2000; // høyden på statuen i dataene
const TONE = 300; // høyden på kartet over lys og skygge
const TONE_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';

// Fotoet åpnes i en nettleser, som kan lese JPEG
const browser = await chromium.launch();
const page = await browser.newPage();
const got = await page.evaluate(async (b64) => {
  const im = new Image();
  im.src = `data:image/jpeg;base64,${b64}`;
  await im.decode();
  const c = document.createElement('canvas');
  [c.width, c.height] = [im.width, im.height];
  const x = c.getContext('2d');
  x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, im.width, im.height).data;
  let s = '';
  for (let i = 0; i < d.length; i += 8192) s += String.fromCharCode(...d.subarray(i, i + 8192));
  return { W: im.width, H: im.height, s: btoa(s) };
}, fs.readFileSync(file).toString('base64'));
await browser.close();
let { W, H } = got;
let rgba = new Uint8ClampedArray(Buffer.from(got.s, 'base64'));
if (O.crop) {
  const [x0, y0, x1, y1] = [O.crop[0] * W, O.crop[1] * H, O.crop[2] * W, O.crop[3] * H].map(Math.round);
  const cut = new Uint8ClampedArray((x1 - x0) * (y1 - y0) * 4);
  for (let y = y0; y < y1; y++) cut.set(rgba.subarray((y * W + x0) * 4, (y * W + x1) * 4), (y - y0) * (x1 - x0) * 4);
  [rgba, W, H] = [cut, x1 - x0, y1 - y0];
}

const grey = new Float32Array(W * H);
const warmth = new Float32Array(W * H);
for (let i = 0; i < W * H; i++) {
  grey[i] = (0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2]) / 255;
  warmth[i] = rgba[i * 4] - rgba[i * 4 + 2];
}

// Statuen skilles fra bakgrunnen: den største sammenhengende flaten, med hullene i den fylt
const soft = gaussianBlur(grey, W, H, 2);
const warm = gaussianBlur(warmth, W, H, 2);
const on = Uint8Array.from(soft, (v, i) => ((O.dark ? v * 255 < O.bg && warm[i] > (O.cool ?? -999) : v * 255 > O.bg || warm[i] > O.warm) ? 1 : 0));
// keep: bare det som ligger innenfor en grovt tegnet ramme rundt statuen (punkter 0–1), for foto med urolig bakgrunn.
// drop: flater med bakgrunn som synes gjennom statuen, og som tas bort
const within = (poly, x, y) => {
  let inPoly = false;
  for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) {
    const [[xa, ya], [xb, yb]] = [poly[a], poly[b]];
    if ((ya > y) !== (yb > y) && x < ((xb - xa) * (y - ya)) / (yb - ya) + xa) inPoly = !inPoly;
  }
  return inPoly;
};
const scaled = (poly) => poly.map(([x, y]) => [x * W, y * H]);
const [keep, drops] = [O.keep && scaled(O.keep), (O.drop ?? []).map(scaled)];
if (keep || drops.length) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (on[y * W + x] && ((keep && !within(keep, x, y)) || drops.some((d) => within(d, x, y)))) on[y * W + x] = 0;
}
if (O.cutY) on.fill(0, Math.round(O.cutY * H) * W);
const label = new Int32Array(W * H);
let [best, most, n] = [0, 0, 0];
for (let i = 0; i < W * H; i++) if (on[i] && !label[i]) {
  n++;
  let count = 0;
  const stack = [i];
  label[i] = n;
  while (stack.length) {
    const o = stack.pop();
    count++;
    const x = o % W;
    for (const d of [x > 0 ? -1 : 0, x < W - 1 ? 1 : 0, -W, W]) {
      const q = o + d;
      if (d && q >= 0 && q < W * H && on[q] && !label[q]) {
        label[q] = n;
        stack.push(q);
      }
    }
  }
  if (count > most) [most, best] = [count, n];
}
let mask = Float32Array.from(label, (v) => (v === best ? 1 : 0));
{
  const out = new Uint8Array(W * H);
  const q = [];
  for (let x = 0; x < W; x++) q.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) q.push(y * W, y * W + W - 1);
  while (q.length) {
    const o = q.pop();
    if (out[o] || mask[o]) continue;
    out[o] = 1;
    const x = o % W;
    if (x > 0) q.push(o - 1);
    if (x < W - 1) q.push(o + 1);
    if (o >= W) q.push(o - W);
    if (o < W * H - W) q.push(o + W);
  }
  mask = Float32Array.from(out, (v) => (v ? 0 : 1));
}
// Hullene fylles over, så bakgrunn som synes gjennom statuen, tas bort igjen her
if (drops.length) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (mask[y * W + x] && drops.some((d) => within(d, x, y))) mask[y * W + x] = 0;
mask = Float32Array.from(gaussianBlur(mask, W, H, 3), (v) => (v > 0.5 ? 1 : 0));
let [bx0, by0, bx1, by1] = [W, H, 0, 0];
for (let i = 0; i < W * H; i++) if (mask[i]) [bx0, by0, bx1, by1] = [Math.min(bx0, i % W), Math.min(by0, Math.floor(i / W)), Math.max(bx1, i % W), Math.max(by1, Math.floor(i / W))];

// Tonene: hvor mørkt det er, strukket ut innenfor statuen (core/statueTone.js)
const tones = statueTones(grey, mask, W, H, O);
const toneAt = (i) => tones[i];

// Strekene: «Presis strektegning» leser kantene i fotoet
const mm = 250 / H;
const box = { x: 0, y: 0, w: W * mm, h: H * mm };
const img = createImageSampler({ data: rgba, width: W, height: H }, box, defaultImageSettings());
const base = Object.fromEntries(preciseMeta.params.filter((q) => q.key).map((q) => [q.key, q.default]));
const inside = (x, y) => mask[Math.max(0, Math.min(H - 1, Math.round(y / mm - 0.5))) * W + Math.max(0, Math.min(W - 1, Math.round(x / mm - 0.5)))] > 0;
const onStatue = (l) => l.filter(([x, y]) => inside(x, y)).length > l.length * 0.7;
const main = preciseLines(img, box, { ...base, sensitivity: O.sens, minLengthMm: O.minLen ?? 2.2 }).filter(onStatue);
const all = preciseLines(img, box, { ...base, sensitivity: O.fineSens, minLengthMm: O.fineLen ?? 1.6 }).filter(onStatue);
// De fine strekene er de som ikke allerede er med
const taken = new Set();
for (const l of main) for (const [x, y] of l) taken.add(`${Math.round(x / 0.8)},${Math.round(y / 0.8)}`);
const extra = all.filter((l) => l.filter(([x, y]) => taken.has(`${Math.round(x / 0.8)},${Math.round(y / 0.8)}`)).length < l.length * 0.5);
const rim = isolines({ cols: W, rows: H, data: gaussianBlur(mask, W, H, 2), cellMm: mm, x0: 0, y0: 0 }, 0.5, { padValue: 0 }).map((l) => simplify(chaikin(l, 2), 0.05)).filter((l) => length(l) > 20);

// Alt regnes om til statuens egne mål: høyden er SIZE, og (0, 0) er øverst til venstre
const k = SIZE / ((by1 - by0 + 1) * mm);
const pack = (lines) => lines.map((l) => {
  const pts = simplify(l, 0.06).map(([x, y]) => [Math.round((x - bx0 * mm) * k), Math.round((y - by0 * mm) * k)]);
  const out = [];
  pts.forEach(([x, y], i) => {
    if (i && x === pts[i - 1][0] && y === pts[i - 1][1]) return;
    out.push(i ? x - pts[i - 1][0] : x, i ? y - pts[i - 1][1] : y);
  });
  return out;
}).filter((l) => l.length > 2);
const [th, tw] = [TONE, Math.round((TONE * (bx1 - bx0 + 1)) / (by1 - by0 + 1))];
let tone = '';
for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) {
  const [x, y] = [bx0 + ((i + 0.5) / tw) * (bx1 - bx0 + 1), by0 + ((j + 0.5) / th) * (by1 - by0 + 1)];
  const o = Math.min(H - 1, Math.floor(y)) * W + Math.min(W - 1, Math.floor(x));
  tone += mask[o] ? TONE_CHARS[1 + Math.round(toneAt(o) * 62)] : '0';
}
const data = { w: Math.round(((bx1 - bx0 + 1) * SIZE) / (by1 - by0 + 1)), h: SIZE, tw, th, rim: pack(rim), lines: pack(main), fine: pack(extra), tone };
const to = fileURLToPath(new URL(`../core/statues/${id}.js`, import.meta.url));
fs.writeFileSync(to, `// core/statues/${id}.js\n// Laget av tools/statue-from-photo.mjs. Kilde og lisens for fotoet står i generators/credits.js.\nexport default ${JSON.stringify(data)};\n`);
console.log(id, `${data.w}×${data.h}`, 'omriss', data.rim.length, 'streker', data.lines.length, 'fine', data.fine.length, `${Math.round(fs.statSync(to).size / 1024)} kB`);
