import test from 'node:test';
import assert from 'node:assert/strict';
import { runPipeline } from '../core/pipeline.js';
import { defaultGlobals } from '../core/settings.js';
import { getGenerator, defaultParams } from '../generators/index.js';

/** Lite bilde: hvit bakgrunn, og en mettet farge i en sirkel midt i. */
function picture(rgb) {
  const width = 120, height = 160;
  const data = new Uint8ClampedArray(width * height * 4).fill(255);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) if (Math.hypot(x - 60, y - 80) < 42) data.set(rgb, (y * width + x) * 4);
  return { id: rgb.join(), data, width, height };
}
const draw = (id, params, image = picture([30, 30, 30])) => {
  const generator = getGenerator(id);
  return runPipeline({ generator, params: { ...defaultParams(generator), ...params }, globals: { ...defaultGlobals(), seed: 8 }, inputs: { image } });
};
const inkMm = (l) => l.polylines.reduce((s, pl) => s + pl.slice(1).reduce((q, p, i) => q + Math.hypot(p[0] - pl[i][0], p[1] - pl[i][1]), 0), 0);

test('alle mønstrene i rutene og på flisene gir en tegning innenfor margene', () => {
  const g = getGenerator('photoTiles');
  const values = (key) => g.meta.params.find((d) => d.key === key).options;
  const cases = [
    ...values('cellPattern').flatMap((cellPattern) => values('lineTurn').map((lineTurn) => ({ cellPattern, lineTurn }))),
    ...values('tileKind').flatMap((tileKind) => values('tileTurn').map((tileTurn) => ({ style: 'truchet', tileKind, tileTurn }))),
  ];
  for (const c of cases)
    for (const gridAngleDeg of [0, 30]) {
      const res = draw('photoTiles', { ...c, gridAngleDeg });
      const { x, y, w, h } = res.paper.boundsMm;
      const pts = res.layers.flatMap((l) => l.polylines.flat());
      assert.ok(pts.length > 20, JSON.stringify(c));
      assert.ok(pts.every(([a, b]) => a >= x - 1e-3 && a <= x + w + 1e-3 && b >= y - 1e-3 && b <= y + h + 1e-3), JSON.stringify(c));
    }
});

test('rutene deles bare der bildet har forskjeller, og aldri under minste rute', () => {
  const cells = (p) => draw('photoTiles', { cellPattern: 'none', cellGapMm: 0.5, ...p }).layers[0].polylines;
  const fine = cells({ splitAt: 0.02, minCellMm: 2 }), coarse = cells({ splitAt: 0.4, minCellMm: 2 });
  assert.ok(fine.length > coarse.length);
  const side = (pl) => Math.max(...pl.map((q) => q[0])) - Math.min(...pl.map((q) => q[0]));
  assert.ok(Math.min(...fine.map(side)) >= 1.4 && Math.max(...fine.map(side)) > 8);
});

test('linjene i flisene møtes over kantene i en jevnt mørk flate', () => {
  const image = { id: 'flat', width: 20, height: 28, data: new Uint8ClampedArray(20 * 28 * 4).map((_, i) => (i % 4 === 3 ? 255 : 110)) };
  for (const tileKind of ['arcs', 'diagonals']) {
    const res = draw('photoTiles', { style: 'truchet', tileKind, tileMm: 10, lineMm: 1.2, whiteThreshold: 0 }, image);
    const { x, y, w, h } = res.paper.boundsMm;
    const ends = res.layers[0].polylines.filter((pl) => Math.hypot(pl[0][0] - pl.at(-1)[0], pl[0][1] - pl.at(-1)[1]) > 0.2).flatMap((pl) => [pl[0], pl.at(-1)]);
    const loose = ends.filter(([a, b]) => a > x + 1 && a < x + w - 1 && b > y + 1 && b < y + h - 1);
    // Bare buene som går inn under den andre buen i flisen, slutter inne på arket
    if (tileKind === 'diagonals') assert.equal(loose.length, 0);
    else assert.ok(loose.length < res.layers[0].polylines.length * 2);
  }
});

test('trykkfarger: rødt gir magenta og gul, men nesten ikke cyan, og sort penn er sort', () => {
  for (const id of ['photoTiles', 'crossHatching', 'squiggleCam', 'spiralPortrait', 'halftone']) {
    const res = draw(id, { colorMode: 'cmyk', penLiftOnWhite: true }, picture([225, 25, 25]));
    const ink = Object.fromEntries(res.layers.map((l) => [l.name.split(' ')[0], inkMm(l)]));
    assert.ok(ink.Magenta > 50 && ink.Gul > 50, `${id}: ${JSON.stringify(ink)}`);
    assert.ok((ink.Cyan || 0) < ink.Magenta * 0.35, `${id}: ${JSON.stringify(ink)}`);
    const two = draw(id, { colorMode: 'k-plus-one', spotChannel: 'y', penLiftOnWhite: true }, picture([60, 40, 10]));
    assert.deepEqual(two.layers.map((l) => l.color), ['#f2c500', '#111111'], id);
  }
});
