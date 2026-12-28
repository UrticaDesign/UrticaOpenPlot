import test from 'node:test';
import assert from 'node:assert/strict';
import { getGenerator, defaultParams } from '../generators/index.js';
import { occupancy, packWords, parseWords, samplesOf } from '../core/wordPack.js';
import { createRng } from '../core/prng.js';
import { shapeRings, shapeTester } from '../core/shapes.js';
import * as G from '../generators/wordPattern.js';

const b = { x: 10, y: 10, w: 190, h: 277 };
const noise = { simplex2: () => 0.5 };
const gen = getGenerator('wordPattern');
const make = (p = {}) => G.generate({ boundsMm: b, params: { ...defaultParams(gen), ...p }, noise });
const pts = (layers) => layers.flatMap((l) => l.polylines.flat());

test('ordene leses med vekt, som uttrykk og som dikt', () => {
  const w = parseWords('hav 10, stille hav, vind 2', {});
  assert.deepEqual(w.map((q) => q.word), ['hav', 'vind', 'stille hav']);
  assert.ok(w[0].weight > w[1].weight);
  const poem = parseWords('Regn og regn og sol.\nRegn over hele det blå hav i dag', { skipCommon: true });
  assert.equal(poem[0].word.toLowerCase(), 'regn');
  assert.ok(!poem.some((q) => q.word === 'og'));
  assert.deepEqual(parseWords('  , \n', {}), []);
});

test('ordene i skyen ligger ikke oppå hverandre', () => {
  const box = (w, s) => [[[0, 0], [w.length * s * 0.6, 0], [w.length * s * 0.6, -s], [0, -s], [0, 0]]];
  const { placed } = packWords(parseWords('hav 9, fjord 7, fjell 6, skog 5, sol, vind, regn', {}), {
    b, inside: () => true, maxMm: 30, minMm: 4, contrast: 1, air: 1.4, angles: [0, -Math.PI / 2], turnedShare: 0.3, repeat: 80, rng: createRng(5), draw: box,
  });
  assert.ok(placed.length > 40);
  const all = placed.map((q) => samplesOf(q.lines, 0.8));
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    let near = Infinity;
    for (const [x, y] of all[i]) for (const [u, v] of all[j]) near = Math.min(near, Math.hypot(x - u, y - v));
    assert.ok(near > 0.5, `${placed[i].word ?? i} og ${placed[j].word ?? j}: ${near.toFixed(2)} mm`);
  }
});

test('en rute er bare ledig når hele ruten er inne', () => {
  const room = occupancy(b, 0.5, (x, y) => x >= b.x && y >= b.y && x <= b.x + b.w && y <= b.y + b.h);
  assert.equal(room.free(b.x, b.y), false);
  assert.equal(room.free(b.x + 20, b.y + 20), true);
});

for (const pattern of ['cloud', 'lines', 'waves', 'spiral', 'rings', 'border']) {
  test(`${pattern}: tegner ord på arket, likt hver gang`, () => {
    const one = make({ pattern, repeat: 60 });
    assert.ok(pts(one).length > 300);
    for (const [x, y] of pts(one)) assert.ok(x >= b.x - 0.7 && x <= b.x + b.w + 0.7 && y >= b.y - 0.7 && y <= b.y + b.h + 0.7, `${x}, ${y}`);
    assert.deepEqual(make({ pattern, repeat: 60 }), one);
    assert.notDeepEqual(make({ pattern, repeat: 60, wordVariation: 2, order: 'random' }), one);
  });
}

test('ordene holder seg inne i formen, eller utenfor den', () => {
  const tester = shapeTester(shapeRings({ shapeType: 'circle', shapeSizePct: 100, shapeStretch: false, shapePoints: 5, shapeInnerRatio: 0.45, shapeCornerRadiusMm: 12 }, b, 7));
  for (const pattern of ['cloud', 'lines']) for (const side of ['inside', 'outside']) {
    const all = pts(make({ pattern, side, shape: 'circle', repeat: 60 }));
    assert.ok(all.length > 200);
    const wrong = all.filter(([x, y]) => tester(x, y) !== (side === 'inside'));
    assert.ok(wrong.length < all.length * 0.01, `${pattern} ${side}: ${wrong.length} av ${all.length}`);
  }
});

test('tom tekst gir et tomt ark og ingen feil', () => {
  for (const pattern of ['cloud', 'lines', 'spiral', 'border']) for (const words of ['', ' , \n']) assert.equal(pts(make({ pattern, words })).length, 0);
});

test('store, middels og små ord ligger i hvert sitt lag', () => {
  assert.deepEqual(make({}).map((l) => l.name), ['Store ord', 'Middels ord', 'Små ord']);
  assert.deepEqual(make({ layerMode: 'single' }).map((l) => l.name), ['Ord']);
});
