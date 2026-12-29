// Skjeletter (core/skeletons.js, core/boneShade.js og generators/skeletons.js): antall knokler, deler, overlapp, lys, funn og foto.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './tracedAll.js';
import { boneSolid } from '../core/boneShade.js';
import { insideRings } from '../core/fillEngine.js';
import { naturalDemo } from '../core/naturalDemo.js';
import { runPipeline } from '../core/pipeline.js';
import { createRng } from '../core/prng.js';
import { defaultGlobals } from '../core/settings.js';
import { SKELETON_FANTASIES, SKELETON_KINDS, SKELETON_PARTS, skeleton } from '../core/skeletons.js';
import { defaultParams, getGenerator } from '../generators/index.js';

const G = getGenerator('skeletons');
const sheet = (params = {}, image = null) => runPipeline({ generator: G, params: { ...defaultParams(G), ...params }, globals: defaultGlobals(), inputs: { image } });
const draw = sheet;
const named = (r, name) => r.layers.filter((l) => l.name === name).flatMap((l) => l.polylines);
const lines = (r) => r.layers.flatMap((l) => l.polylines);
const total = (list) => list.reduce((s, pl) => s + pl.reduce((m, q, i) => (i ? m + Math.hypot(q[0] - pl[i - 1][0], q[1] - pl[i - 1][1]) : 0), 0), 0);
const bones = (kind, o = {}) => skeleton(kind, { part: 'whole', fantasy: 0, form: 'wings', rng: createRng(4), pose: [0, 0], ...o });

function onSheet(r, what) {
  const all = lines(r);
  assert.ok(total(all) > 200, what); // streker som henger sammen, kan være én lang linje
  for (const pl of all) for (const [x, y] of pl) assert.ok(Number.isFinite(x) && Number.isFinite(y) && x > 9.9 && y > 9.9 && x < 200.1 && y < 287.1, `${what}: ${x},${y}`);
}

test('alle arter har hele knokler, og delene er utsnitt av hele dyret', () => {
  for (const kind of SKELETON_KINDS) {
    const all = bones(kind);
    assert.ok(all.length > 40, `${kind}: ${all.length}`);
    for (const q of all) for (const [x, y] of [...(q.ring ?? q.line), ...q.holes.flat()]) assert.ok(Number.isFinite(x) && Number.isFinite(y), kind);
    for (const part of SKELETON_PARTS) {
      const some = bones(kind, { part });
      assert.ok(some.length > 0 && some.length <= all.length, `${kind} ${part}`);
    }
  }
});

test('hver art kan tegnes, hel og som skalle, og holder seg på arket', () => {
  for (const species of SKELETON_KINDS) for (const part of ['whole', 'skull']) onSheet(draw({ species, look: 'built', part }), `${species} ${part}`);
  for (const look of ['plate', 'built']) onSheet(draw({ species: 'mixed', look, count: 12, turnDeg: 40 }), `mixed ${look}`);
});

test('oppbygde skjeletter kan ikke velges, men oppsett fra før åpnes med dem', async () => {
  const { cleanValue } = await import('../core/safePreset.js');
  const field = (key) => G.meta.params.find((d) => d.key === key);
  assert.ok(!field('look').options.includes('built'));
  assert.equal(cleanValue(field('look'), 'built'), 'built');
  for (const kind of ['cod', 'herring', 'diplodocus', 'lynx', 'capercaillie']) {
    assert.ok(!field('species').options.includes(kind), kind);
    assert.equal(cleanValue(field('species'), kind), kind);
    onSheet(draw({ species: kind, look: 'built' }), kind);
  }
  assert.equal(cleanValue(field('species'), 'enhjørning'), undefined);
  assert.equal(G.meta.starts.some((s) => s.params.look === 'built'), false);
  // Et ark med skaller er sporet: ingen utregnet skygge og ingen tenner i eget lag
  const skulls = draw({ species: 'mixed', part: 'skull', count: 12 });
  onSheet(skulls, 'skaller');
  // Tolv ulike skaller, ikke to som gjentas
  const cells = new Map();
  for (const pl of lines(skulls)) {
    const cell = `${Math.floor((pl[0][0] - 10) / 95)},${Math.floor((pl[0][1] - 10) / (277 / 6))}`;
    cells.set(cell, (cells.get(cell) ?? 0) + total([pl]));
  }
  assert.equal(new Set([...cells.values()].map((v) => v.toFixed(1))).size, 12);
  assert.equal(named(skulls, 'Tenner, klør og horn').length, 0);
});

test('knokler som ligger bak andre, er skjult', () => {
  const front = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]];
  const r = draw({ species: 'trex', look: 'built', part: 'skull', shade: 'none' });
  assert.ok(insideRings([front], 5, 5));
  // Tennene i kjeven starter i kanten av kjevebeinet, og ingen tann er tegnet to ganger
  const teeth = named(r, 'Tenner, klør og horn');
  assert.ok(teeth.length > 10);
  assert.equal(new Set(teeth.map((pl) => pl.map((q) => q.map((v) => v.toFixed(2))).join())).size, teeth.length);
});

test('lyset flytter skyggen, og alle måtene å skyggelegge på virker', () => {
  const skull = { species: 'trex', look: 'built', part: 'skull' };
  const middle = (r) => {
    const s = named(r, 'Lys og skygge').flat();
    return s.reduce((m, q) => m + q[1], 0) / s.length;
  };
  assert.ok(middle(draw({ ...skull, lightDeg: 0 })) > middle(draw({ ...skull, lightDeg: 180 })) + 5, 'lys ovenfra gir skygge nederst');
  assert.equal(named(draw({ ...skull, shade: 'none' }), 'Lys og skygge').length, 0);
  for (const shade of ['form', 'straight', 'cross', 'dots']) assert.ok(named(draw({ ...skull, shade, lightDeg: 90 }), 'Lys og skygge').length > 50, shade);
  assert.ok(total(named(draw({ ...skull, shadePct: 180 }), 'Lys og skygge')) > total(named(draw({ ...skull, shadePct: 40 }), 'Lys og skygge')) * 1.4);
  assert.ok(named(draw({ ...skull, castShadow: true }), 'Lys og skygge').length > named(draw(skull), 'Lys og skygge').length);
});

test('flaten på en knokkel heller ut mot kanten, og hullene er tomme', () => {
  const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];
  const s = boneSolid([{ ring: box(0, 0, 60, 20), holes: [box(40, 5, 50, 15)], big: false }]);
  assert.ok(s.facing(20, 2).n[1] < -0.2 && s.facing(20, 18).n[1] > 0.2);
  assert.ok(Math.abs(s.facing(20, 10).n[1]) < 0.15 && s.facing(20, 10).z > s.facing(20, 2).z);
  assert.equal(s.facing(45, 10), null);
  assert.equal(s.facing(80, 10), null);
});

test('funn: spredte og manglende knokler, og fossil i en steinplate', () => {
  const draw = (more = {}) => sheet({ species: 'trex', look: 'built', ...more });
  const key = (r) => JSON.stringify(named(r, 'Knokler'));
  assert.notEqual(key(draw()), key(draw({ scatterPct: 60 })));
  assert.ok(total(named(draw({ missingPct: 70 }), 'Knokler')) < total(named(draw(), 'Knokler')) * 0.95);
  const r = draw({ species: 'ichthyosaur', stone: true, scatterPct: 100 });
  assert.ok(named(r, 'Stein').length > 50);
  onSheet(r, 'fossil');
});

test('variant, naturlig variasjon og fantasi endrer dyret, og samme valg gir samme tegning', () => {
  const key = (p) => JSON.stringify(lines(draw({ look: 'built', ...p })));
  const base = key({ species: 'cat' });
  assert.equal(base, key({ species: 'cat' }));
  assert.notEqual(base, key({ species: 'cat', skeletonVariation: 2 }));
  assert.notEqual(base, key({ species: 'cat', naturalPct: 200 }));
  for (const fantasyForm of SKELETON_FANTASIES) for (const species of SKELETON_KINDS) {
    const r = draw({ species, look: 'built', fantasy: 100, fantasyForm });
    onSheet(r, `${species} ${fantasyForm}`);
    assert.notEqual(JSON.stringify(lines(r)), key({ species }), `${species} ${fantasyForm}`);
  }
});

test('skallen leses fra et foto, og flere skjeletter kan vokse rundt', () => {
  const image = naturalDemo('dinoSkull');
  const r = draw({ source: 'photo' }, image);
  onSheet(r, 'foto');
  assert.ok(total(named(r, 'Knokler')) > 200);
  onSheet(draw({ source: 'photo', fiction: 'grow' }, image), 'foto med fiktiv del');
});

test('myk holdning og avrundede knokler: beina står på samme sted, hodet henger på nakken og knoklene beholder størrelsen', () => {
  const area = (r) => Math.abs(r.reduce((s, [x, y], i) => s + x * r[(i + 1) % r.length][1] - y * r[(i + 1) % r.length][0], 0) / 2);
  const sharpest = (r) => Math.max(...r.slice(1, -1).map((q, i) => {
    const [a, c] = [r[i], r[i + 2]];
    const t = Math.abs(Math.atan2(c[1] - q[1], c[0] - q[0]) - Math.atan2(q[1] - a[1], q[0] - a[0]));
    return Math.min(t, 2 * Math.PI - t);
  }));
  for (const kind of SKELETON_KINDS) {
    const [stiff, soft, round] = [bones(kind), bones(kind, { supple: 1 }), bones(kind, { round: 1 })];
    assert.equal(stiff.length, soft.length, kind);
    assert.equal(stiff.length, round.length, kind);
    if (kind !== 'adder') assert.notDeepEqual(stiff, soft, kind);
    stiff.forEach((q, i) => q.ring && assert.ok(Math.abs(area(round[i].ring) / area(q.ring) - 1) < 0.12, `${kind} ${i}: ${area(round[i].ring) / area(q.ring)}`));
    const low = (l) => Math.max(...l.filter((q) => q.ring && q.part === 'hind').flatMap((q) => q.ring.map((v) => v[1])));
    if (!['cod', 'herring', 'ichthyosaur', 'adder'].includes(kind)) assert.ok(Math.abs(low(stiff) - low(soft)) < 0.3, `${kind} føtter`);
  }
  const thigh = (r) => bones('cat', { round: r }).filter((q) => q.part === 'hind' && q.ring && !q.sharp && !q.big && !q.small);
  const mean = (l) => l.reduce((s, q) => s + sharpest(q.ring), 0) / l.length;
  assert.ok(mean(thigh(1)) < mean(thigh(0)) * 0.6, `${mean(thigh(1))} ${mean(thigh(0))}`);
});

test('Archaeopteryx med avtrykk av fjær: tolv svingfjær på hver hånd, like mange halefjær på hver side, og av som standard', () => {
  const plumes = skeleton('archaeopteryx', { plumes: true, rng: createRng(1) }).filter((q) => q.plume);
  const fore = plumes.filter((q) => q.part === 'fore');
  assert.equal(fore.length, 2 * (12 + 12));
  assert.equal(plumes.filter((q) => q.part === 'tail').length % 2, 0);
  assert.ok(!skeleton('archaeopteryx', { rng: createRng(1) }).some((q) => q.plume));
  assert.ok(!skeleton('pigeon', { plumes: true, rng: createRng(1) }).some((q) => q.plume), 'bare arter med kjent avtrykk');
  const draw = (more) => runPipeline({ generator: getGenerator('skeletons'), params: { ...defaultParams(getGenerator('skeletons')), species: 'archaeopteryx', look: 'built', ...more }, globals: { ...defaultGlobals(), seed: 2 }, inputs: {} }).layers;
  assert.ok(!draw({}).some((l) => l.name === 'Avtrykk av fjær'));
  const lines = (more) => draw({ plumes: true, stone: true, ...more }).find((l) => l.name === 'Avtrykk av fjær').polylines;
  assert.ok(lines({ plumeMm: 0.6 }).length > lines({ plumeMm: 1.6 }).length * 1.5, 'tettere stråler');
  assert.ok(lines({ detail: '1' }).length < 700, 'nivå 1 er bare omriss og skaft');
  for (const pl of lines({})) for (const [x, y] of pl) assert.ok(x > 19 && x < 191 && y > 19 && y < 278);
});

test('dyrene med plansje er sporet, delene er utsnitt, lyset kan flyttes, og gamle oppsett tegnes som før', async () => {
  const gen = getGenerator('skeletons');
  const { PLATE_KINDS, platePartsOf, cellsWithHoles, platesWithHoles, skeletonPlate } = await import('../core/skeletonPlates.js');
  assert.ok(PLATE_KINDS.includes('archaeopteryx'));
  for (const kind of PLATE_KINDS) {
    const all = { ...skeletonPlate(kind), parts: platePartsOf(kind) };
    for (const ring of all.bones) assert.deepEqual(ring[0], ring.at(-1), 'omrissene er lukket');
    assert.ok(platesWithHoles(all.bones).reduce((n, q) => n + 1 + q.holes.length, 0) + cellsWithHoles(all.cells).length > 5, kind);
    for (const part of ['skull', 'fore', 'hind', 'tail']) {
      const some = skeletonPlate(kind, part);
      // Noen plansjer har bare noen av delene, og viser hele skjelettet for de andre
      if (all.parts.includes(part)) assert.ok(some.bones.length + some.main.length + some.edge.length < all.bones.length + all.main.length + all.edge.length, `${kind} ${part}`);
    }
    for (const plateTone of ['plate', 'light']) for (const detail of ['1', '3']) onSheet(draw({ species: kind, look: 'plate', plateTone, detail, shade: 'form' }), `${kind} ${plateTone} ${detail}`);
    assert.notDeepEqual(lines(draw({ species: kind, plateTone: 'light', shade: 'form', lightDeg: 0 })), lines(draw({ species: kind, plateTone: 'light', shade: 'form', lightDeg: 180 })), 'lyset kan flyttes');
  }
  assert.equal(gen.upgradeParams({ species: 'archaeopteryx' }).look, 'built');
  assert.equal(gen.upgradeParams({ species: 'archaeopteryx', look: 'plate' }).look, 'plate');
});

test('gaupe og storfugl er litografier uten streker i skyggen, så skyggen tegnes bare når lyset flyttes', () => {
  const shaded = (params) => draw({ look: 'plate', ...params }).layers.some((l) => l.name === 'Lys og skygge' && l.polylines.length);
  for (const species of ['lynx', 'capercaillie']) {
    assert.equal(shaded({ species, plateTone: 'plate' }), false, species);
    assert.equal(shaded({ species, plateTone: 'light' }), true, species);
  }
  assert.equal(shaded({ species: 'triceratops', plateTone: 'plate' }), true);
});

test('strekene møtes ende mot ende eller ende mot strek der de rører hverandre i originalen', async () => {
  const { skeletonPlate } = await import('../core/skeletonPlates.js');
  for (const kind of ['triceratops', 'stegosaurus', 'trex', 'brontosaurus', 'iguanodon', 'compsognathus', 'scelidosaurus', 'hypsilophodon', 'cat', 'draco', 'moonfish']) {
    const plate = skeletonPlate(kind);
    const all = [...plate.main, ...plate.edge, ...plate.shade, ...plate.twigs];
    const far = ([x, y], line) => line.reduce((least, b, i) => {
      if (!i) return least;
      const a = line[i - 1];
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      return Math.min(least, Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y));
    }, Infinity);
    const boxes = all.map((l) => [Math.min(...l.map((q) => q[0])) - 5, Math.min(...l.map((q) => q[1])) - 5, Math.max(...l.map((q) => q[0])) + 5, Math.max(...l.map((q) => q[1])) + 5]);
    const ends = plate.main.flatMap((l) => [[l[0], l], [l.at(-1), l]]);
    // Mange streker i et stikk slutter fritt. Nesten møtte ender skal det derimot ikke være
    const gap = ends.map(([e, own]) => Math.min(...all.filter((l, i) => l !== own && e[0] > boxes[i][0] && e[1] > boxes[i][1] && e[0] < boxes[i][2] && e[1] < boxes[i][3]).map((l) => far(e, l))));
    const nearly = gap.filter((d) => d > 1.6 && d < 5).length / ends.length;
    assert.ok(nearly < 0.04, `${kind}: ${nearly.toFixed(3)}`);
  }
});

test('ytterkanten kan tegnes som hele, lukkede linjer langs den samme kanten', async () => {
  const { hasWhole, skeletonPlate } = await import('../core/skeletonPlates.js');
  for (const species of ['trex', 'iguanodon', 'triceratops', 'cobra']) {
    assert.ok(hasWhole(species));
    const { whole, edge } = skeletonPlate(species);
    for (const ring of whole) assert.deepEqual(ring[0], ring.at(-1));
    const at = new Set(whole.flatMap((ring) => ring.slice(1).flatMap((b, i) => {
      const a = ring[i];
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6);
      return Array.from({ length: n }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
    })).flatMap(([x, y]) => [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => `${Math.round(x / 14) + i},${Math.round(y / 14) + j}`))));
    const pts = edge.flat();
    assert.ok(pts.filter(([x, y]) => at.has(`${Math.round(x / 14)},${Math.round(y / 14)}`)).length > pts.length * 0.8, species);
    onSheet(draw({ species, look: 'plate', plateEdge: 'whole' }), species);
  }
  assert.equal(hasWhole('lynx'), false);
});
