import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROCK_PLATES, plateRegions } from '../core/rockPlates.js';
import * as rockArt from '../generators/rockArt.js';
import { defaultParams } from '../generators/index.js';
import { runPipeline } from '../core/pipeline.js';
import { defaultGlobals } from '../core/settings.js';

const b = { x: 20, y: 20, w: 170, h: 257 };

test('sporet felt: alle flatene er med, lukket og innenfor tegneflaten', () => {
  const regions = plateRegions(ROCK_PLATES.tegneby, b);
  assert.equal(regions.length, ROCK_PLATES.tegneby.figs.reduce((n, f) => n + f.length, 0));
  assert.ok(regions.length >= 50 && regions.flat().length > 150);
  for (const rings of regions)
    for (const ring of rings) {
      assert.deepEqual(ring[0], ring.at(-1));
      for (const [x, y] of ring) assert.ok(x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    }
});

test('sporet felt: figurene flyttes ikke av variant, variasjon eller størrelse', () => {
  const run = (over) => runPipeline({ generator: rockArt, params: { ...defaultParams(rockArt), figure: 'tegneby', look: 'outline', detail: '1', wearPct: 0, ...over }, globals: { ...defaultGlobals(), seed: 3 } }).layers[0].polylines;
  const a = run({});
  assert.equal(a.length, plateRegions(ROCK_PLATES.tegneby, b).flat().length);
  assert.deepEqual(run({ rockVariation: 40, naturalPct: 200, sizePct: 60, count: 3, edgeMm: 1.5 }), a);
});

test('sporet felt: hakk, maling og bare hakk gir streker', () => {
  for (const look of ['peck', 'dots', 'paint', 'line']) {
    const r = runPipeline({ generator: rockArt, params: { ...defaultParams(rockArt), figure: 'tegneby', look, detail: '2' }, globals: defaultGlobals() });
    assert.ok(r.stats.total.polylines > 150, look);
  }
});

test('gamle oppsett: standardmotivet er det samme som før', () => {
  assert.equal(defaultParams(rockArt).figure, 'farmers');
});
