// tests/mammals.test.js
// «Pattedyr»: strekene er sporet fra originalene og skal bare skaleres til arket, aldri regnes om.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import './tracedAll.js';
import { MAMMAL_KINDS, mammalPlate } from '../core/mammalPlates.js';
import { mammalImage, generate, meta } from '../generators/mammals.js';
import { ALGO_CREDITS } from '../generators/credits.js';

const b = { x: 10, y: 10, w: 277, h: 190 };
const defaults = Object.fromEntries(meta.params.filter((p) => p.key).map((p) => [p.key, p.default]));
const run = (params = {}) => generate({ boundsMm: b, params: { ...defaults, ...params } });
const layer = (layers, name) => layers.find((l) => l.name === name)?.polylines ?? [];

test('hvert dyr har egne streker og omgivelser, holder seg på arket og har bilde og kilde til originalen', () => {
  const pages = ALGO_CREDITS.mammals.filter(([, url]) => url.includes('/page/n'));
  assert.equal(new Set(pages.map(([, url]) => url)).size, MAMMAL_KINDS.length);
  for (const species of MAMMAL_KINDS) for (const mammalGround of [true, false]) {
    const layers = run({ species, mammalGround });
    assert.ok(layer(layers, 'Dyret').length > 500, species);
    assert.equal(layer(layers, 'Omgivelser').length > 0, mammalGround, species);
    for (const l of layers) for (const pl of l.polylines) for (const [x, y] of pl) {
      assert.ok(x >= b.x - 0.3 && x <= b.x + b.w + 0.3 && y >= b.y - 0.3 && y <= b.y + b.h + 0.3, `${species} ${x} ${y}`);
    }
    assert.equal(layers[0].plate.src, mammalImage(species));
    assert.ok(fs.existsSync(new URL('../' + mammalImage(species), import.meta.url)), species);
  }
});

test('dataene er hele: en gruppe per strek, og forbindelsene viser til streker som finnes', () => {
  for (const species of MAMMAL_KINDS) for (const part of [mammalPlate(species).animal, mammalPlate(species).ground]) {
    assert.equal(part.groups.length, part.lines.length, species);
    for (const j of part.joins) assert.ok(j.length === 6 && part.lines[j[4]] && part.lines[j[5]], species);
    assert.ok(part.dark.length > 0 && part.dark[0].length > 0, species);
  }
});

test('fra start tegnes dyret alene på ren bunn og fyller arket', () => {
  assert.equal(layer(run(), 'Omgivelser').length, 0);
  const width = (layers) => { const x = layer(layers, 'Dyret').flat().map((c) => c[0]); return Math.max(...x) - Math.min(...x); };
  assert.ok(width(run({ species: 'hedgehog' })) > width(run({ species: 'hedgehog', mammalGround: true })));
  // Den hvite haren har bare omgivelsene som kant noen steder
  assert.ok(layer(run({ species: 'mhare' }), 'Omriss').length > 0);
  assert.equal(layer(run({ species: 'mhare', mammalGround: true }), 'Omriss').length, 0);
});

test('med «Sammenheng» på 20 er alle strekene med, bare skalert', () => {
  const d = mammalPlate('fox'), lines = layer(run({ traceJoin: 20, mammalGround: true }), 'Dyret');
  assert.equal(lines.length, d.animal.lines.length);
  const k = Math.min(b.w / d.w, b.h / d.h), from = d.animal.lines[0];
  lines[0].forEach(([x, y], i) => {
    assert.ok(Math.abs((x - lines[0][0][0]) / k - (from[2 * i] - from[0])) < 1e-6);
    assert.ok(Math.abs((y - lines[0][0][1]) / k - (from[2 * i + 1] - from[1])) < 1e-6);
  });
});
