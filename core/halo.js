// core/halo.js
// Luft rundt et lag i lagstabelen («Halo»): linjene i lagene under klippes bort nær strekene i laget, så for
// eksempel en tekst står rent oppå et mønster. Av som standard. DOM-fritt, 1 enhet = 1 mm.

export const HALO_MM = [0, 0.5, 1, 1.5, 2, 3, 5, 8];

/** Luften fra et lagret oppsett: et trygt tall fra 0 til 20 mm. */
export const haloOf = (v) => (Number.isFinite(+v) ? Math.max(0, Math.min(20, +v)) : 0);

/**
 * Lager en test som sier om et punkt ligger nærmere enn mm fra strekene.
 * Små lommer som er helt omringet, for eksempel inne i en o, regnes også med, så ingen stumper blir stående der.
 */
export function haloTest(polylines, mm) {
  const size = Math.max(1, mm);
  const grid = new Map();
  const key = (c, r) => c * 100003 + r;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const pl of polylines) for (let i = 0; i < pl.length; i++) {
    const a = pl[i], q = pl[Math.min(i + 1, pl.length - 1)];
    if (i === pl.length - 1 && pl.length > 1) break;
    x0 = Math.min(x0, a[0], q[0]); x1 = Math.max(x1, a[0], q[0]); y0 = Math.min(y0, a[1], q[1]); y1 = Math.max(y1, a[1], q[1]);
    // Streken legges i alle rutene den går gjennom, én bit om gangen
    const n = Math.max(1, Math.ceil(Math.hypot(q[0] - a[0], q[1] - a[1]) / size));
    for (let k = 0; k < n; k++) {
      const s = [a[0] + ((q[0] - a[0]) * k) / n, a[1] + ((q[1] - a[1]) * k) / n, a[0] + ((q[0] - a[0]) * (k + 1)) / n, a[1] + ((q[1] - a[1]) * (k + 1)) / n];
      for (let c = Math.floor((Math.min(s[0], s[2]) - mm) / size); c <= Math.floor((Math.max(s[0], s[2]) + mm) / size); c++)
        for (let r = Math.floor((Math.min(s[1], s[3]) - mm) / size); r <= Math.floor((Math.max(s[1], s[3]) + mm) / size); r++) {
          const at = key(c, r);
          if (!grid.has(at)) grid.set(at, []);
          grid.get(at).push(s);
        }
    }
  }
  if (!(x0 <= x1)) return () => false;
  const near = (x, y) => {
    for (const [ax, ay, bx, by] of grid.get(key(Math.floor(x / size), Math.floor(y / size))) ?? []) {
      const dx = bx - ax, dy = by - ay;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      const u = x - ax - dx * t, v = y - ay - dy * t;
      if (u * u + v * v < mm * mm) return true;
    }
    return false;
  };
  // Lommene: ruter som ikke kan nås fra utsiden uten å gå gjennom luften
  const pad = mm * 2 + 1;
  const w = x1 - x0 + 2 * pad, h = y1 - y0 + 2 * pad;
  const cell = Math.max(0.35, Math.min(1, mm * 0.6), Math.sqrt((w * h) / 600000));
  const cols = Math.ceil(w / cell) + 1, rows = Math.ceil(h / cell) + 1;
  const map = new Uint8Array(cols * rows); // 1 = luft, 2 = nådd, 3 = lomme
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (near(x0 - pad + c * cell, y0 - pad + r * cell)) map[r * cols + c] = 1;
  const flood = (from) => {
    const todo = [from];
    map[from] = 2;
    for (let i = 0; i < todo.length; i++) {
      const k = todo[i], c = k % cols;
      for (const [n, ok] of [[k - 1, c > 0], [k + 1, c < cols - 1], [k - cols, k >= cols], [k + cols, k < (rows - 1) * cols]]) if (ok && !map[n]) { map[n] = 2; todo.push(n); }
    }
    return todo;
  };
  flood(0);
  const small = (mm * 5) ** 2 / (cell * cell);
  for (let k = 0; k < map.length; k++) if (!map[k]) {
    const found = flood(k);
    if (found.length < small) for (const q of found) map[q] = 3;
  }
  return (x, y) => {
    if (x < x0 - mm || x > x1 + mm || y < y0 - mm || y > y1 + mm) return false;
    return near(x, y) || map[Math.round((y - y0 + pad) / cell) * cols + Math.round((x - x0 + pad) / cell)] === 3;
  };
}

/** Bitene av linjene som ligger utenfor luften. Linjer som ikke røres, er de samme som før. */
export function cutAway(polylines, blocked, mm) {
  const step = Math.min(0.5, Math.max(0.15, mm / 3));
  const out = [];
  for (const pl of polylines) {
    if (pl.length < 2) {
      if (!pl.length || !blocked(pl[0][0], pl[0][1])) out.push(pl);
      continue;
    }
    const parts = [];
    let now = null, cut = false;
    let was = blocked(pl[0][0], pl[0][1]);
    if (was) cut = true;
    else now = [pl[0]];
    for (let i = 1; i < pl.length; i++) {
      const a = pl[i - 1], q = pl[i];
      const n = Math.max(1, Math.ceil(Math.hypot(q[0] - a[0], q[1] - a[1]) / step));
      const at = (t) => [a[0] + (q[0] - a[0]) * t, a[1] + (q[1] - a[1]) * t];
      for (let k = 1; k <= n; k++) {
        const [x, y] = k === n ? q : at(k / n);
        const is = blocked(x, y);
        if (is !== was) {
          cut = true;
          // Nøyaktig hvor linjen går inn i luften eller ut av den
          let lo = (k - 1) / n, hi = k / n;
          for (let j = 0; j < 8; j++) {
            const mid = (lo + hi) / 2;
            if (blocked(...at(mid)) === was) lo = mid;
            else hi = mid;
          }
          const edge = at(is ? lo : hi);
          if (is) {
            now.push(edge);
            parts.push(now);
            now = null;
          } else now = [edge];
          was = is;
        }
      }
      if (now) now.push(q);
    }
    if (now) parts.push(now);
    if (!cut) {
      out.push(pl);
      continue;
    }
    // En lukket linje som begynner utenfor luften, henger fortsatt sammen over startpunktet
    const first = pl[0], last = pl[pl.length - 1];
    if (parts.length > 1 && parts[0][0] === first && parts[parts.length - 1].at(-1) === last && Math.hypot(first[0] - last[0], first[1] - last[1]) < 1e-6) parts[0] = [...parts.pop(), ...parts[0].slice(1)];
    for (const q of parts) {
      let len = 0;
      for (let i = 1; i < q.length; i++) len += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]);
      if (len >= Math.max(0.6, mm)) out.push(q); // stumper kortere enn dette ser bare ut som flekker
    }
  }
  return out;
}

/**
 * Klipper lagene under hvert lag med luft.
 * @param {object[]} layers lagene fra rørledningen, merket med stackIndex
 * @param {number[]} halos luften i mm for hver plass i lagstabelen
 * @param {(layer: object) => boolean} loose lag uten plass i stabelen som skal regnes som nederst
 */
export function applyHalo(layers, halos, loose = () => false) {
  if (!halos.some((mm, k) => mm > 0 && k > 0)) return layers;
  let out = layers;
  halos.forEach((mm, k) => {
    if (!(mm > 0) || k === 0) return;
    const top = out.filter((l) => l.stackIndex === k && !l.screenOnly && !l.guide).flatMap((l) => l.polylines);
    if (!top.length) return;
    const blocked = haloTest(top, mm);
    const under = (l) => !l.screenOnly && !l.guide && (l.stackIndex === undefined ? loose(l) : l.stackIndex < k);
    out = out.map((l) => (under(l) ? { ...l, polylines: cutAway(l.polylines, blocked, mm) } : l));
  });
  return out;
}
