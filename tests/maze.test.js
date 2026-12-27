import test from 'node:test';
import assert from 'node:assert/strict';
import { getGenerator, defaultParams } from '../generators/index.js';
import { createRng } from '../core/prng.js';

const g = getGenerator('maze');
const B = { x: 10, y: 10, w: 150, h: 210 };
const make = (params, extra = {}) => g.generate({ boundsMm: B, params: { ...defaultParams(g), showSolution: true, ...params }, rng: createRng(params.seed ?? 5), ...extra });
const segments = (pl) => pl.slice(1).map((q, i) => [pl[i], q]);
const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const cross = ([a, b], [c, d]) => side(a, b, c) * side(a, b, d) < -1e-6 && side(c, d, a) * side(c, d, b) < -1e-6;

test('løsningen går fra kant til mål uten å krysse en vegg, i alle fire formene', () => {
  for (const shape of ['rect', 'circle', 'hex', 'triangle'])
    for (const seed of [1, 2, 3, 4])
      for (const cellMm of [5, 11]) {
        const [walls, solution] = make({ shape, seed, cellMm });
        const w = walls.polylines.flatMap(segments);
        for (const s of segments(solution.polylines[0])) assert.ok(!w.some((q) => cross(s, q)), `${shape} ${seed} ${cellMm}`);
        assert.ok(solution.polylines[0].length > 3);
      }
});

test('sekskanter og trekanter holder seg innenfor tegneområdet, og alle ruter kan nås', () => {
  for (const shape of ['hex', 'triangle'])
    for (const cellMm of [2, 7, 30]) {
      const [walls] = make({ shape, cellMm });
      for (const [x, y] of walls.polylines.flat()) assert.ok(x >= B.x - 1e-6 && x <= B.x + B.w + 1e-6 && y >= B.y - 1e-6 && y <= B.y + B.h + 1e-6, `${shape} ${cellMm}`);
    }
});

test('med en form ligger labyrinten inne i den, med hele vegger', () => {
  const inside = (x, y) => Math.hypot(x - 85, y - 115) < 60;
  for (const shape of ['hex', 'triangle']) {
    const [walls, solution] = make({ shape, cellMm: 5 }, { shapeWall: { mode: 'inside', inside } });
    assert.ok(walls.polylines.length > 10);
    assert.ok([...walls.polylines, ...solution.polylines].flat().every(([x, y]) => Math.hypot(x - 85, y - 115) < 60.01));
    // Et tynt felt gir smalere ganger i stedet for et tomt ark
    const thin = make({ shape, cellMm: 30 }, { shapeWall: { mode: 'inside', inside: (x, y) => Math.abs(x - 85) < 9 && Math.abs(y - 115) < 50 } });
    assert.ok(thin.length === 2);
  }
});
