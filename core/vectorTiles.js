// core/vectorTiles.js
// Gjør vektorfliser (Mapbox Vector Tile) fra Overture Maps om til samme slags kartdata som de ferdige områdene har:
// { ways, names, trees, land }. Overture bygger på OpenStreetMap (ODbL). Tabellene følger tools/prep_map_data.py. DOM-fri.
// Flater som er delt mellom fliser, settes sammen igjen, så skjøtene ikke blir streker på kartet.

import { varintReader } from './pmtiles.js';
import { parseOverpassJson } from './osmData.js';

const utf8 = new TextDecoder('utf-8');

/** Feltene i en Protocol Buffers-melding: fn(nummer, verdi). Verdien er et tall eller en bit av bytes. */
function fields(bytes, fn) {
  const r = varintReader(bytes);
  while (r.pos < bytes.length) {
    const key = r.next();
    const type = key & 7;
    if (type === 0) fn(key >> 3, r.next());
    else if (type === 2) {
      const n = r.next();
      fn(key >> 3, bytes.subarray(r.pos, r.pos + n));
      r.pos += n;
    } else if (type === 5) r.pos += 4;
    else if (type === 1) r.pos += 8;
    else throw new Error('Ukjent format i kartflisen');
  }
}

function readValue(bytes) {
  let out = null;
  fields(bytes, (f, v) => {
    if (f === 1) out = utf8.decode(v);
    else if (f >= 4 && f <= 7) out = v;
  });
  return out;
}

/** Leser en flis: { lag: [{ type: 1 punkt, 2 linje, 3 flate, props, lines: [[[x, y], …]] }] }, med x og y i 0–1 over flisen. */
export function decodeTile(bytes, wantLayers, wantProps) {
  const out = {};
  fields(bytes, (f, layer) => {
    if (f !== 3) return;
    let name = '';
    let extent = 4096;
    const keys = [];
    const values = [];
    const feats = [];
    fields(layer, (g, v) => {
      if (g === 1) name = utf8.decode(v);
      else if (g === 2) feats.push(v);
      else if (g === 3) keys.push(utf8.decode(v));
      else if (g === 4) values.push(v);
      else if (g === 5) extent = v;
    });
    if (!wantLayers.includes(name)) return;
    out[name] = feats.map((raw) => {
      const feat = { type: 0, props: {}, lines: [] };
      fields(raw, (g, v) => {
        if (g === 3) feat.type = v;
        else if (g === 2) {
          const r = varintReader(v);
          while (r.pos < v.length) {
            const k = keys[r.next()];
            const val = r.next();
            if (wantProps.includes(k)) feat.props[k] = readValue(values[val]);
          }
        } else if (g === 4) feat.lines = readGeometry(v, extent);
      });
      return feat;
    });
  });
  return out;
}

function readGeometry(bytes, extent) {
  const r = varintReader(bytes);
  const step = () => {
    const n = r.next();
    return n % 2 ? -(n + 1) / 2 : n / 2;
  };
  const lines = [];
  let x = 0;
  let y = 0;
  let line = null;
  while (r.pos < bytes.length) {
    const cmd = r.next();
    const op = cmd & 7;
    if (op === 7) {
      if (line?.length) line.push(line[0]);
      continue;
    }
    for (let i = cmd >> 3; i > 0; i--) {
      x += step();
      y += step();
      if (op === 1) lines.push((line = []));
      line.push([x / extent, y / extent]);
    }
  }
  return lines;
}

// ---------------------------------------------------------------- geometri

/** Klipper en ring mot flisen (0–1). Kantene som følger fliskanten, blir med, og fjernes i dissolve(). */
function clipRing(ring) {
  let pts = ring.slice(0, -1);
  for (const [axis, limit, sign] of [[0, 0, 1], [0, 1, -1], [1, 0, 1], [1, 1, -1]]) {
    const inside = (p) => (p[axis] - limit) * sign >= 0;
    const next = [];
    pts.forEach((b, i) => {
      const a = pts[(i || pts.length) - 1];
      if (inside(a) !== inside(b)) {
        const t = (limit - a[axis]) / (b[axis] - a[axis]);
        const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        p[axis] = limit;
        next.push(p);
      }
      if (inside(b)) next.push(b);
    });
    pts = next;
  }
  return pts;
}

/** Klipper en linje mot flisen (0–1), så biten i naboflisen begynner nøyaktig der denne slutter. */
function clipLine(line) {
  const out = [];
  let cur = null;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    let t0 = 0;
    let t1 = 1;
    for (const axis of [0, 1]) {
      const d = b[axis] - a[axis];
      if (!d) {
        if (a[axis] < 0 || a[axis] > 1) t1 = -1;
        continue;
      }
      const [p, q] = [-a[axis] / d, (1 - a[axis]) / d];
      t0 = Math.max(t0, Math.min(p, q));
      t1 = Math.min(t1, Math.max(p, q));
    }
    if (t0 >= t1) {
      cur = null;
      continue;
    }
    const at = (t) => (t === 0 ? a : t === 1 ? b : [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    if (!cur || t0 > 0) out.push((cur = [at(t0)]));
    cur.push(at(t1));
    if (t1 < 1) cur = null;
  }
  return out;
}

const key = (p) => `${p[0]},${p[1]}`;

/** Skjøter biter som møtes i endene, til så lange linjer som mulig. Endene kan være litt forskjøvet (tol). */
function stitch(chains, tol) {
  const free = new Set(chains);
  const grid = new Map();
  const cell = (v) => Math.floor(v / tol);
  const put = (c, end) => {
    const p = end ? c[c.length - 1] : c[0];
    const k = `${cell(p[0])},${cell(p[1])}`;
    (grid.get(k) || grid.set(k, []).get(k)).push({ c, end, p });
  };
  for (const c of chains) {
    put(c, false);
    put(c, true);
  }
  const near = (p, self) => {
    let best = null;
    let bd = tol;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (const e of grid.get(`${cell(p[0]) + i},${cell(p[1]) + j}`) || []) {
          if (!free.has(e.c) || e.c === self) continue;
          const d = Math.hypot(e.p[0] - p[0], e.p[1] - p[1]);
          if (d < bd) [bd, best] = [d, e];
        }
    return best;
  };
  const out = [];
  for (const start of chains) {
    if (!free.delete(start)) continue;
    let line = start.slice();
    const closed = () => line.length > 3 && Math.hypot(line[0][0] - line[line.length - 1][0], line[0][1] - line[line.length - 1][1]) < tol;
    for (const forward of [true, false]) {
      while (!closed()) {
        const e = near(line[line.length - 1], null);
        if (!e) break;
        free.delete(e.c);
        const c = e.end ? e.c.slice().reverse() : e.c;
        line = line.concat(key(c[0]) === key(line[line.length - 1]) ? c.slice(1) : c);
      }
      if (forward) line.reverse();
    }
    if (closed()) line[line.length - 1] = line[0];
    out.push(line);
  }
  return out;
}

const insideRings = (rings, x, y) => {
  let c = false;
  for (const r of rings)
    r.forEach(([x1, y1], i) => {
      const [x0, y0] = r[(i || r.length) - 1];
      if (y1 > y !== y0 > y && x < ((x0 - x1) * (y - y1)) / (y0 - y1) + x1) c = !c;
    });
  return c;
};
const edgesOf = (ring) => ring.map((b, i) => [ring[(i || ring.length) - 1], b]);

/** Landet er delt i biter som overlapper litt langs rette snitt. Kantene som ligger inne i en annen bit, tas bort.
 * land: én liste med ringer per bit, i 0–1 over flisen. Gir kantene av alt landet samlet. */
export function landEdges(land) {
  const polys = land.map((rings) => {
    const own = rings.map(clipRing).filter((r) => r.length > 2);
    const all = own.flat();
    return { own, box: [0, 1].map((k) => [Math.min(...all.map((p) => p[k])), Math.max(...all.map((p) => p[k]))]), edges: own.flatMap(edgesOf) };
  }).filter((p) => p.own.length);
  const border = (a, b) => [0, 1].find((k) => a[k] === b[k] && (a[k] === 0 || a[k] === 1));
  const out = [];
  polys.forEach((poly, i) => {
    for (const [a, b] of poly.edges) {
      const near = polys.map((q, j) => ({ q, j })).filter(({ q, j }) => j !== i && [0, 1].every((k) => Math.max(a[k], b[k]) >= q.box[k][0] && Math.min(a[k], b[k]) <= q.box[k][1]));
      if (!near.length) {
        out.push([a, b]);
        continue;
      }
      const d = [b[0] - a[0], b[1] - a[1]];
      const side = border(a, b);
      const cuts = [0, 1];
      for (const { q } of near)
        for (const [c, e] of q.edges) {
          if (side !== undefined) {
            // Langs fliskanten deles det der den andre biten har hjørner
            if (c[side] === a[side]) cuts.push((c[1 - side] - a[1 - side]) / d[1 - side]);
            continue;
          }
          const f = [e[0] - c[0], e[1] - c[1]];
          const den = d[0] * f[1] - d[1] * f[0];
          if (!den) continue;
          const t = ((c[0] - a[0]) * f[1] - (c[1] - a[1]) * f[0]) / den;
          const u = ((c[0] - a[0]) * d[1] - (c[1] - a[1]) * d[0]) / den;
          if (t > 0 && t < 1 && u >= 0 && u <= 1) cuts.push(t);
        }
      const ts = cuts.filter((t) => t >= 0 && t <= 1).sort((x, y) => x - y);
      const at = (t) => (t === 0 ? a : t === 1 ? b : [a[0] + d[0] * t, a[1] + d[1] * t]);
      for (let k = 1; k < ts.length; k++) {
        if (ts[k] - ts[k - 1] < 1e-12) continue;
        const m = at((ts[k] + ts[k - 1]) / 2).slice();
        if (side !== undefined) m[side] += m[side] === 0 ? 1e-5 : -1e-5;
        if (!near.some(({ q, j }) => (side === undefined || j < i) && insideRings(q.own, m[0], m[1]))) out.push([at(ts[k - 1]), at(ts[k])]);
      }
    }
  });
  return out;
}

/** Setter sammen flater fra flere fliser: kanter langs en skjøt, og kanter to flater deler, tas bort.
 * parts: [{ tx, ty, ring }] eller [{ tx, ty, edges }] i 0–1 over flisen. Svaret er i flisenheter. */
export function dissolve(parts, [x0, y0, x1, y1], tol = 1 / 600) {
  const edges = new Map();
  for (const { tx, ty, ring, edges: own } of parts) {
    const put = ([x, y]) => [Math.round((tx + x) * 65536) / 65536, Math.round((ty + y) * 65536) / 65536];
    for (const [from, to] of own || edgesOf(clipRing(ring))) {
      const [a, b] = [put(from), put(to)];
      if (a[0] === b[0] && a[1] === b[1]) continue;
      if ([[0, x0, x1], [1, y0, y1]].some(([k, lo, hi]) => a[k] === b[k] && Number.isInteger(a[k]) && a[k] > lo && a[k] < hi)) continue;
      const k = key(a) < key(b) ? `${key(a)}|${key(b)}` : `${key(b)}|${key(a)}`;
      if (edges.has(k)) edges.delete(k);
      else edges.set(k, [a, b]);
    }
  }
  // Først nøyaktige skjøter, så de som er forskjøvet litt mellom flisene
  return stitch(stitch([...edges.values()], 1e-9), tol).filter((l) => l.length > 2);
}

// ---------------------------------------------------------------- fra Overture til OSM-merkelapper

const LAND = {
  forest: { landuse: 'forest' }, wood: { natural: 'wood' }, scrub: { natural: 'scrub' }, shrub: { natural: 'scrub' },
  heath: { natural: 'heath' }, wetland: { natural: 'wetland' }, grassland: { natural: 'grassland' }, fell: { natural: 'fell' },
  beach: { natural: 'beach' }, sand: { natural: 'sand' }, bare_rock: { natural: 'bare_rock' }, scree: { natural: 'scree' },
  shingle: { natural: 'scree' }, cliff: { natural: 'cliff' }, glacier: { natural: 'glacier' }, tree_row: { natural: 'tree_row' },
};
const USE = {
  farmland: { landuse: 'farmland' }, meadow: { landuse: 'meadow' }, grass: { landuse: 'grass' }, orchard: { landuse: 'orchard' },
  park: { leisure: 'park' }, golf_course: { leisure: 'golf_course' }, recreation_ground: { landuse: 'recreation_ground' },
};
const ROADS = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street', 'service', 'track', 'path', 'footway', 'cycleway', 'steps', 'pedestrian', 'bridleway']);
const NOT_WATER = new Set(['swimming_pool', 'fairway', 'fish_pass', 'reflecting_pool', 'spring', 'shoal']);

function tagsFor(layer, { class: c, subtype: s, subclass }) {
  if (layer === 'land') return LAND[c];
  if (layer === 'land_use') return USE[c];
  if (layer === 'water') return s === 'ocean' || s === 'physical' || NOT_WATER.has(c) ? null : { water: true, cls: c };
  if (layer === 'infrastructure') return ['pier', 'quay'].includes(c) ? { man_made: 'pier' } : ['breakwater', 'groyne'].includes(c) ? { man_made: 'breakwater' } : null;
  if (layer === 'building') return { building: 'yes' };
  if (layer !== 'segment') return null;
  if (s === 'rail') return ['standard_gauge', 'narrow_gauge', 'tram', 'subway', 'light_rail', 'unknown'].includes(c) ? { railway: c === 'standard_gauge' || c === 'unknown' ? 'rail' : c } : null;
  return s === 'road' && ROADS.has(c) && !['sidewalk', 'crosswalk', 'parking_aisle'].includes(subclass) ? { highway: c } : null;
}

/** Navn på kartet: [type, viktighet] eller null. Kortere enn for de ferdige områdene, som er valgt med mer omhu. */
function nameKind(layer, { class: c, subtype: s }) {
  if (layer === 'division') return s === 'locality' ? ['town', c === 'hamlet' ? 2 : 1] : s === 'macrohood' ? ['town', 2] : s === 'neighborhood' ? ['town', 3] : null;
  if (layer === 'water') return ['bay', 'fjord', 'strait', 'sound', 'lake', 'reservoir'].includes(c) ? ['water', 2] : ['river', 'canal', 'pond', 'water', 'stream', 'waterfall'].includes(c) ? ['water', 3] : null;
  if (layer === 'land') return ['island', 'archipelago', 'peak', 'volcano', 'islet', 'hill', 'forest', 'wood', 'heath', 'beach', 'sand', 'valley', 'glacier', 'cliff', 'ridge', 'plateau'].includes(c) ? ['nature', 2] : ['rock', 'wetland', 'scrub'].includes(c) ? ['nature', 3] : null;
  if (layer === 'land_use') return ['nature_reserve', 'national_park', 'park', 'marina'].includes(c) ? ['sight', 2] : null;
  if (layer === 'infrastructure') return ['viewpoint', 'lighthouse', 'observation', 'airport'].includes(c) ? ['sight', 2] : null;
  return null;
}

export const LAYERS = { base: ['land', 'land_use', 'water', 'infrastructure'], transportation: ['segment'], buildings: ['building'], divisions: ['division'] };
export const PROPS = ['id', 'class', 'subtype', 'subclass', '@name'];

const MAIN_ROADS = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary']);
/** De grovere flisene mangler korte biter av veiene. Hull i hovedveiene opp til så mange meter tettes. */
const ROAD_GAP_M = 130;

export const decodeTheme = (theme, bytes) => decodeTile(bytes, LAYERS[theme], PROPS);

/** Flisene [{ theme, z, x, y, layers }] (layers fra decodeTheme) blir til kartdata. frame: [sør, vest, nord, øst].
 * mainRoads: flisene er for grove til småveiene, så bare hovedveiene og jernbanen tas med. */
export function tilesToMapData(tiles, frame, { mainRoads = false } = {}) {
  const toLatLon = (z) => ([x, y]) => [(Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / 2 ** z))) * 180) / Math.PI, (x / 2 ** z) * 360 - 180];
  const areas = new Map();
  const lines = [];
  const names = new Map();
  const trees = [];
  const ground = [];
  let baseBox = null;
  let baseZ = 0;
  const boxes = {};
  for (const t of tiles) {
    const b = (boxes[t.theme] ||= [Infinity, Infinity, -Infinity, -Infinity]);
    b[0] = Math.min(b[0], t.x);
    b[1] = Math.min(b[1], t.y);
    b[2] = Math.max(b[2], t.x + 1);
    b[3] = Math.max(b[3], t.y + 1);
    if (t.theme === 'base') [baseBox, baseZ] = [b, t.z];
  }
  const roads = new Map();
  for (const { theme, z, x: tx, y: ty, layers } of tiles) {
    if (!layers) continue;
    const land = [];
    const ll = toLatLon(z);
    const at = (p) => ll([tx + p[0], ty + p[1]]);
    for (const [layer, feats] of Object.entries(layers)) {
      for (const f of feats) {
        const p = f.props;
        // «land/land» er hele landet. Øyer med navn ligger der i tillegg, og må ikke telles to ganger
        if (layer === 'land' && p.subtype === 'land' && p.class === 'land' && f.type === 3) {
          land.push(f.lines.filter((ring) => ring.length > 3));
        }
        if (layer === 'land' && p.class === 'tree' && f.type === 1) {
          for (const [q] of f.lines) if (q[0] >= 0 && q[0] < 1 && q[1] >= 0 && q[1] < 1) trees.push(...at(q));
        }
        const name = String(p['@name'] || '').trim();
        const kind = name && name.length <= 40 && nameKind(layer, p);
        if (kind) {
          // Midten av den største biten av stedet, regnet innenfor flisen
          const pts = f.lines.reduce((a, l) => (l.length > a.length ? l : a), []);
          const inside = pts.filter((q) => q[0] >= 0 && q[0] <= 1 && q[1] >= 0 && q[1] <= 1);
          if (inside.length) {
            const mid = f.type === 2 ? inside[inside.length >> 1] : inside.reduce((s, q) => [s[0] + q[0] / inside.length, s[1] + q[1] / inside.length], [0, 0]);
            const old = names.get(name.toLowerCase());
            if (!old || old.rank > kind[1] || (old.rank === kind[1] && old.size < inside.length)) names.set(name.toLowerCase(), { size: inside.length, rank: kind[1], out: [...at(mid), name, ...kind] });
          }
        }
        const tags = tagsFor(layer, p);
        if (!tags || f.type === 1) continue;
        if (mainRoads && layer === 'segment') {
          if (tags.highway && !MAIN_ROADS.has(tags.highway)) continue;
          const k = `${tags.highway || tags.railway}|${z}`;
          const r = roads.get(k) || roads.set(k, { tags, z, lines: [] }).get(k);
          r.lines.push(...f.lines.flatMap(clipLine).map((l) => l.map((q) => [tx + q[0], ty + q[1]])));
          continue;
        }
        const props = tags.water ? (f.type === 3 ? { natural: 'water' } : { waterway: tags.cls || 'stream' }) : { ...tags };
        if (name) props.name = name;
        if (f.type === 2) for (const l of f.lines.flatMap(clipLine)) lines.push({ props, l: l.map(at) });
        else {
          const k = `${theme}|${layer}|${p.id}`;
          const a = areas.get(k) || areas.set(k, { props, theme, z, parts: [] }).get(k);
          for (const ring of f.lines) if (ring.length > 3) a.parts.push({ tx, ty, ring });
        }
      }
    }
    if (land.length) ground.push({ tx, ty, edges: landEdges(land) });
  }
  for (const { tags, z, lines: bits } of roads.values()) {
    const tileM = (40075017 * Math.cos((((frame[0] + frame[2]) / 2) * Math.PI) / 180)) / 2 ** z;
    for (const l of stitch(stitch(bits, 1e-9), ROAD_GAP_M / tileM)) lines.push({ props: tags, l: l.map(toLatLon(z)) });
  }
  const way = (tags, l) => ({ type: 'way', tags, g: l.flat() });
  const elements = lines.map(({ props, l }) => way(props, l));
  const shut = (l) => (key(l[0]) === key(l[l.length - 1]) ? l : [...l, l[0]]);
  for (const { props, theme, z, parts } of areas.values()) {
    const rings = dissolve(parts, boxes[theme]).map((l) => shut(l).map(toLatLon(z)));
    for (const r of rings) elements.push(way(props, r));
  }
  // Kysten: kanten av landflatene, uten kanten av utsnittet
  let land = null;
  if (baseBox) {
    const [x0, y0, x1, y1] = baseBox;
    const ll = toLatLon(baseZ);
    const rings = dissolve(ground, baseBox).map(shut);
    const [north, west] = ll([x0, y0]);
    const [south, east] = ll([x1, y1]);
    if (rings.length) land = { frame: [south, west, north, east], rings: rings.map((r) => r.map(ll)) };
    const onEdge = (a, b) => [[0, x0], [0, x1], [1, y0], [1, y1]].some(([i, v]) => a[i] === v && b[i] === v);
    for (const r of rings) {
      const bits = [];
      let cur = null;
      for (let i = 1; i < r.length; i++) {
        if (onEdge(r[i - 1], r[i])) cur = null;
        else if (cur) cur.push(r[i]);
        else bits.push((cur = [r[i - 1], r[i]]));
      }
      for (const l of bits) elements.push(way({ natural: 'coastline' }, l.map(ll)));
    }
  }
  const seen = ([la, lo]) => !frame || (la >= frame[0] && la <= frame[2] && lo >= frame[1] && lo <= frame[3]);
  return {
    ways: parseOverpassJson({ elements }).ways,
    names: [...names.values()].map((n) => n.out).filter(seen).sort((a, b) => a[4] - b[4] || a[2].localeCompare(b[2])),
    trees,
    land,
  };
}
