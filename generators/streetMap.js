// generators/streetMap.js
// By- og gatekart (Kategori 10 #1): veinett, vann, jernbane og bygninger fra OpenStreetMap,
// fordelt på pennelag etter type. Store veier kan tegnes med dobbel strek.

import { append } from '../core/polyline.js';
import { landPattern, landSymbol } from '../core/landPattern.js';

export const meta = {
  id: 'streetMap',
  name: 'By- og gatekart (OSM)',
  category: 'Kart (Skandinavia)',
  usesMap: true,
  needs: ['osm'],
  usesBuildings: (p) => !!p.includeBuildings,
  params: [
    { key: 'includeMotorways', label: 'Motorveier og hovedveier', type: 'checkbox', default: true },
    { key: 'includePrimaryRoads', label: 'Riksveier og fylkesveier', type: 'checkbox', default: true },
    { key: 'includeResidential', label: 'Boliggater og grusveier', type: 'checkbox', default: true },
    { key: 'includeFootpaths', label: 'Stier og gangveier', type: 'checkbox', default: false },
    { key: 'includeRailways', label: 'Jernbane og trikk', type: 'checkbox', default: true },
    { key: 'includeWater', label: 'Vann, elver og kyst', type: 'checkbox', default: true },
    { key: 'includeBuildings', label: 'Bygninger', type: 'checkbox', default: false },
    { key: 'includeNature', label: 'Natur med karttegn (skog, hei, myr, eng, strand)', type: 'checkbox', default: false, help: 'Små tegn viser hva som vokser der: trær, lyng, siv og gress. Best på øyer og i natur; i byer blir det mange streker.' },
    { key: 'natureSpacingMm', label: 'Avstand mellom karttegnene (mm)', type: 'range', min: 2, max: 12, step: 0.1, default: 4.5, showIf: { includeNature: true } },
    { key: 'natureSizeMm', label: 'Størrelse på karttegnene (mm)', type: 'range', min: 0.6, max: 5, step: 0.1, default: 1.8, showIf: { includeNature: true } },
    { key: 'natureOutline', label: 'Tegn kanten av naturflatene', type: 'checkbox', default: false, showIf: { includeNature: true } },
    { key: 'includeDetails', label: 'Brygger, moloer, hekker og enkelttrær', type: 'checkbox', default: true },
    { key: 'includeProtected', label: 'Verneområder (fra fil eller OSM)', type: 'checkbox', default: true },
    { key: 'includeOther', label: 'Andre linjer og flater fra opplastet fil', type: 'checkbox', default: true, help: 'For eksempel turstier eller grenser du har eksportert som GeoJSON fra QGIS.' },
    { key: 'includePoints', label: 'Punkter fra fil (for eksempel artsfunn)', type: 'checkbox', default: true },
    { key: 'pointMarker', label: 'Merke for punkter', type: 'select', options: ['circle', 'cross', 'dot', 'square'], labels: { circle: 'Liten sirkel', cross: 'Kryss', dot: 'Fylt prikk (liten spiral)', square: 'Lite kvadrat' }, default: 'circle', showIf: { includePoints: true } },
    { key: 'pointSizeMm', label: 'Størrelse på punktmerket (mm)', type: 'range', min: 0.4, max: 6, step: 0.1, default: 1.5, showIf: { includePoints: true } },
    { key: 'doubleStrokeMajorRoads', label: 'Dobbel strek for store veier', type: 'checkbox', default: false },
    { key: 'roadWidthMm', label: 'Bredde på doble veier (mm)', type: 'range', min: 0.4, max: 3, step: 0.05, default: 0.9, showIf: { doubleStrokeMajorRoads: true } },
    { key: 'layerAssignment', label: 'Lag', type: 'select', options: ['by-type', 'single-layer'], labels: { 'by-type': 'Etter type (egen penn per type)', 'single-layer': 'Alt på ett lag' }, default: 'by-type' },
  ],
};

/** Parallell forskyvning av en polylinje (enkel, med gjennomsnittlig normal i hjørnene). */
export function offsetPolyline(pl, d) {
  const n = pl.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = pl[Math.max(0, i - 1)];
    const c = pl[Math.min(n - 1, i + 1)];
    let tx = c[0] - a[0];
    let ty = c[1] - a[1];
    const l = Math.hypot(tx, ty) || 1;
    tx /= l;
    ty /= l;
    // Begrens forlengelsen i skarpe hjørner
    let k = 1;
    if (i > 0 && i < n - 1) {
      const ux = pl[i][0] - a[0];
      const uy = pl[i][1] - a[1];
      const ul = Math.hypot(ux, uy) || 1;
      const cos = (ux / ul) * tx + (uy / ul) * ty;
      k = 1 / Math.max(0.5, cos);
    }
    out.push([pl[i][0] - ty * d * k, pl[i][1] + tx * d * k]);
  }
  return out;
}

export function generate({ params: p, mapData: map, boundsMm: b }) {
  if (!map?.ways?.length && !map?.points?.length) return [];
  const groups = [
    { on: p.includeMotorways, kinds: ['motorway'], name: 'Hovedveier', idx: 0, major: true },
    { on: p.includePrimaryRoads, kinds: ['primary'], name: 'Riksveier', idx: 0, major: true },
    { on: p.includeResidential, kinds: ['residential', 'track'], name: 'Gater', idx: 1 },
    { on: p.includeFootpaths, kinds: ['path'], name: 'Stier', idx: 1 },
    { on: p.includeWater, kinds: ['water', 'waterway', 'coastline'], name: 'Vann', idx: 2, color: '#1c7ed6' },
    { on: p.includeRailways, kinds: ['railway'], name: 'Jernbane', idx: 3 },
    { on: p.includeBuildings, kinds: ['building'], name: 'Bygninger', idx: 3 },
    { on: p.includeDetails !== false, kinds: ['pier', 'hedge'], name: 'Brygger og hekker', idx: 3 },
    { on: p.includeNature && p.natureOutline, kinds: ['nature', 'park'], name: 'Natur', idx: 4 },
    { on: p.includeProtected !== false, kinds: ['protected'], name: 'Verneområder', idx: 4 },
    { on: p.includeOther !== false, kinds: ['other'], name: 'Data fra fil', idx: 4 },
  ];
  const names = ['Hovedveier', 'Gater og stier', 'Vann', 'Jernbane og bygninger', 'Natur, verneområder og data', 'Punkter'];
  const colors = ['#000000', '#000000', '#1c7ed6', '#000000', '#2b8a3e', '#d6336c'];
  const byIdx = new Map();
  for (const g of groups) {
    if (!g.on) continue;
    let lines = map.project(g.kinds);
    if (g.major && p.doubleStrokeMajorRoads) lines = lines.flatMap((pl) => [offsetPolyline(pl, p.roadWidthMm / 2), offsetPolyline(pl, -p.roadWidthMm / 2)]);
    const idx = p.layerAssignment === 'single-layer' ? 0 : g.idx;
    if (!byIdx.has(idx)) byIdx.set(idx, []);
    append(byIdx.get(idx), lines);
  }
  // Natur: små karttegn inne i flatene, og enkelttrær der kartdataene har dem
  const nature = [];
  if (p.includeNature && map.projectCover)
    for (const cover of ['forest', 'park', 'scrub', 'heath', 'marsh', 'meadow', 'sand', 'rock']) {
      const rings = map.projectCover(cover);
      if (rings.length) append(nature, landPattern(rings, cover, b, p.natureSpacingMm ?? 4.5, p.natureSizeMm ?? 1.8));
    }
  if (p.includeDetails !== false && map.projectTrees) for (const [x, y] of map.projectTrees()) nature.push(...landSymbol('park', x, y, 1.4));
  if (nature.length) {
    const idx = p.layerAssignment === 'single-layer' ? 0 : 4;
    if (!byIdx.has(idx)) byIdx.set(idx, []);
    append(byIdx.get(idx), nature);
  }
  // Punkter (artsfunn, kulturminner …) som små merker på eget lag
  if (p.includePoints !== false && map.projectPoints) {
    const pts = map.projectPoints();
    if (pts.length) {
      const idx = p.layerAssignment === 'single-layer' ? 0 : 5;
      if (!byIdx.has(idx)) byIdx.set(idx, []);
      append(byIdx.get(idx), pts.flatMap(([x, y]) => pointMarker(p.pointMarker || 'circle', x, y, (p.pointSizeMm ?? 1.5) / 2)));
    }
  }
  if (!byIdx.size) return [];
  return [...byIdx.entries()].map(([idx, polylines]) => ({
    layerIndex: idx,
    color: p.layerAssignment === 'single-layer' ? '#000000' : colors[idx],
    name: p.layerAssignment === 'single-layer' ? 'Kart' : names[idx],
    polylines,
  }));
}

/** Lite merke for ett punkt på kartet. */
export function pointMarker(kind, x, y, r) {
  if (kind === 'cross') return [[[x - r, y - r], [x + r, y + r]], [[x - r, y + r], [x + r, y - r]]];
  if (kind === 'square') return [[[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r], [x - r, y - r]]];
  const n = 20;
  if (kind === 'dot') {
    // Spiral som fyller prikken, og en hel sirkel ytterst, i ett strøk
    const turns = Math.max(1, Math.round(r / 0.25));
    const pts = [];
    for (let i = 0; i <= turns * n; i++) {
      const t = i / (turns * n);
      const a = t * turns * Math.PI * 2;
      pts.push([x + r * t * Math.cos(a), y + r * t * Math.sin(a)]);
    }
    for (let i = 1; i <= n; i++) pts.push([x + r * Math.cos((i / n) * Math.PI * 2), y + r * Math.sin((i / n) * Math.PI * 2)]);
    return [pts];
  }
  return [Array.from({ length: n + 1 }, (_, i) => [x + r * Math.cos((i / n) * Math.PI * 2), y + r * Math.sin((i / n) * Math.PI * 2)])];
}
