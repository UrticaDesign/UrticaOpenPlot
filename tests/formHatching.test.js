// tests/formHatching.test.js
// «Formfølgende skravering» på et bilde med mørk rand, høylys, små flekker i papiret og korn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runPipeline } from '../core/pipeline.js';
import { defaultGlobals } from '../core/settings.js';
import { getGenerator } from '../generators/index.js';

const W = 420;
const H = 600;
const len = (pl) => pl.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - pl[i - 1][0], p[1] - pl[i - 1][1]) : 0), 0);

/** En rund stav, mørk i kantene og lys i midten, på hvitt papir med små, grå flekker. */
function rod({ grain = 0, dirty = true } = {}) {
  const data = new Uint8ClampedArray(W * H * 4);
  let r = 7;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const spots = dirty ? [[60, 80], [350, 120], [70, 500], [360, 460]] : [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const u = (x - W / 2) / 100;
      let v = 255;
      if (Math.abs(u) < 1 && y > 80 && y < H - 80) v = 235 - 200 * u * u + (rnd() - 0.5) * grain;
      else if (spots.some(([sx, sy]) => Math.hypot(x - sx, y - sy) < 3)) v = 175;
      const i = (y * W + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = v;
      data[i + 3] = 255;
    }
  return { id: 'rod', data, width: W, height: H };
}

function draw(image, extra = {}) {
  const generator = getGenerator('flowHatching');
  const params = { ...Object.fromEntries(generator.meta.params.filter((d) => d.key).map((d) => [d.key, d.default])), ...extra };
  const globals = { ...defaultGlobals(), seed: 3, handStyle: 'none', autoOrientation: false };
  const r = runPipeline({ generator, params, globals, inputs: { image } });
  const b = r.paper.boundsMm;
  const k = Math.min(b.w / W, b.h / H);
  const toU = ([x]) => (x - (b.x + b.w / 2)) / k / 100;
  return { lines: r.layers.flatMap((l) => l.polylines), toU };
}

const inkBetween = ({ lines, toU }, lo, hi) => {
  let sum = 0;
  for (const pl of lines)
    for (let i = 1; i < pl.length; i++) {
      const u = Math.abs(toU(pl[i]));
      if (u >= lo && u < hi) sum += Math.hypot(pl[i][0] - pl[i - 1][0], pl[i][1] - pl[i - 1][1]);
    }
  return sum / (hi - lo);
};

test('Formfølgende skravering: tonene skilles, også i et kornete bilde', () => {
  for (const grain of [0, 90]) {
    const d = draw(rod({ grain }), { outline: false, outlineSpots: false });
    const [light, mid, dark] = [inkBetween(d, 0, 0.25), inkBetween(d, 0.45, 0.65), inkBetween(d, 0.8, 0.97)];
    assert.ok(mid > light * 1.5 && dark > mid * 1.4, `korn ${grain}: ${light.toFixed(0)} / ${mid.toFixed(0)} / ${dark.toFixed(0)}`);
  }
});

test('Formfølgende skravering: lange strøk, også i et kornete bilde', () => {
  const lengths = draw(rod({ grain: 90 }), { crossDark: false }).lines.map(len).sort((a, b) => a - b);
  assert.ok(lengths[lengths.length >> 1] > 10, `median ${lengths[lengths.length >> 1].toFixed(1)} mm`);
});

test('Formfølgende skravering: flekker i papiret gir ingen løse streker', () => {
  const { lines, toU } = draw(rod());
  const stray = lines.filter((pl) => pl.every((p) => Math.abs(toU(p)) > 1.15));
  assert.equal(stray.length, 0);
});

test('Formfølgende skravering: omrisset henger sammen rundt motivet', () => {
  const longest = (o) => Math.max(...draw(rod(), o).lines.map(len));
  assert.ok(longest({ outline: true }) > 350);
  assert.ok(longest({ outline: false }) < 100);
});
