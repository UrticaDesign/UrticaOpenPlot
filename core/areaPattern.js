// core/areaPattern.js
// Mønsterfyll i flatene på kartene: samme mønstre og samme innstillinger i alle karttegningene. DOM-fri.

import { FILL_PATTERNS, FILL_LABELS, fillRings } from './fillEngine.js';
import { isSashiko, stitchLine } from './sashiko.js';
import { isolines } from './marchingSquares.js';
import { keepInside } from './mapAreas.js';
import { landPattern } from './landPattern.js';

const DOTTED = ['dots', 'circles', 'stipple'];
const sheetRing = (b) => [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h], [b.x, b.y]];

/** Mønstrene som virker uten å kjenne kanten av flaten. */
export const SHEET_PATTERNS = FILL_PATTERNS.filter((k) => k !== 'concentric');

/** Nedtrekkslisten for mønster. symbols: også små karttegn (trær, gress, siv). */
export const patternParam = (key, { symbols = false, options = FILL_PATTERNS, default: start = 'parallel', showIf, label = 'Mønster' } = {}) => ({
  key,
  label,
  type: 'select',
  options: [...(symbols ? ['symbols'] : []), ...options],
  labels: { ...(options.includes('none') ? { none: 'Ingen (åpent)' } : {}), ...(symbols ? { symbols: 'Karttegn (trær, gress, siv)' } : {}), ...FILL_LABELS },
  default: start,
  ...(showIf ? { showIf } : {}),
});

/** Mønsteret over hele feltet b, før det klippes. */
export function sheetPattern(b, { pattern, spacingMm, sizeMm = spacingMm * 5, angleDeg = 0, stitchMm = 0, stitchGapMm }, rng, noise) {
  return fillRings([sheetRing(b)], {
    pattern, spacingMm, tileMm: sizeMm, angleDeg, turnDeg: angleDeg, stitchMm: 0,
    waveAmpMm: spacingMm * 0.45, waveLenMm: spacingMm * 4, dotSizeMm: pattern === 'circles' ? spacingMm * 0.6 : Math.min(0.5, spacingMm * 0.35),
    ...(isSashiko(pattern) ? { stitchMm, stitchGapMm } : {}),
  }, rng, noise);
}

/**
 * Fyller ett eller flere områder på kartet (areas fra buildMapAreas) med et mønster.
 * o: { pattern, spacingMm, sizeMm, angleDeg, stitchMm, stitchGapMm, gapMm (luft mot kanten), cover (for karttegn) }
 */
export function fillMapArea(areas, b, names, o, rng, noise) {
  const { pattern, spacingMm, stitchMm = 0, stitchGapMm, gapMm: gap = 0 } = o;
  if (pattern === 'symbols') {
    const size = spacingMm * 0.55;
    return landPattern([sheetRing(b)], o.cover || 'meadow', b, spacingMm, size, (x, y) => names.includes(areas.at(x, y)));
  }
  const grid = gap > 0 || pattern === 'concentric' ? areas.depth(names, Math.max(0.2, Math.min(0.5, spacingMm / 3))) : null;
  let lines;
  if (pattern === 'concentric') {
    // Ringer innover fra kanten av området, som bølger ut fra kysten
    let max = 0;
    for (const v of grid.data) max = Math.max(max, v);
    lines = [];
    for (let d = Math.max(gap, spacingMm); d < max; d += spacingMm) lines.push(...isolines(grid, d, { padValue: 0 }));
  } else lines = sheetPattern(b, o, rng, noise);
  const dotted = DOTTED.includes(pattern);
  if (stitchMm > 0 && !isSashiko(pattern) && !dotted) lines = lines.reduce((acc, pl) => stitchLine(pl, stitchMm, stitchGapMm, acc), []);
  // Prikker og ringer tas med hele eller ikke i det hele tatt
  if (dotted) lines = lines.filter((pl) => pl.every(([x, y]) => names.includes(areas.at(x, y))));
  else lines = areas.clip(lines, names);
  return gap > 0 && pattern !== 'concentric' ? keepInside(lines, grid, gap) : lines;
}

/** Mønsteret der test(x, y) er sann. For flater som bare finnes i høydedataene. */
export function patternWhere(b, o, test, rng, noise) {
  const lines = sheetPattern(b, o, rng, noise);
  if (DOTTED.includes(o.pattern)) return lines.filter((pl) => pl.every(([x, y]) => test(x, y)));
  const out = [];
  for (const pl of lines) {
    let cur = [];
    const end = () => {
      if (cur.length > 1) out.push(cur);
      cur = [];
    };
    for (let i = 0; i < pl.length; i++) {
      if (!i) {
        if (test(...pl[0])) cur.push(pl[0]);
        continue;
      }
      const p = pl[i - 1], q = pl[i];
      const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.3));
      let last = p;
      for (let s = 1; s <= n; s++) {
        const c = s === n ? q : [p[0] + ((q[0] - p[0]) * s) / n, p[1] + ((q[1] - p[1]) * s) / n];
        if (!test(c[0], c[1])) {
          // Biten avsluttes i det siste punktet som var innenfor
          if (cur.length && cur[cur.length - 1] !== last) cur.push(last);
          end();
        } else if (!cur.length || s === n) cur.push(c);
        last = c;
      }
    }
    end();
  }
  return out;
}
