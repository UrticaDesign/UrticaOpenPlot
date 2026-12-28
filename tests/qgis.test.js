// tests/qgis.test.js — kart begge veier mellom QGIS og Urtica OpenPlot (27. des.).
// Filene i tests/fixtures/qgis er skrevet av QGIS 3.34 og GDAL 3.8 med oppdiktede data.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crsFromEpsg, crsFromWkt } from '../core/crs.js';
import { readGisFiles, unzip, kindOf, frameFromWay } from '../core/gisImport.js';
import { tableColumns } from '../core/sqliteReader.js';
import { exportQgis } from '../core/gisExport.js';
import { buildZip } from '../core/zip.js';
import { demSampler } from '../core/elevation.js';
import { haversineM } from '../core/geoProjection.js';
import { runPipeline } from '../core/pipeline.js';
import { defaultGlobals as newGlobals } from '../core/settings.js';
import { defaultParams, getGenerator } from '../generators/index.js';
import { drawSharedOnce } from '../generators/qgisMap.js';

// Testene måler strekene i mønsteret, så de holdes hver for seg i stedet for å bindes til lange linjer
const defaultGlobals = () => ({ ...newGlobals(), penLiftMode: 'ends' });

const file = (name) => ({ name, bytes: new Uint8Array(readFileSync(new URL(`fixtures/qgis/${name}`, import.meta.url))) });
const text = (name, s) => ({ name, bytes: new TextEncoder().encode(s) });
const CENTER = crsFromEpsg(25832).inverse(503000, 6304000).reverse(); // [lat, lon] for midten av prøvefilene

test('koordinatsystemene treffer fasiten fra PROJ på millimeteren', () => {
  // [EPSG, lengde, bredde, x, y] regnet ut med PROJ
  const known = [
    [25832, 9.05, 56.88, 503047.1632, 6304029.3234],
    [25832, 11, 57.27, 620604.3594, 6349212.7342],
    [25833, 5.7, 58.97, -33663.887, 6573950.0037],
    [25833, 25.5, 70.6, 887552.5071, 7866395.7761],
  ];
  for (const [code, lon, lat, x, y] of known) {
    const c = crsFromEpsg(code);
    const f = c.forward(lon, lat);
    assert.ok(Math.hypot(f[0] - x, f[1] - y) < 0.001, `${code}: ${f}`);
    const i = c.inverse(x, y);
    assert.ok(haversineM(i[1], i[0], lat, lon) < 0.001);
  }
  for (const code of [4326, 4258, 3857, 3006, 25831, 25835, 32632, 5110, 3012, 4093, 4096, 5972, 5973]) {
    const c = crsFromEpsg(code);
    const i = c.inverse(...c.forward(10.2, 57.3));
    assert.ok(Math.abs(i[0] - 10.2) < 1e-8 && Math.abs(i[1] - 57.3) < 1e-8, String(code));
  }
  assert.equal(crsFromEpsg(23032), null); // ED50 ligger rundt 100 m feil, og skal ikke gjettes
  assert.equal(crsFromWkt('PROJCS["ED50 / UTM zone 32N",GEOGCS["ED50",DATUM["European_Datum_1950",SPHEROID["International 1924",6378388,297]]],PROJECTION["Transverse_Mercator"],PARAMETER["central_meridian",9]]'), null);
});

test('GeoPackage fra QGIS: lag, farger, navn, buer og punkter', async () => {
  const r = await readGisFiles([file('livo.gpkg')]);
  const by = Object.fromEntries(r.layers.map((l) => [l.name, l]));
  assert.deepEqual(Object.keys(by).sort(), ['Fund', 'Kystlinje', 'Mange', 'Marker', 'Veje']);
  assert.equal(by.Kystlinje.color, '#1c7ed6');
  assert.equal(by.Marker.color, '#2b8a3e');
  assert.equal(by.Fund.color, null);
  assert.equal(by.Kystlinje.ways[0].name, 'Øen æøå');
  assert.equal(by.Kystlinje.ways[0].kind, 'coastline');
  assert.ok(by.Marker.ways.every((w) => w.closed));
  assert.equal(by.Fund.points.length, 2);
  assert.ok(by.Veje.ways[0].coords.length > 20, 'buen er delt i korte biter');
  const d = haversineM(...by.Kystlinje.ways[0].coords[0], ...CENTER);
  assert.ok(Math.abs(d - 1500) < 6, `kysten ligger 1500 m fra midten, ikke ${d}`);
});

test('GeoJSON i UTM og Shapefile gir de samme koordinatene', async () => {
  const a = await readGisFiles([file('marker_geojson.geojson')]);
  const b = await readGisFiles(['shp', 'dbf', 'prj'].map((e) => file(`marker_shp.${e}`)));
  const z = await readGisFiles([{ name: 'alt.zip', bytes: buildZip(['shp', 'dbf', 'prj'].map((e) => ({ name: `mappe/marker_shp.${e}`, data: file(`marker_shp.${e}`).bytes }))) }]);
  for (const r of [b, z]) {
    assert.equal(r.ways.length, 2);
    assert.deepEqual(r.ways.map((w) => w.name), a.ways.map((w) => w.name));
  }
  const key = (r) => r.ways.map((w) => w.coords.map((c) => c.map((v) => v.toFixed(6)).join()).sort().join(' '));
  assert.deepEqual(key(z), key(b));
  for (const c of a.ways[0].coords) assert.ok(b.ways[0].coords.some((o) => haversineM(...o, ...c) < 0.01));
});

test('høydemodeller: rå, LZW, deflate og alle prediktorer gir samme kjegle', async () => {
  for (const name of ['raa.tif', 'lzw.tif', 'lzw3.tif', 'defl2.tif', 'defl3.tif']) {
    const { dem, ways } = await readGisFiles([file(name)]);
    assert.equal(ways.length, 0);
    const z = demSampler(dem);
    const east = z(CENTER[0], CENTER[1] + 1000 / (111320 * Math.cos((CENTER[0] * Math.PI) / 180)));
    assert.ok(z(...CENTER) > 74 && z(...CENTER) < 81, `${name}: toppen er ${z(...CENTER)}`);
    assert.ok(Math.abs(east - 30) < 1.5, `${name}: 1 km øst er ${east}`);
  }
});

test('tydelige feil når filen ikke kan brukes', async () => {
  const fails = (files, re) => assert.rejects(readGisFiles(files), re);
  await fails([file('marker_shp.shp')], /mangler koordinatsystem/);
  await fails([file('marker_shp.dbf')], /\.shp-filen sammen med/);
  await fails([text('kart.qgs', '<qgis/>')], /bare oppsettet/);
  await fails([text('kart.docx', 'x')], /Ukjent filtype/);
  await fails([text('kart.gpkg', 'ikke en database')], /ikke en gyldig GeoPackage/);
  await fails([text('kart.geojson', '{"type":"Feature","properties":{},"geometry":{"type":"Point","coordinates":[503000,6304000]}}')], /mangler koordinatsystem/);
  const cut = file('livo.gpkg');
  await fails([{ name: 'halv.gpkg', bytes: cut.bytes.slice(0, 4096) }], /./);
});

test('navn på lag og objekttyper viser hva det er på kartet', () => {
  assert.equal(kindOf({ objtype: 'VegSenterlinje' }), 'residential');
  assert.equal(kindOf({ objtype: 'ElvBekk' }), 'waterway');
  assert.equal(kindOf({}, 'gis_osm_buildings_a_free_1', true), 'building');
  assert.equal(kindOf({ fclass: 'footway' }), 'path');
  assert.equal(kindOf({ highway: 'primary' }, 'bygninger'), 'primary');
  assert.equal(kindOf({}, 'Mine funn'), 'other');
  assert.deepEqual(tableColumns('CREATE TABLE "Kart (nytt)" ("fid" INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, "geom" POLYGON, "a, b" TEXT(20))'), { names: ['fid', 'geom', 'a, b'], rowid: 0 });
});

test('felles grense mellom to flater tegnes én gang', () => {
  const sq = (x) => [[0, x], [0, x + 1], [1, x + 1], [1, x], [0, x]];
  const len = (ls) => ls.reduce((s, l) => s + l.length - 1, 0);
  const out = drawSharedOnce([sq(0), sq(1)]);
  assert.equal(len(out), 7);
  assert.equal(out.length, 2, 'den andre flaten er fortsatt én sammenhengende linje');
});

async function drawn(rotationDeg = 20) {
  const r = await readGisFiles([file('livo.gpkg'), file('raa.tif')]);
  const generator = getGenerator('qgisMap');
  const globals = { ...defaultGlobals(), mapPreset: 'custom', mapLat: 56.8801, mapLon: 9.0493, radiusKm: 1.6, rotationDeg };
  const mapData = { id: 'a', name: 'Prøve', ...r };
  const result = runPipeline({ generator, params: defaultParams(generator), globals, inputs: { mapData } });
  return { r, generator, globals, mapData, result };
}

test('Kart fra QGIS: ett pennelag per lag, med navn og farge fra QGIS', async () => {
  const { result } = await drawn();
  const by = Object.fromEntries(result.layers.map((l) => [l.name, l]));
  assert.equal(by.Kystlinje.color, '#1c7ed6');
  assert.equal(by.Veje.color, '#e8590c');
  assert.equal(by.Mange.color, '#111111', 'svart i QGIS blir svart på arket');
  assert.equal(new Set(['Kystlinje', 'Marker', 'Veje', 'Fund', 'Mange'].map((n) => by[n].color)).size, 5);
  assert.ok(result.mapFrame.exact);
});

test('tur-retur gjennom QGIS-filen: alt havner på samme sted på arket', async () => {
  for (const deg of [0, 20, 200]) {
    const { result, generator, globals, mapData } = await drawn(deg);
    const files = exportQgis({ layers: result.layers, mapFrame: result.mapFrame, mapData, own: new Set(mapData.ways), title: 'Prøve', baseName: 'prove' });
    const qgs = files.find((f) => f.name === 'prove.qgs').data;
    // Kart og tekst som er samlet på én penn, er en tegning og ikke pynt som skjules i QGIS
    const one = exportQgis({ layers: [{ ...result.layers[0], baseName: 'Kartinfo', mergedFrom: [{}, {}] }], mapFrame: result.mapFrame, mapData, baseName: 'prove' });
    assert.match(one.find((f) => /^lag\/01_/.test(f.name)).data, /"urtica":"tegning"/);
    // Pennen med egen bredde får den bredden i QGIS også
    const wide = exportQgis({ layers: result.layers.map((l, i) => (i ? l : { ...l, penWidthMm: 1.234 })), mapFrame: result.mapFrame, mapData, baseName: 'prove' });
    assert.match(wide.find((f) => f.name === 'prove.qgs').data, /1\.234/);
    assert.doesNotMatch(qgs, /1\.234/);
    for (const [, src] of qgs.matchAll(/<datasource>\.\/([^<]+)</g)) assert.ok(files.some((f) => f.name === src), src);
    for (const [, id] of qgs.matchAll(/<id>([^<]+)</g)) assert.ok(id.length > 10, 'QGIS hopper over korte id-er');
    const zip = buildZip(files);
    assert.equal((await unzip(zip)).length, files.length);
    const back = await readGisFiles([{ name: 'prove.zip', bytes: zip }]);
    assert.equal(back.frame.title, 'Prøve');
    assert.deepEqual(back.frame.sources, result.mapFrame.sources);
    assert.ok(Math.abs(back.frame.rotationDeg - deg) < 0.001, `${back.frame.rotationDeg}`);
    const g2 = { ...globals, mapLat: back.frame.lat, mapLon: back.frame.lon, radiusKm: back.frame.radiusKm, rotationDeg: back.frame.rotationDeg };
    const again = runPipeline({ generator, params: defaultParams(generator), globals: g2, inputs: { mapData: { id: 'b', name: 'Prøve', ...back } } });
    for (const l of again.layers.filter((x) => x.name !== 'Kartinfo')) {
      const old = result.layers.find((o) => o.name === l.name);
      assert.equal(l.color, old.color);
      const pts = old.polylines.flat();
      for (const [x, y] of l.polylines.flat()) assert.ok(pts.some((p) => Math.hypot(p[0] - x, p[1] - y) < 0.01), `${l.name} er flyttet`);
    }
  }
});

test('rammen kan flyttes og dreies i QGIS, og kan komme tilbake med ringen snudd', () => {
  const k = 111320 * Math.cos((57 * Math.PI) / 180);
  const at = (e, n) => [57 + n / 110540, 10 + e / k];
  const ring = [at(-1000, 1500), at(1000, 1500), at(1000, -1500), at(-1000, -1500)];
  const f = frameFromWay({ closed: true, coords: [...ring, ring[0]], tags: { rotasjon: 0, tittel: 'X' } });
  assert.ok(Math.abs(f.radiusKm - 1) < 0.001 && Math.abs(f.lat - 57) < 1e-6 && f.rotationDeg === 0);
  const r2 = [ring[2], ring[1], ring[0], ring[3]];
  assert.ok(Math.abs(frameFromWay({ closed: true, coords: [...r2, r2[0]], tags: { rotasjon: 0 } }).rotationDeg) < 0.01);
});

test('et kart som er flyttet, dreid eller kopiert på arket, meldes som unøyaktig', async () => {
  const { generator, globals, mapData } = await drawn();
  const run = (params, g = {}) => runPipeline({ generator, params: { ...defaultParams(generator), ...params }, globals: { ...globals, ...g }, inputs: { mapData } }).mapFrame.exact;
  assert.equal(run({ designOffsetXPct: 5 }), false);
  assert.equal(run({ designRotateDeg: 5 }), false);
  assert.equal(run({}, { symMode: 'mirror' }), false);
});

test('kildene følger med til QGIS, og egne data krediteres ikke OpenStreetMap', async () => {
  const { result, mapData } = await drawn();
  const osm = [{ kind: 'residential', closed: false, coords: [[56.88, 9.04], [56.881, 9.05]], name: 'Vej' }];
  const files = exportQgis({ layers: result.layers, mapFrame: result.mapFrame, mapData: { ...mapData, ways: osm }, baseName: 'x' });
  assert.match(files.at(-1).data, /OpenStreetMap contributors/);
  assert.match(files.at(-1).data, /Kartverket/);
  assert.ok(files.some((f) => f.name === 'lag/kartdata_veier.geojson'));
  // Kildene følger tegningen gjennom QGIS og tilbake
  const { generator, globals } = await drawn();
  const sourcesOf = (fileSources) => runPipeline({ generator, params: defaultParams(generator), globals, inputs: { mapData: { ...mapData, ownWays: true, demFromFile: true, fileSources } } }).mapFrame;
  assert.deepEqual(sourcesOf([]).sources, []);
  assert.deepEqual(sourcesOf(['dem']).sources, ['dem']);
  const own = exportQgis({ layers: result.layers, mapFrame: result.mapFrame, mapData: { ...mapData, demFromFile: true }, own: new Set(mapData.ways), baseName: 'x' });
  assert.doesNotMatch(own.at(-1).data, /OpenStreetMap|Kartverket/);
});
