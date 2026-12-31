// core/tiles.js
// Fliser som passer sammen: tegningen lages i én flis og legges side om side uten synlige skjøter. DOM-fri.

import { clipPolyline } from './clipper.js';
import { isolines } from './marchingSquares.js';
import { length, simplify } from './polyline.js';

/** Verktøy som tegner én figur. De gjentas som motiv, som på stoff og tapet, i stedet for å speiles. */
export const MOTIF_TOOLS = new Set([
  // Kurver og maskiner
  'mathCurves', 'lissajous', 'spirograph', 'gearSet', 'epicycles', 'modularCircle', 'fractals', 'torusKnot', 'harmonograph', 'pintograph', 'cycloidMachine', 'hootNanny', 'meccanograph',
  'cycloidotrope', 'chaosPendulum', 'guilloche', 'roseEngine', 'geometricChuck', 'hyperbolic', 'fourD', 'minimalSurface', 'planetLoops', 'ellipsograph', 'pantograph', 'celticKnot', 'attractors', 'chladni', 'eidophone', 'sandTable', 'faraday', 'heleShaw', 'ferrofluid',
  // Vekst og natur
  'phyllotaxis', 'dla', 'lSystem', 'spaceColonization', 'differentialGrowth', 'treeCrown', 'cones', 'leafVeins', 'ferns', 'seedHeads', 'succulents', 'bulbCut', 'gills',
  'shells', 'seaUrchins', 'skeletons', 'feathers', 'wings', 'spiderWeb', 'turtleShell', 'beetleTracks', 'combs', 'corals', 'scales',
  // Kultur, form og tekst
  'rockArt', 'coins', 'statues', 'paintings', 'latticework', 'wireframe3d', 'meshModel', 'isometric', 'worldMap', 'skyline', 'landscape', 'enso', 'inkBlot', 'textImage', 'textFrame', 'wordPattern', 'morseCode', 'vectorImport',
]);
/** Verktøy der et sømløst mønster ikke gir mening: hele arket er selve tegningen. */
export const NO_TILES = new Set(['calendar', 'poster', 'penTest', 'jigsaw', 'tideMachine', 'charcoalGuide', 'seismograph', 'starMap', 'metroMap', 'fantasyMap']);

/**
 * Hvordan tegningen gjøres sømløs: 'wrap' (fortsetter på motsatt side), 'motif' (gjentas som motiv), 'mirror' (speiles),
 * 'off' (passer ikke for verktøyet) eller null (ikke slått på).
 * @param {{generator: object, params: object}[]} entries  lagene i tegningen
 */
export function tileMethod(entries, g) {
  if (!g.tileMode || g.tileMode === 'none') return null;
  const meta = (e) => e.generator.meta;
  if (entries.some((e) => meta(e).usesMap || NO_TILES.has(meta(e).id))) return 'off';
  if (g.tileMode !== 'auto') return g.tileMode === 'motif' ? 'motif' : 'mirror';
  const placed = (p) => (p.designScalePct ?? 100) !== 100 || p.designRotateDeg;
  // Symmetri og fyll over hele feltet følger ikke flisen
  const flat = (g.symMode && g.symMode !== 'none') || (g.fillShow && g.fillShow !== 'design' && ['area', 'shape'].includes(g.fillSource));
  if (!flat && entries.every((e) => meta(e).tiles?.(e.params || {}) && !placed(e.params || {}))) return 'wrap';
  return entries.every((e) => MOTIF_TOOLS.has(meta(e).id) || meta(e).tileMotif?.(e.params || {})) ? 'motif' : 'mirror';
}

/**
 * Regner ut flisene for et tegneområde.
 * @param {object} b  tegneområdet (mm)
 * @param {object} g  tileMode, tileAcross (fliser i bredden), tileShape (area/square), tileFill (dekk hele tegneområdet, også med delte fliser),
 *   tileOnly (bare én flis, med så mange mm ekstra rundt)
 * @param {boolean|string} how  måten fra tileMethod. true/false: kan algoritmen selv lage et mønster som fortsetter på motsatt side?
 * @param {number} [aspect]  høyde/bredde for bilder, så motivet får plassen bildet trenger
 * @returns {null|{mode: 'wrap'|'mirror'|'motif', cols, rows, tile: {w,h}, area, base, sheet}}  base: feltet som tegnes.
 *   area: der de hele flisene ligger. sheet: feltet mønsteret dekker
 */
export function tilePlan(b, g, how = false, aspect = 0) {
  if (!g.tileMode || g.tileMode === 'none' || how === 'off' || how === null) return null;
  const mode = typeof how === 'string' ? how : g.tileMode === 'auto' && how ? 'wrap' : 'mirror';
  if (mode === 'motif') {
    const w = b.w / Math.max(1, Math.round(g.motifAcross ?? 3));
    // Motivet måles når det er tegnet, og flisen får størrelsen da (motifPlan)
    return { mode, cell: w, whole: b, base: { x: b.x, y: b.y, w, h: Math.min(b.h, w * (aspect || 1.5)) } };
  }
  const cols = Math.max(1, Math.round(g.tileAcross ?? 1));
  let w = b.w / cols;
  let h = w;
  let rows = 1;
  const fill = g.tileFill === true && g.tileShape === 'square';
  if (g.tileShape === 'square') {
    // Kvadratiske fliser: så mange hele rader som det er plass til
    if (h > b.h) h = w = b.h;
    rows = Math.max(1, Math.floor(b.h / h + 1e-6));
  } else {
    rows = cols;
    h = b.h / rows;
  }
  const across = Math.max(1, Math.min(cols, Math.floor(b.w / w + 1e-6)));
  const area = fill ? { x: b.x, y: b.y, w: across * w, h: rows * h } : { x: b.x + (b.w - across * w) / 2, y: b.y + (b.h - rows * h) / 2, w: across * w, h: rows * h };
  const base = mode === 'wrap' ? { x: area.x, y: area.y, w, h } : { x: area.x, y: area.y, w: w / 2, h: h / 2 };
  return { mode, cols: across, rows, tile: { w, h }, area, base, sheet: oneTile(g, area, w, h) ?? (fill ? b : area) };
}

/** Feltet for bare én flis (til nedlasting), eller null. */
function oneTile(g, at, w, h) {
  if (typeof g.tileOnly !== 'number') return null;
  const m = Math.max(0, g.tileOnly);
  return { x: at.x - m, y: at.y - m, w: w + 2 * m, h: h + 2 * m };
}

const boxOf = (pl) => pl.reduce((q, [x, y]) => [Math.min(q[0], x), Math.min(q[1], y), Math.max(q[2], x), Math.max(q[3], y)], [Infinity, Infinity, -Infinity, -Infinity]);
const shifted = (pl, dx, dy) => pl.map(([x, y]) => [x + dx, y + dy]);

/** Legger en strek i out, flyttet. Bare det ytre feltet klipper, så pennen slipper å løfte i skjøtene. */
function place(out, pl, box, dx, dy, sheet) {
  const e = 1e-9;
  if (box[2] + dx < sheet.x || box[3] + dy < sheet.y || box[0] + dx > sheet.x + sheet.w || box[1] + dy > sheet.y + sheet.h) return;
  const moved = shifted(pl, dx, dy);
  if (box[0] + dx >= sheet.x - e && box[1] + dy >= sheet.y - e && box[2] + dx <= sheet.x + sheet.w + e && box[3] + dy <= sheet.y + sheet.h + e) out.push(moved);
  else for (const part of clipPolyline(moved, sheet)) out.push(part);
}

/** Den samme planen, men feltet er et helt antall fliser. Da møtes også kantene av feltet når det bøyes til en ring. */
export function wholeTiles(plan) {
  if (!plan.tile) return plan;
  const { tile: { w, h }, sheet = plan.area } = plan;
  return { ...plan, sheet: { x: sheet.x, y: sheet.y, w: w * Math.max(1, Math.floor(sheet.w / w + 1e-6)), h: h * Math.max(1, Math.floor(sheet.h / h + 1e-6)) } };
}

/** Legger flisene ut. Med wrap kommer det som stikker ut på den ene siden, inn igjen på den motsatte. */
export function layTiles(layers, plan) {
  if (plan.mode === 'motif') return layMotifs(layers, plan);
  const { mode, tile, area, base } = plan;
  const sheet = plan.sheet ?? area;
  /** Flisene som trengs for å dekke feltet, når streken kan stikke en flis ut. */
  const span = (from, size, a, step, out) => [Math.floor((from - a) / step + 1e-6) - out, Math.ceil((from + size - a) / step - 1e-6) - 1 + out];
  const extra = mode === 'wrap' ? 1 : 0;
  const [i0, i1] = span(sheet.x, sheet.w, area.x, tile.w, extra);
  const [j0, j1] = span(sheet.y, sheet.h, area.y, tile.h, extra);
  return layers.map((l) => {
    const out = [];
    const lay = (pl) => {
      const box = boxOf(pl);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) place(out, pl, box, i * tile.w, j * tile.h, sheet);
    };
    if (mode === 'wrap') l.polylines.forEach(lay);
    else {
      const [right, low] = [2 * (base.x + base.w), 2 * (base.y + base.h)];
      for (const pl of l.polylines) {
        const four = [pl, pl.map(([x, y]) => [right - x, y]), pl.map(([x, y]) => [x, low - y]), pl.map(([x, y]) => [right - x, low - y])];
        // En strek som ligger i selve speillinjen, tegnes bare én gang
        const onX = pl.every(([x]) => Math.abs(x - base.x - base.w) < 1e-6);
        const onY = pl.every(([, y]) => Math.abs(y - base.y - base.h) < 1e-6);
        four.filter((_, k) => !(onX && k % 2) && !(onY && k > 1)).forEach(lay);
      }
    }
    return { ...l, polylines: out };
  });
}

// ---------------------------------------------------------------- motiv som gjentas
const BINS = 240;

/** Øvre og nedre kant av en figur, sett langs den ene aksen: [laveste, høyeste] i hver av BINS striper. air: luft til sidene (mm). */
function skyline(lines, across, size, air) {
  const [lo, hi] = [new Float64Array(BINS).fill(Infinity), new Float64Array(BINS).fill(-Infinity)];
  const bin = size / BINS;
  const reach = Math.max(0, Math.ceil(air / bin));
  const up = 1 - across;
  const see = (p) => {
    const k = Math.floor(p[across] / bin);
    for (let d = -reach; d <= reach; d++) {
      const i = (((k + d) % BINS) + BINS) % BINS;
      if (p[up] < lo[i]) lo[i] = p[up];
      if (p[up] > hi[i]) hi[i] = p[up];
    }
  };
  for (const pl of lines) pl.forEach((p, k) => {
    if (k) {
      const a = pl[k - 1];
      const n = Math.min(BINS, Math.ceil(Math.abs(p[across] - a[across]) / bin));
      for (let t = 1; t < n; t++) see([a[0] + ((p[0] - a[0]) * t) / n, a[1] + ((p[1] - a[1]) * t) / n]);
    }
    see(p);
  });
  return { lo, hi };
}
/** Minste avstand fra figur a til figur b under den, når b er skjøvet et antall striper til siden. */
function clearance(a, b, shift) {
  let m = -Infinity;
  for (let i = 0; i < BINS; i++) m = Math.max(m, a.hi[i] - b.lo[(i - shift + BINS) % BINS]);
  return m;
}

/**
 * Tegninger fra gamle plansjer har tusenvis av streker, og gjort små blir de en svart flekk. Her beholdes de lengste strekene først,
 * og en kortere strek er bare med der den har plass (gapMm). Ingen strek flyttes. scale: hvor mye motivet forminskes etterpå.
 */
export function airyLines(layers, gapMm, scale = 1) {
  const gap = gapMm / scale;
  const cell = gap;
  const grid = new Map();
  const slot = (x, y) => Math.floor(x / cell) * 65536 + Math.floor(y / cell);
  const free = ([x, y]) => {
    for (const dx of [-65536, 0, 65536]) for (const dy of [-1, 0, 1]) for (const q of grid.get(slot(x, y) + dx + dy) ?? []) if ((q[0] - x) ** 2 + (q[1] - y) ** 2 < gap * gap) return false;
    return true;
  };
  const walk = (pl) => pl.flatMap((p, k) => {
    if (!k) return [p];
    const a = pl[k - 1];
    const n = Math.max(1, Math.ceil(Math.hypot(p[0] - a[0], p[1] - a[1]) / (gap / 2)));
    return Array.from({ length: n }, (_, i) => [a[0] + ((p[0] - a[0]) * (i + 1)) / n, a[1] + ((p[1] - a[1]) * (i + 1)) / n]);
  });
  const all = layers.flatMap((l, li) => (l.screenOnly ? [] : l.polylines.map((pl) => ({ li, pl, len: length(pl) })))).sort((a, b) => b.len - a.len);
  const out = layers.map((l) => (l.screenOnly ? l.polylines : []));
  for (const { li, pl, len } of all) {
    const mine = [];
    let run = [];
    const end = () => { if (run.length > 1 && length(run) >= Math.min(2.5 * gap, len * 0.9)) mine.push(run); run = []; };
    for (const p of walk(pl)) free(p) ? run.push(p) : end();
    end();
    for (const r of mine) {
      for (const p of r) { const k = slot(...p); grid.has(k) ? grid.get(k).push(p) : grid.set(k, [p]); }
      out[li].push(simplify(r, gap / 20));
    }
  }
  return layers.map((l, li) => ({ ...l, polylines: out[li] }));
}

/** Måler motivet og finner hvor tett det kan stå. Gir en plan med flisen som gjentas, eller null når tegningen er tom. */
export function motifPlan(layers, plan, g) {
  const lines = layers.filter((l) => !l.screenOnly).flatMap((l) => l.polylines);
  const box = lines.length ? boxOf(lines.flatMap((pl) => [boxOf(pl).slice(0, 2), boxOf(pl).slice(2)])) : null;
  if (!box || !Number.isFinite(box[0])) return null;
  const { cell, whole } = plan;
  const gap = Math.min(g.motifGapMm ?? 5, cell * 0.8);
  const [ew, eh] = [Math.max(box[2] - box[0], 0.1), Math.max(box[3] - box[1], 0.1)];
  const scale = Math.min(3, (cell - gap) / ew, (whole.h - Math.max(0, gap)) / eh);
  const mid = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
  const layout = g.motifLayout ?? 'brick';
  const turn = g.motifTurn ?? 'none';
  // Flisen gjentas i begge retninger; annethvert motiv kan være speilvendt eller snudd
  const [sx, sy] = turn === 'mirror' ? [-1, 1] : turn === 'turn' ? [-1, -1] : [1, 1];
  const put = (alt) => ([x, y]) => [(x - mid[0]) * scale * (alt ? sx : 1), (y - mid[1]) * scale * (alt ? sy : 1)];
  const kinds = [0, 1].map((alt) => lines.map((pl) => pl.map(put(alt))));
  const side = Math.min(gap, cell / 4);
  const half = BINS / 2;
  /** Avstand mellom to rader (eller kolonner) når annenhver er skjøvet, og når de står rett over hverandre. */
  const pitch = (axis, size, shift) => {
    const [a, b] = kinds.map((ls) => skyline(ls, axis, size, side));
    const own = Math.max(clearance(a, a, 0), clearance(b, b, 0));
    return { near: Math.max(clearance(a, b, shift), clearance(b, a, shift), shift ? (own + gap) / 2 - gap : -Infinity) + gap, own: own + gap };
  };
  let items;
  let tile;
  if (layout === 'drop') {
    const tall = pitch(0, cell, 0).own;
    const step = pitch(1, tall, half).near;
    tile = { w: 2 * step, h: tall };
    items = [[step / 2, tall / 2, 0], [step * 1.5, tall, 1]];
  } else {
    const step = pitch(0, cell, layout === 'brick' ? half : 0).near;
    if (layout === 'brick') {
      tile = { w: cell, h: 2 * step };
      items = [[cell / 2, step / 2, 0], [cell, step * 1.5, 1]];
    } else if (turn === 'none') {
      tile = { w: cell, h: step };
      items = [[cell / 2, step / 2, 0]];
    } else {
      tile = { w: 2 * cell, h: 2 * step };
      items = [[cell / 2, step / 2, 0], [cell * 1.5, step / 2, 1], [cell / 2, step * 1.5, 1], [cell * 1.5, step * 1.5, 0]];
    }
  }
  const count = (size, one) => Math.max(1, Math.floor(size / one + 1e-6));
  const [cols, rows] = [count(whole.w, tile.w), count(whole.h, tile.h)];
  const size = { w: ew * scale, h: eh * scale };
  const only = oneTile(g, whole, tile.w, tile.h);
  return { ...plan, tile, items, put, scale, size, cols, rows, area: { x: whole.x, y: whole.y, w: cols * tile.w, h: rows * tile.h }, sheet: only ?? whole, wholeOnly: !only && g.tileFill !== true };
}

function layMotifs(layers, plan) {
  const { tile, items, put, sheet, area, size, wholeOnly } = plan;
  if (!tile) return layers;
  const spots = [];
  for (const [x, y, alt] of items) {
    const range = (from, len, a, step, half) => [Math.ceil((from - a - half) / step - 1e-9), Math.floor((from + len - a + half) / step + 1e-9)];
    const at = [area.x + x, area.y + y];
    const out = wholeOnly ? -1 : 1;
    const [i0, i1] = range(sheet.x, sheet.w, at[0], tile.w, (out * size.w) / 2);
    const [j0, j1] = range(sheet.y, sheet.h, at[1], tile.h, (out * size.h) / 2);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) spots.push([at[0] + i * tile.w, at[1] + j * tile.h, alt]);
  }
  if (wholeOnly && spots.length) {
    // Bare hele motiver: det som er til overs, fordeles likt på begge sider
    const box = boxOf(spots);
    const [dx, dy] = [sheet.x + sheet.w / 2 - (box[0] + box[2]) / 2, sheet.y + sheet.h / 2 - (box[1] + box[3]) / 2];
    for (const s of spots) { s[0] += dx; s[1] += dy; }
  }
  return layers.map((l) => {
    const kinds = [0, 1].map((alt) => l.polylines.map((pl) => pl.map(put(alt))).map((pl) => [pl, boxOf(pl)]));
    const out = [];
    for (const [x, y, alt] of spots) for (const [pl, box] of kinds[alt]) place(out, pl, box, x, y, sheet);
    return { ...l, polylines: out };
  });
}

/** Kantene mellom flisene, til hjelpelinjene på skjermen. */
export function tileEdges({ tile, area, sheet = area }) {
  const out = [];
  const lines = (from, size, a, step) => {
    const at = [];
    for (let k = Math.ceil((from - a) / step - 1e-6); a + k * step <= from + size + 1e-6; k++) at.push(a + k * step);
    return at;
  };
  if (!tile) return out;
  for (const x of lines(sheet.x, sheet.w, area.x, tile.w)) out.push([[x, sheet.y], [x, sheet.y + sheet.h]]);
  for (const y of lines(sheet.y, sheet.h, area.y, tile.h)) out.push([[sheet.x, y], [sheet.x + sheet.w, y]]);
  return out;
}

/**
 * Oppsett fra før 31. desember 2026 mangler tileFill. Da ble bare hele fliser tegnet, og alt annet enn leire og stein ble speilet.
 * De skal tegnes som før. id: verktøyet. Endrer g.
 */
export function oldTiles(g, id) {
  if (!g?.tileMode || g.tileMode === 'none' || 'tileFill' in g) return g;
  g.tileFill = false;
  if (g.tileMode === 'auto' && id !== 'cracks' && id !== 'stone') g.tileMode = 'mirror';
  return g;
}

/** Innstillingene for å lage bare én flis: alt som hører til arket og ikke til mønsteret, er av. bleedMm: ekstra rundt kanten. */
export const oneTileGlobals = (g, bleedMm = 0) => ({
  ...g, tileOnly: bleedMm, tileEdges: false, shapeType: 'none', showFrame: false, showSignature: false, registrationMarks: false, cropMarksOn: false, centerMarksOn: false, cutLineOn: false, cutMarks: false,
  foldMarks: 'none', holeMarks: 'none', propGuides: false, exhibitPanels: 'none', seriesLabels: false, penTestStroke: false, dipEnabled: false, resumePct: 0, penStartFlourishMm: 0, pickAreas: false,
});

/**
 * Streker som er tegnet for hånd, treffer ikke lenger kanten nøyaktig. De som sluttet der, forlenges til kanten igjen,
 * så de møter speilbildet sitt.
 */
export function reachEdges(drawn, raw, b) {
  const sides = [[0, b.x], [0, b.x + b.w], [1, b.y], [1, b.y + b.h]];
  return drawn.map((l, i) => {
    const ends = sides.map(() => []);
    for (const pl of raw[i]?.polylines ?? []) for (const p of [pl[0], pl.at(-1)]) sides.forEach(([k, v], s) => { if (Math.abs(p[k] - v) < 0.05) ends[s].push(p[1 - k]); });
    const reach = (p) => {
      const s = sides.findIndex(([k, v], n) => Math.abs(p[k] - v) < 2.5 && ends[n].some((q) => Math.abs(q - p[1 - k]) < 2.5));
      return s < 0 ? null : sides[s][0] === 0 ? [sides[s][1], p[1]] : [p[0], sides[s][1]];
    };
    return { ...l, polylines: l.polylines.map((pl) => {
      if (pl.length < 2) return pl;
      const [a, z] = [reach(pl[0]), reach(pl.at(-1))];
      return a || z ? [...(a ? [a] : []), ...pl, ...(z ? [z] : [])] : pl;
    }) };
  });
}

/** Ruter som går opp i flisen: størrelsen rettes litt, og ky er strekket i høyden som må til når flisen ikke er kvadratisk. */
export function fitCells(b, size, { even = false, rowRatio = 1 } = {}) {
  const whole = (n, step) => Math.max(step, Math.round(n / step) * step);
  const cols = whole(b.w / size, even ? 2 : 1);
  const s = b.w / cols;
  const rows = whole(b.h / (s * rowRatio), even ? 2 : 1);
  return { s, cols, rows, ky: b.h / (rows * s * rowRatio) };
}
/** Strekker lagene i høyden fra toppen av flisen. */
export const stretchY = (layers, b, ky) => (Math.abs(ky - 1) < 1e-9 ? layers : layers.map((l) => ({ ...l, polylines: l.polylines.map((pl) => pl.map(([x, y]) => [x, b.y + (y - b.y) * ky])) })));

/** Høydekurver i et felt som gjentar seg. data: cols × rows verdier som dekker flisen nøyaktig. Kurvene møtes over kantene. */
export function tileContours({ data, cols, rows }, b, level) {
  const pad = 2;
  const [C, R, cell] = [cols + 2 * pad, rows + 2 * pad, b.w / cols];
  const wide = new Float32Array(C * R);
  for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) wide[j * C + i] = data[((j - pad + rows) % rows) * cols + ((i - pad + cols) % cols)];
  const ky = b.h / (rows * cell);
  const grid = { cols: C, rows: R, cellMm: cell, x0: b.x - pad * cell, y0: b.y - pad * cell, data: wide };
  return isolines(grid, level).flatMap((pl) => clipPolyline(pl.map(([x, y]) => [x, b.y + (y - b.y) * ky]), b));
}

/** Punktene i en flis og de samme punktene i alle nabofliser. */
export function aroundTile(points, b) {
  const out = [];
  for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) for (const [x, y] of points) out.push([x + i * b.w, y + j * b.h]);
  return out;
}

/**
 * Gjør en hvilken som helst funksjon lik på motsatte sider av flisen. f får målene fra flisens hjørne (mm).
 * Fire forskjøvne utgaver tones over i hverandre. Delt på styrken, så midten blir like ujevn som kantene. mean: verdien f svinger rundt.
 */
export function blendTile(f, b, mean = 0) {
  const wrap = (v, a, w) => (((v - a) % w) + w) % w;
  const ease = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const [u, v] = [wrap(x, b.x, b.w), wrap(y, b.y, b.h)];
    const [s, t] = [ease(u / b.w), ease(v / b.h)];
    const parts = [[u, v, (1 - s) * (1 - t)], [u - b.w, v, s * (1 - t)], [u, v - b.h, (1 - s) * t], [u - b.w, v - b.h, s * t]];
    const power = Math.sqrt(parts.reduce((m, q) => m + q[2] * q[2], 0));
    return mean + parts.reduce((m, [p, q, w]) => (w ? m + (f(p, q) - mean) * w : m), 0) / power;
  };
}

/** Støy som er lik på motsatte sider av flisen, så ujevne kanter passer sammen over skjøten. */
export function tileNoise(noise, b) {
  return {
    ...noise,
    /** scale: størrelsen på ujevnhetene (mm), k: forskyver til et annet mønster */
    at: (x, y, scale, k = 0) => blendTile((p, q) => noise.simplex2(p / scale + k, q / scale - k), b)(x, y),
  };
}
