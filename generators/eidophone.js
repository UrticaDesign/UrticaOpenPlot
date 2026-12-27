// generators/eidophone.js
// Eidofon: Margaret Watts Hughes sang inn i et rør med en stram membran (1885), og pulveret på membranen samlet seg i
// blomster, stjerner og ringer. Hver tone gir en egen svingeform på en rund membran: antall blader og antall ringer.
// Tonene skrives inn eller leses fra lyden i Lyd-panelet.

import { sampleGrid } from '../core/edgeTrace.js';
import { isolines } from '../core/marchingSquares.js';
import { simplify } from '../core/polyline.js';
import { spectrogram, audioSlice } from '../core/audioSampler.js';
import { ring, onLayers, clipToCircle, TAU } from '../core/machine.js';

const NOTES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11, H: 11 };

/** «C4 E4 G#4 Bb3» → frekvenser i Hz. Alt som ikke er en tone, hoppes over. */
export function parseTones(text) {
  const out = [];
  for (const m of String(text ?? '').matchAll(/(?<![\p{L}\d])([A-Ha-h])([#♯b♭]?)([1-7])?(?![\p{L}\d])/gu)) {
    const semi = NOTES[m[1].toUpperCase()] + (/[#♯]/.test(m[2]) ? 1 : m[2] ? -1 : 0);
    out.push(440 * 2 ** ((semi - 9) / 12 + Number(m[3] ?? 4) - 4));
  }
  return out;
}

function besselJ(n, x) {
  const K = 40;
  let s = 0;
  for (let i = 0; i <= K; i++) {
    const t = (i / K) * Math.PI;
    s += (i === 0 || i === K ? 0.5 : 1) * Math.cos(n * t - x * Math.sin(t));
  }
  return s / K;
}

/** Svingeformene til en rund membran: [blader, ringer, egenverdi], etter stigende tone. */
let modeList = null;
function modes() {
  if (modeList) return modeList;
  modeList = [];
  for (let n = 0; n <= 16; n++) {
    let found = 0;
    let [x, prev] = [Math.max(0.5, n * 0.9), besselJ(n, Math.max(0.5, n * 0.9))];
    while (found < 5 && x < 34) {
      const next = besselJ(n, x + 0.1);
      if (Math.sign(next) !== Math.sign(prev)) {
        let [a, b] = [x, x + 0.1];
        for (let i = 0; i < 24; i++) {
          const mid = (a + b) / 2;
          if (Math.sign(besselJ(n, mid)) === Math.sign(prev)) a = mid;
          else b = mid;
        }
        modeList.push([n, ++found, (a + b) / 2]);
      }
      prev = next;
      x += 0.1;
    }
  }
  return modeList.sort((a, b) => a[2] - b[2]);
}

/** Svingeformen som ligger nærmest tonen, når membranen er stemt til base Hz (den laveste tonen den kan gi). */
export function modeFor(hz, base) {
  const want = (hz / base) * 2.405;
  const list = modes().filter((m) => m[0] >= 3); // de med blader ligner mest på figurene hennes
  return list.reduce((best, m) => (Math.abs(m[2] - want) < Math.abs(best[2] - want) ? m : best));
}

export const meta = {
  id: 'eidophone',
  name: 'Sungne figurer (eidofon)',
  category: 'Fysikk og felt',
  usesAudio: true,
  seedless: true,
  series: () => ['baseHz', [35, 45, 55, 65, 75, 85, 95, 110, 125, 145, 170, 200]],
  fileVariant: 'layout',
  starts: [
    { name: 'Blomst av tolv toner', params: {} },
    { name: 'Fire plater', params: { layout: 'plates', tones: 'C3 G3 E4 C5', levels: 6 } },
    { name: 'Tolv små plater', params: { layout: 'plates', tones: 'C3 D3 E3 F3 G3 A3 C4 D4 E4 G4 A4 C5', levels: 3 } },
    { name: 'Fra lyden i Lyd-panelet', params: { source: 'audio', count: 16 } },
  ],
  params: [
    { key: 'source', label: 'Tonene kommer fra', type: 'select', options: ['tones', 'audio'], labels: { tones: 'Skrives inn', audio: 'Leses fra lyden' }, default: 'tones', noRandom: true },
    { key: 'tones', label: 'Toner', type: 'text', default: 'C3 E3 G3 C4 E4 G4 A4 C5 G4 E4 C4 G3', showIf: { source: 'tones' }, help: 'Skriv toner med bokstav og oktav, for eksempel C4 E4 G4. Halvtoner skrives F# eller Bb. H og B er samme tone.' },
    { key: 'count', label: 'Antall toner fra lyden', type: 'range', min: 1, max: 40, step: 1, default: 12, showIf: { source: 'audio' }, help: 'Lyden deles i like lange biter, og den sterkeste tonen i hver bit brukes. Stille biter hoppes over.' },
    { key: 'layout', label: 'Oppsett', type: 'select', options: ['flower', 'plates'], labels: { flower: 'Én blomst, tone for tone utover', plates: 'Én plate for hver tone' }, default: 'flower' },
    { key: 'baseHz', label: 'Membranen er stemt til (Hz)', type: 'range', min: 30, max: 200, step: 1, default: 62, help: 'En stram membran har høy tone og gir enklere figurer. En løs membran gir flere blader.' },
    { key: 'levels', label: 'Linjer per figur', type: 'range', min: 1, max: 12, step: 1, default: 5 },
    { key: 'petalPct', label: 'Hvor dype bladene er (%)', type: 'range', min: 5, max: 80, step: 1, default: 34, showIf: { layout: 'flower' } },
    { key: 'border', label: 'Tegn kanten', type: 'checkbox', default: true },
    { key: 'separateLayers', label: 'Fordel tonene på flere lag', type: 'checkbox', default: false },
  ],
};

/** Den sterkeste tonen i hver bit av lyden. Stille biter hoppes over. */
function tonesFromAudio(audio, count) {
  if (!audio?.samples?.length) return [];
  const samples = audioSlice(audio, 0, audio.duration);
  const [bins, lo, hi] = [240, 70, 1400];
  const out = [];
  const len = Math.floor(samples.length / count);
  const loud = Array.from({ length: count }, (_, i) => {
    let s = 0;
    for (let k = i * len; k < (i + 1) * len; k++) s += samples[k] ** 2;
    return Math.sqrt(s / Math.max(1, len));
  });
  const top = Math.max(...loud);
  if (!top) return [];
  for (let i = 0; i < count; i++) {
    if (loud[i] < top * 0.08) continue;
    const [row] = spectrogram(samples.subarray(i * len, (i + 1) * len), audio.sampleRate, { frames: 1, fftSize: 2048, bins, minHz: lo, maxHz: hi, smoothing: 0 });
    let best = 0;
    row.forEach((v, k) => { if (v > row[best]) best = k; });
    out.push(lo * (hi / lo) ** ((best + 0.5) / bins));
  }
  return out;
}

export function generate({ boundsMm: b, params: p, audioData, progress }) {
  const hz = p.source === 'audio' ? tonesFromAudio(audioData, Math.round(p.count)) : parseTones(p.tones).slice(0, 60);
  if (!hz.length) return [];
  const list = hz.map((f) => modeFor(f, p.baseHz));
  const L = Math.round(p.levels);
  const figures = [];
  const edge = [];
  if (p.layout === 'plates') {
    // Så store plater som mulig i et rutenett
    let best = { r: 0 };
    for (let cols = 1; cols <= list.length; cols++) {
      const rows = Math.ceil(list.length / cols);
      const r = Math.min(b.w / cols, b.h / rows) / 2;
      if (r > best.r) best = { r, cols, rows };
    }
    const { r: cell, cols, rows } = best;
    const R = cell * 0.93;
    list.forEach(([n, , z], i) => {
      const inRow = Math.floor(i / cols) === rows - 1 ? list.length - (rows - 1) * cols : cols;
      const cx = b.x + b.w / 2 + ((i % cols) - (inRow - 1) / 2) * 2 * cell;
      const cy = b.y + b.h / 2 + (Math.floor(i / cols) - (rows - 1) / 2) * 2 * cell;
      const radial = Array.from({ length: 401 }, (_, k) => besselJ(n, (z * k) / 400));
      const peak = Math.max(...radial.map(Math.abs));
      const grid = sampleGrid({ x: cx - R, y: cy - R, w: 2 * R, h: 2 * R }, Math.max(0.3, R / 130), (x, y) => {
        const u = Math.min(1, Math.hypot(x - cx, y - cy) / R);
        return (radial[Math.round(u * 400)] / peak) * Math.cos(n * (Math.atan2(y - cy, x - cx) + Math.PI / 2));
      });
      const lines = [];
      for (let k = 0; k < L; k++) for (const s of [1, -1]) lines.push(...isolines(grid, s * (0.08 + (0.84 * k) / L), { padValue: 0 }));
      figures.push(clipToCircle(lines.map((pl) => simplify(pl, 0.03)), cx, cy, R * 0.99));
      if (p.border) edge.push(ring(cx, cy, R));
      progress?.((i + 1) / list.length);
    });
  } else {
    const [cx, cy, R] = [b.x + b.w / 2, b.y + b.h / 2, (Math.min(b.w, b.h) / 2) * 0.98];
    const hole = R * 0.08;
    const deep = p.petalPct / 100;
    // Omrisset til hver tone, og linjer som glir over fra den ene tonen til den neste
    const outline = (i, a) => {
      if (i < 0) return hole;
      const [n] = list[i];
      const petal = Math.abs(Math.cos((n * a) / 2)) ** 0.7;
      return hole + ((R * 0.97 - hole) * (i + 1)) / list.length * (1 - deep * (1 - petal));
    };
    list.forEach(([n], i) => {
      const N = Math.max(360, Math.max(n, list[i - 1]?.[0] ?? 0) * 48);
      figures.push(Array.from({ length: L }, (_, k) => {
        const u = (k + 1) / L;
        return Array.from({ length: N + 1 }, (_, q) => {
          const a = (q / N) * TAU;
          const r = outline(i - 1, a) * (1 - u) + outline(i, a) * u;
          return [cx + r * Math.sin(a), cy - r * Math.cos(a)];
        });
      }));
    });
    if (p.border) edge.push(ring(cx, cy, R));
  }
  const layers = onLayers(figures, p.separateLayers, 'Tone', 5);
  if (edge.length) layers.push({ layerIndex: layers.length, name: 'Kant', polylines: edge });
  return layers;
}
