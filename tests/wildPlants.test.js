// Vanlige planter: tegningene er sporet fra gamle tresnitt og trestikk og skal følge dem, ikke regnes ut
import test from 'node:test';
import assert from 'node:assert/strict';
import { WILD_PLANTS, WILD_PLANT_KINDS, wildPlant } from '../core/wildPlants.js';
import { LATIN_NAMES } from '../core/latinNames.js';
import { createPaper } from '../core/paper.js';
import { optimizeLayers } from '../core/optimizer.js';
import * as gen from '../generators/wildPlants.js';
import './tracedAll.js'; // strekene i de sporede tegningene

const paper = createPaper({ format: 'A4', orientation: 'portrait', marginMm: 15 });
const base = Object.fromEntries(gen.meta.params.filter((d) => d.key).map((d) => [d.key, d.default]));
const draw = (extra) => gen.generate({ params: { ...base, ...extra }, paper, boundsMm: paper.boundsMm, widthMm: paper.widthMm, heightMm: paper.heightMm });
const ink = (layers) => layers.flatMap((l) => l.polylines).reduce((s, pl) => s + pl.reduce((t, q, i) => (i ? t + Math.hypot(q[0] - pl[i - 1][0], q[1] - pl[i - 1][1]) : 0), 0), 0);

test('hver plante tegnes innenfor margene, og likt hver gang', () => {
  const b = paper.boundsMm;
  for (const species of WILD_PLANT_KINDS) {
    const layers = draw({ species });
    const pts = layers.flatMap((l) => l.polylines).flat();
    assert.ok(pts.length > 300, species);
    for (const [x, y] of pts) assert.ok(x >= b.x - 0.01 && x <= b.x + b.w + 0.01 && y >= b.y - 0.01 && y <= b.y + b.h + 0.01, `${species} går utenfor`);
    assert.equal(JSON.stringify(layers), JSON.stringify(draw({ species })));
  }
});

test('ingenting er regnet ut: hver strek på arket er en strek fra sporingen, bare flyttet og skalert', () => {
  for (const species of WILD_PLANT_KINDS) {
    const d = WILD_PLANTS[species];
    const lines = draw({ species, wildJoin: 'scan' })[0].polylines;
    assert.equal(lines.length, d.lines.length, species);
    const k = Math.min(paper.boundsMm.w / d.w, paper.boundsMm.h / d.h) * 0.96;
    const x0 = lines[0][0][0] - d.lines[0][0] * k, y0 = lines[0][0][1] - d.lines[0][1] * k;
    lines.forEach((pl, i) => pl.forEach(([x, y], j) => {
      assert.ok(Math.abs(x - (x0 + d.lines[i][2 * j] * k)) < 1e-6 && Math.abs(y - (y0 + d.lines[i][2 * j + 1] * k)) < 1e-6, species);
    }));
  }
});

test('strekene møtes: nivåene tar bort hele grupper, aldri en strek som andre henger i', () => {
  for (const species of WILD_PLANT_KINDS) {
    const d = WILD_PLANTS[species];
    assert.equal(d.groups.length, d.lines.length);
    let before = 0;
    for (const detail of [1, 2, 3]) {
      const { lines } = wildPlant(species, { detail, join: 'scan' });
      assert.ok(lines.length > before, `${species} nivå ${detail}`);
      before = lines.length;
    }
    // på nivå 1 er hver gruppe enten helt med eller helt borte
    const { lines } = wildPlant(species, { detail: 1, join: 'scan' });
    const kept = new Set(lines.map((l) => l.flat().join()));
    const state = new Map();
    d.lines.forEach((s, i) => {
      const on = kept.has(s.join());
      if (state.has(d.groups[i]) && state.get(d.groups[i]) !== on) assert.fail(`${species}: gruppe ${d.groups[i]} er delt`);
      state.set(d.groups[i], on);
    });
  }
});

test('hull mellom streker: som i skannet, lukket der skannet viser blekk, eller sammenhengende linjer', () => {
  for (const species of WILD_PLANT_KINDS.filter((k) => !/Lindman$/.test(k))) {
    const scan = draw({ species, wildJoin: 'scan' }), inked = draw({ species, wildJoin: 'ink' }), near = draw({ species, wildJoin: 'near', wildJoinMm: 2 });
    assert.equal(scan.length, 1, species);
    assert.equal(JSON.stringify(scan[0].polylines), JSON.stringify(inked[0].polylines), 'strekene selv endres ikke');
    // Sammenhengende linjer tegnes med én penn, så forbindelsene ligger i samme lag som strekene
    assert.equal(near.length, 1, species);
    const added = near[0].polylines.length - scan[0].polylines.length;
    assert.ok(inked[1].polylines.length > 0 && added >= inked[1].polylines.length, species);
    if (/Fuchs/.test(species)) assert.ok(added > inked[1].polylines.length, species);
  }
  assert.ok(ink(draw({ wildJoin: 'near', wildJoinMm: 4 })) > ink(draw({ wildJoin: 'near', wildJoinMm: 0.5 })));
});

test('størrelsen og dreiingen følger valgene, og et ukjent valg gir svartsøtvieren', () => {
  const span = (layers) => { const xs = layers.flatMap((l) => l.polylines).flat().map((q) => q[0]); return Math.max(...xs) - Math.min(...xs); };
  assert.ok(span(draw({ wildSizePct: 40 })) < 0.5 * span(draw({ wildSizePct: 96 })));
  assert.ok(span(draw({ species: 'thapsusFuchs', wildTurnDeg: 90 })) > 1.25 * span(draw({ species: 'thapsusFuchs' })), 'den høye planten ligger på tvers');
  assert.equal(JSON.stringify(draw({ species: 'finnesIkke' })), JSON.stringify(draw({ species: 'nigrumFuchs' })));
});

test('hver tegning har et latinsk navn og en kilde med lenke til skannet', async () => {
  assert.deepEqual(Object.keys(LATIN_NAMES.wildPlants).sort(), [...WILD_PLANT_KINDS].sort());
  const { ALGO_CREDITS } = await import('../generators/credits.js');
  const links = ALGO_CREDITS.wildPlants.map(([, url]) => url);
  for (const book of ['Dehistoriastirp00Fuch', 'illustrationsofb00fitc', 'b30457051_0001', 'b30457051_0002', 'b30457051_0003', 'b30457051_0004', 'billederafnorden01lind', 'billederafnorden02ment']) assert.ok(links.some((u) => u.includes(book)), book);
});

test('kobberstikkene fra Flora Danica kan tegnes som bare omriss, de andre endres ikke av valget', () => {
  const all = draw({ species: 'anemoneNemorosaFD' }), outline = draw({ species: 'anemoneNemorosaFD', wildLook: 'outline' });
  assert.equal(outline.length, 1, 'omrisset har ingen forbindelser');
  assert.ok(outline[0].polylines.length > 5 && outline[0].polylines.length < all[0].polylines.length / 20);
  for (const line of outline[0].polylines) assert.deepEqual(line[0], line[line.length - 1], 'hvert omriss er lukket');
  assert.equal(JSON.stringify(draw({ wildLook: 'outline' })), JSON.stringify(draw({})));
  const field = (key) => gen.meta.params.find((f) => f.key === key);
  assert.equal(field('wildLook').showIf({ species: 'nigrumFuchs' }), false);
  assert.equal(field('detail').showIf({ species: 'anemoneNemorosaFD', wildLook: 'outline' }), false);
});

test('plantene fra Lindmans malte plansjer er bundet sammen, så pennen løftes få ganger', () => {
  const painted = WILD_PLANT_KINDS.filter((k) => /Lindman$/.test(k));
  assert.ok(painted.length >= 15, String(painted.length));
  for (const species of painted) {
    const layers = draw({ species });
    assert.equal(layers.length, 1, species);
    const groups = new Set(WILD_PLANTS[species].groups).size;
    assert.ok(groups <= 45, `${species}: ${groups} grupper av streker som henger sammen`);
    const [{ polylines }] = optimizeLayers(layers, { penLiftMode: 'even', drawTimes: '2', enableLineJoining: true, enablePathSorting: true });
    assert.ok(polylines.length <= 60, `${species}: ${polylines.length} strekninger når hver strek tegnes to ganger`);
  }
});
