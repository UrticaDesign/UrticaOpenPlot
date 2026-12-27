// tests/oldPlates.test.js
// «Gamle naturplansjer»: strekene er sporet fra originalen og skal ikke regnes om (Urtica 27. des.: «Skal alltid være
// trofast mot originalen og ikke stilisert»). Testene vokter at dataene tegnes som de er, bare skalert til arket.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { applyHandDrawn, handPreset } from '../core/handDrawn.js';
import megalops from '../core/plates/megalops.js';
import { DATA, generate, meta, PLATE_MOTIFS, plateImage, SHADOWS_OFFERED, upgradeParams } from '../generators/oldPlates.js';

const b = { x: 10, y: 10, w: 277, h: 190 };
const defaults = Object.fromEntries(meta.params.filter((p) => p.key).map((p) => [p.key, p.default]));
const run = (params = {}) => generate({ boundsMm: b, params: { ...defaults, ...params } });
const count = (layers) => layers.reduce((n, l) => n + l.polylines.length, 0);

test('alle motivene gir streker innenfor tegneområdet, og hvert har et bilde av originalen', () => {
  for (const motif of PLATE_MOTIFS) {
    const layers = run({ motif, detail: '3' });
    assert.ok(count(layers) > 40, motif);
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
  const lines = (params) => run(params).find((l) => l.layerIndex === 1).polylines;
  const all = lines({ detail: '3' }), some = lines({ detail: '2' }), few = lines({ detail: '1' });
  assert.ok(few.length < some.length && some.length < all.length);
  const key = (pl) => pl.map(([x, y]) => x.toFixed(4) + ',' + y.toFixed(4)).join(' ');
  const full = new Set(all.map(key));
  for (const pl of few) assert.ok(full.has(key(pl)));
});

test('omrisset kan slås av, og bildets hjørner ligger rundt strekene', () => {
  const on = run(), off = run({ plateOutline: false });
  assert.ok(on.some((l) => l.name === 'Omriss'));
  assert.ok(!off.some((l) => l.name === 'Omriss'));
  const [[ax, ay], [bx], [, cy]] = on[0].plate.corners;
  for (const l of on.filter((q) => q.layerIndex < 2)) for (const pl of l.polylines) for (const [x, y] of pl) assert.ok(x >= ax - 1e-6 && x <= bx + 1e-6 && y >= ay - 1e-6 && y <= cy + 1e-6);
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
    // En pore i et gitterskall er en lukket ring for seg selv og har ingen løse ender
    const size = new Map();
    for (const g of d.groups) size.set(g, (size.get(g) || 0) + 1);
    const closed = (l) => Math.hypot(l[0] - l[l.length - 2], l[1] - l[l.length - 1]) < d.w * 0.01;
    const alone = d.lines.filter((l, i) => size.get(d.groups[i]) === 1 && !closed(l)).length;
    assert.ok(alone < d.lines.length / 2, `${motif}: ${alone} av ${d.lines.length}`);
  }
});

test('hull mellom streker: tre valg, og forbindelsene ligger i sitt eget lag uten å endre strekene', () => {
  const joins = (params) => run({ detail: '3', ...params }).find((l) => l.layerIndex === 2)?.polylines || [];
  const strokes = (params) => run({ detail: '3', ...params }).find((l) => l.layerIndex === 1).polylines;
  const scan = joins({ plateJoin: 'scan' }), ink = joins({ plateJoin: 'ink' }), near = joins({ plateJoin: 'near', plateJoinMm: 2 });
  assert.equal(scan.length, 0);
  assert.ok(ink.length > 0 && near.length > ink.length);
  assert.ok(joins({ plateJoin: 'near', plateJoinMm: 0.2 }).length <= near.length);
  assert.deepEqual(strokes({ plateJoin: 'scan' }), strokes({ plateJoin: 'near' }));
  for (const pl of near) assert.equal(pl.length, 2);
});

test('skyggelaget tilbys ikke før en skygge er god nok (Urtica 27. des. 21:55)', () => {
  assert.equal(SHADOWS_OFFERED, false);
  for (const motif of PLATE_MOTIFS) assert.ok(!run({ motif }).some((l) => l.layerIndex === 3), motif);
  for (const key of ['plateShade', 'plateShadeMm']) assert.equal(meta.params.find((f) => f.key === key).showIf({ motif: 'lagena', plateShade: true }), false);
});

test('med håndtegnet uttrykk møtes strekene fortsatt: forbindelsene ender inntil en strek', () => {
  const layers = run({ motif: 'amphicoryna', detail: '3' }).map((l) => ({ ...l, stackIndex: 0 }));
  const g = { handStyle: 'calm', handAmountPct: 100, handVariant: 1, handLayers: 'all', handParts: 'all', ...handPreset('calm') };
  const out = applyHandDrawn(layers, g, 5, { bounds: b });
  const strokes = out.find((l) => l.layerIndex === 0).polylines;
  const toStroke = ([x, y]) => {
    let best = Infinity;
    for (const pl of strokes) for (let i = 0; i < pl.length - 1; i++) {
      const [x1, y1] = pl[i], [x2, y2] = pl[i + 1];
      const t = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / ((x2 - x1) ** 2 + (y2 - y1) ** 2 || 1)));
      best = Math.min(best, Math.hypot(x1 + (x2 - x1) * t - x, y1 + (y2 - y1) * t - y));
    }
    return best;
  };
  const far = out.find((l) => l.layerIndex === 2).polylines.flatMap((pl) => [toStroke(pl[0]), toStroke(pl[pl.length - 1])]).sort((a, c) => a - c);
  assert.ok(far[Math.floor(far.length * 0.9)] < 0.35, `90 % av endene skal ligge under 0,35 mm fra en strek, fikk ${far[Math.floor(far.length * 0.9)]}`);
});

test('sammenhengende linjer: helt ytre omriss fra skannet erstatter bitene langs kanten', () => {
  const d = DATA.theopilium;
  assert.ok(d.contour.length > 200 && d.edge.length > 0);
  assert.deepEqual(d.contour.slice(0, 2), d.contour.slice(-2));
  const ink = run({ motif: 'theopilium', detail: '3' }), whole = run({ motif: 'theopilium', detail: '3', plateJoin: 'whole' });
  assert.equal(whole[0].polylines.length, ink[0].polylines.length - d.edge.length + 1);
  const [first] = whole[0].polylines;
  assert.ok(Math.hypot(first[0][0] - first.at(-1)[0], first[0][1] - first.at(-1)[1]) < 1e-9);
  // Motiver uten slik kant får samme streker, bare flere forbindelser
  assert.equal(run({ motif: 'megalops', plateJoin: 'whole' })[1].polylines.length, run({ motif: 'megalops' })[1].polylines.length);
});
