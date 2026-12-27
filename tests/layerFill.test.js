// Eget fyll i hvert lag (core/layerFill.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getGenerator, defaultParams } from '../generators/index.js';
import { runPipeline } from '../core/pipeline.js';
import { defaultGlobals } from '../core/settings.js';
import { changeLayerFill, layerFillOf, layerFillValues, panelFillChanged, withLayerFill } from '../core/layerFill.js';
import { compactPreset, expandPreset } from '../core/shareCode.js';

const entry = (id, more = {}) => ({ generatorId: id, generator: getGenerator(id), params: { ...defaultParams(getGenerator(id)), ...more }, label: getGenerator(id).meta.name, shapeArea: 'global' });
const globals = (more = {}) => ({ ...defaultGlobals(), seed: 3, ...more });
const run = (stack, g = globals()) => runPipeline({ ...stack[0], globals: g, stack: stack.length > 1 ? stack : null });
// Rekkefølgen og retningen på strekene følger det som ble plottet før, og er ikke en del av fyllet
const line = (pl) => [pl, [...pl].reverse()].map((q) => JSON.stringify(q)).sort()[0];
const layer = (r, key) => r.layers.filter((l) => l.fillKey === key).flatMap((l) => l.polylines).map(line).sort();
const change = (e, r, key, k, v, g = globals()) => {
  const it = r.fillLayers.find((q) => q.key === key);
  const solo = r.fillLayers.filter((q) => q.stackIndex === it.stackIndex).length === 1;
  const res = changeLayerFill(e, it.sub, k, v, g, { own: it.own, single: !it.own || it.ownCount === 1, solo });
  const params = { ...e.params, ...res.params };
  return { ...e, params: { ...params, layerFills: withLayerFill(params, it.sub, res.fill) } };
};
const joy = () => entry('spirograph');
const small = () => entry('schotter', { cols: 6, rows: 8 });

test('uten eget fyll i noe lag er tegningen som før, og lagene er listet opp', () => {
  const r = run([small(), joy()]);
  assert.deepEqual(r.fillLayers.map((l) => l.key), [...new Set(r.layers.map((l) => l.fillKey))]);
  assert.ok(r.fillLayers.length >= 2);
});

test('fyll i ett lag rører ikke de andre, og kan være ulikt i hvert lag', () => {
  const a = [small(), small()];
  a[1].params.cols = 5;
  const r0 = run(a);
  const one = change(a[1], r0, '1:0', 'fillShow', 'both');
  const r1 = run([a[0], one]);
  assert.deepEqual(layer(r1, '0:0'), layer(r0, '0:0'));
  assert.ok(layer(r1, '1:0').length > layer(r0, '1:0').length);
  const dots = change(change(a[0], r0, '0:0', 'fillShow', 'both'), r1, '0:0', 'fillPattern', 'dots');
  const r2 = run([dots, one]);
  assert.deepEqual(layer(r2, '1:0'), layer(r1, '1:0'));
  assert.notDeepEqual(layer(r2, '0:0'), layer(r1, '0:0'));
});

test('et lag kan ha noe annet enn det felles fyllet, eller ikke noe', () => {
  const g = globals({ fillShow: 'both', fillSource: 'faces', fillLayer: 'same', fillPattern: 'parallel' });
  const a = [joy(), small()];
  const r0 = run(a, g);
  const off = change(a[1], r0, '1:0', 'fillShow', 'design', g);
  const r1 = run([a[0], off], g);
  assert.equal(layer(r1, '1:0').length, layer(run(a), '1:0').length);
  assert.ok(layer(r1, '0:0').length > layer(run(a), '0:0').length);
  const wavy = change(a[1], r0, '1:0', 'fillPattern', 'wavy', g);
  assert.equal(layerFillValues(wavy, '0', g).fillSource, 'faces');
  assert.ok(layer(run([a[0], wavy], g), '1:0').length > layer(run(a), '1:0').length);
});

test('mønsterets eget fyll kan være ulikt i to lag av samme mønster', () => {
  // Mondrian etter vinkel: flere lag med eget fyll
  const e = entry('mondrian', { layerAssignment: 'by-angle' });
  const r0 = run([e]);
  const own = r0.fillLayers.filter((l) => l.own);
  assert.ok(own.length > 1 && own[0].ownCount === own.length);
  const it = own[1];
  const r1 = run([change(e, r0, it.key, 'fillPattern', 'dots')]);
  for (const l of r0.fillLayers) (l.key === it.key ? assert.notDeepEqual : assert.deepEqual)(layer(r1, l.key), layer(r0, l.key), l.key);
  const r2 = run([change(e, r0, it.key, 'fillShow', 'design')]);
  assert.ok(layer(r2, it.key).length < layer(r0, it.key).length);
  assert.ok(r2.fillLayers.some((l) => l.key === it.key), 'laget kan slås på igjen');
});

test('keltisk knute: båndet og rommene mellom kan ha hvert sitt fyll', () => {
  const g = globals({ fillShow: 'both', fillSource: 'bandholes', fillSpacingMm: 1 });
  const e = entry('celticKnot');
  const r0 = run([e], g);
  const r1 = run([{ ...e, params: { ...e.params, layerFills: { holes: { fillPattern: 'dots' } } } }], g);
  assert.deepEqual(layer(r1, '0:band'), layer(r0, '0:band'));
  assert.notDeepEqual(layer(r1, '0:holes'), layer(r0, '0:holes'));
});

test('en endring i panelet for mønsteret gjelder også et lag med eget fyll', () => {
  const p = { ...small().params, fillStyle: 'dots', layerFills: { 0: { fillShow: 'design', fillSource: 'own', fillPattern: 'wavy', fillInsetMm: 1 } } };
  panelFillChanged('schotter', p, 'fillStyle');
  assert.deepEqual(layerFillOf(p, '0'), { fillShow: 'both', fillSource: 'own', fillInsetMm: 1 });
});

test('fyllet følger med i delt kode, og ugyldige verdier tas bort', () => {
  const defs = (id) => defaultParams(getGenerator(id));
  const layerFills = Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => [i, { fillShow: 'both', fillSource: 'faces', fillPattern: 'wavy', fillSpacingMm: 1 + i, fillAngleDeg: i, fillWaveAmpMm: 2, fillWaveLenMm: 9 }]));
  const back = expandPreset(compactPreset({ generatorId: 'schotter', params: { ...defs('schotter'), layerFills }, globals: {} }, defs, {}), defs, {});
  assert.deepEqual(back.params.layerFills, layerFills);
  assert.equal(layerFillOf({ layerFills: { 0: { fillPattern: '<b>', fillSpacingMm: 'x', seed: 4 } } }, '0'), null);
  assert.equal(layerFillOf({ layerFills: 'x' }, '0'), null);
  assert.equal(layerFillOf({ layerFills: {} }, 'toString'), null);
});
