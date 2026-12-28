// core/inkLines.js
// Presise linjer fra en strektegning (Urtica 28. des.: kantene av strekene ga doble og kantete linjer).
// En tegning er alt streker, så her følges blekket selv i stedet for kantene i bildet:
//   - streker opp til en valgt bredde blir én linje langs midten
//   - bredere, svarte flater (pupiller, fylte felt) får et rent omriss, lagt mellom rutene
//   - en strek som går inn i en flate, føres helt fram til omrisset
// DOM-fri.

import { otsu, traceCenterlines } from './centerline.js';
import { sampleGrid } from './edgeTrace.js';
import { gaussianBlur } from './imageFilters.js';
import { buildLineInk } from './lineInk.js';
import { colourShare } from './imageAnalysis.js';
import { checkDrawing } from './lineArtCheck.js';
import { isolines } from './marchingSquares.js';
import { distanceInside } from './paintSegment.js';
import { length, simplify } from './polyline.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * Hva slags tegning bildet i bildemotoren er: 'lines', 'engraving', 'solid', 'painted' eller null (foto).
 * Samme mål som forslagene bruker (core/lineArtCheck.js), lest fra bildet slik det er beskåret.
 */
const seen = new WeakMap();
export function drawingKind(img) {
  if (!img?.grids?.raw) return null;
  if (seen.has(img)) return seen.get(img);
  const W = img.width, H = img.height;
  // Ruter på step × step piksler slås sammen, så tynne streker ikke faller mellom prøvene
  const step = Math.max(1, Math.floor(Math.max(W, H) / 1280));
  const w = Math.max(1, Math.floor(W / step)), h = Math.max(1, Math.floor(H / step));
  const data = new Uint8ClampedArray(w * h * 4).fill(255);
  ['r', 'g', 'b'].forEach((name, c) => {
    const ch = img.grids.raw(name);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let sum = 0;
        for (let dy = 0; dy < step; dy++) for (let dx = 0; dx < step; dx++) sum += ch[(y * step + dy) * W + x * step + dx];
        data[(y * w + x) * 4 + c] = (sum / (step * step)) * 255;
      }
  });
  // Tett skravering leses som toner: ellers smelter strekene sammen til svarte flater
  const drawing = checkDrawing({ width: w, height: h, data }, colourShare);
  const kind = drawing.dense ? null : drawing.type;
  seen.set(img, kind);
  return kind;
}

/**
 * @param img     bildemotoren (core/imageSampler.js)
 * @param bounds  tegneområdet i mm
 * @param o { maxStrokeMm (bredere blekk får omriss), outline (alle streker bredere enn en pennestrek får omriss), sensitivity 0..1, minLengthMm, joinMm, smooth 0..6, simplifyMm }
 * @returns polylinjer i mm
 */
export function inkLines(img, bounds, o, progress) {
  const cell = clamp(img.mmPerPx, 0.1, 0.2);
  // «Inverter» i bildepanelet betyr hvit penn på sort papir: strekene er de samme
  const flip = !!img.settings?.invert;
  const eps = cell * 0.01;
  const grid = sampleGrid(bounds, cell, (x, y) => {
    const d = img.sampleDarkness(Math.min(x, bounds.x + bounds.w - eps), Math.min(y, bounds.y + bounds.h - eps));
    return flip ? 1 - d : d;
  });
  const { cols: W, rows: H } = grid;
  const n = W * H;
  const { ink } = buildLineInk(gaussianBlur(grid.data, W, H, 0.6), W, H, null, { cellMm: cell, flattenPaper: true, paperRadiusMm: 6, fillHandling: 'keep' });
  progress?.(0.25);
  const thr = clamp(otsu(ink), 0.2, 0.6);

  const bin = new Uint8Array(n);
  for (let i = 0; i < n; i++) bin[i] = ink[i] > thr ? 1 : 0;
  const { thick, toThick } = splitByWidth(bin, W, H, Math.max(1.2, (o.outline ? 0.5 : o.maxStrokeMm) / 2 / cell));
  let rings = [];
  if (toThick) {
    // Omrisset, lagt mellom rutene der blekket krysser terskelen
    const field = new Float32Array(n);
    for (let i = 0; i < n; i++) field[i] = toThick[i] < 1.5 ? ink[i] - thr : -thr;
    rings = isolines({ ...grid, data: field }, 0, { padValue: -thr })
      .filter((p) => length(p) > Math.max(2, o.minLengthMm))
      .map((p) => simplify(smoothRing(p, 1 + Math.round(o.smooth)), o.simplifyMm));
  }
  progress?.(0.4);

  // Strekene: midtlinjen av blekket utenfor flatene
  const thin = Float32Array.from(ink);
  for (let i = 0; i < n; i++) if (thick[i]) thin[i] = 0;
  const { lines } = traceCenterlines({ ...grid, data: thin }, {
    autoThreshold: false, threshold: thr, hysteresis: 0.25 + 0.55 * clamp(1 - (o.sensitivity ?? 0.6), 0, 1), invertLines: false,
    junctionRefine: true, cornerRecovery: true, cornerAngleDeg: 35, snapGapMm: Math.min(3, o.joinMm ?? 0.6),
    spurLengthMm: 0.8, minSpeckMm2: 0.5, fillHolesMm2: 0.2, simplifyToleranceMm: o.simplifyMm, smoothCurves: clamp(Math.round(o.smooth), 1, 3),
    minLengthMm: o.minLengthMm, keepShort: false, thickLines: 'single',
  });
  progress?.(0.85);

  // En strek som ender ved en flate, føres fram til omrisset
  if (rings.length) {
    const reach = Math.max(4, o.maxStrokeMm / 4 / cell + 3) * cell;
    const size = reach, map = new Map();
    const key = (i, j) => i * 73856093 + j;
    for (const ring of rings)
      for (let k = 1; k < ring.length; k++) {
        const a = ring[k - 1], b = ring[k], steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (cell * 0.8)));
        for (let s = 0; s < steps; s++) {
          const q = [a[0] + ((b[0] - a[0]) * s) / steps, a[1] + ((b[1] - a[1]) * s) / steps];
          const kk = key(Math.floor(q[0] / size), Math.floor(q[1] / size));
          if (!map.has(kk)) map.set(kk, []);
          map.get(kk).push(q);
        }
      }
    const nearest = (p) => {
      let best = null, bd = reach;
      const ci = Math.floor(p[0] / size), cj = Math.floor(p[1] / size);
      for (let i = ci - 1; i <= ci + 1; i++)
        for (let j = cj - 1; j <= cj + 1; j++)
          for (const q of map.get(key(i, j)) || []) {
            const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
            if (d < bd) {
              bd = d;
              best = q;
            }
          }
      return best;
    };
    for (const l of lines) {
      const a = l[0], b = l[l.length - 1];
      if (l.length < 2 || Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6) continue;
      const qa = nearest(a), qb = nearest(b);
      if (qa) l.unshift(qa.slice());
      if (qb) l.push(qb.slice());
    }
  }
  return [...rings, ...lines].filter((p) => p.length > 1);
}

/**
 * Deler en maske i brede partier og tynne streker.
 * Bredden måles med to grenser: det som først er bredt nok (halv bredde over r ruter), følges videre så
 * lenge det er godt over halve grensen. Ellers veksler en strek som ligger nær grensen mellom de to.
 * Runde, svarte prikker (en pupill) regnes som brede selv om de er litt under grensen.
 * @returns { thick: Uint8Array, toThick: Float32Array|null (avstand til det brede, i ruter) }
 */
export function splitByWidth(bin, W, H, r) {
  const n = W * H, rl = Math.max(1, r * 0.55);
  const dIn = distanceInside(bin, W, H);
  const far = (mask) => {
    const inv = new Uint8Array(n);
    for (let i = 0; i < n; i++) inv[i] = mask[i] ? 0 : 1;
    return distanceInside(inv, W, H);
  };
  const wide = new Uint8Array(n);
  let any = false;
  for (let i = 0; i < n; i++) {
    wide[i] = dIn[i] > rl ? 1 : 0;
    any = any || !!wide[i];
  }
  if (!any) return { thick: wide, toThick: null };
  const toWide = far(wide);
  for (let i = 0; i < n; i++) wide[i] = bin[i] && toWide[i] < rl + 1.5 ? 1 : 0;
  keepSeeded(wide, dIn, W, H, r, rl * 1.5);
  // Smale rester langs kanten av en bred strek hører til den, ikke til de tynne strekene
  const near = far(wide);
  const rest = new Uint8Array(n);
  let left = false;
  for (let i = 0; i < n; i++) {
    rest[i] = bin[i] && !wide[i] && near[i] > rl + 1 ? 1 : 0;
    left = left || !!wide[i];
  }
  if (!left) return { thick: wide, toThick: null };
  keepSeeded(rest, near, W, H, rl + 3);
  const toRest = far(rest);
  for (let i = 0; i < n; i++) if (bin[i] && toRest[i] > rl + 1.5) wide[i] = 1;
  return { thick: wide, toThick: far(wide) };
}

/**
 * Runde, svarte prikker som står for seg selv (en pupill, et punktum): midtlinjen av en prikk er bare
 * en stump, så de tegnes med omriss i stedet (Urtica 28. des.: øynene forsvant i midtlinjen).
 * @param ink   blekk 0..1 i et rutenett (sampleGrid-format)
 * @param thr   terskelen for blekk
 * @param minMm minste radius på en prikk
 * @returns { mask: Uint8Array (1 = prikk), rings: omriss i mm }
 */
export function roundDots(grid, thr, minMm = 0.5) {
  const { cols: W, rows: H, cellMm, data: ink } = grid;
  const n = W * H, r = Math.max(1.5, minMm / cellMm);
  const bin = new Uint8Array(n);
  for (let i = 0; i < n; i++) bin[i] = ink[i] > thr ? 1 : 0;
  const dIn = distanceInside(bin, W, H);
  const core = new Uint8Array(n), notCore = new Uint8Array(n).fill(1);
  let any = false;
  for (let i = 0; i < n; i++)
    if (dIn[i] > r) {
      core[i] = 1;
      notCore[i] = 0;
      any = true;
    }
  const mask = new Uint8Array(n);
  if (!any) return { mask, rings: [] };
  const toCore = distanceInside(notCore, W, H);
  const seenCell = new Uint8Array(n);
  for (let s = 0; s < n; s++) {
    if (!core[s] || seenCell[s]) continue;
    // Prikken: kjernen med kanten rundt. Den må være omtrent like lang som bred, og ikke henge sammen med streker
    const cells = [s];
    let max = 0, x0 = W, x1 = 0, y0 = H, y1 = 0;
    seenCell[s] = 1;
    for (let k = 0; k < cells.length; k++) {
      const i = cells[k], x = i % W, y = (i / W) | 0;
      if (dIn[i] > max) max = dIn[i];
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W])
        if (j >= 0 && j < n && core[j] && !seenCell[j]) {
          seenCell[j] = 1;
          cells.push(j);
        }
    }
    const reach = Math.ceil(max + 4);
    const bx0 = Math.max(0, x0 - reach), bx1 = Math.min(W - 1, x1 + reach), by0 = Math.max(0, y0 - reach), by1 = Math.min(H - 1, y1 + reach);
    const own = new Set(cells);
    // Hele blekkflekken prikken ligger i, innenfor rammen
    const blob = [...cells];
    for (let k = 0; k < blob.length; k++) {
      const i = blob[k], x = i % W, y = (i / W) | 0;
      for (const [xx, yy] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
        const j = yy * W + xx;
        if (xx < bx0 || xx > bx1 || yy < by0 || yy > by1 || !bin[j] || own.has(j)) continue;
        own.add(j);
        blob.push(j);
      }
    }
    const round = blob.length < Math.PI * max * max * 1.6 && blob.every((i) => {
      const x = i % W, y = (i / W) | 0;
      return x > bx0 && x < bx1 && y > by0 && y < by1;
    });
    if (round) for (const i of blob) mask[i] = 1;
  }
  const inv = new Uint8Array(n);
  let found = false;
  for (let i = 0; i < n; i++) {
    inv[i] = mask[i] ? 0 : 1;
    found = found || !!mask[i];
  }
  if (!found) return { mask, rings: [] };
  const near = distanceInside(inv, W, H);
  const field = new Float32Array(n);
  for (let i = 0; i < n; i++) field[i] = near[i] < 1.5 ? ink[i] - thr : -thr;
  const rings = isolines({ ...grid, data: field }, 0, { padValue: -thr }).map((p) => simplify(smoothRing(p, 2), 0.04)).filter((p) => p.length > 3);
  return { mask, rings };
}

/**
 * Beholder bare de sammenhengende feltene som et sted er dypere enn need.
 * blob: felt som er dypere enn dette og omtrent like lange som brede (en pupill, en prikk), beholdes også.
 */
function keepSeeded(mask, depth, W, H, need, blob = Infinity) {
  const seenCell = new Uint8Array(mask.length);
  for (let s = 0; s < mask.length; s++) {
    if (!mask[s] || seenCell[s]) continue;
    const cells = [s];
    let max = 0;
    seenCell[s] = 1;
    for (let k = 0; k < cells.length; k++) {
      const i = cells[k], x = i % W;
      if (depth[i] > max) max = depth[i];
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W])
        if (j >= 0 && j < mask.length && mask[j] && !seenCell[j]) {
          seenCell[j] = 1;
          cells.push(j);
        }
    }
    const round = max > blob && cells.length < Math.PI * max * max * 2.5;
    if (max <= need && !round) for (const i of cells) mask[i] = 0;
  }
}

/** Glatter en lukket ring uten at den krymper (Taubin). */
function smoothRing(pts, rounds) {
  const closed = pts.length > 3 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 1e-9;
  if (!closed || rounds < 1) return pts;
  const m = pts.length - 1;
  let cur = pts.slice(0, m);
  const step = (k) => {
    cur = cur.map((p, i) => {
      const a = cur[(i - 1 + m) % m], b = cur[(i + 1) % m];
      return [p[0] + k * ((a[0] + b[0]) / 2 - p[0]), p[1] + k * ((a[1] + b[1]) / 2 - p[1])];
    });
  };
  for (let i = 0; i < rounds; i++) {
    step(0.6);
    step(-0.62);
  }
  return [...cur, cur[0].slice()];
}
