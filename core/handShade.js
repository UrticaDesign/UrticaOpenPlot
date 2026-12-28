// core/handShade.js
// Skygge med ekte pennestrøk (core/handHatch.js), flate for flate. Ett slag strøk, eller to slag sammen. DOM-fri.

import { HAND_STYLES, handDots, handHatch } from './handHatch.js';
import { createRng } from './prng.js';

const DEG = Math.PI / 180;

// Mørkere flater får et lag til på skrå over det første, slik fig. 10 hos Maginnis viser det
const PASSES = [[0, 1], [30, 1.1], [-34, 1.2], [62, 1.3], [14, 1.3]];
const CROSS = [[0, 1], [74, 1.05], [36, 1.25], [-38, 1.25], [18, 1.3]];

/**
 * Ett slag strøk på én flate. dark(x, y): hvor mørkt det er (0 til 1), eller -1 utenfor.
 * o: { box, face(x, y), spacingMm, style: en av HAND_STYLES eller 'dots', angle (radianer), levels, seed, variant (andre
 *      strøk på samme flate), lengthPct, uneven, twicePct (hvor mange strøk som får to drag), tone (hvor mørk hele flaten er), whole: se handHatch }
 */
export function shadeFace(dark, { box, face, spacingMm: spacing, style: key, angle, levels = 3, seed = 1, variant = 1, lengthPct = 100, uneven = 1, twicePct = 0, tone = 0.5, ragged = 1, whole = false }) {
  const rng = createRng(seed + (variant - 1) * 104729);
  const mirror = variant > 1 && rng.random() < 0.5 ? -1 : 1;
  if (key === 'dots') return handDots((x, y) => Math.max(0, (dark(x, y) - 0.12) / 0.88) ** 1.3, { box, spacingMm: spacing * 0.82, rng, uneven });
  const style = HAND_STYLES[key] ?? HAND_STYLES.hand;
  const length = (lengthPct * (style.lengthPct ?? 100)) / 100;
  const rough = uneven * (style.uneven ?? 1);
  const twice = Math.min(100, twicePct + (style.twicePct ?? 0));
  const passes = style.cross ? CROSS : PASSES;
  const again = createRng(4027 + seed + variant); // egen rekke, så trykket ikke endrer hvor strøkene står
  const sp = spacing * (1.2 - 0.35 * tone);
  const out = [];
  const add = (pl) => {
    out.push(pl);
    // Et drag til over det samme strøket, litt ved siden av, gir mørkere strek slik mer trykk gjør
    if (twice > 0 && again.random() * 100 < twice) {
      const [dx, dy, ex, ey] = Array.from({ length: 4 }, () => (again.random() - 0.5) * 0.36);
      const n = pl.length - 1;
      out.push(pl.map(([x, y], i) => [x + dx + ((ex - dx) * i) / n, y + dy + ((ey - dy) * i) / n]).reverse());
    }
  };
  const cells = style.patches && patchwork(box, (spacing * style.len * length) / 100, rng);
  for (let L = 0; L < levels; L++) {
    const [turn, wider] = passes[L % passes.length];
    // Kryssede strøk går begge veier alt i den lyseste skyggen
    const from = (style.cross ? Math.max(1, L) : L + 1) / (levels + 1);
    const inside = (x, y) => dark(x, y) >= from;
    const set = style.sets[Math.floor(style.sets.length === 4 ? rng.random() * 3 + (L ? 1 : 0) : rng.random() * style.sets.length)];
    const o = { spacingMm: sp * wider * (style.wider ?? 1), angle: angle + turn * DEG, set, joined: style.joined, rng, face, len: style.len, lengthPct: length, uneven: rough, mirror, ragged, whole };
    if (!cells) {
      for (const pl of handHatch(inside, { ...o, box })) add(pl);
      continue;
    }
    const lit = new Set(); // bare flekkene som har skygge
    for (let y = box.y + 0.2; y < box.y + box.h; y += 0.4) for (let x = box.x + 0.2; x < box.x + box.w; x += 0.4) if (inside(x, y)) lit.add(cells.at(x, y));
    for (const c of lit) for (const pl of handHatch((x, y) => inside(x, y) && cells.at(x, y) === c, { ...o, box: c.box, angle: angle + (turn + c.turn) * DEG, face: (x, y) => face(x, y) && cells.near(x, y, c) })) add(pl);
  }
  return out;
}

/**
 * Skygge på alle flatene i en lysbuffer med id. angleOf(id, grader) er strøkenes retning i en flate.
 * h: { levels, spacingMm, angleDeg, variant, style, lengthPct, uneven, twicePct,
 *      mix: 'none', 'dark' (h.second der det er mørkest), 'over' (h.second oppå) eller 'faces' (annenhver flate),
 *      mixAt: hvor mørkt det er der de to møtes, second: { style, spacingMm, angleDeg, lengthPct, uneven, twicePct } }
 * @returns {{ first: Array, second: Array }} strøkene av hvert slag
 */
export function handShade(buf, h, angleOf) {
  const { W, H, cell, x0, y0, id, shade } = buf;
  const boxes = new Map();
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const g = id[j * W + i];
    if (g < 0) continue;
    const q = boxes.get(g);
    const d = 1 - shade[j * W + i];
    if (!q) boxes.set(g, { i0: i, i1: i, j0: j, j1: j, n: 1, dark: d });
    else {
      q.i0 = Math.min(q.i0, i);
      q.i1 = Math.max(q.i1, i);
      q.j1 = j;
      q.n++;
      q.dark += d;
    }
  }
  const at = (x, y) => {
    const [i, j] = [Math.floor((x - x0) / cell), Math.floor((y - y0) / cell)];
    return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i;
  };
  const levels = Math.max(1, Math.round(h.levels ?? 3));
  const mix = h.second ? h.mix : 'none';
  const split = h.mixAt ?? 0.5;
  const first = [];
  const second = [];
  let nr = 0;
  for (const [g, q] of boxes) {
    const area = q.n * cell * cell;
    const box = { x: x0 + q.i0 * cell, y: y0 + q.j0 * cell, w: (q.i1 - q.i0 + 1) * cell, h: (q.j1 - q.j0 + 1) * cell };
    const face = (x, y) => {
      const k = at(x, y);
      return k >= 0 && id[k] === g;
    };
    const dark = (x, y) => {
      const k = at(x, y);
      return k >= 0 && id[k] === g ? 1 - shade[k] : -1;
    };
    const draw = (part, tone, to, seed) => {
      const spacingMm = Math.max(0.2, part.spacingMm ?? 1);
      if (area < spacingMm * spacingMm * 2) return;
      for (const pl of shadeFace(tone, { ...part, box, face, spacingMm, angle: angleOf(g, part.angleDeg ?? 45), levels: part.levels ?? levels, variant: h.variant, tone: q.dark / q.n, ragged: mix === 'dark' ? 0.4 : 1, seed: seed + q.i0 * 31 + q.j0 * 7919 + Math.round(spacingMm * 100) })) to.push(pl);
    };
    // Lyse flater uten skygge telles ikke med, så de som har skygge, veksler
    const other = mix === 'faces' && q.dark / q.n >= 1 / (levels + 1) && nr++ % 2 === 1;
    if (!other) draw(h, mix === 'dark' ? (x, y) => ((d) => (d < split ? d : -1))(dark(x, y)) : dark, first, 1009);
    if (mix === 'dark') draw(h.second, (x, y) => ((d) => (d >= split ? d : -1))(dark(x, y)), second, 5003);
    else if (other) draw(h.second, dark, second, 5003);
    // Oppå hverandre: ett lag av det andre slaget, i all skyggen
    else if (mix === 'over') draw({ ...h.second, levels: 1 }, (x, y) => (dark(x, y) >= 1 / (levels + 1) ? Math.max(0.5, dark(x, y)) : -1), second, 5003);
  }
  return { first, second };
}

/** Flekker på rundt size mm. Hver har sin egen retning, og strøkene kan gå litt inn i nabo-flekken. */
function patchwork(box, size, rng) {
  const [nx, ny] = [Math.ceil(box.w / size) + 2, Math.ceil(box.h / size) + 2];
  const list = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const [x, y] = [box.x + (i - 0.5 + (rng.random() - 0.5) * 0.7) * size, box.y + (j - 0.5 + (rng.random() - 0.5) * 0.7) * size];
    list.push({ x, y, turn: ((i * 67 + j * 41) % 150) - 75 + rng.random() * 20, box: { x: x - size * 1.2, y: y - size * 1.2, w: size * 2.4, h: size * 2.4 } });
  }
  const memo = new Map();
  const best = (x, y) => {
    const key = Math.floor((x - box.x + size) * 4) * 65536 + Math.floor((y - box.y + size) * 4);
    if (!memo.has(key)) memo.set(key, find(x, y));
    return memo.get(key);
  };
  const find = (x, y) => {
    const [i0, j0] = [Math.floor((x - box.x) / size + 0.5), Math.floor((y - box.y) / size + 0.5)];
    let c = null;
    let d = Infinity;
    for (let j = Math.max(0, j0 - 1); j <= Math.min(ny - 1, j0 + 2); j++) for (let i = Math.max(0, i0 - 1); i <= Math.min(nx - 1, i0 + 2); i++) {
      const p = list[j * nx + i];
      const e = Math.hypot(p.x - x, p.y - y);
      if (e < d) [c, d] = [p, e];
    }
    return [c, d];
  };
  return { at: (x, y) => best(x, y)[0], near: (x, y, c) => Math.hypot(c.x - x, c.y - y) < best(x, y)[1] + size * 0.12 };
}
