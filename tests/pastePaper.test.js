// Klisterpapir (core/pastePaper.js og generators/pastePaper.js): kammer som visker ut det under, stempler, avtrekk og foto.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { naturalDemo } from '../core/naturalDemo.js';
import { createNoise } from '../core/noise.js';
import { drag, PASTE_PATTERNS, pasteStrokes, press, pulledVeins, stamp, STAMPS, wetPaste } from '../core/pastePaper.js';
import { runPipeline } from '../core/pipeline.js';
import { createRng } from '../core/prng.js';
import { defaultGlobals } from '../core/settings.js';
import { defaultParams, getGenerator } from '../generators/index.js';

const G = getGenerator('pastePaper');
const draw = (params = {}, image = null) => runPipeline({ generator: G, params: { ...defaultParams(G), ...params }, globals: defaultGlobals(), inputs: { image } });
const lines = (r) => r.layers.flatMap((l) => l.polylines);
const named = (r, name) => r.layers.find((l) => l.name === name)?.polylines ?? [];
const total = (list) => list.reduce((s, pl) => s + pl.reduce((m, q, i) => (i ? m + Math.hypot(q[0] - pl[i - 1][0], q[1] - pl[i - 1][1]) : 0), 0), 0);
const b = { x: 0, y: 0, w: 100, h: 100 };
const straight = (a) => ({ half: 10, frames: Array.from({ length: 126 }, (_, i) => (a ? [50, i * 0.8, 1, 0] : [i * 0.8, 50, 0, 1])) });

test('det siste strøket ligger øverst og visker ut det under', () => {
  const paste = wetPaste(b);
  const rest = drag(paste, [straight(false), straight(true)], [-6, 0, 6])();
  const across = rest.filter((pl) => Math.abs(pl[0][1] - pl.at(-1)[1]) < 0.01);
  const down = rest.filter((pl) => Math.abs(pl[0][0] - pl.at(-1)[0]) < 0.01);
  assert.equal(down.length, 3);
  assert.equal(across.length, 6);
  assert.ok(across.flat().every(([x]) => x < 40.5 || x > 59.5));
  assert.ok(Math.abs(total(down) - 300) < 1);
});

test('et stempel visker ut kamsporene under seg', () => {
  for (const kind of STAMPS.filter((k) => k !== 'none')) {
    const s = stamp(kind, 24);
    assert.ok(s.lines.flat().every(([x, y]) => Math.hypot(x, y) < 17.5), kind);
    const paste = wetPaste(b);
    const rest = drag(paste, [straight(false)], [0]);
    const mark = press(paste, s, 50, 50, 0)();
    assert.ok(total(mark.lines) > total(s.lines) * 0.9, kind);
    assert.ok(rest().length === 2 && mark.cells.length, kind);
  }
});

test('hvert mønster er sitt eget', () => {
  const seen = new Set();
  for (const kind of PASTE_PATTERNS) {
    if (kind === 'pulled') continue;
    const o = { W: 16, wave: 14, long: 50, hand: 0, dream: 0, stampMm: 14, rng: createRng(2), noise: createNoise(2) };
    const { strokes } = pasteStrokes(kind, b, o);
    assert.ok(strokes.length > 2, kind);
    seen.add(JSON.stringify(drag(wetPaste(b), strokes, [-4, 4])().slice(0, 9)));
  }
  assert.equal(seen.size, PASTE_PATTERNS.length - 1);
});

test('avtrekket forgrener seg, holder seg på arket og følger avstanden', () => {
  const veins = (size) => pulledVeins(b, { size, rng: createRng(4), noise: createNoise(4) });
  const [fine, coarse] = [veins(5), veins(15)];
  assert.ok(total(fine.map((q) => q.pts)) > total(coarse.map((q) => q.pts)) * 1.7);
  for (const { pts, width } of fine) assert.ok(width > 0 && width <= 1 && pts.every(([x, y]) => x >= 0 && y >= 0 && x <= 100 && y <= 100));
});

test('alle utgangspunkt og ytterverdier tegner på arket, likt hver gang', () => {
  const list = [...G.meta.starts.map((s) => s.params).filter((p) => !p.source), ...PASTE_PATTERNS.flatMap((pattern) => [{ pattern, fantasy: 100, turnDeg: 33 }, { pattern, teeth: 2, toothMm: 15, waveMm: 80, longMm: 10 }]),
    { teeth: 40, toothMm: 0.8 }, { teeth: 2, toothMm: 0.8 }, { grooveMm: 12, toothMm: 12, teeth: 4 }, { brush: true, pattern: 'braid' }, { pattern: 'pulled', veinMm: 3 }, { pattern: 'pulled', veinMm: 40, ridgeMm: 8, pasteFill: 'parallel' }, { stamp: 'leaf', stampMm: 80 }, { stamp: 'tile', stampMm: 5, pattern: 'stripes', partLayers: false }];
  for (const params of list) {
    const r = draw(params);
    const m = r.paper.boundsMm;
    assert.ok(lines(r).length > 5, JSON.stringify(params));
    for (const pl of lines(r)) for (const [x, y] of pl) assert.ok(x > m.x - 0.1 && y > m.y - 0.1 && x < m.x + m.w + 0.1 && y < m.y + m.h + 0.1, JSON.stringify(params));
  }
  assert.deepEqual(draw().layers, draw().layers);
  assert.notDeepEqual(draw({ pasteVariation: 2 }).layers, draw().layers);
  assert.ok(named(draw({ brush: true, pattern: 'braid' }), 'Penselstrøk i bunnen').length > 20);
});

test('klisterpapir leses fra et foto, og et eget foto kan tegnes i mønsteret', () => {
  for (const kind of ['combedPaste', 'basketPaste']) {
    const d = naturalDemo(kind, 700, 700);
    const r = draw({ source: 'photo' }, d);
    assert.ok(r.layers[0].photo.veins > 40, `${kind}: ${r.layers[0].photo.veins}`);
    // Grensene tegnes på begge sider av hvert spor: omtrent dobbelt så langt som fasiten
    const xs = named(r, 'Mønsteret i fotoet').flat().map((q) => q[0]);
    const seen = d.truth.lines.flatMap((pl) => pl.slice(1).map((q, i) => [pl[i], q])).filter((e) => e.flat().every((v) => v >= 0 && v <= 700));
    const share = total(named(r, 'Mønsteret i fotoet')) / (Math.max(...xs) - Math.min(...xs)) / (total(seen) / 700);
    assert.ok(share > 1.4 && share < 2.4, `${kind}: ${share}`);
  }
  const [W, H] = [120, 170];
  const data = new Uint8ClampedArray(W * H * 4).fill(255);
  for (let y = 0; y < H; y++) for (let x = 0; x < W / 2; x++) for (let c = 0; c < 3; c++) data[(y * W + x) * 4 + c] = 10;
  const r = draw({ ...G.meta.starts.find((s) => s.params.source === 'motif').params, palePct: 0 }, { id: 'halv', width: W, height: H, data });
  const mid = r.paper.boundsMm.x + r.paper.boundsMm.w / 2;
  const side = [0, 0];
  for (const pl of lines(r)) side[pl[pl.length >> 1][0] < mid ? 0 : 1] += total([pl]);
  assert.ok(side[0] > side[1] * 3, side.join());
});
