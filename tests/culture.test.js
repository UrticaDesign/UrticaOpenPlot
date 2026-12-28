// «Kulturmønstre»: helleristninger, mynter og treskjæring. Alle typene kan tegnes, holder seg på arket og er lik hver gang,
// slyngen går annenhver over og under, og foto i skrått lys blir én strek per fure.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COIN_KINDS } from '../core/coinMotifs.js';
import { cultureDemo } from '../core/cultureDemo.js';
import { heightFromLight, lightAxis } from '../core/culturePhoto.js';
import { insideRings } from '../core/fillEngine.js';
import { runPipeline } from '../core/pipeline.js';
import { createRng } from '../core/prng.js';
import { ROCK_FIGURES, rockFigure } from '../core/rockArt.js';
import { scatter } from '../core/scatter.js';
import { defaultGlobals } from '../core/settings.js';
import { formField, formRegions } from '../core/strokeForm.js';
import { weave } from '../core/weave.js';
import { COIN_FANTASIES } from '../generators/coins.js';
import { defaultParams, getGenerator } from '../generators/index.js';
import { MOTIF_EXAMPLES } from '../generators/credits.js';
import { ROCK_FANTASIES } from '../generators/rockArt.js';
import { CARVINGS, CARVING_FANTASIES } from '../generators/woodCarving.js';

const draw = (id, params = {}, image = null) => runPipeline({ generator: getGenerator(id), params: { ...defaultParams(getGenerator(id)), ...params }, globals: defaultGlobals(), inputs: { image } });
const named = (r, name) => r.layers.filter((l) => l.name === name).flatMap((l) => l.polylines);
const lines = (r) => r.layers.flatMap((l) => l.polylines);
const long = (pl) => pl.reduce((m, q, i) => (i ? m + Math.hypot(q[0] - pl[i - 1][0], q[1] - pl[i - 1][1]) : 0), 0);
const total = (list) => list.reduce((s, pl) => s + long(pl), 0);

function onSheet(r, what) {
  const all = lines(r);
  assert.ok(all.length > 0 && total(all) > 100, what);
  for (const pl of all) for (const [x, y] of pl) assert.ok(Number.isFinite(x) && Number.isFinite(y) && x > 9.9 && y > 9.9 && x < 200.1 && y < 287.1, `${what}: ${x},${y}`);
}

test('hvert motiv på berget kan tegnes alene, og to varianter er ulike', () => {
  for (const figure of ROCK_FIGURES) {
    onSheet(draw('rockArt', { figure, count: 1, detail: '1' }), figure);
    const one = (seed) => JSON.stringify(rockFigure(figure, { rng: createRng(seed), natural: 1 }));
    assert.notEqual(one(1), one(2), figure);
    assert.equal(one(1), one(1), figure);
  }
});

test('figurene på berget berører ikke hverandre, og ligger utenfor fotoet', () => {
  const rng = createRng(4);
  const things = Array.from({ length: 25 }, () => ({ size: rng.range(5, 20), pts: [[-0.8, 0, 0.3], [0, 0, 0.5], [0.8, 0, 0.3]] }));
  const box = { x: 0, y: 0, w: 200, h: 200 };
  const avoid = { x: 70, y: 70, w: 60, h: 60 };
  const spots = scatter(box, things, { rng, gap: 2, avoid });
  const all = spots.flatMap((s, i) => (s ? things[i].pts.map(([u, , r]) => ({ i, x: s.x + (s.flip ? -u : u) * Math.cos(s.turn) * s.k, y: s.y + (s.flip ? -u : u) * Math.sin(s.turn) * s.k, r: r * s.k })) : []));
  assert.ok(new Set(all.map((q) => q.i)).size > 12);
  for (const a of all) {
    assert.ok(a.x + a.r <= avoid.x || a.x - a.r >= avoid.x + avoid.w || a.y + a.r <= avoid.y || a.y - a.r >= avoid.y + avoid.h);
    for (const c of all) if (a.i < c.i) assert.ok(Math.hypot(a.x - c.x, a.y - c.y) > a.r + c.r + 1.99);
  }
});

test('hakkene ligger inne i figurene, og utseendene er ulike', () => {
  const figure = { figure: 'whale', count: 1, wearPct: 0, edgeMm: 0 };
  const r = draw('rockArt', figure);
  const rings = named(r, 'Figurer');
  const pecks = named(r, 'Hakk');
  assert.ok(pecks.length > 300);
  assert.ok(pecks.filter((pl) => pl.every(([x, y]) => insideRings(rings, x, y))).length > pecks.length * 0.99);
  const seen = ['peck', 'dots', 'outline', 'line', 'paint'].map((look) => JSON.stringify(lines(draw('rockArt', { ...figure, look }))));
  assert.equal(new Set(seen).size, 5);
});

test('alle typer mynter, bord og delinger holder seg på arket', () => {
  for (const coin of COIN_KINDS) onSheet(draw('coins', { coin }), coin);
  for (const border of ['pearls', 'twist', 'stamps', 'none']) onSheet(draw('coins', { border }), border);
  const whole = total(lines(draw('coins', { coin: 'cross' })));
  const [half, quarter] = ['half', 'quarter'].map((cut) => total(lines(draw('coins', { coin: 'cross', cut }))));
  assert.ok(half < whole * 0.75 && quarter < half * 0.75);
});

test('teksten på mynten er brukerens egen, og en lang tekst får plass', () => {
  assert.equal(named(draw('coins', { legend: '' }), 'Tekst').length, 0);
  const short = named(draw('coins', { legend: 'ABC' }), 'Tekst');
  assert.ok(short.length > 2);
  const text = named(draw('coins', { legend: 'EN VELDIG LANG TEKST SOM SKAL GÅ HELE VEIEN RUNDT MYNTEN' }), 'Tekst');
  assert.ok(text.length > short.length * 5);
});

test('alle slags skjæring kan tegnes på hvert nivå, og nivåene gir flere streker', () => {
  for (const carving of CARVINGS) {
    const amounts = ['1', '2', '3', '4'].map((detail) => {
      const r = draw('woodCarving', { carving, detail });
      onSheet(r, `${carving} ${detail}`);
      return total(lines(r));
    });
    assert.ok(amounts[0] < amounts[1] + 1 && amounts[2] < amounts[3], `${carving}: ${amounts.map(Math.round)}`);
  }
  for (const shape of ['long', 'round']) onSheet(draw('woodCarving', { shape }), shape);
});

test('fantasien endrer tegningen, og holder den på arket', () => {
  for (const [id, forms] of [['rockArt', ROCK_FANTASIES], ['coins', COIN_FANTASIES], ['woodCarving', CARVING_FANTASIES]]) {
    // Det sporede feltet på Tegneby har ingen fantasi, så helleristningene prøves med de bygde figurene.
    const built = id === 'rockArt' ? { figure: 'farmers' } : {};
    const plain = JSON.stringify(lines(draw(id, built)));
    const seen = forms.map((fantasyForm) => {
      const r = draw(id, { ...built, fantasy: 100, fantasyForm });
      onSheet(r, `${id} ${fantasyForm}`);
      return JSON.stringify(lines(r));
    });
    assert.equal(new Set([plain, ...seen]).size, forms.length + 1, id);
  }
});

test('et bånd i slyng går annenhver gang over og under', () => {
  const n = 240;
  const knot = Array.from({ length: n + 1 }, (_, i) => {
    const t = ((i % n) / n) * Math.PI * 2;
    return [16 * (Math.sin(t) + 2 * Math.sin(2 * t)), 16 * (Math.cos(t) - 2 * Math.cos(2 * t))];
  });
  const got = weave([{ pts: knot, width: () => 3, middle: true }]);
  // Tre kryss: midtlinjen er delt mellom kryssene, og brytes de tre stedene båndet går under
  const ends = got.middles.filter((pl) => pl.length > 1);
  assert.ok(ends.length >= 6 && ends.length <= 10, String(ends.length));
  const gaps = total([knot]) - total(got.middles);
  assert.ok(gaps > 3 * 5 && gaps < 3 * 9, String(gaps));
});

test('strøk som møtes, blir én form uten streker inni', () => {
  const regions = formRegions(formField([{ r: 3, pts: [[0, 0], [30, 0]] }, { r: 3, pts: [[15, -15], [15, 15]] }], { cell: 0.3 }));
  assert.equal(regions.length, 1);
  assert.equal(regions[0].length, 1);
});

test('skrått lys: en fure får tilbake formen, uansett hvilken vei lyset kommer', () => {
  const [W, H] = [120, 120];
  for (const deg of [0, 45, 90, 315]) {
    const a = (deg * Math.PI) / 180;
    const [lx, ly] = [Math.sin(a), -Math.cos(a)];
    // En ringformet fure, belyst fra vinkelen deg
    const deep = (x, y) => -4 * Math.exp(-(((Math.hypot(x - 60, y - 60) - 32) / 4) ** 2));
    const lum = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) lum[y * W + x] = 0.5 - 0.2 * ((deep(x + 1, y) - deep(x - 1, y)) * lx + (deep(x, y + 1) - deep(x, y - 1)) * ly);
    const h = heightFromLight(lum, W, H, lightAxis(lum, W, H), 22);
    // Midt i furen er lavere enn på begge sider, langs lyset
    const at = (d) => h[Math.round(60 + ly * d) * W + Math.round(60 + lx * d)];
    assert.ok(Math.abs(at(32) - Math.min(at(20), at(44))) > 0.15, `${deg}: ${at(20)} ${at(32)} ${at(44)}`);
  }
});

test('foto: ristningen blir én strek per fure, og de malte figurene blir flater', () => {
  const ship = cultureDemo('carvedShip');
  const r = draw('rockArt', { source: 'photo' }, ship);
  const place = r.layers[0].photo.place;
  const px = (q) => [((q[0] - place.x) / place.w) * ship.width, ((q[1] - place.y) / place.h) * ship.height];
  const truth = ship.truth.lines.flatMap((l) => l);
  const found = lines(r).filter((l) => long(l) > 4);
  const near = found.flatMap((l) => l.map(px)).map(([x, y]) => Math.min(...truth.map(([u, v]) => Math.hypot(x - u, y - v))));
  assert.ok(near.filter((d) => d < 14).length > near.length * 0.85, `${near.filter((d) => d < 14).length} av ${near.length}`);
  assert.equal(r.layers[0].photo.culture, 'carving');

  const elk = draw('rockArt', { source: 'photo', photoIs: 'paint', rockFill: 'parallel' }, cultureDemo('paintedElk'));
  assert.equal(elk.layers[0].photo.areas, true);
  assert.ok(elk.layers[0].photo.veins >= 2 && elk.layers[0].photo.veins <= 5);
  assert.ok(named(elk, 'Fyll').length > 100);
});

test('foto av mynt og utskjæring gir omriss av de hevede formene', () => {
  const coin = draw('coins', { source: 'photo' }, cultureDemo('shipCoin'));
  // 48 perler og et skip
  assert.ok(coin.layers[0].photo.veins > 35 && coin.layers[0].photo.veins < 60, String(coin.layers[0].photo.veins));
  const wood = draw('woodCarving', { source: 'photo', shade: 'form' }, cultureDemo('carvedVine'));
  assert.ok(wood.layers[0].photo.veins >= 3 && wood.layers[0].photo.veins < 12);
  assert.ok(named(wood, 'Lys og skygge').length > 50);
});

test('hvert motiv har minst ett navngitt sted eller funn med lenke, og ingen eksempler viser til motiver som ikke finnes', () => {
  for (const [id, kinds] of [['rockArt', ROCK_FIGURES], ['coins', COIN_KINDS]]) {
    const shown = new Set(MOTIF_EXAMPLES[id].flatMap(([, url, motifs]) => (assert.match(url, /^https:/), motifs)));
    assert.deepEqual([...shown].sort(), [...kinds].sort(), id);
  }
});
