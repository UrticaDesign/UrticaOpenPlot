import { test } from 'node:test';
import assert from 'node:assert/strict';
import './tracedAll.js'; // strekene i de sporede tegningene
import { ROCK_PLATES, plateRegions } from '../core/rockPlates.js';
import * as rockArt from '../generators/rockArt.js';
import { GENERATORS } from '../generators/index.js';
import { compactPreset, expandPreset } from '../core/shareCode.js';
import { defaultParams } from '../generators/index.js';
import { runPipeline } from '../core/pipeline.js';
import { defaultGlobals } from '../core/settings.js';

// Lange linjer er standard i main: strekene telles hver for seg her
const single = { ...defaultGlobals(), penLiftMode: 'ends' };
const b = { x: 20, y: 20, w: 170, h: 257 };

test('sporet felt: alle flatene er med, lukket og innenfor tegneflaten', () => {
  const regions = plateRegions(ROCK_PLATES.tegneby, b);
  assert.equal(regions.length, ROCK_PLATES.tegneby.figs.reduce((n, f) => n + f.length, 0));
  assert.ok(regions.length >= 50 && regions.flat().length > 150);
  for (const rings of regions)
    for (const ring of rings) {
      assert.deepEqual(ring[0], ring.at(-1));
      for (const [x, y] of ring) assert.ok(x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    }
});

test('sporet felt: figurene flyttes ikke av variant, variasjon eller størrelse', () => {
  const run = (over) => runPipeline({ generator: rockArt, params: { ...defaultParams(rockArt), figure: 'tegneby', look: 'outline', detail: '1', wearPct: 0, ...over }, globals: { ...defaultGlobals(), seed: 3 } }).layers[0].polylines;
  const a = run({});
  assert.equal(a.length, plateRegions(ROCK_PLATES.tegneby, b).flat().length);
  assert.deepEqual(run({ rockVariation: 40, naturalPct: 200, sizePct: 60, count: 3, edgeMm: 1.5 }), a);
});

test('sporet felt: hakk, maling og bare hakk gir streker', () => {
  for (const look of ['peck', 'dots', 'paint', 'line']) {
    const r = runPipeline({ generator: rockArt, params: { ...defaultParams(rockArt), figure: 'tegneby', look, detail: '2' }, globals: single });
    assert.ok(r.stats.total.polylines > 150, look);
  }
});

test('nye brukere møter det sporede feltet, og gamle lenker åpner med figurene de ble laget med', () => {
  const defaults = (id) => defaultParams(GENERATORS.find((g) => g.meta.id === id));
  assert.equal(defaults('rockArt').figure, 'tegneby');
  // En lenke fra før nevner ikke motivet, fordi «farmers» var standard da.
  assert.equal(expandPreset({ g: 'rockArt', p: {}, G: {} }, defaults, {}).params.figure, 'farmers');
  assert.equal(expandPreset({ g: 'rockArt', p: { count: 14 }, G: {} }, defaults, {}).params.figure, 'farmers');
  // En ny lenke nevner alltid motivet, også når det er standard.
  for (const figure of ['tegneby', 'farmers', 'ship']) {
    const code = compactPreset({ generatorId: 'rockArt', params: { ...defaults('rockArt'), figure }, globals: {} }, defaults, {});
    assert.equal(code.p.figure, figure);
    assert.equal(expandPreset(code, defaults, {}).params.figure, figure);
  }
});

test('de sporede akantusrankene tegnes strek for strek, også speilet og som kaleidoskop', async () => {
  const { CARVING_PLATES, plateLines } = await import('../core/carvingPlates.js');
  const carving = GENERATORS.find((g) => g.meta.id === 'woodCarving');
  for (const [id, plate] of Object.entries(CARVING_PLATES)) {
    const all = plateLines(plate, b);
    const small = id.startsWith('salin'); // enkeltfigurer med få streker
    assert.ok(all.length > (small ? 60 : 400), id);
    for (const l of all) for (const [x, y] of l) assert.ok(x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h, id);
    assert.ok(plateLines(plate, b, { shortest: 0.03 }).length < all.length);
    for (const over of [{}, { mirrored: true }, { fantasy: 100 }, { detail: '1' }, { frame: false }]) {
      const r = runPipeline({ generator: carving, params: { ...defaultParams(carving), carving: id, ...over }, globals: single });
      assert.ok(r.stats.total.polylines > (small ? 10 : over.detail ? 30 : 100), `${id} ${JSON.stringify(over)} ${r.stats.total.polylines}`);
    }
  }
  // Gamle oppsett: de bygde mønstrene finnes fortsatt, og standarden er den samme
  assert.equal(defaultParams(carving).carving, 'chip');
  for (const old of ['acanthus', 'vine']) assert.ok(carving.meta.params.find((d) => d.key === 'carving').legacy.includes(old));
});

test('kornbunten er sporet, holder seg på arket, og er standard (lenker fra før får hundekjeks)', () => {
  const seeds = GENERATORS.find((g) => g.meta.id === 'seedHeads');
  assert.equal(defaultParams(seeds).species, 'sheaf');
  assert.equal(expandPreset({ g: 'seedHeads', p: {}, G: {} }, () => defaultParams(seeds), {}).params.species, 'umbel');
  for (const over of [{}, { detail: '1' }, { heightPct: 50 }, { dew: 'tips' }]) {
    const r = runPipeline({ generator: seeds, params: { ...defaultParams(seeds), species: 'sheaf', ...over }, globals: single });
    assert.ok(r.stats.total.polylines > 150, JSON.stringify(over));
    const box = r.paper.boundsMm;
    for (const l of r.layers) for (const pl of l.polylines) for (const [x, y] of pl) assert.ok(x >= box.x - 0.01 && x <= box.x + box.w + 0.01 && y >= box.y - 0.01 && y <= box.y + box.h + 0.01);
  }
});

test('kuppelnettet er sporet, holder seg på arket, og standardarten er den samme som før', () => {
  const web = GENERATORS.find((g) => g.meta.id === 'spiderWeb');
  assert.equal(defaultParams(web).species, 'cross');
  for (const over of [{}, { detail: '1' }, { count: 3 }, { dew: 'all' }, { surround: 'corner' }]) {
    const r = runPipeline({ generator: web, params: { ...defaultParams(web), species: 'dome', ...over }, globals: single });
    assert.ok(r.stats.total.polylines > 150, JSON.stringify(over));
    const box = r.paper.boundsMm;
    for (const l of r.layers) for (const pl of l.polylines) for (const [x, y] of pl) assert.ok(x >= box.x - 0.01 && x <= box.x + box.w + 0.01 && y >= box.y - 0.01 && y <= box.y + box.h + 0.01);
  }
});

test('endrede standardverdier: gamle lenker får de gamle verdiene, nye lenker de nye', async () => {
  const { OLD_DEFAULTS } = await import('../core/shareCode.js');
  const defaults = (id) => defaultParams(GENERATORS.find((g) => g.meta.id === id));
  for (const [id, old] of Object.entries(OLD_DEFAULTS)) {
    const now = defaults(id);
    const opened = expandPreset({ g: id, p: {}, G: {} }, defaults, {}).params;
    for (const [k, v] of Object.entries(old)) {
      assert.notEqual(now[k], v, `${id}.${k} er ikke endret, og skal ut av listen`);
      assert.equal(opened[k], v, `${id}.${k}`);
    }
    const code = compactPreset({ generatorId: id, params: now, globals: {} }, defaults, {});
    assert.deepEqual(expandPreset(JSON.parse(JSON.stringify(code)), defaults, {}).params, now, id);
  }
});

test('vingeribbene hos Dione er sporet: speilbilde for hele dyret, og bare streker som finnes i tegningen', () => {
  const gen = GENERATORS.find((g) => g.meta.id === 'wings');
  const run = (extra) => runPipeline({ generator: gen, params: { ...defaultParams(gen), species: 'dione', ...extra }, globals: single });
  const n = (r) => r.layers.reduce((m, l) => m + l.polylines.length, 0);
  const whole = n(run({})), side = n(run({ part: 'side' }));
  assert.ok(side > 20, `én side har ${side} streker`);
  assert.ok(whole > side * 1.6 && whole <= side * 2, `hele dyret har ${whole} streker, én side ${side}`); // streker som møtes i midten, kan bli slått sammen
  assert.equal(n(run({ part: 'side', wingVariation: 50, fantasy: 80 })), side, 'ingenting regnes ut');
});

test('bygde ranker og dyr er tatt ut av valgene, men gamle oppsett og lenker tegnes fortsatt', () => {
  const carving = GENERATORS.find((g) => g.meta.id === 'woodCarving');
  const def = carving.meta.params.find((d) => d.key === 'carving');
  for (const old of def.legacy) {
    assert.ok(!def.options.includes(old), old);
    const r = runPipeline({ generator: carving, params: { ...defaultParams(carving), carving: old }, globals: single });
    assert.ok(r.stats.total.polylines > 20, old);
    const defaults = () => defaultParams(carving);
    const code = compactPreset({ generatorId: 'woodCarving', params: { ...defaults(), carving: old }, globals: {} }, defaults, {});
    assert.equal(expandPreset(JSON.parse(JSON.stringify(code)), defaults, {}).params.carving, old);
  }
  // Ingen start og ikke standardvalget peker på et valg som er tatt ut
  assert.ok(!def.legacy.includes(def.default));
  for (const s of carving.meta.starts) assert.ok(!def.legacy.includes(s.params.carving), s.name);
});

test('valg som er tatt ut, er ikke standard, ikke i startvalgene og ikke i oppskriftene, men tegnes fortsatt', async () => {
  const { DICE_RECIPES } = await import('../core/diceRecipes.js');
  let n = 0;
  for (const gen of GENERATORS) {
    for (const def of gen.meta.params.filter((d) => d.legacy)) {
      n++;
      assert.ok(def.legacy.every((o) => !def.options.includes(o)), gen.meta.id);
      assert.ok(def.options.length > 0, gen.meta.id);
      assert.ok(!def.legacy.includes(def.default), `${gen.meta.id}: standardvalget er tatt ut`);
      for (const s of gen.meta.starts ?? []) assert.ok(!def.legacy.includes(s.params[def.key]), `${gen.meta.id}: ${s.name}`);
      assert.ok(!def.legacy.some((o) => JSON.stringify(DICE_RECIPES[gen.meta.id] ?? {}).includes(`"${o}"`)), `${gen.meta.id}: en oppskrift bruker et valg som er tatt ut`);
    }
  }
  assert.ok(n >= 4);
});

test('einstapen er sporet etter Newman, holder seg på arket, og den bygde er tatt ut av valgene', () => {
  const ferns = GENERATORS.find((g) => g.meta.id === 'ferns');
  const def = ferns.meta.params.find((d) => d.key === 'species');
  assert.ok(def.legacy.includes('bracken') && def.legacy.includes('maleFern'));
  assert.equal(def.default, 'tracedMaleFern');
  for (const id of def.options.filter((o) => o.startsWith('traced'))) {
    const r = runPipeline({ generator: ferns, params: { ...defaultParams(ferns), species: id }, globals: single });
    assert.ok(r.stats.total.polylines > 500, `${id}: ${r.stats.total.polylines}`);
  }
  const run = (over) => runPipeline({ generator: ferns, params: { ...defaultParams(ferns), species: 'tracedBracken', ...over }, globals: single });
  const full = run({});
  assert.ok(full.stats.total.polylines > 1500, String(full.stats.total.polylines));
  assert.ok(run({ tracedCoarsePct: 100 }).stats.total.polylines < full.stats.total.polylines);
  // Feltene for de bygde bladene styrer ikke den sporede tegningen
  assert.equal(run({ detail: '1', count: 9, fantasy: 80, unfold: 30 }).stats.total.polylines, full.stats.total.polylines);
  // Dreid og speilet holder tegningen seg på arket
  const turned = run({ tracedTurnDeg: 40, tracedMirror: true });
  const box = turned.paper.boundsMm;
  for (const l of turned.layers) for (const pl of l.polylines) for (const [x, y] of pl) assert.ok(x >= box.x - 0.01 && x <= box.x + box.w + 0.01 && y >= box.y - 0.01 && y <= box.y + box.h + 0.01);
  assert.ok(runPipeline({ generator: ferns, params: { ...defaultParams(ferns), species: 'bracken' }, globals: single }).stats.total.polylines > 50);
});
