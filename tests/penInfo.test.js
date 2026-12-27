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
