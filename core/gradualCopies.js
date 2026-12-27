// core/gradualCopies.js
// Gradvis gjentakelse: kopiene av et ferdig design blir litt mindre, litt mer dreid eller litt endret for hver gang.
// Regner bare med plass, størrelse og vinkel. Selve kopieringen skjer i core/pipeline.js. DOM-fri.

import { clipPolyline } from './clipper.js';
import { clipToShape } from './shapes.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** Så mye mindre blir hver kopi, når den innerste skal ha størrelsen multiUpInnerPct. */
const shrinkOf = (g, n) => (clamp(g.multiUpInnerPct ?? 15, 2, 100) / 100) ** (1 / Math.max(1, n - 1));

/** Oppstillingene der hver kopi er mindre enn den forrige, mot midten av arket. */
export const INWARD = ['spiral', 'nested'];

/**
 * Spiral inn mot midten: den første kopien er ytterst og størst. Størrelsen velges slik at naboene så vidt ikke rører
 * hverandre, både langs spiralen og fra runde til runde.
 */
export function spiralCopies(b, g, n) {
  const s = shrinkOf(g, n);
  const step = (clamp(g.multiUpTurns ?? 2, 0.25, 12) * TAU) / Math.max(1, n - 1);
  // Spiralen er lik seg selv i alle størrelser, så det er nok å se på avstanden fra den første kopien til de andre
  let f = 1.6;
  for (let m = 1; m < n; m++) {
    const q = s ** m;
    f = Math.min(f, (2 * Math.sqrt(Math.max(0, 1 + q * q - 2 * q * Math.cos(m * step)))) / (1 + q));
  }
  // Hele spiralen gjøres så stor som tegneområdet tillater. dots: kopiene som sirkler i en spiral med radius 1
  const dots = Array.from({ length: n }, (_, k) => [Math.cos(k * step - Math.PI / 2) * s ** k, Math.sin(k * step - Math.PI / 2) * s ** k, (f / 2) * s ** k]);
  const [x0, y0] = [0, 1].map((i) => Math.min(...dots.map((d) => d[i] - d[2])));
  const [x1, y1] = [0, 1].map((i) => Math.max(...dots.map((d) => d[i] + d[2])));
  const R = Math.min(b.w / (x1 - x0), b.h / (y1 - y0));
  const cx = b.x + b.w / 2 - ((x0 + x1) / 2) * R, cy = b.y + b.h / 2 - ((y0 + y1) / 2) * R;
  const diameter = f * R * 0.96;
  const side = diameter / Math.max(b.w, b.h);
  const w = b.w * side, h = b.h * side;
  const transforms = Array.from({ length: n }, (_, k) => {
    const a = -Math.PI / 2 + k * step;
    const scale = s ** k;
    return { cx: cx + Math.cos(a) * R * scale, cy: cy + Math.sin(a) * R * scale, rot: g.multiUpRotateCopies === false ? 0 : a + Math.PI / 2, scale, mirror: false };
  });
  return { w, h, transforms, diameter };
}

/** Inni hverandre: alle kopiene har samme midte, og hver kopi er mindre enn den forrige. */
export function nestedCopies(b, g, n) {
  const s = shrinkOf(g, n);
  const transforms = Array.from({ length: n }, (_, k) => ({ cx: b.x + b.w / 2, cy: b.y + b.h / 2, rot: 0, scale: s ** k, mirror: false }));
  return { w: b.w, h: b.h, transforms };
}

/** Hvor langt hver kopi er kommet i den gradvise endringen, fra 0 til 1. */
export function progressOf(cells, g) {
  const n = cells.length;
  const mid = cells.map((c) => [c.x + c.w / 2, c.y + c.h / 2]);
  const between = (v) => {
    const lo = Math.min(...v), hi = Math.max(...v);
    return v.map((x) => (hi - lo > 1e-6 ? (x - lo) / (hi - lo) : 0));
  };
  const dir = INWARD.includes(g.multiUpLayout) ? 'order' : g.multiUpDirection || 'order';
  if (dir === 'cols') return between(mid.map((p) => p[0]));
  if (dir === 'rows') return between(mid.map((p) => p[1]));
  if (dir === 'center') {
    const b = [0, 1].map((i) => (Math.min(...mid.map((p) => p[i])) + Math.max(...mid.map((p) => p[i]))) / 2);
    return between(mid.map((p) => Math.round(Math.hypot(p[0] - b[0], p[1] - b[1]) * 1e6) / 1e6));
  }
  return mid.map((_, k) => (n > 1 ? k / (n - 1) : 0));
}

/** Dreining (radianer) og størrelse for en kopi som er kommet til t. */
export function gradeOf(g, t) {
  const last = INWARD.includes(g.multiUpLayout) ? 1 : clamp(g.multiUpLastPct ?? 100, 2, 100) / 100;
  return { rot: ((g.multiUpTurnDeg ?? 0) * Math.PI * t) / 180, scale: last ** t };
}

/** Det ytterste omrisset av en tegning, som en strikk rundt alle punktene. */
export function hullOf(layers) {
  const pts = layers.filter((l) => !l.screenOnly).flatMap((l) => l.polylines.flat()).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (pts.length < 3) return pts;
  const half = (list) => {
    const h = [];
    for (const p of list) {
      while (h.length > 1) {
        const [a, b] = [h[h.length - 2], h[h.length - 1]];
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        h.pop();
      }
      h.push(p);
    }
    return h.slice(0, -1);
  };
  return [...half(pts), ...half(pts.reverse())];
}

/** Størrelsen en kopi i spiralen må ha for at hele tegningen akkurat fyller sirkelen sin, også når den dreies. */
export function fillCircle(hull, cell, diameter) {
  const cx = cell.x + cell.w / 2, cy = cell.y + cell.h / 2;
  const r = Math.max(0, ...hull.map(([x, y]) => Math.hypot(x - cx, y - cy)));
  return r > 1e-6 ? diameter / 2 / r : 1;
}

/** Så mye må en dreid kopi krympes for å holde seg i ruten sin. */
export function fitTurn(hull, cell, rot) {
  if (!rot || !hull.length) return 1;
  const cx = cell.x + cell.w / 2, cy = cell.y + cell.h / 2, c = Math.cos(rot), s = Math.sin(rot);
  let mx = 0, my = 0;
  for (const [x, y] of hull) {
    mx = Math.max(mx, Math.abs((x - cx) * c - (y - cy) * s));
    my = Math.max(my, Math.abs((x - cx) * s + (y - cy) * c));
  }
  return Math.min(1, cell.w / 2 / (mx || 1), cell.h / 2 / (my || 1));
}

/** Tar bort det av en kopi som ligger under neste kopi, og det som går ut over tegneområdet. ring: omrisset av neste. */
export function openFor(polylines, ring, gapMm, b) {
  let out = polylines.flatMap((pl) => clipPolyline(pl, b));
  if (ring?.length >= 3) {
    const n = ring.length;
    const cx = ring.reduce((a, p) => a + p[0], 0) / n, cy = ring.reduce((a, p) => a + p[1], 0) / n;
    const grown = ring.map(([x, y]) => {
      const d = Math.hypot(x - cx, y - cy) || 1;
      return [x + ((x - cx) / d) * gapMm, y + ((y - cy) / d) * gapMm];
    });
    out = clipToShape(out, [grown], 'outside');
  }
  return out;
}
