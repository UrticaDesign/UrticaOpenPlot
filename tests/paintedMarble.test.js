// Malt marmor (core/paintedMarble.js og generators/paintedMarble.js): marmortyper, søyler, gulv og foto.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { insideRings } from '../core/fillEngine.js';
import { naturalDemo } from '../core/naturalDemo.js';
import { createNoise } from '../core/noise.js';
import { MARBLES, MARBLE_LAYOUTS, marbleField, marbleLayout, otherMarble } from '../core/paintedMarble.js';
import { runPipeline } from '../core/pipeline.js';
import { createRng } from '../core/prng.js';
import { defaultGlobals } from '../core/settings.js';
import { defaultParams, getGenerator } from '../generators/index.js';

const G = getGenerator('paintedMarble');
const draw = (params = {}, image = null) => runPipeline({ generator: G, params: { ...defaultParams(G), ...params }, globals: defaultGlobals(), inputs: { image } });
const lines = (r) => r.layers.flatMap((l) => l.polylines);
const named = (r, name) => r.layers.find((l) => l.name === name)?.polylines ?? [];
const total = (list) => list.reduce((s, pl) => s + pl.reduce((m, q, i) => (i ? m + Math.hypot(q[0] - pl[i - 1][0], q[1] - pl[i - 1][1]) : 0), 0), 0);
const area = (r) => Math.abs(r.reduce((s, [x, y], i) => s + x * r[(i + 1) % r.length][1] - y * r[(i + 1) % r.length][0], 0) / 2);
const b = { x: 0, y: 0, w: 190, h: 277 };
const field = (kind, o = {}) => marbleField({ W: 120, H: 160, kind, size: 1, width: 2.4, angle: 1, jag: 0.6, branch: 0.7, rng: createRng(5), noise: createNoise(5), ...o });

test('hver marmor har sitt eget mønster', () => {
  assert.equal(new Set(MARBLES.map((k) => JSON.stringify(field(k)))).size, MARBLES.length);
  for (const k of ['white', 'blackGold', 'florence', 'seaGreen', 'sienna']) assert.ok(field(k).rings.length > 3, k);
  for (const k of ['breche', 'verde', 'porphyry']) assert.ok(field(k).pieces.length > 40, k);
  for (const k of MARBLES) assert.ok(MARBLES.includes(otherMarble(k)) && otherMarble(k) !== k, k);
});

test('bitene i brèche og verde antico ligger ikke oppå hverandre', () => {
  for (const k of ['breche', 'verde']) {
    const { solid } = field(k);
    const mid = (r) => [0, 1].map((i) => r.slice(1).reduce((s, q) => s + q[i] / (r.length - 1), 0));
    for (const r of solid) assert.equal(solid.filter((q) => q !== r && insideRings([q], ...mid(r))).length, 0, k);
  }
});

test('årene i bunnen stopper ved bitene', () => {
  const { solid, lines: thin } = field('verde');
  const deep = thin.flat().filter(([x, y]) => solid.some((r) => insideRings([r], x, y) && insideRings([r], x + 0.3, y) && insideRings([r], x - 0.3, y) && insideRings([r], x, y + 0.3) && insideRings([r], x, y - 0.3)));
  assert.equal(deep.length, 0);
});

test('fliser, blokker og plater dekker flaten nøyaktig, og alle felt holder seg på arket', () => {
  for (const kind of MARBLE_LAYOUTS) for (const count of [1, 3, 12]) {
    const { fields } = marbleLayout(kind, b, { count });
    const sum = fields.reduce((s, f) => s + area(f.ring), 0);
    if (['sheet', 'slabs', 'mirrored', 'blocks', 'tiles'].includes(kind)) assert.ok(Math.abs(sum / (b.w * b.h) - 1) < 1e-6, `${kind} ${count}`);
    else assert.ok(sum < b.w * b.h, `${kind} ${count}`);
    if (kind === 'table') assert.ok(Math.abs(sum / (Math.PI * 95 ** 2) - 1) < 0.02, `${count}: ${sum}`);
    for (const f of fields) for (const [x, y] of f.ring) assert.ok(x > -1e-6 && y > -1e-6 && x < b.w + 1e-6 && y < b.h + 1e-6, `${kind} ${count}`);
  }
});

test('mønsteret følger rundingen på en søyle: tettere mot kanten', () => {
  const shaft = marbleLayout('columns', b, { count: 1 }).fields.filter((f) => f.round).sort((p, q) => q.H - p.H)[0];
  const at = (s) => shaft.place([shaft.W * s, shaft.H / 2])[0];
  assert.ok(at(0.55) - at(0.45) > 4 * (at(1) - at(0.9)));
});

test('alle utgangspunkt, flater og ytterverdier tegner på arket, likt hver gang', () => {
  const list = [...G.meta.starts.map((s) => s.params).filter((p) => !p.source), ...MARBLES.map((marble) => ({ marble })), ...MARBLE_LAYOUTS.flatMap((layout) => [{ layout, count: 1 }, { layout, count: 12, marble: 'breche' }]), { sizePct: 40, marble: 'porphyry' }, { sizePct: 300, veinMm: 12, jagPct: 150, branchPct: 150 }, { fantasy: 100, layout: 'tiles' }, { veilPct: 0, partLayers: false }];
  for (const params of list) {
    const r = draw(params);
    const m = r.paper.boundsMm;
    assert.ok(lines(r).length > 5, JSON.stringify(params));
    for (const pl of lines(r)) for (const [x, y] of pl) assert.ok(x > m.x - 0.1 && y > m.y - 0.1 && x < m.x + m.w + 0.1 && y < m.y + m.h + 0.1, JSON.stringify(params));
  }
  assert.deepEqual(draw().layers, draw().layers);
  assert.notDeepEqual(draw({ marbleVariation: 2 }).layers, draw().layers);
  assert.equal(named(draw({ veilPct: 0 }), 'Slør i bunnen').length, 0);
  assert.ok(total(named(draw({ marble: 'blackGold' }), 'Slør i bunnen')) > total(named(draw(), 'Slør i bunnen')) * 1.5);
  assert.equal(named(draw({ layout: 'tiles', edges: false }), 'Kanter og profiler').length, 0);
});

test('marmor leses fra et foto, og et eget foto kan tegnes i bunnen', () => {
  for (const kind of ['whiteMarble', 'darkMarble']) {
    const r = draw({ source: 'photo' }, naturalDemo(kind));
    assert.ok(r.layers[0].photo.marbleVeins && r.layers[0].photo.veins > 10, `${kind}: ${r.layers[0].photo.veins}`);
  }
  const [W, H] = [120, 170];
  const data = new Uint8ClampedArray(W * H * 4).fill(255);
  for (let y = 0; y < H; y++) for (let x = 0; x < W / 2; x++) for (let c = 0; c < 3; c++) data[(y * W + x) * 4 + c] = 10;
  const r = draw(G.meta.starts.find((s) => s.params.source === 'motif').params, { id: 'halv', width: W, height: H, data });
  const mid = r.paper.boundsMm.x + r.paper.boundsMm.w / 2;
  const side = [0, 0];
  for (const pl of named(r, 'Slør i bunnen')) side[pl[0][0] < mid ? 0 : 1] += total([pl]);
  assert.ok(side[0] > side[1] * 5, side.join());
});
