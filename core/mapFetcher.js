// core/mapFetcher.js
// Hovedtråden: henter kartdata. Ferdige områder leses fra assets/maps/ (virker overalt, også
// på testsiden). For et eget område hentes høydedata fra Mapterhorn (landenes egne terrengmodeller) og veier,
// vann, natur, bygninger og navn fra Overture Maps (OpenStreetMap). Begge ligger som åpne kartfliser på AWS, uten
// konto og nøkkel. Svarer de ikke, prøves Terrain Tiles og Overpass. Stedssøk går til Nominatim.

import { decodeTerrarium, tilesFor } from './elevation.js';
import { demPlan, placeTile, addDepths, demCountries } from './demTiles.js';
import { openPmtiles, inTurn } from './pmtiles.js';
import { tilesToMapData, decodeTheme, LAYERS } from './vectorTiles.js';
import { overpassQuery, parseOverpassJson } from './osmData.js';
import { readGisFiles } from './gisImport.js';
import { MAP_FILES } from './mapFiles.js';
import { SCANDINAVIA, inScandinavia, lonLatToPixel } from './geoProjection.js';

const TERRARIUM = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium';
const MAPTERHORN = 'https://s3.us-west-2.amazonaws.com/us-west-2.opendata.source.coop/mapterhorn/mapterhorn';
const OVERTURE = 'https://overturemaps-extras-us-west-2.s3.amazonaws.com';
const OVERPASS = 'https://overpass-api.de/api/interpreter';
const NOMINATIM = 'https://nominatim.openstreetmap.org/search';

const cache = new Map();
const cached = (key, fn) => {
  if (!cache.has(key)) cache.set(key, fn().catch((err) => (cache.delete(key), Promise.reject(err))));
  return cache.get(key);
};

async function decodePng(blob) {
  const bmp = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const c = document.createElement('canvas');
  c.width = bmp.width;
  c.height = bmp.height;
  const ctx = c.getContext('2d', { willReadFrequently: true, colorSpace: 'srgb' });
  ctx.drawImage(bmp, 0, 0);
  bmp.close?.();
  return ctx.getImageData(0, 0, c.width, c.height);
}

/**
 * Adressen til en fil i assets/maps. Koden av innholdet er med, så en ny utgave av filen aldri blandes med
 * en gammel som nettleseren har lagret.
 */
export const mapFileUrl = (name) => new URL(`../assets/maps/${name}?v=${MAP_FILES[name] || ''}`, import.meta.url);

/** Høydemodell for et ferdig område (PNG i assets/maps). */
export function loadPresetDem(preset) {
  return cached(`dem:${preset.id}`, async () => {
    const load = async (init) => {
      const res = await fetch(mapFileUrl(`${preset.id}.dem.png`), init);
      if (!res.ok) throw new Error(`Fant ikke høydedata for ${preset.name}`);
      return decodePng(await res.blob());
    };
    // Plasseringen gjelder bare for et bilde i riktig størrelse. En annen størrelse er en annen utgave av filen
    const fits = (i) => i.width === preset.dem.w && i.height === preset.dem.h;
    let img = await load();
    if (!fits(img)) img = await load({ cache: 'reload' });
    if (!fits(img)) throw new Error(`Høydedata for ${preset.name} er fra en annen utgave`);
    return { ...preset.dem, data: decodeTerrarium(img.data, img.width, img.height) };
  });
}

/** Kartdata for et ferdig område (assets/maps/<id>.osm.json), og bygningene (<id>.byg.json) når de skal tegnes. */
export async function loadPresetOsm(preset, { buildings = false } = {}) {
  const read = (part) =>
    cached(`${part}:${preset.id}`, async () => {
      const res = await fetch(mapFileUrl(`${preset.id}.${part}.json`));
      if (!res.ok) throw new Error(`Fant ikke kartdata for ${preset.name}`);
      return parseOverpassJson(await res.json());
    });
  const [map, houses] = await Promise.all([read('osm'), buildings ? read('byg') : null]);
  return { ...map, ways: houses ? map.ways.concat(houses.ways) : map.ways };
}

const archive = (url) => cached(`pmtiles:${url}`, () => openPmtiles(url));

/** Høydemodell rundt (lat, lon): landenes egne terrengmodeller når de svarer, ellers den grove. */
export function fetchDem(lat, lon, radiusKm) {
  const r = radiusKm * 1.9;
  const coarse = () => fetchCoarseDem(lat, lon, r);
  const t = demPlan(lat, lon, r);
  return cached(`demfine:${t.zoom}:${t.x0}:${t.y0}:${t.w}:${t.h}`, async () => {
    const [fine, depths] = await Promise.allSettled([fetchFineDem(t), coarse()]);
    if (fine.status !== 'fulfilled') {
      if (depths.status === 'fulfilled') return depths.value;
      throw fine.reason;
    }
    const dem = { ...fine.value, sources: demCountries(fine.value) };
    if (depths.status === 'fulfilled') addDepths(dem, depths.value);
    return dem;
  });
}

async function fetchFineDem(t) {
  const dem = { zoom: t.zoom, x0: t.x0, y0: t.y0, w: t.w, h: t.h, data: new Float32Array(t.w * t.h) };
  let found = 0;
  await inTurn(t.tiles, 8, async ({ z, x, y }) => {
    const a = await archive(`${MAPTERHORN}/${z <= 12 ? 'planet' : `6-${x >> (z - 6)}-${y >> (z - 6)}`}.pmtiles`);
    const bytes = await a.tile(z, x, y);
    if (!bytes) return;
    const img = await decodePng(new Blob([bytes], { type: 'image/webp' }));
    placeTile(dem, { x, y }, decodeTerrarium(img.data, img.width, img.height), img.width);
    found++;
  });
  if (!found) throw new Error('Fant ingen høydedata her');
  return dem;
}

/** Grove høydedata og havdybder (Terrain Tiles på AWS), sydd sammen til en høydemodell. */
function fetchCoarseDem(lat, lon, r) {
  const t = tilesFor(lat, lon, r, 760);
  return cached(`demlive:${t.zoom}:${t.x0}:${t.y0}:${t.w}:${t.h}`, async () => {
    const out = new Float32Array(t.w * t.h);
    await Promise.all(
      t.tiles.map(async ({ z, x, y }) => {
        const res = await fetch(`${TERRARIUM}/${z}/${x}/${y}.png`);
        if (!res.ok) throw new Error(`Høydeflis ${z}/${x}/${y} feilet (${res.status})`);
        const img = await decodePng(await res.blob());
        const tile = decodeTerrarium(img.data, img.width, img.height);
        for (let py = 0; py < 256; py++) {
          const gy = y * 256 + py - t.y0;
          if (gy < 0 || gy >= t.h) continue;
          for (let px = 0; px < 256; px++) {
            const gx = x * 256 + px - t.x0;
            if (gx < 0 || gx >= t.w) continue;
            out[gy * t.w + gx] = Math.round(tile[py * 256 + px]);
          }
        }
      }),
    );
    return { zoom: t.zoom, x0: t.x0, y0: t.y0, w: t.w, h: t.h, data: out, sources: ['tilezen'] };
  });
}

/** Nyeste utgave av Overture Maps. Bare de siste ligger ute, så den må slås opp. */
const overtureRelease = () =>
  cached('overture', async () => {
    const res = await fetch(`${OVERTURE}/?list-type=2&prefix=tiles/&delimiter=/`);
    if (!res.ok) throw new Error(`Overture Maps svarte ${res.status}`);
    const found = [...(await res.text()).matchAll(/<Prefix>tiles\/(\d{4}-\d\d-\d\d\.\d+)\/<\/Prefix>/g)].map((m) => m[1]).sort();
    if (!found.length) throw new Error('Fant ingen utgave av Overture Maps');
    return found[found.length - 1];
  });

/** Høyst så mange MB lastes ned for hvert tema. Spredt bebyggelse trenger 1–3 MB, midt i en storby blir det fort 20. */
const MAX_MB = { base: 12, transportation: 26, buildings: 12, divisions: 4 };
/** Og høyst så mange fliser. Naturen blir grovere på kart over store områder, men veiene må ha alle bitene. */
const MAX_TILES = { base: 200, transportation: 1500, buildings: 200, divisions: 200 };

/** Veier, vann, natur, kyst, navn og (valgfritt) bygninger fra Overture Maps. */
export function fetchMapData(lat, lon, radiusKm, { buildings = radiusKm <= 4 } = {}) {
  return cached(`overture:${lat.toFixed(4)}:${lon.toFixed(4)}:${radiusKm.toFixed(2)}:${buildings}`, async () => {
    const release = await overtureRelease();
    const dy = (radiusKm * 1.6) / 110.54;
    const dx = (radiusKm * 1.6) / (111.32 * Math.cos((lat * Math.PI) / 180));
    const box = (z) => {
      const [x0, y0] = lonLatToPixel(lon - dx, lat + dy, z).map((v) => Math.floor(v / 256));
      const [x1, y1] = lonLatToPixel(lon + dx, lat - dy, z).map((v) => Math.floor(v / 256));
      const out = [];
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push({ z, x, y });
      return out;
    };
    const themes = Object.keys(LAYERS).filter((t) => t !== 'buildings' || buildings);
    let mainRoads = false;
    const parts = await Promise.all(themes.map(async (theme) => {
      const a = await archive(`${OVERTURE}/tiles/${release}/${theme}.pmtiles`);
      let z = a.maxZoom;
      while (z > 6 && (box(z).length > MAX_TILES[theme] || (await a.size(box(z))) > MAX_MB[theme] * 1e6)) z--;
      if (theme === 'transportation') mainRoads = z < a.maxZoom;
      const list = box(z);
      const read = await a.tiles(list, (bytes) => decodeTheme(theme, bytes));
      return list.map((t, i) => ({ theme, ...t, layers: read[i] }));
    }));
    return { ...tilesToMapData(parts.flat(), [lat - dy, lon - dx, lat + dy, lon + dx], { mainRoads }), mainRoads };
  });
}

/** Reserve: gater, vann, jernbane, parker og (valgfritt) bygninger fra OpenStreetMap (Overpass). */
function fetchOverpass(lat, lon, radiusKm, { buildings = radiusKm <= 4 } = {}) {
  const radiusM = Math.min(radiusKm, 15) * 1000 * 1.45;
  return cached(`osmlive:${lat.toFixed(4)}:${lon.toFixed(4)}:${Math.round(radiusM)}:${buildings}`, async () => {
    const res = await fetch(OVERPASS, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `data=${encodeURIComponent(overpassQuery(lat, lon, radiusM, { buildings }))}`,
    });
    if (!res.ok) throw new Error(`OpenStreetMap svarte ${res.status}`);
    return parseOverpassJson(await res.json()).ways;
  });
}

/** Kartdata for et eget område: { ways, names?, trees?, land? }. */
export async function fetchOsm(lat, lon, radiusKm, opts) {
  try {
    return await fetchMapData(lat, lon, radiusKm, opts);
  } catch (err) {
    console.warn('[penplotter] Overture Maps:', err);
    return { ways: await fetchOverpass(lat, lon, radiusKm, opts) };
  }
}

/** Stedssøk i Norge, Sverige og Danmark. */
export async function searchPlace(query) {
  const found = await askNominatim(query);
  if (found.length) return found;
  // Ålborg og Aalborg er samme by: prøv den andre skrivemåten når den første ikke gir treff
  const other = /å/i.test(query) ? query.replace(/å/g, 'aa').replace(/Å/g, 'Aa') : query.replace(/aa/g, 'å').replace(/A[aA]/g, 'Å');
  return other === query ? found : askNominatim(other);
}

/**
 * Hvor stort utsnitt (radius i km) et tettsted får. Treffet dekker ofte hele kommunen, og da blir gatene for små.
 * Bygningene hentes bare når radiusen er høyst 4 km, så en by får ikke mer enn det.
 */
const TOWN_KM = { city: 4, town: 3, village: 1.5, suburb: 2, hamlet: 1 };

/** Ett treff fra Nominatim slik panelet bruker det: navn, midtpunkt og en radius som passer til stedet. */
export function placeFromNominatim(r) {
  const lat = +r.lat;
  const lon = +r.lon;
  const out = { name: r.display_name.split(',').slice(0, 2).join(','), lat, lon };
  if (r.boundingbox) {
    const [s, n, w, e] = r.boundingbox.map(Number);
    const km = Math.max(((n - s) * 110.54) / 2, ((e - w) * 111.32 * Math.cos((lat * Math.PI) / 180)) / 2);
    out.radiusKm = Math.round(Math.max(1, Math.min(TOWN_KM[r.addresstype || r.type] || 30, km)) * 10) / 10;
  }
  return out;
}

async function askNominatim(query) {
  const url = `${NOMINATIM}?format=json&limit=5&countrycodes=no,se,dk&q=${encodeURIComponent(query)}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`Søket svarte ${res.status}`);
  const list = await res.json();
  const near = (a, b) => a.name === b.name && Math.abs(a.lat - b.lat) < 0.05 && Math.abs(a.lon - b.lon) < 0.1;
  return list
    .map(placeFromNominatim)
    .filter((r, i, all) => inScandinavia(r.lat, r.lon) && !all.slice(0, i).some((x) => near(x, r)));
}

/** Leser kartfiler (GPX, OSM og alt fra QGIS) og finner midtpunkt og radius fra innholdet. */
export async function readMapFiles(files) {
  const read = await Promise.all([...files].map(async (f) => ({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) })));
  const parsed = await readGisFiles(read);
  let s = 90;
  let n = -90;
  let w = 180;
  let e = -180;
  const see = ([lat, lon]) => {
    if (lat < s) s = lat;
    if (lat > n) n = lat;
    if (lon < w) w = lon;
    if (lon > e) e = lon;
  };
  for (const way of parsed.ways) way.coords.forEach(see);
  for (const t of parsed.tracks) t.forEach(see);
  parsed.points.forEach(see);
  // Bare en høydemodell: hele den vises
  if (n < s && parsed.demBbox) [s, w, n, e] = parsed.demBbox;
  if (n < s) throw new Error('Fant ingen linjer, punkter eller spor i filen');
  const frame = parsed.frame;
  const lat = frame?.lat ?? (s + n) / 2;
  const lon = frame?.lon ?? (w + e) / 2;
  if (!inScandinavia(lat, lon)) {
    throw new Error(`Området ligger utenfor Skandinavia (${SCANDINAVIA.south}–${SCANDINAVIA.north}° N, ${SCANDINAVIA.west}–${SCANDINAVIA.east}° Ø)`);
  }
  const hKm = ((n - s) * 110.54) / 2;
  const wKm = ((e - w) * 111.32 * Math.cos((lat * Math.PI) / 180)) / 2;
  // En høydemodell alene fyller hele arket, så kanten av den ikke blir en falsk kyst
  const demOnly = !parsed.ways.length && !parsed.tracks.length && !parsed.points.length;
  const wholeKm = demOnly ? Math.min(hKm, wKm) / 1.55 : Math.max(hKm, wKm) * 1.15;
  return { ...parsed, lat, lon, radiusKm: frame?.radiusKm ?? Math.max(0.5, Math.min(30, wholeKm)), cropped: !frame && wholeKm > 30 };
}
