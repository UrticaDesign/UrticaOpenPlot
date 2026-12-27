import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { openPmtiles, tileId, parseDirectory, findEntry } from '../core/pmtiles.js';
import { tilesToMapData, decodeTheme, dissolve } from '../core/vectorTiles.js';
import { demPlan, placeTile, addDepths, demCountries, MAX_DEM_TILES } from '../core/demTiles.js';
import { mapCreditText } from '../core/mapGeometry.js';
import { lonLatToPixel } from '../core/geoProjection.js';

// ---------------------------------------------------------------- små skrivere for testdata
const varint = (v) => {
  const out = [];
  while (v >= 128) {
    out.push((v % 128) | 128);
    v = Math.floor(v / 128);
  }
  return [...out, v];
};
const field = (n, type, body) => [...varint(n * 8 + type), ...(type === 2 ? varint(body.length) : []), ...body];
const text = (s) => [...new TextEncoder().encode(s)];
const zig = (v) => varint(v < 0 ? -v * 2 - 1 : v * 2);

/** En vektorflis med ett lag. feats: [{ type, props, rings: [[[x, y], …]] }] i 0–4096. */
function mvt(layer, feats) {
  const keys = [];
  const vals = [];
  const at = (list, v) => (list.includes(v) || list.push(v), list.indexOf(v));
  const body = feats.map(({ type, props, rings }) => {
    const tags = Object.entries(props).flatMap(([k, v]) => [...varint(at(keys, k)), ...varint(at(vals, v))]);
    let [x, y] = [0, 0];
    const geom = rings.flatMap((r) => {
      const step = ([a, b]) => {
        const d = [...zig(a - x), ...zig(b - y)];
        [x, y] = [a, b];
        return d;
      };
      return [...varint(9), ...step(r[0]), ...varint((r.length - 1) * 8 + 2), ...r.slice(1).flatMap(step), ...(type === 3 ? varint(15) : [])];
    });
    return field(2, 2, [...field(2, 2, tags), ...field(3, 0, varint(type)), ...field(4, 2, geom)]);
  });
  return new Uint8Array(field(3, 2, [...field(1, 2, text(layer)), ...body.flat(), ...keys.flatMap((k) => field(3, 2, text(k))), ...vals.flatMap((v) => field(4, 2, field(1, 2, text(v)))), ...field(5, 0, varint(4096))]));
}

test('kartfliser: flisnummer langs Hilbert-kurven, som i spesifikasjonen', () => {
  assert.deepEqual([[0, 0, 0], [1, 0, 0], [1, 0, 1], [1, 1, 1], [1, 1, 0], [2, 0, 0]].map((t) => tileId(...t)), [0, 1, 2, 3, 4, 5]);
  assert.equal(tileId(12, 3423, 1763), 19078479);
});

test('kartfliser: et arkiv leses i biter, også gjennom en underkatalog', async () => {
  const dir = (entries) => {
    const b = [...varint(entries.length)];
    let last = 0;
    for (const e of entries) b.push(...varint(e.id - last)), (last = e.id);
    for (const e of entries) b.push(...varint(e.run));
    for (const e of entries) b.push(...varint(e.length));
    entries.forEach((e, i) => b.push(...varint(i && e.offset === entries[i - 1].offset + entries[i - 1].length ? 0 : e.offset + 1)));
    return gzipSync(new Uint8Array(b));
  };
  const tileA = gzipSync(new Uint8Array([1, 2, 3]));
  const tileB = new Uint8Array([9, 9]);
  const leaf = dir([{ id: 5, run: 2, length: tileA.length, offset: 0 }, { id: 9, run: 1, length: tileB.length, offset: tileA.length }]);
  assert.deepEqual(parseDirectory(new Uint8Array((await import('node:zlib')).gunzipSync(leaf))).map((e) => e.offset), [0, tileA.length]);
  const root = dir([{ id: 5, run: 0, length: leaf.length, offset: 0 }]);
  const file = new Uint8Array(20000);
  const v = new DataView(file.buffer);
  file.set(text('PMTiles'));
  file[7] = 3;
  [[8, 127], [16, root.length], [40, 17000], [56, 18000]].forEach(([o, n]) => v.setBigUint64(o, BigInt(n), true));
  file[101] = 2;
  file.set(root, 127);
  file.set(leaf, 17000);
  file.set(tileA, 18000);
  file.set(tileB, 18000 + tileA.length);
  let calls = 0;
  const fake = async (url, { headers }) => {
    calls++;
    const [a, b] = headers.Range.match(/\d+/g).map(Number);
    return { status: 206, arrayBuffer: async () => file.slice(a, b + 1).buffer };
  };
  const a = await openPmtiles('x', fake);
  assert.equal(a.maxZoom, 2);
  assert.deepEqual([...(await a.tile(2, 0, 0))], [1, 2, 3]);
  assert.equal(await a.tile(1, 0, 0), null);
  const n = calls;
  await a.tile(2, 0, 0);
  assert.equal(calls, n + 1, 'katalogen huskes');
  const list = [[1, 0, 0], [2, 0, 0], [2, 0, 1]].map(([z, x, y]) => ({ z, x, y }));
  const before = calls;
  assert.deepEqual((await a.tiles(list)).map((t) => t && [...t]), [null, [1, 2, 3], null]);
  assert.equal(calls, before + 1);
  assert.equal(await a.size(list), tileA.length);
  assert.equal(findEntry([{ id: 5, run: 2 }], 7), null);
  await assert.rejects(openPmtiles('x', async () => ({ status: 200 })), /200/);
});

test('kartfliser: en flate over to fliser blir én flate, uten strek i skjøten', () => {
  const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const props = { id: 'a', class: 'heath', subtype: 'shrub' };
  const sea = { id: 'l', class: 'land', subtype: 'land' };
  const island = { id: 'o', class: 'island', subtype: 'land', '@name': 'Øya' };
  const [tx, ty] = lonLatToPixel(9.09, 56.89, 13).map((v) => Math.floor(v / 256));
  const west = mvt('land', [{ type: 3, props, rings: [box(2000, 1000, 4160, 2000)] }, { type: 3, props: sea, rings: [box(1000, 500, 4160, 3000)] }, { type: 3, props: island, rings: [box(1000, 500, 4160, 3000)] }]);
  const east = mvt('land', [{ type: 3, props, rings: [box(-64, 1000, 1000, 2000)] }, { type: 3, props: sea, rings: [box(-64, 500, 1500, 3000)] }]);
  const d = tilesToMapData([{ theme: 'base', z: 13, x: tx, y: ty, layers: decodeTheme('base', west) }, { theme: 'base', z: 13, x: tx + 1, y: ty, layers: decodeTheme('base', east) }]);
  const heath = d.ways.filter((w) => w.cover === 'heath');
  assert.equal(heath.length, 1);
  assert.ok(heath[0].closed);
  const lons = heath[0].coords.map((c) => c[1]);
  const lonAt = (x) => ((tx + x) / 2 ** 13) * 360 - 180;
  assert.ok(Math.abs(Math.min(...lons) - lonAt(2000 / 4096)) < 1e-4 && Math.abs(Math.max(...lons) - lonAt(1 + 1000 / 4096)) < 1e-4);
  assert.ok(!lons.some((l, i) => i && Math.abs(l - lonAt(1)) < 1e-7 && Math.abs(lons[i - 1] - lonAt(1)) < 1e-7), 'ingen kant langs skjøten');
  assert.equal(d.ways.filter((w) => w.kind === 'coastline').length, 1);
  assert.equal(d.land.rings.length, 1, 'øya med navn telles ikke i tillegg til landet');
  assert.ok(d.names.some((n) => n[2] === 'Øya'));
});

test('kartfliser: land over hele utsnittet får ingen kystlinje, og veier skjøtes nøyaktig', () => {
  const land = mvt('land', [{ type: 3, props: { id: 'l', class: 'land', subtype: 'land' }, rings: [[[-64, -64], [4160, -64], [4160, 4160], [-64, 4160]]] }]);
  const road = (rings) => mvt('segment', [{ type: 2, props: { id: 'r', class: 'primary', subtype: 'road' }, rings }]);
  const at = { z: 13, y: 2500 };
  const d = tilesToMapData([
    ...[4300, 4301].map((x) => ({ theme: 'base', ...at, x, layers: decodeTheme('base', land) })),
    { theme: 'transportation', ...at, x: 4300, layers: decodeTheme('transportation', road([[[1000, 1000], [4160, 1050]]])) },
    { theme: 'transportation', ...at, x: 4301, layers: decodeTheme('transportation', road([[[-3096, 1000], [64, 1050], [900, 900]]])) },
  ]);
  assert.equal(d.ways.filter((w) => w.kind === 'coastline').length, 0);
  assert.equal(d.land.rings.length, 1);
  const [a, b] = d.ways.filter((w) => w.kind === 'primary');
  assert.ok(Math.hypot(a.coords.at(-1)[0] - b.coords[0][0], a.coords.at(-1)[1] - b.coords[0][1]) < 1e-9);
  assert.equal(dissolve([], [0, 0, 1, 1]).length, 0);
});

test('høydefliser: antallet holdes nede, og flisene havner på riktig sted', () => {
  for (const r of [0.5, 2.5, 12, 57]) {
    const p = demPlan(57.65, 10.4, r);
    assert.ok(p.tiles.length <= MAX_DEM_TILES, `${r} km: ${p.tiles.length}`);
    assert.ok(p.w >= 400, `${r} km: ${p.w} piksler`);
  }
  const dem = { x0: 510, y0: 0, w: 4, h: 2, data: new Float32Array(8) };
  placeTile(dem, { x: 0, y: 0 }, new Float32Array(512 * 512).fill(3));
  placeTile(dem, { x: 1, y: 0 }, new Float32Array(512 * 512).fill(7));
  assert.deepEqual([...dem.data], [3, 3, 7, 7, 3, 3, 7, 7]);
});

test('høydefliser: havet får dybder fra den grove modellen, landet røres ikke', () => {
  const dem = { zoom: 1, x0: 0, y0: 0, w: 4, h: 1, data: Float32Array.of(0, 5, 0, -2) };
  addDepths(dem, { zoom: 0, x0: 0, y0: 0, w: 2, h: 1, data: Float32Array.of(-12, 30) });
  assert.deepEqual([...dem.data], [-12, 5, 0, -2]);
});

test('høydefliser: kilden på kartet følger landet', () => {
  const at = (lat, lon) => {
    const [x, y] = lonLatToPixel(lon, lat, 14).map(Math.floor);
    return demCountries({ zoom: 14, x0: x - 5, y0: y - 5, w: 10, h: 10, data: new Float32Array(100).fill(9) });
  };
  const places = { dk: [[57.6489, 10.4055], [56.8933, 9.0861], [56.71, 11.565], [57.27, 11.03], [55.6761, 12.5683], [55.12, 14.92], [56.03, 12.6], [54.9, 9.75]], no: [[59.913, 10.739], [60.392, 5.324], [58.08, 7.8], [67.94, 13.1], [69.65, 18.95], [70.98, 25.78], [61.62, 8.35]], se: [[57.7, 11.97], [55.6, 13.0], [59.33, 18.06], [57.5, 18.5], [67.85, 20.2], [63.17, 14.63]], mapterhorn: [[60.17, 24.94], [54.32, 10.13]] };
  for (const [id, list] of Object.entries(places)) for (const [la, lo] of list) assert.deepEqual(at(la, lo), [id], `${la}, ${lo}`);
  assert.match(mapCreditText(new Set(['dem:dk'])), /KLIMADATASTYRELSEN/);
  assert.doesNotMatch(mapCreditText(new Set(['dem:dk'])), /KARTVERKET/);
  assert.equal(mapCreditText(new Set(['dem:no'])), 'HØYDEDATA: KARTVERKET');
});

test('kartfliser: på grove fliser tas bare hovedveiene med, og små hull i dem tettes', () => {
  const seg = (cls, rings) => ({ type: 2, props: { id: cls + rings[0][0], class: cls, subtype: 'road' }, rings });
  const layers = decodeTheme('transportation', mvt('segment', [seg('primary', [[[100, 100], [1000, 100]]]), seg('primary', [[[1080, 100], [2000, 100]]]), seg('primary', [[[3000, 100], [3500, 100]]]), seg('residential', [[[100, 900], [2000, 900]]])]));
  const d = tilesToMapData([{ theme: 'transportation', z: 13, x: 4300, y: 2500, layers }], [57, 9, 58, 10], { mainRoads: true });
  assert.deepEqual(d.ways.map((w) => w.kind), ['primary', 'primary']);
});

test('kartfliser: landet er delt med litt overlapp, og snittet blir ikke en kystlinje', () => {
  const id = (i) => ({ id: `l${i}`, class: 'land', subtype: 'land' });
  const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const tile = (feats) => decodeTheme('base', mvt('land', feats.map((r, i) => ({ type: 3, props: id(i), rings: [r] }))));
  // Snittet går rett ned gjennom begge flisene, og videre ut av utsnittet nederst
  const d = tilesToMapData([
    { theme: 'base', z: 13, x: 4300, y: 2500, layers: tile([box(500, 1000, 2010, 4160), box(1990, 1000, 3000, 4160), box(3300, 200, 3500, 400)]) },
    { theme: 'base', z: 13, x: 4300, y: 2501, layers: tile([box(500, -64, 2010, 4160), box(1990, -64, 3000, 4160)]) },
  ]);
  const coast = d.ways.filter((w) => w.kind === 'coastline');
  assert.ok(coast.length >= 2);
  assert.equal(d.land.rings.length, 2);
  const lon = (x) => ((4300 + x / 4096) / 2 ** 13) * 360 - 180;
  for (const { coords } of coast)
    for (const [i, c] of coords.entries())
      if (i && Math.abs(c[1] - coords[i - 1][1]) < 1e-7) assert.ok([500, 3000, 3300, 3500].some((x) => Math.abs(c[1] - lon(x)) < 1e-5), `strek ved ${c[1]}`);
});
