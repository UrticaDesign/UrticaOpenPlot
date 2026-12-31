// Fliser som passer sammen, og strektykkelse som varierer. Begge er av som standard.
import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultParams, getGenerator } from '../generators/index.js';
import { defaultGlobals } from '../core/settings.js';
import { runPipeline } from '../core/pipeline.js';
import { aroundTile, MOTIF_TOOLS, NO_TILES, oldTiles, oneTileGlobals, tileMethod, tileNoise, tilePlan } from '../core/tiles.js';
import { createNoise } from '../core/noise.js';
import { length } from '../core/polyline.js';

const draw = (id, globals = {}, params = {}) => {
  const generator = getGenerator(id);
  // Slås linjene sammen, forsvinner endene i skjøten
  return runPipeline({ generator, params: { ...defaultParams(generator), ...params }, globals: { ...defaultGlobals(), enableLineJoining: false, enableDeduplication: false, simplifyToleranceMm: 0, ...globals } });
};

/** Hvor strekene krysser kanten av flisen: [venstre og høyre] eller [topp og bunn], målt langs kanten. */
function crossings(res, plan) {
  const { area } = plan;
  const at = { left: [], right: [], top: [], low: [] };
  for (const l of res.layers) if (!l.screenOnly) for (const pl of l.polylines) for (const [x, y] of [pl[0], pl.at(-1)]) {
    if (Math.abs(x - area.x) < 0.01) at.left.push(y - area.y);
    if (Math.abs(x - area.x - area.w) < 0.01) at.right.push(y - area.y);
    if (Math.abs(y - area.y) < 0.01) at.top.push(x - area.x);
    if (Math.abs(y - area.y - area.h) < 0.01) at.low.push(x - area.x);
  }
  return at;
}
const match = (p, q) => p.filter((v) => q.some((w) => Math.abs(v - w) < 0.08)).length / Math.max(1, p.length);

const AREA = (res) => res.paper.boundsMm;

test('leire, truchet, voronoi og de andre rutene fortsetter på motsatt side av flisen', () => {
  for (const [id, params] of [['cracks', {}], ['truchet', {}], ['truchet', { style: 'hex-arcs' }], ['truchet', { fillMode: 'two-color' }], ['tenPrint', { patternSet: 'curved-arcs' }], ['voronoi', {}], ['voronoi', { mode: 'both', relaxationSteps: 3 }], ['noiseTopo', { islandMask: false }], ['reactionDiffusion', {}], ['circlePacking', { sizeGradientMode: 'uniform' }], ['flowField', {}], ['cracks', { crackMm: 0 }], ['cracks', { cycles: 8, roughPct: 100 }], ['stone', { kind: 'granite' }], ['stone', { kind: 'pebbles' }]]) {
    const generator = getGenerator(id);
    assert.ok(generator.meta.tiles({ ...defaultParams(generator), ...params }), id);
    const g = { tileMode: 'auto', tileAcross: 1, tileShape: 'square', tileFill: false };
    const res = draw(id, g, params);
    const at = crossings(res, tilePlan(AREA(res), g, true));
    const name = `${id} ${JSON.stringify(params)}`;
    assert.ok(at.left.length > 2 && at.top.length > 2, `${name} ${at.left.length} ${at.top.length} ${JSON.stringify(res.paper.boundsMm)} ${JSON.stringify(tilePlan(AREA(res), g, true).area)}`);
    for (const [p, q] of [['left', 'right'], ['top', 'low']]) assert.ok(match(at[p], at[q]) > 0.97 && match(at[q], at[p]) > 0.97, `${name} ${p} ${match(at[p], at[q])} ${match(at[q], at[p])}`);
  }
});

test('alle andre mønstre speiles, så kantene møtes', () => {
  for (const id of ['water', 'cobbles', 'schotter', 'opArt', 'wood']) {
    const params = id === 'wood' ? { cut: 'plank' } : {};
    const g = { tileMode: 'auto', tileAcross: 1, tileShape: 'square', tileFill: false };
    const res = draw(id, g, params);
    assert.equal(res.tile.method, 'mirror', id);
    const plan = tilePlan(AREA(res), g, false);
    const [cx, cy] = [plan.area.x + plan.area.w / 2, plan.area.y + plan.area.h / 2];
    const [w, h] = [(f) => f, (f) => f];
    const sum = (test) => res.layers.filter((l) => !l.screenOnly).flatMap((l) => l.polylines).filter((pl) => pl.every(test)).reduce((s, pl) => s + length(pl), 0);
    const [left, right] = [sum(([x]) => w(x) <= cx + 0.001), sum(([x]) => w(x) >= cx - 0.001)];
    const [top, low] = [sum(([, y]) => h(y) <= cy + 0.001), sum(([, y]) => h(y) >= cy - 0.001)];
    assert.ok(left > 10 && Math.abs(left - right) < 0.02 * left + 1 && Math.abs(top - low) < 0.02 * top + 1, `${id} ${left} ${right} ${top} ${low}`);
  }
});

test('flisene fyller tegneområdet og holder seg innenfor', () => {
  for (const tileShape of ['square', 'area']) for (const tileAcross of [1, 3]) {
    const b = { x: 10, y: 20, w: 190, h: 257 };
    const plan = tilePlan(b, { tileMode: 'auto', tileShape, tileAcross }, true);
    assert.ok(plan.area.x >= b.x - 1e-9 && plan.area.y >= b.y - 1e-9 && plan.area.w <= b.w + 1e-9 && plan.area.h <= b.h + 1e-9);
    if (tileShape === 'square') assert.ok(Math.abs(plan.tile.w - plan.tile.h) < 1e-9);
    const res = draw('stone', { tileMode: 'auto', tileShape, tileAcross, tileFill: false }, { kind: 'pebbles' });
    const area = tilePlan(AREA(res), { tileMode: 'auto', tileShape, tileAcross }, true).area;
    for (const l of res.layers) for (const pl of l.polylines) for (const [x, y] of pl) assert.ok(x > area.x - 0.01 && y > area.y - 0.01 && x < area.x + area.w + 0.01 && y < area.y + area.h + 0.01);
    assert.ok(res.layers.find((l) => l.name.startsWith('Kanten på flisene')).screenOnly);
  }
  assert.equal(tilePlan({ x: 0, y: 0, w: 1, h: 1 }, { tileMode: 'none' }), null);
});

test('støyen er lik på begge sider av skjøten', () => {
  const b = { x: 5, y: 7, w: 80, h: 60 };
  const n = tileNoise(createNoise(4), b);
  for (let k = 0; k < 20; k++) {
    assert.ok(Math.abs(n.at(5, 7 + k * 3, 9) - n.at(85, 7 + k * 3, 9)) < 1e-9);
    assert.ok(Math.abs(n.at(5 + k * 4, 6.999, 9) - n.at(5 + k * 4, 7.001, 9)) < 0.01);
  }
  assert.equal(aroundTile([[6, 8]], b).length, 9);
});

test('tykke hovedlinjer og tynne småstreker, og en strek som er tegnet for hånd', () => {
  const len = (res, name) => res.layers.filter((l) => l.name === name).flatMap((l) => l.polylines).reduce((s, pl) => s + length(pl), 0);
  const plain = draw('leafVeins', {}, { species: 'birch' });
  const long = draw('leafVeins', { fxThickMm: 1.2, fxThickShape: 'long' }, { species: 'birch' });
  const even = draw('leafVeins', { fxThickMm: 1.2, fxThickShape: 'even' }, { species: 'birch' });
  assert.ok(len(long, 'Omriss og hovednerver') > len(plain, 'Omriss og hovednerver') * 2);
  // Tverrnervene går i ett fra sidenerve til sidenerve, så de er ikke de aller korteste strekene
  assert.ok(len(long, 'Fint nett') < len(even, 'Fint nett') * 0.75);
  const hand = draw('spiderWeb', { fxThickMm: 1, fxThickShape: 'hand' });
  assert.ok(hand.layers.every((l) => l.polylines.every((pl) => pl.every((q) => q.every(Number.isFinite)))));
});

/** Største avstand fra strekene i ett felt til strekene i et annet, når feltet flyttes [dx, dy]. */
function mismatch(polys, box, dx, dy) {
  const seen = new Set();
  const cell = 0.5;
  const dots = (pl, f) => { for (let i = 1; i < pl.length; i++) { const n = Math.max(1, Math.ceil(Math.hypot(pl[i][0] - pl[i - 1][0], pl[i][1] - pl[i - 1][1]) / 0.3)); for (let k = 0; k <= n; k++) f(pl[i - 1][0] + ((pl[i][0] - pl[i - 1][0]) * k) / n, pl[i - 1][1] + ((pl[i][1] - pl[i - 1][1]) * k) / n); } };
  for (const pl of polys) dots(pl, (x, y) => { const [c, r] = [Math.floor(x / cell), Math.floor(y / cell)]; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) seen.add(`${c + a},${r + b}`); });
  let all = 0, miss = 0;
  for (const pl of polys) dots(pl, (x, y) => {
    if (x < box.x || x > box.x + box.w || y < box.y || y > box.y + box.h) return;
    all++;
    if (!seen.has(`${Math.floor((x + dx) / cell)},${Math.floor((y + dy) / cell)}`)) miss++;
  });
  return { all, share: miss / Math.max(1, all) };
}
const strokes = (res) => res.layers.filter((l) => !l.screenOnly).flatMap((l) => l.polylines);

test('motiver gjentas likt i alle oppsett, og fyller arket når det er valgt', () => {
  for (const motifLayout of ['brick', 'drop', 'grid']) for (const motifTurn of ['none', 'mirror', 'turn']) {
    const res = draw('spiderWeb', { tileMode: 'motif', motifAcross: 4, motifLayout, motifTurn, tileFill: true });
    const { w, h } = res.tile;
    const b = AREA(res);
    const name = `${motifLayout} ${motifTurn} ${w} ${h}`;
    for (const [dx, dy] of [[w, 0], [0, h]]) {
      const got = mismatch(strokes(res), { x: b.x + 1, y: b.y + 1, w: b.w - dx - 2, h: b.h - dy - 2 }, dx, dy);
      assert.ok(got.all > 100 && got.share < 0.01, `${name} ${JSON.stringify(got)}`);
    }
  }
});

test('én flis alene er like stor som flisen på arket, og kanten passer på motsatt side', () => {
  for (const [id, tileMode, handStyle] of [['voronoi', 'auto', 'none'], ['spiderWeb', 'auto', 'none'], ['opArt', 'mirror', 'none']]) {
    const g = { tileMode, tileAcross: 2, tileShape: 'square', handStyle };
    const sheet = draw(id, g);
    const one = draw(id, oneTileGlobals({ ...defaultGlobals(), ...g, enableLineJoining: false, enableDeduplication: false, simplifyToleranceMm: 0, showFrame: true }, 0));
    const { w, h } = one.tile;
    assert.ok(Math.abs(w - sheet.tile.w) < 1e-6 && Math.abs(h - sheet.tile.h) < 1e-6, `${id} ${w} ${sheet.tile.w}`);
    assert.ok(Math.abs(one.paper.widthMm - w) < 1e-6 && Math.abs(one.paper.heightMm - h) < 1e-6, id);
    for (const pl of strokes(one)) for (const [x, y] of pl) assert.ok(x > -0.01 && y > -0.01 && x < w + 0.01 && y < h + 0.01, `${id} ${x} ${y}`);
    const at = { left: [], right: [], top: [], low: [] };
    for (const pl of strokes(one)) for (const [x, y] of [pl[0], pl.at(-1)]) {
      if (x < 0.01) at.left.push(y);
      if (x > w - 0.01) at.right.push(y);
      if (y < 0.01) at.top.push(x);
      if (y > h - 0.01) at.low.push(x);
    }
    // Et motiv kan ligge fritt fra kanten: da er det ingen streker der på noen av sidene
    for (const [p, q] of [['left', 'right'], ['top', 'low']]) assert.ok((!at[p].length && !at[q].length) || match(at[p], at[q]) > 0.95 && match(at[q], at[p]) > 0.95, `${id} ${p} ${match(at[p], at[q])} ${match(at[q], at[p])}`);
  }
});

test('verktøyene får måten som passer, og gamle oppsett ser ut som før', () => {
  const how = (id, g = {}, params = {}) => { const generator = getGenerator(id); return tileMethod([{ generator, params: { ...defaultParams(generator), ...params } }], { tileMode: 'auto', ...g }); };
  assert.equal(how('voronoi'), 'wrap');
  assert.equal(how('spiderWeb'), 'motif');
  assert.equal(how('opArt'), 'mirror');
  assert.equal(how('calendar'), 'off');
  assert.equal(how('voronoi', { tileMode: 'none' }), null);
  assert.equal(how('voronoi', { tileMode: 'motif' }), 'motif');
  assert.equal(how('voronoi', {}, { designRotateDeg: 20 }), 'mirror');
  // Navnene i listene må finnes, ellers virker de ikke
  for (const id of [...MOTIF_TOOLS, ...NO_TILES]) assert.equal(getGenerator(id).meta.id, id);
  assert.deepEqual(oldTiles({ tileMode: 'auto' }, 'voronoi'), { tileMode: 'mirror', tileFill: false });
  assert.deepEqual(oldTiles({ tileMode: 'auto' }, 'cracks'), { tileMode: 'auto', tileFill: false });
  assert.deepEqual(oldTiles({ tileMode: 'auto', tileFill: true }, 'voronoi'), { tileMode: 'auto', tileFill: true });
});
