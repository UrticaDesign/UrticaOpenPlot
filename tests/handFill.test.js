// «Håndtegnet» er standardfyllet, kan endres, og gamle oppsett ser ut som før (Urtica 28. des.)
import { OLD_GAPS } from '../core/closeGaps.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FILL_PATTERNS, MIXED_EXTRA_FILLS, MIXED_FILLS, fillRings, insideRings } from '../core/fillEngine.js';
import { STROKE_NAMES } from '../core/handHatch.js';
import { layerFillPlan } from '../core/layerFill.js';
import { OLD_FILLS, renewFills } from '../core/oldFill.js';
import { OWN_FILLS, linkOwnFill, ownFillExtended } from '../core/ownFill.js';
import { runPipeline } from '../core/pipeline.js';
import { createRng } from '../core/prng.js';
import { cleanSetup } from '../core/safePreset.js';
import { HAND_FILL_DEFS, defaultGlobals } from '../core/settings.js';
import { compactPreset, expandPreset } from '../core/shareCode.js';
import { defaultParams, getGenerator } from '../generators/index.js';

const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];
const O = [box(0, 0, 40, 30), box(12, 8, 14, 12)];
const fill = (o = {}, rings = O) => fillRings(rings, { pattern: 'hand', spacingMm: 1, angleDeg: 45, ...o }, createRng(5));
const ink = (pls) => pls.reduce((s, pl) => s + pl.slice(1).reduce((t, q, i) => t + Math.hypot(q[0] - pl[i][0], q[1] - pl[i][1]), 0), 0);
const defs = (id) => defaultParams(getGenerator(id));

test('håndtegnet fyll holder seg i flaten, er tett nok og likt hver gang', () => {
  for (const handStyle of Object.keys(STROKE_NAMES)) {
    const got = fill({ handStyle });
    assert.ok(got.length > 20, handStyle);
    assert.deepEqual(fill({ handStyle }), got, handStyle);
    if (handStyle !== 'dots') for (const pl of got) {
      const [x, y] = pl[pl.length >> 1];
      assert.ok(insideRings(O, x, y) || Math.min(Math.abs(x - 12), Math.abs(x - 26), Math.abs(y - 8), Math.abs(y - 20), x, y, 40 - x, 30 - y) < 0.4, `${handStyle}: ${x}, ${y}`);
    }
  }
  const area = 40 * 30 - 14 * 12;
  assert.ok(ink(fill()) > area * 0.75 && ink(fill()) < area * 1.2, `${ink(fill())}`);
});

test('smale flater blir ikke stående tomme', () => {
  assert.ok(ink(fill({ spacingMm: 0.6 }, [box(0, 0, 0.7, 20)])) > 10);
});

test('strøkene kan endres: slag, lengde, ujevnhet, trykk og variant', () => {
  const plain = fill();
  for (const o of [{ handStyle: 'cross' }, { handLengthPct: 50 }, { handUneven: 0 }, { handTwicePct: 60 }, { handVariant: 2 }]) assert.notDeepEqual(fill(o), plain, JSON.stringify(o));
  assert.ok(ink(fill({ handTwicePct: 100 })) > ink(plain) * 1.8);
});

test('verktøyene med fyll starter med det håndtegnede, og valgene virker fra panelet', () => {
  assert.equal(FILL_PATTERNS[0], 'hand');
  assert.ok(!MIXED_FILLS.includes('hand') && !MIXED_EXTRA_FILLS.includes('hand')); // gamle «Blandet» er uendret
  assert.equal(defaultGlobals().fillPattern, 'hand');
  for (const [id, s] of Object.entries(OWN_FILLS)) {
    const p = { ...defs(id), ...s.turnOn() };
    if (id !== 'thinSection') assert.equal(s.pattern(p), 'hand', id);
  }
  const p = { ...defs('schotter'), cols: 6, rows: 8, fillStyle: 'hand' };
  const e = { generatorId: 'schotter', params: p };
  const g = { ...defaultGlobals(), seed: 3 };
  Object.assign(g, linkOwnFill([e], e, g));
  assert.ok(!ownFillExtended(g));
  const draw = (more) => runPipeline({ generator: getGenerator('schotter'), params: p, globals: { ...g, ...more } }).layers.map((l) => l.polylines);
  const plain = draw({});
  for (const d of HAND_FILL_DEFS) {
    const v = d.type === 'select' ? 'cross' : d.max;
    assert.ok(ownFillExtended({ ...g, [d.key]: v }), d.key);
    assert.notDeepEqual(draw({ [d.key]: v }), plain, d.key);
  }
});

test('lenker, koder og oppsett fra før beholder fyllet sitt', () => {
  const G = defaultGlobals();
  for (const [id, old] of Object.entries(OLD_FILLS)) {
    const p = defs(id);
    for (const k of Object.keys(old)) assert.notEqual(p[k], old[k], `${id}.${k}`);
    const before = expandPreset({ g: id, p: {}, G: {} }, defs, G);
    assert.deepEqual(before.params, { ...p, ...old, ...OLD_GAPS[id] }, id);
    assert.equal(before.globals.fillPattern, 'parallel');
    const again = expandPreset(compactPreset(before, defs, G), defs, G);
    assert.deepEqual([again.params, again.globals], [before.params, before.globals], id);
    const now = { generatorId: id, params: p, globals: G };
    const back = expandPreset(compactPreset(now, defs, G), defs, G);
    assert.deepEqual([back.params, back.globals], [p, G], id);
    const two = expandPreset({ g: id, p: {}, G: {}, s: [{ g: id, p: {} }, { g: id, p: {} }] }, defs, G);
    assert.deepEqual(two.stack[1].params, before.params, id);
    const file = cleanSetup({ generatorId: id, params: {}, globals: {} }, getGenerator).params;
    for (const [k, v] of Object.entries(old)) assert.equal(file[k], v, id);
  }
  // Et lag med eget fyll lagret ikke mønsteret når det var parallelle linjer
  const plan = layerFillPlan([{ generator: getGenerator('maze'), params: { ...defs('maze'), layerFills: { 0: { fillShow: 'both', fillSource: 'faces' } } } }], G);
  assert.equal(plan.of('0:0').fillPattern, 'parallel');
});

test('det nettleseren husker: nytt fyll der brukeren ikke har valgt selv', () => {
  const p = { textImage: { letterFill: 'parallel' }, voronoi: { cellFillPattern: 'parallel' }, wood: { woodFill: 'wavy' }, truchet: { fillPattern: 'parallel' } };
  renewFills(p, { voronoi: ['cellFillPattern'] }, new Set(['truchet']), defs);
  assert.deepEqual(p, { textImage: { letterFill: 'hand' }, voronoi: { cellFillPattern: 'parallel' }, wood: { woodFill: 'wavy' }, truchet: { fillPattern: 'parallel' } });
});
