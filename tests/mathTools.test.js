// De matematiske verktøyene: hyperbolske fliser, hatten, fire dimensjoner, minimalflater og konform bøyning.
import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultParams, getGenerator } from '../generators/index.js';
import { defaultGlobals } from '../core/settings.js';
import { runPipeline } from '../core/pipeline.js';
import { BENDS, bendLine, bendMaps, bendOn, jacobi } from '../core/conformal.js';
import { wholeTiles } from '../core/tiles.js';
import { hatPatch, reshapeHats } from '../core/hatTiles.js';
import { shape4 } from '../core/polytopes4.js';
import { hyperbolicTiles, isHyperbolic } from '../core/hyperbolic.js';

const run = (id, params = {}, globals = {}) => {
  const generator = getGenerator(id);
  return runPipeline({ generator, params: { ...defaultParams(generator), ...params }, globals: { ...defaultGlobals(), ...globals }, getGenerator });
};
const lines = (r) => r.layers.flatMap((l) => l.polylines);
const box = { x: 20, y: 25, w: 170, h: 247 };

test('hatteflisene dekker flaten uten hull og uten å ligge oppå hverandre', () => {
  const inside = (poly, [x, y]) => poly.reduce((on, [x1, y1], i) => { const [x2, y2] = poly[(i + 1) % poly.length]; return (y1 > y) !== (y2 > y) && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1 ? !on : on; }, false);
  const hats = hatPatch(16);
  for (const list of [hats, reshapeHats(hats, 1, 1), reshapeHats(hats, 1.7, 0.3)]) {
    const polys = list.map((h) => h.points ?? h.pts ?? h);
    for (let i = 0; i < 400; i++) {
      const [a, r] = [i * 2.399963, 0.35 * Math.sqrt(i) + 0.01];
      const q = [r * Math.cos(a) + 0.0123, r * Math.sin(a) + 0.0077];
      assert.equal(polys.filter((p) => inside(p, q)).length, 1);
    }
  }
});

test('de seks regelmessige formene i fire dimensjoner har riktig antall hjørner og kanter', () => {
  const want = { cell5: [5, 10], cell8: [16, 32], cell16: [8, 24], cell24: [24, 96], cell120: [600, 1200], cell600: [120, 720] };
  for (const [kind, n] of Object.entries(want)) {
    const s = shape4(kind, {});
    assert.deepEqual([s.vertices.length, s.edges.length], n, kind);
    const long = s.edges.map(([i, j]) => Math.hypot(...s.vertices[i].map((c, k) => c - s.vertices[j][k])));
    assert.ok(Math.max(...long) - Math.min(...long) < 1e-6, kind);
  }
});

test('fliser som ikke går i en krum verden, blir likevel tegnet', () => {
  assert.equal(isHyperbolic(4, 4), false);
  assert.equal(isHyperbolic(7, 3), true);
  assert.ok(typeof hyperbolicTiles === 'function');
  for (const [sides, corners] of [[3, 3], [4, 4], [12, 12]]) assert.ok(lines(run('hyperbolic', { sides, corners })).length > 0, `${sides},${corners}`);
});

test('alle valgene i de fire verktøyene tegner noe, innenfor arket', () => {
  for (const [id, key] of [['hyperbolic', 'pattern'], ['hyperbolic', 'model'], ['hatTile', 'shape'], ['fourD', 'shape'], ['minimalSurface', 'surface']]) {
    for (const v of getGenerator(id).meta.params.find((d) => d.key === key).options) {
      const r = run(id, { [key]: v });
      assert.ok(lines(r).length > 5, `${id} ${v}`);
      for (const pl of lines(r)) for (const [x, y] of pl) assert.ok(x >= 0 && y >= 0 && x <= r.paper.widthMm && y <= r.paper.heightMm, `${id} ${v}`);
    }
  }
});

test('Jacobis funksjoner stemmer med kjente verdier', () => {
  const [s, c, d] = jacobi(0.5, Math.sqrt(0.5));
  assert.ok(Math.abs(s - 0.47075) < 1e-4 && Math.abs(s * s + c * c - 1) < 1e-12 && Math.abs(d * d + 0.5 * s * s - 1) < 1e-12);
  assert.ok(Math.abs(jacobi(0.7, 0)[0] - Math.sin(0.7)) < 1e-12);
});

test('bøyningen beholder vinklene', () => {
  for (const bendType of BENDS.filter((t) => t !== 'none')) {
    const { copies } = bendMaps({ bendType, bendCopies: 4, bendShift: 2 }, box, box);
    assert.ok(copies.length, bendType);
    let checked = 0;
    for (const f of copies) for (const q of [[60, 90], [120, 170], [85, 210], [150, 60]]) {
      const e = 1e-3;
      const [o, a, b] = [f(q), f([q[0] + e, q[1]]), f([q[0], q[1] + e])];
      if (!o || !a || !b) continue;
      const [u, v] = [[a[0] - o[0], a[1] - o[1]], [b[0] - o[0], b[1] - o[1]]];
      const [lu, lv] = [Math.hypot(...u), Math.hypot(...v)];
      assert.ok(Math.abs((u[0] * v[0] + u[1] * v[1]) / (lu * lv)) < 0.01, `${bendType}: vinkel`);
      assert.ok(Math.abs(lu / lv - 1) < 0.01, `${bendType}: målestokk`);
      checked++;
    }
    assert.ok(checked > 0, bendType);
  }
});

test('arket blir en hel sirkel', () => {
  const [f] = bendMaps({ bendType: 'disk' }, box, box).copies;
  for (const q of [[20, 25], [190, 272], [105, 25], [20, 150], [190, 100], [60, 272]]) {
    const w = f(q);
    assert.ok(Math.abs(Math.hypot(w[0] - 105, w[1] - 148.5) - 85) < 0.01);
  }
});

test('ring og spiral går helt opp: skjøtene møtes', () => {
  for (const bendType of ['ring', 'spiral']) for (const [bendMirror, bendCopies] of [[true, 4], [false, 5]]) {
    // Uten speiling må mønsteret gjenta seg, så venstre og høyre kant skal treffe hverandre
    const { copies } = bendMaps({ bendType, bendCopies, bendShift: 2, bendMirror, bendHolePct: 25 }, box, box);
    const ends = copies.flatMap((f) => [20, 190].map((x) => f([x, 148.5]))).filter(Boolean);
    const partners = ends.map((p, i) => ends.filter((q, j) => i !== j && Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-6).length);
    const alone = partners.filter((n) => !n).length;
    assert.equal(alone, 0, `${bendType} ${bendMirror}`);
  }
});

test('en bøyd strek er jevn og henger sammen', () => {
  const [f] = bendMaps({ bendType: 'fan', bendHolePct: 5 }, box, box).copies;
  const out = bendLine([[30, 40], [180, 40]], f);
  assert.equal(out.length, 1);
  assert.ok(out[0].length > 8);
});

test('bøyningen er av fra start, og gjelder ikke kart', () => {
  assert.equal(bendOn(defaultGlobals()), false);
  const flat = run('truchet');
  assert.deepEqual(run('truchet', {}, { bendCopies: 9, bendTurnDeg: 40 }).layers, flat.layers);
  for (const bendType of BENDS.filter((t) => t !== 'none')) {
    const r = run('truchet', {}, { bendType });
    assert.ok(lines(r).length > 5, bendType);
    const b = r.paper.boundsMm;
    for (const pl of lines(r)) for (const [x, y] of pl) assert.ok(x >= b.x - 0.01 && y >= b.y - 0.01 && x <= b.x + b.w + 0.01 && y <= b.y + b.h + 0.01, bendType);
  }
});

test('et sømløst mønster møtes i skjøtene når det bøyes, og én flis til nedlasting bøyes ikke', () => {
  const whole = wholeTiles({ tile: { w: 60, h: 50 }, sheet: { ...box } });
  assert.deepEqual(whole.sheet, { x: 20, y: 25, w: 120, h: 200 });
  const count = (globals) => lines(run('fourD', { style: 'lines', layerMode: 'single' }, { tileMode: 'motif', motifAcross: 2, tileEdges: false, ...globals })).length;
  assert.equal(count({ tileOnly: 0 }), count({ tileOnly: 0, bendType: 'spiral' }));
  assert.ok(count({ bendType: 'spiral' }) > 20);
});
