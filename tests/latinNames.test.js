// Latinske artsnavn i naturverktøyene: de står i valgene, er like på alle språk og havner ikke i filnavnet
import test from 'node:test';
import assert from 'node:assert/strict';
import { GENERATORS } from '../generators/index.js';
import { addLatin, LATIN_NAMES, splitLatin } from '../core/latinNames.js';
import { variantSlug } from '../core/moduleName.js';
import { LANGS, t } from '../core/i18n.js';
import { KEYS } from '../i18n/keys.js';

const choice = (id) => GENERATORS.find((g) => g.meta.id === id).meta.params.find((d) => ['species', 'kind', 'motif'].includes(d.key) && d.labels);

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

// Regelen fra Urtica (28. des.): hver art har dagens navn på alle fem språk. Arter uten et innarbeidet navn på et
// språk står med det latinske navnet, og bare de som er ført opp her. Finn ikke på et navn for å få testen grønn:
// se etter i de nasjonale artslistene (DATA_CREDITS, «Navn på arter»).
const LATIN_ONLY = {
  'lichen.rings': ['da', 'de'],
  'seaUrchins.pencil': ['da'],
  'seaUrchins.diadema': ['nb', 'da', 'sv'],
  'seaUrchins.slate': ['nb', 'da', 'sv'],
  'jellyfish.periphylla': ['da', 'sv'],
  'shells.tracedRedwhelk': ['nb'],
  'shells.tracedOrmer': ['sv'],
  'skeletons.draco': ['da', 'sv'],
  'skeletons.moonfish': ['nb', 'sv', 'de'],
  'oldPlates.megalops': ['nb', 'da', 'sv'],
  'oldPlates.caranx': ['nb', 'da', 'sv'],
  'oldPlates.mugil': ['sv'],
  'oldPlates.bagre': ['nb', 'da', 'sv', 'de'],
};
const OWN_LABELS = ['wood', 'shells', 'feathers', 'skeletons', 'seaUrchins', 'oldPlates'];
// «Tyrannosaurus rex (Dinosaurier)»: utdødde arter har bare det latinske navnet, og parentesen er dyregruppen på tysk
const GROUP = /^(Dinosaurier|Urvogel|Fischsaurier|Fossil|Fisch|Tafel)$/;
const LATIN_IN_LABEL = /\(([A-Z][a-z]+(?: (?:× )?[a-z]+)*)\)/;

/** Alle artsvalgene som har et latinsk navn: { where, label, latin } */
function speciesChoices() {
  const out = [];
  for (const [id, names] of Object.entries(LATIN_NAMES)) {
    const def = choice(id);
    for (const [key, latin] of Object.entries(names)) out.push({ where: `${id}.${key}`, label: def.labels[key], latin });
  }
  for (const id of OWN_LABELS) {
    const def = choice(id);
    for (const key of def.options) {
      const label = def.labels[key];
      const latin = LANGS.map((l) => LATIN_IN_LABEL.exec(t(label, l))?.[1]).find(Boolean);
      if (latin && !GROUP.test(latin)) out.push({ where: `${id}.${key}`, label, latin });
    }
  }
  return out;
}

test('hver art har et navn på alle fem språk, eller står med latin der det er ført opp', () => {
  const all = speciesChoices();
  assert.ok(all.length > 170, `bare ${all.length} arter`);
  const known = new Set(KEYS);
  const key = (text) => text.replace(/\d+(?:[.,]\d+)?/g, '#'); // tall er skrevet «#» i språkfilene
  for (const { where, label, latin } of all) {
    assert.ok(known.has(key(label)) || known.has(key(splitLatin(label)?.text ?? '')), `${where} mangler i språkfilene`);
    for (const l of LANGS) {
      const text = t(label, l);
      const latinOnly = latin.includes(' ') && text.startsWith(latin); // en slekt kan hete det samme i dagligtale (python)
      assert.equal(latinOnly, (LATIN_ONLY[where] || []).includes(l), `${l} ${where}: ${text}`);
      if (!latinOnly) assert.match(text.split(` (${latin})`)[0], /^\p{L}.*\p{L}$/u, `${l} ${where}: ${text}`);
    }
  }
});

test('samme art heter det samme i alle verktøyene', () => {
  const seen = new Map();
  for (const { where, label, latin } of speciesChoices().filter((s) => s.latin.includes(' '))) {
    if (/^(bulbCut|combs|coats)\.|weepingSpruce/.test(where)) continue; // valgene er deler eller former av én art
    for (const l of LANGS) {
      const name = t(label, l).split(` (${latin})`)[0].split(/[:,]/)[0];
      const before = seen.get(`${l} ${latin}`);
      if (before) assert.equal(name, before.name, `${l} ${latin}: ${before.where} og ${where}`);
      else seen.set(`${l} ${latin}`, { name, where });
    }
  }
});
