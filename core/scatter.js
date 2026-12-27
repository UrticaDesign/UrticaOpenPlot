// core/scatter.js
// Legger ulike figurer utover en flate uten at de berører hverandre. DOM-fri.

/**
 * things: [{ pts: [[x, y, r], …], size }] rundt (0, 0) i størrelse 1. Gir { x, y, k, turn, flip } for hver, eller null når det ikke er plass.
 * De største legges først. avoid: { x, y, w, h } der ingenting skal ligge. gap: minste avstand (mm). lean: største dreining (radianer).
 */
export function scatter(b, things, { rng, gap = 3, lean = 0.1, flips = true, tries = 260, avoid = null }) {
  const taken = [];
  const out = things.map(() => null);
  const cell = 12;
  const grid = new Map();
  const near = (x, y, r) => {
    for (let j = Math.floor((y - r - cell) / cell); j <= (y + r + cell) / cell; j++) for (let i = Math.floor((x - r - cell) / cell); i <= (x + r + cell) / cell; i++) {
      for (const q of grid.get(`${i},${j}`) ?? []) if ((q[0] - x) ** 2 + (q[1] - y) ** 2 < (q[2] + r + gap) ** 2) return true;
    }
    return false;
  };
  const order = things.map((t, i) => [t.size, i]).sort((a, c) => c[0] - a[0]);
  for (const [, i] of order) {
    let best = null;
    let k = things[i].size;
    for (let t = 0; t < tries && !best; t++) {
      if (t && t % (tries / 4) < 1) k *= 0.84;
      const turn = rng.range(-lean, lean);
      const flip = flips && rng.random() < 0.5;
      const [c, s] = [Math.cos(turn) * k, Math.sin(turn) * k];
      const own = things[i].pts.map(([u, v, r]) => [(flip ? -u : u) * c - v * s, (flip ? -u : u) * s + v * c, r * k]);
      const lo = own.reduce((m, [x, y, r]) => [Math.max(m[0], r - x), Math.max(m[1], r - y), Math.max(m[2], x + r), Math.max(m[3], y + r)], [0, 0, 0, 0]);
      if (lo[0] + lo[2] > b.w || lo[1] + lo[3] > b.h) continue;
      const x = b.x + lo[0] + rng.random() * (b.w - lo[0] - lo[2]);
      const y = b.y + lo[1] + rng.random() * (b.h - lo[1] - lo[3]);
      if (avoid && x + lo[2] > avoid.x - gap && x - lo[0] < avoid.x + avoid.w + gap && y + lo[3] > avoid.y - gap && y - lo[1] < avoid.y + avoid.h + gap) continue;
      if (own.some(([p, q, r]) => near(x + p, y + q, r))) continue;
      best = { x, y, k, turn, flip };
      for (const [p, q, r] of own) {
        const key = `${Math.floor((x + p) / cell)},${Math.floor((y + q) / cell)}`;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push([x + p, y + q, r]);
      }
    }
    if (best) taken.push((out[i] = best));
  }
  return out;
}
