// Ta bort og endre alt i designvinduet (core/stageEdits.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getGenerator, defaultParams } from '../generators/index.js';
import { runPipeline } from '../core/pipeline.js';
import { GLOBAL_SECTIONS, defaultGlobals } from '../core/settings.js';
import { MAP_SECTION } from '../core/mapContext.js';
import { insideRings } from '../core/fillEngine.js';
import { applyEraseMarks } from '../core/lineEraser.js';
import { applyDrawingEdits, singleLayer } from '../core/lineEdits.js';
import { compactPreset, expandPreset } from '../core/shareCode.js';
import { OWN_FILLS } from '../core/ownFill.js';
import './tracedAll.js';
import { t } from '../core/i18n.js';
import { STAGE_ITEMS, areaFillsOf, itemsOfLayer, removedLayersOf, smallestAt, stageItemsNow, withAreaFill, withRemovedLayer } from '../core/stageEdits.js';

const entry = (id, more = {}) => ({ generatorId: id, generator: getGenerator(id), params: { ...defaultParams(getGenerator(id)), ...more }, label: getGenerator(id).meta.name, shapeArea: 'global' });
const globals = (more = {}) => ({ ...defaultGlobals(), seed: 3, ...more });
const run = (stack, g = globals()) => runPipeline({ ...stack[0], globals: g, stack: stack.length > 1 ? stack : null });
const line = (pl) => [pl, [...pl].reverse()].map((q) => JSON.stringify(q.map((p) => p.map((v) => Math.round(v * 1000) / 1000 || 0)))).sort()[0];
const lines = (r, key) => r.layers.filter((l) => !key || l.fillKey === key).flatMap((l) => l.polylines).map(line).sort();
const RAW = { enableLineJoining: false, enablePathSorting: false, enableDeduplication: false, nodeReduce: 'off' };
const squares = (more = {}) => entry('schotter', { cols: 5, rows: 6, ...more });
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
// Avrunding i siste desimal kan falle ulikt, så lengden på strekene sammenlignes når teksten ikke er helt lik
const alike = (a, b) => same(lines(a), lines(b)) || (lines(a).length === lines(b).length && Math.abs(a.stats.total.drawMm - b.stats.total.drawMm) < 1e-4 * a.stats.total.drawMm);
const inside = (r, area) => r.layers.flatMap((l) => l.polylines).filter((pl) => { const m = pl[Math.floor(pl.length / 2)], a = pl[0]; return insideRings(area.rings, (a[0] + m[0]) / 2, (a[1] + m[1]) / 2); }).length;

test('et lag kan tas bort og hentes tilbake, og de andre lagene beholder pennen sin', () => {
  const stack = [squares(), entry('spirograph'), squares({ cols: 4 })];
  const r0 = run(stack, globals({ showFrame: true }));
  const gone = { ...stack[1], params: { ...stack[1].params, removedLayers: withRemovedLayer(stack[1].params, '0', true) } };
  const r1 = run([stack[0], gone, stack[2]], globals({ showFrame: true }));
  assert.equal(lines(r1, '1:0').length, 0);
  for (const k of ['0:0', '2:0']) assert.deepEqual(lines(r1, k), lines(r0, k));
  const pens = (r) => Object.fromEntries(r.layers.map((l) => [l.name, l.layerIndex]));
  for (const [name, idx] of Object.entries(pens(r1))) assert.equal(idx, pens(r0)[name], name);
  assert.ok(r1.fillLayers.some((l) => l.key === '1:0'), 'laget må kunne hentes tilbake');
  assert.equal(withRemovedLayer(gone.params, '0', false), undefined);
});

test('alt kan tas bort, også mønsterets eget fyll og fyllet i knuter', () => {
  for (const e of [squares({ fillStyle: 'parallel' }), entry('celticKnot')]) {
    const g = globals({ fillShow: 'both', fillSource: e.generatorId === 'celticKnot' ? 'band' : 'own' });
    const n = run([e], g).fillLayers.length;
    const r = run([{ ...e, params: { ...e.params, removedLayers: Array.from({ length: n }, (_, i) => String(i)) } }], g);
    assert.equal(lines(r).length, 0, e.generatorId);
  }
});

test('ett felt kan stå tomt eller få et annet mønster, og resten av fyllet er uendret', () => {
  for (const [e, g] of [
    [squares(), globals({ fillShow: 'both', fillSource: 'faces', ...RAW })],
    [squares({ fillStyle: 'parallel' }), globals({ fillShow: 'both', fillSource: 'own', ...RAW })],
    [squares({ fillStyle: 'mixed' }), globals(RAW)],
  ]) {
    const plain = run([e], g);
    const r0 = run([e], { ...g, pickAreas: true });
    assert.ok(alike(r0, plain), 'å gjøre feltene valgbare endrer ikke tegningen');
    assert.ok(r0.fillAreas.length > 5);
    const area = r0.fillAreas[7];
    const at = r0.fillAreas[7].rings[0].reduce((s, p, i, all) => [s[0] + p[0] / all.length, s[1] + p[1] / all.length], [0, 0]);
    const off = run([e], { ...g, areaFills: withAreaFill(g, area, area.key, at, { off: true }) });
    assert.ok(inside(off, area) < inside(plain, area), 'feltet er tømt');
    const kept = new Set(lines(plain));
    assert.ok(lines(off).every((l) => kept.has(l)), 'resten er som før');
    const dots = run([e], { ...g, areaFills: withAreaFill(g, area, area.key, at, { fillPattern: 'dots', fillSpacingMm: 1 }) });
    assert.ok(lines(dots).length > lines(off).length);
    const now = new Set(lines(dots));
    assert.ok(lines(off).every((l) => now.has(l)));
  }
});

test('feltene kan velges i alle mønstre med eget fyll uten at tegningen endres', () => {
  for (const id of Object.keys(OWN_FILLS)) {
    const gen = getGenerator(id);
    const e = entry(id);
    const spec = OWN_FILLS[id];
    if ((typeof gen.meta.usesImage === 'function' ? gen.meta.usesImage(e.params) : gen.meta.usesImage) || gen.meta.usesMap) continue;
    Object.assign(e.params, spec.turnOn());
    if (spec.avail && !spec.avail(e.params)) continue;
    assert.ok(alike(run([e], globals({ ...RAW, pickAreas: true })), run([e], globals(RAW))), id);
  }
});

test('valgene fra en lenke renses, og følger med i delingskoden', () => {
  assert.deepEqual(removedLayersOf({ removedLayers: ['1', 1, 'x', null, '<b>', 400] }), ['1']);
  assert.deepEqual(areaFillsOf({ areaFills: [{ key: 'all', x: 1, y: 2, off: true, z: 1 }, { key: 'x', x: 1, y: 1, off: true }, { key: '0:1', x: 1, y: 1, fillPattern: 'nope' }, { key: '0:1', x: NaN, y: 1, off: true }, null, { key: '0:0', x: 3, y: 4, fillPattern: 'dots', fillSpacingMm: 900 }] }), [{ key: 'all', x: 1, y: 2, off: true }, { key: '0:0', x: 3, y: 4, fillPattern: 'dots' }]);
  const many = Array.from({ length: 200 }, (_, i) => ({ key: 'all', x: i, y: i, off: true }));
  const p = { generatorId: 'schotter', params: { ...squares().params, removedLayers: ['0'] }, globals: globals({ areaFills: many }) };
  const def = (id) => defaultParams(getGenerator(id));
  const back = expandPreset(JSON.parse(JSON.stringify(compactPreset(p, def, defaultGlobals()))), def, defaultGlobals());
  assert.deepEqual(back.params.removedLayers, ['0']);
  assert.equal(back.globals.areaFills.length, 200);
});

test('en valgt strek kan tas bort uten å røre strekene i andre lag', () => {
  const layers = [{ layerIndex: 0, polylines: [[[0, 0], [10, 0]], [[0, 5], [10, 5]]] }, { layerIndex: 1, polylines: [[[5, -5], [5, 5]]] }];
  const out = applyEraseMarks(layers, [[5, 0, 0.05, 1, 0]]);
  assert.deepEqual(out.map((l) => l.polylines.length), [1, 1]);
  assert.deepEqual(applyEraseMarks(layers, [[5, 0, 0.5, 1]]).map((l) => l.polylines.length), [1, 0], 'vanlige merker virker som før');
});

test('hver ting i listen har et felt å endre den i, og verdier som slår den av', () => {
  const defs = new Map([...GLOBAL_SECTIONS.flatMap((s) => s.params), ...MAP_SECTION.params].filter((d) => d.key).map((d) => [d.key, d]));
  for (const it of STAGE_ITEMS) {
    assert.ok(defs.has(it.open), `${it.id}: ${it.open}`);
    for (const k of Object.keys(it.off())) assert.ok(defs.has(k) || ['invert', 'handGuidesOff'].includes(k), `${it.id}: ${k}`);
    for (const lang of ['en', 'de']) assert.ok(t(it.name, lang) !== it.name || ['Signatur', 'QR-kode', 'Nordpil'].some((w) => it.name.startsWith(w)), `${it.id} mangler på ${lang}`);
    if (it.on) assert.equal(it.on({ ...defaultGlobals(), ...it.off() }), false, it.id);
  }
});

test('alle lag som ikke kommer fra et mønster, finnes i listen', () => {
  const named = new Set(STAGE_ITEMS.flatMap((it) => it.layer || []));
  const src = ['pipeline.js', 'strokeEffects.js', 'globalFill.js', 'handDrawn.js'].map((f) => readFileSync(new URL(`../core/${f}`, import.meta.url), 'utf8')).join('\n');
  for (const [, name] of src.matchAll(/(?:push|extraLayer|add)\([^\n]*?name: '([^']+)'/g)) assert.ok(named.has(name), name);
  const g = globals({ showFrame: true, showSignature: true, signatureText: 'U', cropMarksOn: true, shapeType: 'circle', shapeOutlineLayer: 'own', fillShow: 'both', fillLayer: 'own' });
  const r = run([squares()], g);
  for (const l of r.layers) assert.ok(/^\d+:\d+$/.test(l.fillKey || '') || itemsOfLayer(l, g).length, l.name);
  assert.deepEqual(stageItemsNow(g, r.layers).map((it) => it.id).filter((id) => ['fill', 'shapeOutline', 'frame', 'signature', 'cropMarks'].includes(id)), ['fill', 'shapeOutline', 'frame', 'signature', 'cropMarks']);
  assert.ok(smallestAt([{ rings: [[[0, 0], [9, 0], [9, 9], [0, 9], [0, 0]]], area: 81 }], 4, 4));
});

test('med hånden på kan kanten rundt formen velges for seg, og hjelpestrekene tas bort', () => {
  const g = globals({ handStyle: 'sketch', handAmount: 100, shapeType: 'circle', shapeOutline: 'single', ...RAW });
  const r = run([squares()], g);
  const drawn = new Set(r.layers.flatMap((l) => l.polylines).map((pl) => JSON.stringify(pl[0])));
  const edge = r.itemLines.find((it) => it.id === 'shapeOutline');
  assert.ok(edge && edge.polylines.some((pl) => drawn.has(JSON.stringify(pl[0]))), 'kanten følger hånden');
  const guides = (stack, more) => run(stack, globals(more)).layers.filter((l) => l.name === 'Hjelpestreker').length;
  const off = STAGE_ITEMS.find((it) => it.id === 'handGuides').off();
  const own = [{ ...squares(), hand: 'architect' }, squares()];
  assert.equal(guides(own), 1);
  assert.equal(guides(own, off), 0);
  assert.equal(guides([squares()], { handStyle: 'architect', handGuides: true, ...off }), 0);
});

test('avansert skygge kan tas bort for seg, og et lag som er tatt bort, får ingen skygge', () => {
  const g = globals({ advSource: 'closed' });
  const r = run([squares()], g);
  const shade = r.layers.filter((l) => l.shade || l.name === 'Lys og skygge');
  assert.ok(shade.length);
  for (const l of shade) assert.deepEqual(itemsOfLayer(l, g).map((it) => it.id), ['advShade']);
  const off = STAGE_ITEMS.find((it) => it.id === 'advShade').off();
  assert.deepEqual(lines(run([squares()], { ...g, ...off })), lines(run([squares()])));
  assert.equal(lines(run([squares({ removedLayers: ['0'] })], g)).length, 0);
});

test('en valgt strek kan tas bort alene også når pennen går over alt to ganger i én rute', () => {
  const redraw = { joinToleranceMm: 0.1, enablePathSorting: true };
  // En T: ruten går fram og tilbake i ett strøk over alle tre armene
  const route = [[0, 0], [10, 0], [10, 10], [10, 0], [20, 0], [10, 0], [0, 0]];
  const layers = [{ layerIndex: 0, passes: 2, polylines: [route] }];
  const arms = singleLayer(layers[0], redraw).polylines;
  const pl = arms.find((q) => q.length === 2 && q.some((p) => p[1] === 10)) || arms.find((q) => q.some((p) => p[1] === 10));
  const { singles } = applyDrawingEdits(layers, [[10, 8, 0.03, 1, 0]], [], redraw);
  assert.equal(singles[0].polylines.length, arms.length - 1);
  assert.ok(!singles[0].polylines.some((q) => q === pl || q.some((p) => p[1] === 10)));
});
