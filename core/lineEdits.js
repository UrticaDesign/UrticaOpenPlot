// core/lineEdits.js
// Endringer brukeren gjør direkte på linjene i den ferdige tegningen: flytte, slette, sette inn og dele ved
// noder, og rydde i kryss og løse ender. Hver endring er lagret med stedet sitt i mm på arket, ikke med
// nummeret på linjen, så den finner igjen noden også når tegningen er regnet ut på nytt. Finnes ikke noden
// lenger, venter endringen til den gjør det. Brukes på ferdig resultat, så det går raskt. DOM-fri.
//
// En endring: { k, n, l, p, … }
//   k  'move' | 'del' | 'add' | 'cut' | 'tidy'
//   n  hvor mange viskemerker (eraseMarks) som fantes da den ble gjort, så rekkefølgen blir den samme
//   l  laget (layerIndex). -1: alle lag (bare 'tidy')
//   p  stedet [x, y]
//   q  'move': dit noden skal
//   by 'move', 'del' og 'cut': nabonoden til den ene linjen det gjelder. Uten by: alle nodene på stedet
//   to 'move': laget noden ble festet til en linje i
//   r  'tidy': rekkevidden i mm. R: hvor langt fra p det ryddes (uten p: hele tegningen)

import { applyEraseMarks } from './lineEraser.js';
import { tidyLines } from './lineTidy.js';
import { routeAgain, strokesOnce } from './optimizer.js';

export const MAX_LINE_EDITS = 3000;
const KINDS = new Set(['move', 'del', 'add', 'cut', 'tidy']);
const SAME = 0.02; // mm: noder så nær hverandre ligger på samme sted
const REACH = 0.35; // mm: så langt kan en node ha flyttet seg når tegningen er regnet ut på nytt

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const isPoint = (p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]) && Math.abs(p[0]) < 1e5 && Math.abs(p[1]) < 1e5;
const round = (p) => [Math.round(p[0] * 1000) / 1000, Math.round(p[1] * 1000) / 1000];
const closed = (pl) => pl.length > 3 && dist(pl[0], pl[pl.length - 1]) < 1e-6;

/** Lager en ny linje av punktene og tar med egenskapene (som mapFixed) fra den gamle. */
function like(old, pts) {
  for (const k of Object.keys(old)) if (!/^\d+$/.test(k)) pts[k] = old[k];
  return pts;
}

/** Bare gyldige endringer: listen kan komme fra en fil eller en lenke. */
export function cleanLineEdits(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const e of list) {
    if (out.length >= MAX_LINE_EDITS) break;
    if (!e || !KINDS.has(e.k)) continue;
    const l = Number.isInteger(e.l) && e.l >= -1 && e.l < 64 ? e.l : null;
    if (l === null || (l < 0 && e.k !== 'tidy')) continue;
    if (e.k !== 'tidy' && !isPoint(e.p)) continue;
    if (e.k === 'move' && !isPoint(e.q)) continue;
    const c = { k: e.k, n: Number.isInteger(e.n) && e.n > 0 ? e.n : 0, l };
    if (isPoint(e.p)) c.p = [e.p[0], e.p[1]];
    if (e.k === 'move') c.q = [e.q[0], e.q[1]];
    if (isPoint(e.by)) c.by = [e.by[0], e.by[1]];
    if (Number.isInteger(e.to) && e.to >= 0 && e.to < 64) c.to = e.to;
    if (e.k === 'tidy') {
      c.r = Math.min(5, Math.max(0.05, Number(e.r) || 0.6));
      if (c.p) c.R = Math.min(50, Math.max(0.1, Number(e.R) || c.r));
    }
    out.push(c);
  }
  return out;
}

/** Nærmeste punkt på et linjestykke. */
export function onSegment(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const L = dx * dx + dy * dy;
  const t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0;
  return { t, point: [a[0] + dx * t, a[1] + dy * t] };
}

const usable = (layer, skip) => !layer.screenOnly && !layer.guide && !skip?.(layer);

/** Nærmeste node: { layer, line, index, point, distance } eller null. skip(layer, line, index) utelater. */
export function pickNode(layers, mm, maxMm, skip = null, skipLayer = null) {
  let best = null, bd = maxMm;
  for (const layer of layers) {
    if (!usable(layer, skipLayer)) continue;
    for (const line of layer.polylines)
      for (let i = 0; i < line.length; i++) {
        const dx = line[i][0] - mm[0], dy = line[i][1] - mm[1];
        if (dx > bd || dx < -bd || dy > bd || dy < -bd) continue;
        const d = Math.hypot(dx, dy);
        if (d > bd || (best && d === bd) || skip?.(layer, line, i)) continue;
        bd = d;
        best = { layer, line, index: i, point: line[i], distance: d };
      }
  }
  return best;
}

/** Nærmeste sted på en linje: { layer, line, index (linjestykket), point, distance } eller null. */
export function pickLine(layers, mm, maxMm, skip = null, skipLayer = null) {
  let best = null, bd = maxMm;
  for (const layer of layers) {
    if (!usable(layer, skipLayer)) continue;
    for (const line of layer.polylines)
      for (let i = 1; i < line.length; i++) {
        const a = line[i - 1], b = line[i];
        if (Math.min(a[0], b[0]) > mm[0] + bd || Math.max(a[0], b[0]) < mm[0] - bd || Math.min(a[1], b[1]) > mm[1] + bd || Math.max(a[1], b[1]) < mm[1] - bd) continue;
        const s = onSegment(mm, a, b);
        const d = dist(mm, s.point);
        if (d > bd || skip?.(layer, line, i - 1)) continue;
        bd = d;
        best = { layer, line, index: i - 1, point: s.point, distance: d };
      }
  }
  return best;
}

/** Nabonoden som skiller én linje fra de andre som møtes samme sted. */
export const neighbour = (line, i) => line[i + 1] || line[i - 1];

/** Alle nodene på et sted: [{ i (linjen), j (noden) }]. by: bare den ene linjen. */
function nodesAt(lines, p, by) {
  let near = REACH, at = null;
  for (const pl of lines) for (const q of pl) {
    if (Math.abs(q[0] - p[0]) > near || Math.abs(q[1] - p[1]) > near) continue;
    const d = dist(q, p);
    if (d < near) { near = d; at = q; }
  }
  if (!at) return [];
  let hits = [];
  lines.forEach((pl, i) => pl.forEach((q, j) => { if (Math.abs(q[0] - at[0]) < SAME && Math.abs(q[1] - at[1]) < SAME && dist(q, at) < SAME) hits.push({ i, j }); }));
  if (by && hits.length > 1) {
    let best = null, bd = Infinity;
    for (const h of hits) for (const n of [lines[h.i][h.j - 1], lines[h.i][h.j + 1]]) {
      const d = n ? dist(n, by) : Infinity;
      if (d < bd) { bd = d; best = h; }
    }
    // En lukket linje har første og siste node på samme sted: begge følger med
    const ring = best && closed(lines[best.i]) && (best.j === 0 || best.j === lines[best.i].length - 1);
    // Tegnes streken flere ganger, følger alle rundene med
    const next = (h) => [lines[h.i][h.j - 1], lines[h.i][h.j + 1]];
    const nb = next(best).filter(Boolean).sort((a, b) => dist(a, by) - dist(b, by))[0];
    hits = hits.filter((h) => h === best || (ring && h.i === best.i) || next(h).some((q) => q && dist(q, nb) < 1e-6));
  }
  return hits;
}

/** Setter inn en node på linjen som går gjennom punktet, hvis det ikke ligger en der allerede. */
function insertNode(lines, p, maxMm = REACH, skipLine = -1) {
  let best = null, bd = maxMm;
  lines.forEach((pl, i) => {
    if (i === skipLine) return;
    for (let j = 1; j < pl.length; j++) {
      const s = onSegment(p, pl[j - 1], pl[j]);
      const d = dist(p, s.point);
      if (d <= bd) { bd = d; best = { i, j, point: s.point }; }
    }
  });
  if (!best) return null;
  const pl = lines[best.i];
  if (dist(pl[best.j - 1], best.point) < SAME || dist(pl[best.j], best.point) < SAME) return lines;
  const out = lines.slice();
  out[best.i] = like(pl, [...pl.slice(0, best.j), best.point, ...pl.slice(best.j)]);
  return out;
}

/** Møtes nøyaktig to linjeender på stedet, og ingenting annet, blir de én linje, så pennen ikke løftes der. */
export function weldAt(lines, p) {
  const hits = [];
  for (let i = 0; i < lines.length; i++)
    for (let j = 0; j < lines[i].length; j++)
      if (dist(lines[i][j], p) < 1e-6) {
        if (j !== 0 && j !== lines[i].length - 1) return lines;
        hits.push({ i, j });
      }
  if (hits.length !== 2 || hits[0].i === hits[1].i) return lines;
  const [a, b] = hits;
  const A = a.j === 0 ? lines[a.i].slice().reverse() : lines[a.i].slice();
  const B = b.j === 0 ? lines[b.i] : lines[b.i].slice().reverse();
  const out = lines.slice();
  out[a.i] = like(lines[a.i], [...A, ...B.slice(1)]);
  out.splice(b.i, 1);
  return out;
}

const noDoubles = (pts) => pts.filter((p, i) => !i || dist(p, pts[i - 1]) > 1e-6);

/** Én endring på linjene i ett lag. Gir de nye linjene, eller null når stedet ikke finnes. */
function editLines(lines, e) {
  if (e.k === 'add') return insertNode(lines, e.p);
  // Deles linjen midt på et stykke, får den en node der først
  if (e.k === 'cut') lines = insertNode(lines, e.p) || lines;
  const hits = nodesAt(lines, e.p, e.by);
  if (!hits.length) return null;
  // Flyttet til en annen node: nøyaktig samme sted, så linjene henger sammen
  if (e.k === 'move') {
    const moved = new Set(hits.map((h) => lines[h.i][h.j]));
    for (const pl of lines) { const same = pl.find((q) => dist(q, e.q) < 0.002 && !moved.has(q)); if (same) { e = { ...e, q: same }; break; } }
  }
  const byLine = new Map();
  for (const h of hits) byLine.set(h.i, [...(byLine.get(h.i) || []), h.j]);
  let out = lines.slice();
  if (e.k === 'cut') {
    for (const [i, js] of [...byLine].sort((a, b) => b[0] - a[0])) {
      const pl = lines[i];
      const at = js.filter((j) => j > 0 && j < pl.length - 1);
      if (!at.length) continue;
      const parts = [];
      let from = 0;
      for (const j of [...at, pl.length - 1]) { parts.push(like(pl, pl.slice(from, j + 1).map((q) => q.slice()))); from = j; }
      out.splice(i, 1, ...parts);
    }
    return out;
  }
  for (const [i, js] of byLine) {
    const pl = lines[i];
    if (e.k === 'move') out[i] = like(pl, noDoubles(pl.map((q, j) => (js.includes(j) ? [e.q[0], e.q[1], ...q.slice(2)] : q))));
    else {
      const rest = pl.filter((_, j) => !js.includes(j));
      if (closed(pl) && js.includes(0) && rest.length > 2) rest.push(rest[0].slice());
      out[i] = like(pl, rest);
    }
  }
  out = out.filter((pl) => pl.length > 1);
  return e.k === 'move' ? weldAt(out, e.q) : out;
}

/** Utfører én endring på lagene. Gir nye lag, eller null når stedet ikke finnes. */
export function applyLineEdit(layers, e) {
  let found = false;
  const out = layers.map((layer) => {
    if (layer.screenOnly || layer.guide || (e.l >= 0 && layer.layerIndex !== e.l)) return layer;
    let lines;
    if (e.k === 'tidy') {
      const t = tidyLines(layer.polylines, { reachMm: e.r, at: e.p, radiusMm: e.R });
      lines = t.spots.length ? t.lines : null;
    } else lines = editLines(layer.polylines, e);
    if (!lines) return layer;
    found = true;
    return { ...layer, polylines: lines };
  });
  if (!found) return null;
  // Festet til en linje: linjen får en node der, så de henger sammen når noden flyttes igjen
  if (e.k === 'move' && e.to >= 0) return out.map((l) => (l.layerIndex === e.to && !l.screenOnly ? { ...l, polylines: insertNode(l.polylines, e.q, 0.05) || l.polylines } : l));
  return out;
}

const strokes = new WeakMap(); // linjene i en rute -> strekene hver for seg
/**
 * Laget med hver strek én gang. En rute som går to ganger over alt (se penLiftMode 'even'), har verken ender eller
 * streker for seg, så nodene endres i strekene og ruten lages på nytt. redraw: result.redraw, ellers er laget som det er.
 */
export function singleLayer(layer, redraw) {
  if (!redraw || !(layer.passes > 1) || layer.screenOnly) return layer;
  if (!strokes.has(layer.polylines)) strokes.set(layer.polylines, strokesOnce(layer.polylines));
  return { ...layer, polylines: strokes.get(layer.polylines), passes: 1, times: layer.passes };
}
function routed(layers, redraw) {
  let pos = [0, 0];
  return layers.map((l) => {
    let out = l;
    if (l.times) {
      const { times, ...rest } = l;
      out = { ...rest, passes: times, polylines: routeAgain(l.polylines, times, redraw, pos) };
    }
    pos = out.polylines.at(-1)?.at(-1) || pos;
    return out;
  });
}

/**
 * Viskemerkene og endringene på linjene, i den rekkefølgen de ble gjort. redraw: result.redraw fra pipelinen.
 * Gir { layers, singles, waiting }: singles er de samme lagene med hver strek én gang, og waiting er endringene som
 * ikke fant stedet sitt.
 */
export function applyDrawingEdits(layers, marks, edits, redraw = null) {
  const r = editSingles(layers, marks, edits, redraw);
  return { ...r, layers: routed(r.singles, redraw) };
}
/** Viskemerkene i den rekkefølgen de ble satt. Et merke med lagnummer tar bort én strek (core/stageEdits.js), så der må strekene ligge hver for seg. */
function erase(layers, marks, redraw) {
  if (!redraw || !marks.some((m) => m.length > 4)) return applyEraseMarks(layers, marks);
  let out = layers;
  for (let i = 0, j; i < marks.length; i = j) {
    const one = marks[i].length > 4;
    for (j = i + 1; j < marks.length && marks[j].length > 4 === one; j++);
    const part = marks.slice(i, j);
    if (one) out = out.map((l) => (part.some((m) => m[4] === l.layerIndex) ? singleLayer(l, redraw) : l));
    out = applyEraseMarks(out, part);
  }
  return out;
}
function editSingles(layers, marks, edits, redraw) {
  const all = marks || [];
  const list = cleanLineEdits(edits);
  let out = layers, done = 0;
  const waiting = [];
  for (const e of list) {
    const upTo = Math.min(all.length, e.n);
    if (upTo > done) {
      out = erase(out, all.slice(done, upTo), redraw);
      done = upTo;
    }
    // Først nå, for viskelæret tar hele linjer slik de så ut da det ble brukt
    if (redraw) out = out.map((l) => (e.l === -1 || l.layerIndex === e.l || l.layerIndex === e.to ? singleLayer(l, redraw) : l));
    const next = applyLineEdit(out, e);
    if (next) out = next;
    else waiting.push(e);
  }
  if (all.length > done) out = erase(out, all.slice(done), redraw);
  return { singles: out, waiting };
}

/** Stedene som kan ryddes: [{ l, p, kind }]. */
export function findSpots(layers, reachMm, skipLayer = null) {
  return layers.filter((l) => usable(l, skipLayer)).flatMap((l) => tidyLines(l.polylines, { reachMm }).spots.map((s) => ({ ...s, l: l.layerIndex })));
}

export const makeEdit = (k, layerIndex, marks, rest) => {
  const e = { k, n: marks?.length || 0, l: layerIndex, ...rest };
  for (const key of ['p', 'q', 'by']) if (e[key]) e[key] = round(e[key]);
  return e;
};

/** Som applyDrawingEdits, men husker forrige svar: kommer det bare én endring til, utføres bare den. */
export function createEditCache() {
  let c = null;
  const same = (a, b, n) => { for (let i = 0; i < n; i++) if (a[i] !== b[i]) return false; return true; };
  return (layers, marks, edits, redraw = null) => {
    const M = marks || [], E = Array.isArray(edits) ? edits : [];
    let res;
    if (c && c.layers === layers && c.M.length === M.length && E.length >= c.E.length && same(c.M, M, M.length) && same(c.E, E, c.E.length) && E.slice(c.E.length).every((e) => e?.n === M.length)) {
      const more = E.length > c.E.length ? editSingles(c.res.singles, null, E.slice(c.E.length), redraw) : { singles: c.res.singles, waiting: [] };
      const singles = more.singles;
      res = { singles, layers: singles === c.res.singles ? c.res.layers : routed(singles, redraw), waiting: [...c.res.waiting, ...more.waiting] };
    } else res = applyDrawingEdits(layers, M, E, redraw);
    c = { layers, M: M.slice(), E: E.slice(), res };
    return res;
  };
}
