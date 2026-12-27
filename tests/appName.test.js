// Programmet skal hete Urtica OpenPlot overalt der brukeren ser navnet.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { APP_NAME } from '../core/appName.js';
import { makePreset, parsePresetText } from '../core/presetManager.js';
import { expandPreset } from '../core/shareCode.js';
import { exportSVG } from '../core/svgExporter.js';

const read = (f) => fs.readFileSync(f, 'utf8');

test('navnet under ikonet på Hjem-skjermen er hele navnet', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.name, APP_NAME);
  assert.equal(m.short_name, APP_NAME);
  assert.match(read('index.html'), new RegExp(`apple-mobile-web-app-title" content="${APP_NAME}"`));
});

test('oppsett og delte koder bærer navnet', () => {
  assert.equal(makePreset({ generatorId: 'joyPlot', params: {}, globals: {} }).app, APP_NAME);
  assert.equal(expandPreset({ g: 'joyPlot' }, () => ({}), {}).app, APP_NAME);
});

test('oppsett lagret under det gamle navnet åpnes fortsatt, fra JSON og SVG', () => {
  const old = { app: 'penplotter-generator', version: 1, generatorId: 'joyPlot', params: { lines: 7 }, globals: { seed: 3 } };
  const a = parsePresetText(JSON.stringify(old));
  assert.deepEqual([a.generatorId, a.params, a.globals], ['joyPlot', { lines: 7 }, { seed: 3 }]);
  const meta = { app: 'penplotter-generator', generator: 'joyPlot', params: { lines: 7 }, globals: { seed: 3 } };
  const b = parsePresetText(`<svg><metadata><![CDATA[${JSON.stringify(meta)}]]></metadata></svg>`);
  assert.deepEqual([b.generatorId, b.params, b.globals], ['joyPlot', { lines: 7 }, { seed: 3 }]);
});

test('ingen filer skriver det gamle navnet som programnavn', () => {
  const js = [...['core', 'generators'].flatMap((d) => fs.readdirSync(d).filter((f) => f.endsWith('.js')).map((f) => `${d}/${f}`)), 'sketch.js'];
  for (const f of js) assert.doesNotMatch(read(f), /\bapp: ?['"]penplotter|SVG-GENERATOR/, f);
});

// Nøklene i nettleserens lager må IKKE få nytt navn: da forsvinner det brukeren har lagret
test('lagrede oppsett ligger der de alltid har ligget', () => {
  assert.match(read('core/presetManager.js'), /'penplotter-generator:presets:v1'/);
  assert.match(read('sketch.js'), /STORAGE_KEY = 'penplotter-generator:v1'/);
  assert.match(read('core/imageStore.js'), /DB = 'penplotter-generator'/);
});
