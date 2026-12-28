// core/mapAreas.js
// Kartet som låst grunnlag: deler kartutsnittet i områder (hav, innsjøer, skog, bygninger …) som kan fylles
// med hva som helst. Områdene kommer rett fra kartdataene og endres aldri av det som legges i dem. DOM-fri.
//
// Hvert punkt hører til nøyaktig ett område: det øverste i AREAS. Streker deles nøyaktig der de krysser en
// områdegrense. Hver flate har sin egen partall/oddetall-teller, så flater som ligger oppå hverandre ikke
// opphever hverandre, mens hull (øyer i innsjøer, lysninger i skogen) blir åpne.

import { isolines, polygonArea } from './marchingSquares.js';
import { distanceInside } from './fillEngine.js';
import { clipPolyline } from './clipper.js';

/** Områdene i den rekkefølgen de dekker hverandre, øverst først. */
export const AREAS = ['building', 'road', 'lake', 'sea', 'sand', 'marsh', 'field', 'scrub', 'forest', 'open', 'land'];
/** Områdene som kan fylles (veiene er bare åpne striper). */
export const FILL_AREAS = ['sea', 'lake', 'forest', 'field', 'open', 'marsh', 'sand', 'building', 'land'];
export const AREA_LABELS = {
  sea: 'Hav',
  lake: 'Innsjøer og dammer',
  forest: 'Skog og kratt',
  field: 'Åker',
  open: 'Eng, hei og park',
  marsh: 'Myr',
  sand: 'Sand og stein',
  building: 'Bygninger',
  land: 'Resten av landet',
};
/** Steder en annen tegning kan legges: ett område, eller flere samlet. */
export const PLACE_AREAS = {
  sea: ['sea'],
  water: ['sea', 'lake'],
  dry: ['building', 'road', 'sand', 'marsh', 'field', 'forest', 'open', 'land'],
  lake: ['lake'],
  forest: ['forest'],
  field: ['field'],
  open: ['open'],
  marsh: ['marsh'],
  sand: ['sand'],
  building: ['building'],
  land: ['land'],
};
export const PLACE_LABELS = { ...AREA_LABELS, water: 'Alt vann', dry: 'Alt land' };

/** Området et lag i lagstabelen er lagt i («map:sea»), eller null. */
export const mapPlaceOf = (shapeArea) => {
  const m = /^map:(\w+)$/.exec(shapeArea || '');
  return m && Object.hasOwn(PLACE_AREAS, m[1]) ? m[1] : null;
};

const COVER = { forest: 'forest', scrub: 'forest', field: 'field', meadow: 'open', heath: 'open', park: 'open', marsh: 'marsh', sand: 'sand', rock: 'sand' };
// Marktypen fra opplastede kartfiler, som ikke har naturtype
const LAND = { forest: 'forest', scrub: 'scrub', open: 'open', marsh: 'marsh', rock: 'sand' };
const ROADS = { main: ['motorway', 'primary', 'railway'], streets: ['motorway', 'primary', 'railway', 'residential'], all: ['motorway', 'primary', 'railway', 'residential', 'track', 'path'] };
const COVER_AREAS = new Set([...Object.values(COVER), 'scrub']);
const CELL = 1.5;

const inRing = (ring, x, y) => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

/**
 * Samler ringene i kartdataene til flater: en ring som følger rett etter en annen av samme slag og ligger
 * inni den, er et hull (slik er kartdataene skrevet).
 */
export function groupRings(rings) {
  const out = [];
  let last = null;
  for (const r of rings) {
    if (last && r.kind === last.kind && r.cover === last.cover && r.name === last.name && inRing(last.rings[0], r.pl[0][0], r.pl[0][1])) last.rings.push(r.pl);
    else out.push((last = { kind: r.kind, cover: r.cover, name: r.name, rings: [r.pl] }));
  }
  return out;
}

/**
 * o: { roads: 'none'|'main'|'streets'|'all', roadMm, minBuildingMm, minAreaMm2 (mindre naturflater hører til landet rundt),
 *      scrubApart (kratt er et eget område, ikke en del av skogen) }
 * Returnerer { has(area), clip(polylines, areas), at(x, y), depth(areas, cell) }.
 */
export function buildMapAreas(map, b, { roads = 'none', roadMm = 0.8, minBuildingMm = 0, minAreaMm2 = 0, scrubApart = false } = {}) {
  const polys = []; // området hver flate hører til
  const edges = []; // [x0, y0, x1, y1, flate]
  const x1 = b.x + b.w, y1 = b.y + b.h;
  const add = (cls, rings) => {
    let near = false;
    const id = polys.length;
    const from = edges.length;
    for (const r of rings)
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const p = r[j], q = r[i];
        if ((p[0] === q[0] && p[1] === q[1]) || Math.max(p[1], q[1]) < b.y - 1 || Math.min(p[1], q[1]) > y1 + 1) continue;
        // Kanter til venstre for arket kan verken krysses eller telles (strålen går mot høyre)
        if (Math.max(p[0], q[0]) < b.x - 1) continue;
        near = true;
        edges.push([p[0], p[1], q[0], q[1], id]);
      }
    if (near) polys.push(cls);
    else edges.length = from;
  };

  // Land og hav: landflatene i kartdataene, ellers nullinjen i høydedataene
  let seaKnown = false;
  const land = map.projectLand?.();
  if (land) {
    seaKnown = true;
    add('ground', land.rings);
    add('frame', [land.frame]);
  } else if (map.elevation) {
    const res = Math.max(0.4, Math.max(b.w, b.h) / 500), m = 3;
    const cols = Math.ceil(b.w / res) + 2 * m, rows = Math.ceil(b.h / res) + 2 * m;
    const grid = { cols, rows, cellMm: res, x0: b.x - m * res, y0: b.y - m * res, data: new Float32Array(cols * rows) };
    let wet = false;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const e = map.elevation(...map.view.unproject(grid.x0 + (i + 0.5) * res, grid.y0 + (j + 0.5) * res));
        grid.data[j * cols + i] = Number.isFinite(e) ? e : 1;
        if (e <= 0) wet = true;
      }
    if (wet) {
      seaKnown = true;
      add('ground', isolines(grid, 0, { padValue: -1 }).filter((r) => r.length > 3));
    }
  }

  const coverOf = (w) => (scrubApart && (w.cover || w.land) === 'scrub' ? 'scrub' : COVER[w.cover] || LAND[w.land] || (w.kind === 'park' ? 'open' : null));
  const surfaces = [];
  for (const w of map.ways) {
    if (!w.closed || w.coords.length < 4) continue;
    const cls = w.kind === 'building' ? 'building' : w.kind === 'water' ? 'lake' : w.kind === 'nature' || w.kind === 'park' || w.kind === 'other' ? coverOf(w) : null;
    if (cls) surfaces.push({ kind: cls, cover: w.cover, name: w.name, pl: w.coords.map(([lat, lon]) => map.view.project(lat, lon)) });
  }
  for (const g of groupRings(surfaces)) {
    if (g.kind === 'building' && minBuildingMm > 0) {
      const xs = g.rings[0].map((p) => p[0]), ys = g.rings[0].map((p) => p[1]);
      if (Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) < minBuildingMm) continue;
    }
    if (minAreaMm2 > 0 && COVER_AREAS.has(g.kind) && Math.abs(polygonArea(g.rings[0])) < minAreaMm2) continue;
    add(g.kind, g.rings);
  }

  // Veier som åpne striper: ett rektangel per vegbit, og en liten åttekant i hver knekk
  if (ROADS[roads] && roadMm > 0) {
    const r = roadMm / 2;
    for (const pl of map.project(ROADS[roads]))
      for (let i = 0; i < pl.length; i++) {
        const [x, y] = pl[i];
        if (x < b.x - 40 || x > x1 + 40 || y < b.y - 40 || y > y1 + 40) continue;
        if (i) {
          const [px, py] = pl[i - 1], L = Math.hypot(x - px, y - py);
          if (L > 1e-6) {
            const nx = (-(y - py) / L) * r, ny = ((x - px) / L) * r;
            add('road', [[[px + nx, py + ny], [x + nx, y + ny], [x - nx, y - ny], [px - nx, py - ny]]]);
          }
        }
        add('road', [Array.from({ length: 8 }, (_, k) => [x + r * Math.cos(((k + 0.4) * Math.PI) / 4), y + r * Math.sin(((k + 0.4) * Math.PI) / 4)])]);
      }
  }

  // Kantene i ruter (for kryssinger) og i rader (for startpunktet)
  const cols = Math.ceil((b.w + 4) / CELL) + 1, rows = Math.ceil((b.h + 4) / CELL) + 1;
  const ox = b.x - 2, oy = b.y - 2;
  const cx = (x) => Math.max(0, Math.min(cols - 1, Math.floor((x - ox) / CELL)));
  const cy = (y) => Math.max(0, Math.min(rows - 1, Math.floor((y - oy) / CELL)));
  const cells = new Map();
  const byRow = Array.from({ length: rows }, () => []);
  edges.forEach((e, k) => {
    const ax = Math.min(e[0], e[2]), bx = Math.max(e[0], e[2]), ay = Math.min(e[1], e[3]), by = Math.max(e[1], e[3]);
    const j0 = cy(ay), j1 = cy(by);
    for (let j = j0; j <= j1; j++) byRow[j].push(k);
    if (ax > x1 + 2 || ay > y1 + 2 || by < oy) return;
    // Lange kanter legges bare i rutene de faktisk går gjennom
    const n = Math.max(1, Math.ceil(Math.max(bx - ax, by - ay) / CELL));
    let was = -1;
    const put = (i, j) => {
      const c = j * cols + i;
      const l = cells.get(c);
      if (!l) cells.set(c, [k]);
      else if (l[l.length - 1] !== k) l.push(k);
    };
    for (let s = 0; s < n; s++) {
      const p = [e[0] + ((e[2] - e[0]) * s) / n, e[1] + ((e[3] - e[1]) * s) / n], q = [e[0] + ((e[2] - e[0]) * (s + 1)) / n, e[1] + ((e[3] - e[1]) * (s + 1)) / n];
      const i0 = cx(Math.min(p[0], q[0])), i1 = cx(Math.max(p[0], q[0])), a0 = cy(Math.min(p[1], q[1])), a1 = cy(Math.max(p[1], q[1]));
      const same = a0 * cols + i0;
      if (i0 === i1 && a0 === a1 && same === was) continue;
      was = i0 === i1 && a0 === a1 ? same : -1;
      for (let j = a0; j <= a1; j++) for (let i = i0; i <= i1; i++) put(i, j);
    }
  });

  const odd = new Uint8Array(polys.length);
  const count = Object.fromEntries([...AREAS, 'ground', 'frame'].map((k) => [k, 0]));
  let touched = [], here = null, hops = 0;
  const flip = (id) => {
    odd[id] ^= 1;
    count[polys[id]] += odd[id] ? 1 : -1;
    touched.push(id);
  };
  const reset = () => {
    here = null;
    for (const id of touched) odd[id] = 0;
    touched = [];
    for (const k in count) count[k] = 0;
  };
  const hasFrame = !!land;
  const area = () => {
    if (count.building) return 'building';
    if (count.road) return 'road';
    if (count.lake) return 'lake';
    if (seaKnown && !count.ground) return !hasFrame || count.frame ? 'sea' : null; // utenfor kartdataene vet vi ikke
    for (const k of ['sand', 'marsh', 'field', 'scrub', 'forest', 'open']) if (count[k]) return k;
    return 'land';
  };
  // Neste startpunkt ligger som regel tett ved forrige: da holder det å se hva som krysses på veien dit.
  // Av og til telles alt på nytt, så en avrundingsfeil aldri følger med videre.
  const start = (x, y) => {
    if (here && hops++ < 200 && Math.abs(x - here[0]) < 6 && Math.abs(y - here[1]) < 6) {
      for (const [, id] of crossings(here, [x, y])) flip(id);
      return;
    }
    hops = 0;
    reset();
    for (const k of byRow[cy(y)]) {
      const e = edges[k];
      if (e[1] > y !== e[3] > y && x < ((e[2] - e[0]) * (y - e[1])) / (e[3] - e[1]) + e[0]) flip(e[4]);
    }
  };
  const sheet = { x: b.x - 1, y: b.y - 1, w: b.w + 2, h: b.h + 2 };
  const seen = new Uint32Array(edges.length);
  let stamp = 0;

  /** Alle grensene biten fra p til q krysser: [andel langs biten, flate]. */
  const crossings = (p, q) => {
    stamp++;
    const hits = [];
    const dx = q[0] - p[0], dy = q[1] - p[1];
    for (let j = cy(Math.min(p[1], q[1])), j1 = cy(Math.max(p[1], q[1])); j <= j1; j++)
      for (let i = cx(Math.min(p[0], q[0])), i1 = cx(Math.max(p[0], q[0])); i <= i1; i++) {
        const l = cells.get(j * cols + i);
        if (l) for (const k of l) {
          if (seen[k] === stamp) continue;
          seen[k] = stamp;
          const e = edges[k];
          const ex = e[2] - e[0], ey = e[3] - e[1];
          const sp = ex * (p[1] - e[1]) - ey * (p[0] - e[0]), sq = ex * (q[1] - e[1]) - ey * (q[0] - e[0]);
          if (sp > 0 === sq > 0) continue;
          const sa = dx * (e[1] - p[1]) - dy * (e[0] - p[0]), sb = dx * (e[3] - p[1]) - dy * (e[2] - p[0]);
          if (sa > 0 === sb > 0) continue;
          hits.push([sp / (sp - sq), e[4]]);
        }
      }
    return hits.length > 1 ? hits.sort((u, v) => u[0] - v[0]) : hits;
  };

  /** Deler strekene ved områdegrensene, og beholder bitene som ligger i de valgte områdene. */
  const clip = (polylines, areas, { minMm = 0.15 } = {}) => {
    const want = new Set(areas);
    const out = [];
    for (const pl of polylines.flatMap((l) => clipPolyline(l, sheet))) {
      if (!pl.length) continue;
      start(pl[0][0], pl[0][1]);
      let cur = want.has(area()) ? [pl[0]] : null;
      let len = 0;
      const end = () => {
        if (cur && cur.length > 1 && len >= minMm) out.push(cur);
        cur = null;
        len = 0;
      };
      const push = (pt) => {
        const l = cur[cur.length - 1];
        len += Math.hypot(pt[0] - l[0], pt[1] - l[1]);
        cur.push(pt);
      };
      for (let i = 1; i < pl.length; i++) {
        const p = pl[i - 1], q = pl[i];
        const n = Math.max(1, Math.ceil(Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])) / 3));
        let a = p;
        for (let s = 1; s <= n; s++) {
          const c = s === n ? q : [p[0] + ((q[0] - p[0]) * s) / n, p[1] + ((q[1] - p[1]) * s) / n];
          for (const [t, id] of crossings(a, c)) {
            flip(id);
            const on = want.has(area());
            if (on === !!cur) continue;
            const at = [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
            if (cur) {
              push(at);
              end();
            } else cur = [at];
          }
          a = c;
        }
        if (cur) push([q[0], q[1]]);
      }
      end();
      here = pl[pl.length - 1];
    }
    reset();
    return out;
  };

  /** Avstanden (mm) inn fra kanten av områdene, på et rutenett. */
  const depth = (areas, cell) => {
    const m = 2, W = Math.ceil(b.w / cell) + 2 * m, H = Math.ceil(b.h / cell) + 2 * m;
    const x0 = b.x - m * cell, y0 = b.y - m * cell;
    // Kanten av arket er ingen områdegrense: der fortsetter området
    const inside = new Uint8Array(W * H);
    for (let j = 0; j < H; j++) {
      const y = y0 + (j + 0.5) * cell;
      for (const l of clip([[[b.x - 1, y], [x1 + 1, y]]], areas, { minMm: 0 })) {
        const i0 = Math.max(0, Math.ceil((l[0][0] - x0) / cell - 0.5)), i1 = Math.min(W - 1, Math.floor((l[l.length - 1][0] - x0) / cell - 0.5));
        for (let i = i0; i <= i1; i++) inside[j * W + i] = 1;
      }
    }
    return { cols: W, rows: H, data: distanceInside(inside, W, H, cell), cellMm: cell, x0, y0 };
  };

  return {
    has: (k) => polys.includes(k) || (k === 'sea' && seaKnown) || k === 'land',
    at: (x, y) => {
      start(x, y);
      here = [x, y];
      return area();
    },
    clip,
    depth,
  };
}

const cache = new WeakMap();
/** Som buildMapAreas, men regner bare ut hver inndeling én gang per tegning. */
export function mapAreasOf(map, b, opts = {}) {
  if (!cache.has(map)) cache.set(map, new Map());
  const seen = cache.get(map);
  const key = JSON.stringify([b.x, b.y, b.w, b.h, opts]);
  if (!seen.has(key)) seen.set(key, buildMapAreas(map, b, opts));
  return seen.get(key);
}

/** Beholder bare det av strekene som ligger minst gapMm inn fra kanten av området (grid fra depth). */
export function keepInside(polylines, grid, gapMm) {
  const d = (x, y) => {
    const i = Math.floor((x - grid.x0) / grid.cellMm), j = Math.floor((y - grid.y0) / grid.cellMm);
    return i < 0 || j < 0 || i >= grid.cols || j >= grid.rows ? 0 : grid.data[j * grid.cols + i];
  };
  const out = [];
  for (const pl of polylines) {
    let cur = [];
    const end = () => {
      if (cur.length > 1) out.push(cur);
      cur = [];
    };
    const put = (p) => (d(p[0], p[1]) >= gapMm ? cur.push(p) : end());
    put(pl[0]);
    for (let i = 1; i < pl.length; i++) {
      const p = pl[i - 1], q = pl[i];
      const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / grid.cellMm));
      for (let s = 1; s <= n; s++) put(s === n ? q : [p[0] + ((q[0] - p[0]) * s) / n, p[1] + ((q[1] - p[1]) * s) / n]);
    }
    end();
  }
  return out;
}
