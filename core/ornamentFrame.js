// core/ornamentFrame.js
// Rammer med border rundt et rektangel: perler, meander, løpende bølger, blader og tvunnet snor. DOM-fri.

const TAU = Math.PI * 2;
export const BORDERS = ['line', 'beads', 'meander', 'scroll', 'leaves', 'twist'];
const box = (b, d) => [[b.x - d, b.y - d], [b.x + b.w + d, b.y - d], [b.x + b.w + d, b.y + b.h + d], [b.x - d, b.y + b.h + d], [b.x - d, b.y - d]];
export const grown = (b, d) => ({ x: b.x - d, y: b.y - d, w: b.w + 2 * d, h: b.h + 2 * d });

/** Tegner en border av bredden w utenpå rektangelet b. */
export function ornamentFrame(b, w, kind) {
  const out = [box(b, 0), box(b, w)];
  if (kind === 'line') return [...out, box(b, w * 0.5)];
  const c = grown(b, w / 2);
  // Midten av bordet langs hver side, i et helt antall gjentagelser mellom hjørnene
  const sides = [[c.x, c.y, 1, 0, c.w], [c.x + c.w, c.y, 0, 1, c.h], [c.x + c.w, c.y + c.h, -1, 0, c.w], [c.x, c.y + c.h, 0, -1, c.h]];
  const each = (step, draw) => {
    for (const [x, y, dx, dy, l] of sides) {
      const free = l - w;
      if (free < step * 0.6) continue;
      const n = Math.max(1, Math.round(free / step));
      const s = free / n;
      for (let i = 0; i < n; i++) {
        const u0 = w / 2 + i * s;
        out.push(...draw(s, i, n).map((pl) => pl.map(([u, v]) => [x + dx * (u0 + u) - dy * v, y + dy * (u0 + u) + dx * v])));
      }
    }
  };
  const ring = (r, u = 0, v = 0, n = 18) => Array.from({ length: n + 1 }, (_, i) => [u + Math.cos((i / n) * TAU) * r, v + Math.sin((i / n) * TAU) * r]);
  const h = w * 0.36;
  if (kind === 'beads') each(w * 0.8, (s) => [ring(w * 0.27, s / 2)]);
  else if (kind === 'meander') each(w * 1.05, (s) => [[[0, h], [0, -h], [s * 0.78, -h], [s * 0.78, h * 0.45], [s * 0.36, h * 0.45], [s * 0.36, -h * 0.2], [s * 0.57, -h * 0.2]], [[0, h], [s, h]]]);
  else if (kind === 'scroll') each(w * 1.15, (s) => [Array.from({ length: 34 }, (_, i) => {
    const t = i / 33;
    if (t < 0.45) { const q = t / 0.45; return [q * s * 0.62, h - 2 * h * (q * q * (3 - 2 * q))]; }
    const a = -Math.PI / 2 + ((t - 0.45) / 0.55) * TAU * 1.15;
    const r = h * (1 - ((t - 0.45) / 0.55) * 0.72);
    return [s * 0.62 + Math.cos(a) * r, Math.sin(a) * r];
  }), [[0, h], [s, h]]]);
  else if (kind === 'leaves') each(w * 0.9, (s, i) => {
    const k = i % 2 ? 1 : -1;
    const side = (q) => Array.from({ length: 9 }, (_, j) => { const t = j / 8; return [s * (0.1 + 0.85 * t), k * (h * 0.95 * t + q * h * 0.5 * Math.sin(Math.PI * t))]; });
    return [[[0, 0], [s, 0]], [...side(1), ...side(-1).reverse()]];
  });
  else if (kind === 'twist') each(w * 0.55, (s) => [Array.from({ length: 9 }, (_, j) => { const t = j / 8; return [s * (t * 1.5 - 0.25), h * 1.2 * Math.sin((t - 0.5) * Math.PI)]; })]);
  if (kind !== 'twist') for (const [x, y] of box(c, 0).slice(0, 4)) out.push(ring(w * 0.3, x, y), ring(w * 0.13, x, y, 12));
  return out;
}

/** Rammer utenpå hverandre fra b og ut til kanten av arket. */
export function framesOut(b, sheet, w, from = 0) {
  const out = [];
  const room = Math.min(b.x - sheet.x, b.y - sheet.y, sheet.x + sheet.w - b.x - b.w, sheet.y + sheet.h - b.y - b.h);
  let d = Math.min(1.5, w * 0.2);
  for (let k = 0; d + w < Math.max(room, 0) + 0.01 && k < 30; k++) {
    out.push(...ornamentFrame(grown(b, d), w, BORDERS[1 + ((k + from) % (BORDERS.length - 1))]));
    d += w * 1.2;
  }
  return out;
}
