// Maneter: tegningene er sporet fra gamle pennetegninger og skal følge dem, ikke regnes ut
import test from 'node:test';
import assert from 'node:assert/strict';
import { JELLY, JELLY_KINDS, jellyfish } from '../core/jellyfish.js';
import { createPaper } from '../core/paper.js';
import * as gen from '../generators/jellyfish.js';

const paper = createPaper({ format: 'A4', orientation: 'portrait', marginMm: 15 });
const base = Object.fromEntries(gen.meta.params.filter((d) => d.key).map((d) => [d.key, d.default]));
const draw = (extra) => gen.generate({ params: { ...base, ...extra }, paper, boundsMm: paper.boundsMm, widthMm: paper.widthMm, heightMm: paper.heightMm });
const ink = (layers) => layers.flatMap((l) => l.polylines).reduce((s, pl) => s + pl.reduce((t, q, i) => (i ? t + Math.hypot(q[0] - pl[i - 1][0], q[1] - pl[i - 1][1]) : 0), 0), 0);

test('hver manet tegnes innenfor margene, og likt hver gang', () => {
  const b = paper.boundsMm;
  for (const species of JELLY_KINDS) {
    const layers = draw({ species });
    const pts = layers.flatMap((l) => l.polylines).flat();
    assert.ok(pts.length > 500, species);
    for (const [x, y] of pts) assert.ok(x >= b.x - 0.01 && x <= b.x + b.w + 0.01 && y >= b.y - 0.01 && y <= b.y + b.h + 0.01, `${species} går utenfor`);
    assert.equal(JSON.stringify(layers), JSON.stringify(draw({ species })));
  }
});

test('ingenting er regnet ut: hver strek på arket er en strek fra sporingen, bare flyttet og skalert', () => {
  for (const species of JELLY_KINDS) {
    const d = JELLY[species];
    const lines = draw({ species, jellyJoin: 'scan' })[0].polylines;
    assert.equal(lines.length, d.lines.length, species);
    const k = (lines[0][1][0] - lines[0][0][0]) / (d.lines[0][2] - d.lines[0][0]) || (lines[0][1][1] - lines[0][0][1]) / (d.lines[0][3] - d.lines[0][1]);
    const x0 = lines[0][0][0] - d.lines[0][0] * k, y0 = lines[0][0][1] - d.lines[0][1] * k;
    lines.forEach((pl, i) => pl.forEach(([x, y], j) => {
      assert.ok(Math.abs(x - (x0 + d.lines[i][2 * j] * k)) < 1e-6 && Math.abs(y - (y0 + d.lines[i][2 * j + 1] * k)) < 1e-6, species);
    }));
  }
});

test('strekene møtes: nivåene tar bort hele grupper, aldri en strek som andre henger i', () => {
  for (const species of JELLY_KINDS) {
    const d = JELLY[species];
    assert.equal(d.groups.length, d.lines.length);
    let before = 0;
    for (const detail of [1, 2, 3]) {
      const { lines } = jellyfish(species, { detail, join: 'scan' });
      assert.ok(lines.length > before, `${species} nivå ${detail}`);
      before = lines.length;
    }
    // på nivå 1 er hver gruppe enten helt med eller helt borte
    const kept = new Set(jellyfish(species, { detail: 1, join: 'scan' }).lines.map((l) => l[0].join()));
    const state = new Map();
    d.lines.forEach((s, i) => {
      const on = kept.has(`${s[0]},${s[1]}`);
      if (state.has(d.groups[i]) && state.get(d.groups[i]) !== on) assert.fail(`${species}: gruppe ${d.groups[i]} er delt`);
      state.set(d.groups[i], on);
    });
  }
});

test('hull mellom streker: som i skannet, lukket der skannet viser blekk, eller sammenhengende linjer', () => {
  for (const species of JELLY_KINDS) {
    const scan = draw({ species, jellyJoin: 'scan' }), inked = draw({ species, jellyJoin: 'ink' }), near = draw({ species, jellyJoin: 'near', jellyJoinMm: 2 });
    assert.equal(scan.length, 1, species);
    assert.equal(JSON.stringify(scan[0].polylines), JSON.stringify(inked[0].polylines), 'strekene selv endres ikke');
    assert.ok(inked[1].polylines.length > 0 && near[1].polylines.length > inked[1].polylines.length, species);
    // en forbindelse er kort: aldri lengre enn valget
    const k = Math.min(paper.boundsMm.w / JELLY[species].w, paper.boundsMm.h / JELLY[species].h) * 0.92; // mm per bildepunkt
    for (const [a, b] of near[1].polylines) assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) <= Math.max(2, 36 * k) + 0.01, species);
  }
  assert.ok(ink(draw({ jellyJoin: 'near', jellyJoinMm: 4 })) > ink(draw({ jellyJoin: 'near', jellyJoinMm: 0.5 })));
});

test('størrelsen følger valget, og oppsett fra den beregnede utgaven får en manet som finnes', () => {
  const span = (layers) => { const xs = layers.flatMap((l) => l.polylines).flat().map((q) => q[0]); return Math.max(...xs) - Math.min(...xs); };
  assert.ok(span(draw({ jellySizePct: 40 })) < 0.5 * span(draw({ jellySizePct: 92 })));
  const old = { moon: 'aurelia', lion: 'cyanea', blue: 'cyanea', compass: 'chrysaora', barrel: 'rhizostoma', crown: 'periphylla', gooseberry: 'pleurobrachia', mixed: 'aurelia' };
  for (const [was, now] of Object.entries(old)) assert.equal(gen.upgradeParams({ species: was, view: 'side', detail: '4' }).species, now);
  assert.equal(gen.upgradeParams({ species: 'moon', view: 'top', detail: '2' }).species, 'aureliaUnder');
  assert.equal(gen.upgradeParams({ species: 'moon', detail: '4' }).detail, '3');
  assert.equal(JSON.stringify(draw({ species: 'lion', detail: '4' })), JSON.stringify(draw({ species: 'cyanea', detail: '3' })));
});
