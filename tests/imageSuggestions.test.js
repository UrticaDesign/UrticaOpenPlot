// «Foreslå innstillinger ut fra bildet» skal passe bildet i alle bildeverktøy (Urtica 27. des.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeImage, suggestSettings, rankAlgorithms, describeBits } from '../core/imageAnalysis.js';
import { traceCenterlines } from '../core/centerline.js';
import { runPipeline } from '../core/pipeline.js';
import { defaultGlobals } from '../core/settings.js';
import { GENERATORS, getGenerator } from '../generators/index.js';
import { formField } from '../core/formField.js';
import { t } from '../core/i18n.js';
import { KEYS } from '../i18n/keys.js';

const W = 360;
const H = 440;

/** Bilde der colour(x, y) gir [r, g, b] 0–255. */
function picture(id, colour) {
  const data = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) data.set([...colour(x, y), 255], (y * W + x) * 4);
  return { id, data, width: W, height: H };
}
const grain = (x, y) => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 13 - 6;
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
/** Ramme, to buer og et felt med korte streker, som krona i tegningen Urtica prøvde. 1 = strek. */
function ink(x, y) {
  const near = (d) => Math.max(0, Math.min(1, 1.9 - Math.abs(d)));
  const box = x > 58 && x < 302 && y > 58 && y < 382 ? Math.max(near(x - 60), near(x - 300), near(y - 60), near(y - 380)) : 0;
  const arcs = Math.max(near(Math.hypot(x - 180, y - 290) - 60), near(Math.hypot(x - 180, y - 290) - 45));
  let strokes = 0;
  if (x > 90 && x < 270 && y > 90 && y < 200) {
    const i = Math.floor(x / 12), j = Math.floor(y / 14);
    const u = (x % 12) - 6, v = (y % 14) - 7;
    if (Math.abs(v) < 5) strokes = near(u - ((i + j) % 2 ? v : -v) * 0.5);
  }
  return Math.max(box, arcs, strokes);
}
const lineArt = (id, paper, pen, light = () => 0) => picture(id, (x, y) => mix(paper, pen, ink(x, y)).map((v) => v + grain(x, y) * 0.7 + light(x, y)));
const DRAWINGS = {
  hvitt: lineArt('hvitt', [252, 252, 252], [20, 20, 20]),
  gulnet: lineArt('gulnet', [226, 208, 176], [70, 52, 40]),
  blyant: lineArt('blyant', [236, 234, 230], [140, 138, 136]),
  skygge: lineArt('skygge', [225, 222, 214], [45, 45, 45], (x) => -90 * (x / W)),
  tavle: lineArt('tavle', [34, 40, 38], [235, 235, 230]),
};
// Myk kule foran jevn bakgrunn: lys bakgrunn er ikke nok til å være en strektegning
const ball = picture('kule', (x, y) => {
  const d = Math.hypot(x - 180, y - 220) / 130;
  const v = d < 1 ? 60 + 150 * Math.max(0, 1 - Math.hypot(x - 140, y - 170) / 220) : 240;
  return [v, v, v].map((q) => q + grain(x, y));
});
const scene = picture('landskap', (x, y) => {
  const wave = Math.sin(x / 23) * 30 + Math.sin(x / 7 + y / 11) * 22 + Math.cos(y / 17) * 26;
  const sky = y < 180 ? [120, 160, 215] : [70, 120, 50];
  return sky.map((v) => v + wave + grain(x, y));
});
const shape = picture('form', (x, y) => (Math.hypot(x - 180, y - 220) < 110 + 25 * Math.sin(Math.atan2(y - 220, x - 180) * 5) ? [15, 15, 15] : [250, 250, 250]));
// Kornet trykk på gulnet papir (litografi): en stående oval form, mørk til venstre og lys til høyre
const dot = (x, y) => {
  const v = Math.sin((x >> 1) * 127.1 + (y >> 1) * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const oval = (x, y) => Math.hypot((x - 180) / 70, (y - 220) / 170) < 1;
const print = picture('kornet', (x, y) => {
  const tone = oval(x, y) ? 0.75 - 0.5 * ((x - 110) / 140) : 0;
  return dot(x, y) < tone ? [60, 55, 50] : [226, 222, 212];
});
// Kobberstikk med så tett skravering at strekene flyter sammen til grått, som originalen av blekkspruten
const plate = picture('stikk', (x, y) => {
  const width = Math.hypot((x - 180) / 160, (y - 220) / 205) < 1 ? 0.8 - 0.5 * ((x - 20) / 320) : 0;
  return mix([226, 216, 206], [95, 85, 78], width ? Math.max(0, Math.min(1, 0.5 + (width - 0.5) + 0.75 * Math.sin((x * 2 * Math.PI) / 3.4))) : 0).map((v) => v + grain(x, y) * 0.4);
});
// Skjell på farget papir: toppen av ribbene er nesten like lys som papiret, midten er mørk med svake ribber,
// og en bit av noe annet stikker inn i et hjørne (som litografiet Urtica prøvde 28. des.)
const RIBS = 16;
const SHELL = { x: 180, y: 200, r: 150 };
const shell = picture('skjell', (x, y) => {
  const r = Math.hypot(x - SHELL.x, y - SHELL.y);
  const wave = Math.cos(Math.atan2(y - SHELL.y, x - SHELL.x) * RIBS);
  let v = 220;
  if (r < SHELL.r) v = 212 - 55 * Math.max(0, -wave) ** 2 - 40 * Math.exp((r - SHELL.r) / 5) - 90 * Math.exp(-((r / 65) ** 4)) * (0.85 - 0.15 * wave);
  if (x > 320 && y > 385) v = 110;
  return [v, v * 0.97, v * 0.88].map((q) => q + grain(x, y));
});
const ALL = { ...DRAWINGS, kornet: print, stikk: plate, kule: ball, landskap: scene, form: shape, skjell: shell };
const TOOLS = GENERATORS.filter((g) => g.meta.usesImage);
const B = { w: 190, h: 232 };
const len = (l) => l.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0);

test('strektegninger kjennes igjen på hvitt, gulnet, skyggelagt og mørkt ark', () => {
  for (const [name, img] of Object.entries(DRAWINGS)) {
    const st = analyzeImage(img);
    assert.equal(st.kind, 'line-art', name);
    assert.equal(!!st.drawing.inverted, name === 'tavle', name);
    assert.equal(rankAlgorithms(st)[0].id, 'centerline', name);
  }
});

test('foto og svarte former blir ikke tatt for strektegninger', () => {
  for (const img of [ball, scene]) {
    const st = analyzeImage(img);
    assert.equal(st.drawing.type, null, img.id);
    assert.notEqual(rankAlgorithms(st)[0].id, 'centerline', img.id);
  }
  const st = analyzeImage(shape);
  assert.equal(st.kind, 'silhouette');
  assert.equal(rankAlgorithms(st)[0].id, 'vectorize');
});

test('forslaget legger ikke skravering over en strektegning', () => {
  for (const [name, img] of Object.entries(DRAWINGS)) {
    const st = analyzeImage(img);
    assert.equal(suggestSettings(getGenerator('centerline'), st, B).params.shadingMode, 'none', name);
    assert.equal(suggestSettings(getGenerator('photoSketch'), st, B).params.enableShadingPass, false, name);
    // Vektorisering fyller selve blekket (Urtica 28. des.: svarte streker skal fylles jevnt), aldri papiret:
    // én terskel, tett fyll uten luft
    const v = suggestSettings(getGenerator('vectorize'), st, B).params;
    assert.equal(v.mode, 'threshold', name);
    assert.ok(v.hatchSpacingMm <= 0.6 && v.fillInsetMm <= 0.1, name);
  }
});

test('forslagene er gyldige i alle bildeverktøy, og hver melding er oversatt', () => {
  const known = new Set(KEYS);
  const missing = new Set();
  const see = (s) => {
    if (!known.has(s.replace(/\d+(?:[.,]\d+)?/g, '#')) && t(s, 'de') === s) missing.add(s);
  };
  for (const [name, img] of Object.entries(ALL)) {
    const st = analyzeImage(img);
    describeBits(st).forEach(see);
    for (const r of rankAlgorithms(st)) {
      assert.ok(TOOLS.some((g) => g.meta.id === r.id), r.id);
      see(r.why);
    }
    for (const g of TOOLS) {
      const s = suggestSettings(g, st, B);
      s.notes.forEach(see);
      for (const [k, v] of [...Object.entries(s.params), ...Object.entries(s.globals)]) {
        assert.ok(v !== undefined && !Number.isNaN(v), `${name} ${g.meta.id}.${k}: ${v}`);
      }
      for (const d of g.meta.params.filter((q) => q.key in s.params)) {
        const v = s.params[d.key];
        if (d.type === 'range') assert.ok(v >= d.min && v <= d.max, `${g.meta.id}.${d.key}: ${v}`);
        if (d.type === 'select') assert.ok(d.options.includes(v), `${g.meta.id}.${d.key}: ${v}`);
      }
    }
  }
  assert.deepEqual([...missing], []);
});

test('midtlinje med forslaget: strekene kommer med, arket blir tomt', () => {
  const g = getGenerator('centerline');
  const lengths = Object.entries(DRAWINGS).map(([name, img]) => {
    const s = suggestSettings(g, analyzeImage(img), B);
    const params = { ...Object.fromEntries(g.meta.params.filter((d) => d.key).map((d) => [d.key, d.default])), ...s.params };
    const res = runPipeline({ generator: g, params, globals: { ...defaultGlobals(), ...s.globals, optimize: false }, inputs: { image: img } });
    return [name, res.layers.flatMap((l) => l.polylines).reduce((sum, l) => sum + len(l), 0)];
  });
  const base = lengths[0][1];
  assert.ok(base > 1200, `${base} mm`); // rammen, buene og de korte strekene er omtrent 1400 mm
  for (const [name, mm] of lengths) assert.ok(Math.abs(mm / base - 1) < 0.2, `${name}: ${mm} mm mot ${base} mm på hvitt ark`);
});

test('korte streker i et mønster beholdes, og den som ligger alene fjernes', () => {
  const cell = 0.2;
  const n = 300;
  const data = new Float32Array(n * n);
  const bar = (x, y, l) => {
    for (let j = 0; j < 3; j++) for (let i = 0; i < l / cell; i++) data[(Math.round(y / cell) + j) * n + Math.round(x / cell) + i] = 1;
  };
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) bar(5 + c * 3.4, 5 + r * 2, 2.2); // mønster
  bar(45, 45, 2.2); // alene
  const o = { threshold: 0.5, minSpeckMm2: 0.2, minLengthMm: 3 };
  const run = (keepShort) => traceCenterlines({ cols: n, rows: n, data, cellMm: cell, x0: 0, y0: 0 }, { ...o, keepShort }).lines;
  assert.equal(run(false).length, 0);
  const kept = run(true);
  assert.equal(kept.length, 36);
  assert.ok(kept.every((l) => l.every(([x]) => x < 40)));
});

test('kornet trykk leses som toner: verktøyene tegner ikke rundt hvert korn (Urtica 28. des.)', () => {
  const st = analyzeImage(print);
  assert.equal(st.drawing.type, null);
  assert.equal(st.kind, 'grain');
  for (const [id, atLeast] of [['flowHatching', 1.3], ['shortStrokes', 1.3], ['imageFlow', 1.2], ['scribbleSketch', 1.3], ['photoSketch', 1.3], ['crossHatching', 1.5]]) {
    const g = getGenerator(id);
    const s = suggestSettings(g, st, B);
    const params = { ...Object.fromEntries(g.meta.params.filter((d) => d.key).map((d) => [d.key, d.default])), ...s.params };
    const r = runPipeline({ generator: g, params, globals: { ...defaultGlobals(), ...s.globals }, inputs: { image: print } });
    const lines = r.layers.flatMap((l) => l.polylines);
    const xs = lines.flat().map((q) => q[0]);
    const mid = (xs.reduce((a, v) => Math.max(a, v), -Infinity) + xs.reduce((a, v) => Math.min(a, v), Infinity)) / 2;
    let left = 0, right = 0;
    for (const l of lines) {
      const cx = l.reduce((a, q) => a + q[0], 0) / l.length;
      if (cx < mid) left += len(l);
      else right += len(l);
    }
    assert.ok(left > right * atLeast, `${id}: mørk side ${left.toFixed(0)} mm, lys side ${right.toFixed(0)} mm`);
  }
});

test('retningen følger formen selv om bildet er kornet', () => {
  // Loddrette striper med sterkt korn: strøkene skal gå loddrett
  const f = formField({ x: 0, y: 0, w: 80, h: 80 }, (x, y) => 0.5 + 0.3 * Math.sin(x / 2) + 0.3 * (dot(Math.round(x * 5), Math.round(y * 5)) - 0.5));
  let along = 0, n = 0;
  for (let y = 10; y < 70; y += 2.3) for (let x = 10; x < 70; x += 2.3) (along += Math.abs(Math.sin(f.dir(x, y).angle))), n++;
  assert.ok(along / n > 0.97, `${along / n}`);
});

test('tett kobberstikk: midtlinjen følger strekene, de andre verktøyene leser toner', () => {
  const st = analyzeImage(plate);
  assert.equal(st.kind, 'engraving');
  assert.ok(st.asTones, 'leses også som toner');
  assert.equal(suggestSettings(getGenerator('vectorize'), st, B).params.mode, 'multilevel');
  assert.equal(suggestSettings(getGenerator('preciseLines'), st, B).params.lineSource, 'edges');
  const c = suggestSettings(getGenerator('colorLayer'), st, B).params;
  assert.equal(c.colorIndex, c.colorCount);
  const raster = suggestSettings(getGenerator('halftone'), st, B).globals;
  assert.ok(raster.blurRadiusPx >= 1 && raster.sharpenAmount === 0, 'skraveringen jevnes ut, så rasteret ikke får striper');
  assert.ok(suggestSettings(getGenerator('centerline'), st, B).globals.blurRadiusPx < 1);
  assert.ok(suggestSettings(getGenerator('flowHatching'), st, B).globals.blurRadiusPx < 1, 'små prikker og graveringslinjer skal ikke viskes ut');
});

test('lyst motiv på farget papir: omrisset, de lyse ribbene og midten kjennes igjen', () => {
  const st = analyzeImage(shell);
  assert.ok(st.plainBackground && st.paperTone, 'biten i hjørnet skjuler ikke at arket er jevnt');
  // Fra piksler til mm på arket: bildet fyller 190 mm i bredden
  for (const id of ['tspArt', 'stippling', 'crossHatching', 'flowHatching']) {
    const g = getGenerator(id);
    const s = suggestSettings(g, st, B);
    assert.ok(s.globals.localContrast > 0);
    const params = { ...Object.fromEntries(g.meta.params.filter((d) => d.key).map((d) => [d.key, d.default])), ...s.params };
    const res = runPipeline({ generator: g, params, globals: { ...defaultGlobals(), ...s.globals }, inputs: { image: shell } });
    const b = res.paper.boundsMm;
    const k = Math.max(b.w / W, b.h / H);
    const rim = new Array(48).fill(0);
    let groove = 0, crest = 0, midGroove = 0, midCrest = 0;
    const add = (px, py, mm) => {
      const x = (px - b.x - b.w / 2) / k + W / 2 - SHELL.x, y = (py - b.y - b.h / 2) / k + H / 2 - SHELL.y;
      const r = Math.hypot(x, y) / SHELL.r, a = Math.atan2(y, x), wave = Math.cos(a * RIBS);
      if (r > 0.92 && r < 1.03) rim[Math.floor(((a + Math.PI) / (2 * Math.PI)) * 48) % 48] += mm;
      if (r > 0.6 && r < 0.88) wave < 0 ? (groove += mm) : (crest += mm);
      if (r > 0.2 && r < 0.4) wave < 0 ? (midGroove += mm) : (midCrest += mm);
    };
    for (const l of res.layers.flatMap((l) => l.polylines)) {
      for (let i = 1; i < l.length; i++) {
        const [p, q] = [l[i - 1], l[i]], d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.ceil(d) || 1;
        for (let j = 0; j < n; j++) add(p[0] + ((q[0] - p[0]) * (j + 0.5)) / n, p[1] + ((q[1] - p[1]) * (j + 0.5)) / n, d / n);
      }
    }
    assert.ok(rim.filter((v) => v > 0).length >= 46, `${id}: omrisset er helt (${rim.filter((v) => v > 0).length} av 48 deler)`);
    assert.ok(groove > crest * 2, `${id}: ribbene skilles`);
    assert.ok(midGroove > midCrest * 2, `${id}: midten er ikke en jevn flate`);
  }
});
