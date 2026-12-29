// Flytte, slette, dele og rydde i noder i designvinduet (Urtica 27. des.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyDrawingEdits, applyLineEdit, cleanLineEdits, createEditCache, findSpots, makeEdit, neighbour, pickLine, pickNode, singleLayer, MAX_LINE_EDITS } from '../core/lineEdits.js';
import { polylineLength } from '../core/optimizer.js';
import { evenRouter } from '../core/oneLine.js';
import { tidyLines } from '../core/lineTidy.js';

const layer = (polylines, layerIndex = 0, more = {}) => ({ layerIndex, polylines, ...more });
const lines = (res, l = 0) => (res.layers || res).find((q) => q.layerIndex === l).polylines;
const run = (layers, ...edits) => applyDrawingEdits(layers, [], edits);

test('nærmeste node og linje, uten skjulte lag og lag som bare er på skjermen', () => {
  const ls = [layer([[[0, 0], [10, 0]]]), layer([[[0, 1], [10, 1]]], 1, { screenOnly: true }), layer([[[0, 2], [10, 2]]], 2)];
  assert.deepEqual(pickNode(ls, [9.8, 0.3], 1).point, [10, 0]);
  assert.equal(pickNode(ls, [5, 0], 1), null);
  const hit = pickLine(ls, [5, 1.2], 3);
  assert.equal(hit.layer.layerIndex, 2);
  assert.deepEqual(hit.point, [5, 2]);
  assert.equal(pickLine(ls, [5, 1.2], 3, null, (l) => l.layerIndex === 2).layer.layerIndex, 0);
});

test('flytting tar med alle linjene som møtes der, eller bare den ene', () => {
  const ls = [layer([[[0, 0], [5, 5]], [[5, 5], [10, 0]], [[5, 5], [5, 10]]])];
  const all = lines(run(ls, makeEdit('move', 0, [], { p: [5, 5], q: [6, 6] })));
  assert.equal(all.filter((pl) => pl.some((p) => p[0] === 6 && p[1] === 6)).length, 3);
  const one = lines(run(ls, makeEdit('move', 0, [], { p: [5, 5], q: [6, 6], by: neighbour(ls[0].polylines[2], 0) })));
  assert.deepEqual(one, [[[0, 0], [5, 5]], [[5, 5], [10, 0]], [[6, 6], [5, 10]]]);
  assert.deepEqual(ls[0].polylines[0], [[0, 0], [5, 5]], 'tegningen selv er ikke endret');
});

test('en lukket linje holder seg lukket når start og slutt flyttes eller slettes', () => {
  const ring = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]];
  const moved = lines(run([layer([ring])], makeEdit('move', 0, [], { p: [0, 0], q: [-1, -1], by: [10, 0] })))[0];
  assert.deepEqual([moved[0], moved.at(-1)], [[-1, -1], [-1, -1]]);
  const less = lines(run([layer([ring])], makeEdit('del', 0, [], { p: [0, 0] })))[0];
  assert.deepEqual(less, [[10, 0], [10, 10], [0, 10], [10, 0]]);
});

test('en ende som festes til en annen ende, gir én sammenhengende linje; festet til en linje får den en node der', () => {
  const ends = [layer([[[0, 0], [4, 0]], [[5.123456, 0.2], [9, 0]]])];
  assert.deepEqual(lines(run(ends, makeEdit('move', 0, [], { p: [4, 0], q: [5.123456, 0.2] }))), [[[0, 0], [5.123456, 0.2], [9, 0]]]);
  const tee = [layer([[[0, 0], [4, 0]]]), layer([[[5, -5], [5, 5]]], 1)];
  const res = run(tee, makeEdit('move', 0, [], { p: [4, 0], q: [5, 0], to: 1 }));
  assert.deepEqual(lines(res, 1), [[[5, -5], [5, 0], [5, 5]]]);
});

test('slette, sette inn og dele', () => {
  const ls = [layer([[[0, 0], [5, 3], [10, 0]]])];
  assert.deepEqual(lines(run(ls, makeEdit('del', 0, [], { p: [5, 3] }))), [[[0, 0], [10, 0]]]);
  assert.equal(lines(run(ls, makeEdit('add', 0, [], { p: [2.5, 1.5] })))[0].length, 4);
  assert.deepEqual(lines(run(ls, makeEdit('cut', 0, [], { p: [5, 3] }))), [[[0, 0], [5, 3]], [[5, 3], [10, 0]]]);
  assert.equal(lines(run([layer([[[0, 0], [1, 0]]])], makeEdit('del', 0, [], { p: [1, 0] }))).length, 0, 'en linje med én node igjen forsvinner');
});

test('egenskaper på linjene følger med', () => {
  const pl = [[0, 0], [5, 0], [10, 0]];
  pl.mapFixed = true;
  for (const e of [makeEdit('move', 0, [], { p: [5, 0], q: [5, 1] }), makeEdit('cut', 0, [], { p: [5, 0] })])
    for (const out of lines(run([layer([pl])], e))) assert.equal(out.mapFixed, true);
});

test('etter en ny utregning finner endringen noden like ved, ellers venter den', () => {
  const e = makeEdit('move', 0, [], { p: [5, 5], q: [6, 6] });
  assert.equal(run([layer([[[0, 0], [5.2, 5]]])], e).waiting.length, 0);
  const far = [layer([[[0, 0], [8, 5]]])];
  const res = run(far, e);
  assert.equal(res.waiting.length, 1);
  assert.deepEqual(lines(res), lines(far));
  assert.equal(run([layer([[[0, 0], [5, 5]]], 3)], e).waiting.length, 1, 'gjelder bare sitt eget lag');
});

test('visking og endringer skjer i den rekkefølgen de ble gjort', () => {
  const ls = [layer([[[0, 0], [10, 0]]])];
  const before = [5, 0, 1, 0], after = [10, 5, 1, 0];
  // Visket først, så flyttet, så visket der noden havnet
  const res = applyDrawingEdits(ls, [before, after], [makeEdit('move', 0, [before], { p: [10, 0], q: [10, 5] })]);
  assert.equal(res.waiting.length, 0);
  assert.equal(lines(res).length, 2);
  assert.ok(lines(res)[1].every((p) => Math.hypot(p[0] - 10, p[1] - 5) > 0.99));
});

test('listen renses når den kommer fra en fil eller lenke', () => {
  assert.deepEqual(cleanLineEdits('x'), []);
  assert.deepEqual(cleanLineEdits([null, { k: 'eval', l: 0, p: [0, 0] }, { k: 'move', l: 0, p: [0, 0] }, { k: 'del', l: 0, p: ['a', 1] }, { k: 'del', l: 1.5, p: [0, 0] }, { k: 'del', l: -1, p: [0, 0] }]), []);
  assert.equal(cleanLineEdits(Array(MAX_LINE_EDITS + 5).fill({ k: 'del', l: 0, p: [0, 0] })).length, MAX_LINE_EDITS);
  assert.equal(cleanLineEdits([{ k: 'tidy', l: -1, r: 9e9 }])[0].r, 5);
  assert.doesNotThrow(() => applyDrawingEdits([layer([])], null, [{ k: 'tidy', l: -1, r: 'x' }]));
});

test('rydding: en ende som stopper like før linjen, føres fram til den', () => {
  const { lines: out, spots } = tidyLines([[[0, 0], [20, 0]], [[10, 8], [10, 0.7]]], { reachMm: 0.6 });
  assert.deepEqual(spots.map((s) => s.kind), ['gap']);
  assert.ok(Math.hypot(out[1].at(-1)[0] - 10, out[1].at(-1)[1]) < 1e-6);
  assert.ok(out[0].some((p) => p === out[1].at(-1)), 'linjen har fått en node der');
});

test('rydding: spredte ender i et kryss samles i ett punkt, og to ender blir én linje', () => {
  const star = [[[0, 0], [5, 5]], [[10, 0], [5.3, 5.1]], [[5, 10], [5.1, 5.4]]];
  const res = tidyLines(star, { reachMm: 0.6 });
  const ends = res.lines.map((pl) => pl.at(-1));
  assert.equal(res.lines.length, 3);
  for (const e of ends) assert.ok(Math.hypot(e[0] - ends[0][0], e[1] - ends[0][1]) < 1e-6);
  assert.equal(tidyLines([[[0, 0], [5, 0]], [[5.3, 0.1], [10, 0]]], { reachMm: 0.6 }).lines.length, 1);
});

test('rydding: krok i enden og liten stump forsvinner', () => {
  const hook = tidyLines([[[0, 0], [10, 0], [9.7, 0.1]]], { reachMm: 0.6 });
  assert.deepEqual(hook.lines, [[[0, 0], [10, 0]]]);
  const spur = tidyLines([[[0, 0], [10, 0]], [[5, 0], [5, 0.25]]], { reachMm: 0.6 });
  assert.equal(spur.lines.length, 1);
});

test('rydding rører ikke skravering, trinn i en stige, spisser, prikker eller ferdige kryss', () => {
  const hatch = Array.from({ length: 40 }, (_, i) => [[0, i * 0.4], [20, i * 0.4]]);
  const touching = [[[0, 0], [0, 16]], [[20, 0], [20, 16]], ...hatch.slice(1)];
  const ladder = [[[0, 0], [20, 0]], [[0, 0.5], [20, 0.5]], [[5, 0], [5, 0.5]], [[9, 0], [9, 0.5]]];
  const tip = [[[0, 0], [4, 0.6], [4.4, 0.66], [4, 0.72], [0, 1.4]]];
  const dots = [[[0, 0], [0.01, 0]], [[1, 0], [1.01, 0]]];
  const cross = [[[0, 5], [5, 5]], [[5, 5], [10, 5]], [[5, 0], [5, 5]], [[5, 5], [5, 10]]];
  for (const [name, set] of Object.entries({ hatch, touching, ladder, tip, dots, cross })) {
    const res = tidyLines(set, { reachMm: 0.6 });
    assert.deepEqual(res.spots, [], name);
    assert.equal(res.lines, set, name);
  }
});

test('rydding på ett sted lar resten være, og ett sted om gangen gir det samme som alt på én gang', () => {
  const ls = [layer([[[0, 0], [40, 0]], [[10, 8], [10, 0.7]], [[30, 8], [30, 0.7]]])];
  const spots = findSpots(ls, 0.6);
  assert.equal(spots.length, 2);
  const one = applyLineEdit(ls, makeEdit('tidy', 0, [], { p: spots[0].p, r: 0.6, R: 0.6 }));
  assert.equal(findSpots(one, 0.6).length, 1);
  const both = run(ls, ...spots.map((s) => makeEdit('tidy', s.l, [], { p: s.p, r: 0.6, R: 0.6 })));
  assert.deepEqual(lines(both), lines(applyLineEdit(ls, makeEdit('tidy', -1, [], { r: 0.6 }))));
});

test('en endring til gir det samme som å regne alt på nytt', () => {
  const ls = [layer([[[0, 0], [5, 5], [10, 0]], [[10, 0.5], [20, 0]]])];
  const cache = createEditCache();
  const list = [makeEdit('move', 0, [], { p: [5, 5], q: [5, 7] })];
  cache(ls, [], list);
  for (const e of [makeEdit('del', 0, [], { p: [5, 7] }), makeEdit('cut', 0, [], { p: [5, 0] }), makeEdit('tidy', -1, [], { r: 0.6 }), makeEdit('del', 0, [], { p: [99, 99] })]) {
    list.push(e);
    assert.deepEqual(cache(ls, [], list), applyDrawingEdits(ls, [], list));
  }
  const mark = [[15, 0.2, 1, 0]];
  assert.deepEqual(cache(ls, mark, list), applyDrawingEdits(ls, mark, list));
  assert.deepEqual(cache(ls, [], list.slice(0, 1)), applyDrawingEdits(ls, [], list.slice(0, 1)));
});

// Pennen kan gå flere ganger over alt (penLiftMode 'even'). Da endres strekene, og ruten lages på nytt
const drawing = [[[0, 0], [10, 0], [20, 0]], [[10, 0], [10, 10]], [[20.3, 8], [20.3, 0.3]]];
const route = (times) => [layer(evenRouter(drawing, { toleranceMm: 0.1 })(times), 0, { passes: times })];
const redraw = { joinToleranceMm: 0.1, enablePathSorting: true };
const length = (ls) => ls[0].polylines.reduce((s, pl) => s + polylineLength(pl), 0);

test('streker som tegnes flere ganger: noden flyttes i alle rundene, og antallet er det samme', () => {
  for (const times of [2, 3, 4]) {
    const ls = route(times);
    const move = makeEdit('move', 0, [], { p: [10, 10], q: [10, 14] });
    const res = applyDrawingEdits(ls, [], [move], redraw);
    assert.equal(res.waiting.length, 0);
    assert.ok(Math.abs(length(res.layers) - length(ls) - 4 * times) < 1e-6, `${times} ganger`);
    assert.ok(Math.abs(length(res.singles) * times - length(res.layers)) < 1e-6);
    assert.equal(res.layers[0].passes, times);
    assert.ok(!res.layers[0].times, 'laget som tegnes, ser ut som før');
    assert.ok(!res.layers[0].polylines.flat().some((p) => p[1] === 10));
  }
});

test('streker som tegnes flere ganger: feil finnes og rettes som når de tegnes én gang', () => {
  const ls = route(2);
  const singles = ls.map((l) => singleLayer(l, redraw));
  assert.equal(findSpots(ls, 0.6).length, 0, 'en rute fram og tilbake har ingen løse ender');
  assert.equal(findSpots(singles, 0.6).length, 1);
  const res = applyDrawingEdits(ls, [], [makeEdit('tidy', -1, [], { r: 0.6 })], redraw);
  assert.equal(findSpots(res.singles, 0.6).length, 0);
  assert.equal(res.layers[0].polylines.length, 1, 'nå henger alt sammen, og tegnes i ett strøk');
});

test('hele linjer som ble visket bort før den første endringen, kommer ikke tilbake', () => {
  const ls = route(2);
  const marks = [[10, 10, 0.75, 1]]; // tar hele ruten: strekene henger sammen
  const left = applyDrawingEdits(ls, marks, [], redraw).layers[0].polylines;
  const e = makeEdit('move', 0, marks, { p: [20.3, 8], q: [25, 8] });
  const res = applyDrawingEdits(ls, marks, [e], redraw);
  assert.equal(left.length, 1);
  assert.equal(res.layers[0].polylines.length, 1);
  assert.ok(res.layers[0].polylines.flat().every((p) => p[0] > 20), 'bare den siste streken er igjen');
});

test('uten ny rute (dypping og prøvestrek) følger alle rundene over en strek med', () => {
  const ls = [layer([[[0, 0], [5, 5]], [[5, 5], [0, 0]], [[5, 5], [10, 0]], [[10, 0], [5, 5]]], 0, { passes: 2 })];
  const res = lines(run(ls, makeEdit('move', 0, [], { p: [5, 5], q: [5, 7], by: [0, 0] })));
  assert.deepEqual(res, [[[0, 0], [5, 7], [0, 0]], [[5, 5], [10, 0]], [[10, 0], [5, 5]]]);
});

test('hurtigminnet gir det samme som full utregning når strekene tegnes flere ganger', () => {
  const ls = route(2), cache = createEditCache();
  const list = [makeEdit('move', 0, [], { p: [10, 10], q: [10, 14] }), makeEdit('cut', 0, [], { p: [10, 0] }), makeEdit('del', 0, [], { p: [10, 14] })];
  for (let n = 0; n <= 3; n++) assert.deepEqual(cache(ls, [], list.slice(0, n), redraw), applyDrawingEdits(ls, [], list.slice(0, n), redraw), `${n}`);
});
