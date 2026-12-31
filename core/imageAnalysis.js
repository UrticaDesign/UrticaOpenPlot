// core/imageAnalysis.js
// Leser bildets egenskaper (lyshet, kontrast, kanter, bakgrunn, farger, hvor motivet ligger) og
// foreslår startinnstillinger for hver bildealgoritme. Forslagene er et utgangspunkt å justere fra,
// ikke et fasitsvar. DOM-fri.

import { cropImage } from './imageSampler.js';
import { checkDrawing, shrink } from './lineArtCheck.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const round = (v, step) => Number((Math.round(v / step) * step).toFixed(4));
const num = (v) => String(v).replace('.', ',');
const pct = (v) => `${Math.round(v * 100)} %`;
const labelOf = (gen, key, val) => gen.meta.params.find((d) => d.key === key)?.labels?.[val] ?? val;

/** Papirets farge: medianen av pikslene som har papirets tone. */
function paperColour(rgb, dark, paper) {
  return rgb.map((ch) => {
    const v = [];
    for (let i = 0; i < ch.length; i++) if (Math.abs(dark[i] - paper) < 0.05) v.push(ch[i]);
    if (!v.length) return 1;
    v.sort((a, b) => a - b);
    return Math.max(0.3, v[v.length >> 1]);
  });
}

/** Fargestyrke 0..1 i hver piksel, når papiret regnes som hvitt. */
function chromaOf(rgb, white) {
  return rgb[0].map((_, i) => {
    const r = Math.min(1, rgb[0][i] / white[0]);
    const g = Math.min(1, rgb[1][i] / white[1]);
    const b = Math.min(1, rgb[2][i] / white[2]);
    return Math.max(r, g, b) - Math.min(r, g, b);
  });
}

/** Andel av motivet som har tydelig farge. */
export function colourShare({ rgb, dark, paper }) {
  const c = chromaOf(rgb, paperColour(rgb, dark, paper));
  let n = 0, col = 0;
  for (let i = 0; i < c.length; i++) {
    if (dark[i] < paper + 0.08 && c[i] < 0.15) continue;
    n++;
    if (c[i] > 0.15) col++;
  }
  return n > c.length * 0.002 ? col / n : 0;
}

/** Analyserer det beskårne bildet i lav oppløsning (maks 256 px). */
export function analyzeImage(image, globals = {}) {
  const img = cropImage(image, globals);
  const { W, H, rgb, dark: shade } = shrink(img, 256);
  const drawing = checkDrawing(img, colourShare);
  // Lyse streker på mørk bunn måles som om bildet var snudd, slik det blir tegnet
  const L = drawing.inverted ? shade : shade.map((v) => 1 - v);
  // Farge måles mot papiret: gulnet papir er ikke farge i motivet
  const sheet = drawing.paper < 0.5 && drawing.paperEven > 0.7 ? paperColour(rgb, shade, drawing.paper) : [1, 1, 1];
  const C = chromaOf(rgb, sheet);

  const N = W * H;
  const sorted = Float32Array.from(L).sort();
  const q = (f) => sorted[clamp(Math.floor(f * (N - 1)), 0, N - 1)];
  let mean = 0, chroma = 0;
  for (let i = 0; i < N; i++) (mean += L[i]), (chroma += C[i]);
  mean /= N;
  chroma /= N;
  let v = 0;
  for (let i = 0; i < N; i++) v += (L[i] - mean) ** 2;
  const std = Math.sqrt(v / N);
  let white = 0, dark = 0;
  for (let i = 0; i < N; i++) {
    if (L[i] > 0.88) white++;
    if (L[i] < 0.3) dark++;
  }
  const whiteFrac = white / N;
  const darkFrac = dark / N;
  const midFrac = 1 - whiteFrac - darkFrac;

  // Kanttetthet (Sobel på det nedskalerte bildet)
  let edges = 0;
  let hv = 0;
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const p = (dx, dy) => L[(y + dy) * W + x + dx];
      const gx = p(1, -1) + 2 * p(1, 0) + p(1, 1) - p(-1, -1) - 2 * p(-1, 0) - p(-1, 1);
      const gy = p(-1, 1) + 2 * p(0, 1) + p(1, 1) - p(-1, -1) - 2 * p(0, -1) - p(1, -1);
      if (Math.hypot(gx, gy) > 1) {
        edges++;
        // Kanter som går vannrett eller loddrett (bygninger, tekniske motiver)
        const a = Math.abs(Math.atan2(gy, gx)) % (Math.PI / 2);
        if (a < 0.17 || a > Math.PI / 2 - 0.17) hv++;
      }
    }
  const edgeDensity = edges / ((W - 2) * (H - 2));
  const straightness = edges ? hv / edges : 0;

  // Bakgrunn: kanten av bildet
  let rim = [];
  for (let x = 0; x < W; x++) rim.push(L[x], L[(H - 1) * W + x]);
  for (let y = 1; y < H - 1; y++) rim.push(L[y * W], L[y * W + W - 1]);
  // Stikker en bit av noe annet inn i et hjørne, er arket rundt like jevnt for det
  const middle = Float32Array.from(rim).sort()[rim.length >> 1];
  const even = rim.filter((v) => Math.abs(v - middle) < 0.1);
  if (even.length > rim.length * 0.8) rim = even;
  const borderMean = rim.reduce((a, v) => a + v, 0) / rim.length;
  const borderStd = Math.sqrt(rim.reduce((a, v) => a + (v - borderMean) ** 2, 0) / rim.length);
  const plainBackground = borderStd < 0.08 && borderMean > 0.7;
  const paperTone = plainBackground && borderMean < 0.9;

  // Motivets tyngdepunkt og utstrekning (vektet med mørkhet over bakgrunnen)
  const base = plainBackground ? borderMean : 1;
  let sw = 0, sx = 0, sy = 0;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const w = Math.max(0, base - L[y * W + x] - 0.05);
      sw += w;
      sx += w * (x + 0.5);
      sy += w * (y + 0.5);
    }
  const cx = sw > 0 ? sx / sw / W : 0.5;
  const cy = sw > 0 ? sy / sw / H : 0.5;

  // Motivet alene (når bakgrunnen er jevn): et lyst ark rundt et mørkt motiv skal ikke gjøre at
  // hele bildet regnes som «lyst», og antall punkter/streker skal følge motivets flate.
  let subN = 0, subSum = 0, subC = 0;
  if (plainBackground) {
    const lim = borderMean - 0.08;
    for (let i = 0; i < N; i++) if (L[i] < lim) (subN++, (subSum += L[i]), (subC += C[i]));
  }
  // Fargemetning i selve motivet: et fargerikt motiv på hvitt ark skal regnes som fargerikt
  const subjectChroma = plainBackground && subN ? subC / subN : chroma;
  const subjectFrac = plainBackground ? subN / N : 1;
  const subjectMean = plainBackground && subN ? subSum / subN : mean;
  // Andel av flaten som skal ha blekk (0..1): motivets størrelse × hvor mørkt det er
  const inkCoverage = plainBackground ? subjectFrac * clamp((borderMean - subjectMean) / Math.max(0.2, borderMean), 0.15, 1) : 1 - mean;

  const range = q(0.98) - q(0.02);
  const read = (drawing) => {
    const lineArt = drawing.type === 'lines';
    const drawn = drawing.type !== null;
    const colorful = drawing.type === 'painted' || (!drawn && (chroma > 0.15 || subjectChroma > 0.12));
    const highKey = !drawn && subjectMean > 0.68;
    const lowKey = !drawn && subjectMean < 0.38;
    const flat = !drawn && range < 0.55;

    let kind = 'photo';
    if (drawn) kind = { lines: 'line-art', painted: 'colored-line-art', engraving: 'engraving', solid: 'silhouette' }[drawing.type];
    else if (colorful && edgeDensity > 0.12 && std > 0.2 && borderMean > 0.6) kind = 'illustration';
    else if (drawing.grain) kind = 'grain';
    else if (highKey) kind = 'high-key';
    else if (lowKey) kind = 'low-key';
    else if (flat) kind = 'flat';

    return {
      width: img.width, height: img.height, aspect: img.width / img.height,
      mean, std, range, p02: q(0.02), p50: q(0.5), p98: q(0.98),
      whiteFrac, darkFrac, midFrac, edgeDensity, straightness, chroma, subjectChroma,
      borderMean, plainBackground, paperTone, cx, cy, subjectFrac, subjectMean, inkCoverage,
      lineArt, drawing, colorful, highKey, lowKey, flat, kind,
    };
  };
  const st = read(drawing);
  // Et stikk med så tett skravering at strekene flyter sammen til grått. Verktøy som skal vise lys og skygge,
  // leser det som toner. Ellers blir skraveringen til svarte flater eller et mønster i mønsteret (blekkspruten, 28. des.)
  if (drawing.dense) st.asTones = read({ ...drawing, type: null, grain: true });
  return st;
}

const KIND_TEXT = {
  'line-art': 'strektegning',
  'colored-line-art': 'strektegning med farger',
  engraving: 'kobberstikk eller tett pennetegning',
  silhouette: 'svarte former på lys bunn',
  illustration: 'fargerik illustrasjon',
  grain: 'kornete trykk eller tegning med toner',
  'high-key': 'lyst bilde',
  'low-key': 'mørkt bilde',
  flat: 'bilde med lite kontrast',
  photo: 'foto med vanlig kontrast',
};

/** Kort beskrivelse av det analysen fant. */
export function describeBits(st) {
  const detail = st.edgeDensity > 0.15 ? 'mange detaljer' : st.edgeDensity > 0.05 ? 'middels detaljer' : 'få detaljer';
  const bits = [`${KIND_TEXT[st.kind]}`, `lyshet ${pct(st.mean)}`, `toneomfang ${pct(st.range)}`, `hvitt ${pct(st.whiteFrac)}`, detail];
  if (st.straightness > 0.45) bits.push('mange rette linjer');
  if (st.paperTone && !st.drawing?.inverted) bits.push('papirtone i bakgrunnen');
  if (st.colorful) bits.push('mye farge');
  return bits;
}
export function describe(st) {
  return describeBits(st).join(', ');
}

// Disse leser fargene i bildet: der skal ikke tonene strekkes så hardt at fargene endrer seg
const COLOUR_TOOLS = new Set(['colorLayer', 'connectedSketch', 'crossStitch', 'mapFromImage', 'paintByNumber', 'paintFromImage']);

// Følger strekene i en tegning én for én, også når de ligger tett
const FOLLOWS_STROKES = new Set(['centerline']);

/**
 * Forslag til forbehandling (felles «Bilde & forbehandling»): tonene i bildet strekkes, så papiret eller
 * det lyseste blir hvitt og det mørkeste nesten svart.
 */
function suggestGlobals(st, id) {
  const g = {};
  const d = st.drawing;
  const colour = COLOUR_TOOLS.has(id) && st.colorful;
  g.backgroundRemoval = 0;
  g.gamma = 1;
  let light, dark, most;
  if (st.lineArt) {
    light = 1 - d.paper;
    dark = light * (1 - d.inkDepth);
    // «Fjern bakgrunn» sammenligner med papiret rundt hvert punkt. Det passer tynne streker på ark med
    // skygge, men visker ut store flater i motivet på andre bilder (fisken ble borte, 25. des.)
    if (d.shaded) {
      g.backgroundRemoval = 0.5;
      light = 1;
      dark = Math.min(0.9, (1 - d.inkDepth) / 0.775);
    } else light -= 0.03; // litt korn i papiret blir også hvitt
    most = 3;
  } else {
    light = st.plainBackground ? Math.min(st.borderMean, st.p98) - (st.paperTone ? 0.02 : 0) : st.p98;
    dark = st.p02;
    most = colour ? 1.2 : 2.4;
  }
  const span = Math.max(0.1, light - dark);
  g.contrast = round(clamp(0.92 / span, 1, most), 0.05);
  const tone = (v, b) => clamp((v - 0.5) * g.contrast + 0.5 + b, 0.02, 0.98);
  const paper = st.lineArt || st.plainBackground;
  // Lysstyrken legger papiret (eller det lyseste) på hvitt. Rekker ikke kontrasten til, som på et svært
  // flatt foto, legges midten av tonene litt over midt på i stedet
  let shift = (paper ? 1 : 0.95) - ((light - 0.5) * g.contrast + 0.5);
  if (!paper && g.contrast * span < 0.75) shift = 0.66 - ((st.p50 - 0.5) * g.contrast + 0.5);
  if (colour) shift = clamp(shift, 0, 0.12);
  g.brightness = Math.round(clamp(shift * 100, -60, 60));
  // gamma > 1 lysner mellomtonene, < 1 mørkner dem. Midten av motivet skal ligge i mellomtonene
  if (!d.type && !colour) {
    const mid = tone(st.plainBackground ? st.subjectMean : st.p50, g.brightness / 100);
    if (mid < 0.4) g.gamma = round(clamp(Math.log(mid) / Math.log(0.42), 1, 1.5), 0.05);
    else if (mid > 0.72) g.gamma = round(clamp(Math.log(mid) / Math.log(0.68), 0.6, 1), 0.05);
  }
  // Lyse deler av motivet ligger ofte nær papiret, og mørke deler blir lett en jevn flate. Lokal kontrast
  // viser ribber, folder og omriss i begge (ammonitten der de lyse ribbene ble borte, 28. des.)
  // «Formfølgende skravering» finner selv mye av formen, og leser en tett gravering strek for strek
  const form = id === 'flowHatching';
  if (!st.lineArt && d.type !== 'solid' && !colour && !(form && d.dense)) {
    g.localContrast = form ? 0.4 : st.plainBackground ? 1 : 0.5;
    if (st.plainBackground && !d.type) g.whiteCutoff = 1;
  }
  if (d.inverted) g.invert = true;
  const crisp = st.drawing.type !== null || d.dense === true;
  // «Formfølgende skravering» følger selv prikker og streker i en tett gravering, så den skal ikke gjøres uskarp
  if (d.grain && !(d.dense && form)) {
    // Kornet i trykket jevnes ut til toner
    g.blurRadiusPx = round(clamp(Math.max(st.width, st.height) / 500, 1, 6), 0.1);
    g.sharpenAmount = 0;
    return g;
  }
  g.blurRadiusPx = crisp ? 0.4 : st.edgeDensity > 0.2 ? 1.2 : 0.8;
  g.sharpenAmount = crisp ? 0.2 : st.edgeDensity < 0.06 ? 0.5 : 0.3;
  return g;
}

/**
 * Forslag for én generator.
 * @param gen  generatormodulen (meta med params og eventuelle presets)
 * @param st   resultatet fra analyzeImage
 * @param b    tegneområdet i mm { w, h }
 * @returns { params, globals, notes: string[] }
 */
export function suggestSettings(gen, analysis, b = { w: 170, h: 257 }) {
  const id = gen.meta.id;
  const st = (!FOLLOWS_STROKES.has(id) && analysis.asTones) || analysis;
  const area = b.w * b.h;
  const short = Math.min(b.w, b.h);
  const ink = clamp(1 - st.mean, 0.05, 0.9);
  const notes = [];
  const p = {};
  // Felles størrelser
  // Et lite motiv på et stort ark trenger tettere linjer for å vise detaljene
  const fine = st.plainBackground ? clamp(Math.sqrt(st.subjectFrac) * 1.5, 0.65, 1) : 1;
  const spacing = round(clamp((short / 95) * fine, 1, 4), 0.1);
  const type = st.drawing.type;
  // Forbehandlingen har alt lagt tonene riktig, så kurven trenger ikke rette på mørke bilder en gang til
  const toneCurve = st.highKey ? 0.8 : 1;
  const liftOnWhite = st.whiteFrac > 0.3 || st.plainBackground || st.lineArt;
  // Papiret er gjort hvitt av kontrast og lysstyrke, så grensen for «hvitt» trenger bare litt luft
  const whiteThr = st.highKey ? 0.02 : st.paperTone ? 0.08 : 0.05;
  const fcx = round(clamp(st.cx, 0.2, 0.8), 0.01);
  const fcy = round(clamp(st.cy, 0.2, 0.8), 0.01);
  // Antall tonenivåer bestemmer også hvor lyse partier som får strek (lysere enn 1 / nivåer blir stående)
  const toneLevels = st.drawing.type === 'solid' ? 3 : st.std > 0.2 ? 5 : 6;

  switch (id) {
    case 'photoSketch': {
      const style = type ? 'technical-pen' : st.straightness > 0.45 && st.edgeDensity > 0.05 ? 'architectural-ink' : 'portrait-pencil';
      Object.assign(p, gen.meta.presets?.[style] || {}, { sketchPreset: style });
      p.focusCenterX = fcx;
      p.focusCenterY = fcy;
      notes.push(`Stilen er satt til «${labelOf(gen, 'sketchPreset', style)}».`);
      if (st.lineArt) {
        // Strekene er alt tegnet: bare konturpasset, uten ny skravering over dem
        p.enableShadingPass = false;
        p.edgeMethod = 'dog';
        p.edgeSensitivity = 0.6;
        p.minOutlineLengthMm = 1;
        notes.push('Bildet er en strektegning, så det legges ikke skravering over strekene.');
      } else {
        p.toneLevels = Math.min(7, toneLevels);
        p.enableDetailPass = !type && !st.plainBackground;
        p.vignetteFade = 0.35;
        p.focusRadiusRatio = 0.7;
        notes.push('Stilen passer til bildetypen; fokuspunktet er lagt der motivet er tyngst.');
      }
      break;
    }
    case 'vectorize':
      if (type && type !== 'painted') {
        p.mode = 'threshold';
        // Papiret er gjort hvitt og blekket mørkt, så grensen ligger litt under midten for å få med tynne streker
        p.thresholdLevel = st.lineArt ? 0.35 : 0.45;
        p.fillMode = 'hatch';
        p.resolutionMm = 0.2;
        p.presmoothing = 0.4;
        if (st.lineArt) notes.push('Strektegning: strekene får et rent omriss og fylles med tett skravering. «Midtlinje-vektorisering (strektegning)» gir én linje per strek.');
        else notes.push('Svarte former: én terskel gir rent omriss og jevnt fyll.');
      } else if (st.colorful) {
        p.mode = 'color';
        p.colorCount = 5;
        notes.push('Mye farge: fargeseparasjon gir ett lag per farge.');
      } else {
        p.mode = 'multilevel';
        p.levels = 5;
        p.minLevel = 0.12;
        p.maxLevel = 0.85;
        p.levelDistribution = 'equalize';
        notes.push('Foto: flere tonenivåer innenfor bildets eget toneomfang.');
      }
      p.hatchSpacingMm = round(clamp(short / 150, 0.8, 2), 0.1);
      // Rolige flater: mer utjevning og større minsteflate jo flere små detaljer (støy) bildet har
      // (tynne streker i strektegninger forsvinner hvis de jevnes ut, så der holdes det lavt)
      p.shapeSmoothMm = type ? 0.1 : round(clamp(0.3 + st.edgeDensity * 2, 0.3, 0.8), 0.05);
      p.minAreaMm2 = type ? 0.5 : round(clamp(2 + st.edgeDensity * 15, 2, 8), 0.5);
      p.fillInsetMm = type ? 0.1 : 0.3;
      p.fillMinRunMm = type ? 0.3 : 1.5;
      // Svarte streker og former er smale: tett fyll uten luft, ellers blir de hullete
      if (type && type !== 'painted') {
        p.hatchSpacingMm = 0.5;
        p.simplifyToleranceMm = 0.04;
        p.minLengthMm = 1;
      }
      notes.push(`Kantene jevnes ut ${num(p.shapeSmoothMm)} mm, og flekker under ${num(p.minAreaMm2)} mm² fjernes, så fyllet blir roligere.`);
      break;
    case 'centerline': {
      // Et kobberstikk er tett med fine streker. En tegning med få, brede streker (Urtica 28. des.: et flettet
      // dyreornament) mistet de brede strekene med det valget, så den regnes som en ren strektegning
      const dense = type === 'engraving' && st.drawing.coverage > 0.3;
      const kind = type === 'painted' ? 'colored' : dense ? 'engraving' : st.lineArt && (st.drawing.shaded || st.drawing.paper > 0.05) ? 'book-photo' : 'clean';
      Object.assign(p, gen.meta.presets?.[kind] || {}, { imageType: kind });
      p.shadingMode = 'none';
      p.invertLines = !!st.drawing.inverted;
      if (type === 'solid') {
        p.flattenPaper = false;
        p.fillHandling = 'outline';
        p.maxLineWidthMm = 2;
        notes.push('Svarte former: de brede flatene får omriss, og tynne streker får én linje.');
      } else if (type) {
        if (st.lineArt || (type === 'engraving' && !dense)) {
          // Brede streker er også streker: de skal ikke falle bort som flater
          if (type !== 'painted') p.fillHandling = 'keep';
          p.smoothCurves = 2;
          // Fint rutenett og lite utjevning, så to streker tett ved siden av hverandre ikke smelter sammen til én
          p.resolutionMm = 0.12;
          p.presmoothing = 0.25;
          p.hysteresis = 0.2;
          p.snapGapMm = 0.4;
          p.paperRadiusMm = 3;
          if (!st.drawing.shaded) p.minSpeckMm2 = 0.3;
        }
        notes.push(`Bildetype «${labelOf(gen, 'imageType', kind)}».`);
      } else {
        // Foto: linjene trekkes ut av bildet, og det legges ikke skravering over
        p.source = 'photo';
        p.lineDetailMm = round(clamp(short / 180, 0.6, 1.5), 0.05);
        p.lineSensitivity = 0.7;
        p.hysteresis = 0.6;
        p.minLengthMm = 3;
        p.minSpeckMm2 = 1;
        notes.push('Bildet ser ikke ut som en strektegning, så linjene trekkes ut av fotoet.');
      }
      break;
    }
    case 'mapFromImage': {
      // Gammelt kart: jevn, lys bakgrunn med papirtone; trykt kart: rene farger; ellers flyfoto
      const kind = type || st.paperTone || (st.plainBackground && !st.colorful) ? 'oldMap' : st.colorful && st.whiteFrac > 0.25 ? 'printedMap' : st.edgeDensity < 0.08 ? 'aerialLines' : 'aerial';
      Object.assign(p, gen.meta.presets?.[kind] || {}, { imageType: kind });
      if (type && type !== 'painted') p.colorCount = 2;
      else if (st.plainBackground && !st.colorful) p.colorCount = 4;
      p.resolutionMm = round(clamp(short / 700, 0.18, 0.6), 0.01);
      notes.push(`Bildetype «${labelOf(gen, 'imageType', kind)}».`, 'Hver farge blir et eget lag; juster «Antall farger» hvis to ting som skal skilles havner i samme farge.');
      break;
    }
    case 'squiggleCam':
      p.lineCount = Math.round(clamp(b.h / spacing, 20, 220));
      p.maxAmplitudeMm = round(spacing * 0.5, 0.05);
      p.toneCurve = toneCurve;
      p.penLiftOnWhite = liftOnWhite;
      p.whiteThreshold = whiteThr;
      // Rette linjer tåler å ligge tettere enn bølger, og grensen følger hvor lyst motivet er
      p.lineSpacingMm = round(clamp(spacing * 0.6, 0.7, 2), 0.05);
      p.drawFrom = st.highKey ? 0.1 : st.lineArt ? 0.35 : 0.2;
      p.fullFrom = st.highKey ? 0.55 : 0.75;
      p.crossFrom = st.highKey ? 0.45 : 0.65;
      notes.push(`${p.lineCount} linjer med ${num(spacing)} mm avstand.`);
      break;
    case 'spiralPortrait':
    case 'concentricRings':
      p.centerXRatio = fcx;
      p.centerYRatio = fcy;
      p[id === 'spiralPortrait' ? 'spiralSpacingMm' : 'ringSpacingMm'] = spacing;
      p.maxAmplitudeMm = round(spacing * 0.45, 0.05);
      p.toneCurve = toneCurve;
      p.penLiftOnWhite = liftOnWhite;
      p.whiteThreshold = whiteThr;
      notes.push(`Senteret er lagt i motivets tyngdepunkt, ${num(spacing)} mm mellom rundene.`);
      if (!liftOnWhite) notes.push('Lite hvitt i bildet, så pennen går sammenhengende.');
      break;
    case 'halftone':
      p.cellSizeMm = round(clamp((short / (type ? 90 : 72)) * fine, 1.3, 6), 0.1);
      p.toneCurve = toneCurve;
      p.whiteThreshold = whiteThr;
      notes.push(`Rutestørrelse ${num(p.cellSizeMm)} mm.`);
      break;
    case 'photoTiles':
      p.minCellMm = round(clamp((short / 85) * fine, 1.4, 5), 0.1);
      p.splitAt = round(st.flat ? 0.07 : 0.12, 0.005);
      p.toneCurve = toneCurve;
      p.whiteThreshold = whiteThr;
      notes.push(`Rutestørrelse ${num(p.minCellMm)} mm.`);
      break;
    case 'stippling':
    case 'tspArt': {
      // Omtrent 1 punkt per mm² helt sort flate
      const cov = clamp(st.inkCoverage ?? ink, 0.03, 0.9);
      const n = area * cov * 0.9;
      if (id === 'tspArt') {
        // Linjeavstanden bestemmer antallet punkter; små ark trenger tettere linjer for å vise detaljene
        p.densityMode = 'spacing';
        p.lineSpacingMm = round(clamp(short / 345, 0.45, 0.8), 0.05);
        // På et jevnt ark skal også de lyseste ribbene og det svakeste omrisset få linje
        p.toneCurve = type ? 1.2 : st.plainBackground ? 1.5 : 1.8;
        p.whiteThreshold = !type && st.paperTone ? 0.05 : whiteThr;
        notes.push(`${num(p.lineSpacingMm)} mm mellom linjene der bildet er mørkest.`);
        break;
      }
      p.pointCount = Math.round(clamp(st.lineArt ? area * st.drawing.inkFrac * 1.6 : n * 1.4, 2500, 24000) / 100) * 100;
      p.toneCurve = type ? 1 : 1.4;
      if (st.lineArt) {
        // Prikkene skal ligge tett langs strekene, og korte streker skal ikke ryddes bort som støv
        p.densityResolutionMm = 0.3;
        p.cleanBackground = false;
      }
      p.whiteThreshold = whiteThr;
      notes.push(`${p.pointCount} punkter ut fra arkstørrelse og hvor mørkt bildet er.`);
      break;
    }
    case 'shortStrokes': {
      const cov = clamp(st.inkCoverage ?? ink, 0.03, 0.9);
      p.strokeCount = Math.round(clamp(area * (st.lineArt ? st.drawing.inkFrac * 1.6 : cov * 0.7), 2500, 30000) / 100) * 100;
      p.toneCurve = type ? 1 : 1.3;
      p.direction = 'contour';
      p.strokeLenMinMm = round(1.4 * fine, 0.1);
      p.strokeLenMaxMm = round((st.lineArt ? 2 : 4) * fine, 0.1);
      p.detailMm = st.lineArt ? 0.6 : round(2.4 * fine, 0.1);
      p.angleJitterDeg = st.lineArt ? 4 : 10;
      p.whiteThreshold = whiteThr;
      notes.push(`${p.strokeCount} streker ut fra arkstørrelse og hvor mørkt bildet er.`);
      break;
    }
    case 'imageFlow':
      p.direction = 'contour';
      p.fieldBlurMm = round(clamp((short / 75) * fine, 1.2, 4), 0.1);
      p.minLengthMm = 2.5;
      p.minSpacingMm = round(clamp(short / 340, 0.45, 1), 0.05);
      p.maxSpacingMm = round(clamp((short / 45) * fine, 2.5, 6), 0.5);
      p.toneCurve = toneCurve;
      p.whiteThreshold = whiteThr;
      notes.push(`Linjene følger formene, ${num(p.minSpacingMm)}–${num(p.maxSpacingMm)} mm mellom dem.`);
      break;
    case 'stringArt':
      p.shape = Math.abs(st.aspect - 1) < 0.1 && !(st.plainBackground && st.subjectFrac > 0.25) ? 'circle' : 'rectangle';
      p.lineCount = Math.round(clamp(900 + ink * 3200, 1000, 3000) / 100) * 100;
      p.toneCurve = 2;
      notes.push(`${p.shape === 'circle' ? 'Rund' : 'Rektangulær'} ramme etter bildets format, ${p.lineCount} tråder.`);
      break;
    case 'lowPoly':
      p.pointCount = Math.round(clamp(250 + st.edgeDensity * 4000, 250, 2500) / 10) * 10;
      p.edgeFocus = round(clamp(0.6 + st.edgeDensity, 0.6, 0.9), 0.05);
      p.toneCurve = toneCurve;
      p.whiteThreshold = whiteThr;
      notes.push(`${p.pointCount} punkter, flest langs kantene.`);
      break;
    case 'crossHatching':
    case 'flowHatching':
    case 'scribbleSketch':
    case 'greedyLines':
      p.toneLevels = clamp(toneLevels + (st.highKey ? 1 : 0), 2, 8);
      if (id !== 'greedyLines') p.hatchSpacingMaxMm = round(2.6 * fine, 0.1);
      if (id === 'flowHatching') p.hatchSpacingMaxMm = round(1.8 * fine, 0.1);
      if (id === 'scribbleSketch') {
        // Små kruseduller, så smale former og mørke flekker blir med
        p.toneLevels = 7;
        p.hatchSpacingMinMm = 0.35;
        p.hatchSpacingMaxMm = 1;
        p.strokeLengthMinMm = 4;
        p.strokeLengthMaxMm = 18;
      }
      if (id === 'crossHatching' && type) p.strokeLengthMinMm = 1;
      if (id === 'greedyLines') p.hatchSpacingMinMm = 0.5;
      p.enableHighlightProtection = !st.highKey;
      notes.push(`${p.toneLevels} tonenivåer${st.highKey ? '; lyse partier får også streker' : ''}.`);
      break;
    case 'charcoalGuide':
      p.levels = type ? 3 : 4;
      p.paperPct = Math.round(clamp(st.highKey ? 15 : st.lowKey ? 35 : 25, 10, 45));
      notes.push(`${p.levels} tonenivåer.`);
      break;
    case 'crossStitch':
      p.colorMode = (type && type !== 'painted') || (st.plainBackground && !st.colorful) ? 'tone' : 'image';
      p.colorCount = st.colorful ? 8 : 4;
      p.skipBackground = st.plainBackground;
      p.stitchMm = round(clamp((short / 95) * fine, 1.2, 3), 0.1);
      notes.push(p.colorMode === 'tone' ? 'Bildet har én farge, så det sys med én tråd etter lys og mørke.' : `${p.colorCount} farger.`);
      break;
    case 'preciseLines':
      // Finner kanter: på en strektegning blir det en linje på hver side av streken
      p.minLengthMm = type ? 1.2 : 1.8;
      p.sensitivity = round(st.edgeDensity > 0.18 && !type ? 0.5 : 0.6, 0.05);
      if (type && type !== 'painted') {
        p.lineSource = 'ink';
        notes.push('Tegning: linjene følger midten av strekene, én linje per strek. Brede, svarte partier får omriss.');
      } else {
        p.lineSource = 'edges';
        notes.push('Linjene følger kantene i motivet.');
      }
      break;
    case 'connectedSketch':
      Object.assign(p, gen.meta.starts?.find((x) => x.name === 'Fine detaljer')?.params || {});
      p.colorCount = type && type !== 'painted' ? 2 : st.colorful ? 5 : 4;
      if (st.lineArt) p.minPatchMm2 = 1;
      notes.push(`${p.colorCount} farger.`);
      break;
    case 'colorLayer':
      p.colorCount = type && type !== 'painted' ? 1 : st.colorful ? 4 : 3;
      // Uten mye farge er det det mørkeste laget som viser motivet
      p.colorIndex = !type && !st.colorful ? p.colorCount : Math.max(1, p.colorCount - 1);
      p.skipBackground = st.plainBackground;
      p.minPatchMm2 = type ? 1 : 6;
      if (type && type !== 'painted') {
        // Én farge: blekket. Smale, svarte streker trenger tette og presise strøk
        Object.assign(p, { spacingMm: 0.5, looseness: 0.15, spillMm: 0, shade: 0, highlights: 0, thinStrokes: 'on' });
        notes.push('Tegning: bare strekene og de svarte partiene fargelegges. Papiret inne i figuren står åpent.');
      }
      notes.push('Dette verktøyet tegner én farge om gangen. «Bygg bildet i lag» lager alle fargene.');
      break;
    case 'paintByNumber':
      p.colorCount = type && type !== 'painted' ? 3 : st.colorful ? 12 : 6;
      p.presmoothing = type ? 0.6 : 1.5;
      p.resolutionMm = type ? 0.4 : 0.6;
      p.cleanupRadius = st.lineArt ? 1 : 2;
      p.minAreaMm2 = type ? 8 : 20;
      notes.push(`${p.colorCount} farger.`);
      break;
    case 'paintFromImage':
      p.paintCount = type && type !== 'painted' ? 3 : st.colorful ? 6 : 4;
      p.brushWidthMm = round(clamp((short / 45) * fine, 2, 6), 0.5);
      p.detailBrushMm = type ? 1 : 2;
      p.presmoothing = type ? 0.6 : 1.5;
      p.minAreaMm2 = type ? 8 : 25;
      notes.push(`${p.paintCount} farger.`);
      break;
    case 'imageTopography':
      // I tegninger ligger alle kotene oppå hverandre langs kanten av blekket, så der holder det med få
      p.levels = type === 'solid' || st.lineArt ? 3 : type ? 6 : Math.round(clamp(20 - st.std * 30, 9, 16));
      p.skipLightest = st.whiteFrac > 0.25 || st.plainBackground ? 1 : 0;
      p.smoothingCells = type ? 0 : st.edgeDensity > 0.15 ? 2 : 3;
      if (type) p.resolutionMm = 0.3;
      notes.push(`${p.levels} koter${p.skipLightest ? ', det lyseste nivået hoppes over' : ''}.`);
      break;
    default:
      break;
  }

  if (st.drawing.grain) {
    // Disse finner kanter og flater selv, og ville ellers tegnet rundt hvert korn
    if (id === 'preciseLines') Object.assign(p, { detailMm: 0.9, minLengthMm: 5 });
    if (id === 'connectedSketch') Object.assign(p, { detailMm: 0.35, presmoothing: 2.5, cleanup: 3, fineLines: 0 });
    if (id === 'mapFromImage') Object.assign(p, { presmoothing: 3, cleanupRadius: 3 });
    if (id === 'paintByNumber' || id === 'paintFromImage') p.presmoothing = 2.5;
    notes.push(st.drawing.dense ? 'Skraveringen i bildet er så tett at den leses som toner, ikke som enkeltstreker.' : 'Bildet er kornet, så kornet jevnes ut til toner før det tegnes.');
  }
  const globals = suggestGlobals(st, id);
  // Midtlinje har sin egen innstilling for lyse streker
  if (id === 'centerline') delete globals.invert;
  if (id === 'mapFromImage') {
    // Fargene skal skilles: ikke press kontrasten (det gjør algoritmen selv)
    if (st.colorful) {
      globals.contrast = Math.min(globals.contrast, 1.1);
      globals.brightness = 0;
    }
  }
  if (globals.backgroundRemoval > 0) notes.push('Papirtone i bakgrunnen fjernes.');
  else if ((st.lineArt ? st.drawing.paper > 0.03 && !st.drawing.inverted : st.paperTone)) notes.push('Papiret i bildet har en farge: det gjøres hvitt og blir ikke tegnet.');
  if (st.drawing.shaded && COLOUR_TOOLS.has(id) && id !== 'crossStitch') notes.push('Det ligger skygge over arket, og dette verktøyet leser fargene slik de er. Et foto i jevnere lys gir et bedre resultat.');
  if (st.drawing.inverted) notes.push('Bildet har lyse streker på mørk bunn. Strekene tegnes, ikke bunnen.');
  if (st.drawing.framed) notes.push('Det er mørke kanter rundt arket. Beskjær dem bort under «Bildejustering», så blir de ikke tegnet.');
  if (globals.localContrast > 0 && st.plainBackground) notes.push('Lokal kontrast henter fram detaljene i både lyse og mørke deler av motivet.');
  if (globals.gamma !== 1) notes.push(globals.gamma < 1 ? 'Mellomtonene gjøres mørkere fordi bildet er lyst.' : 'Mellomtonene lysnes fordi bildet er mørkt.');
  if (globals.contrast > 1.2) notes.push(st.lineArt ? 'Kontrasten økes så strekene blir tydelige.' : 'Kontrasten økes fordi toneomfanget er lite.');

  // Hold forslagene innenfor glidebrytergrensene og bare for parametere som finnes
  const defs = new Map(gen.meta.params.filter((d) => d.key).map((d) => [d.key, d]));
  const params = {};
  for (const [k, val] of Object.entries(p)) {
    const d = defs.get(k);
    if (!d) continue;
    if (d.type === 'range' && typeof val === 'number') params[k] = clamp(val, d.min, d.max);
    else if (d.type === 'select' && !d.options.includes(val)) continue;
    else params[k] = val;
  }
  return { params, globals, notes };
}

/**
 * Hvilke bildealgoritmer som passer dette bildet best (Urtica 25. des.: sjekk de andre algoritmene).
 * Gir [{ id, score, why }] sortert, høyest først. Score 0–1.
 */
export function rankAlgorithms(analysis) {
  const st = analysis.asTones || analysis;
  const s = {};
  const why = {};
  const set = (id, v, w) => {
    if ((s[id] ?? -1) < v) {
      s[id] = v;
      why[id] = w;
    }
  };
  const type = st.drawing.type;
  if (type === 'lines') {
    set('centerline', 1, 'strektegning: følger midten av strekene');
    set('tspArt', 0.75, 'én lang linje som følger strekene');
    set('vectorize', 0.7, 'omriss av hver strek, som bokstaver og logoer');
    set('flowHatching', 0.6, 'korte strøk langs strekene');
    set('stippling', 0.55, 'prikker langs strekene');
    set('photoSketch', 0.5, 'gjør strekene om til en penneskisse');
  } else if (type === 'engraving') {
    set('vectorize', 0.95, 'svarte og hvite partier med rent omriss');
    set('tspArt', 0.9, 'én sammenhengende linje');
    set('crossHatching', 0.85, 'klassisk kryss-skravering');
    set('stippling', 0.8, 'lys bakgrunn: prikkene samler seg på motivet');
    set('centerline', 0.6, 'følger de tynne strekene');
    set('preciseLines', 0.6, 'rene linjer langs kantene');
  } else if (type === 'solid') {
    set('vectorize', 1, 'rent omriss og jevnt fyll');
    set('preciseLines', 0.9, 'bare omrisset');
    set('tspArt', 0.85, 'én sammenhengende linje');
    set('stippling', 0.8, 'lys bakgrunn: prikkene samler seg på motivet');
    set('crossHatching', 0.75, 'klassisk kryss-skravering');
    set('centerline', 0.7, 'omriss av flatene og én linje i tynne streker');
  } else if (type === 'painted') {
    set('preciseLines', 0.95, 'rene linjer langs kantene');
    set('vectorize', 0.9, 'fargeflater med omriss, ett lag per farge');
    set('crossStitch', 0.8, 'mye farge: ett lag per farge');
    set('centerline', 0.75, 'følger de tynne strekene');
    set('tspArt', 0.75, 'én sammenhengende linje');
    set('paintByNumber', 0.7, 'fargeflater med nummer');
    set('mapFromImage', 0.6, 'fargeflater og linjer som et kart');
    set('crossHatching', 0.6, 'klassisk kryss-skravering');
  } else {
    const clean = st.plainBackground;
    const clear = !st.flat;
    if (st.drawing.dense) set('centerline', 0.86, 'følger de tynne strekene');
    set('preciseLines', clear || clean ? 0.9 : 0.55, 'rene linjer langs kantene');
    set('tspArt', clean ? 0.88 : 0.8, 'én sammenhengende linje');
    set('stippling', clean ? 0.9 : 0.8, clean ? 'lys bakgrunn: prikkene samler seg på motivet' : 'punkter etter tonen');
    set('crossHatching', clear || clean ? 0.82 : 0.7, 'klassisk kryss-skravering');
    set('flowHatching', clean && !st.colorful ? 0.89 : st.edgeDensity > 0.04 ? 0.78 : 0.65, 'skravering som følger formene');
    set('halftone', st.flat && !clean ? 0.82 : 0.7, st.flat && !clean ? 'lite kontrast: tydelige prikker i raster' : 'prikker i raster');
    set('photoSketch', st.edgeDensity > 0.04 ? 0.75 : 0.6, 'tegner kontur og skygge');
    set('imageTopography', st.flat && !clean ? 0.75 : 0.5, 'høydekurver etter tonen');
    set('shortStrokes', 0.6, 'korte streker etter tonen, som en blyantskisse');
    set('greedyLines', 0.6, 'lange linjer lagt tettest der det er mørkt');
    set('connectedSketch', 0.6, 'én linje i hver farge');
    set('charcoalGuide', clean ? 0.62 : 0.5, 'tynne streker du tegner over med kull');
    set('photoTiles', 0.5, 'ruter eller fliser etter tonen');
    set('squiggleCam', st.std > 0.2 ? 0.6 : 0.5, 'bølgelinjer etter tonen');
    const centred = Math.abs(st.cx - 0.5) < 0.12 && Math.abs(st.cy - 0.5) < 0.12;
    set('spiralPortrait', centred ? 0.6 : 0.4, centred ? 'motivet står midt i bildet' : 'spiral etter tonen');
    set('concentricRings', centred ? 0.6 : 0.35, 'ringer etter tonen');
    set('vectorize', st.colorful ? (st.kind === 'illustration' ? 0.95 : 0.85) : 0.65, st.colorful ? 'mye farge: ett lag per farge' : 'tonenivåer som flater');
    if (st.colorful) {
      set('crossStitch', 0.81, 'mye farge: ett lag per farge');
      set('paintByNumber', 0.7, 'fargeflater med nummer');
      set('paintFromImage', 0.65, 'maling med pensel, farge for farge');
      set('mapFromImage', st.straightness > 0.35 ? 0.6 : 0.35, 'fargeflater og linjer som et kart');
    }
    if (st.straightness > 0.45 && st.edgeDensity > 0.05) set('photoSketch', 0.85, 'mange rette linjer: arkitekturstil');
  }
  return Object.keys(s).map((id) => ({ id, score: Math.round(s[id] * 100) / 100, why: why[id] })).sort((a, b) => b.score - a.score);
}

/** Hva slags bilde hver bildealgoritme liker best (vises i panelet og i veiledningen). */
export const IMAGE_NEEDS = {
  preciseLines: 'Beste bilde: skarpt foto med tydelige detaljer og rolig bakgrunn.',
  colorLayer: 'Beste bilde: tydelige farger og jevn bakgrunn.',
  charcoalGuide: 'Beste bilde: ett stort motiv med tydelig lys og skygge og rolig bakgrunn. Små detaljer blir borte i de brede kullstrekene.',
  photoSketch: 'Beste bilde: tydelige kanter og rolig bakgrunn. Uskarpe foto gir rotete streker.',
  wood: 'Beste bilde: endeved eller planke fotografert rett ovenfra i jevnt lys. For endeved bør hele stokken være synlig, på en rolig bakgrunn. En pusset eller fuktet flate viser årringene best.',
  treeCrown: 'Beste bilde: ett tre mot en jevn, lys himmel, helst overskyet og uten vind. Unngå andre trær og hus rett bak kronen.',
  spiderWeb: 'Beste bilde: ett nett rett forfra mot mørk, rolig bakgrunn, gjerne med dugg og lys fra siden.',
  bulbCut: 'Beste bilde: et ferskt snitt tatt rett ovenfra i jevnt lys, mot en rolig bakgrunn. Tørk av fukten først.',
  cracks: 'Beste bilde: tørr leire eller is, tatt rett mot flaten. Lavt lys fra siden får fram sprekkene.',
  cobbles: 'Beste bilde: brostein tatt rett ovenfra. Lavt lys fra siden, eller mørke og fuktige fuger, gjør dem tydelige.',
  stone: 'Beste bilde: ren stein tatt rett mot flaten, i jevnt lys. Våt stein viser årene tydeligst.',
  paintedMarble: 'Beste bilde: en marmorplate, en søyle eller en marmorert flate, tatt rett forfra i jevnt lys uten gjenskinn.',
  inkBlot: 'Beste bilde: en svart form på hvit bunn, tegnet i Krita eller Procreate, eller tusj på hvitt papir i jevnt lys.',
  crazing: 'Beste bilde: glasur eller batikk tatt rett mot flaten i jevnt lys uten gjenskinn, med mørke sprekker på lys bunn.',
  pastePaper: 'Beste bilde: klisterpapir tatt rett ovenfra i jevnt lys, med tydelig forskjell på sporene og klisteret.',
  shibori: 'Beste bilde: farget stoff lagt flatt og tatt rett ovenfra i jevnt lys, med tydelig forskjell på hvitt og farge.',
  graining: 'Beste bilde: en ådret dør, et møbel eller en planke, tatt rett forfra i jevnt lys uten gjenskinn i lakken.',
  marbling: 'Beste bilde: marmorert papir, suminagashi eller stoff, tatt rett ovenfra i jevnt lys, med tydelig forskjell på fargene.',
  water: 'Beste bilde: vann med tydelige lyse og mørke felt, skarpt og uten mye annet i bildet.',
  beetleTracks: 'Beste bilde: innsiden av barken eller veden under, tatt rett mot flaten i lavt lys fra siden.',
  lichen: 'Beste bilde: stein med lav, tatt rett mot flaten i jevnt lys. Tørr lav skiller seg best fra steinen.',
  shells: 'Beste bilde: ett skjell mot en rolig bakgrunn, i lavt lys fra siden, så ribbene kaster skygge.',
  feathers: 'Beste bilde: én fjær mot en rolig bakgrunn med en annen farge, tatt rett ovenfra i jevnt lys.',
  rockArt: 'Beste bilde: tatt rett mot berget i lavt lys fra siden, morgen eller kveld, så furene får skygge. Gå aldri på ristningene.',
  coins: 'Beste bilde: én mynt rett ovenfra, uten blits, med mykt lys fra siden og en rolig bakgrunn.',
  woodCarving: 'Beste bilde: rett forfra, med mykt lys fra siden, så snittene får skygge. Unngå blits.',
  statues: 'Beste bilde: én statue mot en rolig bakgrunn, i lys fra siden, så skyggene viser formen.',
  paintings: 'Beste bilde: tatt rett forfra i jevnt lys, uten blits og gjenskinn. Bilder med få og klare farger blir best.',
  latticework: 'Beste bilde: tatt rett forfra. Et vindu leses best innenfra i dagslys, og en port mot lys himmel eller en lys vegg.',
  seaUrchins: 'Beste bilde: ett dyr rett ovenfra mot en rolig bakgrunn i en annen tone. Skall uten pigger leses best, i skrått lys.',
  skeletons: 'Beste bilde: lyse knokler mot en mørk og rolig bakgrunn, skarpt og i jevnt lys.',
  cones: 'Beste bilde: én kongle mot en rolig bakgrunn, i jevnt lys, tatt rett fra siden eller rett på stilken.',
  leafVeins: 'Beste bilde: ett blad holdt mot lyset, rett forfra, eller lagt på et lysbord eller hvitt papir.',
  bark: 'Beste bilde: bark tatt rett mot stammen, skarpt og nært. Lavt lys fra siden får fram sprekkene.',
  succulents: 'Beste bilde: én plante rett ovenfra mot en rolig bakgrunn, i jevnt lys uten harde skygger.',
  gills: 'Beste bilde: undersiden av én sopp mot en mørk, rolig bakgrunn, i lavt lys fra siden.',
  ferns: 'Beste bilde: ett bregneblad lagt flatt på hvitt papir eller et lysbord, tatt rett ovenfra.',
  seedHeads: 'Beste bilde: tørre planter mot lys himmel eller snø, skarpt og uten rot bak.',
  centerline: 'Beste bilde: strektegning, gravyr eller håndskrift med mørke linjer på lys bakgrunn.',
  vectorize: 'Beste bilde: tydelige flater og kanter, få farger. Logoer, silhuetter og illustrasjoner.',
  shortStrokes: 'Beste bilde: tydelig lys og skygge. Konturfølgende retning passer portretter og dyr; kryss passer flater.',
  stippling: 'Beste bilde: tydelig lys og skygge og ren hvit bakgrunn. Grå, strukturert bakgrunn gir prikker overalt (bruk rens av løse prikker).',
  tspArt: 'Beste bilde: sterk kontrast og ren bakgrunn. Motivet bør fylle bildet.',
  halftone: 'Beste bilde: myke overganger med både mørke og lyse partier. Bleke bilder: hev svartpunktet i tonekurven.',
  photoTiles: 'Beste bilde: tydelig motiv og rolig bakgrunn. Mye struktur i hele bildet gir bare små ruter.',
  spiralPortrait: 'Beste bilde: ansikt eller motiv midt i bildet, sterk kontrast.',
  concentricRings: 'Beste bilde: motiv midt i bildet, sterk kontrast.',
  squiggleCam: 'Beste bilde: portrett eller motiv med store mørke og lyse felt.',
  crossHatching: 'Beste bilde: myke overganger og tydelig lys.',
  flowHatching: 'Beste bilde: tydelig form og lys, gjerne et portrett eller en gjenstand.',
  imageFlow: 'Beste bilde: tydelige former og retninger (hår, bølger, ved).',
  stringArt: 'Beste bilde: enkelt motiv med mørke omriss, gjerne portrett, beskåret tett.',
  greedyLines: 'Beste bilde: enkelt motiv med sterk kontrast.',
  lowPoly: 'Beste bilde: de fleste motiver. Svært lyse bilder blir tomme.',
  imageTopography: 'Beste bilde: myke overganger, gjerne ansikt eller landskap.',
  scribbleSketch: 'Beste bilde: de fleste motiver med tydelig lys og skygge.',
  crossStitch: 'Beste bilde: ett tydelig motiv med klare farger. Forstør motivet hvis det er lite.',
  mapFromImage: 'Beste bilde: skannet eller rett ovenfra fotografert kart med tydelige farger, eller et skarpt flyfoto. Skjev vinkel og gjenskinn gir rotete flater.',
};
