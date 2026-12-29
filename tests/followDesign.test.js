// Viskede partier følger motivet når papiret eller plasseringen endres (core/followDesign.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getGenerator, defaultParams } from '../generators/index.js';
import { runPipeline } from '../core/pipeline.js';
import { defaultGlobals } from '../core/settings.js';
import { followAreas, followFrames, followLineEdits, followMarks, pointsOf } from '../core/followDesign.js';
import { applyDrawingEdits, makeEdit } from '../core/lineEdits.js';
import { makeMapView } from '../core/geoProjection.js';
import { makePreset } from '../core/presetManager.js';

const entry = (id, more = {}) => ({ generatorId: id, generator: getGenerator(id), params: { ...defaultParams(getGenerator(id)), ...more }, label: id, shapeArea: 'global' });
const run = (stack, g = {}, inputs = {}) => runPipeline({ ...stack[0], globals: { ...defaultGlobals(), seed: 3, enablePathSorting: false, ...g }, stack: stack.length > 1 ? stack : null, inputs });
const move = (a, b, pt) => followFrames(a.fit.frames, b.fit.frames)?.(pt).at ?? pt;
const close = (a, b, tol, msg) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) <= tol, `${msg}: ${a} og ${b}`);
/** Hvert punkt på strekene i a skal havne på samme punkt i b. Krever at strekene er de samme. */
function followsLines(a, b, tol, msg) {
  const [p, q] = [a, b].map((r) => r.layers.filter((l) => !l.screenOnly).flatMap((l) => l.polylines));
  assert.equal(p.length, q.length, `${msg}: like mange streker`);
  for (let i = 0; i < p.length; i += Math.ceil(p.length / 40)) close(move(a, b, p[i][0]), q[i][0], tol, msg);
}
const RAW = { enableLineJoining: false, enableDeduplication: false, nodeReduce: 'off', enableClipping: false };

test('et punkt på motivet følger med til nytt format, snudd ark og nye marger', () => {
  const stack = [entry('spirograph')];
  const a = run(stack, RAW);
  for (const [name, g] of Object.entries({ a5: { paperFormat: 'A5' }, a3: { paperFormat: 'A3' }, liggende: { orientation: 'landscape' }, marg: { marginLeftMm: 60, marginTopMm: 50 } })) {
    const b = run(stack, { ...RAW, ...g });
    assert.ok(followFrames(a.fit.frames, b.fit.frames), name);
    followsLines(a, b, 0.6, name);
  }
});

test('flyttede noder følger med til nytt ark, og fram og tilbake gir samme endring', () => {
  const stack = [entry('spirograph')];
  const [a, b] = [run(stack), run(stack, { paperFormat: 'A5', orientation: 'landscape' })];
  const { layerIndex, polylines: [pl] } = a.layers[0];
  const edits = [makeEdit('move', layerIndex, [], { p: pl[40], q: [pl[40][0] + 90, pl[40][1] - 4], by: pl[41] }), makeEdit('tidy', layerIndex, [], { p: pl[9], r: 0.6, R: 0.6 }), makeEdit('tidy', -1, [], { r: 0.6 })];
  const there = followLineEdits(edits, followFrames(a.fit.frames, b.fit.frames));
  assert.equal(applyDrawingEdits(b.layers, [], there.slice(0, 1), b.redraw).waiting.length, 0);
  assert.ok(there[1].R < 0.6);
  assert.deepEqual(there[2], edits[2]);
  // Dit noden er flyttet, kan ligge utenfor motivet, men følger motivet noden kom fra
  const scale = there[1].R / 0.6;
  close([there[0].q[0] - there[0].p[0], there[0].q[1] - there[0].p[1]], [90 * scale, -4 * scale], 0.2, 'like langt i forhold til motivet');
  const back = followLineEdits(there, followFrames(b.fit.frames, a.fit.frames));
  for (const k of ['p', 'q', 'by']) close(back[0][k], edits[0][k], 0.02, k);
});

test('et punkt følger med når designet flyttes, skaleres og dreies', () => {
  const small = { designScalePct: 50, designRecompute: false }; // så ingenting klippes ved margen
  const a = run([entry('spirograph', small)], RAW);
  for (const p of [{ designOffsetXPct: 12, designOffsetYPct: -7 }, { designScalePct: 70 }, { designScalePct: 30 }, { designRotateDeg: 30 }, { designRotateDeg: -70, designScalePct: 60, designOffsetXPct: 5 }]) {
    followsLines(a, run([entry('spirograph', { ...small, ...p })], RAW), 0.6, JSON.stringify(p));
  }
});

test('ingenting flyttes når bare mønsteret endres', () => {
  const a = run([entry('schotter')]);
  for (const b of [run([entry('schotter', { rows: 10 })]), run([entry('schotter')], { seed: 99 }), run([entry('schotter')], { penWidthMm: 1 })]) assert.equal(followFrames(a.fit.frames, b.fit.frames), null);
});

test('fram og tilbake gir samme sted', () => {
  const stack = [entry('spirograph')];
  const [a, b] = [run(stack), run(stack, { paperFormat: 'A5' })];
  const marks = [[80, 120, 3, 0], [105, 148, 0.75, 1]];
  const there = followMarks(marks, followFrames(a.fit.frames, b.fit.frames));
  assert.ok(there[0][2] < 2.5 && there[1][2] === 0.75, 'størrelsen følger motivet, men et klikk mister ikke treffsonen');
  const back = followMarks(there, followFrames(b.fit.frames, a.fit.frames));
  back.forEach((m, i) => close(m, marks[i], 0.02, 'tilbake'));
});

test('i en stabel følger merket det minste motivet det ligger i', () => {
  const at = (x) => [entry('schotter'), entry('spirograph', { designScalePct: 30, designRecompute: false, designOffsetXPct: x })];
  const [a, b] = [run(at(0)), run(at(20))];
  const { x0, x1, y0, y1 } = a.fit.extents[1];
  const mid = [(x0 + x1) / 2, (y0 + y1) / 2];
  close(move(a, b, mid), [mid[0] + 0.2 * a.fit.bounds.w, mid[1]], 0.3, 'motivet som er flyttet');
  close(move(a, b, [30, 30]), [30, 30], 0, 'mønsteret bak står stille');
});

test('formen: mønsteret i den følger med til nytt ark, og står når bare formen flyttes', () => {
  const g = { shapeType: 'heart' };
  const at = (more, p = {}) => run([entry('schotter', p)], { ...g, ...more });
  const a = at({});
  const mid = (r) => [(r.fit.shapeBox.x0 + r.fit.shapeBox.x1) / 2, (r.fit.shapeBox.y0 + r.fit.shapeBox.y1) / 2];
  const land = at({ orientation: 'landscape' });
  close(move(a, land, mid(a)), mid(land), 0.1, 'liggende');
  assert.deepEqual(move(a, at({ shapeOffsetXPct: 20 }), [100, 140]), [100, 140]);
  close(move(a, at({}, { designOffsetXPct: 10 }), [100, 140]), [100 + a.fit.bounds.w / 10, 140], 0.1, 'mønsteret flyttet');
});

test('et stort design som går utenfor margene, følges også', () => {
  const at = (x) => run([entry('schotter', { designScalePct: 150, designOffsetXPct: x })]);
  const a = at(0);
  close(move(a, at(10), [100, 140]), [100 + a.fit.bounds.w / 10, 140], 0.1, 'forstørret');
});

test('et felt med eget fyll finnes igjen på det nye arket', () => {
  // Ett rutemønster: hver rute er et felt. Den som er uten fyll, er like langt fra midten etterpå
  const g = { ...RAW, fillShow: 'both', fillSource: 'closed', fillPattern: 'parallel', pickAreas: true };
  const stack = [entry('schotter')];
  const a = run(stack, g);
  const mid = (r) => { const p = r.rings[0].slice(1); return [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length]; };
  const n = Math.floor(a.fillAreas.length / 3);
  const [x, y] = mid(a.fillAreas[n]);
  const off = { key: 'all', x, y, off: true };
  const nth = (r) => r.fillAreas.findIndex((q) => !q.on);
  assert.equal(nth(run(stack, { ...g, areaFills: [off] })), n);
  for (const more of [{ paperFormat: 'A5' }, { orientation: 'landscape' }]) {
    const b = run(stack, { ...g, ...more });
    const moved = followAreas([off], followFrames(a.fit.frames, b.fit.frames));
    assert.equal(moved[0].off, true);
    if (b.fillAreas.length === a.fillAreas.length) assert.equal(nth(run(stack, { ...g, ...more, areaFills: moved })), n, JSON.stringify(more));
    else assert.equal(run(stack, { ...g, ...more, areaFills: moved }).fillAreas.filter((q) => !q.on).length, 1, JSON.stringify(more));
  }
});

test('en strek som er tatt bort, får litt større treffsone når den flyttes, og ikke ellers', () => {
  const box = (w) => [{ key: 'area', place: pointsOf({ x: 0, y: 0, w, h: 100 }), box: pointsOf({ x: 0, y: 0, w, h: 100 }), base: true, exact: true }];
  const follow = followFrames(box(100), box(50));
  assert.deepEqual(followMarks([[80, 50, 0.03, 1, 2]], follow), [[40, 50, 0.2, 1, 2]]);
});

test('hver kopi følger sin egen plass', () => {
  const g = { ...RAW, multiUpCols: 2, multiUpRows: 2, cutMarks: false };
  const small = [entry('spirograph', { designScalePct: 50, designRecompute: false })];
  followsLines(run(small, g), run(small, { ...g, paperFormat: 'A5', multiUpLayout: 'mirror' }), 0.6, 'kopier');
});

test('i et foto følger merket stedet i bildet', () => {
  const w = 60, h = 40, data = new Uint8ClampedArray(w * h * 4).fill(255);
  for (let y = 10; y < 20; y++) for (let x = 20; x < 30; x++) data.set([0, 0, 0], (y * w + x) * 4);
  const image = { id: 'x', width: w, height: h, data };
  const at = (g) => run([entry('halftone')], g, { image });
  const a = at({});
  const dark = (r) => { const p = r.layers.flatMap((l) => l.polylines).flat(); return [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length]; };
  for (const g of [{ paperFormat: 'A5' }, { orientation: 'landscape' }, { zoom: 1.3, offsetXMm: 8 }, { cropLeftPct: 20 }, { flipHorizontal: true }]) close(move(a, at(g), dark(a)), dark(at(g)), 3, JSON.stringify(g));
  // Et forminsket design tar bildet med seg, også når det regnes ut på nytt
  for (const p of [{ designScalePct: 60 }, { designScalePct: 60, designOffsetXPct: 12 }, { designScalePct: 60, designRecompute: false }]) {
    const b = run([entry('halftone', p)], {}, { image });
    close(move(a, b, dark(a)), dark(b), 1.5, JSON.stringify(p));
  }
});

test('rammene lagres ikke i oppsett, lenker og filer', () => {
  assert.equal('handFrames' in makePreset({ generatorId: 'schotter', params: {}, globals: { handFrames: [1], seed: 1 } }).globals, false);
});

test('på et kart følger merket stedet i terrenget når kartet flyttes, zoomes eller får nytt ark', () => {
  const b1 = { x: 15, y: 15, w: 180, h: 267 }, b2 = { x: 15, y: 15, w: 118, h: 180 };
  const frame = (v, b) => [{ key: '0:streetMap', exact: true, place: pointsOf(b), box: [v.project(0, 0), v.project(0, 10), v.project(10, 0)] }];
  const at = { lat: 57.04, lon: 9.92, radiusKm: 2, boundsMm: b1 };
  const a = makeMapView(at);
  const home = [57.045, 9.93];
  for (const o of [{ boundsMm: b2 }, { lat: 57.05, lon: 9.95 }, { radiusKm: 5 }, { rotationDeg: 40 }]) {
    const c = makeMapView({ ...at, ...o });
    close(followFrames(frame(a, b1), frame(c, c.boundsMm))(a.project(...home)).at, c.project(...home), 0.05, JSON.stringify(o));
  }
});
