// core/landPattern.js
// Små karttegn for natur (trær, lyng, siv, gress, sand, stein), spredt jevnt inne i flatene fra kartdataene.
// Tegnene er egne, forenklede former av dem som er vanlige på topografiske kart. DOM-fri.

const arc = (cx, cy, r, a0, a1, n = 7) => Array.from({ length: n + 1 }, (_, i) => {
  const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
});

/** Ett tegn med størrelse s (mm) rundt (x, y). k er et løpenummer som veksler mellom varianter. */
export function landSymbol(cover, x, y, s, k = 0) {
  switch (cover) {
    case 'forest': // løvtre og bartre om hverandre
      return k % 3 === 2
        ? [[[x - s * 0.32, y + s * 0.3], [x, y - s * 0.55], [x + s * 0.32, y + s * 0.3], [x - s * 0.32, y + s * 0.3]], [[x, y + s * 0.3], [x, y + s * 0.55]]]
        : [[[x, y + s * 0.55], ...arc(x, y - s * 0.12, s * 0.36, 90, 450, 12)]];
    case 'park':
      return [arc(x, y, s * 0.28, 0, 360, 10)];
    case 'scrub':
      return [arc(x, y, s * 0.3, 180, 360, 6)];
    case 'heath': // lyngtust
      return [[[x - s * 0.32, y - s * 0.22], [x, y + s * 0.25], [x + s * 0.32, y - s * 0.22]], [[x, y + s * 0.25], [x, y - s * 0.35]]];
    case 'marsh': // siv over en vannlinje
      return [[[x - s * 0.5, y + s * 0.2], [x + s * 0.5, y + s * 0.2]], [[x - s * 0.2, y + s * 0.05], [x - s * 0.26, y - s * 0.3]], [[x, y + s * 0.05], [x, y - s * 0.42]], [[x + s * 0.2, y + s * 0.05], [x + s * 0.26, y - s * 0.3]]];
    case 'meadow': // to gresstrå
      return [[[x - s * 0.18, y - s * 0.25], [x, y + s * 0.2], [x + s * 0.18, y - s * 0.25]]];
    case 'sand':
      return [arc(x, y, Math.max(0.12, s * 0.07), 0, 360, 6)];
    case 'rock':
      return [[[x - s * 0.3, y + s * 0.2], [x - s * 0.05, y - s * 0.28], [x + s * 0.3, y + s * 0.2]]];
    default:
      return [];
  }
}

/** Fast «tilfeldig» tall 0–1 for en rute, så tegnene står stille når kartet endres litt. */
function hash(i, j) {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * Tegn spredt i flatene. rings: lukkede polylinjer i mm (hull er egne ringer). bounds: arkets tegneområde.
 * spacing: avstand mellom tegnene, size: størrelsen på dem (mm). keep(x, y): bare tegn der svaret er sant.
 */
export function landPattern(rings, cover, bounds, spacing, size, keep = null) {
  const out = [];
  const gap = cover === 'sand' ? spacing * 0.5 : cover === 'park' ? spacing * 1.4 : spacing;
  const stepY = gap * 0.8;
  const j0 = Math.floor(bounds.y / stepY), j1 = Math.ceil((bounds.y + bounds.h) / stepY);
  // Kantene sorteres i rader, så store kart med mange flater går raskt
  const rows = new Map();
  const jitter = (i, j, q) => (hash(i * 2 + q, j) - 0.5) * gap * 0.45;
  const edges = [];
  for (const r of rings) for (let i = 1; i < r.length; i++) if (r[i][1] !== r[i - 1][1]) edges.push([r[i - 1], r[i]]);
  for (const e of edges) {
    const lo = Math.floor((Math.min(e[0][1], e[1][1]) - gap) / stepY), hi = Math.ceil((Math.max(e[0][1], e[1][1]) + gap) / stepY);
    for (let j = Math.max(j0, lo); j <= Math.min(j1, hi); j++) (rows.get(j) || rows.set(j, []).get(j)).push(e);
  }
  const m = size * 0.6;
  for (const [j, list] of [...rows].sort((a, b) => a[0] - b[0])) {
    let xa = Infinity, xb = -Infinity;
    for (const [a, b] of list) {
      xa = Math.min(xa, a[0], b[0]);
      xb = Math.max(xb, a[0], b[0]);
    }
    const i0 = Math.floor(Math.max(bounds.x, xa) / gap), i1 = Math.ceil(Math.min(bounds.x + bounds.w, xb) / gap);
    for (let i = i0; i <= i1; i++) {
      const x = (i + (j % 2 ? 0.5 : 0)) * gap + jitter(i, j, 0), y = j * stepY + jitter(i, j, 1);
      if (x < bounds.x + m || x > bounds.x + bounds.w - m || y < bounds.y + m || y > bounds.y + bounds.h - m) continue;
      let inside = false;
      for (const [a, b] of list) if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
      if (inside && (!keep || keep(x, y))) out.push(...landSymbol(cover, x, y, size, Math.floor(hash(i, j + 7919) * 9)));
    }
  }
  return out;
}

/**
 * Parallelle streker inne i mange ringer på én gang (partall/oddetall, så hull blir åpne). Kantene legges
 * i kurver per strek, så tusenvis av hus og flater går raskt.
 */
export function hatchRings(rings, angleDeg, spacing) {
  const a = (angleDeg * Math.PI) / 180, dx = Math.cos(a), dy = Math.sin(a);
  const rows = new Map();
  for (const r of rings)
    for (let i = 1; i < r.length; i++) {
      let u0 = r[i - 1][0] * dx + r[i - 1][1] * dy, v0 = (r[i - 1][1] * dx - r[i - 1][0] * dy) / spacing;
      let u1 = r[i][0] * dx + r[i][1] * dy, v1 = (r[i][1] * dx - r[i][0] * dy) / spacing;
      if (v0 === v1) continue;
      if (v0 > v1) [u0, v0, u1, v1] = [u1, v1, u0, v0];
      for (let k = Math.ceil(v0); k < v1; k++) (rows.get(k) || rows.set(k, []).get(k)).push(u0 + ((u1 - u0) * (k - v0)) / (v1 - v0));
    }
  const out = [];
  for (const [k, us] of [...rows].sort((p, q) => p[0] - q[0])) {
    us.sort((p, q) => p - q);
    const v = k * spacing;
    const at = (u) => [u * dx - v * dy, u * dy + v * dx];
    const segs = [];
    for (let i = 0; i + 1 < us.length; i += 2) if (us[i + 1] - us[i] > 0.05) segs.push([at(us[i]), at(us[i + 1])]);
    if (k % 2) segs.reverse().forEach((s) => s.reverse());
    out.push(...segs);
  }
  return out;
}
