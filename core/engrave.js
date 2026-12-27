// core/engrave.js
// Tegner et legeme med streker som i et kobberstikk: linjene følger formen, krysser hverandre der det er mørkt, og kan
// svulme i skyggen, gå i bølger eller byttes med prikker. Legemet er { box, facing } som i core/shade.js, og tone(q, x, y)
// sier hvor mørkt det er, fra 0 til 1. DOM-fri.

import { resample, simplify } from './polyline.js';
import { hatch } from './shade.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** Vinklene til de fire strekretningene, i forhold til den første. */
const TURNS = [0, 1.05, -0.62, Math.PI / 2 + 0.2];

function grid({ box, facing }, sp) {
  const cell = clamp(Math.max(sp * 0.55, Math.sqrt(box.w * box.h) / 480), 0.22, 1.2);
  const [cols, rows] = [Math.ceil(box.w / cell) + 3, Math.ceil(box.h / cell) + 3];
  const g = { cols, rows, cellMm: cell, x0: box.x - cell, y0: box.y - cell };
  g.at = Array.from({ length: cols * rows }, (_, o) => facing(g.x0 + ((o % cols) + 0.5) * cell, g.y0 + (Math.floor(o / cols) + 0.5) * cell));
  return g;
}

/**
 * @param {object} o
 *   style: 'lines' (gravyr), 'waves' (bølger som vokser i skyggen), 'rings' (vannrette skiver) eller 'dots' (prikker)
 *   layers: antall strekretninger (1–4). sp: tetteste avstand (mm). angle: første retning (radianer). bulge: hvor mye linjene buer med formen
 *   swell: linjene blir tykkere i skyggen, med strek ved siden av strek. pen: pennebredden (mm)
 * @returns {Array<Array>} én liste med polylines for hver retning
 */
export function engrave(solid, tone, { style = 'lines', layers = 2, sp = 0.7, angle = 0, bulge = 0.75, swell = false, pen = 0.3, rng }) {
  if (style === 'dots') return [dots(solid, tone, sp, rng)];
  const g = grid(solid, sp);
  let low = Infinity;
  for (const q of g.at) if (q) low = Math.min(low, q.z);
  if (low === Infinity) return [];
  // Tonen slås opp ved siden av høyden, så begge deler gjelder samme punkt
  const facing = (x, y) => {
    const q = solid.facing(x, y);
    return q && { ...q, dark: clamp(tone(q, x, y), 0, 1) };
  };
  g.at = g.at.map((q) => q && { ...q, dark: 1 });
  if (style === 'waves' || style === 'rings') {
    const gap = style === 'waves' ? sp * 2.4 : sp * 1.6;
    const all = hatch(g, facing, { angle: style === 'rings' ? 0 : angle, bulge: style === 'rings' ? Math.max(bulge, 0.9) : bulge, sp: gap, low, tone: () => 1 });
    if (style === 'rings') return [all, ...(layers > 1 ? [hatch(g, facing, { angle: Math.PI / 2, bulge, sp: gap, low, tone: (q) => (q.dark - 0.3) * 1.4 })] : [])];
    return [all.map((l) => wave(l, facing, gap, pen))];
  }
  const out = [];
  for (let k = 0; k < layers; k++) {
    // Hver ny retning kommer først til når det er mørkere
    const from = k * (0.62 / Math.max(2, layers));
    const lines = hatch(g, facing, { angle: angle + TURNS[k], bulge: k === 3 ? bulge * 0.5 : bulge, sp, low, tone: (q) => (k ? (q.dark - from) * (1 / (1 - from)) * 1.08 : q.dark * 1.12) });
    if (swell && k === 0) lines.push(...lines.flatMap((l) => thick(l, facing, pen)));
    out.push(lines);
  }
  return out;
}

const sideOf = (pts, i) => {
  const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
};

/** Linjen svinger mer jo mørkere det er, men aldri så mye at den når nabolinjen. */
function wave(line, facing, gap, pen) {
  const pts = resample(line, Math.min(0.35, gap / 6));
  const most = Math.max(0, gap / 2 - pen * 0.55);
  let phase = 0;
  let calm = 0;
  return simplify(pts.map(([x, y], i) => {
    const dark = facing(x, y)?.dark ?? 0;
    calm += (dark - calm) * 0.25;
    phase += (Math.min(0.35, gap / 6) / (gap * (1.05 - 0.45 * calm))) * Math.PI * 2;
    const [nx, ny] = sideOf(pts, i);
    const a = most * Math.max(0, calm - 0.08) * 1.08 * Math.sin(phase);
    return [x + nx * a, y + ny * a];
  }), 0.02);
}

/** En strek til på hver side, der det er mørkt nok. Endene løper inn mot linjen, som når stikkelen løftes. */
function thick(line, facing, pen) {
  const pts = resample(line, 0.5);
  const out = [];
  for (const [side, least] of [[1, 0.62], [-1, 0.8]]) {
    let run = [];
    const end = () => {
      if (run.length > 6) {
        const n = run.length;
        out.push(simplify(run.map(({ q: [x, y], s: [nx, ny] }, i) => {
          const d = pen * 0.75 * side * Math.min(1, i / 5, (n - 1 - i) / 5);
          return [x + nx * d, y + ny * d];
        }), 0.02));
      }
      run = [];
    };
    pts.forEach((q, i) => ((facing(...q)?.dark ?? 0) > least ? run.push({ q, s: sideOf(pts, i) }) : end()));
    end();
  }
  return out;
}

/** Prikker som holder avstand til hverandre: tett der det er mørkt, spredt der det er lyst. */
function dots({ box, facing }, tone, sp, rng) {
  const [near, far] = [sp * 0.8, sp * 5];
  const size = near / Math.SQRT2;
  const cols = Math.ceil(box.w / size) + 1;
  const taken = new Map();
  const out = [];
  const tries = Math.min(260000, Math.round((box.w * box.h) / (near * near) * 5));
  for (let i = 0; i < tries; i++) {
    const [x, y] = [box.x + rng.random() * box.w, box.y + rng.random() * box.h];
    const q = facing(x, y);
    if (!q) continue;
    const dark = clamp(tone(q, x, y), 0, 1);
    if (dark < 0.07) continue;
    const r = near + (far - near) * (1 - dark) ** 2.2;
    const [ci, cj] = [Math.floor((x - box.x) / size), Math.floor((y - box.y) / size)];
    const m = Math.ceil(r / size);
    let free = true;
    for (let b = -m; b <= m && free; b++) for (let a = -m; a <= m; a++) {
      const o = taken.get((cj + b) * cols + ci + a);
      if (o && Math.hypot(o[0] - x, o[1] - y) < r) {
        free = false;
        break;
      }
    }
    if (!free) continue;
    taken.set(cj * cols + ci, [x, y]);
    out.push([[x - 0.12, y], [x + 0.12, y]]);
  }
  return out;
}
