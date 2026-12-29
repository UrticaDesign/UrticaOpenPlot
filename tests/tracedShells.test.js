// tests/tracedShells.test.js
// «Skjell»: strekene er sporet fra Pennants kobberstikk og skal bare skaleres, dreies eller utelates, aldri regnes om.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import './tracedAll.js';
import { SHELL_FILES, TRACED_SHELLS, shellImage, shellPlate, shellsOnSheet } from '../core/tracedShells.js';
import { SHELL_KINDS } from '../core/shells.js';
import { runPipeline } from '../core/pipeline.js';
import { defaultGlobals } from '../core/settings.js';
import { compactPreset, expandPreset } from '../core/shareCode.js';
import { defaultParams, getGenerator } from '../generators/index.js';
import { generate, meta } from '../generators/shells.js';

const gen = getGenerator('shells');
const b = { x: 10, y: 10, w: 190, h: 277 };
const run = (params = {}) => generate({ boundsMm: b, params: { ...defaultParams(gen), ...params } });
const layer = (layers, name) => layers.find((l) => l.name === name)?.polylines ?? [];
const ink = (list) => list.reduce((s, pl) => s + pl.slice(1).reduce((t, q, i) => t + Math.hypot(q[0] - pl[i][0], q[1] - pl[i][1]), 0), 0);
const inside = (layers, why) => { for (const l of layers) for (const pl of l.polylines) for (const [x, y] of pl) assert.ok(x > b.x - 0.4 && y > b.y - 0.4 && x < b.x + b.w + 0.4 && y < b.y + b.h + 0.4, `${why} ${x} ${y}`); };

test('23 skjell, hvert med egne streker, omriss og bilde av originalen, og alle holder seg på arket', () => {
  assert.equal(TRACED_SHELLS.length, 23);
  for (const species of TRACED_SHELLS) {
    const d = shellPlate(species), layers = run({ species });
    assert.equal(d.groups.length, d.lines.length, species);
    for (const j of d.joins) assert.ok(j.length === 6 && d.lines[j[4]] && d.lines[j[5]], species);
    assert.ok(d.outline.length > 40 && d.dark.length > 0, species);
    // «Sammenheng» på 20 gir bare strekene fra stikket. Fra start kommer korte forbindelser etter dem, i samme lag.
    const own = layer(run({ species, traceJoin: 20 }), 'Streker i skjellet'), joined = layer(layers, 'Streker i skjellet');
    assert.equal(own.length, d.lines.length, species);
    assert.deepEqual(joined.slice(0, own.length), own, species);
    assert.equal(layer(layers, 'Forbindelser over hull').length, 0, species);
    assert.ok(ink(joined.slice(own.length)) < ink(own) * 0.05, `${species}: forbindelsene er ${ink(joined.slice(own.length)) / ink(own)}`);
    assert.equal(layer(layers, 'Omriss').length, 0, 'originalen har sin egen kant');
    assert.equal(layers[0].plate.src, shellImage(species));
    assert.ok(fs.existsSync(new URL('../' + shellImage(species), import.meta.url)), species);
    inside(layers, species);
  }
});

test('fra start er strekene bare skalert', () => {
  const d = shellPlate('tracedScallop'), lines = layer(run(), 'Streker i skjellet');
  const k = Math.min(b.w / d.w, b.h / d.h), from = d.lines[0];
  lines[0].forEach(([x, y], i) => {
    assert.ok(Math.abs((x - lines[0][0][0]) / k - (from[2 * i] - from[0])) < 1e-6);
    assert.ok(Math.abs((y - lines[0][0][1]) / k - (from[2 * i + 1] - from[1])) < 1e-6);
  });
});

test('mer luft gir færre streker, og alltid et omriss', () => {
  for (const species of ['tracedScallop', 'tracedSnail', 'tracedWentletrap']) {
    const amounts = [0, 0.4, 0.8, 1.6].map((shellGapMm) => {
      const layers = run({ species, shellGapMm });
      assert.equal(layer(layers, 'Omriss').length, shellGapMm ? 1 : 0);
      if (shellGapMm) assert.equal(layer(layers, 'Svarte flater').length, 0);
      return ink(layers.flatMap((l) => l.polylines));
    });
    amounts.slice(1).forEach((v, i) => assert.ok(v < amounts[i] * 0.9, `${species} ${amounts}`));
  }
  assert.equal(layer(run({ traceDetail: 100 }), 'Omriss').length, 1);
});

test('glipper lukkes ikke når det er valgt luft mellom strekene', () => {
  const p = { ...defaultParams(gen), species: 'tracedWhelk' };
  assert.ok(meta.closeGaps(p) > 0);
  assert.equal(meta.closeGaps({ ...p, shellGapMm: 0.5 }), 0);
  assert.equal(meta.closeGaps({ ...p, species: 'nautilus' }), 0);
});

test('strekene ligger ikke tettere enn valgt, og hver av dem finnes i stikket', () => {
  const gap = 0.6, lines = layer(run({ species: 'tracedWhelk', shellGapMm: gap }), 'Streker i skjellet');
  const d = shellPlate('tracedWhelk'), k = Math.min(b.w / d.w, b.h / d.h);
  const x0 = b.x + (b.w - d.w * k) / 2, y0 = b.y + (b.h - d.h * k) / 2;
  const segs = d.lines.flatMap((s) => Array.from({ length: s.length / 2 - 1 }, (_, i) => s.slice(2 * i, 2 * i + 4)));
  const off = ([ax, ay, bx, by], x, y) => { const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1))); return Math.hypot(ax + t * (bx - ax) - x, ay + t * (by - ay) - y); };
  for (const pl of lines.slice(0, 40)) { const [x, y] = [(pl[1][0] - x0) / k, (pl[1][1] - y0) / k]; assert.ok(segs.some((s) => off(s, x, y) < 0.5)); }
  for (let i = 0; i < 60; i++) for (let j = i + 1; j < 60; j++) for (const p of lines[i]) for (const q of lines[j]) assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) > gap * 0.79);
});

test('flere skjell: på rekke eller strødd utover, og «Variant» bytter dem ut', () => {
  for (const arrange of ['rows', 'beach']) for (const count of [2, 12, 30]) {
    const o = { species: 'tracedMixed', count, arrange, shellGapMm: 0.6 };
    const layers = run(o);
    assert.equal(layer(layers, 'Omriss').length, count);
    assert.ok(!layers[0].plate);
    inside(layers, `${arrange} ${count}`);
    assert.deepEqual(run(o), layers);
  }
  assert.equal(new Set(shellsOnSheet({ species: 'tracedMixed', count: 23 })).size, 23);
  assert.notDeepEqual(shellsOnSheet({ species: 'tracedMixed', count: 5, shellVariation: 4 }), shellsOnSheet({ species: 'tracedMixed', count: 5 }));
  assert.equal(layer(run({ count: 4, shellGapMm: 1 }), 'Omriss').length, 4);
  for (const turnDeg of [37, 90, -140]) inside(run({ turnDeg }), `dreid ${turnDeg}`);
});

test('de utregnede skjellene er ute av valgene, men gamle oppsett og lenker tegnes som før', () => {
  const def = meta.params.find((d) => d.key === 'species');
  assert.deepEqual([...def.options].sort(), [...Object.keys(SHELL_FILES), 'tracedMixed', 'nautilus'].sort());
  assert.deepEqual([...def.legacy].sort(), [...SHELL_KINDS.filter((k) => k !== 'nautilus'), 'mixed'].sort());
  const defaults = () => defaultParams(gen);
  // En lenke fra før sporingen sier ikke hvilket skjell den har når det var kamskjellet
  const old = expandPreset({ g: 'shells', p: {}, s: {} }, defaults, {});
  assert.equal(old.params.species, 'scallop');
  assert.equal(old.params.traceJoin, 20, 'og beholder «Sammenheng» fra den gang');
  for (const species of ['whelk', 'tracedWhelk', 'tracedScallop']) {
    const code = compactPreset({ generatorId: 'shells', params: { ...defaults(), species }, globals: {} }, defaults, {});
    assert.equal(expandPreset(JSON.parse(JSON.stringify(code)), defaults, {}).params.species, species);
  }
  assert.ok(runPipeline({ generator: gen, params: { ...defaults(), species: 'whelk' }, globals: defaultGlobals() }).layers.some((l) => l.name === 'Vekstlinjer'));
});
