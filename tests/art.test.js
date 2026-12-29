// «Kulturmønstre»: statuer, malerier og gitterverk. Alle typene kan tegnes på hvert nivå, holder seg på arket og er lik
// hver gang, fantasien endrer dem, hver farge får sitt lag, og testbildene leses riktig.
import { test } from 'node:test';
import './tracedAll.js';
import assert from 'node:assert/strict';
import { meetEnds } from '../core/meetEnds.js';
import { realStatue, REAL_STATUES } from '../core/realStatues.js';
import { artDemo } from '../core/artDemo.js';
import { runPipeline } from '../core/pipeline.js';
import { defaultGlobals } from '../core/settings.js';
import { defaultParams, getGenerator } from '../generators/index.js';
import { LATTICE_FANTASIES } from '../generators/latticework.js';
import { PAINTING_FANTASIES } from '../generators/paintings.js';

const draw = (id, params = {}, image = null) => runPipeline({ generator: getGenerator(id), params: { ...defaultParams(getGenerator(id)), ...params }, globals: defaultGlobals(), inputs: { image } });
const options = (id, key) => getGenerator(id).meta.params.find((f) => f.key === key).options;
const lines = (r) => r.layers.flatMap((l) => l.polylines);
const named = (r, name) => r.layers.filter((l) => l.name === name).flatMap((l) => l.polylines);
const long = (pl) => pl.reduce((m, q, i) => (i ? m + Math.hypot(q[0] - pl[i - 1][0], q[1] - pl[i - 1][1]) : 0), 0);
const total = (list) => list.reduce((s, pl) => s + long(pl), 0);

function onSheet(r, what) {
  const all = lines(r);
  assert.ok(all.length > 0 && total(all) > 100, what);
  for (const pl of all) for (const [x, y] of pl) assert.ok(Number.isFinite(x) && Number.isFinite(y) && x > 9.9 && y > 9.9 && x < 200.1 && y < 287.1, `${what}: ${x},${y}`);
}

for (const [id, key, seed] of [['statues', 'statue', 'statueVariation'], ['paintings', 'painting', 'paintingVariation'], ['latticework', 'lattice', 'latticeVariation']]) {
  test(`${id}: hver type kan tegnes, er lik hver gang, og variantene er ulike`, () => {
    for (const kind of options(id, key)) {
      const one = (v) => {
        const r = draw(id, { [key]: kind, [seed]: v, detail: '2' });
        onSheet(r, `${kind} ${v}`);
        return JSON.stringify(lines(r));
      };
      const first = one(1);
      assert.equal(first, one(1), kind);
      // Statuene er ekte skulpturer: bare rekkefølgen på «Alle på samme ark» kan varieres
      if (id !== 'statues' || kind === 'all') assert.notEqual(first, one(2), kind);
    }
  });

  test(`${id}: høyere nivå gir mer å tegne`, () => {
    const amounts = ['1', '2', '3', '4'].map((detail) => total(lines(draw(id, { detail }))));
    for (let i = 1; i < 4; i++) assert.ok(amounts[i] >= amounts[i - 1] * 0.98, amounts.map(Math.round).join(' '));
    assert.ok(amounts[3] > amounts[0] * 1.1, amounts.map(Math.round).join(' '));
  });
}

test('fantasien endrer tegningen, og holder den på arket', () => {
  for (const [id, forms] of [['paintings', PAINTING_FANTASIES], ['latticework', LATTICE_FANTASIES]]) {
    const seen = forms.map((fantasyForm) => {
      const r = draw(id, { fantasy: 100, fantasyForm });
      onSheet(r, `${id} ${fantasyForm}`);
      return JSON.stringify(lines(r));
    });
    assert.equal(new Set([JSON.stringify(lines(draw(id))), ...seen]).size, forms.length + 1, id);
  }
});

test('statuene er ekte skulpturer: speilvending flytter strekene, og gamle valg tegnes fortsatt', () => {
  // Speilvendt er det de samme strekene, like lange, men på andre steder
  const [as, turned] = [draw('statues', { statue: 'horse' }), draw('statues', { statue: 'horse', mirror: true })].map((r) => named(r, 'Trekk'));
  assert.notEqual(JSON.stringify(as), JSON.stringify(turned));
  assert.ok(Math.abs(total(as) - total(turned)) < total(as) * 0.02);
  for (const statue of ['woman', 'figure', 'cat', 'owl', 'urn', 'knot']) onSheet(draw('statues', { statue }), statue);
});

test('malerier: antall farger gir like mange lag, og papiret kan være den lyseste', () => {
  const colours = (r) => r.layers.filter((l) => /^Farge \d/.test(l.name) && l.polylines.length).length;
  for (const colorCount of [2, 3, 5]) assert.equal(colours(draw('paintings', { painting: 'still', colorCount, paperTone: false })), colorCount);
  assert.equal(colours(draw('paintings', { painting: 'still', colorCount: 4, paperTone: true })), 3);
});

test('gitterverk: fyll legges i laget til hver glassfarge', () => {
  const colours = (r) => r.layers.filter((l) => /^Farge \d/.test(l.name) && l.polylines.length).length;
  for (const lattice of ['diamond', 'rose', 'star']) {
    assert.equal(colours(draw('latticework', { lattice, latticeFill: 'parallel', glassColors: 4, clearPct: 0 })), 4, lattice);
    assert.equal(colours(draw('latticework', { lattice })), 0, lattice);
  }
});

test('foto: testbildene blir streker, farger og glassfelt', () => {
  const horse = draw('statues', { source: 'photo' }, artDemo('stoneHead'));
  onSheet(horse, 'hode');
  assert.equal(horse.layers[0].photo.culture, 'statue');
  assert.ok(total(named(horse, 'Omriss')) > 100);
  const still = draw('paintings', { source: 'photo' }, artDemo('paintedStill'));
  onSheet(still, 'stilleben');
  assert.equal(still.layers[0].photo.veins, 4);
  assert.equal(still.layers[0].photo.colours.length, 4);
  const glass = draw('latticework', { source: 'photo', latticeFill: 'parallel' }, artDemo('leadedWindow'));
  onSheet(glass, 'vindu');
  assert.equal(glass.layers[0].photo.culture, 'lattice');
  assert.equal(glass.layers.filter((l) => /^Farge \d/.test(l.name) && l.polylines.length).length, 3);
});

test('foto: halvt foto og foto med fortsettelse tegnes i alle tre', () => {
  for (const [id, demo] of [['statues', 'stoneHead'], ['paintings', 'paintedStill'], ['latticework', 'leadedWindow']]) for (const fiction of ['split', 'grow']) {
    const r = draw(id, { source: 'photo', fiction, photoPct: 50 }, artDemo(demo));
    onSheet(r, `${id} ${fiction}`);
    assert.ok(named(r, 'Fiktiv del').length > 0, `${id} ${fiction}`);
  }
});

test('statuene: strekender møter en annen ende eller en strek, uten små glipper', () => {
  // En ende like ved en strek trekkes helt bort til den, og to ender som peker mot hverandre, møtes
  const got = meetEnds([[[0, 0], [10, 0]], [[10.8, 0], [20, 0]], [[5, 0.9], [5, 8]], [[40, 40], [50, 40]]], 1.5);
  assert.deepEqual(got.lines[0].at(-1), [10.8, 0]);
  assert.deepEqual(got.lines[2][0], [5, 0]);
  assert.equal(got.loose, 5);
  // Hullene lukkes når statuen tegnes: nesten ingen små hull står igjen (en ende kan møte seg selv), og valget «ingen hull lukkes» lar strekene stå
  for (const id of REAL_STATUES) {
    const s = realStatue(id);
    const closed = meetEnds(s.lines, 0.01, s.rim, 0.0002).lines;
    assert.ok(meetEnds(closed, 0.006, s.rim, 0.0002).met <= 2, id);
  }
  const ends = (o) => total(named(draw('statues', { shade: 'none', ...o }), 'Trekk'));
  assert.ok(ends({ gapClose: 'nearest' }) > ends({ gapClose: 'off' }));
  assert.ok(ends({ gapClose: 'direction', gapMm: 4 }) > ends({ gapClose: 'off' }));
  assert.ok(ends({ looseEnds: 'drop' }) < ends({}));
});

test('statuene: utsnitt holder seg i ruten, og eget lys flytter skyggen', () => {
  onSheet(draw('statues', { zoomPct: 300, focusX: 40, focusY: 22 }), 'utsnitt');
  const middle = (lightDeg) => {
    const cuts = draw('statues', { statue: 'head', ownLight: true, lightDeg, ownLightPct: 200 }).layers.filter((l) => l.name.startsWith('Strekretning')).flatMap((l) => l.polylines);
    return cuts.reduce((sum, pl) => sum + long(pl) * (pl[0][0] + pl.at(-1)[0]) / 2, 0) / total(cuts);
  };
  // Lys fra høyre legger skyggen til venstre
  assert.ok(middle(90) < middle(270) - 1, `${middle(90)} ${middle(270)}`);
});
