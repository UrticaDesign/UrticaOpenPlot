import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getGenerator, defaultParams } from '../generators/index.js';
import { designCells } from '../generators/poster.js';
import { runPipeline } from '../core/pipeline.js';
import { defaultGlobals } from '../core/settings.js';
import { createRng } from '../core/prng.js';
import { createNoise } from '../core/noise.js';
import { thickOutline } from '../core/blockLetters.js';
import { insideRings } from '../core/fillEngine.js';
import { HAND_STYLES } from '../core/handDrawn.js';
import { parseSVG } from '../core/vectorImport.js';

const poster = getGenerator('poster');
const base = defaultParams(poster);
const TEXT = { title: 'ÅRSMØTE\npå hytta', subtitle: 'Alle er velkomne', details: 'Lørdag 14. mars\nkl. 12–16', small: 'Gratis inngang' };
const options = (key) => poster.meta.params.find((d) => d.key === key).options;
const setup = (id) => ({ id, name: `${id}.json`, kind: 'setup', preset: { generatorId: id, params: defaultParams(getGenerator(id)), stack: null, globals: defaultGlobals() } });
const svg = (color = '#ff0000') => ({ id: `s${color}`, name: 's.svg', kind: 'svg', ...parseSVG(`<svg width="100mm" height="50mm" viewBox="0 0 100 50"><path stroke="${color}" d="M0 0H100V50H0ZL100 50M0 50L100 0"/></svg>`) });
const run = (params, designData = null) => runPipeline({ generator: poster, params: { ...base, ...params }, globals: defaultGlobals(), inputs: { designData }, getGenerator });
const raw = (params, b) => poster.generate({ boundsMm: b, params: { ...base, ...params }, rng: createRng(1), noise: createNoise(1) });
const box = (layers) => { const q = layers.flatMap((l) => l.polylines.flat()); const xs = q.map((a) => a[0]), ys = q.map((a) => a[1]); return { x0: xs.reduce((a, c) => Math.min(a, c)), y0: ys.reduce((a, c) => Math.min(a, c)), x1: xs.reduce((a, c) => Math.max(a, c)), y1: ys.reduce((a, c) => Math.max(a, c)) }; };
const art = (r) => r.layers.filter((l) => l.layerIndex >= 4);

test('alle oppsett holder seg i tegneområdet, stående, liggende og smått, med lite og mye tekst', () => {
  const much = { title: 'En veldig lang overskrift som må brytes', subtitle: 'Undertittel med mange ord som også må brytes', details: 'Linje\n'.repeat(12), small: 'Liten skrift' };
  for (const [w, h] of [[170, 257], [257, 170], [85, 120], [420, 620]]) for (const layout of options('layout')) for (const text of [TEXT, much, { title: 'JA' }, { title: '', details: 'Bare litt tekst' }]) for (const titleWidth of ['natural', 'full']) {
    const b = { x: 20, y: 20, w, h };
    const q = box(raw({ ...text, layout, titleWidth, align: 'right' }, b));
    assert.ok(q.x0 > 19.4 && q.y0 > 19.4 && q.x1 < 20.6 + w && q.y1 < 20.6 + h, `${layout} ${w}x${h} ${titleWidth} ${JSON.stringify(text).slice(0, 40)}: ${JSON.stringify(q)}`);
  }
});

test('teksten og motivet går ikke inn i hverandre', () => {
  for (const layout of ['below', 'above']) {
    const layers = raw({ ...TEXT, layout }, { x: 20, y: 20, w: 170, h: 257 });
    const motif = box(layers.filter((l) => l.layerIndex >= 4)), title = box(layers.filter((l) => l.layerIndex === 0)), text = box(layers.filter((l) => l.layerIndex === 2));
    if (layout === 'below') assert.ok(motif.y1 < title.y0 && title.y1 < text.y1);
    else assert.ok(title.y1 < motif.y0 && motif.y1 < text.y1);
  }
  // Bak teksten: ingen streker fra motivet inne i det tomme feltet
  const layers = raw({ ...TEXT, layout: 'behind', textBack: 'panel', textPlace: 'center' }, { x: 20, y: 20, w: 170, h: 257 });
  const t = box(layers.filter((l) => l.layerIndex < 3));
  for (const l of layers.filter((q) => q.layerIndex >= 4)) for (const pl of l.polylines) for (const [, y] of pl) assert.ok(y <= t.y0 || y >= t.y1);
});

test('hvert oppsett med plass til motiv viser designene som er lastet inn, i alle former', () => {
  const data = { ...svg('#ff0000'), more: [svg('#00aa00'), setup('spirograph')] };
  for (const layout of options('layout').filter((l) => l !== 'text')) for (const artShape of options('artShape')) for (const artFit of ['contain', 'cover']) {
    const one = art(run({ ...TEXT, layout, artShape, artFit }, svg()));
    assert.ok(one.some((l) => l.color === '#ff0000' && l.polylines.length), `${layout} ${artShape} ${artFit}`);
    const three = art(run({ ...TEXT, layout, artShape, artFit }, data));
    const count = (ls) => ls.reduce((n, l) => n + l.polylines.length, 0);
    assert.ok(count(three) > count(one), `${layout} ${artShape} ${artFit}: flere design`);
  }
  assert.equal(art(run({ layout: 'text' }, svg())).length, 0);
});

test('flere oppsett tegnes hver for seg, også når de er like store', () => {
  const both = art(run({}, { ...setup('spirograph'), more: [setup('truchet')] }));
  const same = art(run({}, { ...setup('spirograph'), more: [setup('spirograph')] }));
  const sum = (ls) => ls.flatMap((l) => l.polylines).flat().length;
  assert.notEqual(sum(both), sum(same));
});

test('rutene til flere design overlapper ikke og holder seg i feltet', () => {
  const r = { x: 10, y: 10, w: 100, h: 150 };
  for (let n = 1; n <= 6; n++) for (const cols of ['auto', 1, 2, 3]) {
    const cells = designCells(r, n, cols, 5);
    assert.equal(cells.length, n);
    for (const c of cells) assert.ok(c.w > 5 && c.h > 5 && c.x >= 9.99 && c.y >= 9.99 && c.x + c.w <= 110.01 && c.y + c.h <= 160.01);
    cells.forEach((a, i) => cells.slice(i + 1).forEach((c) => assert.ok(a.x + a.w <= c.x + 0.01 || c.x + c.w <= a.x + 0.01 || a.y + a.h <= c.y + 0.01 || c.y + c.h <= a.y + 0.01)));
  }
});

test('tykke bokstaver er lukkede ringer rundt streken, og overskriften forsvinner aldri', () => {
  const rings = thickOutline([[[0, 0], [20, 0]]], 3);
  assert.equal(rings.length, 1);
  assert.ok(insideRings(rings, 10, 2.5) && !insideRings(rings, 10, 3.5));
  for (const titleThickPct of [0, 16]) for (const titleFill of ['none', 'parallel']) for (const titleOutline of [true, false]) {
    const n = run({ titleThickPct, titleFill, titleOutline }).layers.filter((l) => l.layerIndex < 2).reduce((s, l) => s + l.polylines.length, 0);
    assert.ok(n > 0, `${titleThickPct} ${titleFill} ${titleOutline}`);
  }
});

test('hånden som er valgt for et lag, følger med når oppsettet legges i plakaten', () => {
  const lines = (hand) => {
    const d = setup('spirograph');
    d.id += hand;
    d.preset.stack = ['spirograph', 'moire'].map((id) => ({ generatorId: id, params: defaultParams(getGenerator(id)), hand }));
    return JSON.stringify(art(run(TEXT, d)).map((l) => l.polylines));
  };
  assert.ok(lines(HAND_STYLES.find((h) => h !== 'none')) !== lines('global'));
});
