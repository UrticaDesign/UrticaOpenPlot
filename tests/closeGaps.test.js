// Små glipper som lukkes, så pennen løfter sjeldnere (core/closeGaps.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeGaps, closeLayerGaps, gapOf, GAP_TOOLS, OLD_GAPS, withOldGaps } from '../core/closeGaps.js';
import { GENERATORS, defaultParams, getGenerator } from '../generators/index.js';
import { compactPreset, expandPreset } from '../core/shareCode.js';
import { runPipeline } from '../core/pipeline.js';
import { defaultGlobals } from '../core/settings.js';
import { tracedGapMm } from '../core/tracedPlate.js';
import './tracedAll.js';

test('en strek føres fram til streken den peker mot, og ender som møtes, trekkes bare én gang', () => {
  const wall = [[10, -5], [10, 5]];
  assert.deepEqual(closeGaps([[[0, 0], [9.6, 0]], wall], 0.6), [[[0, 0], [9.6, 0], [10, 0]], wall]);
  const two = closeGaps([[[0, 0], [5, 0]], [[5.4, 0], [9, 0]]], 0.6);
  assert.deepEqual(two, [[[0, 0], [5, 0], [5.4, 0]], [[5.4, 0], [9, 0]]]);
});

test('streker side om side, prikker, store glipper og lukkede former røres ikke', () => {
  const same = (pls, mm = 0.6) => assert.equal(closeGaps(pls, mm), pls);
  same([[[0, 0], [5, 0]], [[0, 0.4], [5, 0.4]]]);
  same([[[0, 0], [0.3, 0]], [[0.6, 0], [0.9, 0]]]);
  same([[[0, 0], [9, 0]], [[10, -5], [10, 5]]]);
  same([[[0, 0], [1, 0], [1, 1], [0, 0]], [[-0.3, -2], [-0.3, 2]]]);
  same([[[0, 0], [9.6, 0]], [[10, -5], [10, 5]]], 0);
});

test('lag med hver sin penn bindes ikke sammen, og hjelpelinjer står', () => {
  const layers = [{ polylines: [[[0, 0], [9.6, 0]]] }, { polylines: [[[10, -5], [10, 5]]] }, { guide: 'own', polylines: [[[0, 0], [9.6, 0]], [[10, -5], [10, 5]]] }];
  assert.deepEqual(closeLayerGaps(layers, () => 0.6), layers);
});

test('alle verktøy har én innstilling for glipper, og den er på der glippene er feil', () => {
  for (const g of GENERATORS) {
    const own = g.meta.params.filter((d) => d.key === 'closeGapsMm').length;
    assert.equal(own, g.meta.closeGaps ? 0 : 1, g.meta.id);
    assert.equal(gapOf(g.meta, defaultParams(g)) > 0, GAP_TOOLS.includes(g.meta.id) || !!g.meta.closeGaps, g.meta.id);
  }
});

test('oppsett og koder fra før tegnes som før', () => {
  const defaults = (id) => defaultParams(getGenerator(id));
  for (const id of Object.keys(OLD_GAPS)) {
    const { meta } = getGenerator(id);
    assert.equal(gapOf(meta, expandPreset({ f: 1, g: id, p: {} }, defaults, defaultGlobals()).params), 0, id);
    assert.equal(gapOf(meta, { ...defaults(id), ...withOldGaps(id, {}) }), 0, id);
    // En ny kode beholder den nye standarden
    const code = compactPreset({ generatorId: id, params: defaults(id), globals: defaultGlobals() }, defaults, defaultGlobals());
    assert.ok(gapOf(meta, expandPreset(code, defaults, defaultGlobals()).params) > 0, id);
  }
});

test('sporede tegninger: mer «Sammenheng» gir aldri flere løft, heller ikke med utjevning', () => {
  assert.deepEqual([0, 20, 40, 100].map((traceJoin) => +tracedGapMm({ traceJoin }).toFixed(3)), [0, 0, 0.6, 1.5]);
  for (const [id, more] of [['jellyfish', { species: 'aurelia' }], ['seaLife', { species: 'asterias' }]]) {
    const generator = getGenerator(id);
    for (const drawTimes of ['1', '2']) {
      const lifts = [20, 40, 70, 100].map((traceJoin) => runPipeline({ generator, params: { ...defaultParams(generator), ...more, traceJoin }, globals: { ...defaultGlobals(), seed: 1, drawTimes } }).stats.total.penLifts);
      for (let i = 1; i < lifts.length; i++) assert.ok(lifts[i] < lifts[i - 1], `${id}, ${drawTimes} gang: ${lifts}`);
    }
  }
});

test('fantasikartet får under halvparten så mange løft', () => {
  const generator = getGenerator('fantasyMap');
  const lifts = (closeGapsMm) => runPipeline({ generator, params: { ...defaultParams(generator), closeGapsMm }, globals: { ...defaultGlobals(), seed: 1234 } }).stats.total.penLifts;
  assert.ok(lifts(0.6) < lifts(0) / 2);
});
