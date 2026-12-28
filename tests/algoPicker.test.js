// Velgeren for algoritmer: alt skal kunne nås, og søket skal finne det
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GENERATORS } from '../generators/index.js';
import { THEMES, THEME_INFO } from '../generators/catalog.js';
import { t } from '../core/i18n.js';
import { buildAreas, searchAlgos, splitName, variantName, groupLabel, placeOf, ICONS, buildTree, allNodes, nodeOf, nodePath } from '../core/algoPicker.js';

const metas = GENERATORS.map((g) => g.meta);
const nb = (s) => s;
const ids = (q, tr = nb) => searchAlgos(metas, q, tr).map((m) => m.id);

test('hver algoritme står i nøyaktig ett område, og ingen havner i «Annet»', () => {
  const areas = buildAreas(metas);
  const all = areas.flatMap((a) => a.groups).flatMap((g) => g.items).map((m) => m.id);
  assert.deepEqual([...all].sort(), metas.map((m) => m.id).sort());
  assert.ok(!areas.some((a) => a.name === 'Annet'));
  assert.equal(areas.reduce((n, a) => n + a.count, 0), metas.length);
});

test('hvert område har en enkel forklaring på flisen', () => {
  assert.deepEqual(THEMES.map(([name]) => name).filter((name) => !THEME_INFO[name]), []);
});

test('en algoritme uten gruppe kan likevel nås', () => {
  const areas = buildAreas([...metas, { id: 'helt-ny', name: 'Helt ny' }]);
  assert.deepEqual(areas.at(-1).groups.flatMap((g) => g.items.map((m) => m.id)), ['helt-ny']);
});

test('hver algoritme har eksempelbilde i docs/guide/thumbs eller et symbol', () => {
  const missing = metas.map((m) => m.id).filter((id) => !ICONS[id] && !fs.existsSync(`docs/guide/thumbs/${id}.jpg`));
  assert.deepEqual(missing, [], 'kjør tools/build-guide-images.mjs thumbs');
});

test('søket finner navn, beskrivelse, gruppe og oversatte navn, med navnetreff først', () => {
  assert.equal(ids('keltisk')[0], 'celticKnot');
  assert.ok(ids('sjokart').includes('seaChart')); // uten ø
  assert.ok(ids('spiker').includes('stringArt')); // bare i beskrivelsen
  assert.ok(ids('optiske illusjoner').includes('moire')); // gruppen
  assert.equal(ids('jigsaw', (s) => t(s, 'en'))[0], 'jigsaw');
  assert.deepEqual(ids('finnesikke'), []);
  assert.deepEqual(ids('  '), []);
});

test('algoritmer søket peker direkte på, står først selv om teksten ikke passer', () => {
  assert.deepEqual(searchAlgos(metas, 'fugl_truch_v02', nb, new Set(['truchet'])).map((m) => m.id), ['truchet']);
});

test('navn med parentes deles i navn og tillegg', () => {
  assert.deepEqual(splitName('Harmonograf (pendeltegning)'), ['Harmonograf', 'pendeltegning']);
  assert.deepEqual(splitName('Labyrint'), ['Labyrint', '']);
});

test('en art deles i navn, latinsk navn og beskrivelse', () => {
  assert.deepEqual(variantName('Eik (Quercus): bred krone'), ['Eik', 'Quercus', 'bred krone']);
  assert.deepEqual(variantName('Torsk (Gadus morhua)'), ['Torsk', 'Gadus morhua', '']);
  assert.deepEqual(variantName('Hjernekorall: buktende daler'), ['Hjernekorall', '', 'buktende daler']);
  assert.deepEqual(variantName('Rødkål (Brassica oleracea), delt på langs'), ['Rødkål', 'Brassica oleracea', 'delt på langs']);
});

test('gruppenavn mister forstavelsen inne i området', () => {
  assert.equal(groupLabel('Foto: konturer og skisser', nb), 'Konturer og skisser');
  assert.equal(groupLabel('Foto: konturer og skisser', (s) => t(s, 'en')), 'Contours and sketches');
  assert.equal(groupLabel('Kyst, hav og elver', nb), 'Kyst, hav og elver');
});

test('ingen steder i velgeren har mange valg på en gang', () => {
  for (const area of buildTree(metas)) {
    assert.ok(area.kids.length >= 2 && area.kids.length <= 6, `${area.name}: ${area.kids.length} grupper`);
    for (const n of allNodes(area.kids)) assert.ok(n.kids.length <= 9, `${n.name}: ${n.kids.length} valg, del gruppen i catalog.js`);
  }
});

test('hver tegning finnes nøyaktig ett sted i treet, og ingen gruppe har bare én tegning', () => {
  const nodes = allNodes(buildTree(metas));
  assert.deepEqual(nodes.filter((n) => n.kind === 'drawing').map((n) => n.meta.id).sort(), metas.map((m) => m.id).sort());
  assert.deepEqual(nodes.filter((n) => n.kind === 'group' && n.kids.length < 2).map((n) => n.name), []);
});

test('velgeren går fra område helt ned til art', () => {
  const at = (id, v) => nodePath(nodeOf(buildTree(metas), id, v)).map((n) => n.name);
  assert.deepEqual(at('treeCrown', 'species:oak'), ['Natur', 'Planter', 'Trær', metas.find((m) => m.id === 'treeCrown').name, 'Løvtrær']);
  assert.deepEqual(at('celticKnot'), ['Geometriske mønstre', 'Knuter og labyrinter', metas.find((m) => m.id === 'celticKnot').name]);
  assert.equal(nodeOf(buildTree(metas), 'finnes-ikke'), null);
});

test('placeOf finner området og gruppen til en algoritme', () => {
  const [area, group] = placeOf(buildAreas(metas), 'celticKnot');
  assert.deepEqual([area.name, group], ['Geometriske mønstre', 'Knuter og labyrinter']);
  assert.equal(placeOf(buildAreas(metas), 'finnes-ikke'), null);
});

test('bilde i verktøymenyen: verktøyene som foreslås finnes, og grunnen er oversatt til alle språk', async () => {
  const { analyzeImage, rankAlgorithms } = await import('../core/imageAnalysis.js');
  const { KEYS } = await import('../i18n/keys.js');
  const W = 240, H = 180;
  const picture = (fn) => {
    const data = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) data.set([...fn(x, y), 255], (y * W + x) * 4);
    return { id: 'p', width: W, height: H, data };
  };
  const pictures = [
    picture((x, y) => (Math.abs(Math.hypot(x - 120, y - 90) - 60) < 2 ? [20, 20, 20] : [245, 243, 238])), // strektegning
    picture((x, y) => [x, (x + y) / 2, 255 - y]), // foto med farger
    picture((x, y) => (Math.hypot(x - 120, y - 90) < 60 ? [15, 15, 15] : [250, 250, 250])), // svart flate
    picture((x, y) => { const v = 128 + 100 * Math.sin(x / 9) * Math.cos(y / 7); return [v, v, v]; }), // gråtoner
  ];
  const known = new Set(metas.map((m) => m.id));
  for (const p of pictures) {
    const ranked = rankAlgorithms(analyzeImage(p, {}));
    assert.ok(ranked.filter((r) => known.has(r.id)).length >= 4, 'minst fire verktøy å velge mellom');
    for (const r of ranked) assert.ok(KEYS.includes(r.why), `mangler i i18n/keys.js: «${r.why}»`);
  }
});

test('bilde i verktøymenyen: opplastingen står øverst i oversikten', () => {
  const src = fs.readFileSync(new URL('../core/algoPicker.js', import.meta.url), 'utf8');
  assert.match(src, /function showHome\(\) \{\s*showImage\(\);/);
});
