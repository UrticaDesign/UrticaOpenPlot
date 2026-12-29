// generators/textImage.js
// Tekst fra bilde: bokstavene i et foto av en bokside, gammel skrift, et skjermbilde eller håndskrift blir linjer som
// plotteren kan tegne. Bokstavene er figurer hele veien. Ingenting leses som tekst, og bildet sendes ingen steder.

import { traceCenterlines } from '../core/centerline.js';
import { FILL_LABELS, FILL_PATTERNS, fillRings } from '../core/fillEngine.js';
import { cutAway, haloTest } from '../core/halo.js';
import { regionsOf } from '../core/heightField.js';
import { gaussianBlur } from '../core/imageFilters.js';
import { isolines, polygonArea } from '../core/marchingSquares.js';
import { createNoise } from '../core/noise.js';
import { ownFiller } from '../core/ownFill.js';
import { photoPlace } from '../core/photoPlace.js';
import { chaikin, resample, simplify } from '../core/polyline.js';
import { createRng } from '../core/prng.js';
import { castShadow, flowWords, maskOf, readText } from '../core/textImage.js';
import { waves } from './inkBlot.js';

const LOOKS = ['outline', 'fill', 'strokes', 'single', 'wave', 'none'];
const flows = (p) => ['lines', 'rings', 'spiral'].includes(p.layout);
const ground = (p) => p.groundFill !== 'none';
const letters = (p) => !['wave', 'none'].includes(p.look);
const filled = (p) => p.look === 'fill' || (letters(p) && p.patternPct > 0);

export const meta = {
  id: 'textImage',
  name: 'Tekst fra bilde',
  category: 'Bilde til plotter',
  usesImage: true,
  readsRawImage: true,
  wholeSheet: () => true, // teksten skaleres til arket her, ikke bildet
  seedless: true, // «Variant» bestemmer i stedet
  fileVariant: 'look',
  series: () => ['look', ['outline', 'fill', 'strokes', 'single', 'wave']],
  starts: [
    { name: 'Tro mot siden', params: {} },
    { name: 'Fylte bokstaver', params: { look: 'fill' } },
    { name: 'Én strek, som en penn', params: { look: 'single' } },
    { name: 'Hvit skrift i et mønster', params: { look: 'none', groundFill: 'parallel', groundMm: 0.9, groundDeg: 35, groundAirMm: 0.3 } },
    { name: 'Skygge bak bokstavene', params: { look: 'outline', shadowMm: 4 } },
    { name: 'Ordene i en spiral', params: { look: 'strokes', layout: 'spiral' } },
    { name: 'Fra tekst til mønster', params: { look: 'outline', patternPct: 55, letterFill: 'truchet', letterFillSpacingMm: 1.4 } },
  ],
  params: [
    {
      key: 'look', label: 'Bokstavene tegnes som', type: 'select', options: LOOKS,
      labels: { outline: 'Omriss, tro mot bildet', fill: 'Omriss med fyll', strokes: 'Flere strøk: tykke streker blir tykke', single: 'Én strek midt i hver strek', wave: 'Bølger i linjer over hele teksten', none: 'Tomt: bare mønsteret rundt vises' },
      default: 'outline',
    },
    { key: 'layout', label: 'Teksten står', type: 'select', options: ['page', 'arch', 'lines', 'rings', 'spiral'], labels: { page: 'Som på siden', arch: 'Siden bøyd i en bue', lines: 'Ordene lagt i nye linjer', rings: 'Ordene i ringer', spiral: 'Ordene i en spiral' }, default: 'page' },
    { key: 'column', label: 'Spalte (0 = hele siden)', type: 'range', min: 0, max: 4, step: 1, default: 0, noRandom: true },
    { key: 'sizePct', label: 'Størrelse på siden (%)', type: 'range', min: 20, max: 100, step: 1, default: 100, showIf: (p) => !flows(p) },
    { key: 'heightMm', label: 'Høyde på bokstavene (mm, 0 = så store det er plass til)', type: 'range', min: 0, max: 40, step: 0.5, default: 0, showIf: flows },
    { key: 'repeatText', label: 'Gjenta teksten til arket er fullt', type: 'checkbox', default: false, showIf: (p) => flows(p) && p.heightMm > 0 },
    { key: 'archPct', label: 'Bue (%)', type: 'range', min: -100, max: 100, step: 1, default: 45, showIf: { layout: 'arch' }, help: 'Under 0 bøyer teksten seg nedover, som en skål.' },
    { key: 'lineSpacing', label: 'Linjeavstand', type: 'range', min: 0.6, max: 3, step: 0.05, default: 1, showIf: flows },

    { type: 'heading', label: 'Lese teksten i bildet' },
    { key: 'inkIs', label: 'Teksten er', type: 'select', options: ['auto', 'dark', 'light'], labels: { auto: 'Finn det ut av bildet', dark: 'Mørkere enn resten', light: 'Lysere enn resten' }, default: 'auto', noRandom: true },
    { key: 'threshold', label: 'Grense mellom blekk og papir', type: 'range', min: 0.05, max: 0.95, step: 0.01, default: 0.5, noRandom: true, help: 'Mot venstre blir bokstavene tykkere, og svakt blekk kommer med. Mot høyre blir de tynnere, og løkkene i e og a åpner seg.' },
    { key: 'localPct', label: 'Hjelp til svake streker (%)', type: 'range', min: 0, max: 100, step: 1, default: 50, noRandom: true },
    { key: 'evenPct', label: 'Jevn ut lys og skygge på papiret (%)', type: 'range', min: 0, max: 100, step: 1, default: 100, noRandom: true },
    { key: 'mendPct', label: 'Lapp slitte bokstaver (%)', type: 'range', min: 0, max: 100, step: 1, default: 15, noRandom: true, help: 'Tetter små hull og sprekker i gammelt trykk. Er tallet høyt, kan løkkene i små bokstaver gro igjen.' },
    { key: 'dustPx', label: 'Fjern støv mindre enn (piksler)', type: 'range', min: 0, max: 200, step: 1, default: 10, noRandom: true },
    { key: 'levelLines', label: 'Rett opp skjeve linjer', type: 'checkbox', default: true, noRandom: true, help: 'Dreier teksten så linjene blir vannrette. Er siden fotografert på skrå, brukes «Rett opp bildet» først.' },
    { key: 'cutEdges', label: 'Ta bort mørke kanter rundt siden', type: 'checkbox', default: true, noRandom: true },

    { type: 'heading', label: 'Bokstavene' },
    { key: 'letterFill', label: 'Fyll i bokstavene', type: 'select', options: ['none', ...FILL_PATTERNS], labels: { none: 'Ingen', ...FILL_LABELS }, default: 'hand', showIf: filled },
    { key: 'letterFillSpacingMm', label: 'Avstand i fyllet (mm)', type: 'range', min: 0.2, max: 10, step: 0.05, default: 0.6, showIf: filled },
    { key: 'letterFillAngleDeg', label: 'Vinkel på fyllet (°)', type: 'range', min: -90, max: 90, step: 1, default: 45, showIf: filled },
    { key: 'penMm', label: 'Avstand mellom strøkene (mm)', type: 'range', min: 0.2, max: 2, step: 0.05, default: 0.4, showIf: { look: 'strokes' } },
    { key: 'waveMm', label: 'Avstand mellom bølgelinjene (mm)', type: 'range', min: 0.5, max: 5, step: 0.05, default: 1.1, showIf: { look: 'wave' } },
    { key: 'waveDeg', label: 'Vinkel på bølgelinjene (°)', type: 'range', min: -90, max: 90, step: 1, default: 0, showIf: { look: 'wave' } },
    { key: 'patternPct', label: 'Fra tekst til mønster (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, showIf: letters, help: 'Bokstavene mister omrisset og blir til mønster, flest mot slutten av teksten.' },
    { key: 'softPct', label: 'Myke opp kantene (%)', type: 'range', min: 0, max: 100, step: 1, default: 20 },
    { key: 'handPct', label: 'Ujevn hånd (%)', type: 'range', min: 0, max: 100, step: 1, default: 0 },
    { key: 'textVariation', label: 'Variant', type: 'range', min: 1, max: 99, step: 1, default: 1 },

    { type: 'heading', label: 'Skygge og bakgrunn' },
    { key: 'shadowMm', label: 'Lengde på skyggen (mm, 0 = ingen)', type: 'range', min: 0, max: 20, step: 0.1, default: 0 },
    { key: 'shadowDeg', label: 'Skyggen faller mot (°)', type: 'range', min: 0, max: 359, step: 1, default: 45, showIf: (p) => p.shadowMm > 0 },
    { key: 'shadowGapMm', label: 'Avstand mellom skyggestrekene (mm)', type: 'range', min: 0.2, max: 4, step: 0.05, default: 0.6, showIf: (p) => p.shadowMm > 0 },
    { key: 'groundFill', label: 'Mønster rundt bokstavene', type: 'select', options: ['none', ...FILL_PATTERNS], labels: { none: 'Ingen', ...FILL_LABELS }, default: 'none' },
    { key: 'groundMm', label: 'Avstand i bakgrunnen (mm)', type: 'range', min: 0.4, max: 15, step: 0.1, default: 2, showIf: ground },
    { key: 'groundDeg', label: 'Vinkel på bakgrunnen (°)', type: 'range', min: -90, max: 90, step: 1, default: 0, showIf: ground },
    { key: 'groundAirMm', label: 'Luft rundt bokstavene (mm)', type: 'range', min: 0, max: 5, step: 0.1, default: 0.6, showIf: ground },
  ],
};

const area = (r) => Math.abs(polygonArea(r));

/** Det samme rutenettet med n ganger så mange ruter hver vei. */
function finer(g, n) {
  if (n <= 1) return g;
  const [cols, rows] = [g.cols * n, g.rows * n];
  const data = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++) {
    const v = Math.max(0, Math.min(g.rows - 1.001, (j + 0.5) / n - 0.5));
    const [a, t] = [Math.floor(v), v % 1];
    for (let i = 0; i < cols; i++) {
      const u = Math.max(0, Math.min(g.cols - 1.001, (i + 0.5) / n - 0.5));
      const [k, f] = [a * g.cols + Math.floor(u), u % 1];
      data[j * cols + i] = (g.data[k] * (1 - f) + g.data[k + 1] * f) * (1 - t) + (g.data[k + g.cols] * (1 - f) + g.data[k + g.cols + 1] * f) * t;
    }
  }
  return { ...g, cols, rows, data, cellMm: g.cellMm / n };
}

export function generate(ctx) {
  const { params: p, boundsMm: b, imageSampler: img, progress } = ctx;
  if (!img) return [];
  const own = ownFiller(ctx);
  const seed = Math.round(p.textVariation) * 37;
  const [rng, noise] = [createRng(seed), createNoise(seed)];
  const got = readText(img.grids.raw('grey'), img.width, img.height, {
    ink: p.inkIs, threshold: p.threshold, even: p.evenPct / 100, local: p.localPct / 100, dustPx: p.dustPx, edges: p.cutEdges, level: p.levelLines, column: p.column,
  });
  const { w, h, words, tall } = got;
  progress?.(0.3);
  const place = photoPlace(img, b);
  const info = { text: true, clarity: got.clarity, words: words.length, lines: got.lines, columns: got.columns, whole: true, place: { x: place.x, y: place.y, w: place.w, h: place.h, flip: place.flip } };
  if (!words.length) return [{ layerIndex: 0, name: 'Bokstaver', color: '#1f2a37', polylines: [], photo: info }];

  // ---- Omrissene, i bildets egne ruter
  const mend = p.mendPct / 100;
  const calm = Math.max(0.01, p.softPct / 100) * Math.min(1.1, tall * 0.035) + mend * tall * 0.03;
  const ink = calm > 0.15 ? gaussianBlur(got.ink, w, h, calm) : got.ink;
  const grid = { cols: w, rows: h, data: ink, cellMm: 1, x0: 0, y0: 0, b: { x: 0, y: 0, w, h } };
  const holeMin = Math.max(2, (tall * (0.06 + 0.22 * mend)) ** 2);
  const wordAt = (x, y) => {
    for (const r of [0, 1, 2, 3]) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const [u, v] = [Math.floor(x) + i, Math.floor(y) + j];
      const id = u >= 0 && v >= 0 && u < w && v < h ? got.label[v * w + u] : -1;
      if (id >= 0 && got.wordOf[id] >= 0) return got.wordOf[id];
    }
    return -1;
  };
  const figures = [];
  for (const rings of regionsOf(isolines(grid, 0, { padValue: -1 }).map((r) => [...r, r[0]]).filter((r) => r.length > 4))) {
    if (area(rings[0]) < Math.max(2, p.dustPx * 0.5)) continue;
    const word = wordAt(...rings[0][0]);
    if (word < 0) continue;
    figures.push({ word, rings: rings.filter((r, i) => !i || area(r) > holeMin) });
  }
  progress?.(0.45);

  // ---- Hvor ordene havner på arket
  const normal = words.map((q) => (q.tall > tall * 1.25 || q.tall < tall * 0.75 ? tall / q.tall : 1)); // overskrifter får samme høyde i nye linjer
  let s; // mm for hver rute
  let spots; // { word, map(x, y) }
  let box = b;
  if (flows(p)) {
    const lay = (scale) => flowWords(words.map((q, i) => ({ w: (q.x1 - q.x0 + 1) * scale * normal[i] })), {
      b, layout: p.layout, lead: tall * scale * 2.3 * p.lineSpacing, gap: tall * scale * 0.75, repeat: p.repeatText && p.heightMm > 0,
    });
    let found;
    if (p.heightMm > 0) {
      s = p.heightMm / tall;
      // Er ordene for store til å få plass, blir de mindre
      while (!(found = lay(s)) && s > 0.001) s *= 0.96;
    } else {
      let [low, high] = [0, (b.h * 0.6) / tall];
      for (let i = 0; i < 22; i++) {
        const mid = (low + high) / 2;
        const t = lay(mid);
        if (t) low = mid, found = t;
        else high = mid;
      }
      s = low;
    }
    spots = (found ?? []).map(({ i, at }) => ({ word: i, map: (x, y) => at((x - words[i].x0) * s * normal[i], (y - words[i].base) * s * normal[i]) }));
  } else {
    const [x0, x1] = [Math.min(...words.map((q) => q.x0)), Math.max(...words.map((q) => q.x1)) + 1];
    const [y0, y1] = [Math.min(...words.map((q) => q.y0)), Math.max(...words.map((q) => q.y1)) + 1];
    const [tw, th] = [x1 - x0, y1 - y0];
    const mid = [b.x + b.w / 2, b.y + b.h / 2];
    const zoom = (p.sizePct / 100) * (img.settings?.zoom ?? 1) * (ground(p) || p.look === 'wave' || p.shadowMm > 0 ? 0.92 : 1); // plass til mønster rundt
    const [ox, oy] = [mid[0] + (img.settings?.offsetXMm ?? 0), mid[1] + (img.settings?.offsetYMm ?? 0)];
    if (p.layout === 'arch' && Math.abs(p.archPct) > 2) {
      // Hele siden bøyes om et punkt under arket (eller over). Bredden på midten av teksten er den samme før og etter.
      const turn = (Math.abs(p.archPct) / 100) * 2.6;
      const sign = Math.sign(p.archPct);
      const R = Math.max(tw / turn, th * 0.62);
      const bend = (x, y) => {
        const a = (x - x0 - tw / 2) / R;
        const r = R - sign * (y - y0 - th / 2);
        return [r * Math.sin(a), sign * (R - r * Math.cos(a))];
      };
      let [l, r, t, u] = [Infinity, -Infinity, Infinity, -Infinity];
      for (let i = 0; i <= 40; i++) for (const y of [y0, y1]) {
        const [x, v] = bend(x0 + (tw * i) / 40, y);
        l = Math.min(l, x), r = Math.max(r, x), t = Math.min(t, v), u = Math.max(u, v);
      }
      s = Math.min(b.w / (r - l), b.h / (u - t)) * zoom;
      spots = words.map((q, word) => ({ word, map: (x, y) => {
        const [e, f] = bend(x, y);
        return [ox + (e - (l + r) / 2) * s, oy + (f - (t + u) / 2) * s];
      } }));
    } else {
      s = Math.min(b.w / tw, b.h / th) * zoom;
      const map = (x, y) => [ox + (x - x0 - tw / 2) * s, oy + (y - y0 - th / 2) * s];
      spots = words.map((q, word) => ({ word, map }));
      const [left, top] = map(0, 0);
      info.place = { x: left, y: top, w: w * s, h: h * s, flip: false };
    }
  }
  const bent = p.layout !== 'page' && p.layout !== 'lines';
  const soft = p.softPct >= 60 ? 2 : p.softPct >= 25 ? 1 : 0;
  const shake = p.handPct / 100;
  const hand = ([x, y]) => (shake ? [x + shake * 0.055 * tall * s * noise.simplex2(x * 0.35, y * 0.35), y + shake * 0.055 * tall * s * noise.simplex2(x * 0.35 + 50, y * 0.35)] : [x, y]);
  const onSheet = (pl, map) => {
    // Fint nok til at små bokstaver får runde buer også når arket forstørres
    let pts = simplify(pl, Math.min(0.15, 0.06 / Math.max(0.05, s)));
    pts = chaikin(pts, Math.max(1, soft));
    if (bent || shake) pts = resample(pts, Math.max(0.5, 0.5 / s));
    return simplify(pts.map((q) => hand(map(...q))), 0.02);
  };
  const byWord = new Map();
  for (const f of figures) byWord.set(f.word, [...(byWord.get(f.word) ?? []), f]);
  // Hver bokstav på arket, i leserekkefølge
  const placed = [];
  spots.forEach((spot, n) => {
    for (const f of byWord.get(spot.word) ?? []) {
      const rings = f.rings.map((r) => onSheet(r, spot.map)).filter((r) => r.length > 3);
      if (rings.length) placed.push({ rings, along: spots.length > 1 ? n / (spots.length - 1) : 0.5 });
    }
  });
  progress?.(0.6);

  // ---- Bokstavene
  const lines = [];
  const fills = [];
  const share = letters(p) ? p.patternPct / 100 : 0;
  for (const q of placed) q.pattern = share > 0 && 0.75 * (1 - q.along) + 0.25 * rng.random() < share;
  const pour = (rings, pattern, sp, deg) => fillRings(rings, { pattern, spacingMm: sp, angleDeg: deg, waveAmpMm: sp * 0.45, waveLenMm: sp * 4, dotSizeMm: pattern === 'circles' ? sp * 0.6 : Math.min(0.5, sp * 0.35), tileMm: sp * 5 }, createRng(seed), noise);
  const plain = placed.filter((q) => !q.pattern);
  if (p.look === 'outline' || p.look === 'fill') for (const q of plain) lines.push(...q.rings);
  if (p.look === 'strokes') for (const q of plain) lines.push(...q.rings, ...pour(q.rings, 'concentric', p.penMm, 0));
  if (p.look === 'single' && plain.length) {
    // Små bokstaver leses i et finere rutenett, så korte haler og hjørner blir med
    const fine = Math.max(1, Math.min(Math.ceil(64 / tall), Math.floor(Math.sqrt(7e6 / (w * h)))));
    const mm = { spurLengthMm: tall * 0.05, minLengthMm: tall * 0.05, snapGapMm: tall * 0.02, minSpeckMm2: 1, fillHolesMm2: holeMin, simplifyToleranceMm: 0.18, smoothCurves: soft, cornerAngleDeg: 40, junctionRefine: true, cornerRecovery: true };
    // Blekket som ikke hører til de valgte ordene, er ikke med
    const only = ink.map((v, k) => (v > -0.35 ? Math.max(0, Math.min(1, v + 0.4)) : 0)); // litt strengere, så bokstaver som så vidt tar i hverandre, skilles
    const mid = traceCenterlines(finer({ ...grid, data: only }, fine), { ...mm, threshold: 0.5, autoThreshold: false, hysteresis: 0, invertLines: false }).lines;
    const strokes = new Map();
    for (const pl of mid) {
      const word = wordAt(...pl[pl.length >> 1]);
      if (word >= 0) strokes.set(word, [...(strokes.get(word) ?? []), pl]);
    }
    // Prikker og punktum har ingen midtstrek. De tegnes med omrisset, så å ikke blir a.
    for (const f of figures) {
      const xs = f.rings[0].map((q) => q[0]), ys = f.rings[0].map((q) => q[1]);
      const long = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
      const has = (strokes.get(f.word) ?? []).some((pl) => pl.some(([x, y]) => x >= Math.min(...xs) - 1 && x <= Math.max(...xs) + 1 && y >= Math.min(...ys) - 1 && y <= Math.max(...ys) + 1));
      if (!has && long < tall * 0.8) strokes.set(f.word, [...(strokes.get(f.word) ?? []), f.rings[0]]);
    }
    spots.forEach((spot, n) => {
      if (share > 0 && 1 - n / Math.max(1, spots.length - 1) < share) return;
      for (const pl of strokes.get(spot.word) ?? []) lines.push(simplify((bent || shake ? resample(pl, Math.max(0.5, 0.5 / s)) : pl).map((q) => hand(spot.map(...q))), 0.02));
    });
  }
  if (filled(p) && p.letterFill !== 'none') for (const q of placed) {
    if (p.look !== 'fill' && !q.pattern) continue;
    own.fill({
      to: fills, layer: 1, name: 'Fyll', color: '#b5533c', rings: q.rings, pattern: p.letterFill, spacing: p.letterFillSpacingMm, angle: (p.letterFillAngleDeg * Math.PI) / 180,
      draw: () => pour(q.rings, p.letterFill, p.letterFillSpacingMm, p.letterFillAngleDeg),
    });
  }
  progress?.(0.75);

  const all = placed.flatMap((q) => q.rings);
  // Feltet teksten står i, med litt luft rundt. Mønsteret i bakgrunnen og bølgene holder seg der.
  if (!flows(p) && all.length) {
    let [l, r, t, u] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const ring of all) for (const [x, y] of ring) l = Math.min(l, x), r = Math.max(r, x), t = Math.min(t, y), u = Math.max(u, y);
    const pad = Math.max(3, tall * s * 0.9);
    [l, t] = [Math.max(b.x, l - pad), Math.max(b.y, t - pad)];
    box = { x: l, y: t, w: Math.min(b.x + b.w, r + pad) - l, h: Math.min(b.y + b.h, u + pad) - t };
  }
  const cell = Math.max(0.12, Math.min(0.3, tall * s * 0.03));
  if (p.look === 'wave' && all.length) {
    const mask = maskOf(all, box, cell);
    const deep = { ...mask, data: gaussianBlur(mask.data, mask.cols, mask.rows, Math.max(0.7, (p.waveMm * 0.18) / cell)) };
    const depth = (x, y) => {
      const [i, j] = [Math.floor((x - box.x) / cell), Math.floor((y - box.y) / cell)];
      return i < 0 || j < 0 || i >= mask.cols || j >= mask.rows ? 0 : Math.max(0.001, deep.data[j * mask.cols + i]);
    };
    lines.push(...waves(box, (p.waveDeg * Math.PI) / 180, p.waveMm, depth));
  }
  const shadow = p.shadowMm > 0 && all.length ? castShadow(maskOf(all, b, cell), { d: p.shadowMm, a: (p.shadowDeg * Math.PI) / 180, spacing: p.shadowGapMm }) : [];
  let back = [];
  if (ground(p) && all.length) {
    const sheet = [[box.x, box.y], [box.x + box.w, box.y], [box.x + box.w, box.y + box.h], [box.x, box.y + box.h], [box.x, box.y]];
    back = pour([sheet, ...all], p.groundFill, p.groundMm, p.groundDeg);
    if (p.groundAirMm > 0) back = cutAway(back, haloTest(all, p.groundAirMm), p.groundAirMm);
    if (shadow.length) back = cutAway(back, haloTest(shadow, Math.max(0.3, p.shadowGapMm * 0.7)), 0.5);
  }
  progress?.(1);
  return [
    { layerIndex: 0, name: 'Bokstaver', color: '#1f2a37', polylines: lines, photo: info },
    ...[{ layerIndex: 1, name: 'Fyll', color: '#b5533c', polylines: fills }, { layerIndex: 2, name: 'Skygge', color: '#6f7f8f', polylines: shadow }, { layerIndex: 3, name: 'Bakgrunn', color: '#3f7f86', polylines: back }].filter((l) => l.polylines.length),
    ...own.guides,
  ];
}
