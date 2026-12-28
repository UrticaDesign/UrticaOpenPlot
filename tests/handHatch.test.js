// tests/handHatch.test.js — skygge med ekte pennestrøk, og fyll som følger kanten det hører til (28. des.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { insideRings } from '../core/fillEngine.js';
import { applyHandDrawn, handPreset } from '../core/handDrawn.js';
import { HAND_STYLES, handHatch } from '../core/handHatch.js';
import { hatchPicture } from '../core/hatchPicture.js';
import { makeMapView } from '../core/geoProjection.js';
import { MODEL_IDS } from '../core/mesh3d.js';
import { length } from '../core/polyline.js';
import { createRng } from '../core/prng.js';
import { createDepthBuffer, fillTriangle } from '../core/raster.js';
import { getGenerator, defaultParams } from '../generators/index.js';

const ink = (list) => list.reduce((s, pl) => s + length(pl), 0);
const b = { x: 20, y: 20, w: 170, h: 257 };
const model = (params) => {
  const g = getGenerator('meshModel');
  return g.generate({ boundsMm: b, params: { ...defaultParams(g), ...params } });
};
const layer = (list, name) => list.find((l) => l.name === name);
/** Avstanden fra et punkt til nærmeste kant. */
const distance = ([x, y], edges) => {
  let best = Infinity;
  for (const pl of edges) for (let i = 1; i < pl.length; i++) {
    const [[ax, ay], [bx, by]] = [pl[i - 1], pl[i]];
    const [dx, dy] = [bx - ax, by - ay];
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return best;
};

test('pennestrøkene dekker flaten jevnt, holder seg i den og er like hver gang', () => {
  const ring = [[10, 10], [90, 25], [70, 95], [15, 70], [10, 10]];
  const inside = (x, y) => insideRings([ring], x, y);
  for (const set of [...'ABCDEFGHKRV']) for (const joined of [false, true]) for (const angle of [0.3, 1.6, 2.8]) {
    const draw = () => handHatch(inside, { box: { x: 10, y: 10, w: 80, h: 85 }, spacingMm: 1.2, angle, set, joined, rng: createRng(4) });
    const out = draw();
    assert.deepEqual(out, draw());
    const far = out.flat().filter((q) => !inside(...q) && distance(q, [ring]) > 0.4);
    assert.ok(far.length <= out.flat().length * 0.002, `${set} ${angle}: ${far.length} punkter utenfor`);
    // Blekket svarer til den valgte avstanden (flaten er 4400 mm²)
    assert.ok(ink(out) > 2600 && ink(out) < 5200, `${set} ${joined} ${angle}: ${ink(out)}`);
  }
});

test('zigzag løfter pennen langt sjeldnere enn løse strøk', () => {
  const count = (hatchStyle) => layer(model({ hatchStyle }), 'Skygge').polylines.length;
  assert.ok(count('zigzag') * 3 < count('hand'));
});

test('skyggen på et legeme går ikke utenfor omrisset, uansett strøk', () => {
  for (const hatchStyle of [...Object.keys(HAND_STYLES), 'dots', 'ruled']) {
    const list = model({ model: 'dodecahedron', edges: 'silhouette', hatchStyle });
    const [edge] = layer(list, 'Kanter').polylines;
    for (const q of layer(list, 'Skygge').polylines.flat()) assert.ok(insideRings([edge], ...q) || distance(q, [edge]) < 0.6, `${hatchStyle} ${q}`);
  }
});

test('hver måte å tegne på gir sin egen skygge, og mørke flater blir mørkere enn lyse', () => {
  const seen = new Set();
  const shade = (params) => layer(model({ model: 'dodecahedron', ...params }), 'Skygge').polylines;
  for (const hatchStyle of [...Object.keys(HAND_STYLES), 'dots']) {
    seen.add(JSON.stringify(shade({ hatchStyle }).slice(0, 40)));
    assert.notDeepEqual(shade({ hatchStyle }), shade({ hatchStyle, hatchVariant: 2 }), hatchStyle);
    assert.deepEqual(shade({ hatchStyle, hatchVariant: 2 }), shade({ hatchStyle, hatchVariant: 2 }));
    assert.ok(shade({ hatchStyle, hatchLevels: 3, ambient: 0 }).length > shade({ hatchStyle, hatchLevels: 3, ambient: 0.6 }).length, hatchStyle);
  }
  assert.equal(seen.size, Object.keys(HAND_STYLES).length + 1);
});

test('lengde og trykk virker: korte strøk er flere, og strøk kan tegnes to ganger', () => {
  const count = (params) => layer(model({ model: 'cube', hatchStyle: 'rough', ...params }), 'Skygge').polylines.length;
  assert.ok(count({ hatchLengthPct: 50 }) > 1.4 * count({ hatchLengthPct: 150 }));
  assert.equal(count({ hatchTwicePct: 100 }), 2 * count({}));
});

test('to slag strøk sammen: hvert slag i sin del av skyggen, og de endres hver for seg', () => {
  const go = (params) => model({ model: 'dodecahedron', hatchStyle: 'calm', hatch2Style: 'cross', ambient: 0.16, ...params });
  const [one, two] = ['Skygge', 'Skygge 2'];
  assert.equal(layer(go({}), two), undefined);
  const alone = layer(go({}), one).polylines;
  for (const hatchMix of ['dark', 'over', 'faces']) {
    const list = go({ hatchMix });
    assert.ok(layer(list, one).polylines.length && layer(list, two).polylines.length > 20, hatchMix);
    assert.equal(layer(list, two).handMade, true);
    const thin = go({ hatchMix, hatch2SpacingMm: 3, hatch2AngleDeg: 20, hatch2TwicePct: 50, hatch2Uneven: 0 });
    assert.deepEqual(layer(thin, one), layer(list, one), 'det første slaget står stille når det andre endres');
    assert.notDeepEqual(layer(thin, two), layer(list, two));
  }
  assert.deepEqual(layer(go({ hatchMix: 'over' }), one).polylines, alone);
  // I det mørke: flatene deles mellom slagene, og ingen flate får begge
  const dark = go({ hatchMix: 'dark' });
  const cells = (l) => new Set(l.polylines.map((pl) => pl[pl.length >> 1].map((v) => Math.round(v / 12)).join()));
  const [a, c] = [cells(layer(dark, one)), cells(layer(dark, two))];
  assert.ok([...a].filter((k) => c.has(k)).length < 0.25 * Math.min(a.size, c.size));
});

test('hvert slag strøk har sitt eget lille bilde', () => {
  const styles = [...Object.keys(HAND_STYLES), 'dots', 'ruled'];
  assert.deepEqual(styles.sort(), [...getGenerator('meshModel').meta.params.find((d) => d.key === 'hatchStyle').options].sort());
  assert.equal(new Set(styles.map((k) => hatchPicture(k))).size, styles.length);
  for (const k of styles) assert.ok(hatchPicture(k).length < 20000 && !/NaN/.test(hatchPicture(k)), k);
});

test('alle legemene får skygge for hånd', () => {
  for (const id of MODEL_IDS) for (const l of model({ model: id, hatchLevels: 5 })) assert.ok(l.polylines.length && l.polylines.flat(2).every(Number.isFinite), id);
});

test('store trekanter blir ikke større enn de er i dybdebufferen', () => {
  const buf = createDepthBuffer({ x: 0, y: 0, w: 220, h: 220 }, 0.5);
  fillTriangle(buf, [10, 10, 1], [210, 10, 1], [10, 210, 1]);
  const at = (x, y) => buf.w[Math.floor((y - buf.y0) / 0.5) * buf.W + Math.floor((x - buf.x0) / 0.5)];
  assert.equal(at(12, 50), 1);
  assert.equal(at(9, 50), -Infinity);
  assert.equal(at(112, 112), -Infinity);
});

test('«Håndtegnet uttrykk» deler ikke opp strøk som er håndtegnet fra før', () => {
  const g = { handStyle: 'sketch', ...handPreset('sketch') };
  const lines = [[[10, 10], [10, 30]], [[12, 10], [12, 30]]];
  assert.equal(applyHandDrawn([{ layerIndex: 0, name: 'Skygge', polylines: lines, handMade: true }], g)[0].polylines.length, 2);
});

test('kystlinje: fyllet på land går helt ut til strandlinjen på alle sider', () => {
  const view = makeMapView({ lat: 60, lon: 10, radiusKm: 3, scaleMode: 'radius', boundsMm: b });
  const elevation = (lat, lon) => 60 - 40 * Math.hypot((lat - 60) * 111, (lon - 10) * 55.7);
  const lake = Array.from({ length: 25 }, (_, i) => [105 + 6 * Math.cos((i * Math.PI) / 12), 148 + 6 * Math.sin((i * Math.PI) / 12)]);
  const map = { view, elevation, knownCoast: true, project: () => [lake], simplifyMm: 0.1 };
  const g = getGenerator('coastline');
  const go = (params) => g.generate({ boundsMm: b, params: { ...defaultParams(g), hatchLand: true, hatchWater: true, hatchSpacingMm: 1, ...params }, mapData: map, rng: createRng(1) });
  for (const gridResolutionMm of [0.5, 2]) for (const landPattern of ['parallel', 'cross']) {
    const list = go({ gridResolutionMm, landPattern });
    const [shore] = layer(list, 'Kystlinje').polylines;
    const land = layer(list, 'Skravur land').polylines.flat();
    for (const q of land) assert.ok(insideRings([shore], ...q) || distance(q, [shore]) < 0.05, `${gridResolutionMm} ${q}`);
    for (const q of land) assert.ok(Math.hypot(q[0] - 105, q[1] - 148) > 5.8, 'innsjøen er åpen');
    // Fyllet når like langt ut som strandlinjen i alle fire retninger
    for (const k of [0, 1]) for (const end of [Math.min, Math.max]) {
      const [a, c] = [land, shore].map((pts) => end(...pts.map((q) => q[k])));
      assert.ok(Math.abs(a - c) < 1.2, `${landPattern} ${gridResolutionMm}: ${a} mot ${c}`);
    }
  }
});
