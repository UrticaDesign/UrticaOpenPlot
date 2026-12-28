// core/lineArtCheck.js
// Avgjør om et bilde er en strektegning, også når papiret er gulnet, grått eller ujevnt belyst,
// og når strekene er lyse på mørk bunn. Alt måles mot papiret rundt hver strek, ikke mot rent hvitt.
// DOM-fri.

import { opening, rankFilter } from './lineInk.js';
import { gaussianBlur, sobel } from './imageFilters.js';
import { otsu } from './centerline.js';

/** Bildet i lav oppløsning: mørkhet 0..1 og fargene hver for seg. Gjennomsiktig = hvitt papir. */
export function shrink(img, maxSide) {
  const s = Math.min(1, maxSide / Math.max(img.width, img.height));
  const W = Math.max(8, Math.round(img.width * s));
  const H = Math.max(8, Math.round(img.height * s));
  const rgb = [new Float32Array(W * H), new Float32Array(W * H), new Float32Array(W * H)];
  const dark = new Float32Array(W * H);
  const d = img.data;
  for (let y = 0; y < H; y++) {
    const y0 = Math.min(img.height - 1, Math.floor((y / H) * img.height));
    const y1 = Math.min(img.height, Math.max(y0 + 1, Math.floor(((y + 1) / H) * img.height)));
    const sy = Math.max(1, (y1 - y0) >> 2);
    for (let x = 0; x < W; x++) {
      const x0 = Math.min(img.width - 1, Math.floor((x / W) * img.width));
      const x1 = Math.min(img.width, Math.max(x0 + 1, Math.floor(((x + 1) / W) * img.width)));
      const sx = Math.max(1, (x1 - x0) >> 2);
      let r = 0, g = 0, b = 0, n = 0;
      for (let yy = y0; yy < y1; yy += sy)
        for (let xx = x0; xx < x1; xx += sx) {
          const i = (yy * img.width + xx) * 4;
          const a = d[i + 3] / 255;
          const w = 255 * (1 - a);
          r += d[i] * a + w;
          g += d[i + 1] * a + w;
          b += d[i + 2] * a + w;
          n++;
        }
      const k = y * W + x;
      const f = 1 / (255 * n);
      rgb[0][k] = r * f;
      rgb[1][k] = g * f;
      rgb[2][k] = b * f;
      dark[k] = 1 - (0.299 * r + 0.587 * g + 0.114 * b) * f;
    }
  }
  return { W, H, rgb, dark };
}

/** Et utsnitt midt i bildet (andel av hver side), så mørke kanter rundt et fotografert ark ikke teller. */
function centre(dark, W, H, part) {
  const w = Math.round(W * part);
  const h = Math.round(H * part);
  const x0 = (W - w) >> 1;
  const y0 = (H - h) >> 1;
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) out.set(dark.subarray((y + y0) * W + x0, (y + y0) * W + x0 + w), y * w);
  return { dark: out, W: w, H: h };
}

/**
 * Måler hvor mye bildet ligner streker på et ark.
 *  paperEven  andel av flaten der papiret har samme tone
 *  inkFrac    andel av flaten som er strek
 *  inkDepth   hvor mye mørkere streken er enn papiret rundt
 *  noise      hvor urolig papiret er, mot strekens styrke
 *  thick      andel av blekket som er bredere enn en strek (hele flater), mot papirets tone
 *  thickLocal det samme, målt mot papiret rundt (tåler skygge over arket)
 *  tone       andel av flaten utenfor strekene som har en annen tone enn papiret
 *  toneLocal  det samme, målt mot papiret rundt
 */
export function measureLines(dark, W, H) {
  const N = W * H;
  const side = Math.max(W, H);
  const r = Math.max(3, Math.round(side * 0.02));
  const thin = Math.max(1, Math.round(side * 0.005));
  const bg = gaussianBlur(rankFilter(dark, W, H, r, false), W, H, r);
  const ink = new Float32Array(N);
  for (let i = 0; i < N; i++) ink[i] = Math.max(0, Math.min(1, (dark[i] - bg[i]) / Math.max(0.2, 1 - bg[i])));
  const paper = Float32Array.from(bg).sort()[N >> 1];
  const t = Math.max(0.08, otsu(ink));
  const bin = new Float32Array(N);
  let even = 0, inkSum = 0, inkN = 0, restSum = 0;
  for (let i = 0; i < N; i++) {
    if (Math.abs(bg[i] - paper) < 0.1) even++;
    if (ink[i] > t) {
      bin[i] = 1;
      inkSum += ink[i];
      inkN++;
    } else restSum += ink[i];
  }
  const inkDepth = inkN ? inkSum / inkN : 0;
  const abs = new Float32Array(N);
  for (let i = 0; i < N; i++) abs[i] = Math.max(0, dark[i] - paper) / Math.max(0.05, 1 - paper);
  const lim = Math.max(0.08, inkDepth * 0.4);
  const openAbs = opening(abs, W, H, thin);
  const openInk = opening(ink, W, H, thin);
  const near = rankFilter(bin, W, H, 2, true);
  let absN = 0, thickN = 0, thickL = 0, tone = 0, toneL = 0;
  for (let i = 0; i < N; i++) {
    if (abs[i] > lim) absN++;
    if (openAbs[i] > lim) thickN++;
    if (openInk[i] > t) thickL++;
    if (!near[i]) {
      if (Math.abs(dark[i] - paper) > 0.1) tone++;
      if (ink[i] > 0.12) toneL++;
    }
  }
  return {
    paper, paperEven: even / N, inkFrac: inkN / N, inkDepth,
    noise: restSum / Math.max(1, N - inkN) / Math.max(0.02, inkDepth),
    thick: thickN / Math.max(1, absN), coverage: absN / N, thickLocal: thickL / Math.max(1, inkN),
    tone: tone / N, toneLocal: toneL / N,
  };
}

/**
 * Om mørket er bygd av korn eller prikker og ikke av streker (litografi, akvatint, prikkstikk, grovt trykk).
 * Streker går samme vei over et lite område, korn peker alle veier. 0 = bare korn, 1 = klare streker.
 */
export function strokeOrder(dark, W, H) {
  const { gx, gy } = sobel(dark, W, H);
  const N = W * H;
  const part = (f) => {
    const a = new Float32Array(N);
    for (let i = 0; i < N; i++) a[i] = f(gx[i], gy[i]);
    return gaussianBlur(a, W, H, 2.5);
  };
  const xx = part((x) => x * x);
  const yy = part((x, y) => y * y);
  const xy = part((x, y) => x * y);
  let all = 0;
  let same = 0;
  for (let i = 0; i < N; i++) {
    const e = xx[i] + yy[i];
    if (e < 0.02) continue;
    all += e;
    same += Math.hypot(xx[i] - yy[i], 2 * xy[i]);
  }
  return all ? same / all : 1;
}

/** Tynne streker på et jevnt ark. */
const onEvenPaper = (m) =>
  m.inkFrac > 0.004 && m.inkFrac < 0.3 && m.inkDepth > 0.12 && m.noise < 0.14 && m.paperEven > 0.88 && m.thick < 0.6 && m.tone < 0.015;

/** Tynne, mørke streker på et ark med skygge over (foto av en bokside). */
const onShadedPaper = (m) =>
  m.inkFrac > 0.01 && m.inkFrac < 0.2 && m.inkDepth > 0.45 && m.noise < 0.26 && m.thickLocal < 0.2 && m.paper < 0.5;

/**
 * Hva slags tegning bildet er: 'lines' (streker), 'engraving' (tette, svarte streker som gir tone),
 * 'solid' (svarte former), 'painted' (tegning med fargede flater) eller null (foto og annet).
 * Når et mørkt bord eller en skjermramme ligger rundt arket, avgjør midten av bildet.
 * @param img     bildet, alt beskåret
 * @param colour  andel av motivet som har en annen farge enn papiret, 0..1
 * @returns { type, inverted, shaded, framed, ...målene }
 */
export function checkDrawing(img, colour = () => 0) {
  const { W, H, rgb, dark } = shrink(img, 640);
  const m = measureLines(dark, W, H);
  const found = (type, more = {}) => ({ inverted: false, shaded: false, framed: false, grain: false, dense: false, ...m, ...more, type });
  const c = colour({ W, H, rgb, dark, paper: m.paper });
  // Nesten bare rent lyst og rent mørkt: en logo, bokstaver eller en silhuett
  let between = 0;
  for (let i = 0; i < dark.length; i++) if (dark[i] > 0.2 && dark[i] < 0.75) between++;
  between /= dark.length;
  if (c < 0.06 && m.paper < 0.2 && m.inkDepth > 0.6 && m.thick >= 0.6 && between < 0.05 && between < m.coverage * 0.35) return found('solid');
  // Korn skal leses som toner. Som streker blir hvert korn en liten ring eller et nett.
  // Små bokstaver kan også ligne korn, så blant tynne streker er grensen strengere
  const order = m.paperEven > 0.85 ? strokeOrder(dark, W, H) : 1;
  if (onEvenPaper(m)) return order < 0.3 ? found(null, { grain: true }) : found(c > 0.25 ? 'painted' : 'lines');
  if (onShadedPaper(m)) return found('lines', { shaded: true });
  if (c < 0.12 && m.paperEven > 0.85 && m.tone < 0.015 && m.noise < 0.15 && m.coverage < 0.65 && m.thickLocal < 0.6 && m.inkDepth > 0.4) {
    if (order < 0.4) return found(null, { grain: true });
    // Ligger skraveringen så tett at det meste av bildet er grått, bør den helst leses som toner
    let grey = 0;
    for (let i = 0; i < dark.length; i++) if (dark[i] >= 0.12 && dark[i] <= 0.7) grey++;
    return found('engraving', { dense: grey > dark.length * 0.6 });
  }
  if (m.paperEven > 0.95 && m.tone < 0.04 && m.noise < 0.15 && m.inkFrac < 0.35 && m.thickLocal < 0.65) return found('painted');
  let sum = 0;
  for (let i = 0; i < dark.length; i++) sum += dark[i];
  if (sum / dark.length > 0.6) {
    const inv = measureLines(dark.map((v) => 1 - v), W, H);
    if (onEvenPaper(inv) && inv.tone < 0.008 && inv.noise < 0.08) return found('lines', { ...inv, inverted: true });
  }
  const mid = centre(dark, W, H, 0.7);
  const inner = measureLines(mid.dark, mid.W, mid.H);
  if (edgeDark(dark, W, H) > 0.7 && onEvenPaper(inner)) return found('lines', { ...inner, framed: true });
  // Også et trykk med myke toner (litografi) kan være kornet. Kornet er så fint at det må måles i større bilde
  if (m.paperEven > 0.85 && order < 0.6) {
    const big = shrink(img, 1280);
    return found(null, { grain: strokeOrder(big.dark, big.W, big.H) < 0.42 });
  }
  return found(null);
}

/** Hvor mørk den mørkeste halvdelen av bildekanten er. */
function edgeDark(dark, W, H) {
  const e = [];
  for (let x = 0; x < W; x++) e.push(dark[x], dark[(H - 1) * W + x]);
  for (let y = 0; y < H; y++) e.push(dark[y * W], dark[y * W + W - 1]);
  e.sort((a, b) => b - a);
  const n = e.length >> 1;
  return e.slice(0, n).reduce((a, v) => a + v, 0) / n;
}
