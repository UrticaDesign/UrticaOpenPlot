// Avansert skyggelegging (core/advShade.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './tracedAll.js'; // strekene i de sporede tegningene
import { ADV_EXTRAS, LOOK_KEYS, SHADE_LOOKS, applyAdvShade, linkShade, lookChanges, shadeMoreOf } from '../core/advShade.js';
import { SHADE_STYLES } from '../core/light.js';
import { runPipeline } from '../core/pipeline.js';
import { length } from '../core/polyline.js';
import { GLOBAL_SECTIONS, defaultGlobals } from '../core/settings.js';
import { CRAFT_STYLES, STROKE_DEFAULTS, usesStroke } from '../core/shadeStyles.js';
import { inkOf, judgeIdea, measureDesign, shadeIdeas, withShade } from '../core/shadeIdeas.js';
import { defaultParams, getGenerator } from '../generators/index.js';

const b = { x: 20, y: 20, w: 160, h: 160 };
const circle = (x, y, r) => Array.from({ length: 91 }, (_, i) => [x + r * Math.cos((i * 2 * Math.PI) / 90), y + r * Math.sin((i * 2 * Math.PI) / 90)]);
const ball = [{ layerIndex: 0, stackIndex: 0, polylines: [circle(100, 100, 40)] }];
const g = (o = {}) => ({ ...defaultGlobals(), advSource: 'closed', ...o });
const shade = (o, layers = ball) => applyAdvShade(layers, g(o), b, 3).filter((l) => l.shade);
const lines = (o, layers) => shade(o, layers).flatMap((l) => l.polylines);
const ink = (list) => list.reduce((s, pl) => s + length(pl), 0);
const inkIn = (list, cx, cy, r) => list.flat().filter(([x, y]) => Math.hypot(x - cx, y - cy) < r).length;
const draw = (id, globals, params = {}) => runPipeline({ generator: getGenerator(id), params: { ...defaultParams(getGenerator(id)), ...params }, globals: { ...defaultGlobals(), seed: 4, ...globals } });
const paths = (r) => r.layers.map((l) => [l.name, l.polylines]);

test('av som standard, og da røres ingenting', () => {
  assert.equal(defaultGlobals().advSource, 'none');
  assert.equal(applyAdvShade(ball, defaultGlobals(), b, 1), ball);
  const keys = GLOBAL_SECTIONS.flatMap((s) => s.params).filter((d) => d.key).map((d) => d.key);
  assert.equal(new Set(keys).size, keys.length);
  for (const [k, v] of Object.entries(ADV_EXTRAS)) assert.equal(defaultGlobals()[k], v, k);
});

test('en lukket form blir rund, og skyggen ligger bort fra lyset i alle strekmåter', () => {
  for (const advStyle of SHADE_STYLES.filter((k) => k !== 'none')) {
    for (const [advLightDeg, sign] of [[270, 1], [90, -1]]) {
      const pts = lines({ advStyle, advLightDeg }).flat();
      assert.ok(pts.length > 60, advStyle);
      assert.ok((pts.reduce((s, q) => s + q[0], 0) / pts.length - 100) * sign > 5, advStyle);
      assert.ok(pts.every(([x, y]) => Math.hypot(x - 100, y - 100) < 41), advStyle);
    }
  }
  assert.ok(lines({ advBody: 'hollow', advLightDeg: 270 }).flat().reduce((s, q, i, a) => s + q[0] / a.length, 0) < 95, 'en grop har skyggen på motsatt side');
});

test('hvert valg endrer skyggen slik navnet sier', () => {
  const base = { advLightDeg: 270 };
  const plain = lines(base);
  assert.ok(inkIn(lines({ ...base, advMidPct: 60 }), 85, 100, 25) > inkIn(plain, 85, 100, 25) + 20, 'mellomtoner');
  assert.ok(ink(lines({ ...base, advMidPct: 60, advHighlightPct: 10 })) > ink(lines({ ...base, advMidPct: 60, advHighlightPct: 90 })), 'høylys');
  assert.ok(inkIn(lines({ ...base, advReflectPct: 100 }), 137, 100, 8) < inkIn(plain, 137, 100, 8), 'gjenskinn');
  assert.ok(ink(lines({ ...base, advEdgePct: 100 })) > ink(plain) * 1.05, 'kanter');
  assert.ok(ink(lines({ ...base, advHeightPct: 200 })) > ink(plain), 'buer mer');
  assert.ok(ink(lines({ ...base, advStyle: 'cross', advCrossCount: 4 })) > ink(lines({ ...base, advStyle: 'cross' })) * 1.05, 'flere retninger');
  for (const o of [{ advSoftPct: 100 }, { advContrastPct: 200 }, { advTones: 2 }, { advFollowLight: true }, { advLamp: true }]) assert.notDeepEqual(lines({ ...base, ...o }), plain, JSON.stringify(o));
  const cast = lines({ ...base, advCast: true }).flat().filter(([x, y]) => Math.hypot(x - 100, y - 100) > 42);
  assert.ok(cast.length > 10 && cast.every(([x]) => x > 85));
});

test('graverte og håndtegnede strøk: hver innstilling virker, og bare de som brukes, vises', () => {
  const defs = GLOBAL_SECTIONS.flatMap((x) => x.params).filter((d) => d.key in STROKE_DEFAULTS);
  assert.equal(defs.length, Object.keys(STROKE_DEFAULTS).length);
  for (const advStyle of CRAFT_STYLES) {
    const plain = lines({ advStyle });
    for (const d of defs) {
      assert.equal(d.showIf(g({ advStyle })), usesStroke(advStyle, d.key), `${advStyle} ${d.key}`);
      for (const v of [d.min, d.max]) {
        const got = lines({ advStyle, [d.key]: v });
        assert.ok(got.length > 0 && got.flat(2).every(Number.isFinite), `${advStyle} ${d.key}`);
        if (usesStroke(advStyle, d.key)) assert.notDeepEqual(got, plain, `${advStyle} ${d.key} ${v}`);
        else assert.deepEqual(got, plain, `${advStyle} ${d.key} ${v}`);
      }
    }
    assert.notDeepEqual(lines({ advStyle, advWobblePct: 60 }), plain, advStyle);
    assert.deepEqual(lines({ advStyle }), plain, 'samme frø gir samme skygge');
  }
  // Smalere penn trenger flere streker for å bli like bred
  assert.ok(ink(lines({ advStyle: 'engrave', penWidthMm: 0.15 })) > ink(lines({ advStyle: 'engrave', penWidthMm: 0.6 })) * 1.2);
});

test('en lampe midt mellom to kuler lyser på dem fra hver sin kant', () => {
  const two = [{ layerIndex: 0, stackIndex: 0, polylines: [circle(60, 100, 25), circle(140, 100, 25)] }];
  const pts = lines({ advLamp: true, advLightHeightDeg: 90, advLampMm: 40 }, two).flat();
  const mid = (part) => part.reduce((s, q) => s + q[0], 0) / part.length;
  assert.ok(mid(pts.filter((q) => q[0] < 100)) < 57 && mid(pts.filter((q) => q[0] > 100)) > 143);
});

test('tre lag deler den samme skyggen, og «samme lag» gir ingen nye', () => {
  for (const advStyle of ['form', 'cross', 'dots', 'scribble', ...CRAFT_STYLES]) {
    const tones = shade({ advStyle, advLayer: 'tones', advMidPct: 40 });
    assert.deepEqual(tones.map((l) => l.name), ['Skygge: lys tone', 'Skygge: mellomtone', 'Skygge: mørk tone'], advStyle);
    assert.deepEqual(tones.map((l) => l.layerIndex), [1, 2, 3]);
    const one = shade({ advStyle, advLayer: 'own', advMidPct: 40 });
    assert.ok(Math.abs(ink(tones.flatMap((l) => l.polylines)) - ink(one[0].polylines)) < 1e-6, advStyle);
  }
  const same = applyAdvShade(ball, g({ advLayer: 'same' }), b, 3);
  assert.equal(same.length, 1);
  assert.ok(same[0].polylines.length > 5 && ball[0].polylines.length === 1);
});

test('mønstre med egen skygge: uten ekstra valg er tegningen nøyaktig som før, og skyggen tegnes ikke to ganger', () => {
  for (const [id, own] of [['cobbles', { shade: 'form' }], ['shells', { shade: 'scribble', species: 'scallop' }], ['skeletons', { shade: 'cross', source: 'drawn', species: 'cat' }]]) {
    const before = draw(id, {}, own);
    assert.deepEqual(paths(draw(id, { advSource: 'auto' }, own)), paths(before), id);
    const more = draw(id, { advSource: 'auto', advMidPct: 50, advLayer: 'tones' }, own);
    assert.ok(more.layers.filter((l) => l.name?.startsWith('Skygge: ')).length === 3, id);
    assert.ok(!more.layers.some((l) => l.name === 'Lys og skygge'), id);
    // Resten av tegningen er urørt
    assert.deepEqual(paths(more)[0], paths(before)[0], id);
  }
});

test('keltiske knuter: båndene får skygge, ikke rommene mellom dem, og hjelpelinjene blir ikke med', () => {
  const r = draw('celticKnot', { advSource: 'auto' });
  assert.deepEqual(r.layers.map((l) => l.name), ['Knuter', 'Lys og skygge']);
  assert.deepEqual(r.layers[0].polylines, draw('celticKnot', {}).layers[0].polylines);
});

test('skygge etter et bilde følger det mørke, og uten flater sies det fra', () => {
  const data = new Uint8ClampedArray(100 * 100 * 4).fill(255);
  for (let i = 0; i < 1e4; i++) if (i % 100 > 50) data.fill(20, i * 4, i * 4 + 3);
  const run = (inputs) => runPipeline({ generator: getGenerator('phyllotaxis'), params: defaultParams(getGenerator('phyllotaxis')), globals: { ...defaultGlobals(), advSource: 'image' }, inputs });
  const got = run({ image: { id: 'x', data, width: 100, height: 100 } }).layers.find((l) => l.name === 'Lys og skygge').polylines.flat();
  assert.ok(got.length > 50 && got.every(([x]) => x > 95));
  assert.equal(run({}).noShade, true);
  assert.equal(draw('phyllotaxis', { advSource: 'area' }).noShade, false);
});

test('skyggen her og skyggen i mønsteret er den samme, begge veier', () => {
  const entry = (id, params, active = true) => ({ meta: getGenerator(id).meta, params: { ...defaultParams(getGenerator(id)), ...params }, active });
  // Slått på herfra: mønsteret får skygge, og den slås av igjen herfra
  const a = entry('cobbles', {});
  const on = linkShade(g({ advSource: 'auto', advStyle: 'dots', advLightDeg: 90 }), [a]);
  assert.ok(on.own);
  assert.deepEqual([on.params.get(a).shade, on.params.get(a).lightDeg], ['dots', 90]);
  Object.assign(a.params, on.params.get(a));
  assert.equal(linkShade(g({ advSource: 'none' }), [a]).params.get(a).shade, 'none');
  // Skygge som allerede var på, beholdes, og vises her
  const c = entry('cobbles', { shade: 'cross', lightDeg: 10 });
  assert.deepEqual([linkShade(g({ advSource: 'auto' }), [c]).globals.advStyle, linkShade(g({ advSource: 'auto' }), [c]).globals.advLightDeg], ['cross', 10]);
  assert.equal(linkShade(g({ advSource: 'none' }), [c]).params.size, 0);
  assert.equal(linkShade(g({ advSource: 'auto', advStyle: 'loops' }), [c], 'globals').params.get(c).shade, 'loops');
  // Skyggen fra en gammel plansje byttes ut når noe endres her, men ikke bare fordi mønsteret åpnes
  const plate = entry('skeletons', { plateTone: 'plate' });
  assert.equal(linkShade(g({ advSource: 'auto' }), [plate], 'globals').params.get(plate).plateTone, 'light');
  assert.equal(linkShade(g({ advSource: 'auto' }), [plate]).params.get(plate)?.plateTone, undefined);
  // Andre kilder deler bare lyset, og mønstre uten egen skygge røres ikke
  const only = linkShade(g({ advSource: 'image', advLightDeg: 200 }), [c, entry('truchet', {}, false)], 'globals').params;
  assert.deepEqual([...only.values()], [{ lightDeg: 200, lightHeightDeg: 40 }].map((o) => (c.params.lightHeightDeg === 40 ? { lightDeg: 200 } : o)));
});

test('ferdige uttrykk setter gyldige verdier og alltid de samme feltene', () => {
  const defs = Object.fromEntries(GLOBAL_SECTIONS.flatMap((s) => s.params).filter((d) => d.key).map((d) => [d.key, d]));
  for (const id of Object.keys(SHADE_LOOKS)) {
    const change = lookChanges(id);
    assert.deepEqual(new Set(Object.keys(change)), LOOK_KEYS, id);
    for (const [k, v] of Object.entries(change)) {
      if (defs[k].type === 'range') assert.ok(v >= defs[k].min && v <= defs[k].max, `${id} ${k}`);
      if (defs[k].type === 'select') assert.ok(defs[k].options.includes(v), `${id} ${k}`);
    }
    assert.ok(shadeMoreOf(g(change), b), id);
    assert.ok(lines(change).length > 5, id);
  }
});

test('forslag til skygge: målene følger størrelsen på flatene, og alle verdier er gyldige', () => {
  const grid = (r) => {
    const out = [];
    for (let y = b.y + r; y <= b.y + b.h - r; y += 2.2 * r) for (let x = b.x + r; x <= b.x + b.w - r; x += 2.2 * r) out.push(circle(x, y, r));
    return [{ layerIndex: 0, stackIndex: 0, polylines: out }];
  };
  const [small, large] = [measureDesign(grid(4), g(), b), measureDesign(grid(20), g(), b)];
  assert.ok(Math.abs(small.sizeMm - 8) < 0.3 && Math.abs(large.sizeMm - 40) < 0.5);
  const [few, many] = [shadeIdeas(large, g()), shadeIdeas(small, g())];
  const copper = (list) => list.find((i) => i.look === 'copper').globals;
  assert.ok(copper(few).advSpacingMm > copper(many).advSpacingMm);
  const defs = Object.fromEntries(GLOBAL_SECTIONS.flatMap((s) => s.params).filter((d) => d.key).map((d) => [d.key, d]));
  const none = shadeIdeas(measureDesign([{ layerIndex: 0, polylines: [[[30, 30], [90, 40]]] }], g(), b), g());
  assert.ok(none.every((i) => i.globals.advSource === 'area'));
  for (const { look, globals } of [...few, ...many, ...none]) {
    for (const [k, v] of Object.entries(globals)) {
      if (defs[k].type === 'range') assert.ok(v >= defs[k].min && v <= defs[k].max, `${look} ${k} ${v}`);
      if (defs[k].type === 'select') assert.ok(defs[k].options.includes(v), `${look} ${k} ${v}`);
    }
  }
  assert.ok(few.every((i) => i.globals.advLightDeg === undefined), 'lyset som er valgt, røres ikke');
  // For tett skygge får større avstand, og en tom skygge vrakes
  const dense = judgeIdea(few[0], large, large.cover * b.w * b.h * 1.8, b);
  assert.ok(dense.ok && dense.retry.globals.advSpacingMm > few[0].globals.advSpacingMm * 1.5);
  assert.equal(judgeIdea(few[0], large, 1, b).ok, false);
});

test('forslagene tegnes også av mønstre med egen skygge, og målingen er uten skygge', () => {
  const G = getGenerator('cobbles');
  const req = { generatorId: 'cobbles', params: { ...defaultParams(G), shade: 'form' }, globals: { ...defaultGlobals(), seed: 4 }, stack: null };
  const metaOf = (id) => getGenerator(id).meta;
  assert.equal(withShade(req, {}, metaOf, true).params.shade, 'none');
  const change = shadeIdeas({ count: 100, sizeMm: 20, cover: 0.7, straight: 0, ink: 0.1 }, req.globals)[1].globals;
  const next = withShade(req, change, metaOf);
  assert.equal(next.params.shade, change.advStyle);
  assert.equal(next.params.shadeSpacingMm, change.advSpacingMm);
  assert.equal(req.params.shade, 'form');
  assert.ok(inkOf([{ polylines: [[[0, 0], [3, 4]]] }, { screenOnly: true, polylines: [[[0, 0], [9, 0]]] }]) === 5);
});
