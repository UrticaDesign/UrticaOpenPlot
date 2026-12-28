// Latinske artsnavn i naturverktøyene: de står i valgene, er like på alle språk og havner ikke i filnavnet
import test from 'node:test';
import assert from 'node:assert/strict';
import { GENERATORS } from '../generators/index.js';
import { addLatin, LATIN_NAMES, splitLatin } from '../core/latinNames.js';
import { variantSlug } from '../core/moduleName.js';
import { LANGS, t } from '../core/i18n.js';

const choice = (id) => GENERATORS.find((g) => g.meta.id === id).meta.params.find((d) => ['species', 'kind'].includes(d.key) && d.labels);

test('hvert navn hører til et valg som finnes, og står likt på alle fem språk', () => {
  for (const [id, names] of Object.entries(LATIN_NAMES)) {
    const def = choice(id);
    for (const [key, latin] of Object.entries(names)) {
      assert.ok([...def.options, ...(def.legacy ?? [])].includes(key), `${id}: ukjent valg ${key}`); // også valg som bare gamle oppsett bruker
      const plain = splitLatin(def.labels[key]);
      assert.equal(plain?.latin, latin, `${id}.${key}`);
      for (const l of LANGS) {
        assert.equal(t(def.labels[key], l), addLatin(t(plain.text, l), latin), `${l} ${id}.${key}`);
      }
    }
  }
});

test('valgene uten navn er de som er for vide, og blandingene', () => {
  // Kornbunten er fire kornslag (navnene står i forklaringen). Kuppelnettet har bare latinsk navn, og det står i selve valget.
  const without = Object.entries(LATIN_NAMES).flatMap(([id, names]) => choice(id).options.filter((o) => !names[o] && !/^mixed/.test(o)).map((o) => `${id}.${o}`));
  assert.deepEqual(without.sort(), ['corals.brain', 'corals.star', 'lichen.leafy', 'seedHeads.sheaf', 'seedHeads.thistle', 'spiderWeb.dome', 'succulents.aeonium', 'succulents.agave', 'succulents.barrel', 'succulents.echeveria', 'wings.dione']);
});

test('det latinske navnet gjør ikke filnavnet lengre', () => {
  const { meta } = GENERATORS.find((g) => g.meta.id === 'leafVeins');
  assert.equal(variantSlug(meta, { species: 'ginkgo' }), 'ginkgo');
});
