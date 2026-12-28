// core/backgroundCut.js
// «Fjern bakgrunn» i designvinduet: finner motivet på en rolig, jevn bakgrunn og gir en maske over alt det andre.
// Masken har samme form som viskelærets (core/imageEraser.js), så «Viskelær» og «Gjenopprett» kan rette på den.
// Metoden er vanlig bildebehandling skrevet her, uten modell og uten nett: bakgrunnsfargen leses langs kanten av
// bildet, fargeavstanden måles i CIELAB, terskelen settes med Otsus metode, og tynne streker (ramme, tekst) faller
// bort ved at motivet må ha en kjerne som tåler å krympes. Lyse deler av motivet som ligner papiret, tas med til slutt
// (sealShadedRooms og keepPaleParts). Ren JS, ingen DOM.

const WORK_SIDE = 480; // arbeidsstørrelse: lengste side i piksler
const T_MIN = 6; // laveste og høyeste terskel for fargeavstand (CIELAB)
const T_MAX = 30;
const HELD = 0.4; // så stor del av kanten til en blek flate må ligge mot motivet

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
 * Papirets farge som en jevn flate over arket (andregrads i x og y), så gulnede kanter og skjevt lys følger med, men
 * ikke motivet. Tilpasses med minste kvadrater til pikslene i use. Gir null når pikslene er for få.
 */
function paperSurface(planes, use, w, h) {
  const N = 6;
  const basis = (x, y) => [1, x, y, x * x, x * y, y * y];
  const M = Array.from({ length: N }, () => new Float64Array(N + planes.length));
  let count = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!use[i]) continue;
      count++;
      const b = basis((2 * x) / w - 1, (2 * y) / h - 1);
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) M[r][c] += b[r] * b[c];
        for (let c = 0; c < planes.length; c++) M[r][N + c] += b[r] * planes[c][i];
      }
    }
  }
  if (count < 200) return null;
  for (let c = 0; c < N; c++) M[c][c] += count * 1e-4; // holder løsningen rolig
  for (let c = 0; c < N; c++) {
    let top = c;
    for (let r = c + 1; r < N; r++) if (Math.abs(M[r][c]) > Math.abs(M[top][c])) top = r;
    [M[c], M[top]] = [M[top], M[c]];
    for (let r = 0; r < N; r++) {
      if (r === c) continue;
      const q = M[r][c] / M[c][c];
      for (let k = c; k < N + planes.length; k++) M[r][k] -= q * M[c][k];
    }
  }
  return planes.map((_, p) => {
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const b = basis((2 * x) / w - 1, (2 * y) / h - 1);
        let v = 0;
        for (let r = 0; r < N; r++) v += b[r] * (M[r][N + p] / M[r][r]);
        out[y * w + x] = v;
      }
    }
    return out;
  });
}

/**
 * Lyse flater i motivet kan ha samme tone som papiret. Er omrisset svakt ett sted, renner bakgrunnen inn gjennom
 * åpningen og tar med seg flaten (Urtica 28. des.: ribbene i en ammonitt). Her finnes slike rom: de nås bare gjennom en
 * smal åpning, og de har skygge i seg. Et rom som er like jevnt som papiret (mellom to armer), er fortsatt bakgrunn, og
 * smale kiler (mellom pigger eller finnestråler) er ikke rom. Rommene tas ut av outside.
 */
function sealShadedRooms(outside, d, low, w, h, edge) {
  const n = w * h;
  const paper = edge.filter((i) => outside[i]).map((i) => d[i]);
  if (!paper.length) return;
  const shade = Math.max(Math.min(4, low * 0.6), 2 * median(paper)); // mer enn papirets eget korn
  const side = Math.max(w, h);
  let last = 0;
  for (const part of [0.004, 0.008]) {
    const r = Math.max(1, Math.round(side * part)); // åpninger smalere enn 2r + 1 regnes som tette
    if (r === last) continue;
    last = r;
    const roomy = morph(outside, w, h, r, false, 1);
    const reached = morph(flood(w, h, borderIndexes(w, h, 1), roomy), w, h, r, true);
    const rest = new Uint8Array(n);
    for (let i = 0; i < n; i++) rest[i] = outside[i] && !reached[i] ? 1 : 0;
    const { label, sizes } = components(rest, w, h);
    const shaded = new Uint32Array(sizes.length);
    const inner = new Uint32Array(sizes.length);
    for (let i = 0; i < n; i++) {
      if (!label[i]) continue;
      if (d[i] > shade) shaded[label[i]]++;
      if (roomy[i]) inner[label[i]]++;
    }
    for (let i = 0; i < n; i++) {
      const c = label[i];
      if (c && inner[c] && shaded[c] > sizes[c] * 0.18) outside[i] = 0;
    }
  }
}

/** Bakgrunn er det som nås fra kanten uten å krysse motivet. Hull på én piksel i omrisset tettes først. */
function outsideOf(subject, w, h) {
  const closed = morph(morph(subject, w, h, 1, true), w, h, 1, false);
  const open = new Uint8Array(w * h);
  for (let i = 0; i < open.length; i++) open[i] = closed[i] || subject[i] ? 0 : 1;
  return flood(w, h, borderIndexes(w, h, 1), open);
}

/**
 * Bleke deler av motivet (en lys fiskebuk, en murvegg) skiller seg litt fra papiret, men mindre enn terskelen for
 * motivet. wide er bakgrunnen slik den blir med en terskel rett over papirets eget korn. Det som skiller den fra
 * outside, tas med i motivet når det er en flate, ikke bare en tynn rand, og en god del av kanten ligger mot motivet.
 * Flekker i papiret har mest fri kant, og rent papir mellom to armer har ingen tone. Begge er fortsatt bakgrunn.
 * Gir ny outside.
 */
function keepPaleParts(outside, wide, d, pale, w, h) {
  const n = w * h;
  const extra = new Uint8Array(n);
  for (let i = 0; i < n; i++) extra[i] = outside[i] && !wide[i] ? 1 : 0;
  const r = Math.max(1, Math.round(Math.max(w, h) * 0.004));
  const area = morph(morph(extra, w, h, r, false), w, h, r + 1, true);
  for (let i = 0; i < n; i++) area[i] &= extra[i];
  const { label, sizes } = components(area, w, h);
  const held = new Uint32Array(sizes.length);
  const free = new Uint32Array(sizes.length);
  const toned = new Uint32Array(sizes.length);
  for (let i = 0; i < n; i++) {
    const c = label[i];
    if (!c) continue;
    if (d[i] >= pale) toned[c]++;
    const x = i % w;
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
      if (j < 0 || j >= n) free[c]++;
      else if (!outside[j]) held[c]++;
      else if (!label[j]) free[c]++;
    }
  }
  const open = outside.slice();
  for (let i = 0; i < n; i++) {
    const c = label[i];
    if (c && toned[c] >= sizes[c] * 0.1 && held[c] >= HELD * (held[c] + free[c])) open[i] = 0;
  }
  return flood(w, h, borderIndexes(w, h, 1), open);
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

  // 2. Ujevnt lys: papirets farge er en jevn flate, tilpasset det som ligner papir, først langs kanten og så overalt
  const planes = [L, A, B];
  const use = new Uint8Array(n);
  for (const i of edge) if (d[i] < 14) use[i] = 1;
  for (let round = 0; round < 4; round++) {
    const flat = paperSurface(planes, use, w, h);
    if (!flat) break;
    [bgL, bgA, bgB] = flat;
    measure();
    T = otsu(d);
    const limit = Math.max(3, 3 * median(edge.map((i) => d[i])));
    for (let i = 0; i < n; i++) use[i] = d[i] < limit ? 1 : 0;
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
  let outside;
  if (biggest < n * 0.002) {
    // Bare tynne streker (en strektegning): alt som ikke er bakgrunn, beholdes
    outside = outsideOf(fg, w, h);
  } else {
    const seeds = [];
    for (let i = 0; i < n; i++) if (label[i] && sizes[label[i]] >= biggest * 0.04) seeds.push(i);
    const grown = (t) => outsideOf(flood(w, h, seeds, d.map((v) => (v >= t ? 1 : 0))), w, h);
    // Bleke, tynne deler (finnestråler, værhår) henger på motivet med en lavere terskel
    const low = Math.max(T_MIN * 0.5, T * 0.4);
    outside = grown(low);
    sealShadedRooms(outside, d, low, w, h, edge);
    // Papirets eget korn. Det som er mer enn dette fra papiret, kan være en blek del av motivet
    const pale = Math.max(T_MIN * 0.5, 2.8 * median(d.filter((_, i) => outside[i])));
    if (pale < low) outside = keepPaleParts(outside, grown(pale), d, pale, w, h);
  }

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
