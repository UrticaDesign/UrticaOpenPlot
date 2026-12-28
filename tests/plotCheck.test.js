// «Kontroll før nedlasting» (core/plotCheck.js): hva den finner, og hva den lar være i fred.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkPlot, measurePlot } from '../core/plotCheck.js';
import { defaultGlobals } from '../core/settings.js';

const paper = { widthMm: 210, heightMm: 297, boundsMm: { x: 20, y: 20, w: 170, h: 257 } };
const layer = (...polylines) => [{ layerIndex: 0, name: 'Lag', polylines }];
const check = (layers, { stats = { penLifts: 10, seconds: 600 }, ...globals } = {}) => checkPlot({ layers, paper, globals: { ...defaultGlobals(), ...globals }, stats });
const ids = (r) => r.items.map((i) => i.id);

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
  assert.equal(r.items[0].fix.key, 'penLiftMode');
  assert.equal(r.items[1].fix.key, 'splitPlotMinutes');
  assert.deepEqual(ids(check(lines, { stats, checkMaxLifts: 0, checkMaxMinutes: 0 })), ['good']);
});

test('en tom tegning sier fra', () => assert.deepEqual(ids(check(layer())), ['empty']));
