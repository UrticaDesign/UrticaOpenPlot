// SVG til broderiprogrammer (core/threadSvg.js) og valg av plotter (core/plotters.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crowdedCells, longSteps, shortHops, thinLines, threadLines, threadShapes, threadSVG } from '../core/threadSvg.js';
import { beyondReach, codesOn, forPlotter, PLOTTERS, reachOf } from '../core/plotters.js';
import { checkPlot } from '../core/plotCheck.js';
import { runPipeline } from '../core/pipeline.js';
import { defaultGlobals, GLOBAL_PARAMS } from '../core/settings.js';
import { exportSVG } from '../core/svgExporter.js';
import { defaultParams, getGenerator } from '../generators/index.js';

const paper = { widthMm: 210, heightMm: 297, boundsMm: { x: 20, y: 20, w: 170, h: 257 } };
const layer = (layerIndex, color, ...polylines) => ({ layerIndex, name: `Lag ${layerIndex + 1}`, color, polylines });
const box = (x, y, w, h = w) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];
const len = (pl) => pl.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - pl[i - 1][0], q[1] - pl[i - 1][1]) : 0), 0);
const area = (r) => Math.abs(r.reduce((s, [x, y], i) => s + x * r[(i + 1) % r.length][1] - y * r[(i + 1) % r.length][0], 0) / 2);
const region = ([outer, ...holes]) => area(outer) - holes.reduce((s, r) => s + area(r), 0);
const draw = (id) => { const g = getGenerator(id); return runPipeline({ generator: g, params: defaultParams(g), globals: defaultGlobals() }); };

test('linjer tett langs hverandre blir én, kryss og linjer med luft får stå', () => {
  const thin = (...pls) => thinLines([layer(0, '#111111', ...pls)], { gapMm: 0.7 }).layers[0].polylines;
  assert.equal(thin([[0, 0], [40, 0]], [[0, 0.3], [40, 0.3]]).length, 1);
  assert.equal(thin([[0, 0], [40, 0]], [[0, 1], [40, 1]]).length, 2);
  const cross = [[[0, 0], [40, 0]], [[20, -20], [20, 20]], [[0, -8], [40, 8]]];
  assert.deepEqual(thin(...cross).map(len).sort(), cross.map(len).sort());
  assert.equal(thinLines([layer(0, '#111111', [[0, 0], [40, 0]], [[0, 0.3], [40, 0.3]])], { gapMm: 0 }).layers[0].polylines.length, 2);
});

test('en spiral tynnes mot seg selv, og en liten sirkel blir ikke borte', () => {
  const spiral = Array.from({ length: 1200 }, (_, i) => [50 + (i / 100) * 0.4 * Math.cos(i / 16), 50 + (i / 100) * 0.4 * Math.sin(i / 16)]);
  const r = thinLines([layer(0, '#111111', spiral)], { gapMm: 0.7 });
  assert.ok(r.removedMm > 20 && r.layers[0].polylines.length);
  const ring = Array.from({ length: 41 }, (_, i) => [50 + 0.6 * Math.cos((i / 20) * Math.PI), 50 + 0.6 * Math.sin((i / 20) * Math.PI)]);
  assert.equal(thinLines([layer(0, '#111111', ring)], { gapMm: 0.7 }).layers[0].polylines[0].length, ring.length);
});

test('korte stumper fjernes, korte steg slås sammen, og hjørner står', () => {
  assert.equal(threadLines([layer(0, '#111111', [[0, 0], [0.5, 0]], [[0, 10], [30, 10]])]).stats.lines, 1);
  const wave = Array.from({ length: 200 }, (_, i) => [i * 0.2, 3 * Math.sin(i * 0.05)]);
  const long = longSteps(wave);
  for (let i = 1; i < long.length - 1; i++) assert.ok(len(long.slice(i - 1, i + 1)) >= 0.79);
  assert.deepEqual(longSteps(box(0, 0, 10)), box(0, 0, 10));
});

test('rekkefølgen gir korte hopp og mister ingen linjer', () => {
  const lines = [[[0, 90], [10, 90]], [[0, 0], [10, 0]], [[10, 80], [0, 80]], [[10, 10], [0, 10]]];
  const out = shortHops(lines);
  assert.equal(out.length, 4);
  let hop = 0;
  for (let i = 1; i < 4; i++) hop += len([out[i - 1].at(-1), out[i][0]]);
  assert.ok(hop < 95, `${hop}`);
});

test('flatene legges ikke oppå hverandre: det øverste laget klipper ut det under', () => {
  const layers = [layer(0, '#aa0000', box(20, 20, 60), box(100, 20, 30)), layer(1, '#0000aa', box(50, 50, 40))];
  const { groups, stats } = threadShapes(layers);
  assert.equal(stats.shapes, 3);
  const [red, blue] = groups.map((g) => g.shapes.reduce((s, r) => s + region(r), 0));
  assert.ok(Math.abs(red - (3600 - 900 + 900)) < 20, `${red}`);
  assert.ok(Math.abs(blue - 1600) < 8, `${blue}`);
  const whole = threadShapes(layers, { cut: false }).groups[0].shapes.reduce((s, r) => s + region(r), 0);
  assert.ok(Math.abs(whole - 4500) < 20, `${whole}`);
});

test('hull beholdes, små hull fylles, og et omriss rundt alt blir en linje', () => {
  const ring = threadShapes([layer(0, '#111111', box(20, 20, 40), box(30, 30, 10), box(50, 50, 1))]);
  assert.equal(ring.stats.shapes, 1);
  assert.equal(ring.groups[0].shapes[0].length, 2);
  assert.ok(Math.abs(region(ring.groups[0].shapes[0]) - 1500) < 8);
  assert.equal(ring.stats.tiny, 1);
  const frame = threadShapes([layer(0, '#aa0000', box(40, 40, 20)), layer(1, '#111111', box(20, 20, 100))]);
  assert.deepEqual([frame.stats.shapes, frame.stats.lines], [1, 1]);
});

test('åpne linjer kan tas med, og skjules under en flate i et lag over', () => {
  const layers = [layer(0, '#aa0000', [[10, 50], [110, 50]], box(150, 150, 20)), layer(1, '#0000aa', box(40, 40, 20))];
  const r = threadShapes(layers);
  assert.equal(r.stats.lines, 2);
  assert.ok(Math.abs(r.groups[0].lines.reduce((s, pl) => s + len(pl), 0) - 80) < 1);
  assert.equal(threadShapes(layers, { withLines: false }).stats.lines, 0);
});

test('filen har fyll uten strek for flater og strek uten fyll for linjer, og navn blir ikke til kode', () => {
  const { groups } = threadShapes([{ ...layer(0, '#aa0000', box(20, 20, 40), [[80, 80], [120, 80]]), name: '<b>"' }]);
  const svg = threadSVG(groups, paper);
  assert.match(svg, /style="fill:#aa0000;fill-rule:evenodd;stroke:none" d="M[^"]*Z"/);
  assert.match(svg, /style="fill:none;stroke:#aa0000;stroke-width:0.4"/);
  assert.match(svg, /width="210mm" height="297mm" viewBox="0 0 210 297"/);
  assert.ok(!svg.includes('<b>'));
});

test('ekte tegninger: mindre klumping, alt på arket, likt hver gang, og lagene røres ikke', () => {
  for (const id of ['wordPattern', 'circlePacking', 'wood']) {
    const { layers } = draw(id);
    const before = JSON.stringify(layers);
    for (const make of [threadLines, threadShapes]) {
      const r = make(layers);
      assert.ok(r.stats.lines + r.stats.shapes > 5, id);
      assert.ok(r.stats.crowded <= crowdedCells(layers), id);
      for (const g of r.groups) for (const [x, y] of [...g.lines, ...g.shapes.flat()].flat()) assert.ok(x > -0.5 && y > -0.5 && x < 210.5 && y < 297.5, id);
      assert.deepEqual(make(layers), r);
    }
    assert.equal(JSON.stringify(layers), before);
  }
});

test('plotteren: tegningen kan ligge begge veier, og varselet kommer bare når den er for stor', () => {
  const g = (o) => ({ ...defaultGlobals(), ...o });
  const [a4, a3] = [[layer(0, '#111111', box(10, 10, 190, 277))], [layer(0, '#111111', box(10, 10, 277, 400))]];
  assert.equal(reachOf(g()), null);
  assert.equal(beyondReach(a3, g()), null);
  for (const plotMachine of ['idrawA4', 'axidrawA4', 'idrawA3', 'axidrawA3']) assert.equal(beyondReach(a4, g({ plotMachine })), null, plotMachine);
  assert.deepEqual(beyondReach(a3, g({ plotMachine: 'idrawA4' })).need, [410, 287]);
  assert.ok(beyondReach(a4, g({ plotMachine: 'own', plotReachXMm: 100, plotReachYMm: 250 })));
  const report = (o) => checkPlot({ layers: a4, paper, globals: g(o), stats: { penLifts: 1, seconds: 60 } }).items.map((i) => i.id);
  assert.ok(report({ plotMachine: 'axidrawMini' }).includes('reach'));
  assert.ok(!report({}).includes('reach'));
  const options = GLOBAL_PARAMS.find((d) => d.key === 'plotMachine').options;
  assert.deepEqual(options.filter((o) => PLOTTERS[o]).sort(), Object.keys(PLOTTERS).sort());
});

test('koder i lagnavnene følger plotteren, og er som før når ingen er valgt', () => {
  const layers = [{ ...layer(0, '#111111', [[0, 0], [9, 0]]), pauseBefore: true, speedPct: 40 }];
  const file = (o) => exportSVG({ layers: forPlotter(layers, { ...defaultGlobals(), ...o }), paper });
  assert.match(file({}), /label="!\+S40 1 Lag 1"/);
  assert.match(file({ plotMachine: 'axidrawA4' }), /label="!\+S40 1 Lag 1"/);
  assert.match(file({ plotMachine: 'idrawA4' }), /label="1 Lag 1"/);
  assert.match(file({ plotMachine: 'idrawA4', layerCodes: 'always' }), /label="!\+S40 1 Lag 1"/);
  assert.equal(codesOn({ layerCodes: 'never' }), false);
});
