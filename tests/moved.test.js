// tests/moved.test.js
// Tegningene fra gamle bøker ligger i UrticaOpenDrawing. Lenker og oppsett fra før skal sendes videre dit (core/moved.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DRAWING_URL, drawingLink, isMoved, splitMoved } from '../core/moved.js';
import { decodeCode, expandPreset } from '../core/shareCode.js';
import { cleanSetup } from '../core/safePreset.js';
import { defaultGlobals } from '../core/settings.js';
import { defaultParams, GENERATORS, getGenerator } from '../generators/index.js';
import { VARIANTS } from '../core/variants.js';

const defaults = (id) => (getGenerator(id).meta.id === id ? defaultParams(getGenerator(id)) : {});
const layer = (generatorId, params = {}) => ({ generatorId, params: { ...defaults(generatorId), ...params } });
const open = (g, p = {}) => splitMoved(expandPreset({ f: 1, g, p, G: {} }, defaults, defaultGlobals()));

test('det som er flyttet, kan ikke velges her lenger', () => {
  for (const { meta } of GENERATORS) for (const def of meta.params) {
    for (const value of def.type === 'select' ? def.options : []) assert.ok(!isMoved({ generatorId: meta.id, params: { ...defaults(meta.id), source: 'drawn', [def.key]: value } }), `${meta.id}.${def.key}: ${value}`);
  }
  for (const id of ['birds', 'mammals', 'insects', 'nettles', 'wildPlants', 'seaLife', 'oldPlates', 'jellyfish']) {
    assert.ok(!GENERATORS.some((g) => g.meta.id === id) && !(id in VARIANTS), id);
    assert.ok(isMoved({ generatorId: id }), id);
  }
  // Bare statuene har egne mapper med streker igjen
  assert.ok(!fs.existsSync('assets/plates'));
  assert.deepEqual(fs.readdirSync('core', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort(), ['statueData', 'statues']);
});

test('gamle lenker: tegninger som er flyttet, kjennes igjen, og det andre åpnes som før', () => {
  for (const [g, p] of [['birds'], ['nettles', { species: 'urensFuchs' }], ['leafVeins'], ['leafVeins', { species: 'tracedOak' }], ['ferns', { species: 'tracedBracken' }], ['shells', { species: 'tracedMixed' }], ['seedHeads', { species: 'sheaf' }], ['wings', { species: 'dione' }], ['rockArt', { figure: 'tegneby' }], ['woodCarving', { carving: 'salin607' }], ['skeletons', { look: 'plate' }], ['skeletons', { look: 'built', species: 'lynx' }]]) {
    const { moved, rest } = open(g, p);
    assert.ok(moved && !rest, `${g} ${JSON.stringify(p)}`);
  }
  for (const [g, p] of [['schotter'], ['leafVeins', { species: 'birch' }], ['ferns'], ['shells'], ['seedHeads'], ['rockArt'], ['woodCarving'], ['wings'], ['spiderWeb'], ['skeletons', { species: 'cat' }], ['skeletons', { source: 'photo', look: 'plate' }], ['shells', { source: 'photo', species: 'tracedSnail' }]]) {
    assert.equal(open(g, p).moved, null, `${g} ${JSON.stringify(p)}`);
  }
});

test('flere lag: bare det som er flyttet, tas ut, og en plakat følger med tegningen sin', () => {
  const preset = (...stack) => ({ generatorId: stack[0].generatorId, params: stack[0].params, globals: { seed: 7 }, stack });
  const mixed = splitMoved(preset(layer('birds', { species: 'wren' }), layer('schotter'), layer('joyPlot')));
  assert.deepEqual([mixed.moved.generatorId, mixed.moved.params, mixed.moved.stack], ['birds', { species: 'wren' }, undefined]);
  assert.deepEqual([mixed.rest.generatorId, mixed.rest.stack.map((e) => e.generatorId), mixed.rest.globals.seed], ['schotter', ['schotter', 'joyPlot'], 7]);
  assert.equal(cleanSetup(mixed.rest, getGenerator).stack.length, 2);
  const poster = splitMoved(preset(layer('birds'), layer('poster')));
  assert.ok(!poster.rest && poster.moved.stack.length === 2);
  assert.equal(splitMoved(preset(layer('poster'), layer('schotter'))).moved, null);
  assert.equal(splitMoved(null).moved, null);
});

test('lenken til UrticaOpenDrawing har alle innstillingene', async () => {
  const params = { ...defaults('shells'), species: 'tracedWhelk', traceJoin: 40, traceDark: 60 };
  const link = await drawingLink({ generatorId: 'shells', params, globals: { ...defaultGlobals(), seed: 42 } }, defaultGlobals());
  assert.ok(link.startsWith(`${DRAWING_URL}#k=`));
  const code = await decodeCode(link);
  assert.equal(code.g, 'shells');
  assert.deepEqual(code.p, params);
  assert.equal(code.G.seed, 42);
});
