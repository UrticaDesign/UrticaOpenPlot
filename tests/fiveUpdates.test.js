// Rette terskellinjer, sashiko av et navn, stjernenett, planetløkker og tapetmønstre
import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultParams, getGenerator } from '../generators/index.js';
import { fields, isVowel, letters, stitches, threads, wordBits } from '../core/hitomezashi.js';
import { runPipeline } from '../core/pipeline.js';
import { backwards, dateOf, dayNumber, fromEarth, onSky, turned } from '../core/planets.js';
import { applyStart } from '../core/starts.js';
import { defaultGlobals } from '../core/settings.js';
import { tilePlan } from '../core/tiles.js';
import { WALLPAPER, applyMove, bestFit, clipToField } from '../core/wallpaperGroups.js';
import { bridges, nearestLinks } from '../generators/starNet.js';
import { periodOf } from '../generators/planetLoops.js';

const draw = (id, params = {}, globals = {}, inputs = {}) => {
  const generator = getGenerator(id);
  return runPipeline({ generator, params: { ...defaultParams(generator), ...params }, globals: { ...defaultGlobals(), penLiftMode: 'ends', seed: 3, ...globals }, inputs, getGenerator });
};
const lines = (res) => res.layers.filter((l) => !l.screenOnly).flatMap((l) => l.polylines);
const ink = (list) => list.reduce((s, pl) => s + pl.slice(1).reduce((t, q, i) => t + Math.hypot(q[0] - pl[i][0], q[1] - pl[i][1]), 0), 0);

// ---- Rette terskellinjer
/** Et bilde som går fra svart til venstre til hvitt til høyre. */
const ramp = (w = 200, h = 100) => ({ width: w, height: h, data: Uint8ClampedArray.from({ length: w * h * 4 }, (_, i) => (i % 4 === 3 ? 255 : (((i >> 2) % w) * 255) / (w - 1))) });
const photo = { blurRadiusPx: 0, scaleMode: 'stretch', contrast: 1, enableLineJoining: false };

test('rette linjer er helt rette, ender på terskelen og blir færre i det lyse', () => {
  const one = draw('squiggleCam', { lineLook: 'straight', toneSteps: '1', drawFrom: 0.5, smoothingMm: 0 }, photo, { image: ramp() });
  const b = one.paper.boundsMm;
  const all = lines(one);
  assert.ok(all.length > 50);
  for (const pl of all) {
    assert.equal(pl.length, 2);
    assert.ok(Math.abs(pl[0][1] - pl[1][1]) < 1e-6, 'vannrett');
  }
  const ends = all.map((pl) => (Math.max(pl[0][0], pl[1][0]) - b.x) / b.w);
  assert.ok(Math.max(...ends) - Math.min(...ends) < 0.01, 'alle slutter ved samme mørkhet');
  // Med fire toner er det flere linjer til venstre enn til høyre
  const four = lines(draw('squiggleCam', { lineLook: 'straight', toneSteps: '4' }, photo, { image: ramp() }));
  const at = (x) => four.filter((pl) => Math.min(pl[0][0], pl[1][0]) < b.x + b.w * x && Math.max(pl[0][0], pl[1][0]) > b.x + b.w * x).length;
  assert.ok(at(0.1) > at(0.45) && at(0.45) > at(0.7) && at(0.97) === 0, [at(0.1), at(0.45), at(0.7), at(0.97)].join());
  // Kryssende linjer kommer bare i det mørke
  const cross = lines(draw('squiggleCam', { lineLook: 'cross', crossFrom: 0.7 }, photo, { image: ramp() })).filter((pl) => Math.abs(pl[0][0] - pl.at(-1)[0]) < 1e-6);
  assert.ok(cross.length > 5 && cross.every((pl) => pl[0][0] < b.x + b.w * 0.45));
});

test('eldre oppsett uten valget tegner bølger som før', () => {
  const g = getGenerator('squiggleCam');
  const { lineLook, ...old } = defaultParams(g);
  assert.equal(lineLook, 'wave');
  const run = (params) => runPipeline({ generator: g, params, globals: { ...defaultGlobals(), ...photo }, inputs: { image: ramp() } }).layers.map((l) => l.polylines);
  assert.deepEqual(run(old), run(defaultParams(g)));
});

// ---- Sashiko av et navn
test('bokstavene blir til sting: vokal 1, konsonant 0, og ulike ord skilles med fem sting', () => {
  assert.deepEqual(wordBits('Åse Bø!'), [1, 0, 1, 0, 1]);
  assert.deepEqual(letters('Anne-Marie 2'), [...'annemarie']);
  assert.ok(isVowel('é') && isVowel('ö') && !isVowel('ñ'));
  const names = ['Kari', 'Nora', 'Erik', 'Livø', 'Livö', 'Mai', 'Ola', 'Ole', 'Odd'];
  assert.deepEqual(wordBits('Kari'), wordBits('Nora'));
  assert.equal(new Set(names.map((n) => wordBits(n, 'five').join(''))).size, names.length);
});

test('stingene danner hele tråder: hvert sting er med én gang, og feltene dekker annenhver rute', () => {
  const grid = { cols: 17, rows: 23 };
  const st = stitches({ ...grid, rowBits: wordBits('brennesle'), colBits: wordBits('urtica') });
  let count = 0;
  for (let j = 1; j < grid.rows; j++) for (let i = 0; i < grid.cols; i++) if (st.across(i, j)) count++;
  for (let i = 1; i < grid.cols; i++) for (let j = 0; j < grid.rows; j++) if (st.down(i, j)) count++;
  assert.equal(threads(grid, st).reduce((s, t) => s + t.length - 1, 0), count);
  const area = (r) => r.slice(1).reduce((s, q, i) => s + r[i][0] * q[1] - q[0] * r[i][1], 0) / 2;
  const parts = fields(grid, st);
  const covered = parts.flat().reduce((s, r) => s + area(r), 0);
  assert.ok(covered > 0.3 * 17 * 23 && covered < 0.7 * 17 * 23, String(covered));
  assert.ok(parts.length > 3 && parts.every((rings) => rings.length && rings.every((r) => String(r[0]) === String(r.at(-1)))));
});

test('speilet navnemønster er likt på begge sider, og navnet står under', () => {
  const res = draw('nameSashiko', { word: 'Astrid', mirror: true, code: 'five', showWord: false, frame: false });
  const b = res.paper.boundsMm;
  const seg = (f) => new Set(lines(res).flatMap((pl) => pl.slice(1).map((q, i) => [pl[i], q].map(([x, y]) => `${f(x).toFixed(2)},${y.toFixed(2)}`).sort().join(' '))));
  assert.deepEqual([...seg((x) => 2 * b.x + b.w - x)].sort(), [...seg((x) => x)].sort());
  const named = draw('nameSashiko');
  const text = named.layers.find((l) => l.name === 'Navn').polylines.flat().map((q) => q[1]);
  assert.ok(Math.min(...text) > Math.max(...named.layers[0].polylines.flat().map((q) => q[1])));
});

test('et utgangspunkt beholder navnet som er skrevet', () => {
  const { meta } = getGenerator('nameSashiko');
  const next = applyStart(meta, { ...defaultParams({ meta }), word: 'Livø', wordDown: 'Mai' }, meta.starts[1]);
  assert.deepEqual([next.word, next.wordDown, next.roundPct], ['Livø', 'Mai', 100]);
});

// ---- Stjernenett
test('stjernenettet binder bare til de nærmeste, og alt kan bindes sammen', () => {
  const pts = Array.from({ length: 90 }, (_, i) => [(i * 37.7) % 100, (i * 61.3) % 140]);
  const links = nearestLinks(pts, 2, 200);
  for (const [i, j, d] of links) {
    const rank = (a) => pts.filter((q, k) => k !== a && Math.hypot(q[0] - pts[a][0], q[1] - pts[a][1]) < d - 1e-9).length;
    assert.ok(rank(i) < 2 || rank(j) < 2);
  }
  const all = [...links, ...bridges(pts, links)];
  const seen = new Set([0]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const [i, j] of all) if (seen.has(i) !== seen.has(j)) { seen.add(i).add(j); grew = true; }
  }
  assert.equal(seen.size, pts.length);
  assert.ok(nearestLinks(pts, 8, 12).every((l) => l[2] <= 12));
});

test('linjene i stjernenettet ender i kanten av stjernene', () => {
  const res = draw('starNet', { starStyle: 'star', starMm: 5, sizeSpreadPct: 0 }, { enableLineJoining: false });
  const stars = res.layers.find((l) => l.name === 'Stjerner').polylines;
  const gap = ([x, y]) => Math.min(...stars.flatMap((s) => s.slice(1).map((q, i) => {
    const [a, d] = [s[i], [q[0] - s[i][0], q[1] - s[i][1]]];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * d[0] + (y - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2)));
    return Math.hypot(a[0] + d[0] * t - x, a[1] + d[1] * t - y);
  })));
  for (const pl of res.layers.find((l) => l.name === 'Nett').polylines.slice(0, 60)) for (const q of [pl[0], pl.at(-1)]) assert.ok(gap(q) < 0.06, String(gap(q)));
});

// ---- Planetløkker
test('planetene står der de sto: opposisjoner, konjunksjoner og baklengs gang på kjente datoer', () => {
  const from = dayNumber(2020, 1, 1);
  const to = dayNumber(2026, 1, 1);
  const meets = (planet, offset) => {
    const out = [];
    const side = (d) => turned(onSky('sun', d)[0] + offset, onSky(planet, d)[0]);
    for (let d = from; d < to; d++) if (Math.abs(side(d)) < 5 && side(d) * side(d + 1) <= 0) out.push(d);
    return out;
  };
  const near = (list, dates) => dates.forEach((q) => assert.ok(list.some((d) => Math.abs(d - dayNumber(...q)) <= 1), q.join('-')));
  near(meets('mars', 180), [[2020, 10, 13], [2022, 12, 8], [2025, 1, 16]]);
  near(meets('jupiter', 180), [[2022, 9, 26], [2023, 11, 3], [2024, 12, 7]]);
  near(meets('saturn', 180), [[2022, 8, 14], [2023, 8, 27], [2024, 9, 8]]);
  near(meets('venus', 0), [[2020, 6, 3], [2022, 1, 9], [2023, 8, 13], [2025, 3, 23]]);
  assert.ok(Math.abs(Math.hypot(...fromEarth('mars', dayNumber(2020, 10, 6))) - 0.415) < 0.002, 'Mars var 0,415 ganger jordens avstand fra solen unna 6. oktober 2020');
  const [first] = backwards('mars', from, to);
  assert.ok(Math.abs(first[0] - dayNumber(2020, 9, 9)) <= 2 && Math.abs(first[1] - dayNumber(2020, 11, 14)) <= 2);
  assert.deepEqual(dateOf(dayNumber(1984, 2, 29)), [1984, 2, 29]);
});

test('perioden kan være hele år, til i dag eller mellom to datoer, også når de er byttet om', () => {
  const p = { ...defaultParams(getGenerator('planetLoops')), startYear: 1990, startMonth: 2, startDay: 31 };
  assert.deepEqual(periodOf(p).map(dateOf), [[1990, 2, 28], [1998, 2, 28]]);
  assert.deepEqual(dateOf(periodOf({ ...p, period: 'today' }, new Date(2026, 11, 31, 23))[1]), [2026, 12, 31]);
  const back = periodOf({ ...p, period: 'dates', endYear: 1980, endMonth: 5, endDay: 1 });
  assert.ok(back[0] < back[1]);
  for (const view of ['above', 'sky']) assert.ok(ink(lines(draw('planetLoops', { ...p, view, period: 'dates', endYear: 1990, endMonth: 2, endDay: 28 }))) > 0, view);
});

test('hver planet får plass på arket, sett ovenfra og på himmelen', () => {
  for (const planet of ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune']) for (const view of ['above', 'sky']) {
    const res = draw('planetLoops', { planet, view });
    const { x, y, w, h } = res.paper.boundsMm;
    const pts = res.layers.flatMap((l) => l.polylines).flat();
    assert.ok(ink(lines(res)) > 300 && pts.every((q) => q[0] > x - 0.1 && q[1] > y - 0.1 && q[0] < x + w + 0.1 && q[1] < y + h + 0.1), `${planet} ${view}`);
  }
});

// ---- Tapetmønstre
const cross = (a, b, q) => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]);
const within = (poly, q) => new Set(poly.map((a, i) => Math.sign(cross(a, poly[(i + 1) % poly.length], q)))).size === 1;

test('de sytten gruppene: feltene dekker hver flekk nøyaktig én gang, og flyttingene hører sammen', () => {
  assert.equal(Object.keys(WALLPAPER).length, 17);
  const same = (m) => m.map((v, i) => (i < 4 ? v + 0 : Math.round((((v % 1) + 1) % 1) * 12) % 12)).join();
  for (const [id, g] of Object.entries(WALLPAPER)) {
    for (let k = 0; k < 150; k++) {
      const q = [(k * 0.7548776662 + 0.021) % 1, (k * 0.5698402910 + 0.013) % 1];
      let n = 0;
      for (const op of g.ops) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (within(g.field.map((c) => { const [u, v] = applyMove(op, c); return [u + i, v + j]; }), q)) n++;
      assert.equal(n, 1, `${id} ${q}`);
    }
    // To flyttinger etter hverandre gir alltid en av de andre
    const set = new Set(g.ops.map(same));
    assert.equal(set.size, g.ops.length, id);
    for (const a of g.ops) for (const b of g.ops) {
      const o = applyMove(a, [b[4], b[5]]);
      assert.ok(set.has(same([a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], ...o])), id);
    }
  }
});

test('motivet holder seg i feltet sitt, og klippes i kanten når det er større', () => {
  const field = [[0, 0], [30, 0], [0, 40]];
  const square = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]];
  const { at, scale } = bestFit(field, square);
  // Det største kvadratet i en rettvinklet trekant med kateter 30 og 40 har side 30·40/70
  assert.ok(Math.abs(2 * scale - 1200 / 70) < 0.1, String(scale));
  const big = square.map(([x, y]) => [at[0] + x * scale * 3, at[1] + y * scale * 3]);
  for (const pl of clipToField(big, field)) for (const [x, y] of pl) assert.ok(x > -1e-6 && y > -1e-6 && x / 30 + y / 40 < 1 + 1e-6);
});

test('alle gruppene og motivene gir en tegning, og et eget design blir motivet', () => {
  for (const group of Object.keys(WALLPAPER)) assert.ok(ink(lines(draw('wallpaper', { group }))) > 800, group);
  for (const motif of ['vine', 'paisley', 'fan', 'waves', 'flag', 'text']) assert.ok(ink(lines(draw('wallpaper', { motif }))) > 800, motif);
  const design = { id: 'd', name: 'strek.svg', kind: 'svg', layers: [{ polylines: [[[0, 0], [40, 0]]] }] };
  const own = lines(draw('wallpaper', { motif: 'own', group: 'p1' }, {}, { designData: design }));
  assert.ok(own.length > 5 && own.every((pl) => Math.abs(pl[0][1] - pl.at(-1)[1]) < 1e-6), 'strekene er motivet fra filen');
  assert.deepEqual(lines(draw('wallpaper', { motif: 'own' })), lines(draw('wallpaper', { motif: 'vine' })), 'uten fil vises ranken');
  assert.equal(draw('wallpaper', { colors: 'mirror' }).layers.length, 2);
  assert.equal(draw('wallpaper', { colors: 'turn', group: 'p6' }).layers.length, 6);
});

test('tapet og navnesashiko fortsetter på den andre siden av en flis', () => {
  for (const [id, params] of [...Object.keys(WALLPAPER).map((group) => ['wallpaper', { group, motif: 'fan', motifPct: 170, clip: false }]), ['nameSashiko', { showWord: false, word: 'Urtica' }]]) {
    const generator = getGenerator(id);
    assert.ok(generator.meta.tiles({ ...defaultParams(generator), ...params }), id);
    const g = { tileMode: 'auto', tileAcross: 1, tileShape: 'square', tileFill: false, enableLineJoining: false, enableDeduplication: false, simplifyToleranceMm: 0 };
    const res = draw(id, params, g);
    const { area } = tilePlan(res.paper.boundsMm, g, true);
    const ends = lines(res).flatMap((pl) => [pl[0], pl.at(-1)]);
    const side = (axis, v) => ends.filter((q) => Math.abs(q[axis] - v) < 0.005).map((q) => q[1 - axis]);
    for (const [axis, a, b] of [[0, area.x, area.x + area.w], [1, area.y, area.y + area.h]]) {
      const [p, q] = [side(axis, a), side(axis, b)];
      const match = p.filter((v) => q.some((w) => Math.abs(v - w) < 0.1)).length;
      assert.ok(p.length && match / p.length > 0.95, `${id} ${params.group} ${axis} ${match}/${p.length}`);
    }
  }
});

test('kopiene i en serie viser hver sin lesemåte, planet og symmetri', () => {
  for (const id of ['nameSashiko', 'planetLoops', 'wallpaper']) {
    const res = draw(id, {}, { series: 'variation', multiUpCols: 1, multiUpRows: 3 });
    const { y, h } = res.paper.boundsMm;
    const [a, b, c] = [0, 1, 2].map((k) => ink(lines(res).filter((pl) => Math.floor(((pl[0][1] - y) / h) * 3) === k)).toFixed(1));
    assert.ok(+a > 50 && +c > 50 && a !== b && b !== c, `${id} ${a} ${b} ${c}`);
  }
});
