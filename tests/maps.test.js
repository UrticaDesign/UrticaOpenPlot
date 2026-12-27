import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GENERATORS, defaultParams } from '../generators/index.js';
import { runPipeline } from '../core/pipeline.js';
import { defaultGlobals } from '../core/settings.js';
import { makeMapView, lonLatToPixel, inScandinavia, formatLatLon, haversineM } from '../core/geoProjection.js';
import { decodeTerrarium, demSampler, tilesFor } from '../core/elevation.js';
import { parseMapFile, parseOverpassJson, mergeWays, classifyTags } from '../core/osmData.js';
import { textPolylines, textWidth } from '../core/strokeFont.js';
import { maskPolygon, clipToConvex } from '../core/mapGeometry.js';
import { linkOwnFill } from '../core/ownFill.js';
import { MAP_PRESETS } from '../core/mapPresets.js';

const LAT = 60.0;
const LON = 10.0;

/** Syntetisk høydemodell: en åsrygg som går ned i havet mot sør. */
function syntheticDem() {
  const zoom = 12;
  const [cx, cy] = lonLatToPixel(LON, LAT, zoom);
  const w = 700;
  const h = 700;
  const x0 = Math.floor(cx - w / 2);
  const y0 = Math.floor(cy - h / 2);
  const data = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const dx = (x - w / 2) / 120;
      const dy = (y - h / 2) / 120;
      data[y * w + x] = Math.round(900 * Math.exp(-(dx * dx + dy * dy)) + 30 * Math.sin(x / 17) - dy * 120 - 40);
    }
  return { zoom, x0, y0, w, h, data };
}

/** Et lite gatenett med bygninger rundt sentrum. */
function syntheticWays() {
  const ways = [];
  const d = 0.004;
  for (let i = -5; i <= 5; i++) {
    ways.push({ kind: i % 5 === 0 ? 'primary' : 'residential', closed: false, coords: [[LAT + i * d * 0.5, LON - 0.03], [LAT + i * d * 0.5, LON + 0.03]] });
    ways.push({ kind: 'residential', closed: false, coords: [[LAT - 0.015, LON + i * d], [LAT + 0.015, LON + i * d]] });
  }
  for (let i = -4; i < 4; i++)
    for (let j = -4; j < 4; j++) {
      const la = LAT + i * d * 0.5 + 0.0004;
      const lo = LON + j * d + 0.0008;
      ways.push({ kind: 'building', closed: true, coords: [[la, lo], [la, lo + 0.002], [la + 0.0012, lo + 0.002], [la + 0.0012, lo], [la, lo]] });
    }
  ways.push({ kind: 'water', closed: true, coords: [[LAT - 0.01, LON - 0.02], [LAT - 0.01, LON - 0.01], [LAT - 0.005, LON - 0.01], [LAT - 0.01, LON - 0.02]] });
  return ways;
}

const track = Array.from({ length: 80 }, (_, i) => [LAT - 0.02 + i * 0.0005, LON - 0.03 + i * 0.0008 + 0.002 * Math.sin(i / 5), 100 + i * 5]);
const mapData = { id: 'syn', name: 'Testby', dem: syntheticDem(), ways: syntheticWays(), tracks: [track], layers: [{ name: 'Fra QGIS', color: null, role: '', ways: syntheticWays(), points: [] }] };
const mapGlobals = { ...defaultGlobals(), seed: 11, mapPreset: 'custom', mapLat: LAT, mapLon: LON, radiusKm: 2 };

test('projeksjon: midtpunkt i sentrum, project/unproject går tur-retur', () => {
  const b = { x: 20, y: 20, w: 170, h: 257 };
  const v = makeMapView({ lat: LAT, lon: LON, radiusKm: 2, scaleMode: 'radius', rotationDeg: 30, boundsMm: b });
  const [x, y] = v.project(LAT, LON);
  assert.ok(Math.abs(x - 105) < 1e-6 && Math.abs(y - 148.5) < 1e-6);
  const [la, lo] = v.unproject(...v.project(60.01, 10.02));
  assert.ok(Math.abs(la - 60.01) < 1e-7 && Math.abs(lo - 10.02) < 1e-7);
  // Radius 2 km = halve den korteste siden
  assert.ok(Math.abs(v.mmPerMeter * 2000 - 85) < 1e-6);
  const s = makeMapView({ lat: LAT, lon: LON, scaleMode: 'scale', scaleDenominator: 50000, boundsMm: b });
  assert.equal(Math.round(s.scaleDenominator), 50000);
  assert.ok(inScandinavia(59.9, 10.7) && !inScandinavia(48.8, 2.3));
  assert.match(formatLatLon(59.9, 10.7), /59\.9000° N, 10\.7000° Ø/);
  assert.ok(Math.abs(haversineM(60, 10, 61, 10) - 111195) < 200);
});

test('høydedata: Terrarium-dekoding og bilineær sampling', () => {
  // 100 m = R 128, G 100, B 0
  const rgba = new Uint8ClampedArray([128, 100, 0, 255, 127, 156, 0, 255]);
  assert.deepEqual([...decodeTerrarium(rgba, 2, 1)], [100, -100]);
  const s = demSampler(mapData.dem);
  assert.ok(s(LAT, LON) > 700);
  assert.ok(Number.isNaN(s(LAT + 5, LON)));
  const t = tilesFor(LAT, LON, 5, 600);
  assert.ok(t.w >= 600 && t.tiles.length > 0);
});

test('ferdige områder ligger i Skandinavia og har høydedata som dekker midtpunktet', () => {
  for (const p of MAP_PRESETS) {
    assert.ok(inScandinavia(p.lat, p.lon), p.id);
    const [px, py] = lonLatToPixel(p.lon, p.lat, p.dem.zoom);
    assert.ok(px > p.dem.x0 && px < p.dem.x0 + p.dem.w && py > p.dem.y0 && py < p.dem.y0 + p.dem.h, p.id);
  }
});

test('OSM, Overpass, GeoJSON og GPX leses', () => {
  const xml = `<osm><node id="1" lat="60" lon="10"/><node id="2" lat="60.01" lon="10"/><node id="3" lat="60.01" lon="10.01"/>
  <way id="9"><nd ref="1"/><nd ref="2"/><nd ref="3"/><tag k="highway" v="residential"/></way></osm>`;
  const a = parseMapFile(xml, 'x.osm');
  assert.equal(a.ways.length, 1);
  assert.equal(a.ways[0].kind, 'residential');
  const b = parseOverpassJson({ elements: [{ type: 'way', tags: { building: 'yes' }, geometry: [{ lat: 60, lon: 10 }, { lat: 60, lon: 10.001 }, { lat: 60.001, lon: 10.001 }, { lat: 60, lon: 10 }] }] });
  assert.equal(b.ways[0].kind, 'building');
  const geo = parseMapFile(JSON.stringify({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: { waterway: 'river' }, geometry: { type: 'LineString', coordinates: [[10, 60], [10.1, 60.1]] } }] }), 'x.geojson');
  assert.equal(geo.ways[0].kind, 'waterway');
  assert.deepEqual(geo.ways[0].coords[0], [60, 10]);
  const gpx = parseMapFile('<gpx><trk><name>Tur</name><trkseg><trkpt lat="60" lon="10"><ele>5</ele></trkpt><trkpt lat="60.1" lon="10.1"/></trkseg></trk></gpx>', 't.gpx');
  assert.equal(gpx.kind, 'gpx');
  assert.equal(gpx.name, 'Tur');
  assert.deepEqual(gpx.tracks[0][0], [60, 10, 5]);
  assert.equal(classifyTags({ highway: 'motorway' }), 'motorway');
  assert.throws(() => parseMapFile('hei', 'x.txt'));
});

test('sammenhengende veier slås sammen', () => {
  const ways = [
    { kind: 'residential', closed: false, coords: [[0, 0], [0, 1]] },
    { kind: 'residential', closed: false, coords: [[0, 1], [0, 2]] },
    { kind: 'residential', closed: false, coords: [[0, 3], [0, 2]] },
    { kind: 'primary', closed: false, coords: [[5, 5], [5, 6]] },
  ];
  const m = mergeWays(ways);
  assert.equal(m.filter((w) => w.kind === 'residential').length, 1);
  assert.equal(m.find((w) => w.kind === 'residential').coords.length, 4);
});

test('strekfont og maske', () => {
  const t = textPolylines('ÅLESUND 62°', 10, 20, 4);
  assert.ok(t.length > 10);
  assert.ok(textWidth('AB', 4) > textWidth('A', 4));
  const b = { x: 0, y: 0, w: 100, h: 100 };
  const circle = maskPolygon('circle', b);
  const clipped = clipToConvex([[[-50, 50], [150, 50]]], circle);
  assert.equal(clipped.length, 1);
  assert.ok(Math.abs(clipped[0][0][0] - 0) < 0.1 && Math.abs(clipped[0].at(-1)[0] - 100) < 0.1);
});

const MAP_GENS = GENERATORS.filter((g) => g.meta.usesMap);

test('kartgeneratorer uten kartdata melder fra', () => {
  const r = runPipeline({ generator: MAP_GENS[0], params: defaultParams(MAP_GENS[0]), globals: mapGlobals });
  assert.equal(r.missingMap, true);
});

for (const gen of MAP_GENS) {
  test(`${gen.meta.id}: kart gir linjer innenfor marg, deterministisk`, () => {
    const params = defaultParams(gen);
    const run = (g) => runPipeline({ generator: gen, params, globals: g, inputs: { mapData } });
    const a = run(mapGlobals);
    const b = run(mapGlobals);
    assert.deepEqual(a.layers, b.layers);
    const content = a.layers.filter((l) => l.name !== 'Kartinfo');
    assert.ok(content.reduce((n, l) => n + l.polylines.length, 0) > 0, 'genererer kartlinjer');
    const { x, y, w, h } = a.paper.boundsMm;
    for (const l of a.layers)
      for (const pl of l.polylines)
        for (const [px, py] of pl) {
          assert.ok(Number.isFinite(px) && Number.isFinite(py));
          // Kartinfo (navn, koordinater, målestokk) står i margen under kartet, men på arket
          if (l.name === 'Kartinfo') assert.ok(px >= 0 && px <= a.paper.widthMm && py >= 0 && py <= a.paper.heightMm);
          else assert.ok(px >= x - 0.01 && px <= x + w + 0.01 && py >= y - 0.01 && py <= y + h + 0.01, l.name);
        }
  });

  test(`${gen.meta.id}: sirkelmaske, rotasjon og alle valg`, () => {
    const g = { ...mapGlobals, maskShape: 'circle', maskOutline: true, rotationDeg: 33, showNorthArrow: true };
    const r = runPipeline({ generator: gen, params: defaultParams(gen), globals: g, inputs: { mapData } });
    const b = r.mapFrame.boundsMm;
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;
    const rad = Math.min(b.w, b.h) / 2;
    for (const l of r.layers.filter((l) => l.name !== 'Kartinfo'))
      for (const pl of l.polylines) for (const [px, py] of pl) assert.ok(Math.hypot(px - cx, py - cy) <= rad + 0.05);
    for (const def of gen.meta.params.filter((d) => d.type === 'select'))
      for (const opt of def.options) {
        const rr = runPipeline({ generator: gen, params: { ...defaultParams(gen), [def.key]: opt }, globals: mapGlobals, inputs: { mapData } });
        assert.ok(rr.layers.length > 0, `${def.key}=${opt}`);
      }
  });
}

test('kart: kildehenvisning følger dataene generatoren faktisk bruker', async () => {
  const { mapCreditText } = await import('../core/mapGeometry.js');
  assert.equal(mapCreditText(new Set()), '');
  assert.match(mapCreditText(new Set(['osm'])), /OPENSTREETMAP/);
  assert.match(mapCreditText(new Set(['dem'])), /KARTVERKET/);
  const topo = GENERATORS.find((g) => g.meta.id === 'topoContours');
  const street = GENERATORS.find((g) => g.meta.id === 'streetMap');
  const count = (r) => r.layers.find((l) => l.name === 'Kartinfo')?.polylines.length || 0;
  const on = runPipeline({ generator: topo, params: defaultParams(topo), globals: mapGlobals, inputs: { mapData } });
  const off = runPipeline({ generator: topo, params: defaultParams(topo), globals: { ...mapGlobals, showMapCredit: false }, inputs: { mapData } });
  assert.ok(count(on) > count(off) + 20);
  const st = runPipeline({ generator: street, params: defaultParams(street), globals: mapGlobals, inputs: { mapData } });
  assert.ok(count(st) > 0);
});

test('worldMap: verden, Europa og globus gir linjer innenfor arket, uten hopp over sømmen', async () => {
  const W = await import('../generators/worldMap.js');
  const b = { x: 10, y: 10, w: 277, h: 190 };
  const base = Object.fromEntries(W.meta.params.filter((p) => p.key).map((p) => [p.key, p.default]));
  for (const extra of [{}, { centerLon: 150 }, { region: 'europe' }, { region: 'globe' }, { projection: 'mollweide', centerLon: -90 }, { rippleCount: 3 }]) {
    const layers = W.generate({ boundsMm: b, params: { ...base, ...extra } });
    const coast = layers.find((l) => l.name === 'Kyst');
    assert.ok(coast && coast.polylines.length > 20, JSON.stringify(extra));
    for (const l of layers)
      for (const pl of l.polylines)
        for (let i = 0; i < pl.length; i++) {
          const [x, y] = pl[i];
          assert.ok(Number.isFinite(x) && x >= b.x - 0.01 && x <= b.x + b.w + 0.01 && y >= b.y - 0.01 && y <= b.y + b.h + 0.01, 'utenfor arket');
          if (i && l.name !== 'Gradnett') assert.ok(Math.hypot(x - pl[i - 1][0], y - pl[i - 1][1]) < 60, `langt hopp i ${l.name} ${JSON.stringify(extra)}`);
        }
  }
});

test('byplan: skraveringen i byggene styres også fra «Fyll og skravering»', () => {
  const generator = GENERATORS.find((g) => g.meta.id === 'figureGround');
  const params = { ...defaultParams(generator), fillBuildingsWithHatch: true };
  const go = (g) => runPipeline({ generator, params, globals: { ...mapGlobals, ...g }, inputs: { mapData } }).layers;
  const e = { generatorId: 'figureGround', params };
  const linked = linkOwnFill([e], e, { ...mapGlobals });
  const n = (layers) => layers.find((l) => l.name === 'Skravur').polylines.length;
  assert.deepEqual(go(linked).map((l) => l.polylines), go({}).map((l) => l.polylines));
  assert.ok(n(go({ ...linked, fillInsetMm: 0.8 })) < n(go({})));
  assert.ok(n(go({ ...linked, fillInsetMm: 0.1 })) > 0);
});

test('kart: all tekst under kartet står innenfor margene på alle formater, og ikke oppå kartet', () => {
  const gens = GENERATORS.filter((g) => g.meta.usesMap);
  const longTitle = 'Et ganske langt eget navn på et sted med mange ord i seg';
  const setups = [];
  for (const paperFormat of ['A6', 'A5', 'A4', 'A3', 'A2', 'SQ15', 'DL'])
    for (const orientation of ['portrait', 'landscape'])
      for (const m of [0, 5, 10, 25])
        for (const extra of [{}, { mapTitleText: longTitle, mapSubtitleText: longTitle, mapTextScale: 3 }, { mapTextScale: 0.3, showTitle: false }, { multiUpCols: 2, multiUpRows: 2 }])
          setups.push({ paperFormat, orientation, marginTopMm: m, marginRightMm: m, marginBottomMm: m, marginLeftMm: m, ...extra });
  setups.forEach((g, i) => {
    const gen = gens[i % gens.length]; // alle kartene etter tur
    const r = runPipeline({ generator: gen, params: defaultParams(gen), globals: { ...mapGlobals, ...g }, inputs: { mapData } });
    const b = r.paper.boundsMm;
    const f = r.mapFrame.boundsMm;
    const what = `${gen.meta.id} ${JSON.stringify(g)}`;
    const pts = r.layers.find((l) => (l.baseName || l.name) === 'Kartinfo').polylines.flat();
    for (const [x, y] of pts) assert.ok(x >= b.x - 0.1 && x <= b.x + b.w + 0.1 && y >= b.y - 0.1 && y <= b.y + b.h + 0.1, `${what}: ${x.toFixed(1)}, ${y.toFixed(1)}`);
    if (r.mapFrame.exact) for (const [, y] of pts) assert.ok(y >= f.y + f.h - 0.1, `${what}: teksten står i kartet`);
    assert.ok(f.h > b.h * 0.3, what);
  });
});

test('kart: kartet får hele feltet når all tekst er slått av', () => {
  const topo = GENERATORS.find((g) => g.meta.id === 'topoContours');
  const off = { showTitle: false, showCoordinates: false, showScaleBar: false, showMapCredit: false };
  const r = runPipeline({ generator: topo, params: defaultParams(topo), globals: { ...mapGlobals, ...off }, inputs: { mapData } });
  assert.deepEqual(r.mapFrame.boundsMm, r.paper.boundsMm);
});

test('store kartfiler: et spor på 150 000 punkter og 150 000 gater stopper ikke tegningen', () => {
  const run = (id, mapData) => {
    const generator = GENERATORS.find((g) => g.meta.id === id);
    return runPipeline({ generator, params: defaultParams(generator), globals: { ...defaultGlobals(), mapPreset: 'custom', mapLat: LAT, mapLon: LON, radiusKm: 5 }, inputs: { mapData } });
  };
  const n = 150000;
  const track = Array.from({ length: n }, (_, i) => [LAT + 0.02 * Math.sin(i / 9000), LON + 0.04 * Math.cos(i / 7000), 100 + 50 * Math.sin(i / 500)]);
  const gpx = run('gpxTrack', { id: 'g', dem: syntheticDem(), ways: [], tracks: [track], points: [] });
  assert.ok(gpx.layers.some((l) => /Høydeprofil/.test(l.name)));
  // Gatene ligger hver for seg, så de ikke slås sammen til få linjer før de legges i laget
  const ways = Array.from({ length: n }, (_, i) => {
    const la = LAT - 0.03 + (0.06 * (i % 400)) / 400;
    const lo = LON - 0.05 + (0.1 * Math.floor(i / 400)) / 375;
    return { kind: 'residential', closed: false, coords: [[la, lo], [la + 0.00005, lo + 0.0001]] };
  });
  const streets = GENERATORS.find((g) => g.meta.id === 'streetMap');
  assert.ok(streets.generate({ boundsMm: { x: 0, y: 0, w: 200, h: 280 }, params: defaultParams(streets), mapData: { ways, project: (k) => (k.includes('residential') ? ways.map((w) => w.coords) : []) } }).length);
});
