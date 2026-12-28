// Sjøstjerner, havdyr og alger: tegningene er sporet fra gamle tresnitt og skal følge dem, ikke regnes ut
import test from 'node:test';
import assert from 'node:assert/strict';
import { SEA_ALGAE, SEA_KINDS, SEA_PLATES, seaPlate, unpack } from '../core/seaPlates.js';
import { LATIN_NAMES } from '../core/latinNames.js';
import { DICE_RECIPES } from '../core/diceRecipes.js';
import { ALGO_CREDITS } from '../generators/credits.js';
import { GENERATORS } from '../generators/index.js';
import { createPaper } from '../core/paper.js';
import * as gen from '../generators/seaLife.js';

const paper = createPaper({ format: 'A4', orientation: 'portrait', marginMm: 15 });
const base = Object.fromEntries(gen.meta.params.filter((d) => d.key).map((d) => [d.key, d.default]));
const draw = (extra) => gen.generate({ params: { ...base, ...extra }, paper, boundsMm: paper.boundsMm, widthMm: paper.widthMm, heightMm: paper.heightMm });

test('hvert motiv tegnes innenfor margene, og likt hver gang', () => {
  const b = paper.boundsMm;
  for (const species of SEA_KINDS) {
    const layers = draw({ species, seaTurnDeg: species === 'asterias' ? 33 : 0 });
    assert.equal(layers.length, 1, species);
    let n = 0;
    for (const pl of layers[0].polylines) for (const [x, y] of pl) {
      n++;
      if (!(x >= b.x - 0.01 && x <= b.x + b.w + 0.01 && y >= b.y - 0.01 && y <= b.y + b.h + 0.01)) assert.fail(`${species} går utenfor`);
    }
    assert.ok(n > 5000, species);
  }
  assert.equal(JSON.stringify(draw({ species: 'bryopsis' })), JSON.stringify(draw({ species: 'bryopsis' })));
});

test('ingenting er regnet ut: hver strek på arket er en strek fra sporingen, bare flyttet og skalert', () => {
  for (const species of SEA_KINDS) {
    const d = SEA_PLATES[species], src = unpack(d.s);
    const lines = draw({ species })[0].polylines;
    assert.equal(lines.length, src.length, species);
    const k = Math.min(paper.boundsMm.w / d.w, paper.boundsMm.h / d.h) * 0.92;
    const x0 = lines[0][0][0] - src[0][0] * k, y0 = lines[0][0][1] - src[0][1] * k;
    for (let i = 0; i < lines.length; i += 7) {
      lines[i].forEach(([x, y], j) => {
        if (Math.abs(x - (x0 + src[i][2 * j] * k)) > 1e-6 || Math.abs(y - (y0 + src[i][2 * j + 1] * k)) > 1e-6) assert.fail(`${species}: strek ${i} er flyttet`);
      });
    }
  }
});

test('detaljnivåene tar bort hele grupper av streker som henger sammen, aldri en strek som andre henger i', () => {
  const key = (l) => `${l[0][0]},${l[0][1]},${l.length},${l[l.length - 1][0]},${l[l.length - 1][1]}`;
  for (const species of SEA_KINDS) {
    const all = seaPlate(species, { detail: 3 }).lines;
    let before = 0;
    for (const detail of [1, 2, 3]) {
      const { lines } = seaPlate(species, { detail });
      assert.ok(lines.length > before, `${species} nivå ${detail}`);
      before = lines.length;
    }
    // En strek som er med på nivå 1, har med seg alle strekene som møter den i en ende
    const kept = new Set(seaPlate(species, { detail: 1 }).lines.map(key));
    const ends = new Map();
    all.forEach((l) => {
      const on = kept.has(key(l));
      for (const q of [l[0], l[l.length - 1]]) {
        const at = `${q[0]},${q[1]}`;
        if (ends.has(at) && ends.get(at) !== on) assert.fail(`${species}: en gruppe er delt ved ${at}`);
        ends.set(at, on);
      }
    });
  }
});

test('hull mellom streker: på 0 er alt som i originalen, ellers kommer korte forbindelser i et eget lag', () => {
  for (const species of ['asterias', 'virgularia', 'corallina']) {
    const plain = draw({ species }), joined = draw({ species, seaJoinMm: 1 }), more = draw({ species, seaJoinMm: 2 });
    assert.equal(JSON.stringify(plain[0].polylines), JSON.stringify(joined[0].polylines), 'strekene selv endres ikke');
    assert.equal(joined.length, 2, species);
    assert.ok(more[1].polylines.length >= joined[1].polylines.length && joined[1].polylines.length > 0, species);
    for (const [a, b] of more[1].polylines) assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) <= 2.01, species);
    for (const [a, b] of joined[1].polylines) assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) <= 1.01, species);
  }
});

test('størrelsen følger valget, og algene har sin egen farge', () => {
  const span = (layers) => { let lo = Infinity, hi = -Infinity; for (const pl of layers[0].polylines) for (const q of pl) { lo = Math.min(lo, q[0]); hi = Math.max(hi, q[0]); } return hi - lo; };
  assert.ok(span(draw({ seaSizePct: 40 })) < 0.5 * span(draw({ seaSizePct: 92 })));
  assert.notEqual(draw({ species: SEA_ALGAE[0] })[0].color, draw({})[0].color);
});

test('hvert motiv har dagens latinske navn og en kilde med lenke til originalen', () => {
  assert.deepEqual(Object.keys(LATIN_NAMES.seaLife).sort(), [...SEA_KINDS].sort());
  const links = ALGO_CREDITS.seaLife.map((c) => c[1]);
  assert.ok(links.filter((l) => /^https:\/\/archive\.org\/details\/(historyofbritish00forb_0|seasidebookbeing00harv_0)\/page\/n\d+\/mode\/1up$/.test(l)).length === SEA_KINDS.length);
  assert.ok(!JSON.stringify(ALGO_CREDITS.seaLife).includes('Haeckel'));
});

test('valg som er tatt ut av en liste, finnes fortsatt, men er verken standard, start eller oppskrift', () => {
  let found = 0;
  for (const g of GENERATORS) {
    for (const def of g.meta.params.filter((d) => d.retired)) {
      found++;
      assert.ok(def.retired.every((o) => def.options.includes(o)), g.meta.id);
      assert.ok(def.options.some((o) => !def.retired.includes(o)), g.meta.id);
      assert.ok(!def.retired.includes(def.default), `${g.meta.id}: standardvalget er tatt ut`);
      for (const s of g.meta.starts ?? []) assert.ok(!def.retired.includes(s.params[def.key]), `${g.meta.id}: ${s.name}`);
      assert.ok(!def.retired.some((o) => JSON.stringify(DICE_RECIPES[g.meta.id] ?? {}).includes(`"${o}"`)), `${g.meta.id}: en oppskrift bruker et valg som er tatt ut`);
    }
  }
  assert.ok(found > 0);
  // De bygde sjøstjernene tegnes fortsatt for gamle oppsett
  const urchins = GENERATORS.find((g) => g.meta.id === 'seaUrchins');
  assert.ok(urchins.meta.params.find((d) => d.key === 'species').retired.includes('asterias'));
});
