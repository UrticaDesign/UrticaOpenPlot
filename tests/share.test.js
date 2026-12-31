// Deling: hva en lenke forteller, og at en ondsinnet lenke ikke kan sette ugyldige verdier.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GENERATORS, getGenerator, defaultParams } from '../generators/index.js';
import { GLOBAL_PARAMS, defaultGlobals } from '../core/settings.js';
import { MAP_SECTION } from '../core/mapContext.js';
import { compactPreset, decodeCode, encodeCode, expandPreset } from '../core/shareCode.js';
import { EXTRA_GLOBAL_KEYS, MAX_LAYERS, cleanSetup, layerLook } from '../core/safePreset.js';
import { makePreset } from '../core/presetManager.js';
import { HAND_STYLES } from '../core/handDrawn.js';
import { HALO_MM } from '../core/halo.js';
import { TECHNICAL_TEXT, prepareShare, privateFields } from '../core/shareInfo.js';

const defaults = (id) => defaultParams(getGenerator(id));
const setup = (generatorId, params = {}, globals = {}, more = {}) => ({ generatorId, params: { ...defaults(generatorId), ...params }, globals: { ...defaultGlobals(), ...globals }, ...more });
const same = (a, b) => assert.equal(JSON.stringify(a), JSON.stringify(b));
/** Det en mottaker får: gjennom koden og kontrollen, som i applyCode. */
const roundTrip = async (preset) => cleanSetup(expandPreset(await decodeCode(await encodeCode(compactPreset(preset, defaults, defaultGlobals()))), defaults, defaultGlobals()), getGenerator);

test('alle algoritmer kommer uendret gjennom kontrollen', () => {
  for (const g of GENERATORS) {
    const p = setup(g.meta.id);
    const c = cleanSetup(p, getGenerator);
    for (const [k, v] of Object.entries(p.params)) assert.deepEqual(c.params[k], v, `${g.meta.id}.${k}`);
    for (const [k, v] of Object.entries(p.globals)) assert.deepEqual(c.globals[k], v, k);
  }
});

test('det brukeren har laget, overlever deling', async () => {
  const extra = {
    seed: 7, penColors: ['#ff0000', ''], penWidths: [0.5, null], eraseMarks: [[10, 20, 1.5, 0], [30, 40, 2, 1]], tidyReachMm: 0.9,
    lineEdits: [{ k: 'move', n: 1, l: 0, p: [5, 5], q: [6, 7], by: [1, 1], to: 0 }, { k: 'tidy', n: 2, l: -1, r: 0.6 }], designName: 'Hytta',
    shapeType: 'custom', customShape: { name: 'fugl.svg', source: 'svg', rings: [[[0, 0], [1, 0], [1, 1]]] },
    showSignature: true, signatureSource: 'svg', signatureSvg: { name: 'meg', aspect: 3, lines: [[[0, 0], [1, 1]]] },
  };
  const fills = { layerFills: { 0: { fillShow: 'both', fillSpacingMm: 2 } } };
  const stack = [{ generatorId: 'schotter', params: { ...defaults('schotter'), cols: 9, ...fills }, enabled: true, shapeArea: 'shape:circle', color: '#00ff00' }, { generatorId: 'joyPlot', params: defaults('joyPlot'), enabled: false, shapeArea: 'inside' }];
  const got = await roundTrip(setup('schotter', { cols: 9, ...fills }, extra, { stack }));
  for (const [k, v] of Object.entries(extra)) assert.deepEqual(got.globals[k], v, k);
  assert.equal(got.params.cols, 9);
  assert.deepEqual(got.params.layerFills, fills.layerFills);
  assert.deepEqual(got.stack.map((e) => [e.generatorId, e.enabled, e.shapeArea, e.color]), [['schotter', true, 'shape:circle', '#00ff00'], ['joyPlot', false, 'inside', undefined]]);
  // En verdi skrevet inn litt utenfor glidebryteren er lov
  const cols = getGenerator('schotter').meta.params.find((d) => d.key === 'cols');
  assert.equal((await roundTrip(setup('schotter', { cols: cols.max + 5 }))).params.cols, cols.max + 5);
});

test('ugyldige og ukjente verdier fra en lenke slippes ikke inn', () => {
  const evil = JSON.parse('{"generatorId":"schotter","params":{"cols":1e308,"rows":"<img src=x>","cellPaddingMm":null,"__proto__":{"polluted":1},"constructor":{"prototype":{"polluted":1}},"ukjent":5,"layerFills":{"__proto__":{"fillShow":"both"},"0":{"fillSpacingMm":0,"fillShow":"<b>"}}},'
    + '"globals":{"penColors":["red\\"/><script>",3],"penWidths":[1e9,"x"],"eraseMarks":[[1,2,1e9,0],["a",1,1,0],null],"lineEdits":[null,{"k":"move","l":0,"p":["x",1],"q":[1,2]},{"k":"<b>","l":0,"p":[1,2]},{"k":"del","l":0,"n":-4,"p":[1,2],"evil":"x"}],"tidyReachMm":1e9,"seed":"abc","shapeType":"nei","penWidthMm":-5,"customShape":{"rings":[[[1e300,0],[null,2]]]},"signatureSvg":{"lines":"x"},"designName":{"a":1},"fillSpacingMm":-1,"__proto__":{"polluted":1}}}');
  const c = cleanSetup(evil, getGenerator);
  const cols = getGenerator('schotter').meta.params.find((d) => d.key === 'cols');
  same(c.params, { cols: 2 * cols.max - cols.min, layerFills: { 0: { fillSpacingMm: 0.1 } } });
  assert.deepEqual(c.globals.penColors, ['', '']);
  assert.deepEqual(c.globals.penWidths, [100, null]);
  assert.deepEqual(c.globals.eraseMarks, []);
  assert.deepEqual(c.globals.lineEdits, [{ k: 'del', n: 0, l: 0, p: [1, 2] }]);
  assert.equal(c.globals.tidyReachMm, 3);
  for (const k of ['seed', 'shapeType', 'customShape', 'signatureSvg', 'designName']) assert.ok(!Object.hasOwn(c.globals, k), k);
  assert.ok(c.globals.penWidthMm > 0 && c.globals.fillSpacingMm > 0);
  assert.equal({}.polluted, undefined);
  assert.equal(c.params.polluted, undefined);
  assert.equal(c.globals.polluted, undefined);
});

test('hver tallinnstilling i hver algoritme får bare endelige tall, og aldri null der null ikke er lov', () => {
  for (const g of GENERATORS) {
    for (const bad of [1e308, -1e308, 0, '1e999', NaN, [], {}]) {
      const params = Object.fromEntries(g.meta.params.filter((d) => d.key).map((d) => [d.key, bad]));
      const c = cleanSetup({ generatorId: g.meta.id, params, globals: {} }, getGenerator);
      for (const d of g.meta.params) {
        if (d.type !== 'range' || !(d.key in c.params)) continue;
        const v = c.params[d.key];
        assert.ok(Number.isFinite(v) && Math.abs(v) <= 3 * Math.max(Math.abs(d.min), Math.abs(d.max)), `${g.meta.id}.${d.key} = ${v}`);
        if (d.min > 0) assert.ok(v > 0, `${g.meta.id}.${d.key}`);
      }
    }
  }
});

test('rare oppsett gir en feil eller et vanlig oppsett, aldri noe halvt', async () => {
  for (const g of ['finnes ikke', '__proto__', 'constructor', '']) assert.throws(() => cleanSetup({ generatorId: g, params: {}, globals: {} }, getGenerator), /Ukjent algoritme/);
  for (const p of [null, 'abc', 5, [1, 2]]) assert.deepEqual(cleanSetup({ generatorId: 'schotter', params: p, globals: p, stack: p }, getGenerator).params, {});
  const many = Array.from({ length: 500 }, () => ({ generatorId: 'schotter', params: {} }));
  assert.equal(cleanSetup({ generatorId: 'schotter', params: {}, globals: {}, stack: many }, getGenerator).stack.length, MAX_LAYERS);
  await assert.rejects(decodeCode(await encodeCode({ g: 'schotter', s: many.map(() => ({ g: 'schotter' })) })), /for stor/);
});

test('lenker, koder og filer går gjennom kontrollen før de brukes', () => {
  const sketch = readFileSync(new URL('../sketch.js', import.meta.url), 'utf8');
  const reads = [...sketch.matchAll(/(?:decodeCode|parsePresetText)\(/g)];
  assert.ok(reads.length >= 3);
  for (const m of reads) assert.match(sketch.slice(m.index - 40, m.index + 800), /cleanSetup\(/);
});

test('steder følger bare med når tegningen er et kart', () => {
  const home = { mapPreset: 'custom', mapLat: 60.1234, mapLon: 11.4321, mapTitleText: 'Hjemme', mapPlaceName: 'Storgata 5', radiusKm: 0.1, showTitle: true };
  const other = prepareShare(setup('schotter', {}, home), getGenerator);
  assert.deepEqual(other.found, []);
  assert.doesNotMatch(JSON.stringify(compactPreset(other.preset, defaults, defaultGlobals())), /60\.12|11\.43|Hjemme|Storgata/);

  const map = prepareShare(setup('streetMap', {}, home), getGenerator);
  assert.ok(map.found.every((f) => f.kind === 'place'));
  assert.ok(['60.1234', '11.4321', 'Hjemme', 'Storgata 5'].every((v) => map.found.some((f) => f.value === v)));
  assert.equal(map.preset.globals.mapLat, 60.1234);
  const got = cleanSetup(map.preset, getGenerator).globals;
  assert.deepEqual([got.mapPlaceName, got.radiusKm], ['Storgata 5', 0.1]);

  const without = prepareShare(setup('streetMap', {}, home), getGenerator, ['place']);
  assert.deepEqual(without.found, []);
  assert.doesNotMatch(JSON.stringify(compactPreset(without.preset, defaults, defaultGlobals())), /60\.12|11\.43|Hjemme|Storgata/);
});

test('sted, tid og tekst kan utelates hver for seg, også i lagene', () => {
  const sky = { place: 'custom', lat: 61.5, lon: 9.25, year: 1984, month: 5, day: 17 };
  const card = { text: 'Kjære Kari' };
  const source = setup('starMap', sky, { designName: 'Til Kari', fileTitle: 'Bryllup' }, {
    stack: [{ generatorId: 'starMap', params: { ...defaults('starMap'), ...sky } }, { generatorId: 'textFrame', params: { ...defaults('textFrame'), ...card } }],
  });
  const code = (drop) => JSON.stringify(compactPreset(prepareShare(source, getGenerator, drop).preset, defaults, defaultGlobals()));
  assert.deepEqual([...new Set(prepareShare(source, getGenerator).found.map((f) => f.kind))].sort(), ['date', 'place', 'text']);
  assert.match(code([]), /61\.5.*Kjære Kari/);
  assert.doesNotMatch(code(['place']), /61\.5|9\.25/);
  assert.match(code(['place']), /1984/);
  assert.doesNotMatch(code(['date']), /1984/);
  assert.doesNotMatch(code(['text']), /Kari|Bryllup/);
  assert.equal(source.globals.designName, 'Til Kari'); // egen tegning røres ikke
});

test('en signatur som er skjult eller utelatt, følger ikke med', () => {
  const sig = { signatureSource: 'svg', signatureText: 'Kari', signatureSvg: { name: 'Karis navn.svg', aspect: 2, lines: [[[0, 0], [1, 1]]] } };
  assert.equal(prepareShare(setup('schotter', {}, sig), getGenerator).preset.globals.signatureSvg, undefined);
  const shown = prepareShare(setup('schotter', {}, { ...sig, showSignature: true }), getGenerator);
  assert.equal(shown.preset.globals.signatureSvg.lines.length, 1);
  assert.doesNotMatch(JSON.stringify(shown.preset.globals), /Karis navn/);
  const dropped = prepareShare(setup('schotter', {}, { ...sig, showSignature: true }), getGenerator, ['text']).preset.globals;
  assert.deepEqual([dropped.signatureSvg, dropped.showSignature], [undefined, false]);
});

test('det som er for stort for koden, blir meldt', () => {
  const left = [];
  const rings = [Array.from({ length: 900 }, (_, i) => [i, i])];
  compactPreset(setup('schotter', {}, { shapeType: 'custom', customShape: { name: 'x', source: 'svg', rings } }), defaults, defaultGlobals(), left);
  assert.deepEqual(left, ['customShape']);
});

test('hvert tekstfelt er enten vurdert som privat eller teknisk, og feltnavnene finnes', () => {
  const texts = new Set([...GENERATORS.flatMap((g) => g.meta.params), ...GLOBAL_PARAMS, ...MAP_SECTION.params].filter((d) => d.type === 'text').map((d) => d.key));
  for (const k of TECHNICAL_TEXT) assert.ok(texts.has(k), k);
  const kinds = (id) => Object.fromEntries(privateFields(getGenerator(id).meta).map((f) => [f.def.key, f.kind]));
  assert.deepEqual(kinds('starMap'), { place: 'place', lat: 'place', lon: 'place', year: 'date', month: 'date', day: 'date', hour: 'date', minute: 'date' });
  assert.deepEqual(kinds('tideMachine'), { harbour: 'place', startDate: 'date' });
  assert.deepEqual(kinds('seismograph'), { day: 'date', startTime: 'date' });
  assert.deepEqual(kinds('circleMap'), { title: 'place', subtitleText: 'place' });
});

test('alt sketch.js legger i de felles innstillingene, er kjent for kontrollen', () => {
  // En ny nøkkel uten felt i panelet må inn i EXTRA_GLOBALS i core/safePreset.js, ellers forsvinner den ved deling
  const sketch = readFileSync(new URL('../sketch.js', import.meta.url), 'utf8');
  const keys = new Set([...sketch.matchAll(/\bstate\.globals\.([A-Za-z]\w*)/g)].map((m) => m[1]));
  // handFrames deles ikke med vilje: den sier bare hvor motivet ligger akkurat nå (core/followDesign.js)
  const known = new Set([...Object.keys(defaultGlobals()), ...EXTRA_GLOBAL_KEYS, 'handFrames']);
  assert.deepEqual([...keys].filter((k) => !known.has(k)), []);
});

test('alt et lag i stabelen har, overlever kontrollen', () => {
  // makePreset() bestemmer hva et lag består av. Får det et nytt felt, må cleanSetup() kjenne det
  const e = { generatorId: 'schotter', params: {}, enabled: false, shapeArea: 'inside', color: '#00ff00', hand: HAND_STYLES.at(-1), haloMm: 2 };
  const made = makePreset({ generatorId: 'schotter', params: {}, globals: {}, stack: [e, e] });
  assert.deepEqual(Object.keys(made.stack[0]).filter((k) => !(k in e)), [], 'legg det nye feltet i testen');
  assert.deepEqual(cleanSetup(made, getGenerator).stack[0], e);
  assert.equal(cleanSetup({ ...made, stack: [{ ...e, hand: '<b>' }, e] }, getGenerator).stack[0].hand, undefined);
});

test('det som er tatt bort og endret i designvinduet, følger med når tegningen deles', async () => {
  const extra = { areaFills: [{ key: '0:0', x: 20, y: 30, off: true }, { key: 'all', x: 50, y: 60, fillPattern: 'wavy', fillSpacingMm: 2 }], removedPens: [1], handGuidesOff: true, eraseMarks: [[10, 20, 0.05, 1, 3], [30, 40, 2, 1]] };
  const got = await roundTrip(setup('schotter', { removedLayers: ['0'] }, extra));
  for (const [k, v] of Object.entries(extra)) assert.deepEqual(got.globals[k], v, k);
  assert.deepEqual(got.params.removedLayers, ['0']);
  const bad = cleanSetup(setup('schotter', { removedLayers: ['<b>', {}, 1e9] }, { areaFills: [{ key: '__proto__', x: 1, y: 1, off: true }, { key: '0:0', x: 'a', y: 1, off: true }], removedPens: ['x', -1, 99], handGuidesOff: 'ja', eraseMarks: [[1, 2, 3, 1, 'x']] }), getGenerator);
  assert.deepEqual(bad.globals.eraseMarks, [[1, 2, 3, 1]]);
  for (const k of ['areaFills', 'removedPens', 'handGuidesOff']) assert.equal(bad.globals[k], undefined, k);
  assert.equal(bad.params.removedLayers, undefined);
});

test('luft rundt et lag følger med, og eldre koder med skjelett tegner det samme dyret', () => {
  const layer = (over) => ({ generatorId: 'skeletons', params: defaults('skeletons'), ...over });
  const preset = { generatorId: 'skeletons', params: defaults('skeletons'), globals: {}, stack: [layer({ haloMm: 2 }), layer({ haloMm: 9999 })] };
  const back = cleanSetup(expandPreset(compactPreset(preset, defaults, {}), defaults, {}), getGenerator);
  assert.deepEqual(back.stack.map((e) => e.haloMm), [2, 20]);
  assert.equal(back.params.species, defaults('skeletons').species);
  assert.equal(back.params.source, 'photo');
  const old = cleanSetup(expandPreset({ g: 'skeletons', p: {}, G: {} }, defaults, {}), getGenerator);
  assert.equal(old.params.species, 'trex');
  assert.equal(old.params.look, 'built');
});

test('område på kartet, hånd og luft rundt et lag overlever deling', async () => {
  const hand = HAND_STYLES.find((h) => h !== 'none');
  const stack = [{ generatorId: 'streetMap', params: defaults('streetMap') }, { generatorId: 'schotter', params: defaults('schotter'), shapeArea: 'map:sea', hand, haloMm: HALO_MM.at(-1) }];
  const { shapeArea, hand: h, haloMm } = (await roundTrip(setup('streetMap', {}, {}, { stack }))).stack[1];
  assert.deepEqual({ shapeArea, h, haloMm }, { shapeArea: 'map:sea', h: hand, haloMm: HALO_MM.at(-1) });
  assert.equal(layerLook({ shapeArea: 'map:<img>', hand: 'x', color: 'red' }).shapeArea, 'global');
});

test('oppsett fra da kart og bilde delte nøkkelen scaleMode, beholder målestokken', () => {
  const { globals } = cleanSetup({ generatorId: 'streetMap', params: {}, globals: { scaleMode: 'scale' } }, getGenerator);
  assert.equal(globals.mapScaleMode, 'scale');
  assert.equal(globals.scaleMode, 'cover');
});
