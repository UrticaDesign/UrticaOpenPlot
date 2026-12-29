// tests/oldPlates.test.js
// «Gamle naturplansjer»: strekene er sporet fra originalen og skal ikke regnes om (Urtica 27. des.: «Skal alltid være
// trofast mot originalen og ikke stilisert»). Testene vokter at dataene tegnes som de er, bare skalert til arket.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { applyHandDrawn, handPreset } from '../core/handDrawn.js';
import { TRACE_PRESETS, tracedParams, tracedStrokes } from '../core/tracedPlate.js';
import './tracedAll.js';
import { generate, hasPlateOutline, hasPlateTone, meta, PLATE_MOTIFS, plateData, plateImage, SHADOWS_OFFERED, upgradeParams } from '../generators/oldPlates.js';
const DATA = Object.fromEntries(PLATE_MOTIFS.map((m) => [m, plateData(m)]));
const megalops = DATA.megalops;

const b = { x: 10, y: 10, w: 277, h: 190 };
const defaults = Object.fromEntries(meta.params.filter((p) => p.key).map((p) => [p.key, p.default]));
const run = (params = {}) => generate({ boundsMm: b, params: { ...defaults, ...params } });
const count = (layers) => layers.reduce((n, l) => n + l.polylines.length, 0);

test('alle motivene gir streker innenfor tegneområdet, og hvert har et bilde av originalen', () => {
  for (const motif of PLATE_MOTIFS) {
    const layers = run({ motif, traceDetail: 0 });
    assert.ok(count(layers) > 40, motif);
    for (const l of layers) for (const pl of l.polylines) for (const [x, y] of pl) {
      assert.ok(x >= b.x - 1e-6 && x <= b.x + b.w + 1e-6 && y >= b.y - 1e-6 && y <= b.y + b.h + 1e-6, motif);
    }
    assert.ok(fs.existsSync(new URL('../' + plateImage(motif), import.meta.url)), motif + ' mangler bilde');
    assert.equal(layers[0].plate.src, plateImage(motif));
  }
});

test('strekene er de sporede, bare skalert: samme antall punkter og samme forhold som i dataene', () => {
  const layers = run({ motif: 'megalops', traceDetail: 0, plateSizePct: 100, traceJoin: 20 });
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
  const all = lines({ traceDetail: 0 }), some = lines({ traceDetail: 40 }), few = lines({ traceDetail: 100 });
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
  assert.ok(Math.abs((bx - ax) / (cy - ay) - DATA.anarhichas.w / DATA.anarhichas.h) < 1e-6);
});

test('oppsett fra den første prøven åpnes med motivet som svarer til det gamle navnet', () => {
  assert.equal(upgradeParams({ motif: 'fish' }).motif, 'megalops');
  // Motivene fra Haeckel er tatt ut (Urtica 28. des.): gamle oppsett med dem faller tilbake på det første motivet
  assert.ok(!PLATE_MOTIFS.some((m) => /amphicoryna|globigerina|lagena|theopilium/.test(m)));
  assert.equal(run({ motif: 'lagena' })[0].polylines.length, run({ motif: 'megalops' })[0].polylines.length);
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

test('hull mellom streker: forbindelsene ligger i sitt eget lag opp til 20, og over det med samme penn, uten å endre strekene', () => {
  const joins = (params) => run({ traceDetail: 0, ...params }).find((l) => l.layerIndex === 2)?.polylines || [];
  const strokes = (params) => run({ traceDetail: 0, ...params }).find((l) => l.layerIndex === 1).polylines;
  const scan = strokes({ traceJoin: 0 }), ink = joins({ traceJoin: 20 });
  const near = strokes({ traceJoin: 45 }).slice(scan.length);
  assert.equal(joins({ traceJoin: 0 }).length, 0);
  assert.equal(joins({ traceJoin: 45 }).length, 0);
  assert.ok(ink.length > 0 && near.length > ink.length);
  assert.deepEqual(strokes({ traceJoin: 20 }), scan);
  assert.deepEqual(strokes({ traceJoin: 45 }).slice(0, scan.length), scan);
  for (const pl of near) assert.equal(pl.length, 2);
});

test('skyggelaget tilbys ikke før en skygge er god nok (Urtica 27. des. 21:55)', () => {
  assert.equal(SHADOWS_OFFERED, false);
  for (const motif of PLATE_MOTIFS) assert.ok(!run({ motif }).some((l) => l.layerIndex === 3), motif);
  for (const key of ['plateShade', 'plateShadeMm']) assert.equal(meta.params.find((f) => f.key === key).showIf({ motif: 'limosa', plateShade: true }), false);
});

test('med håndtegnet uttrykk møtes strekene fortsatt: forbindelsene ender inntil en strek', () => {
  const layers = run({ motif: 'limosa', traceDetail: 0, traceJoin: 20 }).map((l) => ({ ...l, stackIndex: 0 }));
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

test('sammenhengende linjer: motiver uten eget helt omriss får samme streker, bare flere forbindelser', () => {
  assert.equal(run({ motif: 'megalops', traceJoin: 20 })[1].polylines.length, run({ motif: 'megalops', traceJoin: 0 })[1].polylines.length);
  assert.ok(run({ motif: 'megalops', traceJoin: 45 })[1].polylines.length > run({ motif: 'megalops', traceJoin: 0 })[1].polylines.length);
});

test('de felles glidebryterne: helt til venstre er alle strekene med uendret, og hver av dem virker jevnt mot høyre', () => {
  const d = DATA.clupea;
  const left = tracedStrokes(d, { traceJoin: 0, traceDetail: 0, traceDark: 0 }, 0.07);
  assert.deepEqual(left.lines, d.lines);
  assert.equal(left.joins.length, 0);
  for (const key of ['traceDetail', 'traceDark']) {
    const counts = [0, 25, 50, 75, 100].map((v) => tracedStrokes(d, { traceJoin: 0, traceDetail: 0, traceDark: 0, [key]: v }, 0.07).lines.length);
    for (let i = 1; i < counts.length; i++) assert.ok(counts[i] <= counts[i - 1], `${key}: ${counts}`);
    assert.ok(counts[4] < counts[0], `${key}: ${counts}`);
  }
  const joins = [0, 20, 50, 100].map((v) => tracedStrokes(d, { traceJoin: v, traceDetail: 0, traceDark: 0 }, 0.07).joins.length);
  assert.ok(joins[0] === 0 && joins[1] > 0 && joins[2] >= joins[1], `${joins}`);
  // Sammenheng tar aldri bort annet enn prikker: nesten alle strekene er med også lengst til høyre
  const right = tracedStrokes(d, { traceJoin: 100, traceDetail: 0, traceDark: 0 }, 0.07);
  const length = (ls) => ls.reduce((sum, s) => { for (let i = 2; i < s.length; i += 2) sum += Math.hypot(s[i] - s[i - 2], s[i + 1] - s[i - 1]); return sum; }, 0);
  assert.ok(length(right.lines) > 0.97 * length(d.lines));
  // Endene står fast når strekene jevnes, så de fortsatt møtes
  const i = right.kept.findIndex((on, n) => on && d.lines[n].length > 20), n = right.kept.slice(0, i).filter(Boolean).length;
  assert.deepEqual(right.lines[n].slice(0, 2), d.lines[i].slice(0, 2));
});

test('ferdige valg stiller de tre glidebryterne, og gamle oppsett oversettes', () => {
  const fields = tracedParams();
  assert.deepEqual(fields.map((f) => f.key), ['tracePreset', 'traceJoin', 'traceDetail', 'traceDark', 'tracePenMm', 'traceSmooth']);
  // Tilpass til pennen: en bred penn tar ut streker der de ligger tettere enn pennen er bred
  const fit = (mm) => tracedStrokes(DATA.clupea, { traceJoin: 0, tracePenMm: mm }, 0.07).lines.length;
  assert.ok(fit(1.2) < fit(0.4) && fit(0.4) <= fit(0), `${[fit(0), fit(0.4), fit(1.2)]}`);
  for (const [name, values] of Object.entries(TRACE_PRESETS)) for (const key of Object.keys(values)) assert.equal(fields[0].onPick[name][key], values[key]);
  assert.deepEqual(upgradeParams({ motif: 'gadus', detail: '1', plateJoin: 'scan' }), { motif: 'gadus', traceDetail: 100, traceJoin: 0 });
  assert.equal(upgradeParams({ motif: 'gadus', plateJoin: 'near', plateJoinMm: 0.5 }).traceJoin, 60);
});

test('feltene vet hvilke motiver som har omriss og tone, uten at dataene er hentet', () => {
  for (const m of PLATE_MOTIFS) {
    assert.equal(hasPlateOutline(m), DATA[m].outline.length > 0, m);
    assert.equal(hasPlateTone(m), !!DATA[m].tone, m);
  }
});
