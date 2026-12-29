// tests/birds.test.js
// «Fugler»: strekene er sporet fra originalene og skal bare skaleres til arket, aldri regnes om.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import './tracedAll.js';
import { BIRD_KINDS, birdPlate } from '../core/birdPlates.js';
import { birdImage, generate, meta } from '../generators/birds.js';

const b = { x: 10, y: 10, w: 277, h: 190 };
const defaults = Object.fromEntries(meta.params.filter((p) => p.key).map((p) => [p.key, p.default]));
const run = (params = {}) => generate({ boundsMm: b, params: { ...defaults, ...params } });
const layer = (layers, name) => layers.find((l) => l.name === name)?.polylines ?? [];

test('hver fugl har egne streker og omgivelser, holder seg på arket og har et bilde av originalen', () => {
  for (const species of BIRD_KINDS) for (const birdGround of [true, false]) {
    const layers = run({ species, birdGround });
    assert.ok(layer(layers, 'Fuglen').length > 500, species);
    assert.equal(layer(layers, 'Omgivelser').length > 0, birdGround, species);
    for (const l of layers) for (const pl of l.polylines) for (const [x, y] of pl) {
      // Pennens bredde i originalen: enkelte streker går så vidt utenfor bildekanten
      assert.ok(x >= b.x - 0.3 && x <= b.x + b.w + 0.3 && y >= b.y - 0.3 && y <= b.y + b.h + 0.3, `${species} ${x} ${y}`);
    }
    assert.equal(layers[0].plate.src, birdImage(species));
    assert.ok(fs.existsSync(new URL('../' + birdImage(species), import.meta.url)), species);
  }
});

test('dataene er hele: en gruppe per strek, og forbindelsene viser til streker som finnes', () => {
  for (const species of BIRD_KINDS) for (const part of [birdPlate(species).bird, birdPlate(species).ground]) {
    assert.equal(part.groups.length, part.lines.length, species);
    for (const j of part.joins) assert.ok(j.length === 6 && part.lines[j[4]] && part.lines[j[5]], species);
    assert.ok(part.dark.length > 0 && part.dark[0].length > 0, species);
  }
});

test('fra start er alle strekene med, bare skalert', () => {
  const d = birdPlate('tufted'), lines = layer(run(), 'Fuglen');
  // Forbindelsene over hull ligger sist i samme lag, så pennen slipper å løfte. Opp til 20 har de sitt eget lag
  const own = run({ traceJoin: 20 }), joins = layer(own, 'Forbindelser over hull');
  assert.equal(layer(own, 'Fuglen').length, d.bird.lines.length);
  assert.ok(joins.length > 0 && lines.length >= d.bird.lines.length && layer(run(), 'Forbindelser over hull').length === 0);
  const k = Math.min(b.w / d.w, b.h / d.h), from = d.bird.lines[0];
  lines[0].forEach(([x, y], i) => {
    assert.ok(Math.abs((x - lines[0][0][0]) / k - (from[2 * i] - from[0])) < 1e-6);
    assert.ok(Math.abs((y - lines[0][0][1]) / k - (from[2 * i + 1] - from[1])) < 1e-6);
  });
});

test('uten omgivelser får den hvite buken på toppanda en kant, og fuglen fyller arket', () => {
  assert.equal(layer(run(), 'Omriss').length, 0);
  assert.ok(layer(run({ birdGround: false }), 'Omriss').length > 0);
  const width = (layers) => { const x = layer(layers, 'Fuglen').flat().map((c) => c[0]); return Math.max(...x) - Math.min(...x); };
  assert.ok(width(run({ birdGround: false })) > width(run()));
});

test('de felles glidebryterne virker på både fuglen og omgivelsene', () => {
  const all = run(), few = run({ traceDetail: 100 }), light = run({ traceDark: 100 });
  for (const name of ['Fuglen', 'Omgivelser']) assert.ok(layer(few, name).length < layer(all, name).length, name);
  assert.ok(layer(light, 'Svarte flater').length < layer(all, 'Svarte flater').length);
  assert.equal(layer(run({ traceJoin: 0 }), 'Forbindelser over hull').length, 0);
});
