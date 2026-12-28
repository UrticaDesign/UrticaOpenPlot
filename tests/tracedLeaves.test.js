// Blader sporet fra avtrykk av ekte blader (core/tracedLeaves.js, data fra tools/trace_leaves.py).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { insideRings } from '../core/fillEngine.js';
import { LATIN_NAMES } from '../core/latinNames.js';
import { length } from '../core/polyline.js';
import { runPipeline } from '../core/pipeline.js';
import { defaultGlobals } from '../core/settings.js';
import { TRACED_LEAVES, TRACED_LEAF_KINDS, isTracedLeaf, shareShown, tracedLeaf } from '../core/tracedLeaves.js';
import { ALGO_CREDITS } from '../generators/credits.js';
import { defaultParams, getGenerator } from '../generators/index.js';
import './tracedAll.js'; // strekene i de sporede tegningene

const draw = (params = {}) => runPipeline({ generator: getGenerator('leafVeins'), params: { ...defaultParams(getGenerator('leafVeins')), ...params }, globals: defaultGlobals(), inputs: { image: null } });
const total = (list) => list.reduce((s, pl) => s + length(pl), 0);
const box = { x: 10, y: 10, w: 190, h: 277 };

test('sporede blader: hvert blad har omriss, nerver i fire ranger og et latinsk navn', () => {
  assert.ok(TRACED_LEAF_KINDS.length >= 14);
  for (const [id, d] of Object.entries(TRACED_LEAVES)) {
    assert.ok(isTracedLeaf(id) && id.startsWith('traced'), id);
    assert.ok(d.rim.length >= 1 && d.rim[0].length > 200, `${id}: omriss`);
    assert.equal(d.lines.length, d.rank.length, id);
    for (const r of [0, 1, 2, 3]) assert.ok(d.rank.includes(r), `${id}: rang ${r}`);
    for (const s of d.lines) assert.ok(s.length >= 4 && s.length % 2 === 0, id);
    assert.ok(LATIN_NAMES.leafVeins[id], `${id}: latinsk navn`);
  }
  assert.ok(!isTracedLeaf('birch') && !isTracedLeaf('mixed'));
});

test('sporede blader: nervene ligger inne i omrisset og bladet inne i feltet', () => {
  for (const id of TRACED_LEAF_KINDS) {
    const leaf = tracedLeaf(id, box, { coarsePct: 0 });
    let [out, all] = [0, 0];
    for (const pl of [...leaf.main, ...leaf.side, ...leaf.fine]) for (const q of pl) {
      all++;
      if (!insideRings(leaf.rims, ...q)) out++;
    }
    assert.ok(out / all < 0.005, `${id}: ${out} av ${all} punkter utenfor omrisset`);
    for (const pl of leaf.rims) for (const [x, y] of pl) assert.ok(x >= box.x - 0.01 && y >= box.y - 0.01 && x <= box.x + box.w + 0.01 && y <= box.y + box.h + 0.01, id);
  }
});

test('sporede blader: glidebryteren legger til hele nerver gradvis, fra de bredeste til det fine nettet', () => {
  assert.equal(shareShown(0), 1);
  assert.ok(Math.abs(shareShown(100) - 0.02) < 1e-9 && shareShown(50) < shareShown(49));
  for (const id of TRACED_LEAF_KINDS) {
    const d = TRACED_LEAVES[id];
    const veins = (coarsePct) => {
      const l = tracedLeaf(id, box, { coarsePct });
      return [...l.main, ...l.side, ...l.fine];
    };
    const all = total(veins(0));
    let before = Infinity;
    let count = Infinity;
    for (let s = 0; s <= 100; s += 5) {
      const now = veins(s);
      // Aldri mer enn andelen sier, aldri flere enn på trinnet før, og alltid minst den bredeste nerven
      assert.ok(total(now) <= all * shareShown(s) + 1e-6 || now.length === 1, `${id} ved ${s}`);
      assert.ok(total(now) <= before && now.length <= count && now.length >= 1, `${id} ved ${s}`);
      [before, count] = [total(now), now.length];
    }
    assert.equal(veins(0).length, d.lines.length, `${id}: alle nervene helt til venstre`);
    // Hver strek er en hel nerve fra dataene: ingen strek blir kortet inn eller delt
    const whole = new Set(tracedLeaf(id, box, { coarsePct: 0 }).main.concat(tracedLeaf(id, box, { coarsePct: 0 }).side, tracedLeaf(id, box, { coarsePct: 0 }).fine).map((pl) => pl.length));
    for (const pl of veins(60)) assert.ok(whole.has(pl.length), id);
    // De bredeste nervene først: de første strekene er i snitt mye lengre enn de siste
    const len = (s) => (s.length / 2);
    const head = d.lines.slice(0, 20).reduce((n, s) => n + len(s), 0), tail = d.lines.slice(-20).reduce((n, s) => n + len(s), 0);
    assert.ok(head > tail * 3, `${id}: ${head} mot ${tail}`);
    assert.equal(total(tracedLeaf(id, box, { coarsePct: 100 }).rims), total(tracedLeaf(id, box, { coarsePct: 0 }).rims));
  }
});

test('sporede blader: størrelse, dreiing og speilvending flytter bladet uten å endre det', () => {
  const full = tracedLeaf('tracedOak', box, { coarsePct: 50 });
  const half = tracedLeaf('tracedOak', box, { coarsePct: 50, sizePct: 48 });
  assert.ok(Math.abs(total(half.main) / total(full.main) - 0.5) < 0.01);
  const turned = tracedLeaf('tracedOak', { x: 0, y: 0, w: 200, h: 200 }, { coarsePct: 50, turnDeg: 90 });
  const straight = tracedLeaf('tracedOak', { x: 0, y: 0, w: 200, h: 200 }, { coarsePct: 50 });
  const span = (l, k) => Math.max(...l.rims[0].map((q) => q[k])) - Math.min(...l.rims[0].map((q) => q[k]));
  assert.ok(Math.abs(span(turned, 0) - span(straight, 1)) < 0.01 && Math.abs(span(turned, 1) - span(straight, 0)) < 0.01);
  const mirrored = tracedLeaf('tracedOak', box, { coarsePct: 50, mirror: true });
  assert.ok(Math.abs(total(mirrored.main) - total(full.main)) < 0.01);
  assert.ok(Math.abs(mirrored.rims[0][0][0] + full.rims[0][0][0] - (2 * box.x + box.w)) < 0.01);
});

test('sporede blader: «Blader» tegner et sporet blad fra start, i lag for omriss, nerver og nett', () => {
  const meta = getGenerator('leafVeins').meta;
  const species = meta.params.find((d) => d.key === 'species');
  assert.equal(species.default, 'tracedBirch');
  assert.deepEqual(species.options.slice(0, TRACED_LEAF_KINDS.length), TRACED_LEAF_KINDS, 'de sporede bladene står først');
  const res = draw({ tracedCoarsePct: 0 });
  const names = res.layers.map((l) => l.name);
  for (const n of ['Omriss og hovednerver', 'Sidenerver', 'Fint nett']) assert.ok(names.includes(n), n);
  const b = res.paper.boundsMm;
  for (const l of res.layers) for (const pl of l.polylines) for (const [x, y] of pl) assert.ok(x > b.x - 0.1 && y > b.y - 0.1 && x < b.x + b.w + 0.1 && y < b.y + b.h + 0.1);
  assert.deepEqual(draw({ species: 'tracedMaple' }).layers, draw({ species: 'tracedMaple' }).layers);
  // Uten omriss blir det et bladskjelett, og fyll følger omrisset
  assert.ok(total(draw({ rim: false }).layers[0].polylines) < total(draw().layers[0].polylines));
  assert.ok(draw({ leafFill: 'parallel' }).layers.some((l) => l.name === 'Fyll' && l.polylines.length > 10));
  // Valgene til de utregnede bladene vises ikke for et sporet blad
  const shown = (key, p) => {
    const d = meta.params.find((q) => q.key === key);
    return typeof d.showIf === 'function' ? d.showIf(p) : true;
  };
  const p = defaultParams(getGenerator('leafVeins'));
  assert.ok(shown('tracedCoarsePct', p) && !shown('detail', p) && shown('detail', { ...p, species: 'birch' }));
  assert.ok(shown('tracedSizePct', p) && !shown('count', p) && !shown('skewPct', p) && !shown('natural', p));
  assert.ok(!shown('tracedSizePct', { ...p, species: 'birch' }) && shown('count', { ...p, species: 'birch' }));
  assert.ok(shown('species', p) && !shown('species', { ...p, source: 'photo' }));
});

test('sporede blader: kilden står med lenke til boken og til siden hvert blad er hentet fra', () => {
  const text = JSON.stringify(ALGO_CREDITS.leafVeins);
  assert.ok(text.includes('Pokorny') && text.includes('osterreichsholz00poko'));
  for (const leaf of [575, 577, 581, 583, 589, 591, 611, 653, 617, 633, 663, 667, 689]) assert.ok(text.includes(`/page/n${leaf - 1}/`), `blad ${leaf}`);
});
