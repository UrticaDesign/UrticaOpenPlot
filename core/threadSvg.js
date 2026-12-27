// core/threadSvg.js
// SVG til broderiprogrammer som Ink/Stitch. Filen har ingen sting: programmet lager dem selv ut fra strekene og
// flatene. Her ryddes bare tegningen, så nålen ikke går for mange ganger på samme sted.
// To utgaver: enkle linjer (strek uten fyll) og rene flater (fyll uten strek) som ikke ligger oppå hverandre.
// Ink/Stitch leser strek som løpesting og fyll som fyllsting (https://inkstitch.org/docs/stitches/fill-stitch/).
// DOM-fritt, 1 enhet = 1 mm.

import { insideRings } from './fillEngine.js';
import { regionsOf } from './heightField.js';
import { isClosedPath } from './makerspace.js';
import { isolines } from './marchingSquares.js';
import { resample, simplify } from './polyline.js';

const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const length = (pl) => pl.reduce((s, q, i) => (i ? s + gap(pl[i - 1], q) : 0), 0);
const area = (r) => Math.abs(r.reduce((s, [x, y], i) => s + x * r[(i + 1) % r.length][1] - y * r[(i + 1) % r.length][0], 0) / 2);
const drawn = (layers) => layers.filter((l) => !l.screenOnly && l.polylines?.some((pl) => pl.length > 1)).sort((a, b) => a.layerIndex - b.layerIndex);

/** Lag med samme farge etter hverandre, så tråden byttes så få ganger som mulig. */
function byThread(layers) {
  const colors = [...new Set(layers.map((l) => l.color))];
  return colors.flatMap((c) => layers.filter((l) => l.color === c));
}

/** Slår sammen for korte steg. Hjørner som ville flyttet linjen mer enn `keep` mm, beholdes. */
export function longSteps(pl, minMm = 0.8, keep = 0.2) {
  const pts = simplify(pl, 0.05);
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, q, b] = [out.at(-1), pts[i], pts[i + 1]];
    const d = gap(a, b) || 1e-9;
    const off = Math.abs((q[0] - a[0]) * (b[1] - a[1]) - (q[1] - a[1]) * (b[0] - a[0])) / d;
    if (gap(a, q) >= minMm || off > keep) out.push(q);
  }
  if (pts.length > 1) {
    if (out.length > 1 && gap(out.at(-1), pts.at(-1)) < minMm * 0.5) out.pop();
    out.push(pts.at(-1));
  }
  return out;
}

/**
 * Fjerner linjebiter som løper langs en annen linje med mindre enn gapMm mellom. Kryss får stå.
 * Det øverste laget og de lengste linjene beholdes først. hidden(x, y, layerIndex): steder som ikke skal med.
 */
export function thinLines(layers, { gapMm = 0.7, minMm = 1, hidden = null } = {}) {
  const step = Math.min(0.3, Math.max(0.1, gapMm / 3));
  const cell = Math.max(gapMm, step);
  const grid = new Map();
  const at = (x, y) => Math.floor(x / cell) * 100003 + Math.floor(y / cell);
  const near = (x, y, dx, dy, id, s, total) => {
    const [c, r] = [Math.floor(x / cell), Math.floor(y / cell)];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of grid.get((c + i) * 100003 + r + j) ?? []) {
      if ((o[0] - x) ** 2 + (o[1] - y) ** 2 >= gapMm * gapMm * 0.96 || Math.abs(o[2] * dx + o[3] * dy) < 0.95) continue;
      if (o[4] === id) {
        const along = Math.abs(o[5] - s);
        if (Math.min(along, total - along) < gapMm * 4) continue; // samme bue, ikke en nabolinje
      }
      return true;
    }
    return false;
  };
  const todo = layers.flatMap((l) => l.polylines.filter((pl) => pl.length > 1).map((pl) => ({ l, pl, len: length(pl) })));
  todo.sort((a, b) => b.l.layerIndex - a.l.layerIndex || b.len - a.len);
  const kept = new Map(layers.map((l) => [l, []]));
  let removedMm = 0;
  todo.forEach(({ l, pl, len }, id) => {
    if (len < minMm) return void (removedMm += len);
    const pts = gapMm > 0 || hidden ? resample(pl, step) : pl;
    const n = pts.length;
    const total = isClosedPath(pl) ? len : Infinity;
    const off = new Uint8Array(n);
    const spots = [];
    let s = 0;
    for (let i = 0; i < n; i++) {
      if (i) s += gap(pts[i - 1], pts[i]);
      const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(n - 1, i + 1)]];
      const d = gap(a, b) || 1;
      const o = [pts[i][0], pts[i][1], (b[0] - a[0]) / d, (b[1] - a[1]) / d, id, s];
      if (hidden?.(o[0], o[1], l.layerIndex)) off[i] = 2;
      else if (gapMm > 0 && near(o[0], o[1], o[2], o[3], id, s, total)) off[i] = 1;
      if (!off[i] && gapMm > 0) {
        const k = at(o[0], o[1]);
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(o);
        spots.push(o);
      }
    }
    // Et lite stykke tett på en annen linje er et skrått kryss og får stå
    for (let i = 0; i < n; ) {
      let j = i;
      while (j < n && off[j] === off[i]) j++;
      if (off[i] === 1 && (j - i) * step < gapMm * 4 && i > 0 && j < n) off.fill(0, i, j);
      i = j;
    }
    if (!off.some(Boolean)) return void kept.get(l).push(pl);
    for (let i = 0; i < n; ) {
      let j = i;
      while (j < n && !off[j] === !off[i]) j++;
      const run = pts.slice(i, j);
      const mm = length(run);
      if (!off[i] && mm >= minMm) kept.get(l).push(simplify(run, 0.03));
      else removedMm += mm;
      i = j;
    }
  });
  return { layers: layers.map((l) => ({ ...l, polylines: kept.get(l) })).filter((l) => l.polylines.length), removedMm };
}

/** Rekkefølge med korte hopp: nærmeste ledige ende hver gang. */
export function shortHops(polylines) {
  if (polylines.length < 3 || polylines.length > 6000) return polylines;
  const left = polylines.map((pl) => pl);
  const out = [];
  let from = [0, 0];
  while (left.length) {
    let [best, k, back] = [Infinity, 0, false];
    for (let i = 0; i < left.length; i++) {
      const pl = left[i];
      const [a, b] = [(pl[0][0] - from[0]) ** 2 + (pl[0][1] - from[1]) ** 2, (pl.at(-1)[0] - from[0]) ** 2 + (pl.at(-1)[1] - from[1]) ** 2];
      if (a < best) [best, k, back] = [a, i, false];
      if (b < best) [best, k, back] = [b, i, true];
    }
    const pl = left[k];
    left[k] = left.at(-1);
    left.pop();
    out.push(back ? [...pl].reverse() : pl);
    from = out.at(-1).at(-1);
  }
  return out;
}

/** Ruter på 1 × 1 mm der tråden går mer enn `most` ganger. */
export function crowdedCells(layers, most = 4) {
  const count = new Map();
  for (const l of layers) for (const pl of l.polylines) {
    let last = null;
    for (const [x, y] of resample(pl, 0.3)) {
      const k = Math.floor(x) * 100003 + Math.floor(y);
      if (k !== last) count.set(k, (count.get(k) ?? 0) + 1);
      last = k;
    }
  }
  let n = 0;
  for (const v of count.values()) if (v > most) n++;
  return n;
}

/** Enkle linjer til løpesting: ingen linjer tett langs hverandre, ingen små stumper og korte hopp. */
export function threadLines(layers, { gapMm = 0.7, minMm = 1, hidden = null } = {}) {
  const thin = thinLines(drawn(layers), { gapMm, minMm, hidden });
  const groups = byThread(thin.layers).map((l) => ({ name: l.name, color: l.color, lines: shortHops(l.polylines.map((pl) => longSteps(pl))), shapes: [] }));
  return { groups, stats: {
    lines: groups.reduce((n, g) => n + g.lines.length, 0), shapes: 0,
    threads: new Set(groups.map((g) => g.color)).size,
    removedMm: thin.removedMm,
    crowded: crowdedCells(groups.map((g) => ({ polylines: g.lines }))),
    narrow: 0, tiny: 0,
  } };
}

/** Hvor stor del av hver rute som ligger inni ringene (0–1). Ringer med oddetall ringer rundt seg er hull. */
function coverage(rings, g) {
  const box = rings.map((r) => ({ r, a: area(r), x0: Math.min(...r.map((q) => q[0])), x1: Math.max(...r.map((q) => q[0])), y0: Math.min(...r.map((q) => q[1])), y1: Math.max(...r.map((q) => q[1])) })).sort((p, q) => q.a - p.a);
  const inside = (r, [x, y]) => insideRings([r], x, y);
  const out = new Float32Array(g.cols * g.rows);
  const one = new Float32Array(g.cols * g.rows);
  const SUB = 4;
  box.forEach((o, i) => {
    // Et ringpar som krysser hverandre, er to former og ikke et hull: hele ringen må ligge innenfor
    const around = box.slice(0, i).filter((p) => o.x0 >= p.x0 && o.x1 <= p.x1 && o.y0 >= p.y0 && o.y1 <= p.y1 && o.r.every((q, k) => k % Math.ceil(o.r.length / 24) || inside(p.r, q))).length;
    const [r0, r1] = [Math.max(0, Math.floor((o.y0 - g.y0) / g.cell)), Math.min(g.rows - 1, Math.floor((o.y1 - g.y0) / g.cell))];
    const [c0, c1] = [Math.max(0, Math.floor((o.x0 - g.x0) / g.cell)), Math.min(g.cols - 1, Math.floor((o.x1 - g.x0) / g.cell))];
    const cross = Array.from({ length: (r1 - r0 + 1) * SUB }, () => []);
    const top = (k) => g.y0 + (r0 + (k + 0.5) / SUB) * g.cell;
    for (let k = 0; k < o.r.length; k++) {
      let [[ax, ay], [bx, by]] = [o.r[k], o.r[(k + 1) % o.r.length]];
      if (ay > by) [ax, ay, bx, by] = [bx, by, ax, ay];
      const from = Math.max(0, Math.ceil(((ay - g.y0) / g.cell - r0) * SUB - 0.5));
      for (let q = from; q < cross.length && top(q) < by; q++) if (top(q) >= ay) cross[q].push(ax + ((bx - ax) * (top(q) - ay)) / (by - ay));
    }
    cross.forEach((xs, q) => {
      xs.sort((a, b) => a - b);
      const row = (r0 + Math.floor(q / SUB)) * g.cols;
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const [a, b] = [(xs[k] - g.x0) / g.cell, (xs[k + 1] - g.x0) / g.cell];
        for (let c = Math.max(0, Math.floor(a)); c <= Math.min(g.cols - 1, Math.floor(b)); c++) one[row + c] += Math.max(0, Math.min(b, c + 1) - Math.max(a, c)) / SUB;
      }
    });
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const k = r * g.cols + c;
      out[k] = around % 2 ? Math.max(0, out[k] - one[k]) : Math.min(1, Math.max(out[k], one[k]));
      one[k] = 0;
    }
  });
  return out;
}

/**
 * Rene flater til fyllsting: lukkede former blir fylt, og det øverste laget klippes ut av dem under.
 * withLines: åpne linjer tas med som enkle linjer der ingen flate ligger over dem.
 * cut: av gir flater som kan ligge oppå hverandre. Et omriss som ville dekket det meste av lagene under, for eksempel
 * barken rundt en treskive, er ikke en flate og blir en linje.
 */
export function threadShapes(layers, { minAreaMm2 = 3, withLines = true, gapMm = 0.7, minMm = 1, narrowMm = 1.5, cellMm = 0.2, cut = true } = {}) {
  const list = drawn(layers);
  const closed = list.map((l) => l.polylines.filter((pl) => pl.length > 3 && isClosedPath(pl, 0.3) && area(pl) > 0.05));
  if (cut) list.forEach((l, i) => {
    const under = list.slice(0, i).flatMap((o) => o.polylines.map((pl) => pl[pl.length >> 1]));
    if (under.length) closed[i] = closed[i].filter((r) => under.filter(([x, y]) => insideRings([r], x, y)).length <= under.length / 2);
  });
  const open = list.map((l, i) => ({ ...l, polylines: l.polylines.filter((pl) => pl.length > 1 && !closed[i].includes(pl)) }));
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const rings of closed) for (const r of rings) for (const [x, y] of r) [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
  const found = new Map(list.map((l) => [l, []]));
  let hidden = null;
  let [tiny, narrow, shapes] = [0, 0, 0];
  if (x0 < x1) {
    const cell = Math.max(cellMm, Math.sqrt(((x1 - x0) * (y1 - y0)) / 4e6));
    const g = { cell, x0: x0 - cell * 2, y0: y0 - cell * 2, cols: Math.ceil((x1 - x0) / cell) + 4, rows: Math.ceil((y1 - y0) / cell) + 4 };
    const above = new Float32Array(g.cols * g.rows); // flatene i lagene over
    const owner = new Int16Array(g.cols * g.rows).fill(-1);
    for (let i = list.length - 1; i >= 0; i--) if (closed[i].length) {
      const all = coverage(closed[i], g);
      const own = cut ? all.map((v, k) => Math.max(0, v - above[k])) : all;
      const b = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
      const rings = isolines({ cols: g.cols, rows: g.rows, data: own, cellMm: cell, x0: g.x0, y0: g.y0, b }, 0.5, { padValue: 0 }).map((r) => simplify([...r, r[0]], cell * 0.3));
      const big = rings.filter((r) => r.length > 3 && area(r) >= minAreaMm2);
      tiny += rings.length - big.length;
      for (const region of regionsOf(big)) {
        shapes++;
        if ((2 * (area(region[0]) - region.slice(1).reduce((s, r) => s + area(r), 0))) / region.reduce((s, r) => s + length(r), 0) < narrowMm) narrow++;
        found.get(list[i]).push(region.map((r) => longSteps(r, 0.8, 0.12)));
      }
      for (let k = 0; k < all.length; k++) {
        if (all[k] > 0.5 && owner[k] < 0) owner[k] = list[i].layerIndex;
        above[k] = Math.max(above[k], all[k]);
      }
    }
    if (cut) hidden = (x, y, layer) => {
      const [c, r] = [Math.floor((x - g.x0) / cell), Math.floor((y - g.y0) / cell)];
      return c >= 0 && r >= 0 && c < g.cols && r < g.rows && owner[r * g.cols + c] > layer;
    };
  }
  const thin = withLines ? thinLines(open.filter((l) => l.polylines.length), { gapMm, minMm, hidden }) : { layers: [], removedMm: 0 };
  const groups = byThread(list).map((l) => ({
    name: l.name, color: l.color, shapes: found.get(l),
    lines: shortHops((thin.layers.find((q) => q.layerIndex === l.layerIndex && q.name === l.name)?.polylines ?? []).map((pl) => longSteps(pl))),
  })).filter((g) => g.shapes.length || g.lines.length);
  return { groups, stats: {
    shapes, tiny, narrow, removedMm: thin.removedMm,
    lines: groups.reduce((n, g) => n + g.lines.length, 0),
    threads: new Set(groups.map((g) => g.color)).size,
    crowded: crowdedCells(groups.map((g) => ({ polylines: g.lines }))),
  } };
}

/** Skriver filen: flater har bare fyll, linjer har bare strek. */
export function threadSVG(groups, paper, { title = 'Urtica OpenPlot', lineMm = 0.4 } = {}) {
  const n = (v) => String(+v.toFixed(2));
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const path = (pl) => {
    const closed = isClosedPath(pl);
    return `M${(closed ? pl.slice(0, -1) : pl).map((q) => `${n(q[0])} ${n(q[1])}`).join('L')}${closed ? 'Z' : ''}`;
  };
  const [w, h] = [n(paper.widthMm), n(paper.heightMm)];
  const out = ['<?xml version="1.0" encoding="UTF-8"?>',
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}">`,
    `<title>${esc(title)}</title>`];
  groups.forEach((g, i) => {
    const color = esc(g.color || '#000000');
    out.push(`<g id="lag${i + 1}" inkscape:groupmode="layer" inkscape:label="${esc(`${i + 1} ${g.name || 'Lag'}`)}">`);
    for (const rings of g.shapes) out.push(`<path style="fill:${color};fill-rule:evenodd;stroke:none" d="${rings.map(path).join('')}"/>`);
    for (const pl of g.lines) out.push(`<path style="fill:none;stroke:${color};stroke-width:${lineMm}" d="${path(pl)}"/>`);
    out.push('</g>');
  });
  return `${out.join('\n')}\n</svg>\n`;
}
