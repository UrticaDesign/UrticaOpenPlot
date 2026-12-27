// generators/mapFill.js
// Kart med mønsterfyll: kartet er et fast grunnlag, og hvert område (hav, innsjøer, skog, åker, bygninger …)
// får sitt eget mønster, for eksempel sashiko. Bare mønstrene følger seed, terning og effekter. Kysten,
// husene og veiene ligger der kartdataene sier.

import { FILL_AREAS, AREA_LABELS, keepInside, mapAreasOf } from '../core/mapAreas.js';
import { FILL_PATTERNS, FILL_LABELS, fillRings } from '../core/fillEngine.js';
import { isSashiko, stitchLine } from '../core/sashiko.js';
import { isolines } from '../core/marchingSquares.js';
import { hashSeed, createRng } from '../core/prng.js';

/** Mønster og størrelse fra start, og fargen når hvert område har sin egen penn. */
const START = {
  sea: ['seigaiha', 11, '#1c5fa8'],
  lake: ['amime', 5, '#1c7ed6'],
  forest: ['asanoha', 9, '#2b8a3e'],
  field: ['yamagata', 6, '#b8860b'],
  open: ['komezashi', 6, '#74a12e'],
  marsh: ['tatewaku', 6, '#0b7285'],
  sand: ['dots', 7, '#e67700'],
  building: ['parallel', 3, '#c92a2a'],
  land: ['none', 9, '#868e96'],
};
const keyOf = (area, what) => `${area}${what}`;
const ANGLED = ['concentric', 'spiral', 'truchet', 'stipple', 'herringbone', 'fishscale', 'seigaiha', 'basketweave'];

export const meta = {
  id: 'mapFill',
  name: 'Kart med mønsterfyll (sashiko og annet)',
  category: 'Kart (Skandinavia)',
  usesMap: true,
  mapFills: true, // bare omrissene er selve kartet, resten er fyll
  maxLayers: 10,
  needs: ['osm'],
  usesBuildings: (p) => p.buildingPattern !== 'none' || !!p.showBuildings,
  params: [
    ...FILL_AREAS.flatMap((a) => [
      { type: 'heading', label: AREA_LABELS[a] },
      { key: keyOf(a, 'Pattern'), label: 'Mønster', type: 'select', options: ['none', ...FILL_PATTERNS], labels: { none: 'Ingen (åpent)', ...FILL_LABELS }, default: START[a][0] },
      { key: keyOf(a, 'SizeMm'), label: 'Mønsterstørrelse (mm; fin ← → grov)', type: 'range', min: 1.5, max: 40, step: 0.5, default: START[a][1], showIf: { [keyOf(a, 'Pattern')]: '!none' } },
      { key: keyOf(a, 'AngleDeg'), label: 'Vinkel (°)', type: 'range', min: 0, max: 180, step: 1, default: 0, showIf: (p) => p[keyOf(a, 'Pattern')] !== 'none' && !ANGLED.includes(p[keyOf(a, 'Pattern')]) },
    ]),
    { type: 'heading', label: 'Sting og luft' },
    { key: 'stitches', label: 'Sy mønstrene med sting', type: 'checkbox', default: true, help: 'Strekene deles i korte sting, som i broderi. Slå av for hele streker, som går mye raskere å tegne.' },
    { key: 'stitchMm', label: 'Lengde på stingene (mm)', type: 'range', min: 0.5, max: 8, step: 0.1, default: 2, showIf: { stitches: true } },
    { key: 'stitchGapMm', label: 'Luft mellom stingene (mm)', type: 'range', min: 0.2, max: 5, step: 0.1, default: 0.9, showIf: { stitches: true } },
    { key: 'minAreaMm2', label: 'Slå sammen naturflater mindre enn (mm²)', type: 'range', min: 0, max: 100, step: 1, default: 15, help: 'Små flekker av skog, åker og eng har ikke plass til et mønster. De blir en del av «Resten av landet».' },
    { key: 'edgeGapMm', label: 'Luft mot kanten av områdene (mm)', type: 'range', min: 0, max: 4, step: 0.1, default: 0.6 },
    { type: 'heading', label: 'Kartet' },
    { key: 'showCoast', label: 'Strandlinje og brygger', type: 'checkbox', default: true },
    { key: 'showWater', label: 'Innsjøer og elver', type: 'checkbox', default: true },
    { key: 'showBuildings', label: 'Omriss av bygninger', type: 'checkbox', default: true },
    { key: 'minBuildingSizeMm', label: 'Fjern bygg mindre enn (mm)', type: 'range', min: 0, max: 5, step: 0.1, default: 0.8, showIf: (p) => p.showBuildings || p.buildingPattern !== 'none' },
    { key: 'showNature', label: 'Kanten av skog, åker og annen natur', type: 'checkbox', default: false },
    { key: 'roads', label: 'Veier', type: 'select', options: ['none', 'gap', 'line'], labels: { none: 'Ingen', gap: 'Åpne striper i mønsteret', line: 'Streker' }, default: 'gap' },
    { key: 'roadDetail', label: 'Hvilke veier', type: 'select', options: ['main', 'streets', 'all'], labels: { main: 'Bare de største', streets: 'Også gater og småveier', all: 'Alle, også stier' }, default: 'main', showIf: { roads: '!none' } },
    { key: 'roadGapMm', label: 'Bredde på stripene (mm)', type: 'range', min: 0.4, max: 5, step: 0.1, default: 1, showIf: { roads: 'gap' } },
    { key: 'penMode', label: 'Penner', type: 'select', options: ['groups', 'areas', 'single'], labels: { groups: 'Tre: omriss, vann og land', areas: 'Egen penn for hvert område', single: 'Én penn til alt' }, default: 'groups' },
  ],
};

const ROAD_KINDS = { main: ['motorway', 'primary', 'railway'], streets: ['motorway', 'primary', 'railway', 'residential'], all: ['motorway', 'primary', 'railway', 'residential', 'track', 'path'] };
const NATURE = ['forest', 'scrub', 'field', 'meadow', 'heath', 'park', 'marsh', 'sand', 'rock'];

/** Hvor stort et lukket omriss er på arket (mm). */
const spanOf = (pl) => {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [x, y] of pl) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  return Math.max(x1 - x0, y1 - y0);
};

export function generate({ boundsMm: b, params: p, mapData: map, rng, noise, progress }) {
  if (!map?.ways?.length) return [];
  const opts = { roads: p.roads === 'gap' ? p.roadDetail : 'none', roadMm: p.roadGapMm, minBuildingMm: p.minBuildingSizeMm, minAreaMm2: p.minAreaMm2 ?? 0 };
  const areas = mapAreasOf(map, b, opts);
  const stitch = p.stitches !== false ? p.stitchMm : 0;
  const seed = Math.floor(rng.random() * 0xffffffff) >>> 0;
  const sheet = [[[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h], [b.x, b.y]]];
  const gap = Math.max(0, p.edgeGapMm ?? 0);

  const fillOf = (area, k) => {
    const pattern = p[keyOf(area, 'Pattern')];
    const size = p[keyOf(area, 'SizeMm')];
    const spacing = size / 5;
    const grid = gap > 0 || pattern === 'concentric' ? areas.depth([area], Math.max(0.2, Math.min(0.5, spacing / 3))) : null;
    let lines;
    if (pattern === 'concentric') {
      // Ringer innover fra kanten av området, som bølger ut fra kysten
      let max = 0;
      for (const v of grid.data) max = Math.max(max, v);
      lines = [];
      for (let d = Math.max(gap, spacing); d < max; d += spacing) lines.push(...isolines(grid, d, { padValue: 0 }));
    } else
      lines = fillRings(sheet, {
        pattern, spacingMm: spacing, tileMm: size, angleDeg: p[keyOf(area, 'AngleDeg')], turnDeg: p[keyOf(area, 'AngleDeg')], stitchMm: 0,
        waveAmpMm: spacing * 0.45, waveLenMm: spacing * 4, dotSizeMm: pattern === 'circles' ? spacing * 0.6 : Math.min(0.5, spacing * 0.35),
        ...(isSashiko(pattern) ? { stitchMm: stitch, stitchGapMm: p.stitchGapMm } : {}),
      }, createRng(hashSeed(seed, k)), noise);
    const dotted = ['dots', 'circles', 'stipple'].includes(pattern);
    if (stitch > 0 && !isSashiko(pattern) && !dotted) lines = lines.reduce((acc, pl) => stitchLine(pl, stitch, p.stitchGapMm, acc), []);
    // Prikker og ringer tas med hele eller ikke i det hele tatt
    if (dotted) lines = lines.filter((pl) => pl.every(([x, y]) => areas.at(x, y) === area));
    else lines = areas.clip(lines, [area]);
    return gap > 0 && pattern !== 'concentric' ? keepInside(lines, grid, gap) : lines;
  };

  // Omrissene er selve kartet: mapFixed gjør at ingen effekt flytter dem
  const base = [];
  const fixed = (lines) => {
    for (const pl of lines) {
      pl.mapFixed = true;
      base.push(pl);
    }
  };
  if (p.showCoast) fixed(map.project(['coastline', 'pier']));
  if (p.showWater) fixed(map.project(['water', 'waterway']));
  if (p.showNature) fixed(map.project(['nature', 'park'], (w) => NATURE.includes(w.cover)));
  if (p.roads === 'line') fixed(map.project(ROAD_KINDS[p.roadDetail]));
  if (p.showBuildings) fixed(map.project(['building']).filter((pl) => spanOf(pl) >= p.minBuildingSizeMm));

  const layers = [];
  const put = (layerIndex, name, color, polylines, area) => {
    if (!polylines.length) return;
    let l = layers.find((q) => q.layerIndex === layerIndex);
    if (!l) layers.push((l = { layerIndex, name, color, polylines: [], mapClip: [], mapClipOpts: opts }));
    for (const pl of polylines) l.polylines.push(pl);
    if (area) l.mapClip.push(area);
  };
  put(0, p.penMode === 'single' ? 'Kart' : 'Omriss', '#1a1a1a', base);
  FILL_AREAS.forEach((area, k) => {
    progress?.((k + 1) / (FILL_AREAS.length + 1));
    if (p[keyOf(area, 'Pattern')] === 'none' || !areas.has(area)) return;
    const lines = fillOf(area, k);
    if (p.penMode === 'single') put(0, 'Kart', '#1a1a1a', lines, area);
    else if (p.penMode === 'areas') put(k + 1, AREA_LABELS[area], START[area][2], lines, area);
    else if (area === 'sea' || area === 'lake') put(1, 'Vann', '#1c5fa8', lines, area);
    else put(2, 'Land', '#2b8a3e', lines, area);
  });
  return layers.sort((q, r) => q.layerIndex - r.layerIndex);
}
