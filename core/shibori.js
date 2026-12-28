// core/shibori.js
// Shibori: stoffet brettes, bindes, surres eller sys sammen før det farges, og fargen når ikke inn overalt. Her regnes det ut
// hvor mye farge hvert sted får: 0 = hvitt stoff, 1 = full farge. DOM-fri, 1 enhet = 1 mm.

const TAU = Math.PI * 2;
export const SHIBORI = ['itajime', 'arashi', 'kumo', 'kanoko', 'mokume', 'nui'];
export const FOLDS = ['triangle', 'square', 'corner'];
export const BLOCKS = ['none', 'square', 'circle', 'triangle', 'bar'];
export const SEAMS = ['waves', 'diamonds', 'circles'];

const clamp = (v) => Math.max(0, Math.min(1, v));
const soft = (v) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};

/** Formen stoffet brettes til, med midten i (0, 0): likesidet trekant, kvadrat eller et kvadrat brettet på skrå. */
export function foldShape(kind, size) {
  if (kind === 'square') return [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map((q) => q.map((v) => v * size));
  if (kind === 'corner') return [[-1 / 3, -1 / 3], [2 / 3, -1 / 3], [-1 / 3, 2 / 3]].map((q) => q.map((v) => v * size));
  const h = Math.sqrt(3) / 2;
  return [[-0.5, -h / 3], [0.5, -h / 3], [0, (2 * h) / 3]].map((q) => q.map((v) => v * size));
}

/**
 * Bretter et punkt på arket inn i formen, slik stoffet brettes fram og tilbake som et trekkspill: hver brett er et speil.
 * @returns {{x, y, edge, turns}}  edge: avstand til nærmeste brett. turns: hvor mange bretter punktet gikk gjennom
 */
export function foldIn(shape, x, y) {
  let turns = 0;
  for (let round = 0; round < 200; round++) {
    let edge = Infinity;
    let moved = false;
    for (let i = 0; i < shape.length; i++) {
      const [p, q] = [shape[i], shape[(i + 1) % shape.length]];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const [nx, ny] = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; // peker inn i formen
      const d = (x - p[0]) * nx + (y - p[1]) * ny;
      if (d < -1e-9) {
        x -= 2 * d * nx;
        y -= 2 * d * ny;
        turns++;
        moved = true;
      } else edge = Math.min(edge, d);
    }
    if (!moved) return { x, y, edge, turns };
  }
  return { x, y, edge: 0, turns };
}

/** Brettene som linjer over arket. */
export function creases(kind, size, b, mid) {
  const reach = Math.hypot(b.w, b.h) / 2 + size;
  const out = [];
  const lines = (deg, gap, start) => {
    const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
    const n = Math.ceil(reach / gap) + 1;
    for (let k = -n; k <= n; k++) {
      const o = start + k * gap;
      out.push([-reach, reach].map((u) => [mid[0] + u * c - o * s, mid[1] + u * s + o * c]));
    }
  };
  if (kind === 'triangle') {
    const h = (Math.sqrt(3) / 2) * size;
    for (const deg of [0, 60, -60]) lines(deg, h, deg ? h / 3 : -h / 3);
  } else {
    const at = kind === 'square' ? -size / 2 : -size / 3;
    lines(0, size, at);
    lines(90, size, kind === 'square' ? size / 2 : size / 3);
    if (kind === 'corner') {
      lines(-45, size * Math.SQRT2, size / 3 / Math.SQRT2);
      lines(45, size * Math.SQRT2, size / Math.SQRT2);
    }
  }
  return out;
}

const block = (kind, r) => {
  if (kind === 'circle') return (x, y) => Math.hypot(x, y) - r;
  if (kind === 'square') return (x, y) => Math.max(Math.abs(x), Math.abs(y)) - r * 0.86;
  if (kind === 'bar') return (x, y) => Math.abs(y) - r * 0.42;
  // Trekant med spissen opp
  return (x, y) => Math.max(-y - r * 0.5, Math.abs(x) * 0.866 + y * 0.5 - r * 0.5);
};

/**
 * Gir funksjonen farge(x, y) → 0–1.
 * @param {object} o  size: bretten, ringen eller avstanden mellom rekkene (mm). gap: avstanden mellom foldene (mm). bleed 0–1: hvor
 *   langt fargen trekker inn. blockSize 0–1. hand 0–1: ujevn hånd. dream 0–1: fantasi. mid: midten av mønsteret
 */
export function dyeing(kind, b, { size, gap, bleed = 0.4, fold = 'triangle', clampBy = 'circle', blockSize = 0.6, seam = 'waves', hand = 0.4, dream = 0, mid, rng, noise }) {
  const wob = (x, y, far, seed) => noise.simplex2(x / far + seed, y / far - seed);
  // Drømmestoff: hele mønsteret trekkes ut i buer
  const bend = (x, y) => (dream ? [x + dream * size * 0.8 * wob(x, y, size * 2.2, 40), y + dream * size * 0.8 * wob(x, y, size * 2.2, 80)] : [x, y]);
  // Små ujevnheter i kanten av fargen: tråden i stoffet, og hvor hardt det er klemt
  const seep = (x, y) => hand * (0.6 * wob(x, y, gap * 0.9 + 2, 3) + 0.4 * wob(x, y, 1.7, 9));

  // Foldene i surret og sydd stoff går ikke hele veien: noen deler seg, og noen slutter
  const forks = [];
  if (kind === 'arashi' || kind === 'mokume') {
    const reach = Math.hypot(b.w, b.h) / 2;
    const n = Math.min(90, Math.round((reach * reach * 4) / (gap * gap * 60) * (0.4 + hand * 1.2)));
    for (let i = 0; i < n; i++) forks.push({ x: mid[0] + rng.range(-reach, reach), y: mid[1] + rng.range(-reach, reach), s: i & 1 ? 1 : -1 });
  }
  const phase = (x, y) => forks.reduce((sum, f) => sum + (f.s * Math.atan2(y - f.y, x - f.x)) / TAU, 0);

  if (kind === 'itajime') {
    const shape = foldShape(fold, size);
    const inner = fold === 'square' ? size / 2 : fold === 'triangle' ? size / Math.sqrt(12) : size * 0.293;
    const press = clampBy === 'none' ? null : block(clampBy, inner * (0.25 + blockSize * 0.95));
    const depth = inner * (0.12 + bleed * 1.05);
    return (x0, y0) => {
      const [x, y] = bend(x0 - mid[0], y0 - mid[1]);
      const loose = hand * size * 0.035;
      const q = foldIn(shape, x + loose * wob(x, y, size * 0.8, 5), y + loose * wob(x, y, size * 0.8, 15));
      // Fargen kommer inn langs brettene. Innerst i bunken kommer det minst
      const reach = depth * (1 + 0.45 * hand * wob(x, y, size * 1.3, 25)) * (1 + 0.5 * seep(x, y));
      if (!press) return 1 - soft((q.edge - reach * 0.45) / (reach * 0.9));
      const d = press(q.x, q.y) + size * 0.03 * seep(x, y) + size * 0.03 * hand * wob(x, y, size * 1.2, 35);
      return clamp(0.12 + soft(d / (size * 0.15) + 0.45) * (0.62 + 0.38 * soft(1 - q.edge / (depth * 1.6 + 0.01))));
    };
  }
  if (kind === 'arashi') {
    const [c, s] = [Math.SQRT1_2, Math.SQRT1_2];
    return (x0, y0) => {
      const [x, y] = bend(x0 - mid[0], y0 - mid[1]);
      const [u, v] = [x * c + y * s, -x * s + y * c];
      const wave = Math.cos(TAU * (u / gap + phase(x0, y0) + 0.35 * hand * wob(u, v, gap * 6, 2)));
      // Lange, hvite striper som smalner av, og belter der tråden har strammet hardere
      const streak = noise.simplex2(u / (gap * 1.4), v / (gap * 9)) * 0.55 * (0.4 + hand);
      const belt = 0.35 * Math.cos((TAU * v) / size + 2 * wob(u, v, size, 7));
      return clamp(0.5 + 0.62 * wave + streak + belt + (bleed - 0.4) * 1.1);
    };
  }
  if (kind === 'mokume') return (x0, y0) => {
    const [x, y] = bend(x0 - mid[0], y0 - mid[1]);
    const slide = 0.9 * wob(x, y, size * 2.4, 12) + 0.25 * hand * wob(x, y, size * 0.8, 22);
    const wave = Math.cos(TAU * (x / gap + phase(x0, y0) + slide));
    // Mellom to rader med sting er stoffet løsere, og fargen trekker lenger inn
    const row = Math.cos((TAU * (y + hand * size * 0.12 * wob(x, y, size * 1.5, 32))) / size);
    return clamp(0.5 + 0.6 * wave - 0.42 * row + 0.25 * seep(x, y) + (bleed - 0.4) * 1.1);
  };
  if (kind === 'nui') {
    const wide = Math.min(size * 0.3, gap * 1.5);
    return (x0, y0) => {
      const [x, y] = bend(x0 - mid[0], y0 - mid[1]);
      let along;
      let off;
      if (seam === 'waves') {
        const [long, tall] = [size * 3.2, size * 0.62];
        const row = (y - tall * Math.sin((TAU * x) / long)) / size;
        off = (Math.abs(row - Math.round(row)) * size) / Math.hypot(1, ((TAU * tall) / long) * Math.cos((TAU * x) / long));
        along = x * 1.25 + Math.round(row) * 17.3;
      } else {
        // Ringer eller ruter utenpå hverandre i felt på 4 · 4 rekker
        const cell = size * 4;
        const [i, j] = [Math.round(x / cell), Math.round(y / cell)];
        const [u, v] = [x - i * cell, y - j * cell];
        const r = seam === 'circles' ? Math.hypot(u, v) : (Math.abs(u) + Math.abs(v)) * Math.SQRT1_2;
        const top = seam === 'circles' ? 2 : 2.9;
        const k = Math.max(0.5, Math.min(Math.floor(top) - 0.5, Math.round(r / size - 0.5) + 0.5));
        off = Math.abs(r - k * size);
        along = seam === 'circles' ? Math.atan2(v, u) * Math.round((k * size * TAU) / gap) * (gap / TAU) : (Math.abs(u) - Math.abs(v)) * Math.SQRT1_2;
      }
      // Tenner av hvitt på hver side av sømmen, og en tynn strek av farge i selve bretten
      const tooth = 0.5 + 0.5 * Math.cos(TAU * (along / gap) + 1.1 * hand * wob(x, y, gap * 3, 17));
      const reach = wide * (1.25 - bleed * 0.8) * (0.3 + 0.7 * tooth) * (1 + 0.35 * seep(x, y));
      const white = 1 - soft((off - reach) / (gap * 0.28) + 0.5);
      const line = 1 - soft(off / (gap * 0.16));
      return clamp(1 - white + white * line * 0.75 * (0.6 + tooth));
    };
  }
  // Bundne ringer: kumo er store, kanoko er små og nesten firkantede. Radene er forskjøvet
  const near = (x, y) => {
    let best = null;
    const j0 = Math.round(y / (size * 0.866));
    for (let j = j0 - 1; j <= j0 + 1; j++) {
      const slip = j & 1 ? 0.5 : 0;
      const i0 = Math.round(x / size - slip);
      for (let i = i0 - 1; i <= i0 + 1; i++) {
        const [r1, r2] = [noise.simplex2(i * 7.1, j * 3.3), noise.simplex2(i * 2.7 + 50, j * 9.1)];
        const [cx, cy] = [(i + slip + 0.08 * hand * r1) * size, (j * 0.866 + 0.08 * hand * r2) * size];
        const d = Math.hypot(x - cx, y - cy);
        if (!best || d < best.d) best = { d, u: x - cx, v: y - cy, own: r1, id: i * 13.7 + j * 5.9 };
      }
    }
    return best;
  };
  if (kind === 'kanoko') return (x0, y0) => {
    const q = near(...bend(x0 - mid[0], y0 - mid[1]));
    // Bundet på skrå i stoffet, så ruten står på hjørnet
    const [u, v] = [(q.u + q.v) * Math.SQRT1_2, (q.v - q.u) * Math.SQRT1_2];
    const r = ((Math.abs(u) ** 3.2 + Math.abs(v) ** 3.2) ** (1 / 3.2) / size) * (1 + 0.16 * seep(x0, y0) + 0.1 * hand * q.own);
    const edge = 0.44 - bleed * 0.16;
    return clamp(Math.max(soft((r - edge) / 0.07 + 0.5), 1 - soft((r - 0.1 - bleed * 0.05) / 0.06 + 0.5)));
  };
  // kumo
  const n = Math.max(7, Math.round((TAU * size * 0.3) / gap));
  return (x0, y0) => {
    const q = near(...bend(x0 - mid[0], y0 - mid[1]));
    const a = Math.atan2(q.v, q.u);
    const r = q.d;
    const pleat = Math.cos(n * a + q.id + 1.4 * hand * wob(q.u, q.v, size * 0.5, q.id));
    const outer = size * 0.47 * (0.9 + 0.07 * pleat + 0.08 * hand * wob(q.u, q.v, size * 0.4, q.id + 3));
    // Tråden surres i spiral fra midten og ut, og hver runde klemmer foldene sammen
    const turn = Math.cos(TAU * (r / (gap * 1.15) + a / TAU + 0.22 * pleat + 0.2 * hand * wob(q.u, q.v, size * 0.3, q.id + 9)));
    const inside = clamp(0.5 + 0.55 * (0.62 * turn + 0.75 * pleat * soft(r / (size * 0.2))) + (bleed - 0.55) * 0.9 + 0.2 * seep(x0, y0));
    return Math.max(inside, soft((r - outer) / (gap * 0.5) + 0.5));
  };
}
