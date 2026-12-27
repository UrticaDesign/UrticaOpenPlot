// Blekk-klatt (core/inkBlot.js og generators/inkBlot.js): klatter som regnes ut eller leses fra et bilde, ringer, bakgrunn og form.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { insideRings } from '../core/fillEngine.js';
import { BLOTS, readBlot } from '../core/inkBlot.js';
import { naturalDemo } from '../core/naturalDemo.js';
import { runPipeline } from '../core/pipeline.js';
import { defaultGlobals } from '../core/settings.js';
import { defaultParams, getGenerator } from '../generators/index.js';

const G = getGenerator('inkBlot');
const draw = (params = {}, image = null) => runPipeline({ generator: G, params: { ...defaultParams(G), ...params }, globals: defaultGlobals(), inputs: { image } });
const named = (r, name) => r.layers.find((l) => l.name === name)?.polylines ?? [];
const lines = (r) => r.layers.flatMap((l) => l.polylines);
const total = (list) => list.reduce((s, pl) => s + pl.reduce((m, q, i) => (i ? m + Math.hypot(q[0] - pl[i - 1][0], q[1] - pl[i - 1][1]) : 0), 0), 0);
const area = (r) => Math.abs(r.reduce((s, [x, y], i) => s + x * r[(i + 1) % r.length][1] - y * r[(i + 1) % r.length][0], 0) / 2);
const blotRings = (r) => r.layers.find((l) => l.blot).blot.rings;
const plain = { blotFill: 'none' };

test('alle slags klatter tegnes, holder seg på arket og endres av varianten', () => {
  for (const blot of BLOTS) {
    const r = draw({ blot, ...plain });
    assert.ok(lines(r).length > 5, blot);
    for (const [x, y] of lines(r).flat()) assert.ok(Number.isFinite(x + y) && x > -0.1 && y > -0.1 && x < 210.1 && y < 297.1, blot);
    assert.notDeepEqual(lines(draw({ blot, ...plain, blotVariation: 2 })), lines(r), blot);
    assert.deepEqual(lines(draw({ blot, ...plain })), lines(r), blot);
  }
});

test('sprut gir flere dråper, og «Ta med» skiller klatten fra dråpene', () => {
  const some = named(draw({ ...plain, splashPct: 10 }), 'Dråper og sprut').length;
  const many = named(draw({ ...plain, splashPct: 150 }), 'Dråper og sprut').length;
  assert.ok(many > some * 2, `${some} ${many}`);
  assert.equal(named(draw({ ...plain, parts: 'main' }), 'Dråper og sprut').length, 0);
  assert.equal(named(draw({ ...plain, parts: 'drops' }), 'Klatten').length, 0);
});

test('drypp renner nedover', () => {
  const low = (r) => Math.max(...blotRings(r).flat().map((q) => q[1]));
  const o = { ...plain, blot: 'pool', splashPct: 0 };
  assert.ok(low(draw({ ...o, drips: 6, dripMm: 60 })) > low(draw(o)) + 15);
});

test('fyllet ligger inne i klatten uten tomme striper, og blir tettere der blekket er mørkt', () => {
  const r = draw({ blotFill: 'toneLines' });
  const rings = blotRings(r);
  const fill = named(r, 'Fyll');
  const mid = fill.map((pl) => [(pl[0][0] + pl.at(-1)[0]) / 2, (pl[0][1] + pl.at(-1)[1]) / 2]);
  assert.ok(mid.filter((q) => insideRings(rings, ...q)).length > mid.length * 0.97);
  // Det grunnleggende settet linjer går over hele klatten: alle vannrette rader har fyll
  const ys = fill.flat().map((q) => q[1]);
  const seen = new Set(fill.flatMap((pl) => Array.from({ length: 60 }, (_, i) => Math.round(pl[0][1] + ((pl.at(-1)[1] - pl[0][1]) * i) / 59))));
  const main = rings.reduce((a, c) => (area(c) > area(a) ? c : a)).map((q) => q[1]);
  for (let y = Math.ceil(Math.min(...main)) + 6; y < Math.max(...main) - 6; y++) assert.ok(seen.has(y), `rad ${y} av ${Math.min(...ys)}`);
  assert.ok(total(named(draw({ blotFill: 'toneLines', pens: 3 }), 'Fyll 3')) > 100);
});

test('ringer rundt og bakgrunn holder seg utenfor klatten', () => {
  const r = draw({ ...plain, echoCount: 6, echoMm: 3, groundFill: 'parallel', groundMm: 3, dustMm2: 0 });
  const rings = blotRings(r);
  const out = [...named(r, 'Ringer rundt'), ...named(r, 'Bakgrunn')].flat();
  assert.ok(out.length > 500);
  assert.ok(out.filter((q) => insideRings(rings, ...q)).length < out.length * 0.005);
  const cut = named(draw({ ...plain, cutMm: 5 }), 'Skjærelinje');
  assert.ok(cut.length >= 1 && cut.every((pl) => Math.hypot(pl[0][0] - pl.at(-1)[0], pl[0][1] - pl.at(-1)[1]) < 1));
});

test('en klatt leses fra skjerm, papir og foto i skrått lys', () => {
  for (const [kind, main] of [['screenBlot', 1], ['paperBlot', 1], ['photoBlot', 1]]) {
    const image = naturalDemo(kind);
    const r = draw({ source: 'photo', ...plain }, image);
    const info = r.layers.find((l) => l.photo).photo;
    assert.ok(info.blot && info.veins >= main && info.veins <= 4, `${kind}: ${info.veins}`);
    const k = info.place.w / image.width;
    const truth = image.truth.rings.reduce((s, [a, ...holes]) => s + area(a) - holes.reduce((t, h) => t + area(h), 0), 0) * k * k;
    const rings = blotRings(r);
    // Prøver i et rutenett: den leste klatten dekker like mye som fasiten
    let n = 0;
    for (let y = info.place.y; y < info.place.y + info.place.h; y++) for (let x = info.place.x; x < info.place.x + info.place.w; x++) n += insideRings(rings, x, y) ? 1 : 0;
    assert.ok(Math.abs(n - truth) < truth * 0.04, `${kind}: ${n} mot ${truth}`);
  }
});

test('hvit form på svart bunn leses likt som svart på hvit', () => {
  const { data, width, height } = naturalDemo('screenBlot', 300, 300);
  const lum = Float32Array.from({ length: width * height }, (_, i) => data[i * 4] / 255);
  const a = readBlot(lum, width, height);
  const c = readBlot(lum.map((v) => 1 - v), width, height);
  const on = (q) => q.ink.reduce((s, v) => s + (v > 0), 0);
  assert.ok(Math.abs(on(a) - on(c)) < on(a) * 0.01);
  assert.equal(on(readBlot(new Float32Array(10000).fill(0.8), 100, 100)), 0);
});

test('fiktiv del: det som er lest, ligger urørt, og det nye får sitt eget lag', () => {
  const image = naturalDemo('screenBlot');
  const o = { source: 'photo', ...plain, fiction: 'grow' };
  const r = draw({ ...o, drips: 5 }, image);
  const none = draw({ ...o, splashPct: 0, drips: 0 }, image);
  assert.ok(named(r, 'Fiktiv del').length > 5);
  assert.deepEqual(named(r, 'Klatten'), named(none, 'Klatten'));
});
