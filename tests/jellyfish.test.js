// Maneter: tegningene er sporet fra gamle pennetegninger og skal følge dem, ikke regnes ut
import test from 'node:test';
import assert from 'node:assert/strict';
import './tracedAll.js';
import { JELLY_KINDS, jellyPlate } from '../core/jellyfish.js';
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

test('ingenting er regnet ut: med alt til venstre er hver strek på arket en strek fra sporingen, bare flyttet og skalert', () => {
  const b = paper.boundsMm;
  for (const species of JELLY_KINDS) {
    const d = jellyPlate(species);
    const lines = draw({ species, traceJoin: 0, traceDetail: 0, traceDark: 0, jellySizePct: 100 })[0].polylines;
    assert.equal(lines.length, d.lines.length, species);
    const k = Math.min(b.w / d.w, b.h / d.h);
    const x0 = b.x + b.w / 2 - (d.w / 2) * k, y0 = b.y + b.h / 2 - (d.h / 2) * k;
    lines.forEach((pl, i) => {
      assert.equal(pl.length, d.lines[i].length / 2);
      pl.forEach(([x, y], q) => {
        assert.ok(Math.abs(x - (x0 + d.lines[i][2 * q] * k)) < 1e-6 && Math.abs(y - (y0 + d.lines[i][2 * q + 1] * k)) < 1e-6, `${species} strek ${i}`);
      });
    });
  }
});

test('alle strekene fra originalen er med: tegningene har også de svake strekene', () => {
  // Antallet fra sporingen 28. des. 2026, da under 1 % av blekket i skannet var uten strek
  const least = { aurelia: 1200, aureliaUnder: 2700, cyanea: 650, rhizostoma: 1800, periphylla: 800, pleurobrachia: 700 };
  for (const species of JELLY_KINDS) assert.ok(jellyPlate(species).lines.length >= least[species], species);
});

test('detaljer mot høyre gir mindre blekk, og forbindelsene over hull får samme penn når sammenhengen er over 20', () => {
  for (const species of JELLY_KINDS) {
    const all = ink(draw({ species, traceDetail: 0 })), some = ink(draw({ species, traceDetail: 60 })), few = ink(draw({ species, traceDetail: 100 }));
    assert.ok(all > some && some > few && few > 0, `${species}: ${all} ${some} ${few}`);
    assert.equal(draw({ species, traceJoin: 0 }).length, 1, species);
    const joined = draw({ species, traceJoin: 60 });
    assert.equal(joined.length, 1, species);
    assert.ok(joined[0].polylines.length > draw({ species, traceJoin: 0 })[0].polylines.length, species);
  }
});

test('størrelse, dreiing og gamle oppsett', () => {
  const b = paper.boundsMm;
  const span = (layers) => { const xs = layers.flatMap((l) => l.polylines).flat().map((q) => q[0]); return Math.max(...xs) - Math.min(...xs); };
  assert.ok(span(draw({ jellySizePct: 40 })) < span(draw({ jellySizePct: 90 })) * 0.5);
  for (const jellyTurnDeg of [-135, 37, 90, 180]) {
    for (const [x, y] of draw({ species: 'rhizostoma', jellyTurnDeg, jellySizePct: 100 }).flatMap((l) => l.polylines).flat()) {
      assert.ok(x >= b.x - 0.01 && x <= b.x + b.w + 0.01 && y >= b.y - 0.01 && y <= b.y + b.h + 0.01, `dreid ${jellyTurnDeg}`);
    }
  }
  const old = { moon: 'aurelia', lion: 'cyanea', blue: 'cyanea', compass: 'aurelia', barrel: 'rhizostoma', crown: 'periphylla', gooseberry: 'pleurobrachia', mixed: 'aurelia' };
  for (const [was, now] of Object.entries(old)) assert.equal(gen.upgradeParams({ species: was }).species, now);
  assert.equal(gen.upgradeParams({ species: 'moon', view: 'top' }).species, 'aureliaUnder');
  assert.deepEqual(gen.upgradeParams({ species: 'cyanea', detail: '1', jellyJoin: 'near' }), { species: 'cyanea', detail: '1', jellyJoin: 'near', traceDetail: 70, traceJoin: 60 });
});
