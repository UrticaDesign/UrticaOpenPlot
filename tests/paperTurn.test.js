// tests/paperTurn.test.js – «Snu papiret etter tegningen»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './tracedAll.js'; // strekene i de sporede tegningene
import { paperTurn, turnSettingsOf } from '../core/paperTurn.js';
import { runPipeline } from '../core/pipeline.js';
import { cleanSetup } from '../core/safePreset.js';
import { compactPreset, expandPreset } from '../core/shareCode.js';
import { defaultGlobals } from '../core/settings.js';
import { defaultParams, getGenerator } from '../generators/index.js';

const run = (id, params = {}, globals = {}) => {
  const generator = getGenerator(id);
  const g = { ...defaultGlobals(), ...globals };
  return [runPipeline({ generator, params: { ...defaultParams(generator), ...params }, globals: g, getGenerator }), g];
};
const turn = (...a) => paperTurn(...run(...a));

test('et bredt skjelett får liggende ark, blir større der og blir liggende', () => {
  assert.equal(turn('skeletons'), 'landscape');
  assert.equal(turn('skeletons', {}, { orientation: 'landscape' }), null);
  const width = (o) => { const e = run('skeletons', {}, { orientation: o })[0].fit.extents[0]; return e.x1 - e.x0; };
  assert.ok(width('landscape') > width('portrait') * 1.3);
});

test('dreies skjelettet på høykant, får det stående ark', () => {
  assert.equal(turn('skeletons', { turnDeg: 90 }), null);
  assert.equal(turn('skeletons', { turnDeg: 90 }, { orientation: 'landscape' }), 'portrait');
});

test('mønstre som fyller arket, snur det ikke noen av veiene', () => {
  for (const id of ['flowField', 'truchet', 'landscape'])
    for (const orientation of ['portrait', 'landscape']) assert.equal(turn(id, {}, { orientation }), null, `${id} ${orientation}`);
});

test('former, symmetri, kopier, utstilling, viskede linjer, flyttede noder og felt med eget fyll lar papiret ligge', () => {
  for (const g of [{ shapeType: 'circle' }, { symMode: 'mirrorX' }, { multiUpCols: 2 }, { exhibitLayout: 'optical' }, { eraseMarks: [[50, 50, 3]] }, { lineEdits: [{ k: 'del', n: 0, l: 0, p: [50, 50] }] }, { areaFills: [{ key: 'all', x: 50, y: 50, off: true }] }])
    assert.equal(paperTurn(run('skeletons')[0], { ...defaultGlobals(), ...g }), null, JSON.stringify(g));
});

test('en ellipse følger arket, så skjelettet i den får liggende ark. En sirkel gjør det ikke', () => {
  assert.equal(turn('skeletons', {}, { shapeType: 'ellipse' }), 'landscape');
  assert.equal(turn('skeletons', {}, { shapeType: 'ellipse', orientation: 'landscape' }), null);
  assert.equal(turn('skeletons', {}, { shapeType: 'circle' }), null);
});

test('eldre oppsett og lenker åpnes med samme retning som før', () => {
  assert.deepEqual(turnSettingsOf({ orientation: 'portrait' }), { autoPaper: false, paperTurnWait: true });
  assert.deepEqual(turnSettingsOf({ orientation: 'landscape' }), { autoPaper: false, paperTurnWait: false });
  assert.deepEqual(turnSettingsOf(undefined), { autoPaper: false, paperTurnWait: true });
});

test('valget følger med i lenker, også når retningen er valgt for hånd', () => {
  const defs = (id) => defaultParams(getGenerator(id));
  const through = (g) => {
    const p = { generatorId: 'skeletons', params: defs('skeletons'), globals: { ...defaultGlobals(), ...g } };
    return turnSettingsOf(cleanSetup(expandPreset(JSON.parse(JSON.stringify(compactPreset(p, defs, defaultGlobals()))), defs, defaultGlobals()), getGenerator).globals);
  };
  assert.deepEqual(through({ autoPaper: true, orientation: 'landscape' }), { autoPaper: true, paperTurnWait: false });
  assert.deepEqual(through({ autoPaper: false, paperTurnWait: false }), { autoPaper: false, paperTurnWait: false });
});

test('plakaten og høye motiver blir stående', () => {
  for (const layout of ['below', 'text']) assert.equal(turn('poster', { layout }), null);
  assert.equal(turn('calendar'), null);
  assert.equal(turn('feathers', { count: 1 }), null);
});
