// TSP-kunst: fin linje uten kryssinger, og «Forsterk»/«Demp» som bare virker der det males (Urtica 25. des.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { greedyTour, optimizeTour, countCrossings } from '../core/tsp.js';
import { createRng } from '../core/prng.js';
import { createToneMask, paintTone, applyTone, countTone } from '../core/toneBrush.js';
import { runPipeline } from '../core/pipeline.js';
import { getGenerator, defaultParams } from '../generators/index.js';
import { defaultGlobals } from '../core/settings.js';
import { suggestSettings, analyzeImage } from '../core/imageAnalysis.js';

const gen = getGenerator('tspArt');
const length = (pts, t) => t.reduce((a, p, i) => a + Math.hypot(pts[p][0] - pts[t[(i + 1) % t.length]][0], pts[p][1] - pts[t[(i + 1) % t.length]][1]), 0);

/** Jevnt grått bilde (mørkhet ca. 0,6) med en svart firkant til venstre. */
function makeImage(W = 200, H = 100) {
  const data = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = x < 60 ? 0 : 110;
    data.set([v, v, v, 255], (y * W + x) * 4);
  }
  return { id: 'tsp', data, width: W, height: H };
}
function painted(image, mode, x, y, r, strength = 0.8) {
  const m = createToneMask(image.width, image.height);
  paintTone(m, new Float32Array(m.data.length), m.data.slice(), x, y, x, y, r, { mode, strength, softness: 0.2 });
  countTone(m);
  return { ...image, id: `${mode}${x}`, data: applyTone(image.data, image.width, image.height, m), brush: { w: m.w, h: m.h, data: m.data } };
}
function run(image, params = {}) {
  const r = runPipeline({ generator: gen, params: { ...defaultParams(gen), lineSpacingMm: 1, smoothing: 0, edgeDetail: 0, ...params }, globals: { ...defaultGlobals(), paperFormat: 'A5', orientation: 'landscape', enableLineJoining: false, seed: 5 }, inputs: { image } });
  const b = r.paper.boundsMm;
  const pts = r.layers.flatMap((l) => l.polylines).flat();
  return { r, pts, inside: (x0, x1) => pts.filter((p) => (p[0] - b.x) / b.w > x0 && (p[0] - b.x) / b.w < x1) };
}

test('ruten går innom alle punktene én gang, uten kryssinger, og blir kortere av utjevningen', () => {
  const rng = createRng(3);
  for (const n of [3, 5, 9, 40, 1500]) {
    const pts = Array.from({ length: n }, () => [rng.random() * 100, rng.random() * 60]);
    const start = greedyTour(pts);
    assert.equal(new Set(start).size, n);
    const tour = optimizeTour(pts, start.slice(), { kicks: n, rng });
    assert.equal(new Set(tour).size, n);
    assert.equal(countCrossings(pts, tour), 0);
    assert.ok(length(pts, tour) <= length(pts, start) + 1e-6);
    if (n === 1500) assert.ok(length(pts, tour) < length(pts, start) * 0.93);
  }
  // Punkter på linje og i rutenett (like avstander) skal ikke låse seg
  const row = Array.from({ length: 60 }, (_, i) => [i % 30, 0]);
  assert.equal(new Set(optimizeTour(row, greedyTour(row), { kicks: 50, rng })).size, 60);
});

test('Finhet bestemmer antallet punkter, og samme seed gir samme linje', () => {
  const image = makeImage();
  const a = run(image), b = run(image), fine = run(image, { lineSpacingMm: 0.5 });
  assert.deepEqual(a.pts, b.pts);
  const ratio = fine.pts.length / a.pts.length;
  assert.ok(ratio > 3.5 && ratio < 4.5, `halv avstand gir omtrent fire ganger så mange punkter (${ratio})`);
});

test('Forsterk gir tettere linje og Demp glisnere der det males, resten er som før', () => {
  const image = makeImage();
  const base = run(image);
  const count = (o, ...a) => o.inside(...a).length;
  const up = run(painted(image, 'up', 150, 50, 25));
  assert.ok(count(up, 0.65, 0.85) > count(base, 0.65, 0.85) * 1.3, 'forsterket');
  const down = run(painted(image, 'down', 150, 50, 25));
  assert.ok(count(down, 0.65, 0.85) < count(base, 0.65, 0.85) * 0.75, 'dempet');
  // Også det som alt er helt svart, kan forsterkes
  const black = run(painted(image, 'up', 30, 50, 25));
  assert.ok(count(black, 0.05, 0.25) > count(base, 0.05, 0.25) * 1.3, 'forsterket svart');
  // Umalt område: samme punkter som før
  const key = (p) => p.map((v) => v.toFixed(3)).join();
  const before = new Set(base.inside(0, 0.45).map(key));
  for (const o of [up, down]) {
    const pts = o.inside(0, 0.45);
    assert.ok(pts.filter((p) => before.has(key(p))).length > pts.length * 0.95, 'umalt område er urørt');
  }
});

test('penselen treffer riktig sted når bildet er beskåret og speilvendt', () => {
  const image = makeImage();
  const g = { ...defaultGlobals(), paperFormat: 'A5', orientation: 'landscape', enableLineJoining: false, cropLeftPct: 50, flipHorizontal: true };
  const at = (img) => {
    const r = runPipeline({ generator: gen, params: { ...defaultParams(gen), lineSpacingMm: 1, smoothing: 0 }, globals: g, inputs: { image: img } });
    const b = r.paper.boundsMm;
    const n = [0, 0];
    for (const p of r.layers.flatMap((l) => l.polylines).flat()) n[(p[0] - b.x) / b.w < 0.5 ? 0 : 1]++;
    return n;
  };
  // x = 180 av 200 ligger helt til høyre i bildet, altså til venstre når det er speilvendt
  const [l0, r0] = at(image), [l1, r1] = at(painted(image, 'up', 180, 50, 20));
  assert.ok(l1 > l0 * 1.2 && Math.abs(r1 - r0) < r0 * 0.05, `${l0}→${l1}, ${r0}→${r1}`);
});

test('gamle oppsett med antall punkter beholder antallet, og forslaget setter finheten', () => {
  const up = gen.upgradeParams({ pointCount: 900, toneCurve: 1.4 });
  assert.deepEqual(up, { toneCurve: 1.4, densityMode: 'count', points: 900, edgeDetail: 0 });
  const p = { ...defaultParams(gen), ...up, cleanBackground: false, lineMode: 'one', smoothing: 0 };
  const n = runPipeline({ generator: gen, params: p, globals: { ...defaultGlobals(), paperFormat: 'A5' }, inputs: { image: makeImage() } }).layers[0].polylines.flat().length;
  assert.ok(Math.abs(n - 900) < 30, `${n} punkter`);
  const s = suggestSettings(gen, analyzeImage(makeImage()));
  assert.equal(s.params.densityMode, 'spacing');
  assert.ok(s.params.lineSpacingMm >= 0.45 && s.params.lineSpacingMm <= 0.8);
});

/** Mørke felt på hvitt: en U med to lange armer, og en løs firkant et stykke unna. */
function makeParts(W = 200, H = 140) {
  const data = new Uint8ClampedArray(W * H * 4);
  const dark = (x, y) => (x > 20 && x < 100 && y > 90 && y < 120) || (((x > 20 && x < 40) || (x > 80 && x < 100)) && y > 20 && y < 120) || (x > 130 && x < 175 && y > 40 && y < 90);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = dark(x, y) ? 40 : 255;
    data.set([v, v, v, 255], (y * W + x) * 4);
  }
  return { id: 'parts', data, width: W, height: H };
}
const all = (params = {}, globals = {}) => {
  const r = runPipeline({ generator: gen, params: { ...defaultParams(gen), lineSpacingMm: 1, ...params }, globals: { ...defaultGlobals(), paperFormat: 'A5', orientation: 'landscape', seed: 5, ...globals }, inputs: { image: makeParts() } });
  return { b: r.paper.boundsMm, lines: r.layers.flatMap((l) => l.polylines) };
};
/** Hvor mange steder strekene krysser hverandre på ordentlig (samme strek fram og tilbake teller ikke). */
function crossingsIn(lines) {
  const seg = lines.flatMap((pl) => pl.slice(1).map((q, i) => [pl[i], q]));
  const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  let n = 0;
  for (let i = 0; i < seg.length; i++) for (let j = i + 2; j < seg.length; j++) {
    const [a, b] = seg[i], [c, d] = seg[j];
    if (Math.max(a[0], b[0]) < Math.min(c[0], d[0]) || Math.max(c[0], d[0]) < Math.min(a[0], b[0]) || Math.max(a[1], b[1]) < Math.min(c[1], d[1]) || Math.max(c[1], d[1]) < Math.min(a[1], b[1])) continue;
    if (s(a, b, c) * s(a, b, d) < -1e-9 && s(c, d, a) * s(c, d, b) < -1e-9) n++;
  }
  return n;
}

test('TSP-kunst er én hel linje fra start, også når motivet har hvite partier og løse deler (Urtica 28. des.)', () => {
  assert.equal(defaultParams(gen).lineMode, 'one');
  for (const smoothing of [0, 2, 10]) {
    const { lines } = all({ smoothing });
    assert.equal(lines.length, 1, `utjevning ${smoothing}`);
    assert.equal(crossingsIn(lines), 0, `utjevning ${smoothing}: ingen kryssinger`);
  }
  assert.equal(all({ closedLoop: true }).lines.length, 1);
  assert.equal(all({ lineMode: 'several', lineCount: 3 }).lines.length, 3);
  assert.ok(all({ lineMode: 'lift' }).lines.length >= 2, 'den løse firkanten får sin egen linje');
  // Lagret eller delt med den gamle standarden: også én linje
  assert.equal(gen.upgradeParams({ lineMode: 'avoid-background' }).lineMode, 'one');
  assert.equal(all({ lineMode: 'avoid-background' }).lines.length, 1);
});

test('linjen går rundt det hvite mellom armene, ikke tvers over', () => {
  const { b, lines } = all();
  const at = (x, y) => [((x - b.x) / b.w) * 200, ((y - b.y) / b.h) * 140];
  let over = 0;
  for (const pl of lines) for (let i = 1; i < pl.length; i++) {
    const [x0, y0] = at(...pl[i - 1]), [x1, y1] = at(...pl[i]);
    for (let k = 0; k <= 20; k++) {
      const x = x0 + ((x1 - x0) * k) / 20, y = y0 + ((y1 - y0) * k) / 20;
      if (x > 45 && x < 75 && y > 10 && y < 84) { over++; break; }
    }
  }
  assert.equal(over, 0);
});

test('«Form» bøyer linjen langs kanten i stedet for å klippe den i biter', () => {
  const { lines } = all({}, { shapeType: 'circle', shapeOutline: 'none' });
  assert.equal(lines.length, 1);
});

test('utjevningen synes hele veien: linjen blir stadig kortere og roligere', () => {
  const mm = [0, 1, 2, 4, 7, 10].map((smoothing) => all({ smoothing }).lines[0].reduce((a, p, i, l) => a + (i ? Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0));
  for (let i = 1; i < mm.length; i++) assert.ok(mm[i] < mm[i - 1] * 0.97, mm.map(Math.round).join(' '));
});
