// generators/tspArt.js
// TSP-kunst (Kategori 5C): punkter fordeles etter mørkhet (vektet stippling) og bindes sammen til
// én lang, sammenhengende linje uten kryssinger (core/tsp.js og core/lineRoute.js). Hele bildet plottes uten ett
// eneste pennelløft. Linjen følger motivet rundt hvite partier; bare helt løse deler bindes sammen over det hvite.
// Tettheten styres av avstanden mellom linjene i de mørkeste delene, så det en forsterker eller demper med penselen
// i designvinduet, ikke tar punkter fra resten av bildet. Valgfritt: flere linjer (én per område, gjerne hvert sitt
// lag), eller løft pennen der linjen ville krysset hvitt eller hoppet langt.

import { densityPoints, relaxPoints } from '../core/stipple.js';
import { optimizeTour } from '../core/tsp.js';
import { dropSpecks, shareBridges, softenLine, treeTour, whiteMap } from '../core/lineRoute.js';
import { sampleGrid } from '../core/edgeTrace.js';
import { cleanPoints } from './stippling.js';
import { TONE_PARAMS, makeTone } from '../core/toneControls.js';

/** Flere punkter enn dette gjør beregningen og SVG-filen for tung; da økes avstanden litt i stedet. */
export const MAX_POINTS = 60000;

export const meta = {
  id: 'tspArt',
  name: 'TSP-kunst (én sammenhengende linje)',
  category: 'Bilde til plotter',
  usesImage: true,
  shapeAware: true, // linjen snur ved kanten av «Form»
  brushInPanel: true, // knappene «Forsterk» og «Demp» vises også øverst i panelet
  params: [
    { type: 'heading', label: 'Linjen' },
    { key: 'lineMode', label: 'Antall linjer', type: 'select', options: ['one', 'several', 'lift'], labels: { one: 'Én sammenhengende linje', several: 'Flere linjer (én per område)', lift: 'Løft pennen over hvit bakgrunn og lange hopp' }, default: 'one', help: 'Én linje går rundt de hvite partiene. Deler av bildet som ligger helt for seg selv, bindes sammen der det hvite er smalest.' },
    { key: 'lineCount', label: 'Antall linjer', type: 'range', min: 2, max: 24, step: 1, default: 4, showIf: { lineMode: 'several' } },
    { key: 'linesOnOwnLayers', label: 'Hver linje på eget lag (egen penn)', type: 'checkbox', default: false, showIf: { lineMode: 'several' } },
    { key: 'maxJumpMm', label: 'Løft ved hopp lengre enn (mm)', type: 'range', min: 1, max: 40, step: 0.5, default: 6, showIf: { lineMode: 'lift' } },
    { key: 'smoothing', label: 'Utjevning (kantete ← → myk)', type: 'range', min: 0, max: 10, step: 0.5, default: 2, help: 'Helt til venstre går linjen rett fra punkt til punkt. Mot høyre blir krøllene roligere og bølgene lengre, og de minste detaljene forsvinner.' },
    { key: 'closedLoop', label: 'Lukket sløyfe (slutter der den starter)', type: 'checkbox', default: false, showIf: { lineMode: 'one' } },
    { key: 'minPiecePoints', label: 'Dropp små biter med færre punkter enn', type: 'range', min: 1, max: 40, step: 1, default: 8 },
    { type: 'heading', label: 'Tetthet' },
    { key: 'densityMode', label: 'Styr tettheten med', type: 'select', options: ['spacing', 'count'], labels: { spacing: 'Avstand mellom linjene', count: 'Antall punkter' }, default: 'spacing', help: 'Med avstand får hvert område så mange punkter som tonen trenger, og «Forsterk» og «Demp» i tegnevinduet virker bare der du maler. Med antall punkter fordeles et fast antall over hele bildet.' },
    { key: 'lineSpacingMm', label: 'Finhet (fin ← → grov; mm mellom linjene i det mørkeste)', type: 'range', min: 0.3, max: 3, step: 0.05, default: 0.6, showIf: { densityMode: 'spacing' }, help: 'Omtrent 1,5 ganger bredden på pennen gir mørke flater uten at de gror igjen. Blir det flere enn 60 000 punkter, økes avstanden litt av seg selv.' },
    { key: 'points', label: 'Antall punkter', type: 'range', min: 200, max: 60000, step: 100, default: 12000, showIf: { densityMode: 'count' } },
    { key: 'edgeDetail', label: 'Kanter og detaljer (tydelige ← → som ellers)', type: 'range', flip: true, min: 0, max: 1, step: 0.05, default: 0.4, help: 'Flere punkter langs kantene i bildet, så øyne, konturer og små detaljer kommer tydeligere fram.' },
    { key: 'densityResolutionMm', label: 'Detalj i tonen (fin ← → grov; mm per rute)', type: 'range', min: 0.1, max: 3, step: 0.05, default: 0.25, help: 'Mot høyre jevnes tonene ut, så små flekker og korn i bildet ikke synes. Omrisset er like skarpt.' },
    { key: 'toneCurve', label: 'Tonekurve (høyere = mer kontrast)', type: 'range', min: 0.3, max: 4, step: 0.05, default: 1.8 },
    { key: 'whiteThreshold', label: 'Ingen punkter der mørkhet er under', type: 'range', min: 0, max: 0.5, step: 0.005, default: 0.04 },
    { key: 'iterations', label: 'Punktene (tilfeldige ← → jevnt fordelt)', type: 'range', min: 0, max: 20, step: 1, default: 20 },
    ...TONE_PARAMS,
    { key: 'cleanBackground', label: 'Fjern løse punkter i lyse områder', type: 'checkbox', default: true },
    { key: 'cleanLightness', label: 'Fjern punkter der omgivelsen er lysere enn (mørkhet under)', type: 'range', min: 0, max: 0.4, step: 0.005, default: 0.08, showIf: { cleanBackground: true } },
    { key: 'cleanRadiusMm', label: 'Nabo-radius (mm, minst; øker av seg selv når punktene er glisne)', type: 'range', min: 0.5, max: 8, step: 0.1, default: 2.5, showIf: { cleanBackground: true } },
    { key: 'cleanMinNeighbors', label: 'Fjern punkter med færre naboer enn', type: 'range', min: 0, max: 8, step: 1, default: 2, showIf: { cleanBackground: true } },
  ],
};

/** Linjen skal ikke lete etter en vei rundt hvitt som er smalere enn dette (i linjeavstander). */
const SMALL_GAP = 2.2;

/** Én linje gjennom punktene som følger motivet. Åpen linje: den lukkede ruten kuttes der den krysser mest hvitt. */
function tourOf(xy, p, white, spacing, rng, progress) {
  if (xy.length < 2) return xy.slice();
  const start = treeTour(xy, white, spacing * 1.3, rng);
  const tour = optimizeTour(xy, start, { kicks: Math.round(xy.length * 0.6), rng, onProgress: progress, extra: white.whiteCost, extraFrom: spacing * SMALL_GAP });
  const n = tour.length;
  if (p.closedLoop && p.lineMode === 'one') return [...tour, tour[0]].map((i) => xy[i]);
  let cut = 0, longest = -1;
  for (let i = 0; i < n; i++) {
    const a = xy[tour[i]], b = xy[tour[(i + 1) % n]];
    const L = Math.hypot(a[0] - b[0], a[1] - b[1]) + white.whiteCost(...a, ...b);
    if (L > longest) (longest = L), (cut = i + 1);
  }
  return tour.map((_, i) => xy[tour[(cut + i) % n]]);
}

/** Deler linjen der den krysser hvitt eller hopper langt («Løft pennen …»). */
function splitLine(line, p, white, spacing) {
  const out = [];
  let cur = [line[0]];
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L > p.maxJumpMm || (L > spacing * SMALL_GAP && white.whiteMm(...a, ...b) > spacing * 1.5)) {
      out.push(cur);
      cur = [b];
    } else cur.push(b);
  }
  out.push(cur);
  return out.filter((pl) => pl.length >= Math.max(2, Math.round(p.minPiecePoints || 1)));
}

/** Enkel k-means på punktene: gir sammenhengende områder til hver sin linje. */
function clusters(xy, k, rng) {
  const cs = Array.from({ length: k }, () => xy[Math.floor(rng.random() * xy.length)].slice());
  const lab = new Int32Array(xy.length);
  for (let it = 0; it < 12; it++) {
    const sx = new Float64Array(k), sy = new Float64Array(k), sn = new Float64Array(k);
    for (let i = 0; i < xy.length; i++) {
      let best = 0, bd = Infinity;
      for (let c = 0; c < k; c++) { const d = (xy[i][0] - cs[c][0]) ** 2 + (xy[i][1] - cs[c][1]) ** 2; if (d < bd) (bd = d), (best = c); }
      lab[i] = best; sx[best] += xy[i][0]; sy[best] += xy[i][1]; sn[best]++;
    }
    for (let c = 0; c < k; c++) if (sn[c]) cs[c] = [sx[c] / sn[c], sy[c] / sn[c]];
  }
  const groups = Array.from({ length: k }, () => []);
  xy.forEach((pt, i) => groups[lab[i]].push(pt));
  return groups.filter((g) => g.length > 1);
}

/** Innstillinger lagret før tettheten ble styrt av linjeavstanden: behold antallet punkter. */
export function upgradeParams(params) {
  // Før 28. desember 2026 var «Løft pennen …» standard og delte linjen i mange biter. Den het 'avoid-background'
  if (params.lineMode === 'avoid-background') params = { ...params, lineMode: 'one' };
  if (params.iterations > 20) params = { ...params, iterations: 20 }; // flere runder ga ingen synlig forskjell
  if (params.pointCount == null) return params;
  const { pointCount, ...rest } = params;
  return { ...rest, densityMode: 'count', points: pointCount, edgeDetail: 0 };
}

/**
 * Hvor tett punktene skal ligge (1 = det mørkeste, ett punkt per linjeavstand²) og linjeavstanden i mm.
 * Rutene er alltid mye mindre enn avstanden mellom punktene; ellers blir linjen hakkete.
 */
function tspDensity(boundsMm, img, p, shapeWall) {
  const tone = makeTone(p);
  const edge = p.edgeDetail || 0;
  const area = boundsMm.w * boundsMm.h;
  const count = Math.round(p.points);
  const guess = p.densityMode === 'count' ? Math.sqrt((area * 0.3) / Math.max(1, count)) : p.lineSpacingMm;
  const cell = Math.max(Math.min(p.densityResolutionMm, guess / 2.5), Math.sqrt(area / 1.2e6));
  // «Form» bygges inn her, så linjen snur ved kanten av formen i stedet for å bli klippet i biter
  const inShape = shapeWall?.inside ? (x, y) => !!shapeWall.inside(x, y) === (shapeWall.mode !== 'outside') : null;
  const grid = sampleGrid(boundsMm, cell, (x, y) => {
    if (inShape && !inShape(x, y)) return 0;
    const v = tone(img.sampleDarkness(x, y));
    return v < p.whiteThreshold ? 0 : v;
  });
  softenTone(grid, p.densityResolutionMm);
  let sum = 0;
  grid.data.forEach((v, i) => {
    if (!v) return;
    const x = grid.x0 + ((i % grid.cols) + 0.5) * cell, y = grid.y0 + (Math.floor(i / grid.cols) + 0.5) * cell;
    let w = Math.pow(v, p.toneCurve);
    if (edge) w *= 1 + 2.5 * edge * Math.min(1, img.sampleEdge(x, y) * 1.5);
    // Der bildet alt er mørkt, kan ikke penselen gjøre det mørkere; «Forsterk» legger linjene tettere i stedet
    sum += w;
    const brush = img.sampleBrush(x, y);
    if (brush > 0) w *= 1 + 1.5 * brush;
    grid.data[i] = w;
  });
  // (forsterkingen er ikke med i summen, så den aldri tar punkter fra resten av bildet)
  const mass = sum * cell * cell;
  const wanted = p.densityMode === 'count' ? count : Math.min(MAX_POINTS, mass / p.lineSpacingMm ** 2);
  return { grid, spacing: Math.sqrt(mass / Math.max(1, wanted)) };
}

/** Jevner tonen over sizeMm. Det hvite forblir hvitt, og omrisset blir like skarpt. */
function softenTone(grid, sizeMm) {
  const { cols, rows, data, cellMm } = grid;
  const r = Math.round((sizeMm / cellMm - 1) / 2);
  if (r < 1) return;
  const box = (src, step, len, lines, lineStep) => {
    const out = new Float32Array(src.length);
    for (let l = 0; l < lines; l++) {
      let sum = 0, n = 0;
      const at = (k) => src[l * lineStep + k * step];
      const add = (k, s) => {
        if (k >= 0 && k < len && at(k) > 0) (sum += s * at(k)), (n += s);
      };
      for (let k = -r; k < r; k++) add(k, 1);
      for (let k = 0; k < len; k++) {
        add(k + r, 1);
        if (at(k) > 0) out[l * lineStep + k * step] = sum / Math.max(1, n);
        add(k - r, -1);
      }
    }
    return out;
  };
  data.set(box(box(data, 1, cols, rows, cols), cols, rows, cols, 1));
}

export function generate({ boundsMm, params, imageSampler: img, rng, progress, shapeWall = null }) {
  const p = upgradeParams(params);
  const empty = [{ layerIndex: 0, color: '#000000', name: 'TSP-linje', polylines: [] }];
  progress?.(0.02);
  const { grid, spacing } = tspDensity(boundsMm, img, p, shapeWall);
  const pts = relaxPoints(grid, densityPoints(grid, spacing, Math.floor(rng.random() * 0x7fffffff)), Math.round(p.iterations), (f) => progress?.(0.05 + 0.6 * f));
  if (pts.length < 2) return empty;
  let xy = cleanPoints(pts, p, img, grid).map(([x, y]) => [x, y]);
  if (xy.length < 2) return empty;
  const white = whiteMap(grid, xy);
  const mode = p.lineMode || 'one';
  if (mode !== 'lift') xy = dropSpecks(xy, white, spacing * 1.5, Math.round(p.minPiecePoints ?? 1));
  /** Hel linje: strekene over hvitt deles fram og tilbake, og resten mykes opp. */
  const whole = (line, closed) => {
    const { line: joined, pins } = shareBridges(line, white, { minWhite: spacing * 2.5, near: spacing * 6 });
    return softenLine(joined, p.smoothing, { pins, closed });
  };
  progress?.(0.7);
  if (mode === 'several') {
    const groups = clusters(xy, Math.max(2, Math.round(p.lineCount)), rng);
    const layers = [];
    groups.forEach((g, gi) => {
      const line = tourOf(g, p, white, spacing, rng, (f) => progress?.(0.7 + (0.28 * (gi + f)) / groups.length));
      const li = p.linesOnOwnLayers ? gi % 6 : 0;
      if (!layers[li]) layers[li] = { layerIndex: li, color: '#000000', name: p.linesOnOwnLayers ? `Linje ${li + 1}` : 'TSP-linjer', keepRetrace: true, polylines: [] };
      layers[li].polylines.push(whole(line, false));
    });
    progress?.(1);
    return layers.filter(Boolean);
  }
  const line = tourOf(xy, p, white, spacing, rng, (f) => progress?.(0.7 + 0.28 * f));
  progress?.(1);
  const polylines = mode === 'lift' ? splitLine(line, p, white, spacing).map((pl) => softenLine(pl, p.smoothing)) : [whole(line, !!p.closedLoop)];
  // keepRetrace: strekene over hvitt som brukes begge veier, skal ikke fjernes som duplikater
  return [{ ...empty[0], keepRetrace: mode !== 'lift', polylines }];
}
