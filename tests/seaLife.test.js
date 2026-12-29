// Sjøstjerner, havdyr og alger: tegningene er sporet fra gamle tresnitt og skal følge dem, ikke regnes ut
import test from 'node:test';
import assert from 'node:assert/strict';
import './tracedAll.js';
import { SEA_ALGAE, SEA_KINDS, seaPlate } from '../core/seaPlates.js';
import { LATIN_NAMES } from '../core/latinNames.js';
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
    let n = 0;
    for (const pl of layers[0].polylines) for (const [x, y] of pl) {
      n++;
      if (!(x >= b.x - 0.01 && x <= b.x + b.w + 0.01 && y >= b.y - 0.01 && y <= b.y + b.h + 0.01)) assert.fail(`${species} går utenfor`);
    }
    assert.ok(n > 5000, species);
  }
  assert.equal(JSON.stringify(draw({ species: 'bryopsis' })), JSON.stringify(draw({ species: 'bryopsis' })));
});

test('ingenting er regnet ut: helt til venstre er hver strek på arket en strek fra sporingen, bare flyttet og skalert', () => {
  for (const species of SEA_KINDS) {
    const d = seaPlate(species), src = d.lines;
    const layers = draw({ species, traceJoin: 0, traceDetail: 0, traceDark: 0 });
    assert.equal(layers.length, 1, species);
    const lines = layers[0].polylines;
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

test('de felles glidebryterne virker: færre detaljer gir færre streker, og forbindelsene over hull tegnes med samme penn', () => {
  for (const species of ['asterias', 'virgularia', 'corallina']) {
    const all = draw({ species })[0].polylines.length;
    const some = draw({ species, traceDetail: 55 })[0].polylines.length, few = draw({ species, traceDetail: 100 })[0].polylines.length;
    assert.ok(all > some && some > few && few > 0, species);
    const joined = draw({ species, traceJoin: 60 });
    const own = draw({ species, traceJoin: 0 });
    assert.equal(joined.length, own.length, species);
    assert.ok(joined[0].polylines.slice(-5).every((pl) => pl.length === 2), species);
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
  assert.ok(links.filter((l) => /^https:\/\/archive\.org\/details\/(historyofbritish00forb_0|seasidebookbeing00harv_0|skjoldkrebs00step)\/page\/n\d+\/mode\/1up$/.test(l)).length === SEA_KINDS.length);
  assert.ok(!JSON.stringify(ALGO_CREDITS.seaLife).includes('Haeckel'));
});

test('de bygde sjøstjernene er tatt ut av lista, men tegnes fortsatt for gamle oppsett', () => {
  const def = GENERATORS.find((g) => g.meta.id === 'seaUrchins').meta.params.find((d) => d.key === 'species');
  for (const old of ['asterias', 'crossaster', 'ophiothrix', 'medusa', 'antedon', 'stars', 'mixed']) assert.ok(def.legacy.includes(old) && !def.options.includes(old), old);
  for (const kept of ['green', 'heart', 'dollar', 'encrinus', 'pentacrinites', 'fossils']) assert.ok(def.options.includes(kept), kept);
});
