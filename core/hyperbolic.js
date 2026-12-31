// core/hyperbolic.js
// Det hyperbolske planet: fliser {p, q} (p kanter, q fliser i hvert hjørne) i Poincarés sirkel, og
// overføringene til halvplan, bånd og Kleins sirkel. Punkter er [x, y] i enhetssirkelen. DOM-fri.

const mul = ([a, b], [c, d]) => [a * c - b * d, a * d + b * c];
const conj = ([a, b]) => [a, -b];
const add = ([a, b], [c, d]) => [a + c, b + d];
const div = (u, [c, d]) => {
  const n = c * c + d * d || 1e-300;
  return [(u[0] * c + u[1] * d) / n, (u[1] * c - u[0] * d) / n];
};
const cis = (t) => [Math.cos(t), Math.sin(t)];

// Bevegelsene i planet: z → (a z + b) / (b̄ z + ā), med |a|² − |b|² = 1
export const apply = ([a, b], z) => div(add(mul(a, z), b), add(mul(conj(b), z), conj(a)));
export const compose = ([a, b], [c, d]) => {
  const e = add(mul(a, c), mul(b, conj(d)));
  const f = add(mul(a, d), mul(b, conj(c)));
  const n = Math.sqrt(Math.max(1e-300, e[0] * e[0] + e[1] * e[1] - f[0] * f[0] - f[1] * f[1]));
  return [[e[0] / n, e[1] / n], [f[0] / n, f[1] / n]];
};
/** Flytter midten til punktet c. */
export const moveTo = (c) => {
  const n = Math.sqrt(Math.max(1e-12, 1 - c[0] * c[0] - c[1] * c[1]));
  return [[1 / n, 0], [c[0] / n, c[1] / n]];
};
export const turn = (t) => [cis(t / 2), [0, 0]];
const inverse = ([a, b]) => [conj(a), [-b[0], -b[1]]];

/** Punktene på den korteste veien (en bue) mellom to punkter, n + 1 stykker. */
export function geodesic(z, w, n) {
  const m = moveTo(z);
  const u = apply(inverse(m), w);
  const r = Math.min(1 - 1e-15, Math.hypot(u[0], u[1]));
  if (r < 1e-12) return [z, w];
  const d = Math.atanh(r);
  const out = [z];
  for (let k = 1; k < n; k++) {
    const s = Math.tanh((d * k) / n) / r;
    out.push(apply(m, [u[0] * s, u[1] * s]));
  }
  out.push(w);
  return out;
}

/** Finnes flisene {p, q}? De må ha for mange fliser i hvert hjørne til å ligge flatt. */
export const isHyperbolic = (p, q) => (p - 2) * (q - 2) > 4;
/** Nærmeste tillatte antall fliser i hvert hjørne. */
export function fixCorners(p, q) {
  let k = Math.max(3, Math.round(q));
  while (!isHyperbolic(p, k)) k++;
  return k;
}

/** Flisen i midten: avstanden (i sirkelen) til hjørnene og til midten av kantene. */
export function centralTile(p, q) {
  const A = Math.PI / p;
  const B = Math.PI / q;
  const corner = Math.sqrt(Math.cos(A + B) / Math.cos(A - B));
  // Rettvinklet trekant: cosh(kant) = cos(B) / sin(A)
  const edge = Math.tanh(Math.acosh(Math.cos(B) / Math.sin(A)) / 2);
  return { corner, edge };
}

/**
 * Overføringene fra Poincarés sirkel til tegningen. Alle gir [x, y] med y ned, i mm.
 *   disk: sirkelen, klein: sirkel med rette kanter, half: halvplanet (kanten nederst), band: et bånd langs den lengste siden
 */
export function modelMap(model, b) {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const R = Math.min(b.w, b.h) / 2;
  if (model === 'klein') return { R, at: ([x, y]) => { const s = 2 / (1 + x * x + y * y); return [cx + R * x * s, cy + R * y * s]; } };
  if (model === 'half') {
    // Midten av sirkelen havner midt på arket, og kanten blir den rette linjen nederst
    const s = b.h * 0.45;
    return { at: (z) => { const [u, v] = div([1 - z[1], z[0]], [1 + z[1], -z[0]]); return [cx + s * v, b.y + b.h - s * u]; } };
  }
  if (model === 'band') {
    const tall = b.h > b.w;
    const s = R / (Math.PI / 2);
    return {
      at: (z) => {
        const [u, v] = div([1 + z[0], z[1]], [1 - z[0], -z[1]]);
        const along = s * Math.log(Math.max(1e-300, Math.hypot(u, v)));
        const across = s * Math.atan2(v, u);
        return tall ? [cx + across, cy + along] : [cx + along, cy + across];
      },
    };
  }
  return { R, at: ([x, y]) => [cx + R * x, cy + R * y] };
}

/**
 * Flisene som er større enn minMm og ligger på arket, regnet utover fra flisen i midten.
 * start: bevegelsen som legger den første flisen på plass. Gir [{ m, ring, even }]: bevegelsen,
 * hvor mange fliser den ligger fra midten, og om det er et partall.
 */
export function hyperbolicTiles(p, q, { start = turn(0), at, minMm, window: b, max = 20000 }) {
  const { corner, edge } = centralTile(p, q);
  // Halv omdreining rundt midten av en kant: flisen havner på naboens plass
  const steps = [];
  for (let k = 0; k < p; k++) {
    const m = moveTo(cis((2 * Math.PI * k) / p).map((v) => v * edge));
    steps.push(compose(compose(m, turn(Math.PI)), inverse(m)));
  }
  const corners = Array.from({ length: p }, (_, k) => cis((2 * Math.PI * (k + 0.5)) / p).map((v) => v * corner));
  const seen = new Set();
  const key = ([x, y]) => `${Math.round(x * 1e6 + 0.137)},${Math.round(y * 1e6 + 0.137)}`;
  const visible = (m) => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const c of corners) {
      const [x, y] = at(apply(m, c));
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    return Math.max(x1 - x0, y1 - y0) >= minMm && x1 >= b.x && x0 <= b.x + b.w && y1 >= b.y && y0 <= b.y + b.h;
  };
  const first = { m: start, ring: 0, even: true };
  seen.add(key(apply(start, [0, 0])));
  const out = [first];
  for (let i = 0; i < out.length && out.length < max; i++) {
    const t = out[i];
    for (const s of steps) {
      const m = compose(t.m, s);
      const k = key(apply(m, [0, 0]));
      if (seen.has(k)) continue;
      seen.add(k);
      if (visible(m)) out.push({ m, ring: t.ring + 1, even: !t.even });
    }
  }
  return out;
}
