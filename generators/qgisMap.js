// generators/qgisMap.js
// Kart fra QGIS: hvert lag i den opplastede filen (GeoPackage, GeoJSON, Shapefile) blir et pennelag med samme
// navn og farge som i QGIS. Grenser som to flater deler, tegnes bare én gang.

import { pointMarker } from './streetMap.js';
import { simplify } from '../core/polyline.js';
import { textPolylines } from '../core/strokeFont.js';

export const meta = {
  id: 'qgisMap',
  name: 'Kart fra QGIS',
  category: 'Kart (Skandinavia)',
  usesMap: true,
  needs: ['gis'],
  maxLayers: 11,
  params: [
    { key: 'layerColors', label: 'Farger på lagene', type: 'select', options: ['file', 'spread', 'black'], labels: { file: 'Som i QGIS', spread: 'Ulik farge på hvert lag', black: 'Alt svart' }, default: 'file', help: 'QGIS sender med fargen når stilen er lagret i GeoPackage-filen (Lagegenskaper → Stil → Lagre stil). Lag uten farge i filen får hver sin.' },
    { key: 'oneLayer', label: 'Alt på ett pennelag', type: 'checkbox', default: false },
    { key: 'sharedOnce', label: 'Tegn felles grenser én gang', type: 'checkbox', default: true, help: 'Naboflater deler grense. Uten dette går pennen to ganger over den. Slå av hvis flatene skal fylles med «Fyll og skravering».' },
    { key: 'showPoints', label: 'Punkter', type: 'checkbox', default: true },
    { key: 'pointMarker', label: 'Merke for punkter', type: 'select', options: ['circle', 'cross', 'dot', 'square'], labels: { circle: 'Liten sirkel', cross: 'Kryss', dot: 'Fylt prikk (liten spiral)', square: 'Lite kvadrat' }, default: 'circle', showIf: { showPoints: true } },
    { key: 'pointSizeMm', label: 'Størrelse på punktmerket (mm)', type: 'range', min: 0.4, max: 6, step: 0.1, default: 1.5, showIf: { showPoints: true } },
    { key: 'pointNames', label: 'Skriv navnet ved punktene', type: 'checkbox', default: false, showIf: { showPoints: true } },
    { key: 'nameSizeMm', label: 'Tekststørrelse på navnene (mm)', type: 'range', min: 1, max: 8, step: 0.1, default: 2, showIf: { pointNames: true } },
    { key: 'sourceText', label: 'Kilde for kartdataene (skrives nederst på kartet)', type: 'text', default: '', help: 'De fleste åpne kartdata krever at kilden navngis, for eksempel «© Kartverket» eller «Klimadatastyrelsen».' },
  ],
};

const SPREAD = ['#1c7ed6', '#d6336c', '#2b8a3e', '#e8590c', '#6741d9', '#0b7285', '#a61e4d', '#5c940d', '#862e9c', '#343a40', '#c92a2a'];

/** Svart penn. Helt svart (#000000) betyr «standardfargen til laget» i resten av programmet. */
const BLACK = '#111111';

/** Deler linjene der et stykke allerede er tegnet, så en grense mellom to flater bare kommer én gang. */
export function drawSharedOnce(lines) {
  const seen = new Set();
  const key = (p) => `${p[0].toFixed(7)},${p[1].toFixed(7)}`;
  const out = [];
  for (const line of lines) {
    let cur = [line[0]];
    const parts = [];
    let kb = key(line[0]);
    for (let i = 1; i < line.length; i++) {
      const ka = kb;
      kb = key(line[i]);
      if (ka === kb) continue;
      const id = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
      if (seen.has(id)) {
        if (cur.length > 1) parts.push(cur);
        cur = [line[i]];
      } else {
        seen.add(id);
        cur.push(line[i]);
      }
    }
    if (cur.length > 1) parts.push(cur);
    // En ring som ble delt, henger fortsatt sammen der den startet
    const a = parts[0];
    const z = parts[parts.length - 1];
    if (parts.length > 1 && key(a[0]) === key(z[z.length - 1])) {
      parts[0] = z.concat(a.slice(1));
      parts.pop();
    }
    for (const part of parts) out.push(part);
  }
  return out;
}

export function generate({ params: p, mapData: map, boundsMm: b }) {
  const file = map?.layers || [];
  // Pynt fra et tidligere kart (tittel, ramme) tegnes på nytt av programmet, og skal ikke komme dobbelt
  let layers = file.filter((l) => l.role !== 'pynt');
  if (layers.some((l) => l.role === 'tegning')) layers = layers.filter((l) => l.role !== 'kartdata');
  const inside = ([x, y]) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
  const out = [];
  // Lag uten farge i filen får en farge ingen av de andre har
  const free = SPREAD.filter((c) => p.layerColors === 'spread' || !layers.some((l) => l.color === c));
  let next = 0;
  let usesOsm = false;
  layers.forEach((l) => {
    let lines = l.ways.map((w) => w.coords);
    if (p.sharedOnce !== false && l.role !== 'tegning') lines = drawSharedOnce(lines);
    const polylines = [];
    for (const c of lines) {
      const pl = c.map(([lat, lon]) => map.view.project(lat, lon));
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const [x, y] of pl) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      if (x1 < b.x || x0 > b.x + b.w || y1 < b.y || y0 > b.y + b.h) continue;
      const s = map.simplifyMm > 0 && l.role !== 'tegning' ? simplify(pl, map.simplifyMm) : pl;
      if (s.length >= 2) polylines.push(s);
    }
    if (p.showPoints !== false) {
      const r = (p.pointSizeMm ?? 1.5) / 2;
      for (const [lat, lon, name] of l.points) {
        const [x, y] = map.view.project(lat, lon);
        if (!inside([x, y])) continue;
        polylines.push(...pointMarker(p.pointMarker || 'circle', x, y, r));
        if (p.pointNames && name) {
          const size = p.nameSizeMm ?? 2;
          polylines.push(...textPolylines(String(name).slice(0, 60).toUpperCase(), x + r + size * 0.4, y + size * 0.35, size));
        }
      }
    }
    if (!polylines.length) return;
    const own = p.layerColors !== 'spread' && l.color;
    const color = p.layerColors === 'black' || own === '#000000' ? BLACK : own || free[next++ % free.length];
    out.push({ name: l.name, color, polylines });
    if (l.osm) usesOsm = true;
  });
  if (p.sourceText?.trim()) {
    const lines = textPolylines(p.sourceText.trim().replace(/\s+/g, ' ').replace(/©/g, '(C)').toUpperCase(), b.x + 1, b.y + b.h - 1.2, 1.8);
    if (out.length) out[out.length - 1].polylines = out[out.length - 1].polylines.concat(lines);
  }
  if (!out.length) return [];
  // Data fra OpenStreetMap krediteres under kartet; oppslaget i ways sier fra om det
  if (usesOsm) void map.ways;
  if (p.oneLayer) return [{ layerIndex: 0, name: 'Kart', color: out[0].color, polylines: out.flatMap((l) => l.polylines) }];
  // Flere lag enn det er plass til: resten samles i det siste
  const max = meta.maxLayers;
  const kept = out.slice(0, max);
  for (const l of out.slice(max)) kept[max - 1].polylines = kept[max - 1].polylines.concat(l.polylines);
  return kept.map((l, i) => ({ ...l, layerIndex: i }));
}
