// «Moiré og interferens»: eget mønster i hvert lag, og gamle tegninger som før.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { getGenerator, defaultParams } from '../generators/index.js';
import { PATTERNS, patternLines } from '../core/moirePatterns.js';
import { applyStart } from '../core/starts.js';
import { seriesStep } from '../core/series.js';

const g = getGenerator('moire');
const b = { x: 10, y: 10, w: 190, h: 277 };
const draw = (more) => g.generate({ boundsMm: b, params: { ...defaultParams(g), ...more } });
const hash = (layers) => crypto.createHash('sha256').update(JSON.stringify(layers.map((l) => l.polylines.map((pl) => pl.map(([x, y]) => [x.toFixed(3), y.toFixed(3)]))))).digest('hex').slice(0, 12);

const OLD = {"lines":"7fcbcc45af45","circles":"42b5edaf72ce","spiral":"2c052dbff2a6","log-spiral":"1f41a8e7036f","radial":"5881a54ea9e8","grid":"432f894e12e8","wave-lines":"6a891ad3f002"}; // regnet ut med koden slik den var 30. desember 2026

test('tegninger fra før lagene fikk egne mønstre, er uendret', () => {
  assert.deepEqual(
    Object.fromEntries(['lines', 'circles', 'spiral', 'log-spiral', 'radial', 'grid', 'wave-lines'].map((patternType) => [patternType, hash(draw({ patternType, moireLayers: 4 }))])),
    OLD,
  );
});

test('hvert mønster gir streker i hvert lag, innenfor arket', () => {
  for (const type of Object.keys(PATTERNS))
    for (const params of [{ patternType: type, lineSpacingMm: 4 }, { l2PatternType: type, l2LineSpacingMm: 4 }]) {
      const layers = draw(params);
      assert.equal(layers.length, 2);
      for (const l of layers) {
        assert.ok(l.polylines.length > 0, type);
        for (const pl of l.polylines) for (const [x, y] of pl) assert.ok(x >= b.x - 1e-6 && x <= b.x + b.w + 1e-6 && y >= b.y - 1e-6 && y <= b.y + b.h + 1e-6, type);
      }
    }
});

test('et eget mønster endrer bare sitt eget lag', () => {
  const before = draw({ moireLayers: 3 });
  const after = draw({ moireLayers: 3, l2PatternType: 'radial' });
  assert.deepEqual(after[0], before[0]);
  assert.deepEqual(after[2], before[2]);
  assert.notDeepEqual(after[1], before[1]);
  // Bare lag 2 kan dreies, flyttes og speilvendes
  for (const more of [{ l2AngleDeg: 10 }, { l2OffsetXMm: 5 }, { l2OffsetYMm: 5 }]) {
    const turned = draw({ patternType: 'lines', moireLayers: 3, ...more });
    const plain = draw({ patternType: 'lines', moireLayers: 3 });
    assert.deepEqual([turned[0], turned[2]], [plain[0], plain[2]]);
    if (!more.l2OffsetXMm) assert.notDeepEqual(turned[1], plain[1]);
  }
  assert.notDeepEqual(draw({ patternType: 'swirl', l2Mirror: true })[1], draw({ patternType: 'swirl' })[1]);
});

test('linjene ligger i samme rytme når laget flyttes langt', () => {
  const ys = (off) => draw({ patternType: 'lines', lineSpacingMm: 3, offsetXMm: 0, offsetYMm: 0, angleOffsetDeg: 0, l2OffsetYMm: off })[1].polylines.map((pl) => pl[0][1]).sort((a, c) => a - c);
  const [near, far] = [ys(0), ys(60)];
  assert.ok(far[0] < b.y + 3 && far.at(-1) > b.y + b.h - 3, 'laget dekker hele arket');
  const phase = (v) => ((v % 3) + 3) % 3;
  assert.ok(Math.abs(phase(near[5]) - phase(far[5])) < 1e-6);
});

test('ringene i en blomst krysser ikke hverandre', () => {
  const rings = patternLines({ patternType: 'petals', lineSpacingMm: 2, waveAmplitudeMm: 10, petalCount: 8 }, 80, 1);
  const at = (pl, k) => Math.hypot(...pl[Math.round((k / 16) * (pl.length - 1))]);
  for (let i = 1; i < rings.length; i++) for (let k = 0; k < 16; k++) assert.ok(at(rings[i], k) > at(rings[i - 1], k));
});

test('Penrose-flisene har bare én sidelengde, og hver kant tegnes én gang', () => {
  const lines = patternLines({ patternType: 'penrose', lineSpacingMm: 6 }, 60, 1);
  const seen = new Set();
  for (const pl of lines)
    for (let i = 1; i < pl.length; i++) {
      const [p, q] = [pl[i - 1], pl[i]];
      assert.ok(Math.abs(Math.hypot(q[0] - p[0], q[1] - p[1]) - 6) < 0.02);
      const key = [p, q].map((v) => v.map((x) => (Math.abs(x) < 0.005 ? 0 : x).toFixed(1)).join()).sort().join('|');
      assert.ok(!seen.has(key), key);
      seen.add(key);
    }
});

test('de ferdige oppsettene har gyldige verdier og gir hver sin tegning', () => {
  assert.equal(g.meta.starts.length, 25);
  const made = g.meta.starts.map((s) => {
    for (const [k, v] of Object.entries(s.params)) {
      const d = g.meta.params.find((q) => q.key === k);
      assert.ok(d, `${s.name}: ${k}`);
      if (d.type === 'select') assert.ok(d.options.includes(v), `${s.name}: ${k}=${v}`);
      if (d.type === 'range') assert.ok(v >= d.min && v <= d.max, `${s.name}: ${k}=${v}`);
    }
    return hash(g.generate({ boundsMm: b, params: applyStart(g.meta, defaultParams(g), s) }));
  });
  assert.equal(new Set(made).size, made.length);
});

test('en serie på arket gir ulike kopier, også med sirkler som ikke endres når de dreies', () => {
  for (const patternType of ['lines', 'circles', 'fresnel']) {
    const params = { ...defaultParams(g), patternType };
    const seen = new Set([0, 1, 2, 3].map((k) => JSON.stringify(g.generate({ boundsMm: b, params: seriesStep({ series: 'variation' }, [{ generator: g, params }], k, 6).entries[0].params }))));
    assert.equal(seen.size, 4, patternType);
  }
});
