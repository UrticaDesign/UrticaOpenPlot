// core/backgroundCut.js
// «Fjern bakgrunn» i designvinduet: finner motivet på en rolig, jevn bakgrunn og gir en maske over alt det andre.
// Masken har samme form som viskelærets (core/imageEraser.js), så «Viskelær» og «Gjenopprett» kan rette på den.
// Metoden er vanlig bildebehandling skrevet her, uten modell og uten nett: bakgrunnsfargen leses langs kanten av
// bildet, fargeavstanden måles i CIELAB, terskelen settes med Otsus metode, og tynne streker (ramme, tekst) faller
// bort ved at motivet må ha en kjerne som tåler å krympes. Ren JS, ingen DOM.

import { gaussianBlur } from './imageFilters.js';

const WORK_SIDE = 480; // arbeidsstørrelse: lengste side i piksler
const T_MIN = 6; // laveste og høyeste terskel for fargeavstand (CIELAB)
const T_MAX = 30;

const lin = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  const c = i / 255;
  lin[i] = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}
const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);

/** Lineær RGB (0–1) til CIELAB (D65). */
function labOf(r, g, b, out, i) {
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
  const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  out[i] = 116 * y - 16;
  out[i + 1] = 500 * (x - y);
  out[i + 2] = 200 * (y - z);
}

/** Bildet krympet til arbeidsstørrelsen, som tre plan i CIELAB. */
function shrinkToLab(data, W, H, w, h) {
  const L = new Float32Array(w * h);
  const A = new Float32Array(w * h);
  const B = new Float32Array(w * h);
  const tmp = [0, 0, 0];
  for (let y = 0; y < h; y++) {
    const y0 = Math.floor((y * H) / h);
    const y1 = Math.max(y0 + 1, Math.floor(((y + 1) * H) / h));
    for (let x = 0; x < w; x++) {
      const x0 = Math.floor((x * W) / w);
      const x1 = Math.max(x0 + 1, Math.floor(((x + 1) * W) / w));
      let r = 0, g = 0, b = 0;
      for (let yy = y0; yy < y1; yy++) {
        let k = (yy * W + x0) * 4;
        for (let xx = x0; xx < x1; xx++, k += 4) {
          r += lin[data[k]];
          g += lin[data[k + 1]];
          b += lin[data[k + 2]];
        }
      }
      const n = (y1 - y0) * (x1 - x0);
      labOf(r / n, g / n, b / n, tmp, 0);
      const i = y * w + x;
      L[i] = tmp[0];
      A[i] = tmp[1];
      B[i] = tmp[2];
    }
  }
  return { L, A, B };
}

const median = (arr) => {
  const s = Float32Array.from(arr).sort();
  return s[s.length >> 1];
};

/** Otsus terskel for avstandene, holdt innenfor T_MIN og T_MAX. */
function otsu(d) {
  const BINS = 128;
  const TOP = 64;
  const hist = new Float64Array(BINS);
  for (let i = 0; i < d.length; i++) hist[Math.min(BINS - 1, Math.floor((d[i] / TOP) * BINS))]++;
  let sum = 0;
  for (let i = 0; i < BINS; i++) sum += i * hist[i];
  let wB = 0, sumB = 0, best = -1, at = 0;
  for (let i = 0; i < BINS; i++) {
    wB += hist[i];
    if (!wB) continue;
    const wF = d.length - wB;
    if (!wF) break;
    sumB += i * hist[i];
    const diff = sumB / wB - (sum - sumB) / wF;
    const between = wB * wF * diff * diff;
    if (between > best) {
      best = between;
      at = i;
    }
  }
  return Math.max(T_MIN, Math.min(T_MAX, ((at + 1) / BINS) * TOP));
}

/** Krymper (erode) eller utvider (dilate) en 0/1-maske med et kvadrat med radius r. beyond: verdien utenfor bildet. */
function morph(src, w, h, r, grow, beyond = 0) {
  if (r <= 0) return src.slice();
  const hit = grow ? 1 : 0;
  const tmp = new Uint8Array(w * h);
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let v = 1 - hit;
      for (let k = -r; k <= r; k++) {
        const xx = x + k;
        const s = xx < 0 || xx >= w ? beyond : src[y * w + xx];
        if (s === hit) {
          v = hit;
          break;
        }
      }
      tmp[y * w + x] = v;
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let v = 1 - hit;
      for (let k = -r; k <= r; k++) {
        const yy = y + k;
        const s = yy < 0 || yy >= h ? beyond : tmp[yy * w + x];
        if (s === hit) {
          v = hit;
          break;
        }
      }
      out[y * w + x] = v;
    }
  }
  return out;
}

/** Fyller fra startpunktene gjennom alle naboer der pass[i] er sann. Gir 0/1-maske over det som ble nådd. */
function flood(w, h, seeds, pass) {
  const seen = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  let n = 0;
  for (const i of seeds) {
    if (pass[i] && !seen[i]) {
      seen[i] = 1;
      stack[n++] = i;
    }
  }
  while (n) {
    const i = stack[--n];
    const x = i % w;
    if (x > 0 && pass[i - 1] && !seen[i - 1]) (seen[i - 1] = 1), (stack[n++] = i - 1);
    if (x < w - 1 && pass[i + 1] && !seen[i + 1]) (seen[i + 1] = 1), (stack[n++] = i + 1);
    if (i >= w && pass[i - w] && !seen[i - w]) (seen[i - w] = 1), (stack[n++] = i - w);
    if (i < w * (h - 1) && pass[i + w] && !seen[i + w]) (seen[i + w] = 1), (stack[n++] = i + w);
  }
  return seen;
}

/** Sammenhengende områder i en 0/1-maske: { label: Int32Array (0 = ingen), sizes: [0, n1, n2 …] }. */
function components(mask, w, h) {
  const label = new Int32Array(w * h);
  const sizes = [0];
  const stack = new Int32Array(w * h);
  for (let s = 0; s < mask.length; s++) {
    if (!mask[s] || label[s]) continue;
    const id = sizes.length;
    let n = 0, size = 0;
    label[s] = id;
    stack[n++] = s;
    while (n) {
      const i = stack[--n];
      size++;
      const x = i % w;
      if (x > 0 && mask[i - 1] && !label[i - 1]) (label[i - 1] = id), (stack[n++] = i - 1);
      if (x < w - 1 && mask[i + 1] && !label[i + 1]) (label[i + 1] = id), (stack[n++] = i + 1);
      if (i >= w && mask[i - w] && !label[i - w]) (label[i - w] = id), (stack[n++] = i - w);
      if (i < w * (h - 1) && mask[i + w] && !label[i + w]) (label[i + w] = id), (stack[n++] = i + w);
    }
    sizes.push(size);
  }
  return { label, sizes };
}

function borderIndexes(w, h, ring) {
  const out = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x < ring || y < ring || x >= w - ring || y >= h - ring) out.push(y * w + x);
  return out;
}

/**
 * Finner bakgrunnen i et bilde med rolig, jevn bakgrunn.
 * @param {{data:Uint8ClampedArray,width:number,height:number}} image  RGBA
 * @returns {{ ok:boolean, reason?:'busy'|'empty'|'nothing', data?:Uint8Array, removedShare?:number }}
 *   data: maske i bildets egne piksler, 1 = bakgrunn (skal viskes bort)
 */
export function findBackground(image) {
  const { data, width: W, height: H } = image;
  const k = Math.min(1, WORK_SIDE / Math.max(W, H));
  const w = Math.max(8, Math.round(W * k));
  const h = Math.max(8, Math.round(H * k));
  const n = w * h;
  const { L, A, B } = shrinkToLab(data, W, H, w, h);

  // 1. Bakgrunnsfargen: medianen langs kanten av bildet
  const ring = Math.max(2, Math.round(Math.min(w, h) * 0.03));
  const edge = borderIndexes(w, h, ring);
  const bg0 = [median(edge.map((i) => L[i])), median(edge.map((i) => A[i])), median(edge.map((i) => B[i]))];
  let bgL = new Float32Array(n).fill(bg0[0]);
  let bgA = new Float32Array(n).fill(bg0[1]);
  let bgB = new Float32Array(n).fill(bg0[2]);
  const d = new Float32Array(n);
  const measure = () => {
    for (let i = 0; i < n; i++) d[i] = Math.hypot(L[i] - bgL[i], A[i] - bgA[i], B[i] - bgB[i]);
  };
  measure();
  // Kanten selv må ligne bakgrunnsfargen. Ellers er bakgrunnen urolig, og metoden passer ikke.
  let calm = 0;
  for (const i of edge) if (d[i] < 14) calm++;
  if (calm / edge.length < 0.55) return { ok: false, reason: 'busy' };
  let T = otsu(d);

  // 2. Ujevnt lys: bakgrunnsfargen følger det som alt er funnet som bakgrunn, glattet over store avstander
  const sigma = Math.max(w, h) * 0.08;
  for (let round = 0; round < 2; round++) {
    const m = new Float32Array(n);
    const mL = new Float32Array(n);
    const mA = new Float32Array(n);
    const mB = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      if (d[i] < T * 0.8) {
        m[i] = 1;
        mL[i] = L[i];
        mA[i] = A[i];
        mB[i] = B[i];
      }
    }
    const bm = gaussianBlur(m, w, h, sigma);
    const bL = gaussianBlur(mL, w, h, sigma);
    const bA = gaussianBlur(mA, w, h, sigma);
    const bB = gaussianBlur(mB, w, h, sigma);
    for (let i = 0; i < n; i++) {
      if (bm[i] > 0.02) {
        bgL[i] = bL[i] / bm[i];
        bgA[i] = bA[i] / bm[i];
        bgB[i] = bB[i] / bm[i];
      }
    }
    measure();
    T = otsu(d);
  }

  // 3. Motivet: det som skiller seg fra bakgrunnen og har en kjerne som tåler å krympes.
  //    Rammestreker og tekst er tynne og forsvinner. Det tynne som henger sammen med motivet, blir med.
  const fg = new Uint8Array(n);
  let fgCount = 0;
  for (let i = 0; i < n; i++) if (d[i] >= T) (fg[i] = 1), fgCount++;
  if (fgCount < n * 0.003) return { ok: false, reason: 'empty' };
  const r = Math.max(1, Math.round(Math.max(w, h) * 0.006));
  const core = morph(fg, w, h, r, false);
  const { label, sizes } = components(core, w, h);
  const biggest = Math.max(...sizes);
  let subject;
  if (biggest < n * 0.002) {
    // Bare tynne streker (en strektegning): alt som ikke er bakgrunn, beholdes
    subject = fg;
  } else {
    const seeds = [];
    for (let i = 0; i < n; i++) if (label[i] && sizes[label[i]] >= biggest * 0.1) seeds.push(i);
    // Bleke, tynne deler (finnestråler, værhår) henger på motivet med en lavere terskel
    const low = Math.max(T_MIN * 0.5, T * 0.4);
    const faint = new Uint8Array(n);
    for (let i = 0; i < n; i++) faint[i] = d[i] >= low ? 1 : 0;
    subject = flood(w, h, seeds, faint);
  }

  // 4. Bakgrunn er det som nås fra kanten uten å krysse motivet. Lyse flater inne i motivet beholdes.
  const closed = morph(morph(subject, w, h, 1, true), w, h, 1, false);
  for (let i = 0; i < n; i++) closed[i] |= subject[i];
  const open = new Uint8Array(n);
  for (let i = 0; i < n; i++) open[i] = closed[i] ? 0 : 1;
  const outside = flood(w, h, borderIndexes(w, h, 1), open);

  let removed = 0;
  for (let i = 0; i < n; i++) removed += outside[i];
  if (removed < n * 0.02) return { ok: false, reason: 'nothing' };
  if (removed > n * 0.995) return { ok: false, reason: 'empty' };

  // 5. Tilbake til bildets egne piksler. Langs kanten av motivet avgjør hver piksel selv, så kanten blir skarp.
  const sureOut = morph(outside, w, h, 1, false, 1);
  const sureIn = morph(outside, w, h, 1, true); // 0 = sikkert motiv
  const edgeT = Math.max(T_MIN * 0.5, T * 0.4);
  const out = new Uint8Array(W * H);
  const tmp = [0, 0, 0];
  let count = 0;
  for (let y = 0; y < H; y++) {
    const wy = Math.min(h - 1, Math.floor((y * h) / H));
    for (let x = 0; x < W; x++) {
      const wi = wy * w + Math.min(w - 1, Math.floor((x * w) / W));
      let v = 0;
      if (sureOut[wi]) v = 1;
      else if (sureIn[wi]) {
        const p = (y * W + x) * 4;
        labOf(lin[data[p]], lin[data[p + 1]], lin[data[p + 2]], tmp, 0);
        v = Math.hypot(tmp[0] - bgL[wi], tmp[1] - bgA[wi], tmp[2] - bgB[wi]) < edgeT ? 1 : 0;
      }
      if (v) {
        out[y * W + x] = 1;
        count++;
      }
    }
  }
  return { ok: true, data: out, removedShare: count / (W * H) };
}
