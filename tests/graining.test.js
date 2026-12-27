// Ådring (core/graining.js og generators/graining.js): treslag, felt på møbler, speilstilling og foto.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { insideRings } from '../core/fillEngine.js';
import { GRAINS, GRAIN_LAYOUTS, grainField, grainLayout } from '../core/graining.js';
import { naturalDemo } from '../core/naturalDemo.js';
import { createNoise } from '../core/noise.js';
import { runPipeline } from '../core/pipeline.js';
import { createRng } from '../core/prng.js';
import { defaultGlobals } from '../core/settings.js';
import { defaultParams, getGenerator } from '../generators/index.js';

const G = getGenerator('graining');
const draw = (params = {}, image = null) => runPipeline({ generator: G, params: { ...defaultParams(G), ...params }, globals: defaultGlobals(), inputs: { image } });
const lines = (r) => r.layers.flatMap((l) => l.polylines);
const named = (r, name) => r.layers.find((l) => l.name === name)?.polylines ?? [];
const total = (list) => list.reduce((s, pl) => s + pl.reduce((m, q, i) => (i ? m + Math.hypot(q[0] - pl[i - 1][0], q[1] - pl[i - 1][1]) : 0), 0), 0);
const b = { x: 0, y: 0, w: 190, h: 277 };
const field = (grain, o = {}) => grainField({ W: 90, H: 130, grain, line: 2, size: 1, wild: 0.8, contrast: 0.4, worn: 0, rng: createRng(5), noise: createNoise(5), ...o });

test('hvert treslag har sitt eget mønster', () => {
  const seen = new Set(GRAINS.map((grain) => JSON.stringify(field(grain).groups)));
  assert.equal(seen.size, GRAINS.length);
  for (const grain of GRAINS) {
    const l = total(field(grain).groups[0]);
    assert.ok(l > 2500 && l < 15000, `${grain}: ${l}`);
  }
  assert.ok(field('oakFlakes').marks.length > 20 && field('pine').marks.length && !field('birch').marks.length);
});

test('årene stopper ved speil og kvister', () => {
  for (const grain of ['oakFlakes', 'pine']) {
    const { groups, marks } = field(grain);
    const toEdge = (r, [x, y]) => Math.min(...r.map((p, i) => {
      const q = r[(i + 1) % r.length], d = [q[0] - p[0], q[1] - p[1]];
      const t = Math.max(0, Math.min(1, ((x - p[0]) * d[0] + (y - p[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1)));
      return Math.hypot(p[0] + d[0] * t - x, p[1] + d[1] * t - y);
    }));
    // Endene ligger på kanten; ingen punkter ligger inne i flekken
    const hits = groups[0].flat().filter((q) => marks.some((r) => insideRings([r], ...q) && toEdge(r, q) > 0.05));
    assert.equal(hits.length, 0, grain);
  }
});

test('feltene dekker møbelet uten å ligge oppå hverandre', () => {
  const area = (r) => Math.abs(r.reduce((s, [x, y], i) => s + x * r[(i + 1) % r.length][1] - y * r[(i + 1) % r.length][0], 0) / 2);
  for (const kind of GRAIN_LAYOUTS) for (const count of [1, 3, 8]) {
    const { fields } = grainLayout(kind, b, { count });
    const sum = fields.reduce((s, f) => s + area(f.ring), 0);
    assert.ok(sum <= b.w * b.h * 1.001, `${kind} ${count}`);
    if (['sheet', 'boards', 'mirrored', 'diamond'].includes(kind)) assert.ok(sum > b.w * b.h * 0.999, `${kind} ${count}`);
    // Årene regnes ut på en flate som når over hele feltet
    for (const f of fields) {
      const box = [[0, 0], [f.W, 0], [f.W, f.H], [0, f.H], [0, 0]].map(f.place);
      const m = [0, 1].map((k) => box.slice(1).reduce((s, q) => s + q[k] / 4, 0));
      const big = box.map((q) => [m[0] + (q[0] - m[0]) * 1.01, m[1] + (q[1] - m[1]) * 1.01]);
      const mid = [0, 1].map((k) => f.ring.reduce((s, q) => s + q[k] / f.ring.length, 0));
      if (kind !== 'rosette') for (const q of f.ring) assert.ok(insideRings([big], ...q.map((v, k) => v + (mid[k] - v) * 0.001)), `${kind} ${count}`);
    }
  }
});

test('speilstilte felt er speilbilder av hverandre', () => {
  const { fields } = grainLayout('mirrored', b, { count: 2 });
  const [one, two] = fields.map((f) => f.place([12, 30]));
  assert.ok(Math.abs(one[0] + two[0] - b.w) < 1e-9 && Math.abs(one[1] - two[1]) < 1e-9);
});

test('alle utgangspunkt, møbler og ytterverdier tegner på arket, likt hver gang', () => {
  const list = [...G.meta.starts.map((s) => s.params).filter((p) => !p.source), ...GRAIN_LAYOUTS.flatMap((layout) => [{ layout, count: 1 }, { layout, count: 12, wood: 'mahogany' }]), { lineMm: 0.6, layout: 'sheet', wood: 'walnut' }, { lineMm: 8, sizePct: 300, wildPct: 150 }, { fantasy: 100, wood: 'fans' }, { fantasy: 100, layout: 'chest' }, { wornPct: 80, partLayers: false }];
  for (const params of list) {
    const r = draw(params);
    const m = r.paper.boundsMm;
    assert.ok(lines(r).length > 5, JSON.stringify(params));
    for (const pl of lines(r)) for (const [x, y] of pl) assert.ok(x > m.x - 0.1 && y > m.y - 0.1 && x < m.x + m.w + 0.1 && y < m.y + m.h + 0.1, JSON.stringify(params));
  }
  assert.deepEqual(draw().layers, draw().layers);
  assert.notDeepEqual(draw({ grainVariation: 2 }).layers, draw().layers);
  assert.ok(total(named(draw({ wornPct: 70 }), 'Årer')) < total(named(draw({ wornPct: 0 }), 'Årer')) * 0.8);
  assert.equal(named(draw({ edges: false }), 'Kanter og lister').length, 0);
});

test('en ådret flate leses fra et foto, og et eget foto kan tegnes med årene', () => {
  for (const kind of ['paintedPine', 'paintedOak']) {
    const r = draw({ source: 'photo' }, naturalDemo(kind));
    assert.ok(r.layers[0].photo.grained && r.layers[0].photo.veins > 30, `${kind}: ${r.layers[0].photo.veins}`);
  }
  const [W, H] = [120, 170];
  const data = new Uint8ClampedArray(W * H * 4).fill(255);
  for (let y = 0; y < H; y++) for (let x = 0; x < W / 2; x++) for (let c = 0; c < 3; c++) data[(y * W + x) * 4 + c] = 10;
  const start = G.meta.starts.find((s) => s.params.source === 'motif').params;
  const r = draw({ ...start, wood: 'oakFlakes', palePct: 0 }, { id: 'halv', width: W, height: H, data });
  const mid = r.paper.boundsMm.x + r.paper.boundsMm.w / 2;
  const side = [0, 0];
  for (const pl of lines(r).filter((l) => l.length > 1)) side[pl[0][0] < mid ? 0 : 1] += total([pl]);
  assert.ok(side[0] > side[1] * 3, side.join());
});
