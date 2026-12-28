// Programmet heter UrticaOpenPlot, i ett ord, overalt der navnet vises (28. des.).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { makePreset, parsePresetText, parseAllPresets, freeName } from '../core/presetManager.js';
import { expandPreset } from '../core/shareCode.js';

const NAME = 'UrticaOpenPlot';
const read = (f) => fs.readFileSync(f, 'utf8');

test('navnet under ikonet på Hjem-skjermen er hele navnet', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.name, NAME);
  assert.equal(m.short_name, NAME);
  assert.match(read('index.html'), new RegExp(`apple-mobile-web-app-title" content="${NAME}"`));
  assert.match(read('index.html'), /Urtica<span>OpenPlot<\/span>/);
});

test('de gamle navnene står ikke igjen noe sted', () => {
  const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { encoding: 'utf8' }).split('\n');
  for (const f of files) {
    if (/^(vendor\/|tests\/appName|tools\/offline-install\/installer-)/.test(f) || !/\.(js|mjs|md|html|webmanifest|py|txt|yml|json)$/.test(f) || !fs.existsSync(f)) continue;
    assert.doesNotMatch(f, /urtica[ _-]openplot/i);
    // Offline-filen er stor og bygges av de andre filene
    if (f.startsWith('offline/')) continue;
    // Repoet og nettadressen får nytt navn til slutt, i et eget trinn
    const text = read(f).replace(/(UrticaDesign\/|github\.io\/|cd |klone av |\(\?:)Urtica_OpenPlot/g, '');
    assert.doesNotMatch(text, /urtica[ _]openplot|urtica\\nopenplot|\bapp: ?['"]penplotter|svg-generator['"]/i, f);
  }
});

test('oppsett og delte koder bærer navnet', () => {
  assert.equal(makePreset({ generatorId: 'joyPlot', params: {}, globals: {} }).app, NAME);
  assert.equal(expandPreset({ g: 'joyPlot' }, () => ({}), {}).app, NAME);
});

test('oppsett lagret under de gamle navnene åpnes fortsatt, fra JSON og SVG', () => {
  for (const app of ['penplotter-generator', 'Urtica OpenPlot']) {
    const a = parsePresetText(JSON.stringify({ app, version: 1, generatorId: 'joyPlot', params: { lines: 7 }, globals: { seed: 3 } }));
    const b = parsePresetText(`<svg><metadata><![CDATA[${JSON.stringify({ app, generator: 'joyPlot', params: { lines: 7 }, globals: { seed: 3 } })}]]></metadata></svg>`);
    for (const p of [a, b]) assert.deepEqual([p.generatorId, p.params, p.globals], ['joyPlot', { lines: 7 }, { seed: 3 }]);
  }
});

// Nøklene i nettleserens lager må IKKE få nytt navn: da forsvinner det brukeren har lagret
test('lagrede oppsett ligger der de alltid har ligget', () => {
  assert.match(read('core/presetManager.js'), /'penplotter-generator:presets:v1'/);
  assert.match(read('sketch.js'), /STORAGE_KEY = 'penplotter-generator:v1'/);
  assert.match(read('sketch.js'), /'urtica-openplot:drafts:v1'/);
  assert.match(read('core/imageStore.js'), /DB = 'penplotter-generator'/);
});

test('alle oppsettene kan flyttes i én fil, og vanlige filer forveksles ikke med den', () => {
  const p = { app: 'penplotter-generator', version: 1, generatorId: 'joyPlot', params: { lines: 7 }, globals: {}, thumb: 'data:image/png;base64,AAAA' };
  const all = parseAllPresets(JSON.stringify({ type: 'urticaopenplot-oppsett', presets: { Fjell: p, Hav: { ...p, thumb: 'https://eksempel.no/x.png' } } }));
  assert.deepEqual(all.map((x) => [x.name, x.preset.params.lines, x.thumb]), [['Fjell', 7, p.thumb], ['Hav', 7, undefined]]);
  assert.equal(parseAllPresets(JSON.stringify(p)), null);
  assert.equal(parseAllPresets('<svg></svg>'), null);
  assert.equal(freeName('Fjell', new Set(['Fjell', 'Fjell (2)'])), 'Fjell (3)');
});
