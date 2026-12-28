// Tekst fra bilde (core/textImage.js og generators/textImage.js): blekk, linjer, spalter og ord, og måtene bokstavene tegnes på.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toLuminance } from '../core/imageFilters.js';
import { runPipeline } from '../core/pipeline.js';
import { defaultGlobals } from '../core/settings.js';
import { TEXT_DEMOS, textDemo } from '../core/textDemo.js';
import { castShadow, flowWords, maskOf, readText } from '../core/textImage.js';
import { defaultParams, getGenerator } from '../generators/index.js';

const G = getGenerator('textImage');
const demos = Object.fromEntries(Object.keys(TEXT_DEMOS).map((k) => [k, textDemo(k)]));
const read = (img, o) => readText(toLuminance(img.data, img.width, img.height), img.width, img.height, o);
const draw = (demo, params = {}) => runPipeline({ generator: G, params: { ...defaultParams(G), ...params }, globals: defaultGlobals(), inputs: { image: demo ? demos[demo] : null } });
const lines = (r) => r.layers.flatMap((l) => l.polylines);
const named = (r, name) => r.layers.find((l) => l.name === name)?.polylines ?? [];

test('testbildene leses med riktig antall spalter, linjer og ord', () => {
  for (const [kind, columns, rows, words] of [['web', 1, 7, 45], ['book', 2, 18, 72], ['gothic', 1, 5, 19], ['script', 1, 5, 18]]) {
    const r = read(demos[kind]);
    assert.deepEqual([r.columns, r.lines], [columns, rows], kind);
    assert.ok(Math.abs(r.words.length - words) <= 2, `${kind}: ${r.words.length} ord`);
  }
  const tilt = (read(demos.book).angle * 180) / Math.PI;
  assert.ok(Math.abs(tilt + 2) < 0.4, `${tilt}`);
});

test('en spalte kan velges, og ordene står i leserekkefølge', () => {
  const [all, first, second] = [0, 1, 2].map((column) => read(demos.book, { column }).words.length);
  assert.equal(first + second, all);
  const web = read(demos.web).words;
  for (let i = 1; i < web.length; i++) assert.ok(web[i].line > web[i - 1].line || web[i].x0 > web[i - 1].x0);
});

test('lys tekst på mørk bunn leses likt som mørk tekst på lys bunn', () => {
  const { data, width, height } = demos.web;
  const flipped = { data: data.map((v, i) => (i % 4 === 3 ? v : 255 - v)), width, height };
  assert.equal(read(flipped).words.length, read(demos.web).words.length);
});

test('alle tegnemåter og oppsett gir linjer på arket, likt hver gang', () => {
  for (const look of G.meta.params.find((d) => d.key === 'look').options) for (const layout of ['page', 'arch', 'spiral']) {
    const p = { look, layout, groundFill: look === 'none' ? 'parallel' : 'none' };
    const r = draw('script', p);
    assert.ok(lines(r).length > 30, `${look} ${layout}`);
    structuredClone(r); // resultatet sendes fra arbeidstråden, så det kan ikke ha funksjoner i seg
    for (const [x, y] of lines(r).flat()) assert.ok(x > -0.1 && y > -0.1 && x < 210.1 && y < 297.1, `${look} ${layout}`);
    if (layout === 'page') assert.deepEqual(lines(draw('script', p)), lines(r));
  }
});

test('ordene får plass i linjer, ringer og spiral, og kan gjentas', () => {
  const b = { x: 20, y: 20, w: 170, h: 257 };
  const words = Array.from({ length: 30 }, (_, i) => ({ w: 8 + (i % 5) * 3 }));
  for (const layout of ['lines', 'rings', 'spiral']) {
    const once = flowWords(words, { b, layout, lead: 9, gap: 3 });
    assert.deepEqual(once.map((q) => q.i), words.map((_, i) => i), layout);
    assert.ok(flowWords(words, { b, layout, lead: 9, gap: 3, repeat: true }).length > 45, layout);
    assert.equal(flowWords(words.map(({ w }) => ({ w: w * 9 })), { b, layout, lead: 80, gap: 25 }), null, layout);
  }
});

test('skyggen begynner der blekket slutter, og går aldri inn i bokstaven', () => {
  const b = { x: 0, y: 0, w: 40, h: 40 };
  const box = [[10, 10], [20, 10], [20, 20], [10, 20], [10, 10]];
  const shade = castShadow(maskOf([box], b, 0.2), { d: 4, a: 0, spacing: 1 });
  assert.equal(shade.length, 10);
  for (const [[x0], [x1]] of shade) assert.ok(x0 > 19.9 && x0 < 20.4 && x1 > 23.4 && x1 < 24.2, `${x0} ${x1}`);
});

test('«Fra tekst til mønster» tar omrisset bort litt etter litt, og luften holder bakgrunnen unna', () => {
  const count = (patternPct) => named(draw('web', { patternPct }), 'Bokstaver').length;
  assert.ok(count(0) > count(50) && count(50) > 0);
  assert.equal(count(100), 0);
  assert.ok(named(draw('web', { look: 'none', groundFill: 'parallel', groundMm: 1 }), 'Bakgrunn').length > 200);
});

test('et tomt bilde og ingen bilde gir et tomt ark uten feil', () => {
  assert.equal(lines(draw(null)).length, 0);
  const blank = { data: new Uint8ClampedArray(80 * 60 * 4).fill(255), width: 80, height: 60 };
  assert.equal(read(blank).words.length, 0);
});
