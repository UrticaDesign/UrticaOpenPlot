import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../core/makerspace.js';
import * as V from '../core/vectorImport.js';

const sq = (x, y, s) => [[x, y], [x + s, y], [x + s, y + s], [x, y + s], [x, y]];
const layers = [
  { layerIndex: 0, name: 'A', color: '#ff0000', polylines: [sq(20, 20, 60), sq(40, 40, 20), [[10, 150], [100, 170], [150, 120]]] },
  { layerIndex: 1, name: 'B', color: '#0000ff', polylines: [[[30, 100], [90, 100]]] },
];
const paper = { widthMm: 210, heightMm: 297, format: 'A4' };

test('broderi: DST, EXP, JEF og PES kan leses tilbake med samme sting', () => {
  const pat = M.makeStitches(layers, { hoop: '100x100' });
  assert.ok(pat.stats.fits);
  assert.equal(pat.stats.colors, 2);
  const orig = pat.stitches.filter((s) => s.cmd === 'stitch');
  for (const [w, r] of [[M.exportDST, V.readDST], [M.exportEXP, V.readEXP], [(x) => M.exportJEF(x), V.readJEF], [M.exportPES, V.readPES]]) {
    const back = r(w(pat, 'test')).stitches;
    const pts = new Set(orig.map((s) => `${s.x},${s.y}`));
    const got = back.filter((s) => s.cmd === 'stitch');
    assert.ok(got.length >= orig.length);
    assert.ok(got.every((s) => pts.has(`${s.x},${s.y}`)));
    assert.equal(back.filter((s) => s.cmd === 'color').length, 1);
  }
});

test('broderi: bean stitch, satengsting og feste av trådender', () => {
  const line = [{ color: '#000000', polylines: [[[0, 0], [50, 0]]] }];
  const sew = (o) => M.makeStitches(line, { hoop: 'free', fitToHoop: false, tie: 'none', ...o }).stitches.filter((s) => s.cmd === 'stitch');
  const run = sew({}).length;
  assert.equal(run, 21); // startpunktet og 20 sting på 2,5 mm
  for (const passes of [3, 5, 7]) assert.equal(sew({ type: 'triple', passes }).length, 1 + 20 * passes);
  assert.equal(sew({ tie: 'back', tieCount: 2 }).length, run + 8);
  assert.equal(sew({ tie: 'small' }).length, run + 4);
  assert.equal(sew({ tie: 'star' }).length, run + 14);
  // Festingen slutter der den begynte, og holder lengden
  for (const tie of ['back', 'small', 'star']) {
    const t = M.tieStitches([0, 0], [25, 0], { tie, count: 2, tieMm: 0.6 });
    assert.deepEqual(t[t.length - 1], [0, 0]);
    if (tie !== 'back') assert.ok(t.every((p) => Math.hypot(...p) <= 7));
  }
  const satin = sew({ type: 'satin', satinMm: 3, satinGapMm: 0.4 });
  assert.deepEqual([Math.min(...satin.map((s) => s.y)), Math.max(...satin.map((s) => s.y))], [-15, 15]);
  assert.ok(satin.length > 240 && satin.length < 320);
  // Korte linjer på bare ett sting blir også sydd
  const dot = M.makeStitches([{ polylines: [[[0, 0], [1, 0]]] }], { hoop: 'free', fitToHoop: false, tie: 'none' }).stitches.filter((s) => s.cmd === 'stitch');
  assert.deepEqual(dot.map((s) => s.x), [-5, 5]);
  // I et rundt hjørne blir avstanden på yttersiden aldri mye større enn valgt
  const ring = Array.from({ length: 73 }, (_, i) => [Math.cos((i * Math.PI) / 36) * 50, Math.sin((i * Math.PI) / 36) * 50]);
  const outer = M.satinStitches(ring, 40, 4).filter((p) => Math.hypot(...p) > 60);
  for (let i = 1; i < outer.length; i++) assert.ok(Math.hypot(outer[i][0] - outer[i - 1][0], outer[i][1] - outer[i - 1][1]) < 7);
});

test('laser: lukkede former kuttes (hull først), åpne linjer rilles', () => {
  const { groups, stats } = M.laserGroups(layers, {});
  assert.deepEqual([stats.cut, stats.score], [2, 2]);
  assert.deepEqual(groups[1].polylines[0][0], [40, 40]);
  const back = V.parseSVG(M.groupsToSVG(groups, paper));
  assert.deepEqual(back.layers.map((l) => l.color), ['#0000ff', '#ff0000']);
  const dxf = V.parseDXF(M.groupsToDXF(groups, paper));
  assert.deepEqual(dxf.layers.map((l) => l.name), ['RILL', 'KUTT']);
});

test('vinyl, print and cut og CNC gir gyldige filer', () => {
  const v = M.vinylPaths(layers, paper, { weedLines: true });
  assert.equal(v.stats.closed, 2);
  assert.ok(V.parseHPGL(M.pathsToHPGL(v.paths, paper)).layers[0].polylines.length === v.paths.length);
  const c = M.printCutContour(layers, paper, { bleedMm: 2 });
  assert.ok(c.length >= 1 && c.every((pl) => M.isClosedPath(pl, 0.01)));
  const g = M.exportCncGcode(layers, paper, {});
  assert.deepEqual(g.stats.depths, [1, 1.5]);
  const back = V.parseGcode(g.text);
  assert.deepEqual(back.gcode.zLevels, [-0.5, -1, -1.5]);
});

test('SVG-leser: kurver, buer, transform, enheter og hoppede elementer', () => {
  const r = V.parseSVG('<svg width="100mm" height="50mm" viewBox="0 0 200 100"><g transform="translate(10,10)"><path d="M0 0 C 10 0 20 10 20 20 A 10 10 0 0 1 40 20 z" stroke="red"/><circle cx="50" cy="50" r="10" fill="blue"/></g><text>x</text></svg>');
  assert.equal(r.layers.length, 2);
  assert.deepEqual(r.layers[0].polylines[0][0], [5, 5]);
  assert.equal(r.notes.length, 1);
  const circle = r.layers[1].polylines[0];
  const xs = circle.map((p) => p[0]);
  assert.ok(Math.abs(Math.max(...xs) - Math.min(...xs) - 10) < 0.05);
});

test('JEF: hode, ramme, farger og antall stemmer', () => {
  const pat = M.makeStitches(layers, { hoop: '140x200' });
  const b = M.exportJEF(pat, new Date(2026, 0, 2, 3, 4, 5));
  const v = new DataView(b.buffer);
  const n = v.getInt32(0x18, true);
  assert.equal(n, 2);
  assert.equal(v.getInt32(0, true), 0x74 + n * 8);
  assert.equal(String.fromCharCode(...b.slice(8, 22)), '20260102030405');
  assert.equal(v.getInt32(0x1c, true) * 2, b.length - v.getInt32(0, true));
  assert.equal(v.getInt32(0x20, true), 2, '140 × 200');
  assert.deepEqual(V.readJEF(b).colors, ['#ff0000', '#0b2f84']);
  assert.deepEqual([...b.slice(-2)], [0x80, 0x10]);
  assert.throws(() => V.readJEF(new Uint8Array(200)), /Ikke en JEF-fil/);
});

test('JEF: riktig ramme, dreining, og like farger etter hverandre skilles', () => {
  const hoop = (widthMm, heightMm) => M.jefHoop({ widthMm, heightMm });
  assert.deepEqual([hoop(40, 40).code, hoop(120, 100).code, hoop(130, 190).code, hoop(190, 190).code], [1, 3, 2, 4]);
  assert.deepEqual([hoop(190, 130).turned, hoop(190, 130).code], [true, 2]);
  assert.deepEqual([hoop(100, 100).turned, hoop(250, 190).fits], [false, false]);
  const wide = M.makeStitches([{ color: '#000000', polylines: [[[0, 0], [190, 0], [190, 130]]] }, { color: '#000000', polylines: [[[0, 0], [190, 130]]] }], { hoop: 'free', fitToHoop: false });
  const back = V.readJEF(M.exportJEF(wide));
  const xs = back.stitches.map((s) => s.x);
  assert.ok(Math.max(...xs) - Math.min(...xs) <= 1301, 'dreid 90°');
  assert.equal(back.colors.length, 2);
  assert.notEqual(back.colors[0], back.colors[1]);
});
