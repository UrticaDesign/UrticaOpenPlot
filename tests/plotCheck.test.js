// «Kontroll før nedlasting» (core/plotCheck.js): hva den finner, og hva den lar være i fred.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkPlot, measurePlot } from '../core/plotCheck.js';
import { defaultGlobals, GLOBAL_PARAMS } from '../core/settings.js';
import { applyFixClip, applyPlotFixes, FIX_OFF } from '../core/plotFix.js';
import { lengthOf, measureCrowding } from '../core/crowding.js';
import { analyzeDrawing, evaluateProfile } from '../core/penProfile.js';
import { runPipeline } from '../core/pipeline.js';
import { defaultParams, getGenerator } from '../generators/index.js';

const paper = { widthMm: 210, heightMm: 297, boundsMm: { x: 20, y: 20, w: 170, h: 257 } };
const layer = (...polylines) => [{ layerIndex: 0, name: 'Lag', polylines }];
const check = (layers, { stats = { penLifts: 10, seconds: 600 }, ...globals } = {}) => checkPlot({ layers, paper, globals: { ...defaultGlobals(), ...globals }, stats });
const ids = (r) => r.items.map((i) => i.id);
const fix = (r, id) => r.items.find((i) => i.id === id).fixes[0];

test('en ryddig tegning får grønt lys, og endres ikke', () => {
  const layers = layer([[30, 30], [180, 30]], [[30, 40], [180, 40]]);
  const before = JSON.stringify(layers);
  const r = check(layers);
  assert.equal(r.level, 'good');
  assert.deepEqual(ids(r), ['good']);
  assert.equal(JSON.stringify(layers), before);
});

test('linjer utenfor arket og i margen skilles, og stedene ligger på arket', () => {
  const r = check(layer([[30, 30], [230, 30]], [[5, 100], [100, 100]]));
  assert.deepEqual(ids(r), ['outside', 'margin']);
  assert.equal(r.level, 'warn');
  assert.equal(r.warnings, 1);
  assert.deepEqual(r.items[0].spots, [[210, 30]]);
  assert.deepEqual(r.items[1].spots, [[5, 100]]);
});

test('hakking er skarpe knekk tett i tett, ikke korte biter i en myk kurve', () => {
  const zigzag = Array.from({ length: 60 }, (_, i) => [50 + i * 0.05, 50 + (i % 2) * 0.3]);
  const circle = Array.from({ length: 721 }, (_, i) => [100 + 10 * Math.cos((i * Math.PI) / 360), 100 + 10 * Math.sin((i * Math.PI) / 360)]);
  assert.equal(measurePlot(layer(circle), paper).hacks, 0);
  const many = Array.from({ length: 8 }, (_, k) => zigzag.map(([x, y]) => [x, y + k * 10]));
  assert.ok(ids(check(layer(...many))).includes('hacks'));
});

test('mange lag blekk på samme sted meldes, ett kryss gjør det ikke', () => {
  const back = Array.from({ length: 400 }, (_, i) => [i % 2 ? 60 : 50, 50 + i * 0.02]);
  assert.ok(ids(check(layer(back))).includes('worn'));
  assert.equal(measurePlot(layer([[50, 50], [60, 60]], [[60, 50], [50, 60]]), paper).wornMm2, 0);
});

test('prikker meldes bare når de er rusk i en tegning med lange streker', () => {
  const dots = Array.from({ length: 40 }, (_, i) => [[30 + i * 3, 60], [30.1 + i * 3, 60]]);
  const lines = Array.from({ length: 60 }, (_, i) => [[30, 80 + i * 2], [150, 80 + i * 2]]);
  assert.ok(ids(check(layer(...dots, ...lines))).includes('specks'));
  assert.ok(!ids(check(layer(...dots))).includes('specks'));
});

test('tid og penneløft følger brukerens grenser, og 0 slår dem av', () => {
  const lines = layer([[30, 30], [180, 30]]);
  const stats = { penLifts: 7000, seconds: 4 * 3600 };
  const r = check(lines, { stats });
  assert.deepEqual(ids(r), ['lifts', 'time']);
  assert.deepEqual(fix(check(lines, { stats, penLiftMode: 'ends' }), 'lifts').set, { penLiftMode: 'even' });
  assert.deepEqual(fix(r, 'time').set, { splitPlotMinutes: 60 });
  // Lang tid skader ikke, så det er ikke rødt, men brukerens egen grense skal være med når programmet spør
  assert.equal(r.level, 'ok');
  assert.ok(r.ask);
  assert.deepEqual(ids(check(lines, { stats, checkMaxLifts: 0, checkMaxMinutes: 0 })), ['good']);
});

test('en tom tegning sier fra', () => assert.deepEqual(ids(check(layer())), ['empty']));

// ---------------------------------------------------------------- rettelsene (core/plotFix.js)
const total = (layers) => layers.flatMap((l) => l.polylines).reduce((s, pl) => s + lengthOf(pl), 0);
const fixed = (layers, g) => applyFixClip(applyPlotFixes(layers, { ...defaultGlobals(), ...g }, paper), g, paper);

test('hvert funn sier hva som skjer på papiret, og har en knapp', () => {
  const zigzag = Array.from({ length: 60 }, (_, i) => [50 + i * 0.05, 50 + (i % 2) * 0.3]);
  const layers = layer(
    [[30, 30], [230, 30]], [[5, 100], [100, 100]],
    ...Array.from({ length: 8 }, (_, k) => zigzag.map(([x, y]) => [x, y + k * 10])),
    ...Array.from({ length: 40 }, (_, i) => [[30 + i * 3, 160], [30.1 + i * 3, 160]]),
    ...Array.from({ length: 300 }, (_, i) => [[30, 180 + i * 0.1], [150, 180 + i * 0.1]]),
  );
  const g = { ...defaultGlobals(), penType: 'brush', paperType: 'copy', paperBackground: 'black', plotMachine: 'axidrawMini' };
  const profile = evaluateProfile(analyzeDrawing(layers, paper, 0.4), g);
  layers[0].pauseBefore = true;
  const r = checkPlot({ layers, paper, globals: { ...g, layerCodes: 'never' }, stats: { penLifts: 7000, seconds: 4 * 3600 }, profile });
  assert.deepEqual(ids(r).sort(), ['codes', 'darkPaper', 'dense', 'hacks', 'lifts', 'margin', 'outside', 'paperWet', 'reach', 'specks', 'time', 'worn']);
  for (const i of r.items) {
    assert.ok(i.effect && i.fixes.length, i.id);
    const known = new Set(GLOBAL_PARAMS.map((d) => d.key));
    for (const f of i.fixes) for (const k of Object.keys(f.set)) assert.ok(known.has(k), k);
  }
  const levels = r.items.map((i) => i.level);
  assert.deepEqual(levels, [...levels].sort((a, b) => (b === 'warn') - (a === 'warn')), 'det røde står først');
});

test('korte streker og hakking rettes, og en liten ring står', () => {
  const ring = [[60, 60], [60.05, 60], [60.05, 60.05], [60, 60]];
  const out = fixed(layer([[30, 60], [30.1, 60]], ring, [[30, 80], [150, 80]]), { fixSpecks: true });
  assert.deepEqual(out[0].polylines, [ring, [[30, 80], [150, 80]]]);
  const zigzag = Array.from({ length: 60 }, (_, i) => [50 + i * 0.05, 50 + (i % 2) * 0.3]);
  assert.equal(measurePlot(layer(zigzag), paper).scrubs, 1);
  assert.equal(measurePlot(fixed(layer(zigzag), { fixHacks: true }), paper).hacks, 0);
  const spike = [[50, 50], [50.2, 50.4], [50.4, 50], [70, 50]];
  assert.deepEqual(fixed(layer(spike), { fixHacks: true })[0].polylines[0], spike, 'én skarp spiss er en del av formen');
});

test('for tette streker tynnes ut, og omriss, kryss og andre penner står', () => {
  const box = [[40, 40], [90, 40], [90, 90], [40, 90], [40, 40]];
  const hatch = Array.from({ length: 80 }, (_, i) => [[41, 41 + i * 0.2], [80, 41 + i * 0.2]]);
  const cross = Array.from({ length: 10 }, (_, i) => [[42 + i * 3, 41], [42 + i * 3, 80]]);
  const w = () => 0.4;
  const before = [{ layerIndex: 0, polylines: [box, ...hatch, ...cross] }, { layerIndex: 1, polylines: [[[41, 41.1], [80, 41.1]]] }];
  assert.ok(measureCrowding(before, w).crowd > 0.5);
  const after = fixed(before, { fixThin: true });
  assert.equal(measureCrowding(after, w).crowd, 0);
  assert.ok(after[0].polylines.includes(box));
  for (const c of cross) assert.ok(after[0].polylines.includes(c));
  assert.equal(after[1].polylines.length, 1);
  assert.ok(total([after[0]]) < total([before[0]]) * 0.65);
  const single = [{ ...before[0], keepRetrace: true }];
  assert.equal(fixed(single, { fixThin: true })[0].polylines, single[0].polylines, 'én lang linje deles ikke');
});

test('en spiral som ligger tett på seg selv, tynnes ut', () => {
  const spiral = Array.from({ length: 4000 }, (_, i) => { const t = i / 20; return [100 + 0.03 * t * Math.cos(t), 100 + 0.03 * t * Math.sin(t)]; });
  assert.ok(measureCrowding(layer(spiral), () => 0.4).crowd > 0.5);
  assert.ok(measureCrowding(fixed(layer(spiral), { fixThin: true }), () => 0.4).crowd < 0.05);
});

test('for mye blekk tas bort, og detaljene i det minste laget går foran', () => {
  const back = Array.from({ length: 200 }, (_, i) => [[50, 50 + i * 0.02], [90, 50 + i * 0.02]]);
  const detail = [[50, 52], [90, 52.5]];
  const layers = [{ layerIndex: 0, polylines: back }, { layerIndex: 1, polylines: [detail] }];
  assert.ok(measurePlot(layers, paper).heavyMm2 > 100);
  const out = fixed(layers, { fixWorn: true });
  assert.ok(measurePlot(out, paper).wornMm2 < 20);
  assert.deepEqual(out[1].polylines, [detail]);
});

test('klipping ved arket og ved margen', () => {
  const layers = layer([[30, 30], [230, 30]], [[5, 100], [100, 100]]);
  assert.deepEqual(fixed(layers, { fixClip: 'sheet' })[0].polylines, [[[30, 30], [210, 30]], [[5, 100], [100, 100]]]);
  assert.deepEqual(fixed(layers, { fixClip: 'margin' })[0].polylines, [[[30, 30], [190, 30]], [[20, 100], [100, 100]]]);
});

test('ingen rettelser er på fra start, og de som er på, kan tas tilbake', () => {
  const g = defaultGlobals();
  for (const [k, off] of Object.entries(FIX_OFF)) assert.equal(g[k], off, k);
  const layers = layer([[30, 60], [30.1, 60]], [[30, 80], [150, 80]]);
  assert.equal(applyPlotFixes(layers, g, paper), layers);
  const r = check(layers, { fixSpecks: true, stats: { penLifts: 1, seconds: 60, fixed: { fixSpecks: 40 } } });
  assert.deepEqual(ids(r), ['good', 'fixSpecks']);
  assert.match(r.items[1].text, /40/);
  assert.deepEqual(fix(r, 'fixSpecks').set, { fixSpecks: false });
});

test('rettelsene brukes i hele kjeden, og statistikken følger med', () => {
  const gen = getGenerator('heleShaw');
  const run = (g) => runPipeline({ generator: gen, params: defaultParams(gen), globals: { ...defaultGlobals(), ...g } });
  const [a, b] = [run({}), run({ fixThin: true })];
  assert.ok(b.stats.total.drawMm < a.stats.total.drawMm);
  assert.ok(b.stats.total.fixed.fixThin > 0);
});
