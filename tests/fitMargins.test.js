// «Pass inn i margene»: hele designet innenfor, så stort som mulig, og ingenting å gjøre neste gang.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fitPlacement, fitImage, fitShape } from '../core/fitMargins.js';
import { runPipeline } from '../core/pipeline.js';
import { getGenerator, defaultParams } from '../generators/index.js';
import { defaultGlobals } from '../core/settings.js';

const base = { ...defaultGlobals(), seed: 7, optimize: false };
const run = (stack, g = {}) => runPipeline({ stack: stack.map(([id, p]) => ({ generator: getGenerator(id), params: p })), globals: { ...base, ...g } });
const start = (id, more = {}) => [id, { ...defaultParams(getGenerator(id)), ...more }];
const box = (r) => {
  const pts = r.layers.flatMap((l) => l.polylines.flat());
  return { x0: Math.min(...pts.map((p) => p[0])), y0: Math.min(...pts.map((p) => p[1])), x1: Math.max(...pts.map((p) => p[0])), y1: Math.max(...pts.map((p) => p[1])) };
};
/** Som knappen: måler og endrer til det ikke er mer å gjøre. */
function press(stack, g) {
  let r = run(stack, g);
  let rounds = 0;
  for (; rounds < 4; rounds++) {
    const n = fitPlacement(r.fit, stack.map((e) => e[1]));
    if (!n) break;
    stack = stack.map(([id, p], i) => [id, { ...p, ...n[i] }]);
    r = run(stack, g);
  }
  return { stack, r, rounds };
}
const inside = (r, tol = 0.3) => {
  const b = r.fit.bounds;
  for (const e of r.fit.extents) assert.ok(e.x0 > b.x - tol && e.y0 > b.y - tol && e.x1 < b.x + b.w + tol && e.y1 < b.y + b.h + tol, JSON.stringify(e));
};

test('et design som er for stort, flyttet eller dreid ut, legges helt innenfor margene', () => {
  for (const more of [{ designScalePct: 180, designOffsetXPct: 30 }, { designRotateDeg: 30, designRotateFit: false, designScalePct: 130 }, { designScalePct: 40, designOffsetYPct: 45 }]) {
    const { r, stack } = press([start('spirograph', more)]);
    inside(r);
    const b = r.fit.bounds, d = box(r);
    assert.ok(Math.max((d.x1 - d.x0) / b.w, (d.y1 - d.y0) / b.h) > 0.94, 'fyller bredden eller høyden');
    assert.equal(fitPlacement(r.fit, stack.map((e) => e[1])), null, 'neste trykk gjør ingenting');
  }
});

test('et design som alt fyller området, røres ikke', () => {
  for (const id of ['flowField', 'maze', 'landscape', 'voronoi']) assert.equal(press([start(id)]).rounds, 0, id);
});

test('lagene beholder plassen i forhold til hverandre', () => {
  const { stack, r } = press([start('spirograph', { designScalePct: 150 }), start('maze', { designScalePct: 75, designOffsetXPct: 60 })]);
  inside(r);
  const [a, b] = stack.map((e) => e[1]);
  assert.ok(Math.abs(a.designScalePct / b.designScalePct - 2) < 0.01);
  assert.ok(Math.abs((b.designOffsetXPct - a.designOffsetXPct) / b.designScalePct - 60 / 75) < 0.01);
});

test('forstyrrelser som skyver streker ut, får plass, og målingen svinger ikke', () => {
  const g = { fx1Type: 'waves', fx1Strength: 6, fx1ScaleMm: 40 };
  const { r, rounds } = press([start('spirograph')], g);
  assert.ok(r.fit.growMm > 1);
  assert.ok(rounds < 4);
  const b = r.fit.bounds, d = box(r);
  assert.ok(d.x0 > b.x + 0.01 && d.x1 < b.x + b.w - 0.01, 'ingenting er kuttet ved margen');
});

test('form og bilde legges på plass', () => {
  const g = { shapeType: 'ellipse', shapeSizePct: 95, shapeOffsetXPct: 40 };
  const r = run([start('flowField')], g);
  assert.equal(r.fit.extents.length, 0, 'mønsteret i formen røres ikke');
  assert.deepEqual(fitShape(r.fit, g), { shapeOffsetXPct: 0, shapeOffsetYPct: 0 });
  assert.equal(fitShape(run([start('flowField')], { ...g, shapeOffsetXPct: 0 }).fit, { ...g, shapeOffsetXPct: 0 }), null);
  assert.deepEqual(fitImage({ zoom: 2, offsetXMm: 10, offsetYMm: 0, fitAreaToImage: true }), { zoom: 1, offsetXMm: 0 });
  assert.equal(fitImage({ zoom: 1, offsetXMm: 0, offsetYMm: 0, fitAreaToImage: true }), null);
  assert.deepEqual(fitImage({ zoom: 1, fitAreaToImage: false, scaleMode: 'cover' }), { scaleMode: 'contain' });
});
