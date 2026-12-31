// Ordskyen over verktøyene og hjelpen i søket (core/toolCloud.js, core/searchWords.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GENERATORS } from '../generators/index.js';
import { LANGS, t } from '../core/i18n.js';
import { buildAreas, fold, searchAlgos } from '../core/algoPicker.js';
import { cloudSize, cloudWord, editDistance, nameWords, nearWords, toolCloud } from '../core/toolCloud.js';
import { extraWordIds } from '../core/searchWords.js';

const metas = GENERATORS.map((g) => g.meta);
const nb = (s) => s;

test('alle verktøyene står i ordskyen én gang, med hvert sitt ord på alle språk', () => {
  for (const lang of LANGS) {
    const words = toolCloud(buildAreas(metas), (s) => t(s, lang)).flatMap((a) => a.words);
    assert.deepEqual(words.map((w) => w.meta.id).sort(), metas.map((m) => m.id).sort());
    const seen = words.map((w) => w.word);
    assert.deepEqual(seen.filter((w, i) => !w || seen.indexOf(w) !== i), [], lang);
    assert.deepEqual(seen.filter((w) => w.length > 44), [], `${lang}: for langt`);
  }
});

test('lange navn kortes ned, korte står som de er', () => {
  assert.equal(cloudWord('Sjøstjerner, havdyr og alger'), 'Sjøstjerner');
  assert.equal(cloudWord('Skrånings- og relieffkart'), 'Skrånings- og relieffkart');
  assert.equal(cloudWord('Tekst og rammer'), 'Tekst og rammer');
  assert.equal(cloudWord('Harmonograf (pendeltegning)'), 'Harmonograf');
});

test('ordene blir større jo flere varianter verktøyet har', () => {
  assert.deepEqual([0, 4, 9, 16, 50].map(cloudSize), [0, 1, 2, 3, 4]);
});

test('skrivefeil i søket gir forslag som finner noe', () => {
  assert.equal(editDistance('harmonigraf', 'harmonograf'), 1);
  assert.equal(editDistance('fulg', 'fugl'), 1);
  const words = nameWords(metas, nb);
  assert.ok(nearWords('harmonigraf', words, fold).includes('harmonograf'));
  assert.ok(nearWords('labyrnit', words, fold).includes('labyrint'));
  assert.deepEqual(nearWords('xqzwvkjp', words, fold), []);
  assert.deepEqual(nearWords('ab', words, fold), []);
});

test('hverdagsord finner verktøy på alle språk, og tabellen peker bare på verktøy som finnes', () => {
  const ids = new Set(metas.map((m) => m.id));
  assert.deepEqual(extraWordIds().filter((id) => !ids.has(id)), []);
  for (const [q, id] of [['mandala', 'spirograph'], ['ansikt', 'photoSketch'], ['gesicht', 'photoSketch'], ['musikk', 'audioWave'], ['flower', 'seedHeads']])
    assert.ok(searchAlgos(metas, q, nb).some((m) => m.id === id), q);
});
