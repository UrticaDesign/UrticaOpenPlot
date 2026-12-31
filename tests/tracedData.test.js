// tests/tracedData.test.js
// Strekene i de store tegningene (statuene) hentes først når de velges, så et første besøk ikke må vente på alle motivene.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { defaultParams, getGenerator } from '../generators/index.js';
import { defaultGlobals } from '../core/settings.js';
import { runPipeline } from '../core/pipeline.js';
import { loadTraced, MissingTraced, tracedData, withTraced } from '../core/tracedData.js';

const statues = getGenerator('statues'), poster = getGenerator('poster');
const G = defaultGlobals();
const count = (r) => r.layers.reduce((n, l) => n + l.polylines.length, 0);
const missing = (id) => assert.throws(() => tracedData('statues', id), MissingTraced, `${id} er alt hentet`);
const params = (statue) => ({ ...defaultParams(statues), statue });
const run = (generator, p, globals = G, more = {}) =>
  withTraced(more.stack ?? [{ generator, params: p }], globals, () => runPipeline({ generator, params: p, globals, getGenerator, ...more }));

test('ingen motiver hentes ved start, og bare det som velges, hentes', async () => {
  assert.throws(() => runPipeline({ generator: statues, params: params('rhino'), globals: G }), MissingTraced);
  assert.ok(count(await run(statues, params('rhino'))) > 10);
  missing('thinker');
});

test('et motiv i et lag og i et design på en plakat hentes også', async () => {
  const stack = [{ generator: statues, params: params('rhino') }, { generator: statues, params: params('thinker') }];
  assert.ok(count(await run(statues, stack[0].params, G, { stack })) > 10);
  tracedData('statues', 'thinker');
  missing('sinnataggen');
  const inputs = { designData: { id: 'd1', kind: 'setup', preset: { generatorId: 'statues', params: params('sinnataggen'), globals: G } } };
  assert.ok(count(await run(poster, defaultParams(poster), G, { inputs })) > 10);
  tracedData('statues', 'sinnataggen');
});

test('ukjente navn fra en lenke eller fil hentes aldri som en adresse', async () => {
  for (const id of ['../worker', 'https://eksempel.test/x', '', 'a/b']) await assert.rejects(loadTraced('statues', id));
  for (const folder of ['..', 'constructor', '__proto__', 'i18n']) await assert.rejects(loadTraced(folder, 'nb'));
});

test('filene lagres for bruk uten nett, utenom dem som må være med ved start', () => {
  const sw = fs.readFileSync('sw.js', 'utf8');
  const files = JSON.parse(sw.match(/const FILES = (\[[\s\S]*?\]);/)[1]);
  const traced = JSON.parse(sw.match(/const TRACED = (\{[\s\S]*?\});/)[1]);
  const want = fs.readdirSync('core/statues').map((f) => `core/statues/${f}`);
  assert.deepEqual(Object.keys(traced).sort(), want.sort());
  for (const f of want) assert.ok(!files.includes(f), `${f} hentes ved start`);
});
