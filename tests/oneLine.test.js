import test from 'node:test';
import assert from 'node:assert/strict';
import { GENERATORS, defaultParams } from '../generators/index.js';
import { runPipeline } from '../core/pipeline.js';
import { defaultGlobals } from '../core/settings.js';
import { polylineLength } from '../core/optimizer.js';
import { mergeLayersByColor, routeOneLine } from '../core/oneLine.js';
import { createRng } from '../core/prng.js';

const total = (pls) => pls.reduce((s, pl) => s + polylineLength(pl), 0);
const segDist = (p, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t);
};
const onLines = (p, pls, d) => pls.some((pl) => pl.some((q, i) => i && segDist(p, pl[i - 1], q) <= d));
/** Alle punkter og midtpunkter i a ligger på b. */
const covered = (a, b, d = 0.02) => a.every((pl) => pl.every((p, i) => onLines(p, b, d) && (!i || onLines([(p[0] + pl[i - 1][0]) / 2, (p[1] + pl[i - 1][1]) / 2], b, d))));
const by = (id) => GENERATORS.find((g) => g.meta.id === id);
const run = (id, globals = {}, params = {}, stack = null) => {
  const generator = by(id);
  return runPipeline({ generator, params: { ...defaultParams(generator), ...params }, globals: { ...defaultGlobals(), paperFormat: 'A6', ...globals }, stack });
};

test('én lang linje: kjente figurer blir én linje, med minst mulig dobbelt strek', () => {
  const cases = {
    // [linjer, lengden som må tegnes to ganger]
    kryss: [[[[0, 0], [10, 10]], [[0, 10], [10, 0]]], Math.SQRT2 * 10],
    'kryss i et hjørne': [[[[0, 5], [5, 5], [10, 5]], [[5, 0], [5, 5], [5, 10]]], 10],
    't-møte': [[[[0, 0], [10, 0]], [[4, 0], [4, 7]]], 4],
    't-møte i et hjørne': [[[[0, 0], [4, 0], [10, 0]], [[4, 0], [4, 7]]], 4],
    'to sirkler som berører': [[[[0, 0], [5, 0], [5, 5], [0, 5], [0, 0]], [[5, 5], [9, 5], [9, 9], [5, 9], [5, 5]]], 0],
    'hus med kryss': [[[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]], [[0, 0], [10, 10]], [[0, 10], [5, 15], [10, 10]]], 0],
    'hjørne som så vidt berører': [[[[0, 0], [10, 0]], [[3, 5], [5, 0.1], [7, 5]]], 10.1],
  };
  for (const [name, [lines, twice]] of Object.entries(cases)) {
    const r = routeOneLine(lines);
    assert.equal(r.polylines.length, 1, name);
    assert.ok(Math.abs(r.retraceMm - twice) < 0.05, `${name}: ${r.retraceMm}`);
    assert.ok(covered(lines, r.polylines), name);
    assert.ok(covered(r.polylines, lines, 0.16), name);
    assert.ok(Math.abs(total(r.polylines) - total(lines) - r.retraceMm) < 0.21, name);
  }
});

test('én lang linje: det som ikke berører hverandre, forblir hver for seg', () => {
  const r = routeOneLine([[[0, 0], [10, 0]], [[0, 1], [10, 1]], [[5, 1], [5, 6]]]);
  assert.equal(r.polylines.length, 2);
  assert.equal(routeOneLine([[[0, 0], [10, 0]], [[0, 1], [10, 1]]], { toleranceMm: 1.2 }).polylines.length, 1);
});

test('én lang linje: tilfeldige linjer, antall linjer er lik antall sammenhengende deler', () => {
  for (let seed = 1; seed <= 25; seed++) {
    const rng = createRng(seed);
    const rnd = (n) => rng.random() * n;
    const lines = Array.from({ length: 30 }, () => {
      const x = rnd(100), y = rnd(100);
      // Hele tall gir mange treff nøyaktig i hjørner
      return Array.from({ length: 2 + Math.floor(rnd(4)) }, () => [x + rnd(20), y + rnd(20)]).map((p) => (seed % 2 ? p : p.map(Math.round)));
    }).filter((pl) => pl.every((p, i) => !i || Math.hypot(p[0] - pl[i - 1][0], p[1] - pl[i - 1][1]) > 0.01));
    // Fasit uten rutenett: alle mot alle
    const group = lines.map((_, i) => i);
    const cross = (a, b, c, d) => {
      const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
      return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
    };
    const touch = (p, q) => p.some((a) => onLines(a, [q], 0.15)) || q.some((a) => onLines(a, [p], 0.15)) || p.some((_, i) => i && q.some((__, j) => j && cross(p[i - 1], p[i], q[j - 1], q[j])));
    for (let i = 0; i < lines.length; i++) for (let j = 0; j < i; j++) if (group[i] !== group[j] && touch(lines[i], lines[j])) { const g = group[i]; group.forEach((x, k) => { if (x === g) group[k] = group[j]; }); }
    const r = routeOneLine(lines);
    assert.equal(r.polylines.length, new Set(group).size, `seed ${seed}`);
    assert.ok(covered(lines, r.polylines), `alt er tegnet, seed ${seed}`);
    assert.ok(covered(r.polylines, lines, 0.16), `ingen nye streker, seed ${seed}`);
    assert.ok(r.retraceMm < total(lines));
  }
});

test('lag med samme farge samles, også når fargen er valgt som pennefarge', () => {
  const layers = [
    { layerIndex: 0, color: '#111111', name: 'A', polylines: [[[0, 0], [5, 0]]] },
    { layerIndex: 1, color: '#D6336C', name: 'B', polylines: [[[5, 0], [5, 5]]] },
    { layerIndex: 2, color: '#111111', name: 'C', polylines: [[[5, 0], [9, 0]]] },
    { layerIndex: 3, color: '#111111', polylines: [[[1, 1], [2, 2]]], screenOnly: true },
  ];
  assert.deepEqual(mergeLayersByColor(layers, {}).map((l) => [l.layerIndex, l.polylines.length]), [[0, 2], [1, 1], [3, 1]]);
  assert.deepEqual(mergeLayersByColor(layers, { penColors: ['', '#111111'] }).map((l) => [l.layerIndex, l.polylines.length]), [[0, 3], [3, 1]]);
  assert.equal(mergeLayersByColor(layers, { penWidths: [null, null, 0.8], penWidthMm: 0.4 }).length, 4, 'ulik pennebredde samles ikke');
  const one = mergeLayersByColor(layers, { singleColor: true, singleColorHex: '#1c7ed6' });
  assert.deepEqual(one.map((l) => [l.layerIndex, l.polylines.length, l.color]), [[0, 3, '#1c7ed6'], [3, 1, '#111111']]);
  assert.equal(layers[0].polylines.length, 1, 'lagene inn er ikke endret');
});

test('gjennom hele kjeden: samme farge i to lag blir én linje, og standardvalget er uendret', () => {
  const grid = by('truchet');
  const e = (color) => ({ generator: grid, params: defaultParams(grid), label: 'T', color });
  const lifts = (globals, colors) => run('truchet', globals, {}, colors.map(e));
  const plain = lifts({}, ['#111111', '#111111']);
  assert.equal(plain.layers.length, 2);
  assert.equal(plain.stats.oneLine, undefined);
  const one = lifts({ penLiftMode: 'one-line' }, ['#111111', '#111111']);
  assert.equal(one.layers.length, 1);
  assert.equal(one.stats.oneLine.after, one.stats.total.penLifts);
  assert.ok(one.stats.total.penLifts <= plain.stats.total.penLifts);
  assert.equal(lifts({ penLiftMode: 'one-line', mergeSameColor: 'off' }, ['#111111', '#111111']).layers.length, 2);
  assert.equal(lifts({ penLiftMode: 'one-line' }, ['#111111', '#d6336c']).layers.length, 2);
  assert.equal(lifts({ mergeSameColor: 'on' }, ['#111111', '#111111']).layers.length, 1);
  const mono = lifts({ singleColor: true }, ['#1c7ed6', '#d6336c']);
  assert.deepEqual(mono.layers.map((l) => l.color), ['#111111']);
});

test('en penn som bare kan tegne én vei, får ikke én lang linje', () => {
  const r = run('truchet', { penLiftMode: 'one-line', allowReverse: false });
  assert.equal(r.stats.oneLine.blocked, true);
  assert.ok(r.stats.total.polylines > 0);
});
