// generators/minimalSurface.js
// Minimalflater: myke flater som bøyer seg like mye hver vei, slik en såpehinne gjør. Tegnet med snittlinjer
// gjennom flaten, tettere linjer i skyggen og uten linjene som ligger skjult.

import { isImplicit, meshBorder, meshLevels, minimalSurface } from '../core/minimalSurfaces.js';
import { createDepthBuffer, fillTriangle, visibleRuns } from '../core/raster.js';
import { DEG } from '../core/machine.js';

const BOXED = ['gyroid', 'schwarzP', 'schwarzD', 'neovius', 'scherk', 'tower'];
const FORMULA = ['catenoid', 'helicoid', 'blend', 'enneper'];

export const meta = {
  id: 'minimalSurface',
  name: 'Minimalflater',
  category: '3D og romlig',
  seedless: true,
  fileVariant: 'surface',
  series: (p) => (p.surface === 'blend' ? ['blendDeg', [0, 8, 16, 25, 33, 41, 49, 57, 65, 74, 82, 90]] : ['yawDeg', [0, 15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165]]),
  params: [
    { key: 'surface', label: 'Flate', type: 'select', options: [...BOXED, ...FORMULA], labels: { gyroid: 'Gyroiden', schwarzP: 'Schwarz P', schwarzD: 'Schwarz D (diamant)', neovius: 'Neovius-flaten', scherk: 'Scherks flate', tower: 'Scherks tårn', catenoid: 'Katenoiden (hinne mellom to ringer)', helicoid: 'Helikoiden (spiraltrapp)', blend: 'Fra helikoide til katenoide', enneper: 'Enneper-flaten' }, default: 'gyroid', helpByValue: { gyroid: 'Finnes i vingene til noen sommerfugler. Tegnes etter en enkel likning som ligger svært nær den ekte flaten.', schwarzP: 'Tegnes etter en enkel likning som ligger svært nær den ekte flaten.', schwarzD: 'Tegnes etter en enkel likning som ligger svært nær den ekte flaten.', neovius: 'Tegnes etter en enkel likning som ligger nær den ekte flaten.', blend: 'De to flatene er den samme hinnen, bøyd uten å strekkes.' } },
    { key: 'cells', label: 'Gjentakelser hver vei', type: 'range', min: 1, max: 3, step: 1, default: 1, showIf: { surface: BOXED } },
    { key: 'cut', label: 'Skåret ut som', type: 'select', options: ['cube', 'ball'], labels: { cube: 'Terning', ball: 'Kule' }, default: 'cube', showIf: { surface: ['gyroid', 'schwarzP', 'schwarzD', 'neovius'] } },
    { key: 'blendDeg', label: 'Bøyning (helikoide ← → katenoide; °)', type: 'range', min: 0, max: 90, step: 1, default: 45, showIf: { surface: 'blend' } },
    { key: 'petals', label: 'Blader', type: 'range', min: 2, max: 7, step: 1, default: 2, showIf: { surface: 'enneper' } },
    { key: 'spread', label: 'Hvor mye av flaten som vises', type: 'range', min: 0, max: 1, step: 0.01, default: 0.6, showIf: { surface: FORMULA } },
    { type: 'heading', label: 'Linjene' },
    { key: 'lineKind', label: 'Linjene følger', type: 'select', options: ['level', 'side', 'cross', 'ball', 'mesh'], labels: { level: 'Vannrette snitt (høydelinjer)', side: 'Loddrette snitt', cross: 'Loddrette snitt to veier', ball: 'Kuler utover fra midten', mesh: 'Flatens eget nett' }, default: 'level', helpByValue: { mesh: 'Gjelder katenoiden, helikoiden og Enneper-flaten. De andre får vannrette snitt.' } },
    { key: 'lineCount', label: 'Antall linjer', type: 'range', min: 6, max: 160, step: 1, default: 54 },
    { key: 'shadePct', label: 'Tettere linjer i skyggen (%)', type: 'range', min: 0, max: 100, step: 1, default: 50 },
    { key: 'lightDeg', label: 'Lyset kommer fra (°)', type: 'range', min: -180, max: 180, step: 1, default: -45, showIf: (p) => p.shadePct > 0 },
    { key: 'outline', label: 'Tegn omrisset og kantene', type: 'checkbox', default: true },
    { type: 'heading', label: 'Slik sees den i rommet' },
    { key: 'yawDeg', label: 'Dreiing (°)', type: 'range', min: -180, max: 180, step: 1, default: 32 },
    { key: 'elevationDeg', label: 'Kamerahøyde (°)', type: 'range', min: -90, max: 90, step: 1, default: 26 },
    { key: 'perspective', label: 'Perspektiv (0 = ortografisk)', type: 'range', min: 0, max: 1, step: 0.01, default: 0.3 },
    { key: 'smooth', label: 'Nøyaktighet (fin ← → grov; % av formen per rute)', type: 'range', flip: 100, min: 24, max: 70, step: 1, default: 46, help: 'Finere gir rundere linjer, men tar lengre tid å regne ut.' },
    { key: 'layerMode', label: 'Lag', type: 'select', options: ['single', 'separate'], labels: { single: 'Ett lag', separate: 'Linjer, skygge og omriss hver for seg' }, default: 'single' },
  ],
};

export function generate({ boundsMm: b, params: p }) {
  const { P, N, T, uv, wrap, tip } = minimalSurface(p.surface, { cells: Math.round(p.cells), detail: Math.round(p.smooth), cut: p.surface === 'scherk' || p.surface === 'tower' ? 'cube' : p.cut, blendDeg: p.blendDeg, petals: p.petals, spread: p.spread });
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (const q of P) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], q[k]); hi[k] = Math.max(hi[k], q[k]); }
  const mid = lo.map((v, k) => (v + hi[k]) / 2);
  const R = Math.hypot(...hi.map((v, k) => v - mid[k]));

  // Fra rommet til arket: [x, y, nærhet], som i 3D-trådmodellen
  const [cy, sy, ce, se] = [Math.cos(p.yawDeg * DEG), Math.sin(p.yawDeg * DEG), Math.cos(p.elevationDeg * DEG), Math.sin(p.elevationDeg * DEG)];
  const turned = ([x, y, z]) => { const y1 = x * sy + y * cy; return [x * cy - y * sy, y1 * ce - z * se, y1 * se + z * ce]; }; // høyre, bort, opp
  const D = p.perspective > 0 ? 1.4 + (1 - p.perspective) ** 2 * 11 : Infinity;
  const seen = P.map((q) => turned(q.map((c, k) => (c - mid[k]) / R)));
  const flat = seen.map(([x, d, z]) => { const k = Number.isFinite(D) ? D / (D + d) : 1; return [x * k, -z * k, Number.isFinite(D) ? 1 / (D + d) : -d]; });
  let [x0, y0, x1, y1, w0, w1] = [Infinity, Infinity, -Infinity, -Infinity, Infinity, -Infinity];
  for (const [x, y, w] of flat) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); w0 = Math.min(w0, w); w1 = Math.max(w1, w); }
  const k = Math.min((b.w * 0.96) / (x1 - x0), (b.h * 0.96) / (y1 - y0));
  const mm = flat.map(([x, y, w]) => [b.x + b.w / 2 + (x - (x0 + x1) / 2) * k, b.y + b.h / 2 + (y - (y0 + y1) / 2) * k, w]);
  const buf = createDepthBuffer({ x: b.x - 2, y: b.y - 2, w: b.w + 4, h: b.h + 4 }, 0.3);
  for (const [a, c, d] of T) fillTriangle(buf, mm[a], mm[c], mm[d]);
  const range = w1 - w0 || 1;

  // Hvor flaten vender mot øyet, og hvor mørk den er fra den siden som sees
  const facing = N.map((n, i) => { const [x, d, z] = turned(n); const [px, pd, pz] = seen[i]; return Number.isFinite(D) ? (x * px + d * (pd + D) + z * pz) / Math.hypot(px, pd + D, pz) : d; });
  const L = [Math.sin(p.lightDeg * DEG) * 0.72, -0.5, Math.cos(p.lightDeg * DEG) * 0.72];
  const dark = N.map((n, i) => { const v = turned(n); const s = facing[i] > 0 ? -1 : 1; return 0.5 - (0.5 * s * (v[0] * L[0] + v[1] * L[1] + v[2] * L[2])) / 1.01; });

  const at = (list, [a, c, t]) => list[a] + (list[c] - list[a]) * t;
  const spot = ([a, c, t]) => [0, 1, 2].map((m) => mm[a][m] + (mm[c][m] - mm[a][m]) * t);
  const show = (pts, tol) => visibleRuns(buf, pts, { tol: tol * range, minRunMm: 0.6 });
  /** Deler en linje der skyggen er lysere enn grensen. */
  const inShade = (line, limit) => {
    const out = [];
    let run = [];
    for (const e of line) {
      if (at(dark, e) > limit) run.push(e);
      else { if (run.length > 1) out.push(run); run = []; }
    }
    if (run.length > 1) out.push(run);
    return out;
  };

  // Skyggelinjene slutter litt ulikt, så skyggen ikke får en skarp kant
  const soft = (level) => 0.13 * (Math.abs(Math.sin(level * 12543.7) * 951.3) % 1) - 0.065;

  const values = (f) => P.map((q, i) => f(q, i));
  const [sideX, sideY] = [values((q) => q[0]), values((q) => q[1])];
  const kind = p.lineKind === 'mesh' && isImplicit(p.surface) ? 'level' : p.lineKind;
  const families = kind === 'side' ? [sideX] : kind === 'cross' ? [sideX, sideY] : kind === 'ball' ? [values((q) => Math.hypot(...q.map((c, m) => c - mid[m])))]
    : kind === 'mesh' ? [uv.map((q) => q[1]), uv.map((q) => q[0])] : [values((q) => q[2])];
  const lines = [];
  const shade = p.layerMode === 'separate' ? [] : lines;
  const rim = p.layerMode === 'separate' ? [] : lines;
  const count = Math.max(2, Math.round(families.length > 1 ? p.lineCount * 0.6 : p.lineCount));
  families.forEach((S, f) => {
    const a = S.reduce((m, v) => Math.min(m, v), Infinity);
    const z = S.reduce((m, v) => Math.max(m, v), -Infinity);
    const step = (z - a) / count;
    // Litt forskjøvet, så ingen linje går nøyaktig gjennom hjørnene i nettet
    const levels = (shift) => Array.from({ length: count }, (_, i) => a + step * (i + shift + 0.00137));
    for (const l of meshLevels(T, S, levels(0.5))) lines.push(...show(l.points.map(spot), 0.014));
    if (p.shadePct > 0 && (f === 0 || kind !== 'mesh')) {
      const s = p.shadePct / 100;
      // Midt imellom i halvskygge, og midt imellom igjen der det er mørkest
      const more = [[1, 0.82 - 0.42 * s], [0.25, 0.98 - 0.36 * s], [0.75, 0.98 - 0.36 * s]];
      for (const [shift, limit] of more) for (const l of meshLevels(T, S, levels(shift))) for (const part of inShade(l.points, limit + soft(l.level))) shade.push(...show(part.map(spot), 0.014));
    }
  });
  if (p.outline) {
    for (const l of meshLevels(T, facing, [0.0007])) rim.push(...show(l.points.map(spot), 0.03));
    // Flater som går rundt, er sydd sammen langs den ene siden, og Enneper-flaten har én spiss i midten
    const row = uv ? uv.findIndex((q) => q[0] === 1) + 1 : 0;
    const same = (i) => (uv && tip && i < row ? 0 : uv && wrap && i % row === row - 1 ? i - row + 1 : i);
    for (const l of meshBorder(T, same)) rim.push(...show(l.map((i) => mm[i]), 0.02));
  }
  if (p.layerMode !== 'separate') return [{ layerIndex: 0, name: 'Flate', polylines: lines }];
  return [{ layerIndex: 0, name: 'Linjer', polylines: lines }, { layerIndex: 1, name: 'Skygge', polylines: shade }, { layerIndex: 2, name: 'Omriss', polylines: rim }].filter((l) => l.polylines.length);
}
