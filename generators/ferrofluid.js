// generators/ferrofluid.js
// Ferrofluid: en magnetisk væske reiser seg i pigger når magnetfeltet er sterkt nok (Rosensweig-ustabilitet, Cowley og
// Rosensweig 1967). Piggene står i et sekskantmønster med fast avstand, og er høyest rett over magneten.
// Overflaten tegnes med høydelinjer eller rader, rett ovenfra eller på skrå med skjulte linjer borte.

import { sampleGrid } from '../core/edgeTrace.js';
import { isolines } from '../core/marchingSquares.js';
import { simplify, resample } from '../core/polyline.js';
import { onLayers, TAU, DEG } from '../core/machine.js';

const MAGNETS = { one: [[0, 0]], two: [[-0.48, 0], [0.48, 0]], three: [[0, -0.5], [-0.46, 0.3], [0.46, 0.3]] };

export const meta = {
  id: 'ferrofluid',
  name: 'Ferrofluid (magnetiske pigger)',
  category: 'Fysikk og felt',
  fileVariant: false,
  starts: [
    { name: 'Pigger på skrå', params: {} },
    { name: 'Rett ovenfra', params: { tiltDeg: 0, spacingMm: 15, levels: 9 } },
    { name: 'To magneter', params: { magnets: 'two', spacingMm: 13, tiltDeg: 50 } },
    { name: 'Rader av linjer', params: { lineStyle: 'rows', rowMm: 1.6, spacingMm: 20 } },
  ],
  params: [
    { key: 'magnets', label: 'Antall magneter', type: 'select', options: Object.keys(MAGNETS), labels: { one: 'Én', two: 'To', three: 'Tre' }, default: 'one' },
    { key: 'spacingMm', label: 'Avstand mellom piggene (mm)', type: 'range', min: 5, max: 50, step: 0.5, default: 24 },
    { key: 'heightPct', label: 'Magnetfelt (høyden på piggene, %)', type: 'range', min: 5, max: 250, step: 5, default: 95 },
    { key: 'sharp', label: 'Hvor spisse piggene er', type: 'range', min: 1, max: 8, step: 0.1, default: 2 },
    { key: 'spreadPct', label: 'Hvor langt feltet når (%)', type: 'range', min: 20, max: 200, step: 5, default: 90 },
    { key: 'uneven', label: 'Uorden (%)', type: 'range', min: 0, max: 100, step: 1, default: 12 },
    { key: 'tiltDeg', label: 'Synsvinkel (0 = rett ovenfra, °)', type: 'range', min: 0, max: 75, step: 1, default: 42 },
    { key: 'lineStyle', label: 'Tegnes med', type: 'select', options: ['rings', 'rows', 'both'], labels: { rings: 'Ringer rundt piggene', rows: 'Rader', both: 'Begge' }, default: 'rings' },
    { key: 'levels', label: 'Ringer per pigg', type: 'range', min: 2, max: 40, step: 1, default: 15, showIf: { lineStyle: ['rings', 'both'] } },
    { key: 'rowMm', label: 'Avstand mellom radene (mm)', type: 'range', min: 0.6, max: 10, step: 0.1, default: 2, showIf: { lineStyle: ['rows', 'both'] } },
  ],
};

export function generate({ boundsMm: b, params: p, noise }) {
  const tilt = p.tiltDeg * DEG;
  const [up, flat] = [Math.sin(tilt), Math.cos(tilt)];
  const [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2];
  const half = Math.min(b.w, b.h) / 2;
  const top = (p.heightPct / 100) * p.spacingMm;
  // Dammen er en rund flate. På skrå blir den lavere, og piggene trenger plass øverst.
  const R = Math.min(half * 0.98, (b.h / 2 - (top * up) / 2) / Math.max(0.2, flat) - 1);
  if (R < 5) return [];
  const k = (TAU / p.spacingMm) * (2 / Math.sqrt(3));
  const waves = [0, 1, 2].map((i) => [k * Math.cos((i * TAU) / 3 + 0.26), k * Math.sin((i * TAU) / 3 + 0.26)]);
  const pull = MAGNETS[p.magnets] || MAGNETS.one;
  const reach = (R * p.spreadPct) / 100 / Math.sqrt(pull.length);
  const loose = (p.uneven / 100) * p.spacingMm * 0.7;
  const height = (x, y) => {
    const r = Math.hypot(x, y) / R;
    if (r >= 1) return 0;
    let field = 0;
    for (const [mx, my] of pull) field = Math.max(field, Math.exp(-(((x - mx * R) ** 2 + (y - my * R) ** 2) / (reach * reach)) * 1.4));
    // Under en viss styrke er overflaten flat
    const h = Math.max(0, field - 0.12) / 0.88;
    if (!h) return 0;
    const s = 0.035 / Math.max(1, p.spacingMm / 17);
    const [u, v] = [x + loose * noise.simplex2(x * s, y * s), y + loose * noise.simplex2(x * s + 40, y * s - 40)];
    let hex = 0;
    for (const [a, c] of waves) hex += Math.cos(a * u + c * v);
    const fade = Math.min(1, (1 - r) / 0.12);
    return top * h * fade * ((hex + 1.5) / 4.5) ** p.sharp;
  };
  const cell = Math.max(0.35, Math.min(1, p.spacingMm / 26));
  const grid = sampleGrid({ x: -R - 2, y: -R - 2, w: 2 * R + 4, h: 2 * R + 4 }, cell, height);
  const { cols, rows, data } = grid;
  const project = (x, y, z) => y * flat - z * up;
  // For hver rute: hvor høyt på arket noe foran når. En linje som ligger lavere enn det, er skjult.
  const cover = new Float32Array(cols * rows).fill(Infinity);
  for (let i = 0; i < cols; i++) {
    let best = Infinity;
    for (let j = rows - 1; j >= 0; j--) {
      cover[j * cols + i] = best;
      best = Math.min(best, project(0, grid.y0 + (j + 0.5) * cell, data[j * cols + i]));
    }
  }
  const slack = 0.12 + cell * 0.35;
  const show = (pts) => {
    const out = [];
    let run = [];
    for (const [x, y, z] of pts) {
      const [i, j] = [Math.round((x - grid.x0) / cell - 0.5), Math.round((y - grid.y0) / cell - 0.5)];
      const Y = project(x, y, z);
      const seen = !up || i < 0 || j < 0 || i >= cols || j >= rows || Y <= cover[Math.min(rows - 1, j + 1) * cols + i] + slack;
      if (seen) run.push([x, Y]);
      else {
        if (run.length > 2) out.push(run);
        run = [];
      }
    }
    if (run.length > 2) out.push(run);
    return out;
  };
  const rings = [];
  const lines = [];
  if (p.lineStyle !== 'rows') {
    const m = Math.round(p.levels);
    for (let q = 0; q < m; q++) {
      const z = top * (0.02 + (0.95 * q) / m);
      for (const pl of isolines(grid, z)) rings.push(...show(resample(pl, 0.4).map(([x, y]) => [x, y, z])));
    }
  }
  if (p.lineStyle !== 'rings') {
    for (let y = -R + p.rowMm / 2; y < R; y += p.rowMm) {
      const w = Math.sqrt(R * R - y * y);
      const n = Math.max(2, Math.ceil((2 * w) / 0.4));
      lines.push(...show(Array.from({ length: n + 1 }, (_, i) => {
        const x = -w + (2 * w * i) / n;
        return [x, y, height(x, y)];
      })));
    }
  }
  const rim = show(Array.from({ length: 361 }, (_, i) => [R * Math.cos(i * DEG), R * Math.sin(i * DEG), 0]));
  const place = (list) => {
    // Hele dammen med piggene midt på arket
    return list.map((pl) => simplify(pl, 0.03).map(([x, y]) => [cx + x, cy + y + shift]));
  };
  let [y0, y1] = [Infinity, -Infinity];
  for (const pl of [...rings, ...lines, ...rim]) for (const [, y] of pl) {
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  const shift = -(y0 + y1) / 2;
  const layers = [];
  for (const [name, list] of [['Ringer', rings], ['Rader', lines], ['Kant', rim]]) if (list.length) layers.push(...onLayers([place(list)], false, name).map((l) => ({ ...l, layerIndex: layers.length })));
  return layers;
}
