// «Gamle naturplansjer» (generators/oldPlates.js, core/haeckelForams.js, core/blochFish.js): hvert motiv tegnes inne på
// arket, innstillingene styrer det de sier, og ingenting er tilfeldig.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getGenerator, defaultParams } from '../generators/index.js';
import { PLATE_MOTIFS } from '../generators/oldPlates.js';
import { creditsFor } from '../generators/credits.js';
import { globigerina, lagena, nodosaria } from '../core/haeckelForams.js';
import { blochFish } from '../core/blochFish.js';

const G = getGenerator('oldPlates');
const b = { x: 10, y: 10, w: 277, h: 190 };
const draw = (params, bounds = b) => G.generate({ boundsMm: bounds, params: { ...defaultParams(G), ...params } });
const count = (layers) => layers.reduce((n, l) => n + l.polylines.length, 0);

test('hvert motiv gir streker inne på arket, og fyller det meste av det', () => {
  for (const motif of PLATE_MOTIFS) for (const bounds of [b, { x: 10, y: 10, w: 190, h: 277 }]) {
    const layers = draw({ motif, detail: '3' }, bounds);
    assert.ok(count(layers) > 10, motif);
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const l of layers) for (const pl of l.polylines) {
      assert.ok(pl.length >= 2, `${motif}: linje med ett punkt`);
      for (const [x, y] of pl) {
        assert.ok(Number.isFinite(x) && Number.isFinite(y), motif);
        [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
      }
    }
    assert.ok(x0 >= bounds.x - 0.01 && y0 >= bounds.y - 0.01 && x1 <= bounds.x + bounds.w + 0.01 && y1 <= bounds.y + bounds.h + 0.01, `${motif} går utenfor`);
    assert.ok(Math.max((x1 - x0) / bounds.w, (y1 - y0) / bounds.h) > 0.85, `${motif} er for liten`);
  }
});

test('samme innstillinger gir samme tegning, og detaljnivåene er ulike', () => {
  for (const motif of PLATE_MOTIFS) {
    assert.deepEqual(draw({ motif }), draw({ motif }));
    const [one, two, three] = ['1', '2', '3'].map((detail) => count(draw({ motif, detail })));
    assert.ok(one < two && two < three, `${motif}: ${one}, ${two}, ${three}`);
    assert.ok(draw({ motif, detail: '1' }).every((l) => ['Omriss', 'Pigger og finnestråler'].includes(l.name)), motif);
  }
});

test('Haeckels tall er utgangspunktet: seks kamre, 16 ribber, åtte lange og åtte korte', () => {
  const d = defaultParams(G);
  assert.deepEqual([d.nodoChambers, d.plateRibs], [6, 16]);
  // 16 ribber: ni vender mot oss, to av dem er omrisset
  assert.equal(lagena({}).ribs.filter((l) => l.length > 40).length, 7);
  const sides = (n) => nodosaria({ chambers: n }).main.filter((l) => l.length === 29).length;
  assert.equal(sides(6), 12);
  assert.equal(sides(9), 18);
  assert.ok(nodosaria({ ribs: 24 }).ribs.length > nodosaria({ ribs: 16 }).ribs.length);
});

test('Globigerina: kamre, porer og kalknåler følger innstillingene', () => {
  assert.equal(globigerina({ spines: 0, level: 1 }).spines.length, 0);
  assert.ok(globigerina({ spines: 400 }).spines.length > globigerina({ spines: 100 }).spines.length * 2);
  assert.ok(globigerina({ pores: 140 }).ribs.length > globigerina({ pores: 70 }).ribs.length * 1.5);
  assert.equal(globigerina({ chambers: 1, level: 1, spines: 0 }).main.length, 1);
  const reach = (spineLen) => Math.max(...globigerina({ spineLen }).spines.flat().map(([x]) => x));
  assert.ok(reach(2.5) > reach(1) + 200);
});

test('fisken: skjell og finnestråler følger innstillingene, og brystfinnen ligger over skjellene', () => {
  assert.ok(blochFish({ rows: 16 }).scales.length > blochFish({ rows: 8 }).scales.length * 2);
  assert.ok(blochFish({ rayGap: 5 }).rays.length > blochFish({ rayGap: 15 }).rays.length * 2);
  assert.equal(blochFish({ lateral: false }).scales.length, blochFish({}).scales.length - 2);
  // Midt i brystfinnen er det bare stråler
  const inFin = ([x, y]) => Math.hypot(x - 1330, y - 430) < 25;
  assert.ok(!blochFish({}).scales.flat().some(inFin));
  // Avstanden mellom strålene er i millimeter, også når arket er lite
  const rays = (bounds) => draw({ motif: 'fish' }, bounds)[2].polylines.length;
  assert.ok(rays({ x: 0, y: 0, w: 140, h: 100 }) < rays(b));
});

test('kildene har lenke til originalbildene, og ingen bildefil fra plansjene følger med', () => {
  const links = creditsFor('oldPlates').map(([, url]) => url);
  assert.ok(links.includes('https://www.biodiversitylibrary.org/page/33543284'));
  assert.ok(links.includes('https://www.biodiversitylibrary.org/page/48187141'));
  for (const f of ['core/haeckelForams.js', 'core/blochFish.js', 'core/blochFishData.js', 'generators/oldPlates.js']) {
    assert.ok(!/data:image|base64/.test(readFileSync(new URL('../' + f, import.meta.url), 'utf8')), f);
  }
});
