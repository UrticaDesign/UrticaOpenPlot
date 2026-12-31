// Nivå fire i velgeren: variantene inne i hver tegning (core/variants.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GENERATORS, defaultParams } from '../generators/index.js';
import { t } from '../core/i18n.js';
import { VARIANTS, VARIANT_GROUPS, MIXED, currentVariant, variantCount, variantGroups, variantLists, variantParams } from '../core/variants.js';
import { VARIANT_THUMBS } from '../core/variantThumbs.js';
import { searchVariants } from '../core/algoPicker.js';

const metas = GENERATORS.map((g) => g.meta);
const nb = (s) => s;
const all = metas.flatMap((meta) => variantLists(meta).flatMap((l) => l.items.map((v) => ({ meta, v }))));

test('hver algoritme har tatt stilling til nivå fire, med minst to valg eller null', () => {
  assert.deepEqual(metas.map((m) => m.id).filter((id) => VARIANTS[id] === undefined), [], 'skriv algoritmen inn i VARIANTS i core/variants.js');
  assert.deepEqual(Object.keys(VARIANTS).filter((id) => !metas.some((m) => m.id === id)), []);
  assert.deepEqual(metas.filter((m) => VARIANTS[m.id] && variantCount(m) < 2).map((m) => m.id), []);
  assert.deepEqual(metas.filter((m) => m.params.some((d) => /^(species|kind|figure)$/.test(d.key) && d.options?.length > 1) && !m.params.some((d) => d.key === 'source' && d.options.join() === 'photo') && m.starts && !VARIANTS[m.id]).map((m) => m.id), []);
});

test('i tegninger med grupper av arter står hver art i nøyaktig én gruppe', () => {
  for (const [id, groups] of Object.entries(VARIANT_GROUPS)) {
    const meta = metas.find((m) => m.id === id);
    const values = variantLists(meta).flatMap((l) => l.items.map((v) => v.value));
    const placed = groups.flatMap(([, list]) => list);
    assert.deepEqual(values.filter((v) => !MIXED.has(v) && !placed.includes(v)), [], `${id}: skriv arten inn i VARIANT_GROUPS i core/variants.js`);
    assert.deepEqual(placed.filter((v, i) => !values.includes(v) || placed.indexOf(v) !== i), [], `${id}: finnes ikke, eller står to ganger`);
    assert.equal(variantGroups(meta).groups.flatMap((g) => g.items).length + variantGroups(meta).rest.length, values.length);
  }
});

test('naturtegninger med mange arter er delt i grupper', () => {
  const many = metas.filter((m) => VARIANTS[m.id] === 'species' && variantCount(m) > 12 && !VARIANT_GROUPS[m.id]);
  assert.deepEqual(many.map((m) => m.id), [], 'del artene i VARIANT_GROUPS i core/variants.js');
});

test('hver variant har sitt eget bilde', () => {
  const missing = all.filter(({ meta, v }) => !VARIANT_THUMBS[meta.id]?.items.includes(v.id)).map(({ meta, v }) => `${meta.id} ${v.id}`);
  assert.deepEqual(missing, [], 'kjør: node tools/build-guide-images.mjs variants missing');
  for (const id of Object.keys(VARIANT_THUMBS)) assert.ok(fs.existsSync(`assets/variants/${id}.webp`), id);
});

test('å velge en variant gjør at den gjelder, også når tegningen ble lest fra et foto', () => {
  for (const g of GENERATORS)
    for (const { items } of variantLists(g.meta))
      for (const v of items) {
        if (!v.key) continue;
        const start = { ...defaultParams(g), ...(g.meta.params.find((d) => d.key === 'source')?.options.includes('photo') && { source: 'photo' }) };
        assert.equal(currentVariant(g.meta, variantParams(g.meta, start, v))?.id, v.id, `${g.meta.id} ${v.id}`);
      }
});

test('andre innstillinger blir stående når en variant velges', () => {
  const g = GENERATORS.find((x) => x.meta.id === 'feathers');
  const v = variantLists(g.meta)[0].items.find((x) => x.value === 'microraptor');
  const next = variantParams(g.meta, { ...defaultParams(g), count: 4 }, v);
  assert.equal(next.count, 4);
  assert.equal(next.species, 'microraptor');
});

test('søket finner varianter på norsk og på valgt språk', () => {
  const ids = (q, tr = nb) => searchVariants(metas, q, tr).map(({ meta, v }) => `${meta.id} ${v.id}`);
  assert.deepEqual(ids('microraptor').slice(0, 1).map((x) => x.split(' ')[1]), ['species:microraptor']);
  assert.ok(ids('fjær kattugle').includes('feathers species:tawnyowl'));
  assert.ok(ids('tawny owl', (s) => t(s, 'en')).includes('feathers species:tawnyowl'));
  assert.deepEqual(ids('finnesikke'), []);
  assert.deepEqual(ids(' '), []);
});

test('søket finner en gruppe med arter, og en art på latin', () => {
  const found = (q, tr = nb) => searchVariants(metas, q, tr).map(({ meta, v }) => `${meta.id} ${v.value}`);
  assert.ok(found('dinosaurer').includes('feathers microraptor'));
  assert.ok(found('quercus robur').includes('leafVeins oak'));
  assert.ok(found('butterflies', (x) => t(x, 'en')).includes('wings admiral'));
});
