// Shibori (core/shibori.js og generators/shibori.js): bretter som speiler, klosser, farge som trekker inn, og foto.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { insideRings } from '../core/fillEngine.js';
import { naturalDemo } from '../core/naturalDemo.js';
import { createNoise } from '../core/noise.js';
import { runPipeline } from '../core/pipeline.js';
import { createRng } from '../core/prng.js';
import { defaultGlobals } from '../core/settings.js';
import { BLOCKS, creases, dyeing, foldIn, FOLDS, foldShape, SEAMS, SHIBORI } from '../core/shibori.js';
import { defaultParams, getGenerator } from '../generators/index.js';

const G = getGenerator('shibori');
const draw = (params = {}, image = null) => runPipeline({ generator: G, params: { ...defaultParams(G), ...params }, globals: defaultGlobals(), inputs: { image } });
const lines = (r) => r.layers.flatMap((l) => l.polylines);
const named = (r, name) => r.layers.find((l) => l.name === name)?.polylines ?? [];
const total = (list) => list.reduce((s, pl) => s + pl.reduce((m, q, i) => (i ? m + Math.hypot(q[0] - pl[i - 1][0], q[1] - pl[i - 1][1]) : 0), 0), 0);
const b = { x: 0, y: 0, w: 120, h: 160 };
const mid = [60, 80];
const dye = (kind, o = {}) => dyeing(kind, b, { size: 40, gap: 6, hand: 0, mid, rng: createRng(3), noise: createNoise(3), ...o });

test('alle steder på arket brettes inn i formen, og brettene ligger der tegningen viser dem', () => {
  for (const kind of FOLDS) {
    const shape = foldShape(kind, 30);
    for (const line of creases(kind, 30, b, mid)) for (let t = 0.05; t < 1; t += 0.09) {
      const at = [0, 1].map((k) => line[0][k] + (line[1][k] - line[0][k]) * t - mid[k]);
      assert.ok(foldIn(shape, ...at).edge < 1e-6, kind);
    }
    const rng = createRng(1);
    for (let i = 0; i < 300; i++) {
      const q = foldIn(shape, rng.range(-200, 200), rng.range(-200, 200));
      const c = [0, 1].map((k) => shape.reduce((s, v) => s + v[k] / shape.length, 0));
      assert.ok(q.turns < 200 && insideRings([[...shape, shape[0]]], q.x + (c[0] - q.x) * 1e-6, q.y + (c[1] - q.y) * 1e-6), kind);
    }
  }
});

test('brettet stoff er speilbilder på hver side av en brett', () => {
  for (const block of BLOCKS) {
    const at = dye('itajime', { fold: 'square', clampBy: block });
    for (let i = 0; i < 40; i++) {
      const [u, v] = [i * 0.47, 31 + i * 0.9];
      assert.ok(Math.abs(at(80 - u, v) - at(80 + u, v)) < 1e-9, block);
    }
  }
});

test('mer farge gir mindre hvitt, og hver måte gir både hvitt og farge', () => {
  const share = (at) => {
    let n = 0;
    for (let y = 1; y < 160; y += 2) for (let x = 1; x < 120; x += 2) n += at(x, y) > 0.4;
    return n / (60 * 80);
  };
  for (const kind of SHIBORI) {
    const [little, much] = [0.1, 0.8].map((bleed) => share(dye(kind, { bleed, size: kind === 'kanoko' ? 14 : 40, clampBy: 'none' })));
    assert.ok(much > little + 0.05, `${kind}: ${little} ${much}`);
    const usual = share(dye(kind, { hand: 0.4, size: kind === 'kanoko' ? 14 : 40, clampBy: 'none' }));
    assert.ok(usual > 0.25 && usual < 0.95, `${kind}: ${usual}`);
  }
});

test('alle utgangspunkt og ytterverdier tegner på arket, likt hver gang', () => {
  const list = [...G.meta.starts.map((s) => s.params).filter((p) => !p.source), ...SHIBORI.flatMap((kind) => [{ kind, fantasy: 100, turnDeg: 33 }, { kind, sizeMm: 160, gapMm: 30, bleedPct: 0 }, { kind, sizeMm: 16, gapMm: 3, handPct: 100, indigoFill: 'none' }]),
    ...FOLDS.flatMap((fold) => BLOCKS.map((block) => ({ fold, block, creaseLines: true }))), ...SEAMS.map((seam) => ({ kind: 'nui', seam, edgeLines: 5 })), { indigoFill: 'zigzag' }, { edgeLines: 0 }, { partLayers: false }];
  for (const params of list) {
    const r = draw(params);
    const m = r.paper.boundsMm;
    assert.ok(lines(r).length > 5, JSON.stringify(params));
    for (const pl of lines(r)) for (const [x, y] of pl) assert.ok(x > m.x - 0.1 && y > m.y - 0.1 && x < m.x + m.w + 0.1 && y < m.y + m.h + 0.1, JSON.stringify(params));
  }
  assert.deepEqual(draw().layers, draw().layers);
  assert.notDeepEqual(draw({ dyeVariation: 2 }).layers, draw().layers);
  assert.equal(named(draw({ creaseLines: true }), 'Bretter').length > 5, true);
});

test('mønsteret leses fra et foto av farget stoff, og et eget foto styrer fargen', () => {
  for (const [kind, least] of [['foldedCloth', 6], ['poleCloth', 25]]) {
    const r = draw({ source: 'photo', indigoFill: 'none' }, naturalDemo(kind, 700, 700));
    assert.ok(r.layers[0].photo.veins >= least, `${kind}: ${r.layers[0].photo.veins}`);
  }
  const [W, H] = [120, 170];
  const data = new Uint8ClampedArray(W * H * 4).fill(255);
  for (let y = 0; y < H; y++) for (let x = 0; x < W / 2; x++) for (let c = 0; c < 3; c++) data[(y * W + x) * 4 + c] = 10;
  const r = draw({ ...G.meta.starts.find((s) => s.params.source === 'motif').params, palePct: 0 }, { id: 'halv', width: W, height: H, data });
  const half = r.paper.boundsMm.x + r.paper.boundsMm.w / 2;
  const side = [0, 0];
  for (const pl of lines(r)) side[(pl[0][0] + pl.at(-1)[0]) / 2 < half ? 0 : 1] += total([pl]);
  assert.ok(side[0] > side[1] * 3, side.join());
});
