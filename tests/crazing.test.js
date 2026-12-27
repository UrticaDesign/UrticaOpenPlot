// Krakelert glasur og batikk (core/crazing.js og generators/crazing.js): sprekker som vokser, gjenstander, voks og foto.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crackField, growCracks, motifs, MOTIFS, ringTest, vessel, VESSELS } from '../core/crazing.js';
import { createNoise } from '../core/noise.js';
import { runPipeline } from '../core/pipeline.js';
import { createRng } from '../core/prng.js';
import { defaultGlobals } from '../core/settings.js';
import { surfaceDemo } from '../core/surfaceDemo.js';
import { defaultParams, getGenerator } from '../generators/index.js';

const G = getGenerator('crazing');
const draw = (params = {}, image = null) => runPipeline({ generator: G, params: { ...defaultParams(G), ...params }, globals: defaultGlobals(), inputs: { image } });
const lines = (r) => r.layers.flatMap((l) => l.polylines);
const named = (r, name) => r.layers.find((l) => l.name === name)?.polylines ?? [];
const total = (list) => list.reduce((s, pl) => s + pl.reduce((m, q, i) => (i ? m + Math.hypot(q[0] - pl[i - 1][0], q[1] - pl[i - 1][1]) : 0), 0), 0);
const b = { x: 0, y: 0, w: 120, h: 160 };
const grow = (o = {}, field = {}) => growCracks(crackField(b, field), { size: 18, rng: createRng(3), noise: createNoise(3), ...o });
const toLine = (pl, [x, y]) => Math.min(...pl.slice(1).map((q, i) => {
  const [p, d] = [pl[i], [q[0] - pl[i][0], q[1] - pl[i][1]]];
  const t = Math.max(0, Math.min(1, ((x - p[0]) * d[0] + (y - p[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1)));
  return Math.hypot(p[0] + d[0] * t - x, p[1] + d[1] * t - y);
}));

test('hver sprekk ender ved en eldre sprekk eller en kant', () => {
  const list = grow();
  assert.ok(list.length > 25, `${list.length}`);
  let loose = 0;
  list.forEach(({ pts }, i) => {
    for (const q of [pts[0], pts.at(-1)]) {
      const edge = Math.min(q[0], q[1], b.w - q[0], b.h - q[1]);
      if (Math.min(edge, ...list.slice(0, i).map((o) => toLine(o.pts, q))) > 1.2) loose++;
    }
  });
  assert.ok(loose <= list.length * 0.04, `${loose} løse ender av ${list.length * 2}`);
});

test('avstanden mellom sprekkene følger tallet i mm', () => {
  for (const size of [6, 12, 25]) {
    const l = total(grow({ size }).map((q) => q.pts));
    const got = (2 * b.w * b.h) / l;
    assert.ok(got > size * 0.7 && got < size * 1.6, `${size}: ${got}`);
  }
});

test('i krøllet stoff ligger sprekkene mest på langs av krøllene', () => {
  const along = (pull) => {
    let [u, v] = [0, 0];
    for (const { pts } of grow({}, { pull, angle: 0 })) for (let i = 1; i < pts.length; i++) u += Math.abs(pts[i][0] - pts[i - 1][0]), v += Math.abs(pts[i][1] - pts[i - 1][1]);
    return Math.max(u, v) / Math.min(u, v);
  };
  assert.ok(along(1) > along(0) * 1.4, `${along(1)} ${along(0)}`);
});

test('sprekkene i batikk kommer bare der det er voks', () => {
  for (const motif of MOTIFS.filter((m) => m !== 'none')) {
    const { rings } = motifs(motif, b, { size: 40, rng: createRng(1), noise: createNoise(1) });
    assert.ok(rings.length > 2, motif);
    const on = ringTest(rings);
    for (const waxed of [on, (x, y) => !on(x, y)]) {
      const list = growCracks(crackField(b, { inside: waxed }), { size: 9, rng: createRng(1), noise: createNoise(1) });
      const mid = list.map(({ pts }) => pts[pts.length >> 1]);
      assert.ok(mid.length > 3 && mid.filter((q) => !waxed(...q)).length <= mid.length * 0.03, motif);
    }
  }
});

test('sprekkene holder seg på gjenstanden', () => {
  for (const kind of VESSELS) for (const tilt of [0, 0.6]) {
    const v = vessel(kind, b, tilt);
    const { box, facing } = v.solid;
    assert.ok([box.x, box.y, box.w, box.h].every(Number.isFinite) && box.x >= -0.01 && box.y >= -0.01 && box.x + box.w <= b.w + 0.01 && box.y + box.h <= b.h + 0.01, kind);
    assert.ok(facing(b.w / 2, b.h / 2).z >= 0);
    const wide = Array.from({ length: 200 }, (_, i) => [v.flat.x + (v.flat.w * i) / 199, b.h / 2]);
    for (const [x, y] of v.place(wide).flat()) assert.ok(x > box.x - 0.01 && x < box.x + box.w + 0.01 && y > box.y - 0.01 && y < box.y + box.h + 0.01, kind);
  }
});

test('alle utgangspunkt og ytterverdier tegner på arket, likt hver gang', () => {
  const list = [...G.meta.starts.map((s) => s.params).filter((p) => !p.source), { sizeMm: 3, object: 'sheet' }, { sizeMm: 80, crackMm: 5 }, { crackMm: 0, smallPct: 0 }, { fantasy: 100, wigglePct: 100, unevenPct: 100 },
    { kind: 'snow', object: 'plate', smallPct: 100 }, { kind: 'snow', object: 'jar', fantasy: 100 }, { kind: 'batik', waxOn: 'motif', dyeFill: 'parallel' }, { kind: 'batik', motif: 'stripes', motifMm: 10 }, { kind: 'batik', motif: 'dots', motifMm: 120 }, { object: 'bowl', tiltPct: 0, shade: 'form' }];
  for (const params of list) {
    const r = draw(params);
    const m = r.paper.boundsMm;
    assert.ok(lines(r).length > 5, JSON.stringify(params));
    for (const pl of lines(r)) for (const [x, y] of pl) assert.ok(x > m.x - 0.1 && y > m.y - 0.1 && x < m.x + m.w + 0.1 && y < m.y + m.h + 0.1, JSON.stringify(params));
  }
  assert.deepEqual(draw().layers, draw().layers);
  assert.notDeepEqual(draw({ crazeVariation: 2 }).layers, draw().layers);
  assert.equal(named(draw({ smallPct: 0 }), 'Fine sprekker').length, 0);
});

test('fat, skål, krukke og vase får skygge fra lyset, og skyggen flytter seg med lyset', () => {
  for (const object of VESSELS) {
    const at = (lightDeg) => {
      const pts = named(draw({ object, shade: 'form', lightDeg, tiltPct: 0 }), 'Lys og skygge').flat();
      assert.ok(pts.length > 100, `${object} ${pts.length}`);
      return pts.reduce((s, q) => s + q[0], 0) / pts.length;
    };
    assert.ok(Math.abs(at(270) - at(90)) > 10, object);
  }
});

test('sprekkene leses fra et foto av glasur og batikk', () => {
  for (const kind of ['glaze', 'wax']) {
    const d = surfaceDemo(kind, 700, 700);
    const r = draw({ source: 'photo' }, d);
    assert.ok(r.layers[0].photo.veins > 25, `${kind}: ${r.layers[0].photo.veins}`);
    // Fasiten går litt utenfor bildet: bare det som er i bildet, telles
    const seen = d.truth.lines.flatMap((pl) => pl.slice(1).map((q, i) => [pl[i], q])).filter((e) => e.flat().every((v) => v >= 0 && v <= 700));
    // Det som er tegnet, er omtrent like langt som fasiten når begge måles i bredden på bildet
    const xs = named(r, 'Sprekker').flat().map((q) => q[0]);
    const share = total(named(r, 'Sprekker')) / (Math.max(...xs) - Math.min(...xs)) / (total(seen) / 700);
    assert.ok(share > 0.75 && share < 1.25, `${kind}: ${share}`);
    assert.ok(draw({ source: 'photo', fiction: 'grow' }, d).layers.some((l) => l.name === 'Fiktiv del' && l.polylines.length > 20));
  }
});
