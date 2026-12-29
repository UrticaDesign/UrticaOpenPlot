// Løs skyggelegging (core/looseStrokes.js) og håndtegnet uttrykk (core/handDrawn.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FILL_PATTERNS, MIXED_FILLS, fillRings, insideRings } from '../core/fillEngine.js';
import { HANDS as RECIPES, HAND_CURLS, HAND_STYLES, applyHandDrawn, handPreset, randomHand } from '../core/handDrawn.js';
import { LOOSE_STYLES } from '../core/looseStrokes.js';
import { createNoise } from '../core/noise.js';
import { runPipeline } from '../core/pipeline.js';
import { length } from '../core/polyline.js';
import { createRng } from '../core/prng.js';
import { GLOBAL_PARAMS, defaultGlobals } from '../core/settings.js';
import { shadeLines } from '../core/shade.js';
import { GENERATORS, defaultParams, getGenerator } from '../generators/index.js';
import './tracedAll.js'; // strekene i de sporede tegningene

const ink = (list) => list.reduce((s, pl) => s + length(pl), 0);
const square = [[10, 10], [90, 10], [90, 90], [10, 90], [10, 10]];
const HANDS = HAND_STYLES.filter((k) => k !== 'none');
const layer = (polylines, layerIndex = 0) => ({ layerIndex, polylines });

test('løst fyll holder seg i feltet, også rundt hull, og er åpnere enn rette linjer', () => {
  const hole = [[40, 40], [60, 40], [60, 60], [40, 60], [40, 40]];
  const o = { spacingMm: 1.5, angleDeg: 30 };
  const plain = ink(fillRings([square, hole], { ...o, pattern: 'parallel' }, createRng(2), createNoise(2)));
  for (const pattern of LOOSE_STYLES) {
    const draw = () => fillRings([square, hole], { ...o, pattern }, createRng(2), createNoise(2));
    const out = draw();
    assert.deepEqual(out, draw(), pattern);
    for (const [x, y] of out.flat()) assert.ok(insideRings([square, hole], x, y), `${pattern} ${x},${y}`);
    if (pattern !== 'loops') assert.ok(ink(out) < plain * 0.95 && ink(out) > plain * 0.35, `${pattern}: ${ink(out)} mot ${plain}`);
  }
});

test('sikksakk har langt færre pennløft enn løse strøk', () => {
  const count = (pattern) => fillRings([square], { pattern, spacingMm: 1.5, angleDeg: 30 }, createRng(2), createNoise(2)).length;
  assert.ok(count('scribble') * 5 < count('loose'));
});

test('«Blandet» trekker fortsatt mellom de samme mønstrene som før', () => {
  assert.equal(MIXED_FILLS.length, 15);
  assert.deepEqual(FILL_PATTERNS.slice(1, 16), MIXED_FILLS); // «Håndtegnet» står først og er ikke med
});

test('løs skygge ligger på skyggesiden og holder seg på legemet', () => {
  const ball = {
    box: { x: 60, y: 60, w: 80, h: 80 },
    facing(x, y) {
      const [u, v] = [(x - 100) / 40, (y - 100) / 40];
      const q = 1 - u * u - v * v;
      return q > 0 ? { n: [u, v, Math.sqrt(q)], z: Math.sqrt(q) * 40, id: 0, hollow: false } : null;
    },
  };
  for (const shade of LOOSE_STYLES) {
    const p = { shade, lightDeg: 270, lightHeightDeg: 35, shadePct: 100, shadeSpacingMm: 0.8, shadeAngleDeg: 20, castShadow: false };
    const pts = shadeLines(p, [ball]).flat();
    assert.ok(pts.length > 100 && pts.reduce((s, q) => s + q[0], 0) / pts.length > 106, shade);
    assert.ok(pts.every(([x, y]) => Math.hypot(x - 100, y - 100) < 41), shade);
    assert.ok(shadeLines({ ...p, castShadow: true }, [ball]).flat().some(([x, y]) => Math.hypot(x - 100, y - 100) > 44), shade);
  }
});

test('håndtegnet: av som standard, og da er lagene de samme', () => {
  const layers = [layer([square])];
  assert.equal(applyHandDrawn(layers, defaultGlobals(), 1), layers);
  assert.equal(applyHandDrawn(layers, { ...defaultGlobals(), handStyle: 'sketch', handAmountPct: 0 }, 1), layers);
});

test('håndtegnet: strekene flytter seg litt, men tegningen er til å kjenne igjen', () => {
  for (const handStyle of HANDS) {
    const draw = (seed) => applyHandDrawn([layer([square])], { handStyle, handCurls: 0, handGuides: false }, seed)[0].polylines;
    assert.deepEqual(draw(4), draw(4));
    assert.notDeepEqual(draw(4), draw(5));
    const off = draw(4).flat().map(([x, y]) => Math.min(Math.abs(x - 10), Math.abs(x - 90), Math.abs(y - 10), Math.abs(y - 90)));
    assert.ok(Math.max(...off) > 0.1 && Math.max(...off) < 9, `${handStyle} ${Math.max(...off)}`);
    // Hvert av de fire hjørnene er to strøk som møtes omtrent
    if (!RECIPES[handStyle].handCornerRoundMm) assert.ok(draw(4).length >= 4, handStyle);
  }
});

test('håndtegnet: skissen tegner mer strek, og lag, skjermlag og prikker behandles for seg', () => {
  const rows = Array.from({ length: 30 }, (_, i) => [[10, 10 + i * 3], [90, 10 + i * 3]]);
  const g = { handStyle: 'sketch' };
  assert.ok(ink(applyHandDrawn([layer(rows)], g, 1)[0].polylines) > ink(rows) * 1.2);
  const two = [layer(rows), layer(rows, 1), { ...layer(rows, 2), screenOnly: true }];
  const got = applyHandDrawn(two, { ...g, handLayers: '2' }, 1);
  assert.equal(got[0], two[0]);
  assert.notEqual(got[1], two[1]);
  assert.equal(got[2], two[2]);
  const [dot] = applyHandDrawn([layer([[[50, 50], [50.3, 50]]])], g, 1)[0].polylines;
  assert.ok(dot.length === 2 && Math.abs(length(dot) - 0.3) < 0.05);
});

test('håndtegnet: virker på alle algoritmer som ikke trenger bilde eller kart, og på rammen', { timeout: 600000 }, () => {
  const g = { ...defaultGlobals(), seed: 3 };
  for (const gen of GENERATORS) {
    if (gen.meta.usesMap) continue;
    const draw = (more) => runPipeline({ generator: gen, params: defaultParams(gen), globals: { ...g, ...more } });
    const plain = draw({});
    if (plain.missingImage || !plain.layers.length) continue;
    const { paper, layers } = draw({ handStyle: 'playful', ...handPreset('playful') });
    const pts = layers.flatMap((l) => l.polylines.flat());
    assert.ok(pts.length > 1 && pts.every(([x, y]) => x >= 0 && y >= 0 && x <= paper.widthMm && y <= paper.heightMm), gen.meta.id);
    assert.notDeepEqual(layers.map((l) => l.polylines), plain.layers.map((l) => l.polylines), gen.meta.id);
    assert.deepEqual(layers.map((l) => l.layerIndex), plain.layers.map((l) => l.layerIndex), gen.meta.id);
  }
  const frame = (more) => runPipeline({ generator: getGenerator('mondrian'), params: defaultParams(getGenerator('mondrian')), globals: { ...g, showFrame: true, ...more } }).layers.find((l) => l.name === 'Ramme').polylines;
  assert.ok(frame({ handStyle: 'calm' }).flat().length > frame({}).flat().length);
});

test('modulet: hver hånd har en verdi innenfor grensene for hvert felt, og standardverdiene er den rolige hånden', () => {
  const defs = new Map(GLOBAL_PARAMS.map((d) => [d.key, d]));
  const fits = (key, v, who) => {
    const d = defs.get(key);
    assert.ok(d, key);
    if (d.type === 'range') assert.ok(v >= d.min && v <= d.max, `${who} ${key} ${v}`);
    if (d.type === 'select') assert.ok(d.options.includes(v), `${who} ${key} ${v}`);
  };
  for (const style of HANDS) for (const [key, v] of Object.entries(handPreset(style))) fits(key, v, style);
  const g = defaultGlobals();
  for (const [key, v] of Object.entries(handPreset('calm'))) assert.equal(g[key], v, key);
  const rng = createRng(8);
  for (let i = 0; i < 200; i++) for (const [key, v] of Object.entries(randomHand(() => rng.random()))) fits(key, v, 'tilfeldig');
  assert.deepEqual(handPreset('none'), {});
});

test('modulet: hvert felt endrer tegningen', () => {
  const rows = [...Array.from({ length: 40 }, (_, i) => [[10, 10 + i * 4], [100, 10 + i * 4]]), square, Array.from({ length: 80 }, (_, i) => [60 + i, 120 + 9 * Math.sin(i * 1.3)])];
  const base = { handStyle: 'sketch', ...handPreset('sketch'), handGapMm: 1, handCurls: 5, handGuides: true };
  const draw = (o) => JSON.stringify(applyHandDrawn([layer(rows)], { ...base, ...o }, 3, { bounds: { x: 0, y: 0, w: 150, h: 200 } }).map((l) => l.polylines));
  const changes = { handDriftMm: 3, handDriftScaleMm: 90, handShakeMm: 1, handShakeScaleMm: 40, handLazyMm: 2, handBowPct: 90, handTiltDeg: 5, handPressMm: 1.5, handCornersMm: 6, handCornerRoundMm: 5, handEndsMm: 4, handClosePastMm: 12, handHookMm: 3, handLiftMm: 20, handGapMm: 6, handSkipPct: 60, handAgainPct: 100, handAgainCount: 3, handAgainMm: 2, handCurls: 80, handCurlMm: 8, handGuides: false, handGuideMm: 30, handDotsPct: 90, handVariant: 2, handAmountPct: 200, handFade: 'edges' };
  const missing = Object.keys(handPreset('calm')).filter((k) => !(k in changes) && k !== 'handCurlStyle');
  assert.deepEqual(missing, []);
  const same = [];
  for (const [key, v] of Object.entries(changes)) {
    // Korte streker er de eneste som kan bli glemt, og runde former de eneste som går forbi starten
    const more = key === 'handSkipPct' ? { handLiftMm: 0 } : key === 'handClosePastMm' ? { handCornerRoundMm: 5 } : {};
    const short = key === 'handSkipPct' ? rows.map((pl) => pl.map(([x, y]) => [x / 2, y / 2])) : rows;
    const run = (o) => JSON.stringify(applyHandDrawn([layer(short)], { ...base, ...more, ...o }, 3, { bounds: { x: 0, y: 0, w: 150, h: 200 } }).map((l) => l.polylines));
    if (run({}) === run({ [key]: v })) same.push(key);
  }
  assert.deepEqual(same, []);
  assert.equal(new Set(HAND_CURLS.map((handCurlStyle) => draw({ handCurlStyle, handCurls: 80 }))).size, HAND_CURLS.length);
});

test('modulet: bare strekene, eller bare fyll og skygge', () => {
  const rows = [[[10, 10], [90, 10]]];
  const layers = [{ ...layer(rows), name: 'Omriss' }, { ...layer(rows, 1), name: 'Lys og skygge' }, { ...layer(rows, 2), name: 'Fyll 2' }];
  const touched = (handParts) => applyHandDrawn(layers, { handStyle: 'calm', handParts }, 1).map((l, i) => l !== layers[i]);
  assert.deepEqual(touched('all'), [true, true, true]);
  assert.deepEqual(touched('lines'), [true, false, false]);
  assert.deepEqual(touched('shade'), [false, true, true]);
});

test('modulet: hver algoritme på arket kan ha sin egen hånd', () => {
  const e = (id, hand) => ({ generator: getGenerator(id), params: defaultParams(getGenerator(id)), label: id, hand });
  const run = (g, ...hands) => runPipeline({ generator: getGenerator('mondrian'), params: {}, globals: { ...defaultGlobals(), seed: 3, ...g }, stack: [e('mondrian', hands[0]), e('phyllotaxis', hands[1])] }).layers;
  const of = (ls, id) => ls.filter((l) => l.name.startsWith(id)).map((l) => l.polylines);
  const plain = run({});
  const one = run({}, 'global', 'child');
  assert.deepEqual(of(one, 'mondrian'), of(plain, 'mondrian'));
  assert.notDeepEqual(of(one, 'phyllotaxis'), of(plain, 'phyllotaxis'));
  const off = run({ handStyle: 'sketch', ...handPreset('sketch') }, 'none', 'global');
  assert.deepEqual(of(off, 'mondrian'), of(plain, 'mondrian'));
  assert.notDeepEqual(of(off, 'phyllotaxis'), of(plain, 'phyllotaxis'));
});
