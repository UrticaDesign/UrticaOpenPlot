// generators/chaosPendulum.js
// Kaospendel og magnetpendel (Kategori 13 #6): RK4-simulering av en dobbelpendel, eller en pendel
// som svinger over 3–6 magneter med friksjon. Flere spor med nesten like startverdier viser
// kaoset: de følges en stund og skilles så helt. Hvert spor kan få eget pennelag. Et kart viser hvilken magnet
// pendelen stopper ved fra hvert sted på arket.

import { fitToBounds, DEG, TAU } from '../core/machine.js';
import { isolines } from '../core/marchingSquares.js';
import { simplify, length } from '../core/polyline.js';

const SWING = { pendulumMode: '!magnet-basins' };
const BASINS = { pendulumMode: 'magnet-basins' };

export const meta = {
  id: 'chaosPendulum',
  name: 'Kaospendel og magnetpendel',
  category: 'Tegnemaskiner',
  seedless: true, // samme tegning uansett seed
  params: [
    { key: 'pendulumMode', label: 'Pendel', type: 'select', options: ['double-pendulum', 'magnetic-pendulum', 'magnet-basins'], labels: { 'double-pendulum': 'Dobbelpendel', 'magnetic-pendulum': 'Magnetpendel', 'magnet-basins': 'Kart over hvor magnetpendelen stopper' }, default: 'magnetic-pendulum' },
    { key: 'magnetCount', label: 'Antall magneter', type: 'range', min: 3, max: 6, step: 1, default: 3, showIf: { pendulumMode: ['magnetic-pendulum', 'magnet-basins'] } },
    { key: 'initialAngle1Deg', label: 'Startvinkel 1 (°)', type: 'range', min: -180, max: 180, step: 0.5, default: 120, showIf: SWING },
    { key: 'initialAngle2Deg', label: 'Startvinkel 2 (°)', type: 'range', min: -180, max: 180, step: 0.5, default: -40, showIf: SWING },
    { key: 'gravity', label: 'Tyngdekraft', type: 'range', min: 1, max: 20, step: 0.1, default: 9.8 },
    { key: 'magnetStrength', label: 'Magnetstyrke', type: 'range', min: 0.5, max: 10, step: 0.1, default: 1.5, showIf: { pendulumMode: ['magnetic-pendulum', 'magnet-basins'] } },
    { key: 'friction', label: 'Friksjon', type: 'range', min: 0.001, max: 0.05, step: 0.001, default: 0.003, showIf: SWING },
    { key: 'steps', label: 'Antall steg', type: 'range', min: 2000, max: 25000, step: 100, default: 12000, showIf: SWING },
    { key: 'dt', label: 'Tidssteg', type: 'range', min: 0.005, max: 0.02, step: 0.0005, default: 0.01, showIf: SWING },
    { key: 'traceCount', label: 'Antall spor', type: 'range', min: 1, max: 4, step: 1, default: 2, showIf: SWING },
    { key: 'traceSpread', label: 'Forskjell i startvinkel mellom spor (°)', type: 'range', min: 0, max: 5, step: 0.01, default: 0.5, showIf: SWING },
    { key: 'smoothTrace', label: 'Glatt spor (færre punkter)', type: 'checkbox', default: true, showIf: SWING },
    { key: 'basinFriction', label: 'Luftmotstand', type: 'range', min: 0.08, max: 0.6, step: 0.01, default: 0.2, showIf: BASINS, help: 'Lite motstand lar pendelen svinge lenge, og grensene blir mer innviklede.' },
    { key: 'basinDetailMm', label: 'Ruter i kartet (mm, fint til grovt)', type: 'range', min: 0.5, max: 4, step: 0.1, default: 1, showIf: BASINS },
    { key: 'basinHatchMm', label: 'Avstand mellom skraveringslinjene (mm)', type: 'range', min: 0.8, max: 12, step: 0.1, default: 2.2, showIf: BASINS, help: 'Hver magnet har sin egen retning og sitt eget lag.' },
    { key: 'basinHatch', label: 'Skraver områdene', type: 'checkbox', default: true, showIf: BASINS },
  ],
};

function rk4(f, s, dt) {
  const k1 = f(s);
  const k2 = f(s.map((v, i) => v + (k1[i] * dt) / 2));
  const k3 = f(s.map((v, i) => v + (k2[i] * dt) / 2));
  const k4 = f(s.map((v, i) => v + k3[i] * dt));
  return s.map((v, i) => v + ((k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) * dt) / 6);
}

function doublePendulum(p, a1, a2) {
  const g = p.gravity;
  const c = p.friction;
  const f = ([t1, t2, w1, w2]) => {
    const d = t1 - t2;
    const den = 3 - Math.cos(2 * d);
    const dw1 = (-g * 3 * Math.sin(t1) - g * Math.sin(t1 - 2 * t2) - 2 * Math.sin(d) * (w2 * w2 + w1 * w1 * Math.cos(d))) / den - c * w1;
    const dw2 = (2 * Math.sin(d) * (w1 * w1 * 2 + g * 2 * Math.cos(t1) + w2 * w2 * Math.cos(d))) / den - c * w2;
    return [w1, w2, dw1, dw2];
  };
  let s = [a1 * DEG, a2 * DEG, 0, 0];
  const pts = [];
  for (let i = 0; i < p.steps; i++) {
    s = rk4(f, s, p.dt);
    pts.push([Math.sin(s[0]) + Math.sin(s[1]), Math.cos(s[0]) + Math.cos(s[1])]);
  }
  return pts;
}

function magneticPendulum(p, a1, a2) {
  const n = Math.round(p.magnetCount);
  const mags = Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU - Math.PI / 2), Math.sin((i / n) * TAU - Math.PI / 2)]);
  const h2 = 0.32 * 0.32;
  const k = p.gravity / 20; // fjærkraft mot midten (pendelens tyngde)
  const m = p.magnetStrength;
  const c = p.friction * 10;
  const f = ([x, y, vx, vy]) => {
    let ax = -k * x - c * vx;
    let ay = -k * y - c * vy;
    for (const [mx, my] of mags) {
      const dx = mx - x;
      const dy = my - y;
      const r3 = (dx * dx + dy * dy + h2) ** 1.5;
      ax += (m * dx) / r3 / 10;
      ay += (m * dy) / r3 / 10;
    }
    return [vx, vy, ax, ay];
  };
  // Startpunkt: retning fra vinkel 1, avstand fra vinkel 2 (0–180° → 0,5–2,5)
  const r0 = 0.5 + (Math.abs(a2) / 180) * 2;
  let s = [r0 * Math.cos(a1 * DEG), r0 * Math.sin(a1 * DEG), 0, 0];
  const pts = [];
  const dt = p.dt * 2.5;
  let still = 0;
  for (let i = 0; i < p.steps; i++) {
    s = rk4(f, s, dt);
    pts.push([s[0], s[1]]);
    // Når pendelen har satt seg over en magnet, stopper sporet (ellers blir det en tett klump)
    still = Math.hypot(s[2], s[3]) < 0.08 ? still + 1 : 0;
    if (still > 60) break;
  }
  return { pts, mags };
}

/** Fjerner punkter nærmere enn d (i enhetsrom) for et lettere plott. */
function thin(pts, d) {
  const out = [pts[0]];
  for (const q of pts) {
    const l = out[out.length - 1];
    if (Math.hypot(q[0] - l[0], q[1] - l[1]) >= d) out.push(q);
  }
  return out;
}

/**
 * Slipper pendelen fra hver rute på arket og ser hvilken magnet den stopper ved. Grensene mellom områdene er fraktale.
 * Hvert område får sitt eget lag, med omriss og skravering i sin egen retning.
 */
function basins(b, p, progress) {
  const n = Math.round(p.magnetCount);
  const mags = Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU - Math.PI / 2), Math.sin((i / n) * TAU - Math.PI / 2)]);
  const cell = Math.max(p.basinDetailMm, Math.sqrt((b.w * b.h) / 34000));
  const [cols, rows] = [Math.floor(b.w / cell), Math.floor(b.h / cell)];
  const unit = 5 / Math.min(b.w, b.h); // arket viser 5 ganger avstanden fra midten til en magnet
  const [k, m, c, h2, dt] = [p.gravity / 20, p.magnetStrength / 10, p.basinFriction, 0.32 * 0.32, 0.06];
  const owner = new Uint8Array(cols * rows);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      let x = ((i + 0.5) * cell - b.w / 2) * unit;
      let y = ((j + 0.5) * cell - b.h / 2) * unit;
      let [vx, vy, best] = [0, 0, 0];
      for (let s = 0; s < 900; s++) {
        let [ax, ay, near] = [-k * x - c * vx, -k * y - c * vy, Infinity];
        for (let q = 0; q < n; q++) {
          const [dx, dy] = [mags[q][0] - x, mags[q][1] - y];
          const r2 = dx * dx + dy * dy;
          if (r2 < near) {
            near = r2;
            best = q;
          }
          const f = m / ((r2 + h2) * Math.sqrt(r2 + h2));
          ax += dx * f;
          ay += dy * f;
        }
        vx += ax * dt;
        vy += ay * dt;
        x += vx * dt;
        y += vy * dt;
        // Så lite fart så nær en magnet kommer den ikke løs igjen
        if (near < 0.12 && vx * vx + vy * vy < 0.004) break;
      }
      owner[j * cols + i] = best;
    }
    if (j % 10 === 0) progress?.(j / rows);
  }
  // En grense ligger mellom to områder. Den tegnes bare av magneten med lavest nummer, og aldri langs papirkanten.
  const onceOnly = (list, q) => {
    const out = [];
    for (const pl of list) {
      let run = [];
      for (let e = 0; e + 1 < pl.length; e++) {
        const [mx, my] = [(pl[e][0] + pl[e + 1][0]) / 2, (pl[e][1] + pl[e + 1][1]) / 2];
        const [i, j] = [Math.round((mx - x0) / cell), Math.round((my - y0) / cell)];
        let mine = false;
        for (let a = -1; a <= 0; a++) for (let c = -1; c <= 0; c++) if (i + a >= 0 && j + c >= 0 && i + a < cols && j + c < rows && owner[(j + c) * cols + i + a] > q) mine = true;
        if (mine) run.push(...(run.length ? [pl[e + 1]] : [pl[e], pl[e + 1]]));
        else {
          if (run.length > 1) out.push(run);
          run = [];
        }
      }
      if (run.length > 1) out.push(run);
    }
    return out;
  };
  const [w, h] = [cols * cell, rows * cell];
  const [x0, y0] = [b.x + (b.w - w) / 2, b.y + (b.h - h) / 2];
  return mags.map(([mx, my], q) => {
    const data = Float32Array.from(owner, (v) => (v === q ? 1 : 0));
    const lines = onceOnly(isolines({ cols, rows, data, cellMm: cell, x0, y0 }, 0.5, { padValue: 0 }).filter((pl) => length(pl) > cell * 6).map((pl) => simplify(pl, cell * 0.3)), q);
    if (p.basinHatch) {
      const a = (q / n) * Math.PI + 0.3;
      const [dx, dy] = [Math.cos(a), Math.sin(a)];
      const far = Math.hypot(w, h) / 2;
      for (let o = -far; o < far; o += p.basinHatchMm) {
        let from = null;
        for (let t = -far; t <= far + cell; t += cell / 2) {
          const [X, Y] = [x0 + w / 2 + dx * t - dy * o, y0 + h / 2 + dy * t + dx * o];
          const [i, j] = [Math.floor((X - x0) / cell), Math.floor((Y - y0) / cell)];
          const mine = i >= 0 && j >= 0 && i < cols && j < rows && owner[j * cols + i] === q;
          if (mine && !from) from = [X, Y];
          else if (!mine && from) {
            if (Math.hypot(X - from[0], Y - from[1]) > 1.2) lines.push([from, [X - (dx * cell) / 2, Y - (dy * cell) / 2]]);
            from = null;
          }
        }
      }
    }
    const [X, Y] = [b.x + b.w / 2 + mx / unit, b.y + b.h / 2 + my / unit];
    lines.push([[X - 2, Y], [X + 2, Y]], [[X, Y - 2], [X, Y + 2]]);
    return { layerIndex: q, name: `Magnet ${q + 1}`, polylines: lines };
  });
}

export function generate({ boundsMm: b, params: p, progress }) {
  if (p.pendulumMode === 'magnet-basins') return basins(b, p, progress);
  const n = Math.round(p.traceCount);
  const traces = [];
  let mags = null;
  for (let i = 0; i < n; i++) {
    const a1 = p.initialAngle1Deg + i * p.traceSpread;
    const a2 = p.initialAngle2Deg;
    if (p.pendulumMode === 'double-pendulum') traces.push(doublePendulum(p, a1, a2));
    else {
      const r = magneticPendulum(p, a1, a2);
      traces.push(r.pts);
      mags = r.mags;
    }
  }
  const all = traces.map((t) => (p.smoothTrace ? thin(t, 0.004) : t));
  // Magnetene tegnes som små kryss på et eget lag
  const marks = mags ? mags.map(([x, y]) => [[x - 0.04, y], [x + 0.04, y]]).concat(mags.map(([x, y]) => [[x, y - 0.04], [x, y + 0.04]])) : [];
  const fitted = fitToBounds([...all, ...marks], b);
  const layers = all.map((_, i) => ({ layerIndex: Math.min(4, i), name: `Spor ${i + 1}`, polylines: [fitted[i]] }));
  if (marks.length) layers.push({ layerIndex: Math.min(5, n), name: 'Magneter', polylines: fitted.slice(all.length) });
  return layers;
}
