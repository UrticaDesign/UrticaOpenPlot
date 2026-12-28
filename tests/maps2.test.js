import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeMapView } from '../core/geoProjection.js';
import { createRng } from '../core/prng.js';
import { fillDepressions, flowAccumulation, niceStep } from '../core/demTools.js';
import { textOnArc } from '../core/strokeFont.js';

// Syntetisk øy: en åsrygg midt i kartet, hav rundt (ned til −30 m)
const b = { x: 10, y: 10, w: 190, h: 277 };
const view = makeMapView({ lat: 60, lon: 10, radiusKm: 3, scaleMode: 'radius', boundsMm: b });
const elevation = (lat, lon) => {
  const dy = (lat - 60) * 111, dx = (lon - 10) * 55;
  const r = Math.hypot(dx * 0.8, dy);
  return 120 * Math.exp(-(r * r) / 2) + 15 * Math.sin(dx * 3) - 30 * Math.min(1, Math.max(0, r - 1.6));
};
const map = { view, elevation, ways: [], name: 'Testøy', project: () => [], simplifyMm: 0.1 };
const base = (G) => Object.fromEntries(G.meta.params.filter((d) => d.key).map((d) => [d.key, d.default]));
const inside = (layers) => layers.every((l) => l.polylines.every((pl) => pl.every(([x, y]) => Number.isFinite(x) && x >= b.x - 0.6 && x <= b.x + b.w + 0.6 && y >= b.y - 0.6 && y <= b.y + b.h + 0.6)));

for (const id of ['orienteeringMap', 'seaChart', 'reliefMap', 'riverMap', 'circleMap']) {
  test(`${id}: tegner innenfor arket fra høydedata`, async () => {
    const G = await import(`../generators/${id}.js`);
    const layers = G.generate({ boundsMm: b, params: { ...base(G), controls: 5 }, mapData: map, rng: createRng(4) });
    assert.ok(layers.length >= 2, id);
    assert.ok(layers.some((l) => l.polylines.length > 5), id);
    assert.ok(inside(layers.filter((l) => !/Ring/.test(l.name))), id);
  });
}

test('orienteringskart: løypa har start, poster og mål', async () => {
  const G = await import('../generators/orienteeringMap.js');
  const layers = G.generate({ boundsMm: b, params: { ...base(G), controls: 6 }, mapData: map, rng: createRng(9) });
  const course = layers.find((l) => /Løype/.test(l.name));
  assert.ok(course && course.polylines.length >= 6 + 2 + 5);
});

test('sjøkart: dybdekurver og kompassrose', async () => {
  const G = await import('../generators/seaChart.js');
  const layers = G.generate({ boundsMm: b, params: base(G), mapData: map, rng: createRng(1) });
  assert.ok(layers.find((l) => l.name === 'Dybdekurver').polylines.length > 2);
  assert.ok(layers.find((l) => l.name === 'Kompassrose'));
});

test('demTools: groper fylles og vannet renner ut', () => {
  const cols = 5, rows = 5;
  const data = new Float32Array([9, 9, 9, 9, 9, 9, 5, 5, 5, 9, 9, 5, 1, 5, 9, 9, 5, 5, 5, 9, 9, 9, 9, 0.5, 9]);
  const filled = fillDepressions({ cols, rows, data }, 0);
  assert.ok(filled[12] >= 5 - 1e-3, 'gropa i midten fylles');
  const { acc } = flowAccumulation(filled, cols, rows);
  assert.ok(Math.max(...acc) > 2);
  assert.equal(niceStep(23), 20);
});

test('tekst langs sirkel: bokstavene ligger på radien', () => {
  const pls = textOnArc('ABC', 100, 100, 50, 0, 5);
  for (const pl of pls) for (const [x, y] of pl) { const r = Math.hypot(x - 100, y - 100); assert.ok(r > 49 && r < 57); }
});

test('puslespill og kalender', async () => {
  const J = await import('../generators/jigsaw.js');
  const jl = J.generate({ boundsMm: b, params: { ...base(J), numbers: true }, rng: createRng(2) });
  assert.equal(jl.length, 3);
  const C = await import('../generators/calendar.js');
  const { isoWeek } = C._test;
  assert.equal(isoWeek(2027, 0, 1), 53);
  assert.equal(isoWeek(2026, 0, 1), 1);
  const cl = C.generate({ boundsMm: b, params: { ...base(C), year: 2027 } });
  assert.ok(cl[0].polylines.length > 300);
});

/** Et lite kart med skog, eng, kratt, myr, innsjø og bygning, med hav rundt. */
function landMap() {
  const sq = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(([x, y]) => view.unproject(x, y));
  const ways = [
    ['nature', 'forest', sq(60, 80, 100, 120)], ['nature', 'meadow', sq(110, 80, 150, 120)], ['nature', 'scrub', sq(60, 130, 100, 160)],
    ['nature', 'marsh', sq(110, 130, 150, 160)], ['water', null, sq(70, 170, 95, 190)], ['building', null, sq(120, 170, 130, 180)],
  ].map(([kind, cover, coords]) => ({ kind, cover, land: { forest: 'forest', meadow: 'open', scrub: 'scrub', marsh: 'marsh' }[cover], closed: true, coords }));
  const project = (kinds, filter) => ways.filter((w) => kinds.includes(w.kind) && (!filter || filter(w))).map((w) => Object.assign(w.coords.map((c) => view.project(...c)), { kind: w.kind, closed: true }));
  return { ...map, ways, project };
}

test('orienteringskart: skogen vises, og alt på kartet kan tas bort eller få et annet mønster', async () => {
  const G = await import('../generators/orienteeringMap.js');
  const go = (params) => G.generate({ boundsMm: b, params: { ...base(G), ...params }, mapData: landMap(), rng: createRng(1) });
  const all = go({});
  const names = ['Høydekurver (brun)', 'Vann og myr (blå)', 'Stup, stier og bygninger (svart)', 'Åpen mark (gul)', 'Tett vegetasjon (grønn)', 'Skog (mørk grønn)'];
  assert.deepEqual(all.map((l) => l.name), names);
  assert.ok(inside(all));
  const trees = all.at(-1).polylines.flat();
  assert.ok(trees.length > 50 && trees.every(([x, y]) => x > 57 && x < 103 && y > 77 && y < 123), 'trærne står i skogen');
  const off = (keys) => Object.fromEntries(keys.map((k) => [k, false]));
  const shows = G.meta.params.filter((d) => d.type === 'checkbox' && /^show/.test(d.key)).map((d) => d.key);
  assert.deepEqual(go({ ...off(shows), northLinesMm: 0 }), [], 'alt er borte');
  // Uten fyll i havet er strandlinjen og innsjøen igjen
  const blue = (layers) => layers.find((l) => l.name === names[1]).polylines;
  const noSea = blue(go({ showSeaFill: false, northLinesMm: 0 }));
  assert.ok(noSea.length > 3 && noSea.length < blue(go({ northLinesMm: 0 })).length - 40);
  // Hvert mønster gir en annen tegning
  for (const d of G.meta.params.filter((q) => /Pattern$/.test(q.key))) assert.notDeepEqual(go({ [d.key]: 'asanoha' }), all, d.key);
});

test('sjøkart, kystlinje og sirkelkart: mønstre i flatene holder seg i flaten', async () => {
  for (const [id, params, key] of [['seaChart', { land: 'hatch' }, 'landPattern'], ['seaChart', { shallowM: 20 }, 'shallowPattern'], ['coastline', { hatchLand: true }, 'landPattern'], ['coastline', { hatchWater: true }, 'waterPattern'], ['circleMap', { seaHatchMm: 2 }, 'seaPattern']]) {
    const G = await import(`../generators/${id}.js`);
    const go = (pattern) => G.generate({ boundsMm: b, params: { ...base(G), ...params, [key]: pattern }, mapData: map, rng: createRng(1) });
    const lines = go('seigaiha');
    assert.ok(inside(lines.filter((l) => !/Ring/.test(l.name))), id);
    assert.notDeepEqual(lines, go('parallel'), `${id} ${key}`);
  }
  const { patternWhere } = await import('../core/areaPattern.js');
  const half = patternWhere({ x: 0, y: 0, w: 50, h: 50 }, { pattern: 'cross', spacingMm: 3, angleDeg: 30 }, (x) => x < 20);
  assert.ok(half.length > 20 && half.flat().every(([x]) => x < 20.01));
  assert.ok(half.flat().some(([x]) => x > 19));
});

test('zoom: øya fyller arket uten smale odder, og det man peker på blir funnet', async () => {
  const { mainObject, objectAt, fitObject, islandAt } = await import('../core/mapZoom.js');
  // En øy på 2 × 3 km med en tynn odde på 3 km, og fastland som går ut av kartdataene
  const km = (x, y) => [57 + y / 110.54, 10 + x / (111.32 * Math.cos((57 * Math.PI) / 180))];
  const island = [[0, 0], [2, 0], [2, 3], [0, 3], [0, 0.02], [-3, 0.02], [-3, 0], [0, 0]].map((q) => km(...q));
  const main = [[5, -9], [9, -9], [9, 9], [5, 9], [5, -9]].map((q) => km(...q));
  const lake = [[0.5, 0.5], [1, 0.5], [1, 1], [0.5, 1], [0.5, 0.5]].map((q) => km(...q));
  const data = { land: { frame: [...km(-9, -9), ...km(9, 9)], rings: [main, island] }, ways: [{ kind: 'water', closed: true, coords: lake }] };
  assert.equal(mainObject(data, ...km(1, 1.5), 5), island);
  assert.equal(mainObject(data, ...km(-0.5, 1), 5), island, 'midten av kartet ligger i sjøen ved øya');
  assert.equal(mainObject(data, ...km(7, 0), 5), null, 'fastland');
  assert.equal(islandAt(data, ...km(7, 0)), null);
  assert.equal(objectAt(data, ...km(0.7, 0.7)), lake);
  assert.equal(objectAt(data, ...km(1.5, 2)), island);
  const box = { x: 20, y: 20, w: 170, h: 240 };
  for (const rotationDeg of [0, 40]) {
    const fit = fitObject(island, { boundsMm: box, rotationDeg });
    const v = makeMapView({ ...fit, rotationDeg, scaleMode: 'radius', boundsMm: box });
    const pts = [[0, 0], [2, 0], [2, 3], [0, 3]].map((q) => v.project(...km(...q)));
    const span = [0, 1].map((k) => Math.max(...pts.map((q) => q[k])) - Math.min(...pts.map((q) => q[k])));
    assert.ok(pts.every(([x, y]) => x > 18 && x < 192 && y > 18 && y < 262), `${rotationDeg}: ${pts}`);
    assert.ok(span[0] > 160 || span[1] > 226, `${rotationDeg}: fyller arket (${span})`);
  }
  const round = fitObject(lake, { boundsMm: box, round: true });
  const v = makeMapView({ ...round, scaleMode: 'radius', boundsMm: box });
  assert.ok(lake.every((q) => Math.hypot(v.project(...q)[0] - 105, v.project(...q)[1] - 140) < 85));
});
