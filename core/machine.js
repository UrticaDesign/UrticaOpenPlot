// core/machine.js
// Felles hjelp for tegnemaskinene (Kategori 13): skaler en bane slik at den fyller tegneområdet,
// og del én lang bane i flere pennelag over tid. DOM-fri.

/** Skalerer (uten forvrengning) og sentrerer polylinjer i b, med fill = andel av plassen. */
export function fitToBounds(polylines, b, fill = 0.96) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const pl of polylines)
    for (const [x, y] of pl) {
      if (x < x0) x0 = x;
      if (y < y0) y0 = y;
      if (x > x1) x1 = x;
      if (y > y1) y1 = y;
    }
  if (!Number.isFinite(x0)) return polylines;
  const k = Math.min((b.w * fill) / Math.max(1e-9, x1 - x0), (b.h * fill) / Math.max(1e-9, y1 - y0));
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const bx = b.x + b.w / 2;
  const by = b.y + b.h / 2;
  return polylines.map((pl) => pl.map(([x, y]) => [bx + (x - cx) * k, by + (y - cy) * k]));
}

/** Skalerer rundt et fast senter (0,0) slik at radius maxR fyller den korteste halvsiden. */
export function fitCentered(polylines, b, maxR, fill = 0.96) {
  const k = ((Math.min(b.w, b.h) / 2) * fill) / Math.max(1e-9, maxR);
  const bx = b.x + b.w / 2;
  const by = b.y + b.h / 2;
  return polylines.map((pl) => pl.map(([x, y]) => [bx + x * k, by + y * k]));
}

/** Deler en bane i n like lange tidsbiter (n pennelag). Bitene overlapper med ett punkt. */
export function splitIntoLayers(pl, n, name = 'Del') {
  n = Math.max(1, Math.round(n));
  if (n === 1) return [{ layerIndex: 0, name: `${name}`, polylines: [pl] }];
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = Math.floor((i * (pl.length - 1)) / n);
    const b = Math.floor(((i + 1) * (pl.length - 1)) / n);
    out.push({ layerIndex: i, name: `${name} ${i + 1}`, polylines: [pl.slice(a, b + 1)] });
  }
  return out;
}

export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;

/**
 * Klipper en lang bane så den starter og slutter på en linje den krysser, i stedet for å henge
 * løst ute i luften. Banen beholdes ellers som den er.
 */
export function trimToCrossings(pl) {
  const n = pl.length;
  if (n < 8) return pl;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pl) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
  const G = 160;
  const cs = Math.max(x1 - x0, y1 - y0, 1e-9) / G;
  const grid = new Map();
  const key = (i, j) => i * 100003 + j;
  for (let k = 0; k < n - 1; k++) {
    const [ax, ay] = pl[k], [bx, by] = pl[k + 1];
    const i0 = Math.floor((Math.min(ax, bx) - x0) / cs), i1 = Math.floor((Math.max(ax, bx) - x0) / cs);
    const j0 = Math.floor((Math.min(ay, by) - y0) / cs), j1 = Math.floor((Math.max(ay, by) - y0) / cs);
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        const kk = key(i, j);
        let arr = grid.get(kk);
        if (!arr) grid.set(kk, (arr = []));
        arr.push(k);
      }
  }
  // Første kryss langs segment k (t i 0..1), mot alle andre ikke-nabosegmenter
  const hit = (k) => {
    const [ax, ay] = pl[k], [bx, by] = pl[k + 1];
    const i0 = Math.floor((Math.min(ax, bx) - x0) / cs), i1 = Math.floor((Math.max(ax, bx) - x0) / cs);
    const j0 = Math.floor((Math.min(ay, by) - y0) / cs), j1 = Math.floor((Math.max(ay, by) - y0) / cs);
    let best = null;
    const seen = new Set();
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++)
        for (const m of grid.get(key(i, j)) || []) {
          if (Math.abs(m - k) < 2 || seen.has(m)) continue;
          seen.add(m);
          const [cx, cy] = pl[m], [dx, dy] = pl[m + 1];
          const rx = bx - ax, ry = by - ay, sx = dx - cx, sy = dy - cy;
          const den = rx * sy - ry * sx;
          if (Math.abs(den) < 1e-12) continue;
          const t = ((cx - ax) * sy - (cy - ay) * sx) / den;
          const u = ((cx - ax) * ry - (cy - ay) * rx) / den;
          if (t >= 0 && t <= 1 && u >= 0 && u <= 1 && (!best || t < best.t)) best = { t, p: [ax + rx * t, ay + ry * t] };
        }
    return best;
  };
  let start = 0, startPt = null;
  for (let k = 0; k < n / 2; k++) { const h = hit(k); if (h) { start = k; startPt = h.p; break; } }
  let end = n - 2, endPt = null;
  const rev = (k) => { const h = hit(k); return h ? { p: (() => { // siste kryss på segmentet (nærmest slutten)
    const [ax, ay] = pl[k], [bx, by] = pl[k + 1];
    let bestT = -1, bp = null;
    const seen = new Set();
    const i0 = Math.floor((Math.min(ax, bx) - x0) / cs), i1 = Math.floor((Math.max(ax, bx) - x0) / cs);
    const j0 = Math.floor((Math.min(ay, by) - y0) / cs), j1 = Math.floor((Math.max(ay, by) - y0) / cs);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const m of grid.get(key(i, j)) || []) {
      if (Math.abs(m - k) < 2 || seen.has(m)) continue; seen.add(m);
      const [cx, cy] = pl[m], [dx, dy] = pl[m + 1];
      const rx = bx - ax, ry = by - ay, sx = dx - cx, sy = dy - cy, den = rx * sy - ry * sx;
      if (Math.abs(den) < 1e-12) continue;
      const t = ((cx - ax) * sy - (cy - ay) * sx) / den, u = ((cx - ax) * ry - (cy - ay) * rx) / den;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1 && t > bestT) { bestT = t; bp = [ax + rx * t, ay + ry * t]; }
    }
    return bp; })() } : null; };
  for (let k = n - 2; k > start + 2; k--) { const h = rev(k); if (h) { end = k; endPt = h.p; break; } }
  if (!startPt && !endPt) return pl;
  const out = [];
  out.push(startPt || pl[0]);
  for (let k = start + 1; k <= end; k++) out.push(pl[k]);
  out.push(endPt || pl[n - 1]);
  return out.length >= 2 ? out : pl;
}

/** Største felles divisor av to hele tall. */
export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));

/** Hvor mange runder bordet må gå før tannhjulene står likt igjen. gears: [tenner på bordet, tenner på hjulet]. */
export function turnsToClose(gears) {
  return gears.reduce((n, [table, wheel]) => {
    const t = wheel / gcd(table, wheel);
    return (n * t) / gcd(n, t);
  }, 1);
}

/** Der sirklene om A (radius ra) og B (radius rb) møtes, på den siden der `side` er +1 eller −1. Null når de ikke når hverandre. */
export function joint(A, B, ra, rb, side = 1) {
  const [dx, dy] = [B[0] - A[0], B[1] - A[1]];
  const d = Math.hypot(dx, dy);
  if (!d || d > ra + rb || d < Math.abs(ra - rb)) return null;
  const a = (ra * ra - rb * rb + d * d) / (2 * d);
  const h = side * Math.sqrt(Math.max(0, ra * ra - a * a));
  return [A[0] + (a * dx - h * dy) / d, A[1] + (a * dy + h * dx) / d];
}

/** Dreier et punkt om origo. */
export const spin = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

/** En sirkel som lukket linje. */
export function ring(cx, cy, r, n = Math.max(24, Math.ceil(r * 5))) {
  return Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.cos((i / n) * TAU), cy + r * Math.sin((i / n) * TAU)]);
}

/** Beholder det av linjene som ligger inni en sirkel, og skjærer dem rent av i kanten. */
export function clipToCircle(polylines, cx, cy, r) {
  const out = [];
  const inside = ([x, y]) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
  const cut = (a, b) => {
    const [dx, dy, ex, ey] = [b[0] - a[0], b[1] - a[1], a[0] - cx, a[1] - cy];
    const [qa, qb, qc] = [dx * dx + dy * dy, 2 * (ex * dx + ey * dy), ex * ex + ey * ey - r * r];
    const root = Math.sqrt(Math.max(0, qb * qb - 4 * qa * qc));
    const t = [(-qb - root) / (2 * qa), (-qb + root) / (2 * qa)].find((v) => v >= 0 && v <= 1) ?? 0;
    return [a[0] + dx * t, a[1] + dy * t];
  };
  for (const pl of polylines) {
    let run = [];
    pl.forEach((q, i) => {
      const now = inside(q);
      if (i && now !== inside(pl[i - 1])) {
        run.push(cut(pl[i - 1], q));
        if (!now) {
          if (run.length > 1) out.push(run);
          run = [];
        }
      }
      if (now) run.push(q);
    });
    if (run.length > 1) out.push(run);
  }
  return out;
}

/** Legger figurer (én liste med linjer per figur) på hvert sitt lag, opptil `max` lag. */
export function onLayers(figures, separate, name, max = 6) {
  const layers = new Map();
  figures.forEach((lines, i) => {
    const k = separate ? i % max : 0;
    if (!layers.has(k)) layers.set(k, { layerIndex: k, name: separate && figures.length > 1 ? `${name} ${k + 1}` : name, polylines: [] });
    layers.get(k).polylines.push(...lines);
  });
  // En figur som er én eneste linje, skal ikke deles der den går over sitt eget spor
  return [...layers.values()].filter((l) => l.polylines.length).map((l) => (l.polylines.length === 1 ? { ...l, keepRetrace: true } : l));
}

/** Rader med like mange punkter, bakerst først: det som ligger lavere enn noe foran, skjules (y går nedover). */
export function hideBehind(rows) {
  const n = rows[0].length;
  const horizon = new Float64Array(n).fill(Infinity);
  const out = [];
  for (let k = rows.length - 1; k >= 0; k--) {
    let run = [];
    rows[k].forEach(([x, y], i) => {
      if (y < horizon[i] - 1e-6) {
        run.push([x, y]);
        horizon[i] = y;
      } else {
        if (run.length > 1) out.push(run);
        run = [];
      }
    });
    if (run.length > 1) out.push(run);
  }
  return out;
}
