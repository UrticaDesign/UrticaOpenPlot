// Nudler: båndene holder seg i rutenettet og formen, krysser riktig og følger valgene
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getGenerator, defaultParams } from '../generators/index.js';
import { generate } from '../generators/noodles.js';
import { createRng } from '../core/prng.js';
import { createNoise } from '../core/noise.js';

const g = getGenerator('noodles');
const bounds = { x: 10, y: 10, w: 180, h: 260, x2: 190, y2: 270 };
const make = (params = {}, more = {}) => generate({ boundsMm: bounds, params: { ...defaultParams(g), ...params }, rng: createRng(5), noise: createNoise(5), ...more });
const points = (layers) => layers.flatMap((l) => l.polylines.flat());
const closed = (pl) => Math.hypot(pl[0][0] - pl.at(-1)[0], pl[0][1] - pl.at(-1)[1]) < 1e-6;

test('nudler: uten kryss er hvert bånd én lukket omkrets', () => {
  const [l] = make({ crossing: 0 });
  assert.ok(l.polylines.length > 20);
  assert.ok(l.polylines.every(closed));
});

test('nudler: med kryss blir det underste båndet brutt, og det øverste er helt', () => {
  const [l] = make({ crossing: 1 });
  assert.ok(l.polylines.some((pl) => !closed(pl)));
  assert.ok(l.polylines.some(closed));
});

test('nudler: ingen kanter krysser hverandre, for alle stiler', () => {
  for (const [name, preset] of Object.entries(g.meta.presets)) {
    const lines = make({ ...preset, pattern: 'none', ends: preset.ends === 'snake' ? 'point' : preset.ends }).flatMap((l) => l.polylines);
    const segs = lines.flatMap((pl, k) => pl.slice(1).map((q, i) => [pl[i], q, k, i]));
    const grid = new Map();
    let hits = 0;
    segs.forEach((s) => {
      const [a, c] = s, cells = new Set();
      const n = Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / 2) + 1;
      for (let i = 0; i <= n; i++) cells.add(`${Math.floor((a[0] + ((c[0] - a[0]) * i) / n) / 3)},${Math.floor((a[1] + ((c[1] - a[1]) * i) / n) / 3)}`);
      for (const key of cells) {
        const list = grid.get(key) || grid.set(key, []).get(key);
        for (const o of list) if (!(o[2] === s[2] && Math.abs(o[3] - s[3]) <= 1) && cross(a, c, o[0], o[1])) hits++;
        list.push(s);
      }
    });
    assert.equal(hits, 0, name);
  }
});
function cross(a, b, c, d) {
  const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const e = 1e-9;
  return o(a, b, c) * o(a, b, d) < -e && o(c, d, a) * o(c, d, b) < -e;
}

test('nudler: båndene holder seg inne i formen, eller utenfor den', () => {
  const inside = (x, y) => Math.hypot(x - 100, y - 140) < 70;
  for (const mode of ['inside', 'outside']) {
    const pts = points(make({ crossing: 0.8 }, { shapeWall: { mode, inside } }));
    assert.ok(pts.length > 100);
    assert.ok(pts.every(([x, y]) => inside(x, y) === (mode === 'inside')), mode);
  }
});

test('nudler: antall, farger, eget lag til mønsteret og tomme ruter', () => {
  assert.equal(make({ maxNoodles: 6, crossing: 0 })[0].polylines.length, 6);
  const l = make({ pens: 3, pattern: 'rings', patternLayer: true });
  assert.deepEqual(l.map((x) => x.layerIndex), [0, 1, 2, 3]);
  assert.equal(l[3].name, 'Mønster');
  const n = (o) => make({ maxNoodles: 3, ...o })[0].polylines.length;
  assert.ok(n({ emptyCells: 'rings' }) > n({}) + 50);
});

test('nudler: nytt mønster eller ny farge flytter ikke båndene', () => {
  const edge = make({ crossing: 0 })[0].polylines;
  const both = make({ crossing: 0, pattern: 'twist', patternLayer: true })[0].polylines;
  assert.deepEqual(both, edge);
});

test('nudler: største og minste verdier gir gyldige tall', () => {
  for (const pattern of g.meta.params.find((d) => d.key === 'pattern').options)
    for (const o of [{ cellMm: 3, thicknessPct: 10 }, { cellMm: 40, thicknessPct: 92, gapMm: 4 }, { thicknessVaryPct: 80, minCells: 40, maxCells: 2, crossing: 1, corners: 'square' }])
      for (const [x, y] of points(make({ pattern, ends: 'mixed', patternMm: 0.4, maxNoodles: 40, ...o }))) assert.ok(Number.isFinite(x) && Number.isFinite(y));
});

const plain = { crossing: 0, cellMm: 14, minCells: 6, corners: 'square', ends: 'flat' };
const toEdge = (q, ring) => Math.min(...ring.slice(1).map((c, i) => {
  const a = ring[i], [dx, dy] = [c[0] - a[0], c[1] - a[1]];
  const t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy);
}));

test('nudler: antall linjer gir like mange linjer i hvert bånd, og avstanden til kanten holdes', () => {
  const bare = make(plain)[0].polylines;
  const [l] = make({ ...plain, lineCount: 4, insideGapMm: 1.5 });
  const [rings, inner] = [l.polylines.filter(closed), l.polylines.filter((pl) => !closed(pl))];
  assert.equal(rings.length, bare.length, 'båndene er de samme');
  assert.equal(inner.length, rings.length * 4);
  const near = inner.flatMap((pl) => pl.map((q) => Math.min(...rings.map((r) => toEdge(q, r)))));
  assert.ok(Math.min(...near) > 1.49, `${Math.min(...near)}`);
});

test('nudler: fyll og mønster holder den samme avstanden til kanten', () => {
  for (const extra of [{ noodleFill: 'parallel' }, { pattern: 'zigzag', patternLayer: true }]) {
    const rings = make(plain)[0].polylines;
    const inner = make({ ...plain, insideGapMm: 1.2, ...extra }).flatMap((l) => l.polylines).filter((pl) => !rings.some((r) => r.length === pl.length && r[0][0] === pl[0][0] && r[0][1] === pl[0][1]));
    assert.ok(inner.length > 5);
    const near = inner.slice(0, 400).flatMap((pl) => pl.map((q) => Math.min(...rings.map((r) => toEdge(q, r)))));
    assert.ok(Math.min(...near) > 1.1, `${Object.keys(extra)[0]}: ${Math.min(...near)}`);
  }
});

test('nudler: støy flytter kantene, men båndene holder seg i rutene sine og linjene inni båndet', () => {
  const calm = make({ ...plain, corners: 'round' })[0].polylines;
  const l = make({ ...plain, corners: 'round', edgeNoisePct: 100, lineCount: 5, lineNoisePct: 100 })[0].polylines;
  const rings = l.filter(closed);
  assert.equal(rings.length, calm.length);
  assert.notDeepEqual(rings, calm);
  for (let i = 0; i < rings.length; i++) for (let j = i + 1; j < rings.length; j++) assert.ok(!rings[i].some((q) => insideRing(q, rings[j])), 'bånd over hverandre');
  for (const pl of l.filter((x) => !closed(x))) assert.ok(pl.every((q) => rings.some((r) => insideRing(q, r))), 'linje utenfor båndet');
});

function insideRing([x, y], ring) {
  let odd = false;
  for (let i = 1; i < ring.length; i++) {
    const [a, b] = [ring[i - 1], ring[i]];
    if (a[1] > y !== b[1] > y && x < a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0])) odd = !odd;
  }
  return odd;
}
