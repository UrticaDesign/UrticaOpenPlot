// Trinnløst detaljnivå: hele nivåer som før, og mellomtrinn der detaljene kommer gradvis til (core/gradualDetail.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import './tracedAll.js';
import { GENERATORS, defaultParams, getGenerator } from '../generators/index.js';
import { defaultGlobals } from '../core/settings.js';
import { runPipeline } from '../core/pipeline.js';
import { hasLevels, levelSlider, storedLevel } from '../core/gradualDetail.js';
import { formatShown, fromShown, sliderScale } from '../core/sliderScale.js';
import { isRelevant } from '../core/relevance.js';
import { cleanValue } from '../core/safePreset.js';
import { changeField, changeable } from '../core/series.js';

// Hver strek tegnes én gang: valget «auto» kan tegne dem to ganger på ett trinn og én gang på et annet (færrest løft)
const draw = (id, params) => {
  const g = getGenerator(id);
  return runPipeline({ generator: g, params: { ...defaultParams(g), ...params }, globals: { ...defaultGlobals(), seed: 5, drawTimes: '1' } }).layers;
};
const ink = (layers) => layers.reduce((s, l) => s + l.polylines.reduce((m, pl) => m + pl.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - pl[i][0], p[1] - pl[i][1]), 0), 0), 0);
const levelDef = (id) => getGenerator(id).meta.params.find(hasLevels);

test('alle verktøy med «Detaljnivå» får glidebryteren', () => {
  const named = GENERATORS.filter((g) => g.meta.params.some((d) => /^Detalj(nivå|grad)$/.test(d.label ?? '')));
  assert.ok(named.length > 30);
  for (const g of named) assert.ok(g.meta.params.some(hasLevels), g.meta.id);
  assert.ok(!getGenerator('worldMap').meta.params.some(hasLevels));
});

test('glidebryteren går fra alle detaljene (0) til hovedformen (100), og treffer de hele nivåene', () => {
  for (const id of ['leafVeins', 'skeletons']) {
    const def = levelSlider(levelDef(id));
    const s = sliderScale(def);
    assert.equal(s.fromPos(0), def.max);
    assert.equal(s.fromPos(100), 1);
    for (const o of levelDef(id).options) assert.equal(s.fromPos(Math.round(s.toPos(Number(o)))), Number(o));
    assert.equal(formatShown(def, def.max), '0');
    assert.equal(fromShown(def, 100), 1);
  }
});

test('hele nivåer lagres som før, og mellomtrinn slipper gjennom lenker og filer', () => {
  const def = levelDef('leafVeins');
  assert.equal(storedLevel(def, 3), def.default);
  for (const [v, want] of [['3', '3'], [3, '3'], ['2.4', '2.4'], [9, '4'], ['-1', '1'], ['x', undefined], [null, undefined], ['', undefined]]) assert.equal(cleanValue(def, v), want, String(v));
});

test('valg som hører til nivået over, vises på vei dit', () => {
  const holes = getGenerator('treeCrown').meta.params.find((d) => d.key === 'holes');
  assert.equal(isRelevant(holes, { style: 'silhouette', detail: '1' }), false);
  assert.equal(isRelevant(holes, { style: 'silhouette', detail: '1.2' }), true);
});

for (const [id, params] of [['leafVeins', { species: 'birch' }], ['seedHeads', {}], ['nettles', {}], ['coats', {}], ['spiderWeb', {}], ['bark', {}], ['corals', {}], ['wood', {}]])
  test(`${id}: detaljene kommer gradvis, og ingen strek forsvinner på veien opp`, () => {
    const at = (detail) => draw(id, { ...params, detail });
    assert.deepEqual(at(2), at('2'), 'et helt tall er det samme som det hele nivået');
    const [low, high] = [ink(at('2')), ink(at('3'))];
    const steps = ['2.2', '2.5', '2.8'].map(at);
    const amount = [low, ...steps.map(ink), high];
    for (let i = 1; i < amount.length; i++) assert.ok(amount[i] >= amount[i - 1] * 0.97, `${id}: ${amount.map(Math.round)}`);
    assert.ok(Math.abs(amount[2] - (low + high) / 2) < 0.1 * high, `${id}: midt imellom, ${amount.map(Math.round)}`);
    assert.deepEqual(at('2.5'), steps[1], 'samme tegning hver gang');
  });

test('eget fyll i mønsteret følger med mellom nivåene', () => {
  const layers = draw('leafVeins', { species: 'birch', detail: '2.5', leafFill: 'parallel' });
  assert.ok(ink(layers) > ink(draw('leafVeins', { species: 'birch', detail: '2.5' })));
});

test('detaljnivået kan endres litt for hver kopi, men velges aldri av seg selv', () => {
  const entries = [{ generator: getGenerator('leafVeins'), params: { ...defaultParams(getGenerator('leafVeins')), species: 'birch' } }];
  assert.ok(changeable(entries[0]).some((d) => d.key === 'detail'));
  assert.equal(changeField(entries, 'detail').def.key, 'detail');
  assert.notEqual(changeField(entries, 'auto').def.key, 'detail');
});
