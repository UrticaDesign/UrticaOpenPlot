// core/gisImport.js
// Leser kartlag fra QGIS og kartverkene: GeoPackage, GeoJSON (også i UTM), Shapefile (.shp med .dbf og .prj,
// eller samlet i en zip) og høydemodeller (GeoTIFF og .asc). Alt gjøres om til lengde- og breddegrad (WGS84).
// Formatene er lest etter de åpne beskrivelsene: GeoPackage (OGC 12-128), GeoJSON (RFC 7946),
// ESRI Shapefile Technical Description (1998), GeoTIFF (OGC 19-008) og TIFF 6.0. DOM-fri.

import { classifyTags, landClass, parseMapFile } from './osmData.js';
import { crsFromEpsg, crsFromWkt } from './crs.js';
import { openSqlite } from './sqliteReader.js';
import { lonLatToPixel } from './geoProjection.js';

const WGS84 = crsFromEpsg(4326);
const ext = (name) => (/\.([^./\\]+)$/.exec(name)?.[1] || '').toLowerCase();
const stem = (name) => name.replace(/^.*[\\/]/, '').replace(/\.[^.]+$/, '');
const utf8 = new TextDecoder('utf-8');
const NO_CRS = 'Filen mangler koordinatsystem. Ta med .prj-filen, eller eksporter laget fra QGIS som GeoPackage.';
const BAD_CRS = 'Koordinatsystemet i filen støttes ikke. Eksporter laget fra QGIS med EPSG:4326 (WGS 84) eller UTM (EPSG:25832 eller 25833).';
/** Største bredde og høyde på høydemodellen etter innlesing. Finere enn dette synes ikke på arket. */
const DEM_MAX = 900;

// ---------------------------------------------------------------- zip

async function inflate(bytes, format) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream(format));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Filene i en zip: [{ name, bytes }]. Bare filer som keep(navn) godtar, pakkes ut. */
export async function unzip(bytes, keep = () => true) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = bytes.length - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error('Zip-filen er skadet.');
  const out = [];
  let p = v.getUint32(end + 16, true);
  for (let i = v.getUint16(end + 10, true); i > 0 && v.getUint32(p, true) === 0x02014b50; i--) {
    const method = v.getUint16(p + 10, true);
    const size = v.getUint32(p + 20, true);
    const nameLen = v.getUint16(p + 28, true);
    const name = utf8.decode(bytes.subarray(p + 46, p + 46 + nameLen));
    const at = v.getUint32(p + 42, true);
    p += 46 + nameLen + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    if (name.endsWith('/') || /(^|\/)(__MACOSX\/|\._)/.test(name) || !keep(name)) continue;
    const start = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true);
    const data = bytes.subarray(start, start + size);
    if (method === 0) out.push({ name, bytes: data });
    else if (method === 8) out.push({ name, bytes: await inflate(data, 'deflate-raw') });
  }
  return out;
}

// ---------------------------------------------------------------- geometri

/** Buen gjennom tre punkter som korte rette biter (buer finnes i noen offentlige kartdata). */
function arcPoints(a, b, c) {
  const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
  const sq = (p) => p[0] ** 2 + p[1] ** 2;
  const full = a[0] === c[0] && a[1] === c[1];
  if (!full && Math.abs(d) < 1e-12) return [b, c];
  const cx = full ? (a[0] + b[0]) / 2 : (sq(a) * (b[1] - c[1]) + sq(b) * (c[1] - a[1]) + sq(c) * (a[1] - b[1])) / d;
  const cy = full ? (a[1] + b[1]) / 2 : (sq(a) * (c[0] - b[0]) + sq(b) * (a[0] - c[0]) + sq(c) * (b[0] - a[0])) / d;
  const r = Math.hypot(a[0] - cx, a[1] - cy);
  const ang = (p) => Math.atan2(p[1] - cy, p[0] - cx);
  const turn = (x) => ((x % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  const a0 = ang(a);
  let sweep = full ? 2 * Math.PI : turn(ang(c) - a0);
  if (!full && turn(ang(b) - a0) > sweep) sweep -= 2 * Math.PI;
  const n = Math.max(2, Math.ceil(Math.abs(sweep) / (Math.PI / 32)));
  const out = [];
  for (let i = 1; i < n; i++) out.push([cx + r * Math.cos(a0 + (sweep * i) / n), cy + r * Math.sin(a0 + (sweep * i) / n)]);
  out.push(c);
  return out;
}

/** WKB til { lines: [[x, y]…], points: [[x, y]…] }. Flater gir én linje per ring. */
export function parseWkb(bytes, offset = 0) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const lines = [];
  const points = [];
  let p = offset;
  const read = (depth = 0) => {
    if (depth > 20) throw new Error('Ugyldig geometri i filen.');
    const le = v.getUint8(p++) === 1;
    const u32 = () => ((p += 4), v.getUint32(p - 4, le));
    let type = u32();
    let dims = 2;
    if (type & 0x80000000) dims++;
    if (type & 0x40000000) dims++;
    if (type & 0x20000000) p += 4;
    type &= 0x0fffffff;
    const extra = Math.floor(type / 1000);
    if (extra) dims = extra === 3 ? 4 : 3;
    type %= 1000;
    const coords = () => {
      const n = u32();
      if (n * dims * 8 > bytes.length - p) throw new Error('Ugyldig geometri i filen.');
      const out = new Array(n);
      for (let i = 0; i < n; i++, p += dims * 8) out[i] = [v.getFloat64(p, le), v.getFloat64(p + 8, le)];
      return out;
    };
    if (type === 1) {
      const pt = [v.getFloat64(p, le), v.getFloat64(p + 8, le)];
      p += dims * 8;
      if (pt.every(Number.isFinite)) points.push(pt);
    } else if (type === 2) lines.push(coords());
    else if (type === 3 || type === 17) for (let n = u32(); n > 0; n--) lines.push(coords());
    else if (type === 8) {
      const c = coords();
      const out = c.slice(0, 1);
      for (let i = 2; i < c.length; i += 2) out.push(...arcPoints(c[i - 2], c[i - 1], c[i]));
      lines.push(out);
    } else if (type === 9) {
      // Sammensatt kurve: delene henger sammen ende mot ende
      const first = lines.length;
      for (let n = u32(); n > 0; n--) read(depth + 1);
      const parts = lines.splice(first);
      if (parts.length) lines.push(parts.reduce((a, b) => a.concat(b.slice(1))));
    } else if ([4, 5, 6, 7, 10, 11, 12, 15, 16].includes(type)) for (let n = u32(); n > 0; n--) read(depth + 1);
    else throw new Error('Ugyldig geometri i filen.');
  };
  read();
  return { lines, points };
}

// ---------------------------------------------------------------- egenskaper

/** «other_tags» fra OSM-filer åpnet i QGIS: "nøkkel"=>"verdi","nøkkel"=>"verdi" */
function withOtherTags(tags) {
  if (typeof tags.other_tags !== 'string') return tags;
  const out = { ...tags };
  if (tags.other_tags[0] === '{') {
    try {
      return { ...JSON.parse(tags.other_tags), ...out };
    } catch {
      return out;
    }
  }
  for (const m of tags.other_tags.matchAll(/"([^"]*)"=>"([^"]*)"/g)) out[m[1]] ??= m[2];
  return out;
}

// Ord i lagnavn og objekttyper (FKB, N50, GeoDanmark, Geofabrik) → hva det er på kartet. Først treff gjelder.
const NAME_KINDS = [
  [/kystkontur|kystlinje|coastline|\bkyst/, 'coastline'],
  [/naturvern|verneomr|naturreservat|nasjonalpark|nationalpark|landskapsvern|fredning|fredede|protected|nature_reserve/, 'protected'],
  [/bygning|building|bebyg/, 'building'],
  [/jernbane|railway|\btrikk|\bbane/, 'railway'],
  [/motorv[ea][gijy]|motorway/, 'motorway'],
  [/riksv|fylkesv|europav|hovedv|landevej|primary|secondary|trunk/, 'primary'],
  [/\bsti(er|en|ene)?\b|traktorv|gangv|footway|\bpaths?\b|cycleway|\btrack/, 'path'],
  [/elv|bekk|vandløb|vandloeb|waterway|river|stream|\bå\b|\bå_?midt/, 'waterway'],
  [/innsj|havflate|vannflate|\bvann\b|\bsø\b|\bsøer\b|\bsoe|\btjern|\blakes?\b|\bwater/, 'water'],
  [/\bveg|\bvei|\bvej|vegsenterlinje|veglenke|vejmidte|road|\bgate|street|highway/, 'residential'],
  [/skog|skov|forest|\bpark/, 'park'],
];

/** Hva slags kartelement det er: først OSM-taggene, så objekttypen, så navnet på laget. */
export function kindOf(tags, layerName = '', closed = false) {
  if (tags.urtica === 'kartdata' && tags.type) return String(tags.type);
  const k = classifyTags(tags);
  if (k !== 'other') return k;
  const fclass = String(tags.fclass || '');
  if (fclass) {
    const road = classifyTags({ highway: /road|path|cycle|foot|track|motorway|trunk|primary|secondary|tertiary|residential|service|unclassified|steps|bridleway|pedestrian|living/.test(fclass) ? fclass : '' });
    if (road !== 'other') return road;
  }
  for (const text of [tags.objtype, tags.objekttype, fclass, layerName]) {
    const s = String(text || '').toLowerCase().replace(/[_-]+/g, ' ');
    if (!s) continue;
    const hit = NAME_KINDS.find(([re]) => re.test(s));
    if (hit) return hit[1] === 'waterway' && closed ? 'water' : hit[1];
  }
  return 'other';
}

const hex = (v) => (/^#[0-9a-f]{6}$/i.test(String(v || '')) ? String(v).toLowerCase() : null);
/** Hovedfargen i en QGIS-stil (QML). Bare når laget har én farge for alt. */
export function colorFromQml(qml) {
  // Bare selve tegnestilen: filen har også symboler for utvalg, høydeprofil og annet
  const s = /<renderer-v2\b[\s\S]*?<\/renderer-v2>/.exec(String(qml || ''))?.[0] || '';
  if (!/^<renderer-v2\b[^>]*type="singleSymbol"/.test(s)) return null;
  const get = (k) => {
    const m = new RegExp(`<(?:Option|prop)\\b[^>]*\\b(?:name|k)="${k}"[^>]*>`).exec(s)?.[0];
    const v = m && /\b(?:value|v)="(\d+),(\d+),(\d+)/.exec(m);
    return v ? '#' + v.slice(1, 4).map((n) => Math.min(255, +n).toString(16).padStart(2, '0')).join('') : null;
  };
  // Linjelag har line_color. Flater og punkter har fyllet i color, og det er det øyet ser.
  return get('line_color') || get('color');
}

/** Felt som viser at dataene kommer fra OpenStreetMap, som da skal krediteres på kartet. */
const OSM_KEYS = ['osm_id', '@id', 'full_id', 'osm_type', 'other_tags', 'fclass', 'highway', 'waterway', 'building', 'natural', 'landuse', 'leisure', 'railway', 'boundary'];

/** Samler objektene i et lag. toLonLat: fra filens koordinater. */
function layerBuilder(name, crs, color = null) {
  const layer = { name, color, role: '', osm: false, ways: [], points: [], names: [] };
  const conv = crs.geographic ? (c) => [c[1], c[0]] : (c) => crs.inverse(c[0], c[1]).reverse();
  return {
    layer,
    add({ lines, points }, props) {
      const tags = withOtherTags(props || {});
      if (tags.urtica) {
        layer.role = String(tags.urtica);
        // Pennelaget heter det samme når det kommer tilbake, uansett hva filen heter
        if (tags.lag && layer.role !== 'kartdata') layer.name = String(tags.lag);
      }
      layer.osm ||= layer.role === 'kartdata' || OSM_KEYS.some((k) => k in tags);
      layer.color ||= hex(tags.farge) || hex(tags.stroke) || hex(tags.color);
      const label = tags.name ?? tags.navn ?? tags.NAVN ?? tags.Name ?? tags.species ?? tags.art ?? '';
      for (const l of lines) {
        if (l.length < 2) continue;
        const coords = l.map(conv);
        const a = l[0];
        const z = l[l.length - 1];
        const closed = l.length > 3 && a[0] === z[0] && a[1] === z[1];
        const own = layer.role === 'kartdata'; // kartdata fra Urtica OpenPlot har naturtypen ferdig bestemt
        const land = landClass(tags) || (own && tags.land ? String(tags.land) : null);
        const cover = own && tags.natur ? String(tags.natur) : null;
        layer.ways.push({ kind: kindOf(tags, name, closed), closed, coords, name: label ? String(label) : undefined, ...(land ? { land } : {}), ...(cover ? { cover } : {}), ...(layer.role === 'kartramme' ? { tags } : {}) });
      }
      for (const pt of points) {
        // Stedsnavnene fra Urtica OpenPlot kommer tilbake som navn, ikke som punktmerker
        if (layer.role === 'kartdata') {
          if (label) layer.names.push([...conv(pt), String(label), String(tags.type || 'place'), Math.min(3, Math.max(1, Math.round(+tags.viktighet) || 2))]);
        } else layer.points.push([...conv(pt), String(label ?? '')]);
      }
    },
  };
}

// ---------------------------------------------------------------- GeoJSON

function geoJsonGeometry(g, out = { lines: [], points: [] }) {
  const c = g?.coordinates;
  if (!g) return out;
  if (g.type === 'GeometryCollection') for (const k of g.geometries || []) geoJsonGeometry(k, out);
  else if (g.type === 'Point') out.points.push(c);
  else if (g.type === 'MultiPoint') for (const p of c) out.points.push(p);
  else if (g.type === 'LineString') out.lines.push(c);
  else if (g.type === 'MultiLineString' || g.type === 'Polygon') for (const l of c) out.lines.push(l);
  else if (g.type === 'MultiPolygon') for (const poly of c) for (const l of poly) out.lines.push(l);
  out.points = out.points.filter((p) => Number.isFinite(p?.[0]) && Number.isFinite(p?.[1]));
  return out;
}

export function readGeoJsonLayer(obj, name) {
  const crsName = String(obj.crs?.properties?.name || '');
  let crs = WGS84;
  if (crsName && !/CRS84/i.test(crsName)) {
    crs = crsFromEpsg(+(/(\d+)\s*$/.exec(crsName)?.[1] || 0));
    if (!crs) throw new Error(BAD_CRS);
  }
  const b = layerBuilder(name, crs);
  const feats = obj.type === 'FeatureCollection' ? obj.features : obj.type === 'Feature' ? [obj] : [{ geometry: obj, properties: {} }];
  for (const f of feats || []) if (f?.geometry) b.add(geoJsonGeometry(f.geometry), f.properties);
  const l = b.layer;
  const far = (c) => Math.abs(c[0]) > 90 || Math.abs(c[1]) > 180;
  if (!crsName && (l.ways.some((w) => far(w.coords[0])) || l.points.some(far))) throw new Error(NO_CRS);
  return l;
}

// ---------------------------------------------------------------- GeoPackage

/** Geometrien i en GeoPackage-celle: «GP», versjon, flagg, srs, omslag og så WKB. */
export function gpkgGeometry(blob) {
  if (!blob || blob[0] !== 0x47 || blob[1] !== 0x50) return null;
  if (blob[3] & 0x10) return null; // tom
  const envelope = [0, 32, 48, 48, 64][(blob[3] >> 1) & 7] ?? 0;
  return parseWkb(blob, 8 + envelope);
}

export function readGeoPackage(bytes) {
  const db = openSqlite(bytes);
  const srs = new Map(db.rows('gpkg_spatial_ref_sys').map((r) => [r.srs_id, r]));
  const crsOf = (id) => {
    const r = srs.get(id);
    return (/^epsg$/i.test(r?.organization || '') && crsFromEpsg(r.organization_coordsys_id)) || crsFromWkt(r?.definition) || null;
  };
  const styles = new Map();
  for (const s of db.rows('layer_styles')) if (s.useAsDefault || !styles.has(s.f_table_name)) styles.set(s.f_table_name, colorFromQml(s.styleQML));
  const geomCol = new Map(db.rows('gpkg_geometry_columns').map((r) => [r.table_name, r]));
  const layers = [];
  let unsupported = 0;
  let raster = false;
  for (const c of db.rows('gpkg_contents')) {
    if (c.data_type === 'tiles' || c.data_type === '2d-gridded-coverage') raster = true;
    const g = geomCol.get(c.table_name);
    if (c.data_type !== 'features' || !g) continue;
    const crs = crsOf(g.srs_id);
    if (!crs) {
      unsupported++;
      continue;
    }
    const b = layerBuilder(c.identifier || c.table_name, crs, styles.get(c.table_name) || null);
    for (const row of db.rows(c.table_name)) {
      const geom = gpkgGeometry(row[g.column_name]);
      if (!geom) continue;
      const { [g.column_name]: _, ...props } = row;
      b.add(geom, props);
    }
    layers.push(b.layer);
  }
  const some = layers.filter((l) => l.ways.length || l.points.length || l.names?.length);
  if (!some.length) {
    if (unsupported) throw new Error(BAD_CRS);
    if (raster) throw new Error('GeoPackage-filen har bare rasterkart. Eksporter høydemodellen som GeoTIFF, eller lagene som vektor.');
    if (db.wal) throw new Error('GeoPackage-filen er åpen i QGIS, og endringene er ikke skrevet ferdig. Lukk prosjektet i QGIS og prøv igjen.');
  }
  return { layers: some, skipped: unsupported, open: db.wal };
}

// ---------------------------------------------------------------- Shapefile

function readDbf(bytes, encoding) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const count = v.getUint32(4, true);
  const head = v.getUint16(8, true);
  const size = v.getUint16(10, true);
  const decode = (b) => {
    if (encoding) return encoding.decode(b);
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(b);
    } catch {
      return new TextDecoder('windows-1252').decode(b);
    }
  };
  const fields = [];
  for (let p = 32, at = 1; p + 32 <= head && bytes[p] !== 13; p += 32) {
    const raw = bytes.subarray(p, p + 11);
    const nul = raw.indexOf(0);
    fields.push({ name: decode(nul < 0 ? raw : raw.subarray(0, nul)), at, len: bytes[p + 16] });
    at += bytes[p + 16];
  }
  return (i) => {
    const o = head + i * size;
    if (i >= count || o + size > bytes.length) return {};
    return Object.fromEntries(fields.map((f) => [f.name, decode(bytes.subarray(o + f.at, o + f.at + f.len)).replace(/\0/g, '').trim() || null]));
  };
}

export function readShapefile({ name, shp, dbf, prj, cpg }) {
  const crs = prj ? crsFromWkt(utf8.decode(prj)) : null;
  if (prj && !crs) throw new Error(BAD_CRS);
  const v = new DataView(shp.buffer, shp.byteOffset, shp.byteLength);
  if (shp.length < 100 || v.getUint32(0) !== 9994) throw new Error('Shapefile-filen er skadet.');
  let encoding = null;
  if (cpg) {
    const c = utf8.decode(cpg).trim();
    try {
      encoding = new TextDecoder(/^\d+$/.test(c) ? `windows-${c}` : /^88591$/.test(c) ? 'iso-8859-1' : c);
    } catch {
      encoding = null;
    }
  }
  const props = dbf ? readDbf(dbf, encoding) : () => ({});
  if (!crs && Math.max(...[36, 44, 52, 60].map((o) => Math.abs(v.getFloat64(o, true)))) > 180) throw new Error(NO_CRS);
  const b = layerBuilder(name, crs || WGS84);
  for (let p = 100, i = 0; p + 12 <= shp.length; i++) {
    const len = v.getUint32(p + 4) * 2;
    const o = p + 8;
    p = o + len;
    if (p > shp.length) break;
    const type = v.getUint32(o, true) % 10;
    const xy = (at) => [v.getFloat64(at, true), v.getFloat64(at + 8, true)];
    const lines = [];
    const points = [];
    if (type === 1) points.push(xy(o + 4));
    else if (type === 8) for (let k = 0, n = v.getUint32(o + 36, true); k < n; k++) points.push(xy(o + 40 + k * 16));
    else if (type === 3 || type === 5) {
      const parts = v.getUint32(o + 36, true);
      const n = v.getUint32(o + 40, true);
      const base = o + 44 + parts * 4;
      for (let k = 0; k < parts; k++) {
        const from = v.getUint32(o + 44 + k * 4, true);
        const to = k + 1 < parts ? v.getUint32(o + 48 + k * 4, true) : n;
        const l = [];
        for (let q = from; q < to; q++) l.push(xy(base + q * 16));
        lines.push(l);
      }
    }
    if (lines.length || points.length) b.add({ lines, points }, props(i));
  }
  return b.layer;
}

// ---------------------------------------------------------------- høydemodell

/** Pakker ut LZW slik TIFF bruker den (koder med høyeste bit først, «early change»). */
export function lzwDecode(src, size) {
  const out = new Uint8Array(size);
  const prev = new Uint16Array(4097);
  const last = new Uint8Array(4097);
  const length = new Uint16Array(4097);
  for (let i = 0; i < 256; i++) {
    last[i] = i;
    length[i] = 1;
  }
  let next = 258;
  let width = 9;
  let old = -1;
  let buf = 0;
  let bits = 0;
  let o = 0;
  // Skriver strengen for en kode bakfra, og gir tilbake den første byten i den
  const write = (code) => {
    const n = length[code];
    let c = code;
    for (let k = n - 1; k > 0; k--, c = prev[c]) if (o + k < size) out[o + k] = last[c];
    if (o < size) out[o] = last[c];
    o += n;
    return last[c];
  };
  for (let p = 0; o < size; ) {
    while (bits < width && p < src.length) {
      buf = ((buf << 8) | src[p++]) & 0xffffff;
      bits += 8;
    }
    if (bits < width) break;
    const code = (buf >> (bits - width)) & ((1 << width) - 1);
    bits -= width;
    if (code === 257) break;
    if (code === 256) {
      next = 258;
      width = 9;
      old = -1;
      continue;
    }
    if (old < 0) write(code);
    else if (next <= 4096) {
      let first;
      if (code < next) {
        first = write(code);
        prev[next] = old;
        last[next] = first;
        length[next] = length[old] + 1;
      } else {
        let c = old;
        while (length[c] > 1) c = prev[c];
        first = last[c];
        prev[next] = old;
        last[next] = first;
        length[next] = length[old] + 1;
        write(next);
      }
      next++;
      if (next >= (1 << width) - 1 && width < 12) width++;
    } else write(code);
    old = code;
  }
  return out;
}

/** Leser et rutenett fra en GeoTIFF: { w, h, step, at(kol, rad), origin, pixel, crs }. Store filer leses i grovere ruter. */
export async function readGeoTiff(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const le = v.getUint16(0) === 0x4949;
  if (v.getUint16(2, le) !== 42) throw new Error('GeoTIFF-filen kan ikke leses. Lagre den på nytt fra QGIS med «Eksporter» → «Lagre som».');
  const SIZE = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 8: 2, 9: 4, 11: 4, 12: 8 };
  const tags = new Map();
  const ifd = v.getUint32(4, le);
  for (let i = 0, n = v.getUint16(ifd, le); i < n; i++) {
    const e = ifd + 2 + i * 12;
    const type = v.getUint16(e + 2, le);
    const count = v.getUint32(e + 4, le);
    const at = count * (SIZE[type] || 1) <= 4 ? e + 8 : v.getUint32(e + 8, le);
    tags.set(v.getUint16(e, le), { type, count, at });
  }
  const list = (tag) => {
    const t = tags.get(tag);
    if (!t) return null;
    if (t.type === 2) return utf8.decode(bytes.subarray(t.at, t.at + t.count)).replace(/\0.*$/s, '');
    const get = { 1: (o) => v.getUint8(o), 3: (o) => v.getUint16(o, le), 4: (o) => v.getUint32(o, le), 12: (o) => v.getFloat64(o, le) }[t.type];
    return get ? Array.from({ length: t.count }, (_, i) => get(t.at + i * SIZE[t.type])) : null;
  };
  const one = (tag, d) => list(tag)?.[0] ?? d;
  const W = one(256, 0);
  const H = one(257, 0);
  const bps = one(258, 1);
  const spp = one(277, 1);
  const compression = one(259, 1);
  const predictor = one(317, 1);
  const fmt = one(339, 1);
  if (spp >= 3) throw new Error('GeoTIFF-filen er et bilde, ikke en høydemodell. Et kartbilde kan brukes i «Kart fra bilde».');
  if (![1, 5, 8, 32946].includes(compression)) throw new Error('GeoTIFF-filen bruker en komprimering som ikke støttes. Lagre den på nytt fra QGIS med «Eksporter» → «Lagre som».');
  const read = { '3-32': (d, o) => d.getFloat32(o, le), '3-64': (d, o) => d.getFloat64(o, le), '2-16': (d, o) => d.getInt16(o, le), '2-32': (d, o) => d.getInt32(o, le), '1-16': (d, o) => d.getUint16(o, le), '1-32': (d, o) => d.getUint32(o, le), '1-8': (d, o) => d.getUint8(o) }[`${fmt}-${bps}`];
  if (!read) throw new Error('GeoTIFF-filen har et tallformat som ikke støttes.');

  const tiled = tags.has(322);
  const bw = tiled ? one(322) : W;
  const bh = tiled ? one(323) : Math.min(H, one(278, H));
  const offsets = list(tiled ? 324 : 273);
  const counts = list(tiled ? 325 : 279);
  const across = Math.ceil(W / bw);
  const chunky = one(284, 1) === 1 ? spp : 1;
  const px = (bps / 8) * chunky;
  const noText = list(42113);
  const nodata = noText ? parseFloat(noText) : NaN;

  const step = Math.max(1, Math.ceil(Math.max(W, H) / (DEM_MAX * 1.5)));
  const w = Math.ceil(W / step);
  const h = Math.ceil(H / step);
  const sum = new Float64Array(w * h);
  const num = new Uint32Array(w * h);
  for (let i = 0; i < across * Math.ceil(H / bh); i++) {
    if (!counts[i]) continue; // tom rute i en glissen fil
    const row0 = Math.floor(i / across) * bh;
    const col0 = (i % across) * bw;
    const rows = tiled ? bh : Math.min(bh, H - row0);
    let data = bytes.subarray(offsets[i], offsets[i] + counts[i]);
    const need = bw * rows * px;
    if (compression === 5) data = lzwDecode(data, need);
    else if (compression !== 1) data = await inflate(data, 'deflate');
    else if (predictor > 1) data = data.slice();
    if (data.length < need) throw new Error('GeoTIFF-filen er skadet.');
    if (predictor === 2) undoDifference(data, bw, rows, bps / 8, chunky, le);
    else if (predictor === 3) data = undoFloatPredictor(data, bw, rows, bps / 8, chunky, le);
    const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
    for (let r = 0; r < rows && row0 + r < H; r++) {
      const o = Math.floor((row0 + r) / step) * w;
      for (let c = 0; c < bw && col0 + c < W; c++) {
        const z = read(dv, (r * bw + c) * px);
        if (!Number.isFinite(z) || z === nodata || Math.abs(z - nodata) < Math.abs(nodata) * 1e-6 || z < -12000 || z > 9000) continue;
        const k = o + Math.floor((col0 + c) / step);
        sum[k] += z;
        num[k]++;
      }
    }
  }
  const data = Float32Array.from(sum, (s, k) => (num[k] ? s / num[k] : NaN));

  const scale = list(33550);
  const tie = list(33922);
  const matrix = list(34264);
  let origin;
  let pixel;
  if (scale && tie) {
    pixel = [scale[0], -scale[1]];
    origin = [tie[3] - tie[0] * scale[0], tie[4] + tie[1] * scale[1]];
  } else if (matrix && !matrix[1] && !matrix[4]) {
    pixel = [matrix[0], matrix[5]];
    origin = [matrix[3], matrix[7]];
  } else throw new Error(NO_CRS);
  const keys = list(34735) || [];
  const key = (id) => {
    for (let i = 4; i + 3 < keys.length; i += 4) if (keys[i] === id && !keys[i + 1]) return keys[i + 3];
    return null;
  };
  if (key(1025) === 2) origin = [origin[0] - pixel[0] / 2, origin[1] - pixel[1] / 2]; // punktet er midt i ruten
  const code = key(1024) === 2 ? key(2048) : key(3072);
  if (!code) throw new Error(NO_CRS);
  const crs = crsFromEpsg(code);
  if (!crs) throw new Error(BAD_CRS);
  return { w, h, data, origin, pixel: [pixel[0] * step, pixel[1] * step], crs };
}

function undoDifference(data, w, rows, size, spp, le) {
  const v = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const [get, set] = { 1: ['getUint8', 'setUint8'], 2: ['getUint16', 'setUint16'], 4: ['getUint32', 'setUint32'] }[size] || [];
  if (!get) throw new Error('GeoTIFF-filen har et tallformat som ikke støttes.');
  for (let r = 0; r < rows; r++)
    for (let i = spp; i < w * spp; i++) {
      const o = (r * w * spp + i) * size;
      v[set](o, v[get](o, le) + v[get](o - spp * size, le), le);
    }
}

function undoFloatPredictor(data, w, rows, size, spp, le) {
  const out = new Uint8Array(data.length);
  const n = w * spp;
  for (let r = 0; r < rows; r++) {
    const o = r * n * size;
    for (let i = spp; i < n * size; i++) data[o + i] += data[o + i - spp];
    // Byteplanene ligger med den mest betydningsfulle byten først
    for (let i = 0; i < n; i++) for (let b = 0; b < size; b++) out[o + i * size + (le ? size - 1 - b : b)] = data[o + b * n + i];
  }
  return out;
}

/** Høyder i tekstformat (.asc, «Arc/Info ASCII Grid»). Koordinatsystemet står i .prj-filen ved siden av. */
export function readAsciiGrid(text, prj) {
  const head = {};
  let p = 0;
  for (;;) {
    const m = /^\s*([a-z_]+)\s+(-?[\d.]+(?:e[-+]?\d+)?)\s*/i.exec(text.slice(p, p + 200));
    if (!m) break;
    head[m[1].toLowerCase()] = +m[2];
    p += m[0].length;
  }
  const W = head.ncols;
  const H = head.nrows;
  const dx = head.cellsize ?? head.dx;
  const dy = head.cellsize ?? head.dy;
  if (!W || !H || !dx || !dy) throw new Error('Høydefilen (.asc) kan ikke leses.');
  const x0 = head.xllcorner ?? head.xllcenter - dx / 2;
  const y0 = head.yllcorner ?? head.yllcenter - dy / 2;
  const crs = prj ? crsFromWkt(prj) : Math.abs(x0) <= 180 && Math.abs(y0) <= 90 ? WGS84 : null;
  if (!crs) throw new Error(prj ? BAD_CRS : NO_CRS);
  const step = Math.max(1, Math.ceil(Math.max(W, H) / (DEM_MAX * 1.5)));
  const w = Math.ceil(W / step);
  const h = Math.ceil(H / step);
  const sum = new Float64Array(w * h);
  const num = new Uint32Array(w * h);
  const re = /\S+/g;
  re.lastIndex = p;
  for (let i = 0; i < W * H; i++) {
    const m = re.exec(text);
    if (!m) break;
    const z = +m[0];
    if (!Number.isFinite(z) || z === (head.nodata_value ?? -9999)) continue;
    const k = Math.floor(Math.floor(i / W) / step) * w + Math.floor((i % W) / step);
    sum[k] += z;
    num[k]++;
  }
  return { w, h, data: Float32Array.from(sum, (s, k) => (num[k] ? s / num[k] : NaN)), origin: [x0, y0 + H * dy], pixel: [dx * step, -dy * step], crs };
}

/** Regner et rutenett om til høydemodellen kartene bruker (Web Mercator-piksler). Hull blir 0 (hav). */
export function gridToDem(grid) {
  const { w, h, data, origin, pixel, crs } = grid;
  let west = 180;
  let east = -180;
  let south = 90;
  let north = -90;
  for (let i = 0; i <= 20; i++)
    for (const [cx, cy] of [[i / 20, 0], [i / 20, 1], [0, i / 20], [1, i / 20]]) {
      const [lon, lat] = crs.inverse(origin[0] + cx * w * pixel[0], origin[1] + cy * h * pixel[1]);
      west = Math.min(west, lon);
      east = Math.max(east, lon);
      south = Math.min(south, lat);
      north = Math.max(north, lat);
    }
  if (![west, east, south, north].every(Number.isFinite) || north <= south || north > 85 || south < -85) throw new Error(BAD_CRS);
  let zoom = 20;
  let box;
  for (; zoom > 1; zoom--) {
    const a = lonLatToPixel(west, north, zoom);
    const b = lonLatToPixel(east, south, zoom);
    box = [Math.floor(a[0]), Math.floor(a[1]), Math.ceil(b[0]), Math.ceil(b[1])];
    if (Math.max(box[2] - box[0], box[3] - box[1]) <= DEM_MAX) break;
  }
  const [x0, y0] = box;
  const dw = Math.max(2, box[2] - x0);
  const dh = Math.max(2, box[3] - y0);
  const out = new Float32Array(dw * dh);
  const n = 256 * 2 ** zoom;
  for (let y = 0; y < dh; y++) {
    const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y0 + y + 0.5)) / n))) * 180) / Math.PI;
    for (let x = 0; x < dw; x++) {
      const [px, py] = crs.forward(((x0 + x + 0.5) / n) * 360 - 180, lat);
      const gx = (px - origin[0]) / pixel[0] - 0.5;
      const gy = (py - origin[1]) / pixel[1] - 0.5;
      const ix = Math.floor(gx);
      const iy = Math.floor(gy);
      let s = 0;
      let k = 0;
      for (let b = 0; b < 2; b++)
        for (let a = 0; a < 2; a++) {
          const cx = ix + a;
          const cy = iy + b;
          if (cx < 0 || cy < 0 || cx >= w || cy >= h) continue;
          const z = data[cy * w + cx];
          const f = (a ? gx - ix : 1 - gx + ix) * (b ? gy - iy : 1 - gy + iy);
          if (Number.isFinite(z)) (s += z * f), (k += f);
        }
      out[y * dw + x] = k > 1e-6 ? s / k : 0;
    }
  }
  return { dem: { zoom, x0, y0, w: dw, h: dh, data: out }, bbox: [south, west, north, east] };
}

// ---------------------------------------------------------------- alt samlet

const WANTED = /\.(gpkg|geojson|json|shp|dbf|prj|cpg|tiff?|asc|gpx|osm|xml)$/i;

/**
 * Leser én eller flere filer som hører til samme kart. files: [{ name, bytes }].
 * Gir { layers: [{ name, color, role, osm, ways, points }], ways, points, tracks, dem?, demBbox?, frame?, name, skipped, open }.
 * open: GeoPackage-filen var åpen i QGIS da den ble kopiert, så de siste endringene kan mangle.
 */
export async function readGisFiles(files) {
  const all = [];
  let project = false;
  for (const f of files) {
    const e = ext(f.name);
    if (e === 'zip' || e === 'qgz') {
      if (e === 'qgz') project = true;
      else for (const inner of await unzip(f.bytes, (n) => WANTED.test(n) || /\.qg[sz]$/i.test(n))) all.push(inner);
    } else all.push(f);
  }
  project ||= all.some((f) => /\.qg[sz]$/i.test(f.name));
  const side = (f, e) => all.find((o) => ext(o.name) === e && o.name.toLowerCase().slice(0, -e.length) === f.name.toLowerCase().slice(0, -ext(f.name).length))?.bytes;
  const out = { layers: [], tracks: [], skipped: 0, open: false, name: '' };
  for (const f of all) {
    const e = ext(f.name);
    if (e === 'gpkg') {
      const g = readGeoPackage(f.bytes);
      out.layers.push(...g.layers);
      out.skipped += g.skipped;
      out.open ||= g.open;
    } else if (e === 'shp') out.layers.push(readShapefile({ name: stem(f.name), shp: f.bytes, dbf: side(f, 'dbf'), prj: side(f, 'prj'), cpg: side(f, 'cpg') }));
    else if (e === 'tif' || e === 'tiff' || e === 'asc') {
      const prj = side(f, 'prj');
      const grid = e === 'asc' ? readAsciiGrid(utf8.decode(f.bytes), prj && utf8.decode(prj)) : await readGeoTiff(f.bytes);
      const { dem, bbox } = gridToDem(grid);
      out.dem = dem;
      out.demBbox = bbox;
    } else if (['geojson', 'json', 'gpx', 'osm', 'xml'].includes(e) || !/\./.test(f.name)) {
      const text = utf8.decode(f.bytes);
      const obj = /^\s*\{/.test(text) ? JSON.parse(text) : null;
      if (obj?.type && !obj.elements) out.layers.push(readGeoJsonLayer(obj, stem(f.name)));
      else {
        const m = parseMapFile(text, f.name);
        if (m.tracks) out.tracks.push(...m.tracks);
        if (m.ways) out.layers.push({ name: stem(f.name), color: null, role: '', osm: true, ways: m.ways, points: m.points || [] });
        out.name ||= m.name || '';
      }
    }
  }
  if (!out.layers.length && !out.tracks.length && !out.dem) {
    if (project) throw new Error('Prosjektfilen fra QGIS har bare oppsettet, ikke kartdataene. Eksporter lagene som GeoPackage, og last opp den.');
    if (all.some((f) => ['dbf', 'prj', 'shx', 'cpg'].includes(ext(f.name)))) throw new Error('Velg .shp-filen sammen med .dbf og .prj, eller legg dem i en zip-fil.');
    throw new Error('Ukjent filtype. Bruk GeoPackage, GeoJSON, Shapefile, GeoTIFF, GPX eller OSM.');
  }
  // Rammen fra Urtica OpenPlot sier hvor kartet lå på arket; den tegnes ikke
  const frameLayer = out.layers.find((l) => l.role === 'kartramme' && l.ways.length);
  if (frameLayer) out.frame = frameFromWay(frameLayer.ways[0]);
  out.layers = out.layers.filter((l) => l.role !== 'kartramme' && (l.ways.length || l.points.length || l.names?.length));
  // Kommer både tegningen og kartdataene tilbake, brukes kartdataene i de andre kartene og tegningen i «Kart fra QGIS»
  const data = out.layers.filter((l) => l.role !== 'tegning' && l.role !== 'pynt');
  const used = data.length ? data : out.layers.filter((l) => l.role !== 'pynt');
  out.ways = used.flatMap((l) => l.ways);
  out.points = used.flatMap((l) => l.points);
  out.names = used.flatMap((l) => l.names || []);
  out.layers = out.layers.filter((l) => l.ways.length || l.points.length);
  out.name ||= files.length === 1 ? stem(files[0].name) : out.layers[0]?.name || stem(files[0].name);
  return out;
}

/** Midtpunkt, radius og dreining fra rammen, også når den er flyttet, dreid eller strukket i QGIS. */
export function frameFromWay(way) {
  const c = way.coords.slice(0, way.closed ? -1 : undefined);
  if (c.length !== 4) return null;
  const lat = c.reduce((s, p) => s + p[0], 0) / 4;
  const lon = c.reduce((s, p) => s + p[1], 0) / 4;
  const kx = Math.cos((lat * Math.PI) / 180) * 111320;
  const m = c.map((p) => [(p[1] - lon) * kx, (p[0] - lat) * 110540]);
  const edges = m.map((p, i) => [m[(i + 1) % 4][0] - p[0], m[(i + 1) % 4][1] - p[1]]);
  const len = edges.map(([x, y]) => Math.hypot(x, y));
  const radiusKm = Math.min((len[0] + len[2]) / 2, (len[1] + len[3]) / 2) / 2000;
  if (!(radiusKm > 0)) return null;
  // Arkets overkant er den siden som ligger nærmest dreiningen rammen hadde
  const want = +way.tags?.rotasjon || 0;
  const off = (a) => Math.abs((((a - want + 180) % 360) + 360) % 360 - 180);
  const angles = edges.map(([x, y]) => (((Math.atan2(y, x) * 180) / Math.PI) + 360) % 360);
  let rotationDeg = [...angles, ...angles.map((a) => (a + 180) % 360)].sort((a, b) => off(a) - off(b))[0];
  if (rotationDeg > 359.995 || rotationDeg < 0.005) rotationDeg = 0;
  return { lat, lon, radiusKm, rotationDeg, title: way.tags?.tittel || '', sources: String(way.tags?.kilder || '').split(',').filter((s) => /^(osm|dem(:\w+)?)$/.test(s)) };
}
