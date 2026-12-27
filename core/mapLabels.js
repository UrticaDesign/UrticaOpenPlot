// core/mapLabels.js
// Stedsnavn på kartene: hvilke navn som vises, brukerens egne endringer (ny tekst, skjult, flyttet) og
// egne navn, plassering uten overlapp, og fri plass i tegningen bak bokstavene. DOM-fri.
//
// Endringene lagres som tekst i den globale innstillingen mapLabels (JSON):
//   { "edits": { "Byrum": { "t": "Ny tekst", "h": 1, "p": [lat, lon] } }, "own": [{ "t": "Hytta", "p": [lat, lon], "s": 1 }] }

import { textPolylines, textWidth } from './strokeFont.js';

export const NAME_LEVELS = { none: 0, main: 1, more: 2, all: 3 };
const SIZE = { 1: 3.4, 2: 2.3, 3: 1.7 };
const MAX_OWN = 200;
const MAX_TEXT = 80;

const point = (p) => (Array.isArray(p) && p.length === 2 && p.every((v) => typeof v === 'number' && Number.isFinite(v)) ? [p[0], p[1]] : null);
const clean = (t) => String(t ?? '').replace(/[\u0000-\u001f]+/g, ' ').slice(0, MAX_TEXT);

/** Leser lagrede endringer. Alt ukjent eller ødelagt hoppes over (teksten kan komme fra en delt lenke). */
export function parseLabels(text) {
  const out = { edits: {}, own: [] };
  let raw = null;
  try {
    raw = JSON.parse(text || '{}');
  } catch {
    return out;
  }
  if (!raw || typeof raw !== 'object') return out;
  for (const [name, e] of Object.entries(raw.edits && typeof raw.edits === 'object' ? raw.edits : {})) {
    if (!e || typeof e !== 'object' || name === '__proto__') continue;
    const v = {};
    if (typeof e.t === 'string') v.t = clean(e.t);
    if (e.h) v.h = 1;
    if (e.a) v.a = 1;
    if (point(e.p)) v.p = point(e.p);
    if (Object.keys(v).length) out.edits[name] = v;
  }
  for (const o of Array.isArray(raw.own) ? raw.own.slice(0, MAX_OWN) : []) {
    if (o && typeof o.t === 'string' && point(o.p)) out.own.push({ t: clean(o.t), p: point(o.p), s: [1, 2, 3].includes(o.s) ? o.s : 2 });
  }
  return out;
}

export function formatLabels({ edits, own }) {
  const e = Object.fromEntries(Object.entries(edits || {}).filter(([, v]) => v && Object.keys(v).length));
  if (!Object.keys(e).length && !own?.length) return '';
  const r = (p) => p.map((v) => Math.round(v * 1e5) / 1e5);
  return JSON.stringify({
    ...(Object.keys(e).length ? { edits: Object.fromEntries(Object.entries(e).map(([k, v]) => [k, v.p ? { ...v, p: r(v.p) } : v])) } : {}),
    ...(own?.length ? { own: own.map((o) => ({ ...o, p: r(o.p) })) } : {}),
  });
}

/**
 * Navnene med plass på arket. names: [[lat, lon, navn, type, viktighet]].
 * Returnerer [{ id, text, original, x, y, size, box, own, kind, fixed }] der (x, y) er midten av teksten.
 */
export function placeLabels({ names = [], view, bounds: b, level = 'none', labels = '', scale = 1, inside = null }) {
  const lim = NAME_LEVELS[level] ?? 0;
  const { edits, own } = parseLabels(labels);
  const k = Math.max(0.45, Math.min(4, Math.sqrt((b.w * b.h) / (170 * 257)))) * scale;
  const items = [];
  for (const [lat, lon, name, kind, rank] of names) {
    const e = Object.hasOwn(edits, name) ? edits[name] : null;
    if (e?.h || (rank > lim && !(e?.a && lim))) continue;
    const text = e?.t ?? name;
    if (!text.trim()) continue;
    items.push({ id: name, original: name, text, p: e?.p || [lat, lon], at: [lat, lon], kind, rank, fixed: !!e?.p, wanted: !!e });
  }
  if (lim) own.forEach((o, i) => o.t.trim() && items.push({ id: `#${i}`, own: i, text: o.t, p: o.p, kind: 'own', rank: o.s, fixed: true, wanted: true }));
  // Det brukeren har rørt, går foran; så de viktigste
  items.sort((a, c) => c.wanted - a.wanted || a.rank - c.rank);
  const placed = [], dots = [];
  for (const it of items) {
    const size = SIZE[it.rank] * k;
    const [px, py] = view.project(it.p[0], it.p[1]);
    if (px < b.x || px > b.x + b.w || py < b.y || py > b.y + b.h || (inside && !inside(px, py))) continue;
    const w = textWidth(it.text, size, { keepCase: it.rank > 1 });
    // Severdigheter får en prikk med teksten ved siden av; områder får teksten midt på
    const dot = it.kind === 'sight';
    const beside = dot && !it.fixed;
    const gap = size * 0.7 + 0.4;
    const spots = beside
      ? [[px + gap + w / 2, py], [px - gap - w / 2, py], [px, py - size * 1.3], [px, py + size * 1.3]]
      : it.fixed ? [[px, py]] : [[px, py], [px, py - size * 1.3], [px, py + size * 1.3]];
    for (const [cx, cy] of spots) {
      let x = cx;
      // Lange navn ved kanten skyves inn på arket
      if (!beside) x = Math.max(b.x + w / 2 + 0.5, Math.min(b.x + b.w - w / 2 - 0.5, x));
      const box = { x: x - w / 2 - 0.6, y: cy - size * 0.72, w: w + 1.2, h: size * 1.55 };
      if (box.x < b.x - 0.01 || box.x + box.w > b.x + b.w + 0.01 || box.y < b.y || box.y + box.h > b.y + b.h) continue;
      if (inside && ![[box.x, box.y], [box.x + box.w, box.y], [box.x, box.y + box.h], [box.x + box.w, box.y + box.h]].every((q) => inside(q[0], q[1]))) continue;
      // «Flere navn» holder luft rundt navnene, «Alle» fyller på der det er plass
      const air = level === 'more' && !it.wanted && it.rank > 1 ? size * 1.4 : 0;
      const roomy = air ? { x: box.x - air * 2, y: box.y - air, w: box.w + air * 4, h: box.h + air * 2 } : box;
      if (!it.fixed && placed.some((o) => hit(o.box, roomy))) continue;
      if (beside && dots.some((d) => Math.hypot(d[0] - px, d[1] - py) < size)) break;
      // Prikken blir stående på stedet også når navnet er flyttet
      const [qx, qy] = dot ? view.project(it.at[0], it.at[1]) : [0, 0];
      const showDot = dot && qx > b.x + 1 && qx < b.x + b.w - 1 && qy > b.y + 1 && qy < b.y + b.h - 1 && (!inside || inside(qx, qy));
      if (showDot) dots.push([qx, qy]);
      placed.push({ ...it, x, y: cy, size, box, dot: showDot ? [qx, qy] : null });
      break;
    }
  }
  return placed;
}
const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/** Strekene til navnene. Hovednavnene skrives med store bokstaver. */
export function labelPolylines(placed) {
  const out = [];
  for (const l of placed) {
    out.push(...textPolylines(l.rank === 1 ? l.text.toUpperCase() : l.text, l.x, l.y + l.size / 2, l.size, { align: 'center', keepCase: l.rank > 1 }));
    if (l.dot) {
      const r = Math.max(0.35, l.size * 0.2);
      out.push(Array.from({ length: 13 }, (_, i) => [l.dot[0] + r * Math.cos((i / 12) * 2 * Math.PI), l.dot[1] + r * Math.sin((i / 12) * 2 * Math.PI)]));
    }
  }
  return out;
}

/** Tar bort delene av linjene som ligger inne i rutene (fri plass bak navnene). */
export function clearBoxes(polylines, boxes) {
  if (!boxes.length) return polylines;
  const out = [];
  for (const pl of polylines) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of pl) {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    const near = boxes.filter((q) => q.x <= x1 && q.x + q.w >= x0 && q.y <= y1 && q.y + q.h >= y0);
    if (!near.length) {
      out.push(pl);
      continue;
    }
    const first = out.length;
    let cur = [pl[0]];
    for (let i = 1; i < pl.length; i++) {
      const a = pl[i - 1], c = pl[i];
      const dx = c[0] - a[0], dy = c[1] - a[1];
      // Intervallene av linjestykket som ligger inne i en rute
      const cuts = [];
      for (const q of near) {
        let t0 = 0, t1 = 1;
        for (const [p, d, lo, hi] of [[a[0], dx, q.x, q.x + q.w], [a[1], dy, q.y, q.y + q.h]]) {
          if (Math.abs(d) < 1e-12) {
            if (p <= lo || p >= hi) t1 = -1;
          } else {
            const u = (lo - p) / d, v = (hi - p) / d;
            t0 = Math.max(t0, Math.min(u, v));
            t1 = Math.min(t1, Math.max(u, v));
          }
        }
        if (t1 > t0) cuts.push([t0, t1]);
      }
      cuts.sort((m, n) => m[0] - n[0]);
      let t = 0;
      const at = (u) => [a[0] + dx * u, a[1] + dy * u];
      for (const [s, e] of cuts) {
        if (e <= t) continue;
        if (s > t) cur.push(at(s));
        if (cur.length > 1) out.push(cur);
        cur = [at(e)];
        t = e;
      }
      if (t < 1) cur.push(c);
    }
    if (cur.length > 1) out.push(cur);
    if (pl.mapFixed) for (const part of out.slice(first)) part.mapFixed = true;
  }
  return out;
}
