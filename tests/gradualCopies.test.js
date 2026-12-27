import test from 'node:test';
import assert from 'node:assert/strict';
import { runPipeline, multiUpCells } from '../core/pipeline.js';
import { defaultGlobals } from '../core/settings.js';
import { getGenerator, defaultParams } from '../generators/index.js';
import { changeField, changeable, seriesStep } from '../core/series.js';
import { formatShown, toShown } from '../core/sliderScale.js';

const draw = (id, globals, params = {}) => {
  const generator = getGenerator(id);
  return runPipeline({ generator, params: { ...defaultParams(generator), ...params }, globals: { ...defaultGlobals(), seed: 4, cutMarks: false, ...globals } });
};
const points = (res) => res.layers.filter((l) => !l.screenOnly).flatMap((l) => l.polylines.flat());
const inside = (res) => {
  const { x, y, w, h } = res.paper.boundsMm;
  return points(res).every(([a, b]) => a >= x - 1e-3 && a <= x + w + 1e-3 && b >= y - 1e-3 && b <= y + h + 1e-3);
};

test('kopiene i spiralen ligger innenfor margene og rører ikke hverandre', () => {
  const b = { x: 20, y: 20, w: 170, h: 257 };
  for (const [multiUpCount, multiUpTurns, multiUpInnerPct] of [[2, 1, 50], [12, 2, 15], [40, 5, 4], [8, 0.25, 90], [6, 3, 100]]) {
    const { transforms: tf, diameter } = multiUpCells(b, { multiUpLayout: 'spiral', multiUpCount, multiUpTurns, multiUpInnerPct });
    assert.equal(tf.length, multiUpCount);
    tf.forEach((t, i) => {
      const r = (diameter / 2) * t.scale;
      assert.ok(t.cx - r >= b.x - 1e-6 && t.cx + r <= b.x + b.w + 1e-6 && t.cy - r >= b.y - 1e-6 && t.cy + r <= b.y + b.h + 1e-6);
      for (const u of tf.slice(0, i)) assert.ok(Math.hypot(t.cx - u.cx, t.cy - u.cy) >= r + (diameter / 2) * u.scale - 1e-6, `${multiUpCount}: ${i}`);
    });
  }
  for (const id of ['mathCurves', 'schotter', 'truchet']) assert.ok(inside(draw(id, { multiUpLayout: 'spiral', multiUpCount: 9 })), id);
});

test('inni hverandre: hver kopi ligger i en åpning i den forrige', () => {
  const base = { multiUpLayout: 'nested', multiUpCount: 3, multiUpInnerPct: 25 };
  const open = draw('truchet', base);
  const over = draw('truchet', { ...base, multiUpOpen: false });
  assert.ok(inside(open) && inside(draw('truchet', { ...base, multiUpTurnDeg: 120 })));
  const length = (res) => res.stats.total.drawMm ?? res.layers.reduce((a, l) => a + l.polylines.reduce((s, pl) => s + pl.slice(1).reduce((q, p, i) => q + Math.hypot(p[0] - pl[i][0], p[1] - pl[i][1]), 0), 0), 0);
  assert.ok(length(open) < length(over) * 0.95);
});

test('gradvis mindre og dreid: kopiene blir i rutene sine, og første kopi er uendret', () => {
  const plain = draw('schotter', { multiUpCols: 3, multiUpRows: 2, enablePathSorting: false });
  const graded = draw('schotter', { multiUpCols: 3, multiUpRows: 2, enablePathSorting: false, multiUpLastPct: 30, multiUpTurnDeg: 200 });
  assert.ok(inside(graded));
  assert.ok(points(graded).length > points(plain).length * 0.5);
  assert.notDeepEqual(points(graded), points(plain));
  assert.deepEqual(draw('schotter', { multiUpCols: 3, multiUpRows: 2, multiUpDirection: 'center' }).layers, draw('schotter', { multiUpCols: 3, multiUpRows: 2 }).layers);
});

test('en innstilling endres gradvis, og to innstillinger gir alle blandingene', () => {
  const generator = getGenerator('noodles');
  const entries = [{ generator, params: defaultParams(generator) }];
  const g = { series: 'change', seriesKeyA: 'cellMm', seriesFromA: 0, seriesToA: 100, multiUpCols: 3, multiUpRows: 2 };
  const at = (k, extra = {}) => seriesStep({ ...g, ...extra }, entries, k, 6).entries[0].params;
  assert.equal(at(0).cellMm, 3);
  assert.equal(at(5).cellMm, 40);
  const two = { seriesKeyB: 'crossing', seriesFromB: 100, seriesToB: 0 };
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((k) => [at(k, two).cellMm, at(k, two).crossing]), [[3, 1], [21.5, 1], [40, 1], [3, 0], [21.5, 0], [40, 0]]);
  // En innstilling fra et annet verktøy: den første hovedinnstillingen brukes, og nummer to faller bort
  assert.equal(changeField(entries, 'finnesIkke').def.key, 'cellMm');
  assert.equal(changeField(entries, 'finnesIkke', false), null);
  assert.ok(changeable(entries[0]).every((d) => d.type === 'range'));
  const sheet = draw('noodles', { series: 'change', uiLang: 'en' });
  assert.ok(sheet.layers.some((l) => l.name === 'Etiketter' && l.polylines.length));
});

test('gradvis endring følger skyveren i panelet når tallet vises snudd', () => {
  const g = getGenerator('tenPrint');
  const def = g.meta.params.find((d) => d.key === 'noiseScale');
  const entries = [{ generator: g, params: { ...defaultParams(g), noiseControlled: true } }];
  const globals = { ...defaultGlobals(), series: 'change', seriesKeyA: 'noiseScale' };
  const steps = [0, 1, 2].map((k) => seriesStep(globals, entries, k, 3));
  const shown = steps.map((s) => toShown(def, s.entries[0].params.noiseScale));
  assert.ok(shown[0] < shown[1] && shown[1] < shown[2], shown.join());
  assert.match(steps[0].label, new RegExp(` ${formatShown(def, steps[0].entries[0].params.noiseScale).replace('.', '\\.')}$`));
});
