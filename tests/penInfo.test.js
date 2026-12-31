// Pennemodulen: bredde fra 0,001 til 100 mm, egen bredde per penn, blekkforbruk og samlet seksjon.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanWidth, readNumber, clampNumber, widestOf, penUsage, PEN_WIDTH_MIN, PEN_WIDTH_MAX } from '../core/penInfo.js';
import { GLOBAL_SECTIONS, PREVIEW_ONLY_KEYS, defaultGlobals } from '../core/settings.js';
import { exportSVG } from '../core/svgExporter.js';
import { exportPDF } from '../core/pdfExporter.js';
import { makePenSet, parsePenSetText, penSetJson } from '../core/penSets.js';
import { analyzeDrawing, makeProfile, parseProfileText } from '../core/penProfile.js';

const line = (y, len = 1000) => [[0, y], [len, y]];
const paper = { widthMm: 210, heightMm: 297, format: 'A4', orientation: 'portrait' };
const layers = [
  { layerIndex: 0, name: 'Lag 1', color: '#111111', polylines: [line(10, 100)] },
  { layerIndex: 1, name: 'Lag 2', color: '#e03131', polylines: [line(20, 100)], penWidthMm: 0.001 },
  { layerIndex: 2, name: 'Lag 3', color: '#1c7ed6', polylines: [line(30, 100)], penWidthMm: 100 },
];

test('bredden leses med komma og punktum, holdes innenfor 0,001–100 og rundes til tre desimaler', () => {
  assert.equal(cleanWidth('0,35'), 0.35);
  assert.equal(cleanWidth('0.1234 mm'), 0.123);
  assert.equal(cleanWidth('0,0001'), PEN_WIDTH_MIN);
  assert.equal(cleanWidth(250), PEN_WIDTH_MAX);
  for (const bad of ['', 'abc', '1,2,3', 0, -1, null, undefined, NaN, '<b>']) assert.equal(cleanWidth(bad, 0.4), 0.4, String(bad));
  assert.ok(Number.isNaN(readNumber('0,3x')));
  assert.equal(clampNumber(12.6, 0, 100, 0), 13);
});

test('SVG og PDF får bredden til hver penn, også 0,001 og 100 mm', () => {
  const svg = exportSVG({ layers, paper, penWidthMm: 0.375 });
  assert.deepEqual([...svg.matchAll(/stroke-width="([^"]+)"/g)].map((m) => Number(m[1])), [0.375, 0.001, 100]);
  const pdf = Buffer.from(exportPDF({ layers, paper, penWidthMm: 0.375, drawingOnly: true })).toString('latin1');
  const widths = [...pdf.matchAll(/^([\d.]+) w$/gm)].map((m) => Number(m[1]));
  assert.deepEqual(widths, [1.063, 0.003, 283.465]);
  assert.equal(widestOf(layers, 0.375), 100);
});

test('blekkforbruket regnes per penn, uten hjelpelag', () => {
  const ls = [
    { layerIndex: 0, polylines: [line(1), line(2)] },
    { layerIndex: 1, polylines: [line(3, 500)] },
    { layerIndex: 2, polylines: [line(4)], screenOnly: true },
  ];
  assert.deepEqual(penUsage(ls), [{ idx: 0, meters: 2, share: null, pens: null }, { idx: 1, meters: 0.5, share: null, pens: null }]);
  assert.deepEqual(penUsage(ls, 1).map((u) => [u.share, u.pens]), [[2, 2], [0.5, 1]]);
});

test('pennesett husker bredden til hver penn med tre desimaler', () => {
  const set = parsePenSetText(penSetJson(makePenSet('Mine', ['#111111', '#e03131'], [0.125, 60], 'A, B')));
  assert.deepEqual(set.pens.map((p) => p.widthMm), [0.125, 60]);
  assert.deepEqual(makePenSet('Like', ['#111111', '#e03131'], 0.3).pens.map((p) => p.widthMm), [0.3, 0.3]);
});

test('profilen husker egne bredder, og sjekken regner med dem', () => {
  const p = makeProfile('Test', { ...defaultGlobals(), penWidths: [null, 0.8] });
  assert.deepEqual(parseProfileText(JSON.stringify(p)).values.penWidths, [null, 0.8]);
  const one = [{ layerIndex: 0, polylines: Array.from({ length: 20 }, (_, i) => line(i, 100)) }];
  const thin = analyzeDrawing(one, paper, 0.4).coverage;
  const wide = analyzeDrawing([{ ...one[0], penWidthMm: 0.8 }], paper, 0.4).coverage;
  assert.ok(wide > thin * 1.8, `${thin} → ${wide}`);
});

test('alt om pennene ligger i én seksjon, og hver innstilling finnes bare ett sted', () => {
  const pens = GLOBAL_SECTIONS.find((s) => s.title === 'Penner og lag');
  const keys = pens.params.map((d) => d.key).filter(Boolean);
  for (const k of ['penType', 'penWidthMm', 'layerCount', 'penInkMeters', 'layerSpeeds', 'penTestStroke', 'allowReverse', 'showPenUpTravel', 'markTravelColor', 'dipEnabled', 'paintDryMinutes']) assert.ok(keys.includes(k), k);
  const all = GLOBAL_SECTIONS.flatMap((s) => s.params).map((d) => d.key).filter(Boolean);
  assert.equal(new Set(all).size, all.length);
  assert.equal(pens.params[0].type, 'part');
  assert.ok(PREVIEW_ONLY_KEYS.has('penInkMeters') && PREVIEW_ONLY_KEYS.has('showPenUpTravel'));
});

// ---- strekbredde og mål på testarket (generators/penTest.js)
const testSheet = async (params, b = { x: 10, y: 10, w: 190, h: 277 }) => {
  const G = await import('../generators/penTest.js');
  const p = Object.fromEntries(G.meta.params.filter((d) => d.key).map((d) => [d.key, d.default]));
  return { layers: G.generate({ boundsMm: b, params: { ...p, ...params } }), testWidths: G.testWidths };
};

test('strekbredde: hvert felt har akkurat den avstanden som står under, i begge retninger', async () => {
  for (const widthRange of ['fine', 'normal', 'broad']) {
    const { layers, testWidths } = await testSheet({ testType: 'line-width', widthRange, includeLabels: false });
    const strokes = layers[0].polylines;
    for (const axis of [0, 1]) {
      // Streker som ligger ved siden av hverandre i samme felt, i rekkefølgen de er laget
      const gaps = new Set();
      for (let i = 1; i < strokes.length; i++) {
        const [a, b] = [strokes[i - 1], strokes[i]];
        const flat = (s) => Math.abs(s[0][axis] - s[1][axis]) < 1e-9;
        const same = Math.abs(Math.min(a[0][1 - axis], a[1][1 - axis]) - Math.min(b[0][1 - axis], b[1][1 - axis])) < 1e-9;
        if (flat(a) && flat(b) && same) gaps.add(Math.round((b[0][axis] - a[0][axis]) * 1000) / 1000);
      }
      for (const d of testWidths(widthRange)) assert.ok(gaps.has(d), `${widthRange}: mangler ${d}`);
    }
  }
});

test('testarket holder seg innenfor tegneområdet på alle vanlige ark', async () => {
  for (const [w, h] of [[85, 128], [128, 190], [190, 277], [277, 190], [277, 400]])
    for (const testType of ['full-sheet', 'line-width', 'scale-check'])
      for (const widthRange of ['fine', 'normal', 'broad']) {
        const { layers } = await testSheet({ testType, widthRange, widthPens: 12 }, { x: 10, y: 10, w, h });
        for (const [x, y] of layers.flatMap((l) => l.polylines.flat()))
          assert.ok(x >= 9.5 && y >= 9.5 && x <= w + 10.5 && y <= h + 10.5, `${testType} ${widthRange} ${w}×${h}: ${x}, ${y}`);
      }
});

test('strekbredde: én rad og ett lag per penn', async () => {
  const { layers } = await testSheet({ testType: 'line-width', widthPens: 5 });
  assert.deepEqual(layers.map((l) => l.layerIndex), [0, 1, 2, 3, 4]);
});

test('mål: kvadratet er like langt som det står, og diagonalene er like lange', async () => {
  const { layers } = await testSheet({ testType: 'scale-check', includeLabels: false });
  const [square, d1, d2] = layers[0].polylines;
  const len = ([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  assert.equal(len(square), 180);
  assert.equal(len(d1), len(d2));
});

test('strekbredde: strekene i filen står nøyaktig der de skal, også når de ligger tett', async () => {
  const { runPipeline } = await import('../core/pipeline.js');
  const { getGenerator, defaultParams } = await import('../generators/index.js');
  const generator = getGenerator('penTest');
  const ends = (pl) => [pl[0], pl.at(-1)].map((p) => p.map((v) => v.toFixed(3)).join()).sort().join('|');
  for (const widthRange of ['fine', 'normal'])
    for (const penLiftMode of ['even', 'ends']) {
      const params = { ...defaultParams(generator), testType: 'line-width', widthRange, includeLabels: false };
      const r = runPipeline({ generator, params, globals: { ...defaultGlobals(), penLiftMode } });
      const drawn = new Set(r.layers[0].polylines.map(ends));
      const wanted = generator.generate({ boundsMm: r.paper.boundsMm, params })[0].polylines;
      assert.equal(wanted.filter((pl) => !drawn.has(ends(pl))).length, 0, `${widthRange} ${penLiftMode}`);
    }
});

// Urtica 31. des.: «Delene/grupper av tester på testarket må bruker kunne slå fra og til etter behov»
const PARTS = ['showWidth', 'showRulers', 'showHatching', 'showCircles', 'showBacklash', 'showInkStart', 'showAlign'];
const only = (...keys) => Object.fromEntries(PARTS.map((k) => [k, keys.includes(k)]));

test('testarket: hver test kan slås av, og det som er igjen, holder seg på arket', async () => {
  const count = (layers) => layers.reduce((n, l) => n + l.polylines.length, 0);
  const all = count((await testSheet({})).layers);
  for (const key of PARTS) assert.ok(count((await testSheet({ [key]: false })).layers) < all, key);
  for (const [w, h] of [[85, 128], [128, 190], [190, 277], [277, 190]])
    for (let m = 0; m < 128; m++) {
      const { layers } = await testSheet(only(...PARTS.filter((_, i) => (m >> i) & 1)), { x: 10, y: 10, w, h });
      for (const [x, y] of layers.flatMap((l) => l.polylines.flat())) assert.ok(x >= 9.5 && y >= 9.5 && x <= w + 10.5 && y <= h + 10.5, `${m.toString(2)} ${w}×${h}: ${x}, ${y}`);
    }
});

test('testarket: hver test alene, og ingen tom penn når innrettingen er av', async () => {
  const none = (await testSheet({ ...only(), includeLabels: false })).layers;
  assert.equal(none.length, 0);
  for (const key of PARTS) assert.ok((await testSheet({ ...only(key), includeLabels: false })).layers.length > 0, key);
  assert.equal((await testSheet({ showAlign: false })).layers.length, 1);
});

test('testarket: oppsett fra før valgene kom, har alle testene', async () => {
  const old = Object.fromEntries(PARTS.map((k) => [k, undefined]));
  assert.deepEqual((await testSheet(old)).layers, (await testSheet({})).layers);
});

test('innretting: to til seks penner holder seg på arket, også på små ark', async () => {
  for (const [w, h] of [[85, 128], [128, 85], [128, 190], [190, 128], [190, 277], [277, 190]])
    for (const testType of ['full-sheet', 'multi-pen-alignment'])
      for (let penCount = 2; penCount <= 6; penCount++) {
        const { layers } = await testSheet({ testType, penCount }, { x: 10, y: 10, w, h });
        for (const [x, y] of layers.flatMap((l) => l.polylines.flat())) assert.ok(x >= 9.99 && y >= 9.99 && x <= w + 10.01 && y <= h + 10.01, `${testType} ${penCount} ${w}×${h}: ${x}, ${y}`);
        // Bare det aller trangeste arket mangler innrettingen når alle testene er på
        if (h > 128 || testType !== 'full-sheet') assert.equal(layers.length, penCount, `${testType} ${penCount} ${w}×${h}`);
      }
});
