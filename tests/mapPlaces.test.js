// tests/mapPlaces.test.js — kartdata som følger med, kystretting, stedsnavn og karttegn (27. des.).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseOverpassJson } from '../core/osmData.js';
import { MAP_PRESETS } from '../core/mapPresets.js';
import { landRaster, fixCoast, SEA_UNKNOWN } from '../core/coastFix.js';
import { parseLabels, formatLabels, placeLabels, clearBoxes } from '../core/mapLabels.js';
import { landPattern, hatchRings } from '../core/landPattern.js';
import { makeMapView } from '../core/geoProjection.js';
import { runPipeline } from '../core/pipeline.js';
import { defaultGlobals } from '../core/settings.js';
import { exportQgis } from '../core/gisExport.js';
import { readGisFiles } from '../core/gisImport.js';
import { GENERATORS, defaultParams } from '../generators/index.js';

const read = (id, part) => parseOverpassJson(JSON.parse(fs.readFileSync(new URL(`../assets/maps/${id}.${part}.json`, import.meta.url), 'utf8')));
const load = (p) => {
  const osm = read(p.id, 'osm');
  const byg = read(p.id, 'byg');
  return { id: p.id, name: p.name, dem: null, ways: [...osm.ways, ...byg.ways], names: osm.names, trees: osm.trees, land: osm.land, tracks: [], points: [] };
};
const run = (id, mapData, params = {}, globals = {}) => {
  const generator = GENERATORS.find((g) => g.meta.id === id);
  const p = MAP_PRESETS.find((x) => x.id === mapData.id);
  return runPipeline({ generator, params: { ...defaultParams(generator), ...params }, globals: { ...defaultGlobals(), mapPreset: p.id, mapLat: p.lat, mapLon: p.lon, radiusKm: p.radiusKm, ...globals }, inputs: { mapData } });
};

test('hvert ferdig område har kyst, navn, veier eller stier, og bygninger, og tegner gatekart og bygningskart', () => {
  for (const p of MAP_PRESETS) {
    const d = load(p);
    assert.ok(d.land.rings.length && d.names.length > 10, p.id);
    const kinds = new Set(d.ways.map((w) => w.kind));
    for (const k of ['building', 'path', 'water']) assert.ok(kinds.has(k), `${p.id} mangler ${k}`);
    for (const g of ['streetMap', 'figureGround']) {
      const n = run(g, d).layers.filter((l) => l.name !== 'Kartinfo').reduce((s, l) => s + l.polylines.length, 0);
      assert.ok(n > 30, `${g} på ${p.id}: ${n} linjer`);
    }
  }
});

test('kysten i høydedataene følger landflatene, og ukjent dybde blir ikke til et dybdetall', () => {
  const sq = [[[10.4, 55.4], [10.4, 55.6], [10.6, 55.6], [10.6, 55.4], [10.4, 55.4]].map(([x, y]) => [y, x])];
  const h = (e) => fixCoast(() => e, landRaster({ frame: [55, 10, 56, 11], rings: sq }, 400));
  assert.equal(h(-3)(55.5, 10.5), 1, 'land som lå under havet, løftes');
  assert.equal(h(40)(55.5, 10.5), 40);
  assert.equal(h(5)(55.2, 10.2), SEA_UNKNOWN, 'hav som lå over null, senkes');
  assert.equal(h(-12)(55.2, 10.2), -12, 'kjente dybder beholdes');
  assert.equal(h(7)(58, 10), 7, 'utenfor området røres ingenting');
});

test('stedsnavn: egne tekster, skjulte navn og egne navn lagres og leses trygt', () => {
  const l = { edits: { Byrum: { t: 'Min by', p: [57.123456789, 11] }, Hals: { h: 1 }, Tom: {} }, own: [{ t: 'Hytta', p: [57.2, 11], s: 1 }] };
  const back = parseLabels(formatLabels(l));
  assert.deepEqual(back.edits, { Byrum: { t: 'Min by', p: [57.12346, 11] }, Hals: { h: 1 } });
  assert.deepEqual(back.own, l.own);
  assert.equal(formatLabels({ edits: {}, own: [] }), '');
  for (const bad of ['', '{', 'null', '[]', '{"edits":5,"own":{}}', '{"own":[{"t":1},{"t":"a","p":["x",2]}],"edits":{"A":null,"B":{"p":[1]}}}']) assert.deepEqual(parseLabels(bad), { edits: {}, own: [] }, bad);
  assert.equal({}.t, undefined);
});

test('stedsnavn legges uten overlapp innenfor arket, og endringene følger med i tegningen', () => {
  const d = load(MAP_PRESETS.find((p) => p.id === 'laeso'));
  const boundsMm = { x: 20, y: 20, w: 170, h: 257 };
  const view = makeMapView({ lat: 57.27, lon: 11.03, radiusKm: 11.5, scaleMode: 'radius', rotationDeg: 0, boundsMm });
  const at = (level, labels = '') => placeLabels({ names: d.names, view, bounds: boundsMm, level, labels });
  assert.equal(at('none').length, 0);
  assert.ok(at('main').length < at('more').length && at('more').length < at('all').length);
  const all = at('all');
  for (const [i, a] of all.entries()) {
    assert.ok(a.box.x >= boundsMm.x - 0.1 && a.box.x + a.box.w <= boundsMm.x + boundsMm.w + 0.1);
    for (const b of all.slice(i + 1)) assert.ok(!(a.box.x < b.box.x + b.box.w && a.box.x + a.box.w > b.box.x && a.box.y < b.box.y + b.box.h && a.box.y + a.box.h > b.box.y), `${a.text} og ${b.text}`);
  }
  const mapLabels = formatLabels({ edits: { Byrum: { t: 'Min by' }, 'Vesterø Havn': { h: 1 } }, own: [{ t: 'Hytta', p: [57.3, 11.1], s: 2 }] });
  const r = run('streetMap', d, {}, { mapNames: 'main', mapLabels, mapTitleText: 'Ferieøya' });
  const texts = r.mapLabels.map((l) => l.text);
  assert.ok(texts.includes('Min by') && texts.includes('Hytta'));
  assert.ok(!texts.includes('Byrum') && !texts.includes('Vesterø Havn'));
  assert.ok(r.layers.some((l) => l.name === 'Stedsnavn' && l.polylines.length));
});

test('fri plass bak navnene: linjen deles der ruten ligger', () => {
  const out = clearBoxes([[[0, 0], [10, 0]]], [{ x: 4, y: -1, w: 2, h: 2 }]);
  assert.equal(out.length, 2);
  assert.ok(Math.abs(out[0].at(-1)[0] - 4) < 1e-6 && Math.abs(out[1][0][0] - 6) < 1e-6);
});

test('karttegn og skravering holder seg inne i flatene, også når de har hull', () => {
  const ring = (a, b) => [[a, a], [b, a], [b, b], [a, b], [a, a]];
  const rings = [ring(0, 60), ring(20, 40)];
  const h = hatchRings(rings, 0, 2);
  assert.ok(h.length > 20);
  const mids = h.map(([p, q]) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]);
  assert.ok(mids.every(([x, y]) => !(x > 20 && x < 40 && y > 20 && y < 40)));
  assert.ok(landPattern([rings[0]], 'forest', { x: 0, y: 0, w: 60, h: 60 }, 5, 2).length > 20);
});

test('stedsnavn og naturtyper overlever turen til QGIS og tilbake', async () => {
  const d = load(MAP_PRESETS.find((p) => p.id === 'livo'));
  const r = run('streetMap', d);
  const files = exportQgis({ layers: r.layers, mapFrame: r.mapFrame, mapData: d, baseName: 'x' });
  const enc = new TextEncoder();
  const back = await readGisFiles(files.filter((f) => f.name.endsWith('.geojson')).map((f) => ({ name: f.name, bytes: typeof f.data === 'string' ? enc.encode(f.data) : f.data })));
  const livo = d.names.find((n) => n[2] === 'Livø');
  assert.deepEqual(back.names.find((n) => n[2] === 'Livø').slice(2), livo.slice(2));
  assert.equal(back.points.length, 0, 'navnene blir ikke til punktmerker');
  assert.ok(back.ways.some((w) => w.cover === 'forest'));
});
