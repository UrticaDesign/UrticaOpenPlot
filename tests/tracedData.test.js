// tests/tracedData.test.js
// Strekene i de sporede tegningene hentes først når de velges, så et første besøk ikke må vente på alle motivene.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { defaultParams, GENERATORS, getGenerator } from '../generators/index.js';
import { defaultGlobals } from '../core/settings.js';
import { runPipeline } from '../core/pipeline.js';
import { hasWhole, platePartsOf } from '../core/skeletonPlates.js';
import { loadTraced, MissingTraced, tracedData, tracedFile, withTraced } from '../core/tracedData.js';

const birds = getGenerator('birds'), plates = getGenerator('oldPlates'), poster = getGenerator('poster');
const G = defaultGlobals();
const count = (r) => r.layers.reduce((n, l) => n + l.polylines.length, 0);
const missing = (folder, id) => assert.throws(() => tracedData(folder, id), MissingTraced, `${folder}/${id} er alt hentet`);
const run = (generator, params, globals = G, more = {}) =>
  withTraced(more.stack ?? [{ generator, params }], globals, () => runPipeline({ generator, params, globals, getGenerator, ...more }));

test('ingen motiver hentes ved start, og bare det som velges, hentes', async () => {
  const p = { ...defaultParams(birds), species: 'tufted' };
  assert.throws(() => runPipeline({ generator: birds, params: p, globals: G }), MissingTraced);
  assert.ok(count(await run(birds, p)) > 1000);
  missing('birds', 'raven');
  missing('plates', 'anarhichas');
});

test('et motiv i et lag, i en serie og i et design på en plakat hentes også', async () => {
  const stack = [{ generator: birds, params: defaultParams(birds) }, { generator: plates, params: { ...defaultParams(plates), motif: 'rayCook' } }];
  assert.ok(count(await run(birds, stack[0].params, G, { stack })) > 1000);
  tracedData('plates', 'rayCook');

  missing('birds', 'wren');
  const preset = { generatorId: 'birds', params: { ...defaultParams(birds), species: 'wren' }, globals: G };
  const inputs = { designData: { id: 'd1', kind: 'setup', preset } };
  assert.ok(count(await run(poster, defaultParams(poster), G, { inputs })) > 1000);
  tracedData('birds', 'wren');

  missing('plates', 'raySandeel');
  const few = { ...G, series: 'variant', multiUpCols: 2, multiUpRows: 1 };
  assert.ok(count(await run(plates, { ...defaultParams(plates), motif: 'rayShanny' }, few)) > 100);
});

test('ukjente navn fra en lenke eller fil hentes aldri som en adresse', async () => {
  for (const id of ['../worker', 'https://eksempel.test/x', '', 'a/b']) await assert.rejects(loadTraced('birds', id));
  for (const folder of ['..', 'constructor', '__proto__', 'i18n']) await assert.rejects(loadTraced(folder, 'nb'));
  assert.ok(count(await run(birds, { ...defaultParams(birds), species: '../../worker' })) > 1000); // blir toppanda
});

test('hvert motiv har sin fil, og filene lagres for bruk uten nett, utenom dem som må være med ved start', () => {
  const sw = fs.readFileSync('sw.js', 'utf8');
  const files = JSON.parse(sw.match(/const FILES = (\[[\s\S]*?\]);/)[1]);
  const traced = JSON.parse(sw.match(/const TRACED = (\{[\s\S]*?\});/)[1]);
  const wanted = new Map(); // to verktøy kan dele mappe
  for (const { meta } of GENERATORS.filter((g) => g.meta.traced)) {
    const { folder, key } = meta.traced;
    const d = meta.params.find((q) => q.key === key);
    // Valg som bare finnes i eldre oppsett (legacy), har også en fil
    const ids = [...d.options, ...(d.legacy ?? [])].map((id) => tracedFile(meta.traced, id)).filter(Boolean);
    wanted.set(folder, [...new Set([...(wanted.get(folder) ?? []), ...ids])]);
  }
  assert.ok(wanted.size >= 4);
  for (const [folder, ids] of wanted) {
    const want = ids.map((id) => `core/${folder}/${id}.js`).sort();
    assert.deepEqual(fs.readdirSync(`core/${folder}`).map((f) => `core/${folder}/${f}`).sort(), want, folder);
    for (const f of want) {
      assert.ok(traced[f], `${f} mangler i sw.js`);
      assert.ok(!files.includes(f), `${f} hentes ved start`);
    }
  }
});

test('planter og blader hentes på samme måte, og et utregnet blad eller et foto trenger ingen fil', async () => {
  const leaves = getGenerator('leafVeins'), nettles = getGenerator('nettles');
  missing('leafPlates', 'birch');
  assert.ok(count(await run(leaves, { ...defaultParams(leaves), species: 'birch' })) > 10);
  missing('leafPlates', 'birch');
  assert.ok(count(await run(leaves, defaultParams(leaves))) > 10);
  missing('leafPlates', 'oak');
  assert.ok(count(await run(nettles, defaultParams(nettles))) > 10); // strekene henger sammen i få, lange linjer
  missing('plantPlates', 'hairs');
});

test('skjeletter: en art og «ulike arter» henter bare plansjene de tegner, og delene som står i koden stemmer med dataene', async () => {
  const g = getGenerator('skeletons');
  missing('skeletonPlates', 'frog');
  assert.ok(count(await run(g, { ...defaultParams(g), species: 'frog' })) > 20);
  assert.ok(tracedData('skeletonPlates', 'frog'));
  missing('skeletonPlates', 'cobra');
  assert.ok(count(await run(g, { ...defaultParams(g), species: 'mixed', count: 4 })) > 40);
  for (const f of fs.readdirSync('core/skeletonPlates')) {
    const kind = f.replace('.js', '');
    const plate = await loadTraced('skeletonPlates', kind);
    assert.deepEqual([...platePartsOf(kind)].sort(), Object.keys(plate.cut ?? plate.parts).sort(), kind);
    assert.equal(hasWhole(kind), !!plate.whole, kind);
  }
});

test('ingen kode laster motivene ved start med en vanlig import', () => {
  const folders = GENERATORS.filter((g) => g.meta.traced).map((g) => g.meta.traced.folder);
  const from = new RegExp(`from ['"][^'"]*/(${folders.join('|')})/`);
  for (const d of ['core', 'generators']) for (const f of fs.readdirSync(d)) if (f.endsWith('.js')) assert.ok(!from.test(fs.readFileSync(`${d}/${f}`, 'utf8')), `${d}/${f}`);
});
