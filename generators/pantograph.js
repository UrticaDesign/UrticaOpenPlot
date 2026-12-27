// generators/pantograph.js
// Pantograf og eidograf: leddmaskiner som ikke lager egne mønstre, men kopierer en bevegelse. Stengene danner et
// parallellogram, så pennen følger stiften i en fast målestokk regnet fra et fast punkt. Står det faste punktet
// mellom stift og penn, som i eidografen (William Wallace, 1821), blir kopien snudd en halv omgang.

import { fitToBounds, ring, onLayers, TAU, DEG } from '../core/machine.js';
import { textPolylines } from '../core/strokeFont.js';
import { resample } from '../core/polyline.js';

const polar = (n, fn) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (i / n) * TAU;
  const r = fn(a);
  return [r * Math.sin(a), -r * Math.cos(a)];
});
const MOTIFS = {
  leaf: () => {
    const side = (s) => Array.from({ length: 41 }, (_, i) => [s * 0.42 * Math.sin(Math.PI * (i / 40) ** 0.8), 1 - 2 * (i / 40)]);
    const veins = [];
    for (let k = 1; k <= 5; k++) for (const s of [-1, 1]) {
      const v = 0.12 + k * 0.115;
      const u = Math.min(1, v + 0.13);
      veins.push([[0, 1 - 2 * v], [s * 0.2 * Math.sin(Math.PI * u ** 0.8), 1 - 2 * (v + 0.09)], [s * 0.4 * Math.sin(Math.PI * u ** 0.8), 1 - 2 * u]]);
    }
    return [[...side(1), ...side(-1).reverse()], [[0, 1.35], [0, -0.8]], ...veins];
  },
  star: () => [Array.from({ length: 11 }, (_, i) => [(i % 2 ? 0.42 : 1) * Math.sin((i * TAU) / 10), -(i % 2 ? 0.42 : 1) * Math.cos((i * TAU) / 10)])],
  flower: () => [polar(300, (a) => 0.62 + 0.38 * Math.cos(6 * a)), polar(120, (a) => 0.36 + 0.06 * Math.cos(12 * a)), polar(40, () => 0.14)],
  spiral: () => [Array.from({ length: 361 }, (_, i) => [(i / 360) * Math.cos((i / 360) * 5 * TAU), (i / 360) * Math.sin((i / 360) * 5 * TAU)])],
  arrow: () => [[[-1, 0.18], [0.25, 0.18], [0.25, 0.55], [1, 0], [0.25, -0.55], [0.25, -0.18], [-1, -0.18], [-1, 0.18]]],
};

export const meta = {
  id: 'pantograph',
  name: 'Pantograf (kopier i målestokk)',
  category: 'Tegnemaskiner',
  seedless: (p) => !p.slack,
  series: () => ['turnDeg', [10, 15, 20, 25, 30, 36, 45, 50, 60, 70, 80, 90]],
  fileVariant: 'motif',
  starts: [
    { name: 'Rekke av blader', params: {} },
    { name: 'Tekst som krymper', params: { motif: 'text', copies: 12, scalePct: 82, spreadPct: 90, turnDeg: 0 } },
    { name: 'Virvel av stjerner', params: { motif: 'star', copies: 26, scalePct: 90, turnDeg: 24, spreadPct: 85 } },
    { name: 'Maskinen med én kopi', params: { copies: 2, scalePct: 50, turnDeg: 0, machine: true, spreadPct: 130 } },
  ],
  params: [
    { key: 'motif', label: 'Motiv', type: 'select', options: ['leaf', 'star', 'flower', 'spiral', 'arrow', 'text'], labels: { leaf: 'Blad', star: 'Stjerne', flower: 'Blomst', spiral: 'Spiral', arrow: 'Pil', text: 'Egen tekst' }, default: 'leaf' },
    { key: 'text', label: 'Tekst', type: 'text', default: 'Pantograf', showIf: { motif: 'text' } },
    { key: 'motifTurnDeg', label: 'Drei motivet (°)', type: 'range', min: -180, max: 180, step: 1, default: 0 },
    { key: 'copies', label: 'Antall kopier', type: 'range', min: 1, max: 60, step: 1, default: 18, help: 'Hver kopi tegnes av etter den forrige.' },
    { key: 'scalePct', label: 'Målestokk per kopi (%)', type: 'range', min: 20, max: 98, step: 1, default: 88 },
    { key: 'spreadPct', label: 'Avstand fra det faste punktet (%)', type: 'range', min: 0, max: 200, step: 1, default: 110 },
    { key: 'turnDeg', label: 'Drei papiret per kopi (°)', type: 'range', min: -90, max: 90, step: 1, default: 20 },
    { key: 'flip', label: 'Kopien blir', type: 'select', options: ['same', 'turned', 'mirrored'], labels: { same: 'Lik originalen', turned: 'Snudd en halv omgang (eidograf)', mirrored: 'Speilvendt' }, default: 'same' },
    { key: 'slack', label: 'Slark i leddene (mm)', type: 'range', min: 0, max: 3, step: 0.05, default: 0, help: 'En gammel pantograf med løse ledd skjelver litt, og feilen følger med til neste kopi.' },
    { key: 'machine', label: 'Tegn stengene', type: 'checkbox', default: false, help: 'Viser stengene mellom det faste punktet, originalen og den første kopien.' },
    { key: 'separateLayers', label: 'Fordel kopiene på flere lag', type: 'checkbox', default: false },
  ],
};

export function generate({ boundsMm: b, params: p, noise }) {
  let base;
  if (p.motif === 'text') {
    const raw = textPolylines(String(p.text ?? '').trim() || 'Pantograf', 0, 0, 10, { keepCase: true });
    const [one] = [fitToBounds(raw, { x: -1, y: -1, w: 2, h: 2 }, 1)];
    base = one;
  } else base = (MOTIFS[p.motif] || MOTIFS.leaf)();
  const spin = (p.motifTurnDeg * Math.PI) / 180;
  const turnBy = (a) => ([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  // Det faste punktet er origo. Motivet står over det, og hver kopi er den forrige ganget med målestokken.
  const away = (p.spreadPct / 100) * 2;
  let now = base.map((pl) => resample(pl, 0.02).map(turnBy(spin)).map(([x, y]) => [x, y - away]));
  const figures = [now];
  const k = p.scalePct / 100;
  for (let c = 1; c < Math.round(p.copies); c++) {
    const turn = turnBy(p.turnDeg * DEG + (p.flip === 'turned' ? Math.PI : 0));
    // Slark: en langsom skjelving som er like stor på papiret hver gang
    const loose = (p.slack / Math.min(b.w, b.h)) * 4;
    now = now.map((pl) => pl.map(([x, y]) => {
      const e = loose ? [noise.simplex2(x * 6 + c * 9, y * 6), noise.simplex2(x * 6, y * 6 + c * 9 + 40)] : [0, 0];
      return turn([(p.flip === 'mirrored' ? -x : x) * k + e[0] * loose, y * k + e[1] * loose]);
    }));
    if (k ** c * Math.min(b.w, b.h) < 2) break;
    figures.push(now);
  }
  const rods = [];
  if (p.machine && figures.length > 1) {
    // Parallellogrammet: fast punkt F, stift T og penn P ligger på samme linje, og stengene er parallelle to og to
    const T = [0, -away];
    const P = p.flip === 'turned' ? [0, away * k] : [0, -away * k];
    const L = Math.max(1.2, away * 0.62);
    const elbow = (A, B, l) => {
      const d = Math.hypot(B[0] - A[0], B[1] - A[1]);
      return [(A[0] + B[0]) / 2 + Math.sqrt(Math.max(0, l * l - (d * d) / 4)), (A[1] + B[1]) / 2];
    };
    const E = elbow([0, 0], T, L);
    const E2 = [E[0] * k * Math.sign(P[1] / T[1] || 1), E[1] * k * Math.sign(P[1] / T[1] || 1)];
    rods.push([[0, 0], E], [E, T], [E2, P], [[0, 0], E2]);
    if (p.flip !== 'turned') rods.push([P, [E[0] + (T[0] - E[0]) * (1 - k), E[1] + (T[1] - E[1]) * (1 - k)]]);
    for (const [x, y] of [[0, 0], E, E2, P, T]) rods.push(ring(x, y, 0.06, 24));
  }
  const all = fitToBounds([...figures.flat(), ...rods], b);
  let o = 0;
  const placed = figures.map((f) => all.slice(o, (o += f.length)));
  const layers = onLayers(placed, p.separateLayers, 'Kopi', 5);
  if (rods.length) layers.push({ layerIndex: Math.min(5, layers.length), name: 'Maskin', polylines: all.slice(o) });
  return layers;
}
