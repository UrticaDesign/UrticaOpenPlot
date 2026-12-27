// core/meetEnds.js
// Lar løse strekender møte noe: en ende som stopper like ved en annen ende eller en annen strek, forlenges helt bort
// til den. Da blir det ingen små glipper der konturer hører sammen. DOM-fri.

const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/**
 * @param lines  polylinjene som skal få endene sine lukket
 * @param reach  lengste glippe som lukkes (samme enhet som punktene)
 * @param also   andre streker endene kan møte, som omrisset. De endres ikke
 * @param tight  så nær regnes som at strekene allerede møtes
 * @param mode   'nearest': rett til nærmeste ende eller strek. 'direction': enden forlenges i sin egen retning til den treffer noe
 * @returns {{ lines, loose, met, free }} de nye linjene, antall ender som fortsatt er løse, antall som ble forlenget, og for hver
 *   linje om den ikke møter noe i noen av endene
 */
export function meetEnds(lines, reach, also = [], tight = reach * 0.02, mode = 'nearest') {
  const all = [...lines, ...also];
  const cell = reach;
  const grid = new Map();
  const key = (x, y) => `${Math.floor(x / cell)},${Math.floor(y / cell)}`;
  // Hvert linjestykke legges i rutene det går gjennom
  all.forEach((l, n) => {
    for (let i = 1; i < l.length; i++) {
      const steps = Math.max(1, Math.ceil(far(l[i - 1], l[i]) / (cell * 0.5)));
      for (let s = 0; s <= steps; s++) {
        const k = key(l[i - 1][0] + ((l[i][0] - l[i - 1][0]) * s) / steps, l[i - 1][1] + ((l[i][1] - l[i - 1][1]) * s) / steps);
        if (!grid.has(k)) grid.set(k, new Set());
        grid.get(k).add(n * 100000 + i);
      }
    }
  });
  const nearest = (p, own, end) => {
    let best = null;
    const [cx, cy] = [Math.floor(p[0] / cell), Math.floor(p[1] / cell)];
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const id of grid.get(`${cx + dx},${cy + dy}`) ?? []) {
      const [n, i] = [Math.floor(id / 100000), id % 100000];
      const l = all[n];
      // Streken selv teller bare et stykke unna enden, så den ikke møter seg selv der den står
      if (n === own && (end === 0 ? i < 6 : i > l.length - 6)) continue;
      const [a, b] = [l[i - 1], l[i]];
      const len2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1e-12;
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / len2));
      const q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const d = far(p, q);
      if (d <= reach && (!best || d < best.d)) best = { d, q, n, at: i - 1 + t };
    }
    return best;
  };
  // I strekens retning: det letes langs en rett linje ut fra enden
  const ahead = (l, n, end) => {
    const p = end ? l.at(-1) : l[0];
    const here = nearest(p, n, end);
    if (here && here.d <= tight) return here;
    let from = p;
    for (let i = 1; i < l.length && far(from, p) < reach * 0.6; i++) from = end ? l[l.length - 1 - i] : l[i];
    const len = far(from, p) || 1;
    const d = [(p[0] - from[0]) / len, (p[1] - from[1]) / len];
    const step = reach / 24;
    for (let t = step; t <= reach; t += step) {
      const hit = nearest([p[0] + d[0] * t, p[1] + d[1] * t], n, end);
      if (hit && hit.d <= step * 0.75) return { ...hit, d: t };
    }
    return null;
  };
  const done = new Set();
  let [loose, met] = [0, 0];
  const out = lines.map((l) => l.slice());
  const free = lines.map(() => false);
  lines.forEach((l, n) => {
    if (l.length < 2 || far(l[0], l.at(-1)) <= tight) return;
    let alone = 0;
    for (const end of [0, 1]) {
      if (done.has(`${n}:${end}`)) continue;
      const p = end ? l.at(-1) : l[0];
      const hit = mode === 'direction' ? ahead(l, n, end) : nearest(p, n, end);
      if (!hit) {
        loose++;
        alone++;
        continue;
      }
      if (hit.d <= tight) continue;
      met++;
      if (end) out[n].push(hit.q);
      else out[n].unshift(hit.q);
      // Møter den en annen ende, er den enden også ferdig
      const other = all[hit.n];
      if (hit.n < lines.length) {
        if (far(hit.q, other[0]) <= tight) done.add(`${hit.n}:0`);
        if (far(hit.q, other.at(-1)) <= tight) done.add(`${hit.n}:1`);
      }
    }
    free[n] = alone === 2;
  });
  return { lines: out, loose, met, free };
}
