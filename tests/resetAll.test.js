// «Nullstill» øverst og merket for formen som klipper tegningen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KEPT_ON_RESET, activeShape, resetGlobals } from '../core/resetAll.js';
import { defaultGlobals } from '../core/settings.js';

const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('nullstill: form, ramme, symmetri og effekter går tilbake, papiret, stedet og utstyret blir stående', () => {
  const changed = {
    ...defaultGlobals(), seed: 77, designName: 'Ugle', shapeType: 'circle', showFrame: true, symMode: 'mirror', fx1Type: 'waves', fillShow: 'both',
    handStyle: 'calm', multiUpCols: 3, customShape: { rings: [] }, eraseMarks: [[1, 2, 3, 0]], lineEdits: [{ k: 'del', n: 0, l: 0, p: [1, 2] }], penColors: ['#ff0000'], singleColor: true, showSignature: true,
    paperFormat: 'A3', orientation: 'landscape', marginTopMm: 25, penWidthMm: 0.7, plotMachine: 'x', mapLat: 56.9, gcodePenDownS: 40, signatureText: 'Urtica',
  };
  const fresh = defaultGlobals();
  const g = resetGlobals(changed, fresh);
  for (const k of ['shapeType', 'showFrame', 'symMode', 'fx1Type', 'fillShow', 'handStyle', 'multiUpCols', 'customShape', 'eraseMarks', 'lineEdits', 'penColors', 'singleColor', 'showSignature']) assert.deepEqual(g[k], fresh[k], k);
  for (const k of ['seed', 'designName', 'paperFormat', 'orientation', 'marginTopMm', 'penWidthMm', 'plotMachine', 'mapLat', 'gcodePenDownS', 'signatureText']) assert.equal(g[k], changed[k], k);
});

test('nullstill: nøklene som beholdes, finnes', () => {
  const known = new Set([...Object.keys(defaultGlobals()), 'designName', 'paperTurnWait', 'profileCheck', 'signatureSvg']);
  for (const k of KEPT_ON_RESET) assert.ok(known.has(k), k);
  assert.ok(KEPT_ON_RESET.has('fileNamePreset') && KEPT_ON_RESET.has('checkAsk')); // seksjonene finnes ved navnet sitt
});

test('formen som klipper tegningen, finnes enten den er valgt for alt, for et lag eller for kartet', () => {
  const g = defaultGlobals();
  assert.equal(activeShape(g, [{}]), null);
  assert.deepEqual(activeShape({ ...g, shapeType: 'circle' }, [{}]), { from: 'form', label: 'Sirkel' });
  assert.deepEqual(activeShape(g, [{ shapeArea: 'shape:circle' }]), { from: 'layer', label: 'Sirkel' });
  assert.equal(activeShape(g, [{ shapeArea: 'shape:circle', enabled: false }, { shapeArea: 'map:sea' }]), null);
  assert.equal(activeShape({ ...g, maskShape: 'circle' }, [{}]), null);
  assert.deepEqual(activeShape({ ...g, maskShape: 'circle' }, [{}], true), { from: 'map', label: 'Sirkel' });
});

test('nullstill står i topplinjen på alle skjermer', () => {
  const html = read('index.html');
  assert.match(html.slice(html.indexOf('id="topbar"'), html.indexOf('</header>')), /id="btn-reset-all"/);
  assert.doesNotMatch(read('core/mobileLayout.js'), /btn-reset-all/);
});
