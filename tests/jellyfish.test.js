// Maneter (gopler): det som er sagt om artene, skal stemme, og alt skal havne på arket.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { insideRings } from '../core/fillEngine.js';
import { JELLY, JELLY_KINDS, TOP_KINDS, jellyfish } from '../core/jellyfish.js';
import { createNoise } from '../core/noise.js';
import { runPipeline } from '../core/pipeline.js';
import { createRng } from '../core/prng.js';
import { defaultGlobals } from '../core/settings.js';
import { defaultParams, getGenerator } from '../generators/index.js';

const gen = getGenerator('jellyfish');
const draw = (params = {}) => runPipeline({ generator: gen, params: { ...defaultParams(gen), ...params }, globals: defaultGlobals() });
const lines = (r) => r.layers.flatMap((l) => l.polylines);
const ink = (list) => list.reduce((s, pl) => s + pl.slice(1).reduce((m, p, i) => m + Math.hypot(p[0] - pl[i][0], p[1] - pl[i][1]), 0), 0);
const one = (kind, o = {}) => jellyfish(kind, { size: 100, level: 3, rng: createRng(5), noise: createNoise(5), ...o });
const closed = (pl) => pl.length > 3 && Math.hypot(pl[0][0] - pl.at(-1)[0], pl[0][1] - pl.at(-1)[1]) < 1e-6;

function onSheet(r, what) {
  const all = lines(r);
  assert.ok(all.length > 5, `${what}: ${all.length} linjer`);
  for (const pl of all) for (const [x, y] of pl) assert.ok(Number.isFinite(x) && Number.isFinite(y) && x > 9.9 && y > 9.9 && x < 200.1 && y < 287.1, `${what}: ${x},${y}`);
}

test('alle arter tegnes på arket fra siden og ovenfra, likt hver gang, og ny variant gir et nytt dyr', () => {
  for (const species of [...JELLY_KINDS, 'mixed']) for (const view of ['side', 'top']) {
    const params = { species, view, detail: '2', count: species === 'mixed' ? 6 : 1 };
    const r = draw(params);
    onSheet(r, `${species} ${view}`);
    assert.deepEqual(lines(draw(params)), lines(r), `${species} blir lik hver gang`);
    assert.notDeepEqual(lines(draw({ ...params, jellyVariation: 2 })), lines(r), `${species} med ny variant`);
  }
});

test('hvert detaljnivå gir mer strek, for alle arter og begge synsvinkler', () => {
  for (const species of JELLY_KINDS) for (const view of JELLY[species].top ? ['side', 'top'] : ['side']) {
    const amounts = ['1', '2', '3', '4'].map((detail) => ink(lines(draw({ species, view, detail }))));
    assert.ok(amounts.every((v, i) => !i || v > amounts[i - 1] * 1.03), `${species} ${view}: ${amounts.map(Math.round)}`);
  }
});

test('fantasi, fyll, skygge, sammentrekning, strøm og lengde gir noe nytt, og alt holder seg på arket', () => {
  const plain = lines(draw());
  for (const change of [{ fantasy: 80 }, { pulsePct: 90 }, { driftDeg: -40 }, { reachPct: 180 }, { swayPct: 0 }, { turnDeg: 40 }, { unevenPct: 0 }]) {
    const r = draw(change);
    onSheet(r, JSON.stringify(change));
    assert.notDeepEqual(lines(r), plain, JSON.stringify(change));
  }
  assert.ok(draw({ jellyFill: 'lines', jellyFillPct: 100 }).layers.find((l) => l.name === 'Fyll')?.polylines.length > 3, 'fyll');
  for (const species of JELLY_KINDS) {
    const lit = draw({ species, shade: 'form' });
    onSheet(lit, `${species} med skygge`);
    assert.ok(lit.layers.some((l) => l.name === 'Lys og skygge' && l.polylines.length > 3), `${species}: skygge`);
  }
  for (const count of [2, 9, 30]) onSheet(draw({ count, detail: '1' }), `${count} maneter`);
  for (const [key, v] of [['reachPct', 20], ['reachPct', 200], ['pulsePct', 0], ['pulsePct', 100], ['driftDeg', 60], ['swayPct', 200]]) for (const species of JELLY_KINDS) onSheet(draw({ species, [key]: v, detail: '1' }), `${species} ${key} ${v}`);
});

test('glassmanet (vannmann): fire hesteskoformede gonader, og 16 rette kanaler', () => {
  for (const view of ['side', 'top']) {
    const q = one('moon', { view });
    // Det siste feltet er klokka, de andre er gonadene (og munnarmene fra siden)
    const [bell, ...marks] = q.cells.at(-1);
    assert.equal(marks.length, 4, view);
    for (const m of marks) {
      assert.ok(closed(m));
      const c = m.reduce((s, p) => [s[0] + p[0] / m.length, s[1] + p[1] / m.length], [0, 0]);
      assert.ok(insideRings([bell], ...c), 'gonadene ligger inne i klokka');
    }
  }
  const top = one('moon', { view: 'top' });
  const straight = top.inner.filter((pl) => pl.length === 13);
  assert.equal(straight.length, 16);
});

test('kompassmanet: 16 V-er og en flekk på toppen, og 24 tentakler', () => {
  const q = one('compass', { view: 'top' });
  assert.equal(q.cells.at(-1).length - 1, 17);
  assert.equal(q.trail.length >= 24, true);
  assert.equal(one('compass', { view: 'top', sway: 0 }).trail.filter((pl) => pl.length > 8).length, 24);
});

test('brennmaneter: blå har omtrent halvparten så mange tentakler som rød, i åtte grupper', () => {
  const [red, blue] = ['lion', 'blue'].map((k) => one(k, { view: 'top', level: 4 }).trail.length);
  assert.ok(blue > red * 0.4 && blue < red * 0.7, `${red} og ${blue}`);
  assert.equal(JELLY.blue.strands < JELLY.lion.strands, true);
});

test('lungemanet har ingen tentakler, kronemaneten har tolv, og sjøstikkelsbær har to med sidetråder', () => {
  assert.equal(one('barrel').trail.length, 0);
  assert.equal(one('barrel', { view: 'top' }).trail.length, 0);
  const crown = one('crown');
  // Tolv tentakler og klokka kan fylles
  assert.equal(crown.cells.length, 12 + 2);
  const berry = one('gooseberry');
  assert.ok(berry.trail.length > 2 + 20);
  assert.equal(TOP_KINDS.includes('crown') || TOP_KINDS.includes('gooseberry'), false);
});

test('klokka blir smalere, og høyere i forhold til bredden, når den trekkes sammen', () => {
  for (const kind of TOP_KINDS) {
    const size = (pulse) => {
      const ring = one(kind, { pulse }).cells.at(-1)[0];
      const xs = ring.map((p) => p[0]);
      const ys = ring.map((p) => p[1]);
      return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
    };
    const [calm, tight] = [size(0), size(1)];
    assert.ok(tight[0] < calm[0] * 0.95 && tight[1] / tight[0] > (calm[1] / calm[0]) * 1.05, `${kind}: ${calm} → ${tight}`);
  }
});
