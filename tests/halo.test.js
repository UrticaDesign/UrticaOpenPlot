import test from 'node:test';
import assert from 'node:assert/strict';
import { applyHalo, cutAway, haloOf, haloTest } from '../core/halo.js';
import { compactPreset, expandPreset } from '../core/shareCode.js';
import { runPipeline } from '../core/pipeline.js';
import { getGenerator, defaultParams } from '../generators/index.js';
import { defaultGlobals } from '../core/settings.js';

const near = ([x, y], pls) => Math.min(...pls.flatMap((pl) => pl.slice(1).map((q, i) => {
  const a = pl[i], dx = q[0] - a[0], dy = q[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t);
})));

test('en linje under en strek får nøyaktig luft på hver side', () => {
  const out = cutAway([[[0, 50], [100, 50]]], haloTest([[[40, 0], [40, 100]]], 1.5), 1.5);
  assert.equal(out.length, 2);
  assert.ok(Math.abs(out[0][1][0] - 38.5) < 0.01 && Math.abs(out[1][0][0] - 41.5) < 0.01);
});

test('linjer som ikke røres, er de samme som før', () => {
  const far = [[0, 0], [10, 0]];
  assert.equal(cutAway([far], haloTest([[[50, 50], [60, 50]]], 2), 2)[0], far);
});

test('små lommer blir tomme, store flater inne i en ring beholder mønsteret', () => {
  const ring = (r) => [Array.from({ length: 65 }, (_, i) => [50 + r * Math.cos((i / 64) * 2 * Math.PI), 50 + r * Math.sin((i / 64) * 2 * Math.PI)])];
  assert.equal(haloTest(ring(3), 1)(50, 50), true);
  assert.equal(haloTest(ring(30), 1)(50, 50), false);
});

test('en lukket linje som klippes, åpnes ikke ved startpunktet', () => {
  const sq = [[0, 0], [20, 0], [20, 20], [0, 20], [0, 0]];
  assert.equal(cutAway([sq], haloTest([[[10, 15], [10, 25]]], 1), 1).length, 1);
});

test('bare lagene under klippes, og 0 endrer ingenting', () => {
  const layers = [0, 1, 2].map((k) => ({ layerIndex: k, stackIndex: k, polylines: [[[0, k * 5], [100, k * 5]], [[50, -10], [50, 30]]] }));
  assert.equal(applyHalo(layers, [0, 0, 0]), layers);
  const out = applyHalo(layers, [0, 1, 0]);
  assert.notDeepEqual(out[0], layers[0]);
  assert.equal(out[1], layers[1]);
  assert.equal(out[2], layers[2]);
  assert.equal(applyHalo(layers, [3, 0, 0]), layers); // det nederste laget har ingenting under seg
});

test('verdien fra et oppsett er trygg, og følger med når oppsettet deles', () => {
  assert.deepEqual([undefined, 'x', -2, 400, '1.5'].map(haloOf), [0, 0, 0, 20, 1.5]);
  const e = (haloMm) => ({ generatorId: 'moire', params: {}, enabled: true, haloMm });
  const back = expandPreset(compactPreset({ generatorId: 'moire', params: {}, globals: {}, stack: [e(), e(2)] }, () => ({}), {}), () => ({}), {});
  assert.deepEqual(back.stack.map((q) => q.haloMm), [undefined, 2]);
});

const stack = (haloMm) => [
  { generator: getGenerator('noiseTopo'), params: defaultParams(getGenerator('noiseTopo')), label: 'Mønster' },
  { generator: getGenerator('textFrame'), params: { ...defaultParams(getGenerator('textFrame')), text: 'HAV', sizeMm: 40, border: 'none' }, label: 'Tekst', haloMm },
];
const draw = (haloMm, more = {}) => runPipeline({ stack: stack(haloMm), generator: stack()[0].generator, params: stack()[0].params, globals: { ...defaultGlobals(), seed: 4, ...more } }).layers;

test('en tekst oppå et mønster får luft i hele tegningen, også med fyll i hele området', () => {
  const text = (ls) => ls.filter((l) => l.stackIndex === 1).flatMap((l) => l.polylines);
  const rest = (ls) => ls.filter((l) => l.stackIndex !== 1 && !l.screenOnly).flatMap((l) => l.polylines);
  for (const more of [{}, { fillPattern: 'lines', fillSource: 'area', fillLayer: 'own' }]) {
    const [off, on] = [draw(undefined, more), draw(2, more)];
    assert.ok(text(on).length > 0);
    // Samme strek i teksten (rekkefølgen pennen tegner i, kan være en annen)
    const points = (pls) => [...new Set(pls.flat().map((q) => q.map((v) => v.toFixed(2)).join()))].sort();
    assert.deepEqual(points(text(on)), points(text(off)));
    assert.ok(rest(off).flat().some((q) => near(q, text(off)) < 1));
    const min = Math.min(...rest(on).flat().map((q) => near(q, text(on))));
    assert.ok(min > 1.8, `${min.toFixed(2)} mm`);
  }
});
