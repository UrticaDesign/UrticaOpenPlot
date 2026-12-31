// Tegnemaskinene, instrumentene og bølge-, sand- og væskemønstrene: at de følger maskinen de er oppkalt etter.
import test from 'node:test';
import assert from 'node:assert/strict';
import { getGenerator, defaultParams } from '../generators/index.js';
import { runPipeline } from '../core/pipeline.js';
import { defaultGlobals } from '../core/settings.js';
import { createDemoAudio } from '../core/audioSampler.js';
import { applyStart } from '../core/starts.js';
import { turnsToClose, joint, clipToCircle, ring, hideBehind } from '../core/machine.js';
import { tideHeight, astro, parseDay } from '../core/tides.js';
import { seriesStep } from '../core/series.js';
import { harbourTide, HARBOURS } from '../core/tideHarbours.js';
import { parseTones, modeFor } from '../generators/eidophone.js';

const B = { x: 20, y: 20, w: 170, h: 257 };
const draw = (id, params = {}, extra = {}) => {
  const gen = getGenerator(id);
  return gen.generate({ boundsMm: B, params: { ...defaultParams(gen), ...params }, ...extra });
};
const lines = (layers) => layers.flatMap((l) => l.polylines);
const NEW = ['hootNanny', 'meccanograph', 'cycloidotrope', 'roseEngine', 'geometricChuck', 'ellipsograph', 'pantograph', 'curveTracer', 'harmonicSynth', 'tideMachine', 'faraday', 'eidophone', 'sandTable', 'heleShaw', 'ferrofluid'];
const closed = (pl, tol = 0.05) => Math.hypot(pl[0][0] - pl.at(-1)[0], pl[0][1] - pl.at(-1)[1]) < tol;

test('alle utgangspunkt tegner noe innenfor margen, også med lyd', () => {
  const audioData = createDemoAudio(4);
  for (const id of NEW) {
    const gen = getGenerator(id);
    for (const start of gen.meta.starts) {
      const params = applyStart(gen.meta, defaultParams(gen), start);
      for (const key of Object.keys(start.params)) assert.ok(gen.meta.params.some((d) => d.key === key), `${id}: ukjent felt ${key}`);
      const r = runPipeline({ generator: gen, params, globals: { ...defaultGlobals(), seed: 5 }, inputs: { audioData } });
      assert.ok(r.stats.total.polylines > 0, `${id}: ${start.name}`);
      const { x, y, w, h } = r.paper.boundsMm;
      for (const l of r.layers) for (const pl of l.polylines) for (const [a, b] of pl) assert.ok(a >= x - 1e-6 && a <= x + w + 1e-6 && b >= y - 1e-6 && b <= y + h + 1e-6, `${id}: ${start.name}`);
    }
  }
});

test('alle ytterverdier gir gyldige tall', () => {
  const rng = () => ({ range: (a, b) => (a + b) / 2, random: () => 0.5, int: (a, b) => Math.floor((a + b) / 2), pick: (l) => l[0] });
  const noise = { simplex2: (x, y) => Math.sin(x * 1.3) * Math.cos(y * 1.7) };
  for (const id of NEW) {
    const gen = getGenerator(id);
    for (const def of gen.meta.params.filter((d) => d.type === 'range' && !d.key.startsWith('design'))) for (const v of [def.min, def.max]) {
      for (const pl of lines(draw(id, { [def.key]: v }, { rng: rng(), noise }))) for (const q of pl) assert.ok(Number.isFinite(q[0]) && Number.isFinite(q[1]), `${id} ${def.key}=${v}`);
    }
  }
});

test('tannhjulene står likt igjen etter riktig antall runder', () => {
  assert.equal(turnsToClose([[192, 32], [192, 32]]), 1); // Magic Designer: 192 og 32 tenner
  assert.equal(turnsToClose([[192, 36], [192, 27]]), 9);
  for (const params of [{ copies: 1 }, { copies: 1, teeth1: 36, teeth2: 27 }]) assert.ok(closed(lines(draw('hootNanny', params))[0]));
});

test('leddet ligger like langt fra begge tappene som armene er lange', () => {
  const j = joint([0, 0], [4, 1], 3, 2.5);
  assert.ok(Math.abs(Math.hypot(...j) - 3) < 1e-9 && Math.abs(Math.hypot(j[0] - 4, j[1] - 1) - 2.5) < 1e-9);
  assert.equal(joint([0, 0], [10, 0], 3, 2.5), null);
});

test('meccanograf, kjoks og kjoksens små figurer lukker seg', () => {
  for (const [id, p] of [['meccanograph', {}], ['geometricChuck', { machine: 'pen', loops: 17, turns: 5 }], ['geometricChuck', { machine: 'frame', loops: 6, turns: 4 }], ['geometricChuck', { turns: 3 }]]) for (const pl of lines(draw(id, p))) assert.ok(closed(pl), id);
});

test('kjoksen gir så mange løkker som er valgt', () => {
  const [pl] = lines(draw('geometricChuck', { machine: 'pen', loops: 9, turns: 1, side: 'out', copies: 1, arm2: 40 }));
  const [cx, cy] = [B.x + B.w / 2, B.y + B.h / 2];
  const r = pl.slice(0, -1).map(([x, y]) => Math.hypot(x - cx, y - cy));
  assert.equal(r.filter((v, i) => v > r.at(i - 1) && v >= r[(i + 1) % r.length]).length, 9);
});

test('ellipsografen tegner en ekte ellipse, og stangen er like lang i alle stillinger', () => {
  const [pl] = lines(draw('ellipsograph', { copies: 1, narrowPct: 50 }));
  const xs = pl.map((q) => q[0]);
  const ys = pl.map((q) => q[1]);
  const [a, b] = [(Math.max(...ys) - Math.min(...ys)) / 2, (Math.max(...xs) - Math.min(...xs)) / 2];
  assert.ok(Math.abs(b / a - 0.5) < 0.01);
  const rods = draw('ellipsograph', { copies: 1, narrowPct: 50, rods: 20 }).find((l) => l.name === 'Stang').polylines;
  const len = rods.map(([p, q]) => Math.hypot(p[0] - q[0], p[1] - q[1]));
  assert.ok(Math.max(...len) - Math.min(...len) < 1e-6);
});

test('sandbordet er én eneste linje, også med småløkker og tur og retur', () => {
  for (const p of [{}, { back: true }, { form: 'heart' }, { form: 'snowflake' }, { loops: 12 }]) assert.equal(draw('sandTable', { ...p, border: false })[0].polylines.length, 1);
  const gen = getGenerator('sandTable');
  const r = runPipeline({ generator: gen, params: { ...defaultParams(gen), border: false }, globals: defaultGlobals(), inputs: {} });
  assert.equal(r.stats.total.polylines, 1, 'linjen deles ikke av ryddingen');
});

test('tidevannet: springflo ved ny og full måne, og flo to ganger i døgnet', () => {
  assert.equal(parseDay('2027-02-30'), null);
  assert.equal(parseDay('27.12.2026'), Date.UTC(2026, 11, 27));
  // Nymåne 6. februar 2000 kl. 13:03 UTC og fullmåne 21. januar 2000 kl. 04:40 UTC (NASA)
  const apart = (ms) => {
    const { s, h } = astro(ms);
    return (((s - h) % 360) + 360) % 360;
  };
  const near = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
  assert.ok(near(apart(Date.UTC(2000, 1, 5, 13, 3)), 0) < 8);
  assert.ok(near(apart(Date.UTC(2000, 0, 21, 4, 40)), 180) < 8);
  const H = { M2: 1, S2: 0.4 };
  const range = (day) => {
    const v = Array.from({ length: 150 }, (_, i) => tideHeight(day + i * 600000, H));
    return Math.max(...v) - Math.min(...v);
  };
  assert.ok(range(Date.UTC(2000, 0, 21)) > 2 * range(Date.UTC(2000, 0, 28)));
  let tops = 0;
  const at = (i) => tideHeight(Date.UTC(2027, 0, 1) + i * 600000, H);
  for (let i = 1; i < 14 * 144; i++) if (at(i) > at(i - 1) && at(i) >= at(i + 1)) tops++;
  assert.ok(tops >= 26 && tops <= 28, String(tops));
});

test('integrafen: en firkantbølge blir en trekantbølge', () => {
  const curves = draw('curveTracer', { times: 1, between: 0, periods: 1, separateLayers: true })[0].polylines;
  assert.equal(curves.length, 2);
  const tri = curves[1];
  const at = (u) => tri.reduce((best, q) => (Math.abs(q[0] - (B.x + B.w * u)) < Math.abs(best[0] - (B.x + B.w * u)) ? q : best))[1];
  assert.ok(Math.abs(at(0.25) - (at(0) + at(0.5)) / 2) < 0.5);
  assert.ok(at(0.5) < at(0) - 10);
});

test('toner leses på flere skrivemåter, og høyere toner gir en høyere svingeform', () => {
  const [a4, a5, cs, bb, h, b] = parseTones('A4 a5, C#4 Bb3 H3 B3');
  assert.ok(Math.abs(a4 - 440) < 1e-9 && Math.abs(a5 - 880) < 1e-9 && Math.abs(cs - 277.18) < 0.01 && Math.abs(bb - 233.08) < 0.01);
  assert.equal(h, b);
  assert.deepEqual(parseTones('hallo der'), []);
  assert.ok(modeFor(500, 62)[2] > modeFor(200, 62)[2]);
});

test('twin-elliptisk: motsatt vei gir summen av svingningene som løkker, samme vei gir forskjellen', () => {
  const loops = (against) => {
    const pl = lines(draw('harmonograph', { pendulumType: 'twin-elliptic', swingsBig: 2, swingsSmall: 5, against, detune: 0, damping: 0, durationSec: 10, ellipseBig: 1, ellipseSmall: 1, endsOnLine: false }))[0];
    const [xs, ys] = [pl.map((q) => q[0]), pl.map((q) => q[1])];
    const [cx, cy] = [(Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2];
    const mid = [pl.reduce((s, q) => s + q[0], 0) / pl.length, pl.reduce((s, q) => s + q[1], 0) / pl.length];
    assert.ok(Math.abs(mid[0] - cx) < 20 && Math.abs(mid[1] - cy) < 20);
    const r = pl.slice(0, -1).map(([x, y]) => Math.hypot(x - mid[0], y - mid[1]));
    return r.filter((v, i) => v > r.at(i - 1) && v >= r[(i + 1) % r.length]).length;
  };
  assert.equal(loops('opposite'), 7);
  assert.equal(loops('same'), 3);
});

test('kartet over magnetpendelen gir ett lag for hver magnet, og dekker arket', () => {
  const layers = draw('chaosPendulum', { pendulumMode: 'magnet-basins', magnetCount: 4, basinDetailMm: 4 });
  assert.deepEqual(layers.map((l) => l.layerIndex), [0, 1, 2, 3]);
  assert.ok(layers.every((l) => l.polylines.length > 5));
});

test('linjer skjæres rent av i en sirkel, og rader foran skjuler de bak', () => {
  const [cut] = clipToCircle([[[-10, 0], [0, 0], [10, 0]]], 0, 0, 5);
  assert.deepEqual(cut.map(([x]) => Math.round(x * 1e6) / 1e6), [-5, 0, 5]);
  assert.ok(closed(ring(0, 0, 5)));
  const flat = (y) => [0, 1, 2, 3].map((x) => [x, y]);
  assert.equal(hideBehind([flat(5), flat(1)]).length, 1);
  assert.equal(hideBehind([flat(1), flat(5)]).length, 2);
});

test('en serie på ett ark viser ulike utgaver av hver maskin', () => {
  for (const id of NEW) {
    const gen = getGenerator(id);
    const params = defaultParams(gen);
    if (!(typeof gen.meta.seedless === 'function' ? gen.meta.seedless(params) : gen.meta.seedless)) continue;
    const steps = [0, 1, 2, 3, 4, 5].map((k) => seriesStep({ series: 'variation' }, [{ generator: gen, params }], k, 6));
    const drawn = new Set(steps.map((s) => JSON.stringify(gen.generate({ boundsMm: B, params: s.entries[0].params }))));
    assert.equal(drawn.size, 6, id);
  }
});

test('tidevannet på ekte steder følger Kartverkets tabeller', () => {
  // Kartverkets tidevannstabell i cm over middelvann, hver tredje time fra 1. januar 2027 kl. 00 UTC (CC BY 4.0)
  const TABLE = {
    bergen: [-20, 28, 25, -14, -10, 30, 35, -9, -25, 12, 35, 1, -16, 13, 40, 10, -24, -1, 38, 18, -16, -4, 37, 26, -17, -13, 33, 35, -9, -17, 27, 40, -6, -22, 24, 49, 2, -27, 14, 49, 8, -29, 12, 57, 17, -32, -2, 51, 22, -31, -1, 58, 32, -32, -16, 46, 35],
    lofoten: [-70, -4, 80, 25, -34, 7, 85, 33, -49, -33, 64, 58, -13, -24, 58, 60, -22, -50, 38, 83, 14, -39, 25, 76, 7, -54, 7, 95, 45, -41, -10, 78, 38, -50, -22, 93, 77, -33, -40, 66, 67, -39, -47, 78, 105, -17, -63, 45, 91, -21, -65, 55, 124, 5, -78, 17, 105],
    tromso: [-62, -27, 61, 43, -33, -16, 65, 57, -31, -45, 36, 64, -3, -36, 33, 70, 3, -51, 9, 74, 28, -41, 1, 70, 33, -45, -17, 71, 58, -30, -28, 57, 58, -28, -40, 57, 83, -10, -52, 36, 78, -6, -58, 36, 102, 16, -66, 11, 90, 18, -66, 11, 109, 40, -69, -15, 89],
    svalbard: [-28, -17, 26, 19, -20, -8, 38, 36, -12, -25, 14, 30, -2, -16, 19, 40, 5, -27, -1, 35, 17, -16, 2, 38, 21, -23, -14, 33, 35, -9, -13, 31, 34, -15, -26, 25, 49, 3, -23, 19, 44, -3, -35, 14, 57, 18, -28, 5, 48, 11, -39, -1, 60, 33, -29, -10, 47],
  };
  for (const [id, cm] of Object.entries(TABLE)) {
    const { heights, lags } = harbourTide(id);
    // Tallene gjelder norsk normaltid, én time foran UTC
    const own = cm.map((_, i) => tideHeight(Date.UTC(2027, 0, 1, 1 + 3 * i), heights, lags));
    const mean = (l) => l.reduce((a, v) => a + v, 0) / l.length;
    const off = Math.sqrt(mean(cm.map((v, i) => (v - mean(cm) - own[i] + mean(own)) ** 2)));
    const size = Math.sqrt(mean(cm.map((v) => (v - mean(cm)) ** 2)));
    assert.ok(off < size * 0.2, `${id}: ${off.toFixed(1)} av ${size.toFixed(1)} cm`);
  }
});

test('hvert sted har sitt eget tidevann, og samme målestokk viser hvor stort det er', () => {
  const high = (harbour, sameScale) => {
    const ys = lines(draw('tideMachine', { tide: 'harbour', harbour, sameScale, layout: 'strip', rows: 1, heightMm: 40 })).flat().map((q) => q[1]);
    return Math.max(...ys) - Math.min(...ys);
  };
  const all = Object.keys(HARBOURS);
  assert.equal(new Set(all.map((id) => high(id, true).toFixed(2))).size, all.length);
  assert.ok(high('lofoten', true) > 5 * high('oslo', true));
  assert.ok(high('oslo', false) > 60);
});

test('harmonografen: de nye bevegelsene er av som standard, og hver av dem endrer tegningen', () => {
  const plain = { pendulumType: 'lateral-2', intervalPreset: 'unison', freqX1: 2, freqY1: 2, detune: 0, endsOnLine: false };
  const base = lines(draw('harmonograph', plain))[0];
  const size = (pl, k) => Math.max(...pl.map((q) => q[k])) - Math.min(...pl.map((q) => q[k]));
  for (const pendulumType of ['lateral-2', 'lateral-3', 'rotary-4', 'twin-elliptic']) {
    const still = lines(draw('harmonograph', { ...plain, pendulumType }))[0];
    for (const move of [{ waveDepthPct: 50 }, { skewDeg: 50 }, { glide: 2 }, { planeTurns: 0.5 }, { swaps: 2 }, { slidePct: 150 }, { brake: 'friction' }]) {
      const pl = lines(draw('harmonograph', { ...plain, pendulumType, ...move }))[0];
      assert.ok(pl.every((q) => q.every(Number.isFinite)));
      assert.ok(pl.some((q, i) => Math.hypot(q[0] - still[i][0], q[1] - still[i][1]) > 3), `${pendulumType} ${JSON.stringify(move)}`);
    }
  }
  // Glir arket halvannen figurbredde nedover, blir tegningen mye høyere enn den er bred
  const slid = lines(draw('harmonograph', { ...plain, slidePct: 150 }))[0];
  assert.ok(size(slid, 1) > 1.7 * size(slid, 0));
  assert.ok(Math.abs(size(base, 1) / size(base, 0) - 1) < 0.05);
  // Fem bølger per svingning gir fem blader
  const petals = lines(draw('harmonograph', { ...plain, damping: 0, durationSec: 5, waveDepthPct: 60, waveRate: 5 }))[0];
  const mid = [0, 1].map((k) => petals.reduce((s, q) => s + q[k], 0) / petals.length);
  const r = petals.slice(0, -1).map((q) => Math.hypot(q[0] - mid[0], q[1] - mid[1]));
  assert.equal(r.filter((v, i) => v > r.at(i - 1) && v >= r[(i + 1) % r.length]).length, 5);
  // Tørr friksjon: like stort tap i hver runde. Luft: mindre og mindre tap
  const loss = (brake) => {
    const pl = lines(draw('harmonograph', { ...plain, brake, damping: 0.015 }))[0];
    const at = (n) => pl[n * 500];
    const steps = [at(0), at(1), at(30), at(31)].map((q) => q[1]);
    return Math.abs(steps[0] - steps[1]) / Math.abs(steps[2] - steps[3]);
  };
  assert.ok(Math.abs(loss('friction') - 1) < 0.02);
  assert.ok(loss('air') > 1.5);
});
