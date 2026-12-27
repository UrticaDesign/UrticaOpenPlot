// Ginkgo, hestekastanje, monstera og nøkkerose, og de tre algoritmene bark, sukkulenter og sopphatter.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BARKS } from '../core/bark.js';
import { insideRings } from '../core/fillEngine.js';
import { CAP_KINDS } from '../core/gills.js';
import { makeLeaf } from '../core/leafVeins.js';
import { naturalDemo } from '../core/naturalDemo.js';
import { createNoise } from '../core/noise.js';
import { createPaper } from '../core/paper.js';
import { runPipeline } from '../core/pipeline.js';
import { createRng } from '../core/prng.js';
import { defaultGlobals } from '../core/settings.js';
import { SUCCULENTS } from '../core/succulents.js';
import { generate as barkGen, meta as barkMeta } from '../generators/bark.js';
import { generate as gillGen, meta as gillMeta } from '../generators/gills.js';
import { defaultParams, getGenerator } from '../generators/index.js';
import { generate as sucGen, meta as sucMeta } from '../generators/succulents.js';

const paper = createPaper({ format: 'A4', orientation: 'portrait', marginMm: 15 });
const GEN = { bark: [barkMeta, barkGen], succulents: [sucMeta, sucGen], gills: [gillMeta, gillGen] };
const draw = (id, more = {}) => {
  const [meta, generate] = GEN[id];
  const params = { ...Object.fromEntries(meta.params.filter((d) => d.key).map((d) => [d.key, d.default])), ...more };
  return generate({ params, rng: createRng(1), noise: createNoise(1), paper, boundsMm: paper.boundsMm, widthMm: paper.widthMm, heightMm: paper.heightMm });
};
const lines = (layers) => layers.flatMap((l) => l.polylines);
const named = (layers, name) => layers.find((l) => l.name === name)?.polylines ?? [];
const leaf = (species, more = {}) => makeLeaf({ species, level: 3, rng: createRng(5), noise: createNoise(5), natural: 0.4, ...more });
const KINDS = { bark: BARKS, succulents: SUCCULENTS, gills: CAP_KINDS };

test('monstera har spalter fra kanten og hull, og nervene går ikke over dem', () => {
  const l = leaf('monstera');
  assert.ok(l.rims.length > 6, 'hull');
  // Nervene slutter akkurat på kanten, så punkter helt inntil den teller som innenfor
  const whole = (x, y) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => insideRings(l.rims, x + a * 1e-3, y + b * 1e-3));
  const pts = [...l.fine, ...l.net].flat();
  assert.ok(pts.filter((q) => whole(...q)).length > pts.length * 0.999);
  assert.equal(leaf('monstera', { teeth: 0 }).rims.length, 1, 'uten spalter er bladet helt');
});

test('ginkgo: nervene deler seg i to og bindes ikke sammen', () => {
  const l = leaf('ginkgo', { level: 4 });
  assert.equal(l.net.length, 0);
  const all = [...l.side, ...l.fine];
  assert.ok(all.length > 20);
  // Hver nerve begynner ved stilken eller på en annen nerve
  const pts = all.map((pl) => pl);
  for (const pl of all) {
    const [x, y] = pl[0];
    const near = Math.hypot(x, y) < 0.02 || pts.some((q) => q !== pl && q.some((e) => Math.hypot(e[0] - x, e[1] - y) < 0.012));
    assert.ok(near, `løs nerve ved ${x.toFixed(2)}, ${y.toFixed(2)}`);
  }
});

test('hestekastanje har fem eller sju småblader', () => {
  for (let s = 1; s < 12; s++) assert.ok([5, 7].includes(makeLeaf({ species: 'chestnut', level: 1, rng: createRng(s), noise: createNoise(s), natural: 1 }).rims.length));
});

for (const [id, kinds] of Object.entries(KINDS)) {
  test(`${id}: alle slag holder seg på arket, er like hver gang og gir mer strek på hvert nivå`, () => {
    const b = paper.boundsMm;
    for (const species of kinds) {
      let last = 0;
      for (const detail of ['1', '2', '3', '4']) {
        const got = lines(draw(id, { species, detail }));
        const flat = got.flat();
        assert.ok(flat.length > 10, `${species} nivå ${detail} er tom`);
        assert.ok(flat.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y) && x >= b.x - 0.01 && y >= b.y - 0.01 && x <= b.x + b.w + 0.01 && y <= b.y + b.h + 0.01), `${species} nivå ${detail}`);
        const long = got.reduce((s, pl) => s + pl.slice(1).reduce((t, q, i) => t + Math.hypot(q[0] - pl[i][0], q[1] - pl[i][1]), 0), 0);
        assert.ok(long > last, `${species}: nivå ${detail} (${long.toFixed(0)}) er ikke lengre enn ${last.toFixed(0)}`);
        last = long;
      }
    }
    assert.deepEqual(draw(id), draw(id));
  });

  test(`${id}: fantasi, naturlige ulikheter, fyll og lys endrer tegningen for alle slag`, () => {
    const fill = { bark: 'barkFill', succulents: 'succulentFill', gills: 'gillFill' }[id];
    for (const species of kinds) {
      const base = JSON.stringify(draw(id, { species, detail: '2' }));
      for (const more of [{ fantasy: 100 }, { naturalPct: 0 }, { shade: 'form' }]) assert.notEqual(JSON.stringify(draw(id, { species, detail: '2', ...more })), base, `${species} ${JSON.stringify(more)}`);
      assert.ok(named(draw(id, { species, detail: '2', [fill]: 'parallel', [`${fill}Pct`]: 100 }), 'Fyll').length > 3, `${species}: fyll`);
    }
  });
}

test('sopphatter: skivene blir færre når avstanden ved stilken økes, og stilken dekker dem', () => {
  const n = (gapMm) => named(draw('gills', { gapMm }), 'Skiver, porer eller pigger').length;
  assert.ok(n(3) < n(0.6));
  const side = draw('gills', { species: 'russula', tiltDeg: 50, detail: '2' });
  const stem = named(side, 'Stilk og ring')[0];
  // Skivene slutter på kanten av stilken, så det måles litt innenfor den
  const [cx, cy] = [0, 1].map((i) => stem.reduce((s, q) => s + q[i], 0) / stem.length);
  const inner = stem.map(([x, y]) => [cx + (x - cx) * 0.97, cy + (y - cy) * 0.97]);
  assert.equal(named(side, 'Skiver, porer eller pigger').flat().filter((q) => insideRings([inner], ...q)).length, 0);
});

test('tønnekaktus har så mange ribber som valgt', () => {
  // Rett ovenfra synes alle ribbene, med én midtlinje på hver
  for (const ribs of [8, 13]) assert.equal(named(draw('succulents', { species: 'barrel', ribs, detail: '2', naturalPct: 0 }), 'Ribber og midtlinjer').filter((pl) => pl.length > 20).length, ribs);
});

test('testbildene kan leses', () => {
  for (const [id, kinds] of [['bark', ['oakBark', 'pineBark']], ['succulents', ['rosette', 'pearCactus']], ['gills', ['capGills', 'capRibs']]]) for (const kind of kinds) {
    const g = getGenerator(id);
    const { layers } = runPipeline({ generator: g, params: { ...defaultParams(g), source: 'photo' }, globals: defaultGlobals(), inputs: { image: naturalDemo(kind, 480, 480) } });
    assert.ok(lines(layers).length > 20, kind);
    assert.ok(layers.some((l) => l.photo), kind);
  }
});
