// Lange linjer med færrest løft (Urtica 28. des.): strekene beholdes, og alle tegnes like mange ganger.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultParams, getGenerator } from '../generators/index.js';
import { runPipeline } from '../core/pipeline.js';
import { defaultGlobals } from '../core/settings.js';
import { evenRouter } from '../core/oneLine.js';
import { joinPolylines, polylineLength, singleLines } from '../core/optimizer.js';
import { createRng } from '../core/prng.js';
import { compactPreset, expandPreset } from '../core/shareCode.js';
import { cleanSetup } from '../core/safePreset.js';
import { profileValues } from '../core/penProfile.js';
import { drawTimesOf } from '../core/penTypes.js';

const defs = (id) => defaultParams(getGenerator(id));
const run = (id, globals = {}) => runPipeline({ generator: getGenerator(id), params: defs(id), globals: { ...defaultGlobals(), ...globals } });
const total = (pls) => pls.reduce((s, pl) => s + polylineLength(pl), 0);

/** Hvor mange ganger hvert punkt på strekene tegnes, målt på et fint nett av prøver langs linjene i a. */
function timesDrawn(a, drawn, d = 0.02) {
  const on = (p, q, r) => {
    const dx = r[0] - q[0], dy = r[1] - q[1];
    const t = Math.max(0, Math.min(1, ((p[0] - q[0]) * dx + (p[1] - q[1]) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(p[0] - q[0] - dx * t, p[1] - q[1] - dy * t) <= d;
  };
  return a.flatMap((pl) => pl.slice(1).map((q, i) => {
    const p = pl[i], m = [p[0] * 0.63 + q[0] * 0.37, p[1] * 0.63 + q[1] * 0.37];
    return drawn.reduce((n, l) => n + l.filter((r, k) => k && on(m, l[k - 1], r)).length, 0);
  }));
}

test('kjente figurer: to ganger gir én linje uten løft, og tre ganger like mange løft som én gang', () => {
  const cases = {
    't-møte': [[[[0, 0], [10, 0]], [[4, 0], [4, 7]]], 2],
    kryss: [[[[0, 0], [10, 10]], [[0, 10], [10, 0]]], 2],
    stjerne: [[[[0, 0], [5, 5]], [[10, 0], [5, 5]], [[5, 12], [5, 5]], [[0, 5], [5, 5]]], 2],
    'sirkel med strek gjennom': [[[[0, 0], [5, 0], [5, 5], [0, 5], [0, 0]], [[-2, 2], [7, 2]]], 1],
  };
  for (const [name, [lines, lifts]] of Object.entries(cases)) {
    const route = evenRouter(lines);
    for (const n of [1, 2, 3, 4, 5, 10]) {
      const out = route(n);
      assert.equal(out.length, n % 2 ? lifts : 1, `${name}, ${n} ganger`);
      assert.ok(Math.abs(total(out) - n * total(lines)) < 0.01, `${name}, ${n} ganger: lengden`);
      assert.ok(timesDrawn(lines, out).every((k) => k === n), `${name}: alle strekene ${n} ganger`);
    }
  }
  assert.deepEqual(evenRouter([])(2), []);
  assert.equal(evenRouter([[[0, 0], [9, 0]], [[0, 1], [9, 1]]])(2).length, 2, 'det som ikke berører noe, bindes ikke sammen');
});

test('én gang: et omriss tegnes helt, også der skraveringen møter det', () => {
  const ring = Array.from({ length: 73 }, (_, i) => [50 * Math.cos((i % 72) * Math.PI / 36), 50 * Math.sin((i % 72) * Math.PI / 36)]);
  const wave = Array.from({ length: 60 }, (_, i) => [i * 2, 80 + 4 * Math.sin(i / 6)]);
  const hatch = Array.from({ length: 29 }, (_, i) => [wave[i * 2 + 1], [wave[i * 2 + 1][0] + 3, 95]]);
  const spokes = Array.from({ length: 12 }, (_, i) => [ring[i * 6], [ring[i * 6][0] * 1.2, ring[i * 6][1] * 1.2]]);
  const out = evenRouter([wave, ...hatch, ring, ...spokes])(1);
  assert.equal(out.length, 1 + 29 + 12, 'ringen tegnes sammen med en av strekene som berører den');
  assert.ok(out.some((l) => Math.abs(polylineLength(l) - polylineLength(wave)) < 0.01), 'bølgen er hel');
  assert.ok(out.some((l) => polylineLength(l) > polylineLength(ring)), 'ringen er hel');
  const rays = Array.from({ length: 500 }, (_, i) => [[0, 0], [9 * Math.cos(i / 80), 9 * Math.sin(i / 80)]]);
  assert.equal(evenRouter(rays)(1).length, 250, 'stråler fra ett punkt');
});

test('tilfeldige streker: ingen forsvinner, ingen kommer til, og en runde gir aldri flere løft enn før', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const rng = createRng(seed);
    const rnd = (n) => rng.random() * n;
    const lines = Array.from({ length: 40 }, () => {
      const x = rnd(80), y = rnd(80);
      return Array.from({ length: 2 + Math.floor(rnd(3)) }, () => [x + rnd(20), y + rnd(20)]);
    });
    const joined = joinPolylines(lines, 0.15);
    const route = evenRouter(joined);
    const once = route(1);
    assert.ok(once.length <= joined.length, `seed ${seed}: ${once.length} mot ${joined.length}`);
    for (const n of [1, 2, 3]) {
      const out = route(n);
      assert.ok(timesDrawn(lines, out, 0.011).every((k) => k >= n), `seed ${seed}, ${n} ganger`);
      // De små mellomrommene som lukkes, er høyst toleransen
      const extra = total(out) - n * total(lines);
      assert.ok(extra > -0.5 && extra < 2, `seed ${seed}, ${n} ganger: ${extra}`);
    }
  }
});

test('ekte mønstre: samme strek, like mange ganger i alle lagene, og aldri flere løft', () => {
  for (const id of ['truchet', 'dla', 'lSystem', 'coats', 'schotter', 'wings']) {
    const sum = (r) => r.stats.total;
    const before = run(id, { penLiftMode: 'ends' });
    for (const n of [1, 2, 3, 4]) {
      const r = run(id, { drawTimes: String(n) });
      assert.equal(r.stats.even.passes, n);
      assert.ok(r.layers.every((l) => l.screenOnly || l.passes === n));
      assert.ok(sum(r).penLifts <= sum(before).penLifts * 1.002, `${id} × ${n}: ${sum(r).penLifts} mot ${sum(before).penLifts}`);
      assert.ok(Math.abs(sum(r).drawMm / sum(before).drawMm / n - 1) < 0.03, `${id} × ${n}`);
      const single = singleLines(r.layers).flatMap((l) => l.polylines);
      assert.ok(Math.abs(total(single) / sum(before).drawMm - 1) < 0.03, `${id} × ${n}: én runde igjen`);
    }
    const auto = run(id);
    const best = Math.min(sum(run(id, { drawTimes: '1' })).seconds, sum(run(id, { drawTimes: '2' })).seconds);
    assert.equal(sum(auto).seconds, best, `${id}: automatisk velger det raskeste`);
  }
});

test('penner som blør, går ikke to ganger av seg selv, og penner som går én vei, bindes ikke sammen', () => {
  assert.equal(drawTimesOf({ drawTimes: 'auto', penType: 'none' }), 'auto');
  assert.equal(drawTimesOf({ drawTimes: 'auto', penType: 'marker' }), 1);
  assert.equal(drawTimesOf({ drawTimes: '2', penType: 'marker' }), 2);
  const r = run('dla', { allowReverse: false, drawTimes: '2' });
  assert.equal(r.stats.even, undefined);
  assert.ok(r.stats.total.drawMm > 1.9 * run('dla', { allowReverse: false, drawTimes: '1' }).stats.total.drawMm);
  // Uten penntype virker antallet også når linjene bare slås sammen i endene
  const ends = run('dla', { penLiftMode: 'ends', drawTimes: '3' });
  assert.ok(Math.abs(ends.stats.total.drawMm / run('dla', { penLiftMode: 'ends' }).stats.total.drawMm - 3) < 0.01);
});

test('rettelsene i kontrollen gjelder alle rundene likt', () => {
  const r = run('dla', { drawTimes: '2', fixWorn: true, penWidthMm: 2 });
  assert.ok(r.stats.total.fixed.fixWorn > 0);
  assert.ok(Math.abs(total(singleLines(r.layers).flatMap((l) => l.polylines)) * 2 / r.stats.total.drawMm - 1) < 0.03);
});

test('gamle lenker, filer og profiler tegnes som før, og nye husker valget', () => {
  const read = (compact) => cleanSetup(expandPreset(JSON.parse(JSON.stringify(compact)), defs, defaultGlobals()), getGenerator).globals;
  const pick = (g) => [g.penLiftMode, g.drawTimes];
  assert.deepEqual(pick(read({ g: 'dla', p: {}, G: {} })), ['ends', '1']);
  assert.deepEqual(pick(read({ g: 'dla', p: {}, G: { penLiftMode: 'one-line' } })), ['one-line', '1']);
  assert.deepEqual(pick(read({ g: 'dla', p: {}, G: { penType: 'pencil', penPasses: 2 } })), ['ends', '2']);
  assert.deepEqual(pick(read({ g: 'dla', p: {}, G: { penPasses: 3 } })), ['ends', '1'], 'antallet virket ikke uten penntype');
  const file = cleanSetup({ generatorId: 'dla', params: {}, globals: { penLiftMode: 'network', penPasses: 1 } }, getGenerator).globals;
  assert.deepEqual(pick(file), ['network', '1']);
  for (const g of [{}, { drawTimes: '4' }, { penLiftMode: 'ends' }, { drawTimes: '1', penLiftMode: 'one-line' }]) {
    const globals = { ...defaultGlobals(), ...g };
    assert.deepEqual(pick(read(compactPreset({ generatorId: 'dla', params: defs('dla'), globals }, defs, defaultGlobals()))), pick(globals));
  }
  assert.equal(profileValues({ penPasses: 3 }).drawTimes, '3');
  assert.equal(profileValues({ penPasses: 1 }).drawTimes, undefined);
});
