// tests/oldPlates.test.js
// «Gamle naturplansjer»: strekene er sporet fra originalen og skal ikke regnes om (Urtica 27. des.: «Skal alltid være
// trofast mot originalen og ikke stilisert»). Testene vokter at dataene tegnes som de er, bare skalert til arket.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import megalops from '../core/plates/megalops.js';
import { DATA, generate, meta, PLATE_MOTIFS, plateImage, upgradeParams } from '../generators/oldPlates.js';

const b = { x: 10, y: 10, w: 277, h: 190 };
const defaults = Object.fromEntries(meta.params.filter((p) => p.key).map((p) => [p.key, p.default]));
const run = (params = {}) => generate({ boundsMm: b, params: { ...defaults, ...params } });
const count = (layers) => layers.reduce((n, l) => n + l.polylines.length, 0);

test('alle motivene gir streker innenfor tegneområdet, og hvert har et bilde av originalen', () => {
  for (const motif of PLATE_MOTIFS) {
    const layers = run({ motif, detail: '3' });
    assert.ok(count(layers) > 100, motif);
    for (const l of layers) for (const pl of l.polylines) for (const [x, y] of pl) {
      assert.ok(x >= b.x - 1e-6 && x <= b.x + b.w + 1e-6 && y >= b.y - 1e-6 && y <= b.y + b.h + 1e-6, motif);
    }
    assert.ok(fs.existsSync(new URL('../' + plateImage(motif), import.meta.url)), motif + ' mangler bilde');
    assert.equal(layers[0].plate.src, plateImage(motif));
  }
});

test('strekene er de sporede, bare skalert: samme antall punkter og samme forhold som i dataene', () => {
  const layers = run({ motif: 'megalops', detail: '3', plateSizePct: 100 });
  const lines = layers.find((l) => l.layerIndex === 1).polylines;
  assert.equal(lines.length, megalops.lines.length);
  const k = Math.min(b.w / megalops.w, b.h / megalops.h);
  const first = megalops.lines[0], drawn = lines[0];
  assert.equal(drawn.length, first.length / 2);
  for (let i = 1; i < drawn.length; i++) {
    assert.ok(Math.abs((drawn[i][0] - drawn[0][0]) / k - (first[2 * i] - first[0])) < 1e-6);
    assert.ok(Math.abs((drawn[i][1] - drawn[0][1]) / k - (first[2 * i + 1] - first[1])) < 1e-6);
  }
});

test('detaljnivået tar bort hele grupper av streker som henger sammen, og flytter ingen', () => {
  const all = run({ detail: '3' })[1].polylines, some = run({ detail: '2' })[1].polylines, few = run({ detail: '1' })[1].polylines;
  assert.ok(few.length < some.length && some.length < all.length);
  const key = (pl) => pl.map(([x, y]) => x.toFixed(4) + ',' + y.toFixed(4)).join(' ');
  const full = new Set(all.map(key));
  for (const pl of few) assert.ok(full.has(key(pl)));
});

test('omrisset kan slås av, og bildets hjørner ligger rundt strekene', () => {
  const on = run(), off = run({ plateOutline: false });
  assert.equal(on.length, 2);
  assert.equal(off.length, 1);
  const [[ax, ay], [bx], [, cy]] = on[0].plate.corners;
  for (const l of on) for (const pl of l.polylines) for (const [x, y] of pl) assert.ok(x >= ax - 1e-6 && x <= bx + 1e-6 && y >= ay - 1e-6 && y <= cy + 1e-6);
  assert.ok(Math.abs((bx - ax) / (cy - ay) - megalops.w / megalops.h) < 1e-6);
});

test('oppsett fra den første prøven åpnes med motivet som svarer til det gamle navnet', () => {
  assert.equal(upgradeParams({ motif: 'fish' }).motif, 'megalops');
  assert.equal(upgradeParams({ motif: 'nodosaria' }).motif, 'amphicoryna');
  assert.equal(upgradeParams({ motif: 'lagena' }).motif, 'lagena');
});

test('løse ender møter en annen strek: de fleste strekene henger sammen med andre', () => {
  for (const motif of PLATE_MOTIFS) {
    const d = DATA[motif];
    assert.equal(d.groups.length, d.lines.length, motif);
    assert.ok(new Set(d.groups).size < d.lines.length / 2, motif);
  }
});
