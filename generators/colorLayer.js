// generators/colorLayer.js
// Fargelag (Urtica 25. des.): én av fargene i bildet, lagt på løst og upresist som med tusj eller
// fargeblyant. Flere fargelag legges under en presis strektegning (preciseLines). Hvert lag er et
// eget lag i lagstabelen, så strøk, vinkel, tetthet og farge kan endres for ett lag om gangen.

import { sampleGrid } from '../core/edgeTrace.js';
import { gaussianBlur } from '../core/imageFilters.js';
import { FILL_LABELS, FILL_PATTERNS, fillRings } from '../core/fillEngine.js';
import { hatchRegion } from '../core/hatching.js';
import { isolines } from '../core/marchingSquares.js';
import { ownFiller } from '../core/ownFill.js';
import { insideRings } from '../core/fillEngine.js';
import { distanceInside } from '../core/paintSegment.js';
import { length, resample, simplify } from '../core/polyline.js';
import { backgroundMask, findBackground, findPalette, paletteIndex, toLab } from '../core/imagePalette.js';
import { otsu, traceCenterlines } from '../core/centerline.js';
import { buildLineInk } from '../core/lineInk.js';
import { drawingKind, splitByWidth } from '../core/inkLines.js';

// Strøkene med håndpreg er laget her; resten av mønstrene kommer fra fyllmotoren
const HAND = ['zigzag', 'hatch', 'cross', 'follow'];
const ENGINE = FILL_PATTERNS.filter((k) => !['parallel', 'cross', 'concentric'].includes(k)).map((k) => (k === 'zigzag' ? 'zigzagLine' : k));
const engineName = (k) => ({ hatch: 'parallel', follow: 'concentric', zigzagLine: 'zigzag' }[k] || k);
const isHand = (p) => HAND.includes(p.strokeStyle);

export const meta = {
  id: 'colorLayer',
  name: 'Fargelag',
  category: 'Bilde: farge og strek i lag',
  usesImage: true,
  params: [
    { key: 'colorCount', label: 'Hvor mange farger bildet deles i', type: 'range', min: 1, max: 8, step: 1, default: 4, noRandom: true, stackShared: true, help: 'Gjelder alle fargelagene i stabelen, så de deler bildet mellom seg.' },
    { key: 'colorIndex', label: 'Fargen i dette laget (1 = lysest)', type: 'range', min: 1, max: 8, step: 1, default: 3, noRandom: true },
    { key: 'skipBackground', label: 'La jevn bakgrunn stå tom', type: 'checkbox', default: true, noRandom: true, stackShared: true },

    { type: 'heading', label: 'Fargeleggingen' },
    { key: 'strokeStyle', label: 'Strøkene', type: 'select', options: [...HAND, ...ENGINE, 'outline'], labels: { ...Object.fromEntries(ENGINE.map((k) => [k, FILL_LABELS[engineName(k)]])), zigzag: 'Frem og tilbake uten løft (tusj)', hatch: 'Parallelle strøk', cross: 'Kryssede strøk', follow: 'Følger formen (konturer innover)', outline: 'Bare omriss (ingen fyll)' }, default: 'zigzag' },
    { key: 'spacingMm', label: 'Avstand mellom strøkene (mm)', type: 'range', min: 0.3, max: 8, step: 0.05, default: 1.1, showIf: { strokeStyle: '!outline' } },
    { key: 'angleDeg', label: 'Vinkel (°)', type: 'range', min: -90, max: 90, step: 1, default: -52, showIf: (p) => !['follow', 'outline'].includes(p.strokeStyle) },
    { key: 'looseness', label: 'Hvor løst det fargelegges (presist ← → løst)', type: 'range', min: 0, max: 1, step: 0.01, default: 0.5, help: 'Løst: kantene forenkles, og strøkene bommer litt, går over kanten eller slutter før den.' },
    { key: 'spillMm', label: 'Over kanten (+) eller innenfor (−) (mm)', type: 'range', min: -4, max: 6, step: 0.1, default: 0.4 },
    { key: 'shiftXMm', label: 'Forskyv fargen sidelengs (mm)', type: 'range', min: -10, max: 10, step: 0.1, default: 0, help: 'Som et trykk der fargen ikke treffer streken helt.' },
    { key: 'shiftYMm', label: 'Forskyv fargen opp/ned (mm)', type: 'range', min: -10, max: 10, step: 0.1, default: 0 },

    { type: 'heading', label: 'Lys og skygge' },
    { key: 'highlights', label: 'La gjenskinn stå åpne', type: 'range', min: 0, max: 1, step: 0.01, default: 0.5 },
    { key: 'shade', label: 'Ekstra strøk i skyggene', type: 'range', min: 0, max: 1, step: 0.01, default: 0.4, showIf: { strokeStyle: '!outline' } },
    { key: 'minPatchMm2', label: 'Minste fargeklatt (mm²)', type: 'range', min: 0, max: 200, step: 1, default: 6 },
    { key: 'thinStrokes', label: 'Tynne streker i bildet', type: 'select', options: ['auto', 'on', 'off'], labels: { auto: 'Automatisk (ett strøk i tegninger)', on: 'Ett strøk langs streken', off: 'Fylles som flater' }, default: 'auto', noRandom: true, help: 'En strek som er smalere enn avstanden mellom strøkene, kan ikke fylles. Da tegnes den med ett strøk langs midten. Automatisk gjør det når bildet er en tegning.' },
  ],
};

export function generate(ctx) {
  const { boundsMm, params: p, imageSampler: img, rng, noise, progress } = ctx;
  const own = ownFiller(ctx);
  const loose = Math.max(0, Math.min(1, p.looseness));
  // En tegning har tynne streker: finere ruter, og strekene tegnes med ett strøk
  const drawn = p.thinStrokes === 'on' || (p.thinStrokes !== 'off' && drawingKind(img) !== null);
  const res = drawn ? 0.25 : 0.5;
  const ch = (c) => sampleGrid(boundsMm, res, (x, y) => img.sampleChannel(x, y, c));
  const g0 = ch('r');
  const { cols: W, rows: H, x0, y0 } = g0;
  const rgb = [g0.data, ch('g').data, ch('b').data].map((d) => gaussianBlur(d, W, H, 0.8));
  const lab = toLab(...rgb);
  progress?.(0.3);
  const n = W * H;
  const bg = p.skipBackground ? findBackground(lab, W, H) : null;
  const skip = backgroundMask(lab, W, H, bg);
  // Hvitt er papiret
  for (let i = 0; i < n; i++) if (lab[i * 3] > 95 && Math.hypot(lab[i * 3 + 1], lab[i * 3 + 2]) < 6) skip[i] = 1;
  const palette = findPalette(rgb, lab, skip, p.colorCount);
  const mine = Math.round(p.colorIndex) - 1;
  if (!palette[mine]) return [{ layerIndex: 0, name: `Farge ${mine + 1}`, polylines: [] }];

  // Masken for fargen, og lyset inne i den
  const mask = new Float32Array(n);
  const light = [];
  // Én farge i en tegning er blekket: papiret jevnes ut først, så grått papir, skygger og gulnet papir
  // ikke blir med (Urtica 28. des.: et foto av en bokside ga brede, hakkete felt rundt strekene)
  let inkAt = null;
  if (drawn && p.colorCount <= 1) {
    const dark = new Float32Array(n);
    for (let i = 0; i < n; i++) dark[i] = 1 - lab[i * 3] / 100;
    const { ink } = buildLineInk(dark, W, H, null, { cellMm: res, flattenPaper: true, paperRadiusMm: 6, fillHandling: 'keep' });
    const thr = Math.max(0.2, Math.min(0.6, otsu(ink)));
    inkAt = (i) => ink[i] > thr;
  }
  for (let i = 0; i < n; i++) {
    if (inkAt ? !inkAt(i) : skip[i] || paletteIndex(lab[i * 3], lab[i * 3 + 1], lab[i * 3 + 2], palette) !== mine) continue;
    mask[i] = 1;
    light.push(lab[i * 3]);
  }
  light.sort((a, b) => a - b);
  const q = (f) => light[Math.min(light.length - 1, Math.floor(light.length * f))] ?? 0;
  const mid = q(0.5);
  progress?.(0.5);

  const colour = Uint8Array.from(mask);
  const dx = p.shiftXMm, dy = p.shiftYMm;
  const sp = Math.max(0.2, p.spacingMm);
  // Tynne streker tas ut av flaten og tegnes for seg, langs midten
  let thinLines = [];
  if (drawn) {
    const bin = Uint8Array.from(mask);
    const { thick } = splitByWidth(bin, W, H, Math.max(1.2, Math.max(0.45, sp * 0.6) / res));
    const thin = new Float32Array(n);
    let any = false;
    for (let i = 0; i < n; i++) {
      if (!mask[i] || thick[i]) continue;
      thin[i] = 1;
      mask[i] = 0;
      any = true;
    }
    if (any && p.strokeStyle !== 'outline')
      thinLines = traceCenterlines({ cols: W, rows: H, cellMm: res, x0: x0 + dx, y0: y0 + dy, data: gaussianBlur(thin, W, H, 0.6) }, {
        autoThreshold: false, threshold: 0.4, hysteresis: 0, invertLines: false, junctionRefine: true, cornerRecovery: true, cornerAngleDeg: 35,
        snapGapMm: 0.6, spurLengthMm: 0.8, minSpeckMm2: Math.min(1, p.minPatchMm2), fillHolesMm2: 0.2, simplifyToleranceMm: 0.06 + 0.1 * loose,
        smoothCurves: 2, minLengthMm: 1.2, keepShort: false, thickLines: 'single',
      }).lines;
  }

  // Løse kanter: masken glattes, og grensen flyttes ut eller inn
  const soft = gaussianBlur(mask, W, H, 0.7 + (loose * 1.6) / res);
  const solid = new Uint8Array(n);
  for (let i = 0; i < n; i++) solid[i] = soft[i] > 0.5 - 0.12 * loose ? 1 : 0;
  dropSmall(solid, W, H, p.minPatchMm2 / (res * res));
  // Avstand til kanten i mm: positiv inne, negativ ute
  // (kanten av bildet regnes som utenfor i distanceInside, så feltet utenfor får luft rundt seg)
  const pad = Math.ceil(7 / res), PW = W + 2 * pad, PH = H + 2 * pad;
  const inv = new Uint8Array(PW * PH).fill(1);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (solid[j * W + i]) inv[(j + pad) * PW + i + pad] = 0;
  const dIn = distanceInside(solid, W, H), outPad = distanceInside(inv, PW, PH);
  const dOut = (i) => outPad[(((i / W) | 0) + pad) * PW + (i % W) + pad];
  const dist = new Float32Array(n);
  for (let i = 0; i < n; i++) dist[i] = (solid[i] ? dIn[i] - 0.5 : 0.5 - dOut(i)) * res;
  const L = new Float32Array(n);
  for (let i = 0; i < n; i++) L[i] = lab[i * 3];
  // Lyset måles bare inne i fargen. Ellers teller papiret rundt en smal, mørk strek som gjenskinn,
  // og streken blir stående tom
  const mineAt = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    mineAt[i] = colour[i];
    L[i] *= colour[i];
  }
  const sig = ((1 + loose * 2) * 0.5) / res;
  const softL = gaussianBlur(L, W, H, sig), share = gaussianBlur(mineAt, W, H, sig);
  for (let i = 0; i < n; i++) softL[i] = share[i] > 0.02 ? softL[i] / share[i] : lab[i * 3];
  const at = (buf, x, y) => {
    const i = Math.floor((x - x0) / res), j = Math.floor((y - y0) / res);
    return i < 0 || j < 0 || i >= W || j >= H ? null : buf[j * W + i];
  };

  const hiLimit = p.highlights > 0 ? Math.max(mid + 6, mid + 45 * (1 - p.highlights)) : Infinity;
  const inside = (x, y) => {
    const d = at(dist, x - dx, y - dy);
    if (d === null) return false;
    const wave = loose * 0.9 * noise.simplex2(x * 0.09 + mine * 13, y * 0.09);
    return d > -p.spillMm + wave && at(softL, x - dx, y - dy) < hiLimit;
  };
  const rad = (p.angleDeg * Math.PI) / 180;
  // Feltene fargen dekker, som lukkede ringer: til omrisset, fyllmotoren og «Fyll og skravering»
  const patches = (limit) => {
    const data = new Float32Array(n);
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const k = j * W + i, wave = loose * 0.9 * noise.simplex2((x0 + dx + (i + 0.5) * res) * 0.09 + mine * 13, (y0 + dy + (j + 0.5) * res) * 0.09);
        data[k] = Math.max(-2, Math.min(2, dist[k] + p.spillMm - wave, (hiLimit - softL[k]) * 0.25, (limit - softL[k]) * 0.25 - 0.02));
      }
    const rings = isolines({ cols: W, rows: H, cellMm: res, x0: x0 + dx, y0: y0 + dy, data }, 0, { padValue: -2 }).map((r) => simplify(r, 0.06)).filter((r) => r.length >= 4);
    return nested(rings);
  };
  // Helt svart betyr «standardfarge» i lagstabelen, derfor nesten svart
  const color = palette[mine].hex === '#000000' ? '#010101' : palette[mine].hex;
  const name = `Farge ${mine + 1}`;
  const out = [];
  // Strøkene i ett område (limit: bare det som er mørkere). draw: strøkene med håndpreg
  const lay = (limit, angle, spacing, draw) => {
    const hand = isHand(p);
    const pattern = engineName(p.strokeStyle);
    const extra = { waveAmpMm: spacing * 0.45, waveLenMm: spacing * 4, dotSizeMm: pattern === 'circles' ? spacing * 0.6 : Math.min(0.5, spacing * 0.35), tileMm: spacing * 5 };
    const fields = !hand || own.collects(0) ? patches(limit) : [[]];
    // Strøkene med håndpreg går på tvers av feltene, så det første feltet har alle når de skal stå som de er
    fields.forEach((rings, i) => own.fill({
      to: out, layer: 0, name, color, rings, pattern, spacing, angle, extra, special: p.strokeStyle === 'zigzag',
      draw: () => (!hand ? fillRings(rings, { pattern, spacingMm: spacing, angleDeg: (angle * 180) / Math.PI, ...extra }, rng, noise) : i ? [] : draw()),
    }));
  };
  if (p.strokeStyle === 'outline') for (const rings of patches(Infinity)) out.push(...rings);
  else {
    lay(Infinity, rad, sp, () => {
      if (p.strokeStyle === 'follow') return followRings({ cols: W, rows: H, cellMm: res, x0: x0 + dx, y0: y0 + dy, data: dist }, sp, -p.spillMm, inside);
      const lines = hatch(boundsMm, rad, sp, inside, loose, rng, noise, p.strokeStyle === 'zigzag');
      return p.strokeStyle === 'cross' ? lines.concat(hatch(boundsMm, rad + 1.2, sp, inside, loose, rng, noise, false)) : lines;
    });
    progress?.(0.8);
    if (p.shade > 0) {
      const limit = q(0.55 * p.shade), turn = rad + (p.strokeStyle === 'cross' ? 0.6 : 0.45);
      const dark = (x, y) => inside(x, y) && at(softL, x - dx, y - dy) < limit;
      lay(limit, turn, sp * 1.1, () => hatch(boundsMm, turn, sp * 1.1, dark, loose, rng, noise, p.strokeStyle === 'zigzag'));
    }
  }
  out.push(...thinLines);
  progress?.(1);
  return [{ layerIndex: 0, name, color, polylines: out }, ...own.guides];
}

/**
 * Feltene med hullene sine: [[omriss, ...hull], …]. Konturene kommer uten fast retning, så det er
 * hvor dypt en ring ligger inne i de andre som avgjør: annenhver er felt og hull. Papiret inne i en
 * figur (Urtica 28. des.) blir da stående åpent, og en øy i hullet blir et eget felt.
 */
function nested(rings) {
  const area = (r) => Math.abs(r.reduce((s, [x, y], i) => s + x * r[(i + 1) % r.length][1] - y * r[(i + 1) % r.length][0], 0) / 2);
  const box = (r) => r.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [Infinity, Infinity, -Infinity, -Infinity]);
  const list = rings.map((ring) => ({ ring, area: area(ring), box: box(ring), parent: -1, depth: 0 })).sort((a, b) => b.area - a.area);
  list.forEach((q, i) => {
    const [x, y] = q.ring[0];
    // Den minste ringen rundt er den nærmeste
    for (let k = i - 1; k >= 0; k--) {
      const o = list[k];
      if (x < o.box[0] || x > o.box[2] || y < o.box[1] || y > o.box[3] || !insideRings([o.ring], x, y)) continue;
      q.parent = k;
      q.depth = o.depth + 1;
      break;
    }
  });
  return list.flatMap((q, i) => (q.depth % 2 ? [] : [[q.ring, ...list.filter((h) => h.parent === i).map((h) => h.ring)]]));
}

/** Skravering med håndpreg; zigzag kobler nabostrøk til én strek uten løft. */
function hatch(bounds, angle, sp, test, loose, rng, noise, zigzag) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const jitter = () => (rng.random() - 0.35) * loose * sp * 1.6;
  const cx = bounds.x + bounds.w / 2, cy = bounds.y + bounds.h / 2, half = Math.hypot(bounds.w, bounds.h) / 2 + sp;
  const runs = hatchRegion(bounds, angle, sp, test, { sampleMm: 0.35, minRunMm: Math.max(0.5, sp * 0.5) })
    .map((run) => {
      let a = run[0], b = run[run.length - 1];
      const row = Math.round(((a[1] - cy) * c - (a[0] - cx) * s + half) / sp);
      if ((b[0] - a[0]) * c + (b[1] - a[1]) * s < 0) [a, b] = [b, a];
      // Endene bommer litt, og strøket ligger ikke helt på linje
      const e0 = jitter(), e1 = jitter(), o0 = (rng.random() - 0.5) * loose * sp * 0.5, o1 = (rng.random() - 0.5) * loose * sp * 0.5;
      a = [a[0] - c * e0 - s * o0, a[1] - s * e0 + c * o0];
      b = [b[0] + c * e1 - s * o1, b[1] + s * e1 + c * o1];
      return { a, b, row };
    })
    .filter((r) => (r.b[0] - r.a[0]) * c + (r.b[1] - r.a[1]) * s > 0.4);
  const wobble = (a, b) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (loose < 0.02 || len < 4) return [a, b];
    const amp = loose * Math.min(0.5, len * 0.012), k = Math.max(2, Math.ceil(len / 3));
    const seed = rng.random() * 500;
    return Array.from({ length: k + 1 }, (_, i) => {
      const t = i / k, w = amp * noise.simplex2(seed, t * len * 0.05) * Math.sin(Math.PI * t) * 2;
      return [a[0] + (b[0] - a[0]) * t - s * w, a[1] + (b[1] - a[1]) * t + c * w];
    });
  };
  if (!zigzag) return runs.map((r) => wobble(r.a, r.b));

  const rows = new Map();
  for (const r of runs) {
    if (!rows.has(r.row)) rows.set(r.row, []);
    rows.get(r.row).push(r);
  }
  const out = [];
  for (const key of [...rows.keys()].sort((p, q) => p - q))
    for (const start of rows.get(key)) {
      if (start.used) continue;
      let r = start, row = key, forward = true;
      const pts = [];
      while (r) {
        r.used = true;
        pts.push(...wobble(forward ? r.a : r.b, forward ? r.b : r.a));
        const end = pts[pts.length - 1];
        forward = !forward;
        // Neste strøk må begynne like ved der dette sluttet, ellers løftes pennen
        let next = null, bd = sp * (2 + 1.5 * loose);
        for (const d of [1, 2]) {
          for (const cand of rows.get(row + d) || []) {
            const from = forward ? cand.a : cand.b;
            const dd = Math.hypot(from[0] - end[0], from[1] - end[1]);
            if (!cand.used && dd < bd) {
              bd = dd;
              next = cand;
            }
          }
          if (next) {
            row += d;
            break;
          }
        }
        r = next;
      }
      out.push(pts);
    }
  return out;
}

/** Konturlinjer innover fra kanten, klippet der laget skal stå åpent. */
function followRings(grid, sp, start, inside) {
  let max = 0;
  for (const v of grid.data) if (v > max) max = v;
  const out = [];
  for (let lv = start + sp * 0.4; lv < max; lv += sp)
    for (const ring of isolines(grid, lv, { padValue: -99 })) {
      let cur = [];
      const flush = () => {
        if (cur.length > 1 && length(cur) > sp) out.push(simplify(cur, 0.08));
        cur = [];
      };
      for (const q of resample(ring, 0.6)) inside(q[0], q[1]) ? cur.push(q) : flush();
      flush();
    }
  return out;
}

function dropSmall(mask, W, H, minCells) {
  const seen = new Uint8Array(mask.length);
  for (let s = 0; s < mask.length; s++) {
    if (!mask[s] || seen[s]) continue;
    const cells = [s];
    seen[s] = 1;
    for (let k = 0; k < cells.length; k++) {
      const i = cells[k], x = i % W;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W])
        if (j >= 0 && j < mask.length && mask[j] && !seen[j]) {
          seen[j] = 1;
          cells.push(j);
        }
    }
    if (cells.length < minCells) for (const i of cells) mask[i] = 0;
  }
}
