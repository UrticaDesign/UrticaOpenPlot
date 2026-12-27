// Lyd delt i bass, mellomtone og diskant med hver sin farge
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitBands, bandEdges, createDemoAudio, AUDIO_RATE } from '../core/audioSampler.js';
import { getGenerator, defaultParams } from '../generators/index.js';
import { runPipeline } from '../core/pipeline.js';
import { defaultGlobals } from '../core/settings.js';

const power = (s) => Math.sqrt(s.reduce((a, v) => a + v * v, 0) / s.length);
const tone = (hz, n = 9000) => Float32Array.from({ length: n }, (_, i) => Math.sin((2 * Math.PI * hz * i) / AUDIO_RATE));

test('frekvensbånd: hver tone havner i sitt bånd, og summen er lyden selv', () => {
  [80, 800, 4000].forEach((hz, k) => {
    const parts = splitBands(tone(hz), AUDIO_RATE, 3).map(power);
    assert.equal(parts.indexOf(Math.max(...parts)), k, `${hz} Hz`);
    assert.ok(parts.every((v, i) => i === k || v < parts[k] * 0.05), `${hz} Hz lekker`);
  });
  const { samples } = createDemoAudio(2);
  for (const n of [2, 3, 6]) {
    const parts = splitBands(samples, AUDIO_RATE, n);
    for (let i = 0; i < samples.length; i += 97) assert.ok(Math.abs(parts.reduce((s, q) => s + q[i], 0) - samples[i]) < 1e-3);
    assert.ok(bandEdges(n).every((e, i, a) => !i || e > a[i - 1]));
  }
});

const gen = getGenerator('audioWave');
const audioData = createDemoAudio(4);
const draw = (params, more = {}) => runPipeline({ generator: gen, params: { ...defaultParams(gen), ...params }, globals: { ...defaultGlobals(), ...more }, inputs: { audioData } });

test('frekvensbånd: ett lag per farge, innenfor margen, i alle uttrykk og plasseringer', () => {
  for (const audioMode of ['waveform', 'circular', 'radialBars'])
    for (const bandPlacement of ['overlay', 'between', 'apart'])
      for (const o of [{ waveformStyle: 'bars' }, { waveformStyle: 'continuous', circularStyle: 'rings', radialBoth: true }, { waveformStyle: 'mirrored-envelope', bandEven: false }]) {
        const r = draw({ audioMode, bandPlacement, bandCount: 3, amplitudeMm: 50, ...o });
        assert.deepEqual(r.layers.map((l) => l.name), ['Bass', 'Mellomregister', 'Diskant'], `${audioMode} ${bandPlacement}`);
        const { x, y, w, h } = r.paper.boundsMm;
        for (const [a, c] of r.layers.flatMap((l) => l.polylines.flat())) assert.ok(a >= x - 1e-6 && a <= x + w + 1e-6 && c >= y - 1e-6 && c <= y + h + 1e-6);
      }
});

test('frekvensbånd: «mellom hverandre» gir aldri to søyler på samme sted, og uttrykk uten bånd er uendret', () => {
  const { layers } = draw({ bandCount: 3, barWidthMm: 0 });
  const xs = layers.flatMap((l) => l.polylines.map((pl) => pl[0][0].toFixed(3)));
  assert.equal(new Set(xs).size, xs.length);
  assert.deepEqual(draw({ audioMode: 'pitch', bandCount: 3 }).layers, draw({ audioMode: 'pitch' }).layers);
});
