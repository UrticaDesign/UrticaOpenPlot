import test from 'node:test';
import assert from 'node:assert/strict';
import { needsAudio } from '../core/audioSampler.js';
import './tracedAll.js'; // strekene i de sporede tegningene
import { GENERATORS, getGenerator, defaultParams } from '../generators/index.js';
import { DICE_RECIPES } from '../core/diceRecipes.js';
import { harmonize } from '../core/harmony.js';
import { designProblem } from '../core/designCheck.js';
import { runPipeline } from '../core/pipeline.js';
import { defaultGlobals as newGlobals } from '../core/settings.js';

// Testene måler strekene i mønsteret, så de holdes hver for seg i stedet for å bindes til lange linjer
const defaultGlobals = () => ({ ...newGlobals(), penLiftMode: 'ends' });

function seeded(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('alle algoritmer har minst tre oppskrifter, og oppskriftene viser bare til felt og verdier som finnes', () => {
  const ids = new Set(GENERATORS.map((g) => g.meta.id));
  for (const id of Object.keys(DICE_RECIPES)) assert.ok(ids.has(id), `${id}: ukjent algoritme i core/diceRecipes.js`);
  for (const g of GENERATORS) {
    const recipe = DICE_RECIPES[g.meta.id];
    assert.ok(recipe?.sets.length >= 3, `${g.meta.id}: mangler oppskrifter i core/diceRecipes.js`);
    const defs = new Map(g.meta.params.filter((d) => d.key).map((d) => [d.key, d]));
    for (const { when = {}, ...set } of [recipe.base || {}, ...recipe.sets]) {
      for (const [k, spec] of [...Object.entries(when), ...Object.entries(set)]) {
        const def = defs.get(k);
        assert.ok(def, `${g.meta.id}: feltet ${k} finnes ikke`);
        for (const v of Array.isArray(spec) ? spec : spec?.of || [spec]) {
          const ok = def.type === 'range' ? v >= def.min && v <= def.max : def.type === 'select' ? def.options.includes(v) : typeof v === 'boolean';
          assert.ok(ok, `${g.meta.id}.${k}: ${JSON.stringify(v)} er ikke en gyldig verdi`);
        }
      }
    }
  }
});

test('terningen begynner på nytt hver gang, og rører ikke brukerens eget innhold', () => {
  for (const g of GENERATORS) {
    const own = g.meta.params.filter((d) => d.key && (d.noRandom || d.type === 'text')).map((d) => d.key);
    const recipe = DICE_RECIPES[g.meta.id];
    const inRecipe = new Set([recipe.base || {}, ...recipe.sets, ...Object.values(g.meta.presets || {})].flatMap((s) => Object.keys(s)));
    const start = defaultParams(g);
    // Samme kast gir samme design, enten det kommer først eller etter mange andre
    let p = start;
    for (let i = 0; i < 10; i++) p = harmonize(g.meta, p, { random: seeded(i + 1) }).params;
    const mine = own.filter((k) => !inRecipe.has(k));
    for (const k of mine) assert.deepEqual(p[k], start[k], `${g.meta.id}.${k} er brukerens eget`);
    const fresh = harmonize(g.meta, start, { random: seeded(99) });
    if (g.meta.presets) continue; // en stil kan sette egne felt som ikke har standardverdi
    assert.deepEqual(harmonize(g.meta, p, { random: seeded(99) }).params, fresh.params, g.meta.id);
  }
  // Stedet og datoen på stjernekartet, og bildet som kilde, er brukerens valg
  const star = getGenerator('starMap');
  const there = { ...defaultParams(star), place: 'custom', lat: 58.7, year: 1984, month: 5, day: 3 };
  const rolled = harmonize(star.meta, there, { random: seeded(3) }).params;
  for (const k of ['place', 'lat', 'year', 'month', 'day']) assert.equal(rolled[k], there[k], k);
  const feathers = getGenerator('feathers');
  for (let i = 0; i < 8; i++) assert.equal(harmonize(feathers.meta, { ...defaultParams(feathers), source: 'photo' }, { random: seeded(i) }).params.source, 'photo');
});

test('en låst verdi styrer hvilke oppskrifter terningen velger mellom', () => {
  const g = getGenerator('mathCurves');
  const p = { ...defaultParams(g), curve: 'rose' };
  for (let i = 0; i < 10; i++) {
    const r = harmonize(g.meta, p, { keep: new Set(['curve']), random: seeded(i) });
    assert.equal(r.params.curve, 'rose');
    assert.equal(DICE_RECIPES.mathCurves.sets[r.recipe].curve, 'rose');
  }
});

test('hver oppskrift for de raske algoritmene gir en tegning som verken er tom, bitte liten eller svart', () => {
  const globals = defaultGlobals();
  // Bilder, kart, lyd og opplastinger trenger data utenfra, og de tyngste tar for lang tid her
  const skip = new Set(['reactionDiffusion', 'physarum', 'celticKnot', 'treeCrown', 'stone', 'shells', 'seaUrchins', 'bulbCut', 'skeletons', 'feathers', 'cones', 'vectorImport', 'morseCode', 'textFrame', 'penTest']);
  const bad = [];
  for (const g of GENERATORS) {
    const m = g.meta;
    if (m.usesImage === true || m.usesMap || needsAudio(m, defaultParams(g)) || skip.has(m.id)) continue;
    const sets = DICE_RECIPES[m.id].sets.filter((s) => !s.when || Object.entries(s.when).every(([k, v]) => defaultParams(g)[k] === v));
    sets.forEach((_, i) => {
      let first = true;
      const rng = seeded(i + 5);
      // Første tall velger oppskriften, resten trekkes tilfeldig
      const random = () => (first ? ((first = false), (i + 0.5) / sets.length) : rng());
      const { params } = harmonize(m, defaultParams(g), { random });
      const { layers, paper } = runPipeline({ generator: g, params, globals, inputs: {} });
      const problem = designProblem(layers, paper.boundsMm);
      if (problem) bad.push(`${m.id}, oppskrift ${i}: ${problem}`);
    });
  }
  assert.deepEqual(bad, []);
});

test('kontrollen kjenner igjen tomme, små og svarte tegninger', () => {
  const area = { x: 10, y: 10, w: 190, h: 277 };
  const lines = (x, y, w, h, gap) => [{ polylines: Array.from({ length: Math.floor(h / gap) }, (_, i) => [[x, y + i * gap], [x + w, y + i * gap]]) }];
  assert.equal(designProblem([], area), 'empty');
  assert.equal(designProblem(lines(80, 100, 60, 60, 1), area), 'small');
  assert.equal(designProblem(lines(10, 10, 190, 277, 0.25), area), 'dark');
  assert.equal(designProblem(lines(10, 10, 190, 277, 2), area), null);
});
