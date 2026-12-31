// generators/fourD.js
// Former i fire dimensjoner: hyperkuben og slektningene dens, dreid i 4D og tegnet som skygger av skygger.
// Først går formen fra 4D til 3D, og derfra til arket. Strekene får luke der de går bak en annen.

import { shape4 } from '../core/polytopes4.js';
import { overUnder } from '../core/strands.js';
import { DEG } from '../core/machine.js';

const CURVED = ['clifford', 'hopf'];

/** Ringene er sirkler på en kule, og blir penest når de tegnes som sirkler også på arket. */
const projectionOf = (p) => (p.projection !== 'auto' ? p.projection : CURVED.includes(p.shape) ? 'stereo' : 'perspective');

export const meta = {
  id: 'fourD',
  name: 'Former i fire dimensjoner',
  category: '3D og romlig',
  seedless: true,
  fileVariant: 'shape',
  series: () => ['turnXW', [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110]],
  params: [
    { key: 'shape', label: 'Form', type: 'select', options: ['cell8', 'cell5', 'cell16', 'cell24', 'cell120', 'cell600', 'duoprism', 'clifford', 'hopf'], labels: { cell8: 'Hyperkube (tesserakt)', cell5: 'Firedimensjonal pyramide (5-celle)', cell16: 'Firedimensjonalt oktaeder (16-celle)', cell24: '24-celle', cell120: '120-celle', cell600: '600-celle', duoprism: 'Duoprisme', clifford: 'Clifford-torus', hopf: 'Hopf-ringer' }, default: 'cell8', helpByValue: { cell24: 'Finnes bare i fire dimensjoner. Den har ingen slektning blant de vanlige legemene.', cell120: 'Bygget av 120 dodekaedre. Har 1200 kanter, så den trenger et stort ark.', cell600: 'Bygget av 600 pyramider. Har 720 kanter.', hopf: 'Hver ring henger i alle de andre ringene.' } },
    { key: 'sidesA', label: 'Kanter eller ringer den ene veien', type: 'range', min: 3, max: 48, step: 1, default: 12, showIf: { shape: ['duoprism', 'clifford'] } },
    { key: 'sidesB', label: 'Kanter eller ringer den andre veien', type: 'range', min: 3, max: 48, step: 1, default: 12, showIf: { shape: ['duoprism', 'clifford'] } },
    { key: 'hopfLevels', label: 'Lag med ringer', type: 'range', min: 1, max: 8, step: 1, default: 3, showIf: { shape: 'hopf' } },
    { key: 'hopfRings', label: 'Ringer i hvert lag', type: 'range', min: 3, max: 48, step: 1, default: 14, showIf: { shape: 'hopf' } },
    { type: 'heading', label: 'Dreiing i fire dimensjoner' },
    { key: 'turnXW', label: 'Dreiing innover, sideveis (°)', type: 'range', min: -180, max: 180, step: 1, default: 0, help: 'Den fjerde retningen kan ikke sees. Når formen dreies dit, ser den ut til å vrenge seg gjennom seg selv.' },
    { key: 'turnYW', label: 'Dreiing innover, opp og ned (°)', type: 'range', min: -180, max: 180, step: 1, default: 0 },
    { key: 'turnZW', label: 'Dreiing innover, fram og tilbake (°)', type: 'range', min: -180, max: 180, step: 1, default: 0 },
    { key: 'projection', label: 'Fra fire til tre dimensjoner', type: 'select', options: ['auto', 'perspective', 'stereo', 'flat'], labels: { auto: 'Det som passer til formen', perspective: 'Perspektiv (det som er langt borte, blir mindre)', stereo: 'Buet (kantene blir sirkelbuer)', flat: 'Rett fram (alt like stort)' }, default: 'auto' },
    { key: 'nearness', label: 'Perspektiv i den fjerde retningen (%)', type: 'range', min: 5, max: 90, step: 1, default: 55, showIf: (p) => projectionOf(p) === 'perspective' },
    { type: 'heading', label: 'Slik sees den i rommet' },
    { key: 'yawDeg', label: 'Dreiing (°)', type: 'range', min: -180, max: 180, step: 1, default: 28 },
    { key: 'elevationDeg', label: 'Kamerahøyde (°)', type: 'range', min: -90, max: 90, step: 1, default: 18 },
    { key: 'perspective', label: 'Perspektiv (0 = ortografisk)', type: 'range', min: 0, max: 1, step: 0.01, default: 0.35 },
    { type: 'heading', label: 'Strekene' },
    { key: 'style', label: 'Tegnes som', type: 'select', options: ['gaps', 'tubes', 'lines'], labels: { gaps: 'Linjer med luke under kryss', tubes: 'Rør', lines: 'Bare linjer' }, default: 'gaps' },
    { key: 'gapMm', label: 'Luft rundt kryssene (mm)', type: 'range', min: 0, max: 5, step: 0.05, default: 0.8, showIf: { style: '!lines' } },
    { key: 'tubeMm', label: 'Tykkelse på rørene (mm)', type: 'range', min: 0.4, max: 10, step: 0.1, default: 2.4, showIf: { style: 'tubes' } },
    { key: 'ballMm', label: 'Kuler i hjørnene (mm, 0 = ingen)', type: 'range', min: 0, max: 12, step: 0.1, default: 0, showIf: (p) => !CURVED.includes(p.shape) },
    { key: 'layerMode', label: 'Lag', type: 'select', options: ['single', 'depth'], labels: { single: 'Ett lag', depth: 'Ytterst, midt imellom og innerst hver for seg' }, default: 'depth' },
  ],
};

export function generate({ boundsMm: b, params: p }) {
  const form = shape4(p.shape, { a: Math.round(p.sidesA), b: Math.round(p.sidesB), rings: Math.round(p.hopfLevels), perRing: Math.round(p.hopfRings) });
  const turns = [[0, p.turnXW], [1, p.turnYW], [2, p.turnZW]].filter(([, d]) => d).map(([k, d]) => [k, Math.cos(d * DEG), Math.sin(d * DEG)]);
  const turned = (v) => {
    const q = [...v];
    for (const [k, c, s] of turns) [q[k], q[3]] = [q[k] * c - q[3] * s, q[k] * s + q[3] * c];
    return q;
  };
  // Buet: kantene følger kulen formen ligger på. Punktet strekene kastes fra, flyttes litt bort fra hjørnene
  const stereo = projectionOf(p) === 'stereo';
  const D4 = 1 + (1 - (p.nearness ?? 55) / 100) ** 2 * 5 + 0.12;
  const to3 = ([x, y, z, w]) => {
    const k = stereo ? 1 / Math.max(1e-6, 1 - w) : projectionOf(p) === 'perspective' ? D4 / (D4 - w) : 1;
    return [x * k, y * k, z * k];
  };
  const [cy, sy] = [Math.cos(p.yawDeg * DEG), Math.sin(p.yawDeg * DEG)];
  const [ce, se] = [Math.cos(p.elevationDeg * DEG), Math.sin(p.elevationDeg * DEG)];
  const V = form.vertices.map(turned);

  // Hver strek som punkter i 4D
  const strands4 = form.edges.map(([i, j]) => {
    const [A, B] = [V[i], V[j]];
    const n = stereo ? 24 : 1;
    const pts = Array.from({ length: n + 1 }, (_, k) => {
      const q = A.map((a, c) => a + ((B[c] - a) * k) / n);
      if (!stereo) return q;
      const L = Math.hypot(...q);
      return q.map((c) => c / L);
    });
    return { pts, ends: [i, j] };
  }).concat(form.curves.map((c, i) => ({ pts: c.map(turned), group: form.groups[i] })));

  // Buet: det som går nær punktet strekene kastes fra, blir uendelig stort, og kuttes der
  const FAR = 3.2;
  const pieces = [];
  let size = 1e-9;
  for (const s of strands4) {
    const w = s.pts.reduce((sum, q) => sum + q[3], 0) / s.pts.length;
    // En kant som går for langt ut, tas helt bort, så ingen ender blir hengende løse
    if (stereo && !form.curves.length && s.pts.some((q) => Math.hypot(...to3(q)) > FAR)) continue;
    let run = [];
    const flush = () => { if (run.length > 1) pieces.push({ pts: run, ends: s.ends, w, group: s.group }); run = []; };
    for (const q of s.pts) {
      const r = to3(q);
      const far = Math.hypot(...r);
      if (stereo && far > FAR) { flush(); continue; }
      size = Math.max(size, far);
      run.push(r);
    }
    flush();
  }
  const D3 = p.perspective > 0 ? 1.4 + (1 - p.perspective) ** 2 * 10 : Infinity;
  const view = (q) => {
    const [x, y, z] = q.map((c) => c / size);
    const x1 = x * cy - y * sy;
    const y1 = x * sy + y * cy;
    const depth = y1 * ce - z * se;
    const up = y1 * se + z * ce;
    const k = Number.isFinite(D3) ? D3 / (D3 + depth) : 1;
    return [x1 * k, -up * k, -depth];
  };
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const s of pieces) { s.pts = s.pts.map(view); for (const [x, y] of s.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
  const tubes = p.style === 'tubes';
  const balls = CURVED.includes(p.shape) ? 0 : tubes ? Math.max(p.ballMm / 2, p.tubeMm * 0.62) : p.ballMm / 2;
  const room = Math.max(balls, tubes ? p.tubeMm / 2 : 0);
  const k = Math.min((b.w * 0.96 - 2 * room) / Math.max(1e-6, x1 - x0), (b.h * 0.96 - 2 * room) / Math.max(1e-6, y1 - y0));
  const mm = ([x, y, z]) => [b.x + b.w / 2 + (x - (x0 + x1) / 2) * k, b.y + b.h / 2 + (y - (y0 + y1) / 2) * k, z * k];
  const strands = pieces.map((s) => ({ points: s.pts.map(mm), ends: s.ends, w: s.w, group: s.group }));
  const corners = balls > 0 ? V.map((q) => to3(q)).map((q) => (Math.hypot(...q) > FAR && stereo ? [1e6, 1e6, -1e6] : mm(view(q)))) : [];

  let lines;
  let rounds = [];
  if (p.style === 'lines' && !balls) lines = strands.map((s) => [s.points.map(([x, y]) => [x, y])]);
  else {
    const res = overUnder(strands, corners, { gap: p.style === 'lines' ? 0 : p.gapMm, width: tubes ? p.tubeMm : 0, ball: balls, epsilon: k * 0.004 });
    lines = p.style === 'lines' ? strands.map((s, i) => (balls ? res.lines[i] : [s.points.map(([x, y]) => [x, y])])) : res.lines;
    rounds = res.balls;
  }
  if (p.layerMode !== 'depth') return [{ layerIndex: 0, name: 'Form', polylines: [...lines.flat(), ...rounds.flat()] }].filter((l) => l.polylines.length);
  // Tre lag etter den fjerde retningen, like mange streker i hvert så langt det går
  const ws = [...strands.map((s) => s.w)].sort((u, v) => u - v);
  const [lo, hi] = [ws[Math.floor(ws.length / 3)], ws[Math.floor((ws.length * 2) / 3)]];
  const spread = ws[ws.length - 1] - ws[0];
  const layerOf = (w) => (spread < 1e-6 ? 0 : w > hi - 1e-9 ? 0 : w > lo - 1e-9 ? 1 : 2);
  const out = [[], [], []];
  strands.forEach((s, i) => out[s.group === undefined ? layerOf(s.w) : s.group % 3].push(...lines[i]));
  rounds.forEach((r, i) => out[layerOf(V[i][3])].push(...r));
  const names = CURVED.includes(p.shape) ? ['Ringer 1', 'Ringer 2', 'Ringer 3'] : ['Ytterst', 'Midt imellom', 'Innerst'];
  return names.map((name, i) => ({ layerIndex: i, name, polylines: out[i] })).filter((l) => l.polylines.length);
}
