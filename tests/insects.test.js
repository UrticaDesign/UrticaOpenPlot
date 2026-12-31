// tests/insects.test.js
// «Hele insekter og edderkopper»: strekene er sporet fra originalene og skal bare skaleres til arket, aldri regnes om.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import './tracedAll.js';
import { INSECT_KINDS, insectPlate } from '../core/insectPlates.js';
import { insectImage, generate, meta } from '../generators/insects.js';
import { ALGO_CREDITS } from '../generators/credits.js';
import { VARIANT_GROUPS } from '../core/variants.js';

const b = { x: 10, y: 10, w: 190, h: 277 };
const defaults = Object.fromEntries(meta.params.filter((p) => p.key).map((p) => [p.key, p.default]));
const run = (params = {}) => generate({ boundsMm: b, params: { ...defaults, ...params } });
const layer = (layers, name) => layers.find((l) => l.name === name)?.polylines ?? [];

test('hvert dyr har egne streker, fyller arket uten å gå utenfor og har bilde av originalen', () => {
  for (const species of INSECT_KINDS) {
    const layers = run({ species }), xs = [], ys = [];
    assert.ok(layer(layers, 'Dyret').length > 100, species);
    for (const l of layers) for (const pl of l.polylines) for (const [x, y] of pl) { xs.push(x); ys.push(y); }
    const span = (v) => v.reduce((a, c) => [Math.min(a[0], c), Math.max(a[1], c)], [Infinity, -Infinity]);
    const [x0, x1] = span(xs), [y0, y1] = span(ys);
    assert.ok(x0 >= b.x - 0.3 && x1 <= b.x + b.w + 0.3 && y0 >= b.y - 0.3 && y1 <= b.y + b.h + 0.3, species);
    assert.ok(Math.max((x1 - x0) / b.w, (y1 - y0) / b.h) > 0.97, `${species} fyller ikke arket`);
    assert.equal(layers[0].plate.src, insectImage(species));
    assert.ok(fs.existsSync(new URL('../' + insectImage(species), import.meta.url)), species);
  }
});

test('hver side i bøkene er lenket, og hver art står i en gruppe', () => {
  const pages = ALGO_CREDITS.insects.filter(([, url]) => url.includes('/page/n'));
  assert.equal(new Set(pages.map(([, url]) => url)).size, 13); // to sider har to dyr hver
  assert.deepEqual(VARIANT_GROUPS.insects.flatMap(([, v]) => v).sort(), [...INSECT_KINDS].sort());
});

test('dataene er hele: en gruppe per strek, og forbindelsene viser til streker som finnes', () => {
  for (const species of INSECT_KINDS) {
    const { animal } = insectPlate(species);
    assert.equal(animal.groups.length, animal.lines.length, species);
    for (const j of animal.joins) assert.ok(j.length === 6 && animal.lines[j[4]] && animal.lines[j[5]], species);
  }
});

test('med «Sammenheng» på 20 er alle strekene med, bare skalert', () => {
  const d = insectPlate('libellula'), lines = layer(run({ species: 'libellula', traceJoin: 20 }), 'Dyret');
  assert.equal(lines.length, d.animal.lines.length);
  const from = d.animal.lines[0], n = from.length;
  const k = Math.hypot(lines[0].at(-1)[0] - lines[0][0][0], lines[0].at(-1)[1] - lines[0][0][1]) / Math.hypot(from[n - 2] - from[0], from[n - 1] - from[1]);
  lines[0].forEach(([x, y], i) => {
    assert.ok(Math.abs(x - lines[0][0][0] - k * (from[2 * i] - from[0])) < 1e-6);
    assert.ok(Math.abs(y - lines[0][0][1] - k * (from[2 * i + 1] - from[1])) < 1e-6);
  });
});
