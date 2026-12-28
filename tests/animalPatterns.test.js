// Dyremønstrene: vinger, pels, skinn og skjell, skilpaddeskall, bikake og vepsebol, og koraller. Det som er sagt om dyrene, skal stemme.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COAT_KINDS } from '../core/coats.js';
import { COMB_KINDS, combs } from '../core/nestCombs.js';
import { CORAL_KINDS, coral } from '../core/corals.js';
import { area } from '../core/convex.js';
import { facesOf } from '../core/faces.js';
import { insideRings } from '../core/fillEngine.js';
import { createNoise } from '../core/noise.js';
import { runPipeline } from '../core/pipeline.js';
import { createRng } from '../core/prng.js';
import { SCALE_KINDS } from '../core/scales.js';
import { defaultGlobals as newGlobals } from '../core/settings.js';
import { TURTLES, TURTLE_KINDS, turtleShell } from '../core/turtleShell.js';
import { BUTTERFLIES, DRAGONFLIES, WING_SPECIES, wings } from '../core/wings.js';
import { defaultParams, getGenerator } from '../generators/index.js';

// Testene måler strekene i mønsteret, så de holdes hver for seg i stedet for å bindes til lange linjer
const defaultGlobals = () => ({ ...newGlobals(), penLiftMode: 'ends' });

const draw = (id, params = {}) => runPipeline({ generator: getGenerator(id), params: { ...defaultParams(getGenerator(id)), ...params }, globals: defaultGlobals() });
const lines = (r) => r.layers.flatMap((l) => l.polylines);
const tools = (seed) => ({ rng: createRng(seed), noise: createNoise(seed) });
const box = { x: 0, y: 0, w: 180, h: 260 };
const KINDS = { wings: ['species', WING_SPECIES], coats: ['species', COAT_KINDS], scales: ['species', SCALE_KINDS], turtleShell: ['species', TURTLE_KINDS], combs: ['kind', COMB_KINDS], corals: ['kind', CORAL_KINDS] };
const SIZE = { combs: { cellMm: 12 }, corals: { sizeMm: 14 }, scales: { sizeMm: 16 }, coats: { sizeMm: 30, hairMm: 1 } };

function onSheet(r, what) {
  const all = lines(r);
  assert.ok(all.length > 5, `${what}: ${all.length} linjer`);
  for (const pl of all) for (const [x, y] of pl) assert.ok(Number.isFinite(x) && Number.isFinite(y) && x > 9.9 && y > 9.9 && x < 200.1 && y < 287.1, `${what}: ${x},${y}`);
}

for (const [id, [key, kinds]] of Object.entries(KINDS)) {
  test(`${id}: alle slag tegnes på arket, og nytt frø gir et nytt individ`, () => {
    const seed = getGenerator(id).meta.params.find((d) => /Variation$/.test(d.key)).key;
    for (const kind of kinds) {
      const params = { ...SIZE[id], [key]: kind, detail: '2' };
      const r = draw(id, params);
      onSheet(r, `${id} ${kind}`);
      assert.deepEqual(lines(draw(id, params)), lines(r), `${kind} blir lik hver gang`);
      assert.notDeepEqual(lines(draw(id, { ...params, [seed]: 2 })), lines(r), `${kind} med ny variant`);
    }
  });
  test(`${id}: hvert detaljnivå gir mer strek, og fantasi, fyll og skygge gir noe nytt`, () => {
    const params = { ...SIZE[id] };
    const ink = ['1', '2', '3', '4'].map((detail) => lines(draw(id, { ...params, detail })).reduce((s, pl) => s + pl.slice(1).reduce((m, p, i) => m + Math.hypot(p[0] - pl[i][0], p[1] - pl[i][1]), 0), 0));
    assert.ok(ink.every((v, i) => !i || v > ink[i - 1]), `${id}: ${ink.map(Math.round)}`);
    const plain = lines(draw(id, params));
    assert.notDeepEqual(lines(draw(id, { ...params, fantasy: 80 })), plain, 'fantasi');
    const fill = getGenerator(id).meta.params.find((d) => /Fill$/.test(d.key)).key;
    const filled = draw(id, { ...params, [fill]: 'lines' });
    assert.ok(filled.layers.find((l) => l.name === 'Fyll')?.polylines.length > 3, 'fyll');
    if (getGenerator(id).meta.params.some((d) => d.key === 'shade')) {
      const lit = draw(id, { ...params, shade: 'form' });
      onSheet(lit, `${id} med skygge`);
      assert.ok(lines(lit).length > plain.length, 'skygge');
    }
  });
}

test('de største og minste målene gir en tegning uten feil', () => {
  for (const id of Object.keys(KINDS)) for (const d of getGenerator(id).meta.params.filter((q) => ['cellMm', 'sizeMm', 'bodyMm', 'ringMm', 'cellPct'].includes(q.key)))
    for (const v of [d.max, Math.max(d.min, d.max / 12)]) onSheet(draw(id, { [d.key]: v, detail: '1' }), `${id} ${d.key} ${v}`);
});

test('felt mellom kryssende linjer: et kryss i en firkant gir fire felt', () => {
  const faces = facesOf([[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]], [[-2, 5], [12, 5]], [[5, 0], [5, 10]]]);
  assert.equal(faces.length, 4);
  for (const f of faces) assert.ok(Math.abs(Math.abs(area(f)) - 25) < 0.01);
});

test('vinger: cellene er ulike på høyre og venstre side, og øyenstikkere har flere celler enn sommerfugler', () => {
  const cells = (kind, o = {}) => wings(kind, { part: 'whole', size: 160, level: 3, cellPct: 1, gap: 0.9, natural: 0.8, spread: 0, fantasy: 0, ...tools(5), ...o }).cells;
  const fly = cells(Object.keys(DRAGONFLIES)[0]);
  assert.ok(fly.length > 5 * cells(Object.keys(BUTTERFLIES)[0]).length, `${fly.length}`);
  const x = (ring) => ring.reduce((s, p) => s + p[0], 0) / ring.length;
  const right = fly.filter(([r]) => x(r) > 0).length;
  assert.notEqual(right, fly.length - right);
});

test('skilpadder: 5 plater langs ryggen, 4 eller 5 par ved siden av og 24 eller 25 i kanten', () => {
  for (const kind of TURTLE_KINDS.filter((k) => !TURTLES[k].keels)) {
    const q = turtleShell(kind, { size: 200, level: 1, ...tools(3) });
    const { costals, marginals } = TURTLES[kind];
    const inner = 5 + costals * 2;
    assert.ok(Math.abs(q.cells.length - inner - marginals * 2) <= 1, `${kind}: ${q.cells.length} plater`);
  }
  assert.equal(TURTLES.loggerhead.costals, 5);
  assert.equal(TURTLES.leatherback.keels, 7);
});

test('bikake: de fleste cellene har seks sider, og femkanter og sjukanter kommer der størrelsene møtes', () => {
  const sides = (large) => {
    const count = {};
    for (const [ring] of combs('bee', { x: 0, y: 0, w: 260, h: 260 }, { size: 9, shape: 'whole', level: 1, uneven: 0.6, large, ...tools(7) }).cells) {
      // Hvert hjørne er rundet med tre punkter
      const n = (ring.length - 1) / 3;
      count[n] = (count[n] ?? 0) + 1;
    }
    const all = Object.values(count).reduce((s, v) => s + v, 0);
    return { six: (count[6] ?? 0) / all, five: count[5] ?? 0, seven: count[7] ?? 0 };
  };
  const [even, both] = [sides(0), sides(0.5)];
  assert.ok(even.six > 0.9, `${even.six}`);
  assert.ok(both.six > 0.6 && both.five > even.five && both.seven > even.seven, JSON.stringify([even, both]));
});

test('koraller: hel hjernekorall holder seg innenfor kuppelen, og flere plater på høyere nivå', () => {
  const q = (level) => coral('brain', box, { size: 14, level, ...tools(4) });
  const three = q(3);
  const edge = three.main.at(-1);
  for (const pl of three.septa) for (const [x, y] of pl) assert.ok(insideRings([edge], box.w / 2 + (x - box.w / 2) * 0.97, box.h / 2 + (y - box.h / 2) * 0.97));
  assert.ok(q(4).septa.length > three.septa.length && three.septa.length > q(2).septa.length);
});
