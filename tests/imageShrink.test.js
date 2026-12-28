// Et forminsket design av et bilde viser hele bildet, bare mindre. Urtica 28. des.: «Designet ble forminsket,
// men ble avskåret der hvor rammen var før».
import test from 'node:test';
import assert from 'node:assert/strict';
import { runPipeline, designBounds } from '../core/pipeline.js';
import { createImageSampler } from '../core/imageSampler.js';
import { getGenerator, defaultParams } from '../generators/index.js';
import { defaultGlobals } from '../core/settings.js';

// Fire mørke firkanter helt ute i hjørnene: de forsvinner hvis bildet kuttes langs kanten
const W = 120, H = 180;
const image = { id: 'corners', width: W, height: H, data: new Uint8ClampedArray(W * H * 4).fill(255) };
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++)
    if ((x < 24 || x >= W - 24) && (y < 24 || y >= H - 24)) image.data.fill(20, (y * W + x) * 4, (y * W + x) * 4 + 3);

const run = (id, params, globals = {}) => {
  const g = getGenerator(id);
  return runPipeline({ generator: g, params: { ...defaultParams(g), ...params }, globals: { ...defaultGlobals(), seed: 7, optimize: false, ...globals }, inputs: { image } });
};
const box = (r) => {
  const pts = r.layers.flatMap((l) => l.polylines.flat());
  const [x, y] = [0, 1].map((i) => pts.map((p) => p[i]));
  const m = (v, f) => v.reduce((a, b) => f(a, b));
  return [m(x, Math.min), m(y, Math.min), m(x, Math.max), m(y, Math.max)];
};
const share = (e, b) => [(e[0] - b.x) / b.w, (e[1] - b.y) / b.h, (e[2] - b.x) / b.w, (e[3] - b.y) / b.h];

for (const id of ['stippling', 'halftone', 'tspArt', 'photoSketch', 'crossStitch']) {
  if (!getGenerator(id)) continue;
  test(`${id}: hele bildet er med når designet er forminsket og flyttet`, () => {
    const p = { designScalePct: 60, designOffsetXPct: 10, ...(id === 'stippling' && { pointCount: 1500 }) };
    const full = run(id, { ...p, designScalePct: 100, designOffsetXPct: 0 });
    const small = run(id, p);
    const want = share(box(full), full.fit.bounds);
    const got = share(box(small), designBounds(small.fit.bounds, p));
    want.forEach((v, i) => assert.ok(Math.abs(v - got[i]) < 0.06, `${want} mot ${got}`));
  });
}

test('samme sted i bildet leses i det forminskede området, også med zoom og forskyvning', () => {
  const b = { x: 20, y: 20, w: 120, h: 180 };
  const p = { designScalePct: 50, designOffsetXPct: -10, designOffsetYPct: 5 };
  const s = createImageSampler(image, b, { zoom: 1.4, offsetXMm: 12, offsetYMm: -7, flipHorizontal: true, cropLeftPct: 10 });
  const eb = designBounds(b, p);
  const t = s.within(eb);
  for (const [u, v] of [[0.1, 0.1], [0.5, 0.4], [0.9, 0.95]]) {
    const a = s.mmToPx(b.x + u * b.w, b.y + v * b.h), c = t.mmToPx(eb.x + u * eb.w, eb.y + v * eb.h);
    assert.ok(Math.hypot(a[0] - c[0], a[1] - c[1]) < 1e-6);
  }
  assert.equal(s.within(b), s);
  assert.equal(s.within(eb).grids.sobel, s.grids.sobel, 'forbehandlingen gjøres bare én gang');
});
