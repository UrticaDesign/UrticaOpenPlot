// generators/hatTile.js
// «Hatten»: én enkelt flis som dekker hele arket uten at mønsteret noen gang gjentar seg. Flisen kan gli
// over i slektningene sine (skilpadden, kometen og vinkelen), og flisene kan fylles etter retning eller familie.

import { hatPatch, reshapeHats } from '../core/hatTiles.js';
import { EXTRA_FILLS, FILL_LABELS, patternFill } from '../core/fillEngine.js';
import { ownFiller } from '../core/ownFill.js';
import { DEG } from '../core/machine.js';

/** Flisen krympet med d mm: hver kant flyttes rett innover, så hjørnene beholdes. */
function shrink(ring, d) {
  const turn = ring.reduce((sum, A, k) => { const B = ring[(k + 1) % ring.length]; return sum + A[0] * B[1] - B[0] * A[1]; }, 0) > 0 ? 1 : -1;
  const n = ring.length;
  const side = ring.map((A, k) => {
    const B = ring[(k + 1) % n];
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    const u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
    return { u, at: [A[0] - u[1] * d * turn, A[1] + u[0] * d * turn] };
  });
  return ring.map((_, k) => {
    const [e, f] = [side[(k + n - 1) % n], side[k]];
    const den = e.u[0] * f.u[1] - e.u[1] * f.u[0];
    if (Math.abs(den) < 1e-6) return f.at;
    const t = ((f.at[0] - e.at[0]) * f.u[1] - (f.at[1] - e.at[1]) * f.u[0]) / den;
    return [e.at[0] + e.u[0] * t, e.at[1] + e.u[1] * t];
  });
}

const FAMILIES = ['H', 'H1', 'T', 'P', 'F'];
// Lengden på de to kantene, som en vinkel: 0° = bare den ene, 90° = bare den andre
const SHAPES = { comet: 0, turtle: 30, equal: 45, hat: 60, chevron: 90 };

export const meta = {
  id: 'hatTile',
  name: 'Hatten',
  category: 'Mønster og ornament',
  seedless: (p) => p.fillStyle === 'none',
  fileVariant: 'shape',
  series: () => ['shape', ['hat', 'equal', 'turtle', 'comet', 'chevron']],
  params: [
    { key: 'shape', label: 'Flis', type: 'select', options: ['hat', 'turtle', 'equal', 'comet', 'chevron', 'own'], labels: { hat: 'Hatten', turtle: 'Skilpadden', equal: 'Like lange kanter', comet: 'Kometen', chevron: 'Vinkelen', own: 'Egen blanding' }, default: 'hat', helpByValue: { equal: 'Denne flisen kan også legges i et mønster som gjentar seg. Her ligger den slik hatten gjør.', comet: 'Kometen kan også legges i et mønster som gjentar seg. Her ligger den slik hatten gjør.', chevron: 'Vinkelen kan også legges i et mønster som gjentar seg. Her ligger den slik hatten gjør.' } },
    { key: 'blendDeg', label: 'Blanding (kometen ← → vinkelen)', type: 'range', min: 0, max: 90, step: 1, default: 50, showIf: { shape: 'own' } },
    { key: 'tileMm', label: 'Størrelse på flisene (mm)', type: 'range', min: 5, max: 80, step: 0.5, default: 22 },
    { key: 'gapMm', label: 'Luft mellom flisene (mm)', type: 'range', min: 0, max: 5, step: 0.1, default: 0, help: 'Ved 0 tegnes kanten mellom to fliser én gang. Med luft får hver flis sin egen kant.' },
    { key: 'curvePct', label: 'Bølge i kantene (%)', type: 'range', min: -60, max: 60, step: 1, default: 0, showIf: { gapMm: (v) => !v }, help: 'Kantene svinger likt på begge sider, så flisene fortsatt passer sammen.' },
    { key: 'turnDeg', label: 'Drei mønsteret (°)', type: 'range', min: -180, max: 180, step: 1, default: 12 },
    { type: 'heading', label: 'Fyll' },
    { key: 'fillStyle', label: 'Fyll i flisene', type: 'select', options: ['none', ...EXTRA_FILLS, 'parallel', 'cross'], labels: { none: 'Ingen', ...FILL_LABELS }, default: 'hand' },
    { key: 'fillWhich', label: 'Hvilke fliser', type: 'select', options: ['mirrored', 'family', 'direction', 'all'], labels: { mirrored: 'Bare de speilvendte', family: 'Etter familie, i ulike farger', direction: 'Etter retning, i ulike farger', all: 'Alle' }, default: 'mirrored', showIf: { fillStyle: '!none' }, help: 'Omtrent hver åttende flis er speilvendt. Familiene er gruppene som flisene bygges av.' },
    { key: 'fillSpacingMm', label: 'Avstand i fyllet (mm)', type: 'range', min: 0.3, max: 6, step: 0.05, default: 1.1, showIf: { fillStyle: '!none' } },
    { key: 'fillAngleDeg', label: 'Vinkel i fyllet (°)', type: 'range', min: -180, max: 180, step: 1, default: 0, showIf: { fillStyle: '!none' } },
    { key: 'fillFollows', label: 'Fyllet dreier med flisen', type: 'checkbox', default: true, showIf: { fillStyle: '!none' } },
  ],
};

export function generate(ctx) {
  const { boundsMm: b, params: p, rng, noise } = ctx;
  const own = ownFiller(ctx);
  const angle = (SHAPES[p.shape] ?? p.blendDeg) * DEG;
  const [sa, sb] = [Math.cos(angle) * 2, Math.sin(angle) * 2];
  // Hatten er omtrent 5,2 kanter bred
  const unit = p.tileMm / 5.2;
  const R = Math.hypot(b.w, b.h) / 2 / unit;
  // De andre flisene ligger litt annerledes, så det tas med flere
  let hats = hatPatch(p.shape === 'hat' ? R : R * 1.35);
  if (p.shape !== 'hat') hats = reshapeHats(hats, sa, sb);
  const turn = p.turnDeg * DEG;
  const [c, s] = [Math.cos(turn) * unit, Math.sin(turn) * unit];
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const toSheet = ([x, y]) => [cx + x * c - y * s, cy + x * s + y * c];
  const away = (pts) => pts.every((q) => q[0] < b.x) || pts.every((q) => q[0] > b.x + b.w) || pts.every((q) => q[1] < b.y) || pts.every((q) => q[1] > b.y + b.h);

  const lines = [];
  const fills = new Map();
  const seen = new Set();
  const spot = (q) => `${Math.round(q[0] * 50)},${Math.round(q[1] * 50)}`;
  const bend = (p.gapMm > 0 ? 0 : p.curvePct / 100) * 0.5;
  /** En kant med en S-bølge: lik sett fra begge ender. Lengre kanter deles, så naboens kant er den samme. */
  const wave = (A, B) => {
    if (!bend) return [A, B];
    const n = 12;
    const [dx, dy] = [B[0] - A[0], B[1] - A[1]];
    return Array.from({ length: n + 1 }, (_, k) => { const t = k / n; const h = bend * Math.sin(2 * Math.PI * t) * 0.5; return [A[0] + dx * t - dy * h, A[1] + dy * t + dx * h]; });
  };
  const edgesOf = (pts) => pts.flatMap((A, k) => {
    const B = pts[(k + 1) % pts.length];
    const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
    return p.shape === 'hat' && Math.abs(Math.hypot(B[0] - A[0], B[1] - A[1]) / unit - 2) < 0.05 ? [[A, M], [M, B]] : [[A, B]];
  }).filter(([A, B]) => Math.hypot(B[0] - A[0], B[1] - A[1]) > 1e-3);

  for (const h of hats) {
    const pts = h.points.map(toSheet);
    if (away(pts)) continue;
    const edges = edgesOf(pts);
    const ring = edges.flatMap(([A, B]) => wave(A, B).slice(0, -1));
    const fitted = [p.gapMm > 0 ? shrink(ring, p.gapMm / 2) : ring];
    if (p.gapMm > 0) for (const r of fitted) lines.push([...r, r[0]]);
    else for (const [A, B] of edges) {
      const [k1, k2] = [spot(A), spot(B)];
      const key = k1 < k2 ? k1 + '|' + k2 : k2 + '|' + k1;
      if (seen.has(key)) continue;
      seen.add(key);
      lines.push(wave(A, B));
    }
    if (p.fillStyle === 'none' || (p.fillWhich === 'mirrored' && !h.mirrored) || !fitted.length) continue;
    const layer = p.fillWhich === 'family' ? 1 + FAMILIES.indexOf(h.family) : p.fillWhich === 'direction' ? 1 + (h.turn % 3) : 1;
    if (!fills.has(layer)) fills.set(layer, []);
    const a = p.fillAngleDeg * DEG + (p.fillFollows ? turn + h.turn * 60 * DEG : 0);
    own.fill({ to: fills.get(layer), layer, name: `Fyll ${layer}`, rings: fitted, pattern: p.fillStyle, spacing: p.fillSpacingMm, angle: a, draw: () => fitted.flatMap((r) => patternFill(r, p.fillStyle, p.fillSpacingMm, a, rng, noise)) });
  }
  return [
    { layerIndex: 0, name: 'Fliser', polylines: lines },
    ...[...fills].sort((u, v) => u[0] - v[0]).map(([layer, polylines]) => ({ layerIndex: layer, name: `Fyll ${layer}`, polylines })),
  ].filter((l) => l.polylines.length).concat(own.guides);
}
