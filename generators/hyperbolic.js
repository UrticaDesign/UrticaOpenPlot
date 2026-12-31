// generators/hyperbolic.js
// Hyperbolske fliser: like store fliser i et rom der det er plass til flere rundt hvert hjørne enn på et
// flatt ark. Tegnet i en sirkel blir de mindre og mindre mot kanten, uten noen gang å ta slutt.

import { apply, centralTile, compose, fixCorners, geodesic, hyperbolicTiles, modelMap, moveTo, turn } from '../core/hyperbolic.js';
import { EXTRA_FILLS, FILL_LABELS, patternFill } from '../core/fillEngine.js';
import { ownFiller } from '../core/ownFill.js';
import { polygonArea } from '../core/marchingSquares.js';
import { simplify } from '../core/polyline.js';
import { DEG, TAU } from '../core/machine.js';

const FILLS = ['none', ...EXTRA_FILLS, 'parallel', 'cross'];

export const meta = {
  id: 'hyperbolic',
  name: 'Hyperbolske fliser',
  category: 'Mønster og ornament',
  seedless: (p) => p.fillStyle === 'none',
  fileVariant: 'pattern',
  series: () => ['sides', [3, 4, 5, 6, 7, 8, 9, 10, 11, 12]],
  params: [
    { key: 'pattern', label: 'Mønster', type: 'select', options: ['tiles', 'triangles', 'nested', 'stars', 'dual'], labels: { tiles: 'Rene fliser', triangles: 'Speilede trekanter', nested: 'Fliser inni fliser', stars: 'Stjerner', dual: 'To nett oppå hverandre' }, default: 'nested' },
    { key: 'sides', label: 'Kanter på hver flis', type: 'range', min: 3, max: 12, step: 1, default: 7 },
    { key: 'corners', label: 'Fliser som møtes i hvert hjørne', type: 'range', min: 3, max: 12, step: 1, default: 3, help: 'Er tallet for lite til at flisene kan bøye seg utover, brukes det minste som går. Trekanter trenger for eksempel minst sju i hvert hjørne.' },
    { key: 'model', label: 'Tegnes i', type: 'select', options: ['disk', 'klein', 'half', 'band'], labels: { disk: 'Sirkel (Poincaré)', klein: 'Sirkel med rette kanter (Klein)', half: 'Halvplan (minst nederst)', band: 'Bånd' }, default: 'disk' },
    { key: 'center', label: 'I midten', type: 'select', options: ['tile', 'corner', 'edge'], labels: { tile: 'En flis', corner: 'Et hjørne', edge: 'En kant' }, default: 'tile' },
    { key: 'nestCount', label: 'Fliser inni hver flis', type: 'range', min: 1, max: 20, step: 1, default: 8, showIf: { pattern: 'nested' } },
    { key: 'nestTurnDeg', label: 'Vridning innover (°)', type: 'range', min: -180, max: 180, step: 1, default: 60, showIf: { pattern: 'nested' } },
    { key: 'starPct', label: 'Hvor dype stjernene er (%)', type: 'range', min: 5, max: 95, step: 1, default: 55, showIf: { pattern: 'stars' } },
    { key: 'minTileMm', label: 'Minste flis (fin ← → grov; mm)', type: 'range', min: 0.8, max: 20, step: 0.1, default: 3 },
    { key: 'shiftXPct', label: 'Gli sideveis i mønsteret (%)', type: 'range', min: -90, max: 90, step: 1, default: 0, help: 'Flytter flisene uten å flytte sirkelen. Flisene i midten glir ut mot kanten og blir mindre.' },
    { key: 'shiftYPct', label: 'Gli opp og ned i mønsteret (%)', type: 'range', min: -90, max: 90, step: 1, default: 0 },
    { key: 'turnDeg', label: 'Drei mønsteret (°)', type: 'range', min: -180, max: 180, step: 1, default: 0 },
    { key: 'showTiles', label: 'Tegn kantene på flisene', type: 'checkbox', default: true, showIf: { pattern: ['nested', 'stars', 'dual'] } },
    { key: 'edgeLine', label: 'Tegn kanten rundt', type: 'checkbox', default: true },
    { type: 'heading', label: 'Fyll' },
    { key: 'fillStyle', label: 'Fyll i annenhver flis', type: 'select', options: FILLS, labels: { none: 'Ingen', ...FILL_LABELS }, default: 'none' },
    { key: 'fillSpacingMm', label: 'Avstand i fyllet (mm)', type: 'range', min: 0.3, max: 6, step: 0.05, default: 1, showIf: { fillStyle: '!none' } },
    { key: 'fillAngleDeg', label: 'Vinkel i fyllet (°)', type: 'range', min: -180, max: 180, step: 1, default: 45, showIf: { fillStyle: '!none' } },
    { key: 'layerMode', label: 'Lag', type: 'select', options: ['single', 'separate'], labels: { single: 'Ett lag', separate: 'Fliser, mønster og fyll hver for seg' }, default: 'separate' },
  ],
};

export function generate(ctx) {
  const { boundsMm: b, params: p, rng, noise } = ctx;
  const own = ownFiller(ctx);
  const P = Math.max(3, Math.round(p.sides));
  const Q = fixCorners(P, p.corners);
  const { corner, edge } = centralTile(P, Q);
  const { at, R } = modelMap(p.model, b);

  // Den første flisen: dreid, flyttet så ønsket punkt er i midten, og så glidd sidelengs
  const pole = (r, t) => [r * Math.cos(t), r * Math.sin(t)];
  const up = -Math.PI / 2;
  let start = turn(up);
  if (p.center === 'corner') start = compose(moveTo(pole(-corner, up + Math.PI / P)), start);
  if (p.center === 'edge') start = compose(moveTo(pole(-edge, up)), start);
  start = compose(turn(p.turnDeg * DEG), start);
  const glide = [(p.shiftXPct ?? 0) / 100, (p.shiftYPct ?? 0) / 100];
  const far = Math.hypot(...glide);
  if (far > 0) start = compose(moveTo(glide.map((v) => (far > 0.92 ? (v / far) * 0.92 : v))), start);

  const tiles = hyperbolicTiles(P, Q, { start, at, minMm: Math.max(0.5, p.minTileMm), window: b });

  const separate = p.layerMode === 'separate';
  const lines = [];
  const inner = separate ? [] : lines;
  const fills = separate ? [] : lines;
  const straight = p.model === 'klein';
  /** Veien mellom to punkter på arket, med så mange punkter som buen trenger. */
  const path = (z, w) => {
    if (straight) return [at(z), at(w)];
    const [A, B] = [at(z), at(w)];
    const n = Math.max(4, Math.min(64, Math.ceil(Math.hypot(A[0] - B[0], A[1] - B[1]) / 0.8)));
    return simplify(geodesic(z, w, n).map(at), 0.01);
  };
  const seen = new Set();
  /** Kanten to fliser deler, tegnes én gang. */
  const shared = (to, z, w) => {
    const pl = path(z, w);
    const [A, B] = [pl[0], pl[pl.length - 1]];
    const key = `${Math.round((A[0] + B[0]) * 40)},${Math.round((A[1] + B[1]) * 40)},${Math.round(Math.hypot(A[0] - B[0], A[1] - B[1]) * 20)}`;
    if (seen.has(key)) return;
    seen.add(key);
    to.push(pl);
  };
  const ring = (points) => {
    const out = [];
    points.forEach((z, k) => out.push(...path(z, points[(k + 1) % points.length]).slice(0, -1)));
    return [...out, out[0]];
  };
  const layerOf = separate ? 2 : 0;
  const fillName = separate ? 'Fyll' : 'Fliser';
  const paint = (points) => {
    const r = ring(points);
    if (Math.abs(polygonArea(r)) < p.fillSpacingMm ** 2) return;
    const angle = p.fillAngleDeg * DEG;
    own.fill({ to: fills, layer: layerOf, name: fillName, rings: [r], pattern: p.fillStyle, spacing: p.fillSpacingMm, angle, draw: () => patternFill(r, p.fillStyle, p.fillSpacingMm, angle, rng, noise) });
  };
  const filled = p.fillStyle && p.fillStyle !== 'none';

  const local = Array.from({ length: P }, (_, k) => ({ corner: pole(corner, (TAU * (k + 0.5)) / P), mid: pole(edge, (TAU * k) / P) }));
  const nest = Math.max(1, Math.round(p.nestCount));
  for (const t of tiles) {
    const C = local.map((l) => apply(t.m, l.corner));
    const M = local.map((l) => apply(t.m, l.mid));
    const O = apply(t.m, [0, 0]);
    if (p.showTiles || p.pattern === 'tiles' || p.pattern === 'triangles') C.forEach((c, k) => shared(lines, C[(k + P - 1) % P], c));
    if (p.pattern === 'triangles') {
      // Speillinjene deler flisen i 2p trekanter, og annenhver er speilbildet av naboen
      C.forEach((c, k) => {
        inner.push([...path(c, O)], [...path(O, M[k])]);
        if (filled) paint([O, M[k], c]);
      });
      continue;
    }
    if (p.pattern === 'dual') M.forEach((m) => inner.push(path(O, m)));
    if (p.pattern === 'nested') {
      // I de små flisene er det ikke plass til like mange
      const [u, v] = [at(C[0]), at(O)];
      const room = Math.min(nest, Math.floor(Math.hypot(u[0] - v[0], u[1] - v[1]) / 0.9));
      // Hver ny flis får plass inne i den forrige, også når den er vridd. Med rette kanter (Klein) er det enkel regning
      const toKlein = (r) => (2 * r) / (1 + r * r);
      const toDisk = (k) => k / (1 + Math.sqrt(1 - k * k));
      const step = (p.nestTurnDeg * DEG) / nest;
      const inCorner = Math.abs(step) % (TAU / P);
      const fits = Math.cos(Math.PI / P) / Math.cos(Math.PI / P - inCorner);
      let k0 = toKlein(corner);
      for (let j = 1; j <= room; j++) {
        k0 = Math.min(toKlein(Math.tanh(Math.atanh(corner) * (1 - j / (room + 1)))), k0 * fits);
        const r = toDisk(k0);
        inner.push(ring(local.map((_, k) => apply(t.m, pole(r, (TAU * (k + 0.5)) / P + step * j)))));
      }
    }
    let field = C;
    if (p.pattern === 'stars') {
      const r = Math.tanh(Math.atanh(corner) * (1 - p.starPct / 100));
      field = local.flatMap((_, k) => [M[k], apply(t.m, pole(r, (TAU * (k + 0.5)) / P))]);
      const outline = ring(field);
      inner.push(outline);
    }
    // Møtes et partall fliser i hvert hjørne, går det opp med to farger. Ellers følger fyllet ringene utover
    if (filled && t.even) paint(field);
  }

  if (p.edgeLine) {
    if (p.model === 'half') lines.push([[b.x, b.y + b.h], [b.x + b.w, b.y + b.h]]);
    else if (p.model === 'band') {
      const r = Math.min(b.w, b.h) / 2;
      const tall = b.h > b.w;
      for (const s of [-r, r]) lines.push(tall ? [[b.x + b.w / 2 + s, b.y], [b.x + b.w / 2 + s, b.y + b.h]] : [[b.x, b.y + b.h / 2 + s], [b.x + b.w, b.y + b.h / 2 + s]]);
    } else {
      const n = 240;
      lines.push(Array.from({ length: n + 1 }, (_, k) => [b.x + b.w / 2 + R * Math.cos((TAU * k) / n), b.y + b.h / 2 + R * Math.sin((TAU * k) / n)]));
    }
  }
  const out = [{ layerIndex: 0, name: 'Fliser', polylines: lines }];
  if (separate) out.push({ layerIndex: 1, name: 'Mønster', polylines: inner }, { layerIndex: 2, name: 'Fyll', polylines: fills });
  return out.filter((l) => l.polylines.length).concat(own.guides);
}
