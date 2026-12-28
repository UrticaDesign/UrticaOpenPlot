// tests/uploads.test.js — opplastingene står ved valget de hører til, og det sies fra når filen mangler (28. des.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GENERATORS } from '../generators/index.js';

const js = readFileSync(new URL('../sketch.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('verktøy med opplasting har valget som opplastingen settes ved', () => {
  for (const { meta } of GENERATORS) {
    const keys = meta.params.map((d) => d.key);
    if (meta.usesModel) assert.ok(meta.params.find((d) => d.key === 'source').options.includes('upload'), meta.id);
    if (meta.usesFont) assert.ok(keys.includes('fontStyle'), meta.id);
    if (meta.usesVector || meta.usesAudio) assert.ok(meta.params.some((d) => !d.hidden), meta.id);
  }
});

test('opplastingene tas ut av panelet før det tømmes, så de ikke blir borte', () => {
  assert.match(js, /parkUploads\(\);\n {2}root\.innerHTML = '';/);
  const list = js.match(/UPLOAD_SECTIONS = \[(.*?)\]/)[1].match(/[\w-]+/g);
  for (const id of list) {
    assert.ok(html.includes(`id="${id}"`), id);
    assert.ok(js.includes(`put('${id}'`), id);
  }
});

test('3D-modell uten fil: teksten på arket sier fra, og feltet heter det samme som teksten viser til', () => {
  assert.match(js, /modelMissing\(\) \? MODEL_MISSING/);
  const name = js.match(/MODEL_MISSING = '.*?Trykk «(.*?)»/)[1];
  assert.ok(html.includes(`⬆ ${name}`));
});
