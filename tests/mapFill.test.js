// tests/mapFill.test.js — kartet som låst grunnlag: områder, sashiko, låsing og andre tegninger i kartet (27. des.).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseOverpassJson } from '../core/osmData.js';
import { MAP_PRESETS } from '../core/mapPresets.js';
import { buildMapAreas, groupRings, FILL_AREAS, AREAS, PLACE_AREAS, mapPlaceOf } from '../core/mapAreas.js';
import { SASHIKO, sashikoLines, stitchLine } from '../core/sashiko.js';
import { MIXED_FILLS, FILL_PATTERNS } from '../core/fillEngine.js';
import { runPipeline } from '../core/pipeline.js';
import { defaultGlobals as newGlobals } from '../core/settings.js';
import { getGenerator, defaultParams } from '../generators/index.js';

// Testene måler strekene i mønsteret, så de holdes hver for seg i stedet for å bindes til lange linjer
const defaultGlobals = () => ({ ...newGlobals(), penLiftMode: 'ends' });

const read = (id, part) => parseOverpassJson(JSON.parse(fs.readFileSync(new URL(`../assets/maps/${id}.${part}.json`, import.meta.url), 'utf8')));
const load = (id) => {
  const osm = read(id, 'osm');
  return { id, name: id, dem: null, ways: [...osm.ways, ...read(id, 'byg').ways], names: osm.names, trees: osm.trees, land: osm.land, tracks: [], points: [] };
};
const livo = load('livo');
const entry = (id, params = {}, shapeArea = 'global') => ({ generator: getGenerator(id), params: { ...defaultParams(getGenerator(id)), ...params }, label: id, shapeArea });
const run = (stack, globals = {}, mapData = livo) => {
  const p = MAP_PRESETS.find((x) => x.id === mapData.id);
  return runPipeline({ generator: stack[0].generator, params: stack[0].params, stack, globals: { ...defaultGlobals(), mapPreset: p.id, mapLat: p.lat, mapLon: p.lon, radiusKm: p.radiusKm, ...globals }, inputs: { mapData } });
};
const layer = (r, name) => JSON.stringify(r.layers.find((l) => l.name === name)?.polylines);

// Et lite kart i mm: 100 × 100 land med en innsjø med øy, og skog som ligger delvis over innsjøen
const sq = (a, b) => [[a, a], [b, a], [b, b], [a, b], [a, a]];
const way = (kind, ring, more = {}) => ({ kind, closed: true, coords: ring, ...more });
const small = (ways) => ({
  view: { project: (x, y) => [x, y], unproject: (x, y) => [x, y] }, ways, elevation: null, project: () => [],
  projectLand: () => ({ rings: [sq(10, 90)], frame: sq(-5, 200) }),
});
const b = { x: 0, y: 0, w: 100, h: 100 };

test('hvert punkt hører til ett område, hull blir åpne, og flater oppå hverandre opphever ikke hverandre', () => {
  const m = small([way('water', sq(30, 60)), way('water', sq(40, 50)), way('park', sq(20, 45), { cover: 'forest' }), way('park', sq(70, 85), { cover: 'park', name: 'A' }), way('nature', sq(74, 80), { cover: 'park', name: 'B' })]);
  const a = buildMapAreas(m, b);
  assert.equal(a.at(5.1, 5.2), 'sea');
  assert.equal(a.at(12.1, 80.2), 'land');
  assert.equal(a.at(25.1, 26.2), 'forest');
  assert.equal(a.at(35.1, 36.2), 'lake', 'innsjøen ligger over skogen');
  assert.equal(a.at(43.1, 44.2), 'forest', 'øya i innsjøen');
  assert.equal(a.at(47.1, 48.2), 'land');
  assert.equal(a.at(77.1, 77.2), 'open', 'en park i parken er ikke et hull');
  assert.equal(groupRings([{ kind: 'x', pl: sq(0, 9) }, { kind: 'x', pl: sq(2, 4) }]).length, 1);
});

test('streker deles nøyaktig ved grensen, og bitene til sammen er hele streken', () => {
  const a = buildMapAreas(small([way('water', sq(30, 60))]), b);
  const line = [[[0, 45.3], [100, 45.3]]];
  const lake = a.clip(line, ['lake']);
  assert.equal(lake.length, 1);
  assert.ok(Math.abs(lake[0][0][0] - 30) < 1e-6 && Math.abs(lake[0].at(-1)[0] - 60) < 1e-6);
  const len = (pls) => pls.reduce((s, pl) => s + Math.abs(pl.at(-1)[0] - pl[0][0]), 0);
  assert.ok(Math.abs(AREAS.reduce((s, k) => s + len(a.clip(line, [k])), 0) - 100) < 1e-6);
});

test('utenfor kartdataene er det ikke hav, og uten kart over land brukes høydene', () => {
  const m = small([]);
  m.projectLand = () => ({ rings: [sq(10, 40)], frame: sq(-5, 60) });
  assert.equal(buildMapAreas(m, b).at(80.1, 80.2), null);
  const h = small([]);
  h.projectLand = () => null;
  h.elevation = (x) => (x < 50 ? 5 : -5);
  const a = buildMapAreas(h, b);
  assert.equal(a.at(20.1, 50.2), 'land');
  assert.equal(a.at(80.1, 50.2), 'sea');
});

test('sashiko: hele sting som ikke rører hverandre, og «Blandet» velger blant de gamle mønstrene', () => {
  const s = stitchLine([[0, 0], [30, 0]], 2, 1);
  assert.equal(s.length, 10);
  assert.ok(s[0][0][0] > 0.4 && s.at(-1)[1][0] < 29.6, 'luft i begge ender');
  for (const k of SASHIKO) {
    const lines = sashikoLines(k, b, { sizeMm: 10 }, () => 0.3);
    assert.ok(lines.length > 50 && lines.flat().every((q) => q.every(Number.isFinite)), k);
    const keys = lines.map((pl) => [pl[0], pl.at(-1)].map((q) => q.map((v) => v.toFixed(3)).join()).sort().join('|'));
    assert.equal(new Set(keys).size, keys.length, `${k}: samme strek to ganger`);
    assert.ok(FILL_PATTERNS.includes(k) && !MIXED_FILLS.includes(k));
  }
});

test('kart med mønsterfyll: alle mønstrene holder seg i sitt område, og alle ferdige områder gir fyll', () => {
  const p = MAP_PRESETS.find((x) => x.id === 'livo');
  assert.ok(FILL_AREAS.every((a) => `${a}Pattern` in entry('mapFill').params), p.id);
  for (const { id } of MAP_PRESETS) {
    const r = run([entry('mapFill')], {}, id === 'livo' ? livo : load(id));
    assert.ok(r.layers.some((l) => l.name === 'Omriss') && r.layers.some((l) => ['Vann', 'Land'].includes(l.name) && l.polylines.length > 100), id);
  }
});

test('kartet er uforanderlig: seed, effekter, symmetri og harmonisering endrer bare mønstrene', () => {
  const one = run([entry('mapFill', { seaPattern: 'hitomezashi' })]);
  for (const [why, g] of Object.entries({ seed: { seed: 777 }, effekt: { fx1Type: 'noise' }, symmetri: { symMode: 'mirror-x' }, harmoni: { harmony: 'strong' }, hånd: { handStyle: 'child' }, skygge: { advSource: 'auto', advStyle: 'patches', handStyle: 'child' } })) {
    const r = run([entry('mapFill', { seaPattern: 'hitomezashi' })], g);
    assert.equal(layer(r, 'Omriss'), layer(one, 'Omriss'), why);
  }
  assert.notEqual(layer(run([entry('mapFill', { seaPattern: 'hitomezashi' })], { seed: 777 }), 'Vann'), layer(one, 'Vann'));
});

test('låst kart: flytting og effekter virker ikke på et vanlig kart, og uten lås virker de som før', () => {
  const moved = { designScalePct: 70, designRotateDeg: 20, designOffsetXPct: 10 };
  const plain = run([entry('streetMap')]);
  const names = plain.layers.filter((l) => l.polylines.length).map((l) => l.name);
  const locked = run([entry('streetMap', moved)], { mapLocked: true, fx1Type: 'noise' });
  for (const n of names) assert.equal(layer(locked, n), layer(plain, n), n);
  const byHand = run([entry('streetMap')], { mapLocked: true, handStyle: 'child' });
  for (const n of names.filter((q) => q !== 'Kartinfo')) assert.equal(layer(byHand, n), layer(plain, n), `hånd: ${n}`);
  const open = run([entry('streetMap', moved)], { fx1Type: 'noise' });
  assert.notEqual(layer(open, names[0]), layer(plain, names[0]));
});

test('en annen tegning kan legges i et område på kartet, også når ingen andre lag er kart', () => {
  assert.equal(mapPlaceOf('map:sea'), 'sea');
  for (const bad of ['map:constructor', 'map:', 'shape:circle', null]) assert.equal(mapPlaceOf(bad), null);
  const all = run([entry('streetMap'), entry('flowField')]);
  const count = (r) => r.layers.filter((l) => l.stackIndex === 1).reduce((s, l) => s + l.polylines.reduce((q, pl) => q + pl.reduce((t, c, i) => (i ? t + Math.hypot(c[0] - pl[i - 1][0], c[1] - pl[i - 1][1]) : 0), 0), 0), 0);
  const part = (place) => count(run([entry('streetMap'), entry('flowField', {}, place)]));
  const sea = part('map:water'), dry = part('map:dry');
  assert.ok(sea > 0 && dry > 0 && Math.abs(sea + dry - count(all)) < count(all) * 0.02);
  const alone = run([entry('schotter', {}, 'map:sea'), entry('flowField', {}, 'map:forest')]);
  assert.ok(alone.layers.some((l) => l.stackIndex === 0 && l.polylines.length) && !alone.missingMap);
  assert.ok(Object.values(PLACE_AREAS).flat().every((k) => AREAS.includes(k)));
});
