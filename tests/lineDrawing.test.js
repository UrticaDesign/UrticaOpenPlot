// En strektegning i bildeverktøyene (Urtica 28. des.: et flettet dyreornament ga doble og kantete streker
// i «Presis strektegning», og «Fargelag» fylte hele figuren og ikke bare det mørke)
import test from 'node:test';
import assert from 'node:assert/strict';
import { runPipeline } from '../core/pipeline.js';
import { defaultGlobals } from '../core/settings.js';
import { getGenerator, defaultParams } from '../generators/index.js';
import { analyzeImage, suggestSettings } from '../core/imageAnalysis.js';
import { paletteOfImage } from '../core/imagePalette.js';

// Lyst papir med en ring (bred strek), en tynn strek tvers gjennom ringen og en svart prikk i midten
const W = 600, H = 400, CX = 300, CY = 200, R = 130, HALF = 2, DOT = 16;
const image = { id: 'ornament', width: W, height: H, data: new Uint8ClampedArray(W * H * 4) };
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const r = Math.hypot(x - CX, y - CY);
    const ink = Math.abs(r - R) <= HALF || r <= DOT || (Math.abs(y - CY - 60) <= 1.2 && Math.abs(x - CX) < 110);
    image.data.set(ink ? [25, 24, 24, 255] : [240, 238, 230, 255], (y * W + x) * 4);
  }
const run = (id, extra = {}) => {
  const generator = getGenerator(id), params = { ...defaultParams(generator), ...extra };
  return runPipeline({ generator, params, globals: { ...defaultGlobals(), orientation: 'landscape' }, inputs: { image }, stack: [{ generator, params, label: id, shapeArea: 'global' }] });
};
// Avstand fra midten av ringen, i piksler i bildet
const radius = (r, q) => {
  const b = r.paper.boundsMm, mm = Math.min(b.w / W, b.h / H);
  return Math.hypot(q[0] - (b.x + b.w / 2), q[1] - (b.y + b.h / 2)) / mm;
};

test('presis strektegning: en tegning får én linje per strek, og en svart prikk får omriss', () => {
  const r = run('preciseLines');
  const pts = r.layers[0].polylines.flat();
  const ring = pts.map((q) => radius(r, q)).filter((d) => d > R - 12 && d < R + 12);
  assert.ok(ring.length > 50, 'ringen er tegnet');
  // Alle punktene ligger midt i streken, ikke langs de to kantene
  const off = ring.map((d) => Math.abs(d - R)).sort((a, b) => a - b);
  assert.ok(off[Math.floor(off.length * 0.9)] < HALF * 0.6, `midt i streken: ${off[Math.floor(off.length * 0.9)]}`);
  const dot = pts.map((q) => radius(r, q)).filter((d) => d < DOT + 6);
  assert.ok(dot.length > 10 && dot.every((d) => d > DOT - 4), 'prikken har omriss, ikke en strek gjennom midten');
});

test('presis strektegning: «Kantene i motivet» gir fortsatt en linje på hver side', () => {
  const r = run('preciseLines', { lineSource: 'edges' });
  const ring = r.layers[0].polylines.flat().map((q) => radius(r, q)).filter((d) => d > R - 12 && d < R + 12);
  const off = ring.map((d) => Math.abs(d - R)).sort((a, b) => a - b);
  assert.ok(off[off.length >> 1] > HALF * 0.6, String(off[off.length >> 1]));
});

test('presis strektegning: «Omrisset av strekene» følger kantene med rene, lukkede linjer', () => {
  const r = run('preciseLines', { lineSource: 'outline' });
  const lines = r.layers[0].polylines;
  const closed = lines.filter((l) => Math.hypot(l[0][0] - l[l.length - 1][0], l[0][1] - l[l.length - 1][1]) < 1e-6);
  assert.ok(closed.length >= 3, `ringen ute og inne, og prikken: ${closed.length}`);
});

for (const strokeStyle of ['zigzag', 'wavy', 'parallelHatch'].filter((k) => getGenerator('colorLayer').meta.params.find((d) => d.key === 'strokeStyle').options.includes(k)))
  test(`fargelag (${strokeStyle}): bare det mørke fylles, papiret inne i figuren står åpent`, () => {
    const r = run('colorLayer', { colorCount: 1, colorIndex: 1, strokeStyle, spacingMm: 0.6 });
    const d = r.layers[0].polylines.flat().map((q) => radius(r, q));
    assert.ok(d.length > 100, 'noe er tegnet');
    assert.ok(d.some((v) => Math.abs(v - R) < HALF + 2), 'ringen er fylt');
    assert.ok(d.some((v) => v < DOT), 'prikken er fylt');
    // Mellom prikken og ringen er det papir, bortsett fra den tynne streken (60 px under midten)
    const b = r.paper.boundsMm, mm = Math.min(b.w / W, b.h / H);
    const stray = r.layers[0].polylines.flat().filter((q) => {
      const v = radius(r, q), dy = (q[1] - (b.y + b.h / 2)) / mm;
      return v > DOT + 8 && v < R - HALF - 8 && Math.abs(dy - 60) > 8;
    });
    assert.ok(stray.length < d.length * 0.01, `${stray.length} av ${d.length} punkter ligger på papiret`);
  });

test('fargene i en tegning: papiret er ikke en farge, heller ikke inne i figuren', () => {
  const pal = paletteOfImage(image, 1);
  assert.equal(pal.length, 1);
  assert.ok(pal[0].lab[0] < 30, `blekket: ${pal[0].lab[0]}`);
});

test('forslagene for en tegning: brede streker faller ikke bort, og svarte partier fylles tett', () => {
  const st = analyzeImage(image);
  assert.ok(st.drawing.type && st.drawing.type !== 'painted', String(st.drawing.type));
  const of = (id) => suggestSettings(getGenerator(id), st, { w: 277, h: 190 }).params;
  const c = of('centerline');
  assert.notEqual(c.imageType, 'engraving');
  assert.notEqual(c.fillHandling, 'ignore');
  const v = of('vectorize');
  assert.equal(v.mode, 'threshold');
  assert.ok(v.fillMode !== 'none' && v.hatchSpacingMm <= 0.6 && v.fillMinRunMm <= 0.5 && v.resolutionMm <= 0.2);
  assert.equal(of('preciseLines').lineSource, 'ink');
  const k = of('colorLayer');
  assert.equal(k.colorCount, 1);
  assert.equal(k.colorIndex, 1);
});

test('midtlinje: en rund, svart prikk blir en liten ring og ikke en stump (pupillene i ornamentet)', () => {
  for (const extra of [{}, { dotOutlines: false }]) {
    const r = run('centerline', extra);
    const dot = r.layers[0].polylines.filter((pl) => pl.every((q) => radius(r, q) < DOT + 6));
    if (extra.dotOutlines === false) {
      assert.ok(!dot.some((pl) => pl.every((q) => radius(r, q) > DOT - 4) && pl.length > 8), 'uten valget: ingen ring');
      continue;
    }
    assert.equal(dot.length, 1, 'én linje rundt prikken');
    assert.ok(dot[0].length > 8 && dot[0].every((q) => radius(r, q) > DOT - 4), 'linjen følger kanten');
    // Ringen og den tynne streken er fortsatt midtlinjer
    const ring = r.layers[0].polylines.flat().map((q) => radius(r, q)).filter((d) => d > R - 12 && d < R + 12);
    const off = ring.map((d) => Math.abs(d - R)).sort((a, b) => a - b);
    assert.ok(ring.length > 50 && off[Math.floor(off.length * 0.9)] < HALF, 'ringen har én linje midt i streken');
  }
});

test('fargelag: også på grått papir (foto av en bokside) er det bare blekket som fylles', () => {
  // Samme tegning på grått papir, slik en avfotografert bokside ser ut
  const grey = { id: 'grey-page', width: W, height: H, data: new Uint8ClampedArray(image.data) };
  // Papiret er mørkere mot den ene kanten (skygge fra bokryggen), og strekene har myke kanter
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const r = Math.hypot(x - CX, y - CY);
      const near = Math.min(Math.abs(Math.abs(r - R) - HALF), Math.abs(r - DOT));
      const paper = 205 - 75 * (x / W);
      const v = image.data[(y * W + x) * 4] > 100 ? (near < 2.5 ? paper - (paper - 40) * (1 - near / 2.5) * 0.7 : paper) : 40;
      grey.data.set([v, v * 0.97, v * 0.92, 255], (y * W + x) * 4);
    }
  const generator = getGenerator('colorLayer');
  const suggested = suggestSettings(generator, analyzeImage(grey), { w: 277, h: 190 }).params;
  const params = { ...defaultParams(generator), ...suggested };
  const r = runPipeline({ generator, params, globals: { ...defaultGlobals(), orientation: 'landscape' }, inputs: { image: grey }, stack: [{ generator, params, label: 'colorLayer', shapeArea: 'global' }] });
  const pts = r.layers[0].polylines.flat();
  const b = r.paper.boundsMm, mm = Math.min(b.w / W, b.h / H);
  assert.ok(pts.some((q) => radius(r, q) < DOT), 'prikken er fylt');
  assert.ok(pts.some((q) => Math.abs(radius(r, q) - R) < HALF + 2), 'ringen er tegnet');
  const stray = pts.filter((q) => {
    const v = radius(r, q), dy = (q[1] - (b.y + b.h / 2)) / mm;
    return (v > DOT + 8 && v < R - HALF - 8 && Math.abs(dy - 60) > 8) || v > R + HALF + 8;
  });
  assert.ok(stray.length < pts.length * 0.01, `${stray.length} av ${pts.length} punkter ligger på papiret`);
});
