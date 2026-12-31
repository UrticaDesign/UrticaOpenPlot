// core/moirePatterns.js
// Mønstrene som kan ligge i et lag i «Moiré og interferens». DOM-fri.
// De sju første har vært med fra starten, og strekene deres er uendret. De andre er hentet fra Urticas eget program
// UrticaOpenMoire (GPL-3.0, https://github.com/UrticaDesign/UrticaOpenMoire).
// Alt regnes ut rundt origo i mm. generators/moire.js dreier, flytter og klipper.

const TAU = 2 * Math.PI;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

export const PATTERNS = {
  lines: 'Parallelle linjer', circles: 'Konsentriske sirkler', spiral: 'Spiral (jevn avstand)', 'log-spiral': 'Logaritmisk spiral (vokser utover)', radial: 'Stråler', grid: 'Rutenett', 'wave-lines': 'Bølgelinjer',
  zigzag: 'Sikksakk', bulge: 'Kulelinjer (linjer som buler ut)', tri: 'Trekantnett', hex: 'Bikubenett', penrose: 'Penrose-fliser (gjentar seg aldri)', nodes: 'Små figurer i rader', sun: 'Solsikke (små figurer i spiral)',
  polys: 'Mangekanter inni hverandre', petals: 'Blomsterringer', swirl: 'Virvel (buede stråler)', fresnel: 'Fresnel-ringer (tettere utover)', hyper: 'Hyperbler', eyes: 'Øyemønster (som kvister i tre)', lissa: 'Lissajous-vev (én lang kurve)',
};
export const FIGURES = { circle: 'Sirkel', dot: 'Fylt prikk', cross: 'Kryss', plus: 'Pluss', square: 'Kvadrat', tri: 'Trekant', hex: 'Sekskant', star: 'Stjerne', dash: 'Strek' };

/** Mønstre uten fast linjeavstand. */
export const NO_SPACING = ['radial', 'swirl', 'fresnel', 'hyper', 'lissa'];
/** Åpne mønstre trenger mer luft enn linjer og sirkler. Brukes når mønsteret velges. */
export const ROOMY = { tri: 3.5, hex: 4, penrose: 5, nodes: 3, sun: 3 };

const ring = (r, n, from = 0) => Array.from({ length: n + 1 }, (_, k) => [r * Math.cos(from + (k / n) * TAU), r * Math.sin(from + (k / n) * TAU)]);
const around = (r, st, least = 24) => Math.max(least, Math.ceil((TAU * r) / st));

/**
 * Strekene i ett mønster.
 * @param {object} o      patternType og innstillingene til mønsteret (navnene i generators/moire.js)
 * @param {number} R      så langt ut fra origo må mønsteret rekke
 * @param {number} st     avstand mellom punktene på buer
 * @param {(x: number, y: number, r: number) => boolean} near  er punktet på arket, eller nærmere enn r?
 */
export function patternLines(o, R, st, near = () => true) {
  const sp = Math.max(0.25, o.lineSpacingMm);
  const make = MAKERS[o.patternType] ?? MAKERS.radial;
  return make(o, R, st, sp, near);
}

/** Parallelle linjer i retningen a. bend(s) er utslaget langs linjen. */
function parallel(R, sp, st, a, bend = null) {
  const u = [Math.cos(a), Math.sin(a)];
  const v = [-u[1], u[0]];
  const out = [];
  for (let o = -R; o <= R; o += sp) {
    const pl = [];
    for (let s = -R; s <= R; s += st) {
      const w = bend ? bend(s) : 0;
      pl.push([u[0] * s + v[0] * (o + w), u[1] * s + v[1] * (o + w)]);
    }
    out.push(pl);
  }
  return out;
}

const spin = (st, r) => Math.min(0.3, st / Math.max(r, 0.5));

const MAKERS = {
  lines: (o, R, st, sp) => parallel(R, sp, st, 0),
  grid: (o, R, st, sp) => [...parallel(R, sp, st, 0), ...parallel(R, sp, st, Math.PI / 2)],
  'wave-lines': (o, R, st, sp) => parallel(R, sp, st, 0, (s) => o.waveAmplitudeMm * Math.sin(s * o.waveFreq)),
  circles(o, R, st, sp) {
    const out = [];
    for (let r = sp; r <= R; r += sp) out.push(ring(r, around(r, st, 12)));
    return out;
  },
  spiral(o, R, st, sp) {
    const arms = Math.max(1, Math.round(o.spiralArms ?? 1));
    const hole = Math.max(0.3, o.spiralHoleMm ?? 1);
    // r = hull + avstand·armer·θ/2π: nabolinjene ligger «linjeavstand» fra hverandre
    const pitch = sp * arms;
    return armsOf(arms, hole, R, st, (th) => hole + (pitch * th) / TAU);
  },
  'log-spiral'(o, R, st, sp) {
    const arms = Math.max(1, Math.round(o.spiralArms ?? 1));
    // Logaritmisk: avstanden mellom omløpene vokser med radius
    const g = Math.log(1 + (sp * arms) / 40) / TAU;
    // Start der linjene ligger minst 0,4 mm fra hverandre, ellers blir midten en klatt
    const r0 = Math.max(0.3, o.spiralHoleMm ?? 1, 16 / sp);
    return armsOf(arms, r0, R, st, (th) => r0 * Math.exp(g * th));
  },
  radial(o, R, st) {
    const n = Math.round(o.radialSpokes);
    const h = Math.max(0.3, o.radialHoleMm ?? 3);
    const out = [];
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU;
      out.push([[Math.cos(a) * h, Math.sin(a) * h], [Math.cos(a) * R, Math.sin(a) * R]]);
    }
    if (o.holeRing) out.push(ring(h, around(h, st, 48)));
    return out;
  },
  swirl(o, R, st) {
    // Strålen har samme vinkel mot sentrum hele veien (logaritmisk spiral). 0° gir rette stråler
    const n = Math.max(1, Math.round(o.radialSpokes));
    const h = Math.max(0.3, o.radialHoleMm ?? 3);
    const w = (Math.max(-85, Math.min(85, o.twistDeg)) * Math.PI) / 180;
    const tw = Math.tan(w);
    const arm = [];
    for (let r = h; ; ) {
      arm.push([r, tw * Math.log(r / 50)]);
      if (r >= R) break;
      r = Math.min(R, r + Math.cos(w) * Math.max(0.2, Math.min(3 * st, Math.sqrt((0.08 * r) / Math.max(0.01, Math.abs(Math.sin(w)))))));
    }
    const out = Array.from({ length: n }, (_, j) => arm.map(([r, a]) => [r * Math.cos(a + (j / n) * TAU), r * Math.sin(a + (j / n) * TAU)]));
    if (o.holeRing) out.push(ring(h, around(h, st, 48)));
    return out;
  },
  tri: (o, R, st, sp) => [0, 1, 2].flatMap((k) => straight(R, sp, (k * Math.PI) / 3)),
  zigzag(o, R, st, sp) {
    const h = Math.PI / Math.max(0.01, o.waveFreq); // en halv bølge
    const m = Math.ceil(R / h) + 1;
    const amp = o.waveAmplitudeMm;
    const k = Math.ceil((R + amp) / sp);
    const out = [];
    for (let j = -k; j <= k; j++) {
      const pl = [];
      for (let i = -m; i <= m; i++) pl.push([(i + 0.5) * h, j * sp + (i % 2 ? -amp : amp)]);
      out.push(pl);
    }
    return out;
  },
  bulge(o, R, st, sp) {
    // Rette linjer som skyves ut fra sentrum (eller inn, ved negativ styrke). Grensene hindrer at linjene krysser hverandre
    const g = Math.max(-0.95, Math.min(1.2, o.bulgePct / 100));
    const br = Math.max(1, o.bulgeRadiusMm);
    const out = [];
    for (let j = -Math.floor(R / sp); j * sp <= R; j++) {
      const v = j * sp;
      const e = Math.abs(v) < br ? Math.sqrt(br * br - v * v) : 0;
      const pl = [[-R, v]];
      const n = Math.ceil((2 * e) / st);
      for (let i = 0; i <= n && e; i++) {
        const u = -e + (2 * e * i) / n;
        const f = 1 + g * Math.max(0, 1 - (u * u + v * v) / (br * br)) ** 2;
        pl.push([u * f, v * f]);
      }
      pl.push([R, v]);
      out.push(pl);
    }
    return out;
  },
  hex(o, R, st, spacing, near) {
    // Avstanden er mellom to parallelle sider i en celle. Radene er sammenhengende sikksakk med korte streker mellom
    const sp = Math.max(0.8, spacing);
    const a = sp / Math.sqrt(3);
    const m = Math.ceil(R / (sp / 2)) + 1;
    const rows = Math.ceil(R / (1.5 * a)) + 1;
    const out = [];
    for (let j = -rows; j <= rows; j++) {
      const yc = j * 1.5 * a;
      const odd = Math.abs(j % 2);
      const zz = [];
      const bars = [];
      for (let i = -m; i <= m; i++) {
        const top = Math.abs(i % 2) === odd;
        const x = (i * sp) / 2;
        zz.push([x, yc - (top ? a : a / 2)]);
        if (!top && near(x, yc, a)) bars.push([[x, yc - a / 2], [x, yc + a / 2]]);
      }
      out.push(zz, ...bars.reverse());
    }
    return out;
  },
  polys(o, R, st, sp) {
    const n = Math.max(3, Math.round(o.polySides));
    const k = 1 / Math.cos(Math.PI / n); // avstanden måles mellom sidene, ikke mellom hjørnene
    const out = [];
    for (let r = sp; r <= R; r += sp) out.push(ring(r * k, n, -Math.PI / 2));
    return out;
  },
  petals(o, R, st, sp) {
    // Bølgen dempes mot sentrum, så ringene aldri krysser hverandre
    const n = Math.max(1, Math.round(o.petalCount));
    const am = Math.abs(o.waveAmplitudeMm);
    const out = [];
    for (let r = sp; r <= R + am; r += sp) {
      const w = am ? am * (1 - Math.exp(-r / (1.5 * am))) : 0;
      const m = Math.max(n * 16, around(r + am, st));
      out.push(Array.from({ length: m + 1 }, (_, j) => {
        const a = (j / m) * TAU;
        const q = r + w * Math.cos(n * a);
        return [q * Math.sin(a), -q * Math.cos(a)];
      }));
    }
    return out;
  },
  fresnel(o, R, st) {
    const c = Math.max(1, o.firstRingMm);
    const Rm = fineLimit(c, R);
    const out = [];
    for (let j = 1; c * Math.sqrt(j) <= Rm; j++) out.push(ring(c * Math.sqrt(j), around(c * Math.sqrt(j), st)));
    return out;
  },
  hyper(o, R, st) {
    const c = Math.max(1, o.firstRingMm);
    const Rm = fineLimit(c, R);
    const d = Rm * Math.SQRT1_2;
    const out = [[[-d, -d], [d, d]], [[d, -d], [-d, d]]];
    for (let j = 1; c * Math.sqrt(j) <= Rm; j++) {
      const a = c * Math.sqrt(j);
      const end = Math.acosh(Math.max(1, (Rm / a) ** 2)) / 2;
      const half = [];
      for (let t = 0; t < end; t += st / (a * Math.sqrt(Math.cosh(2 * t)))) half.push([a * Math.cosh(t), a * Math.sinh(t)]);
      half.push([a * Math.cosh(end), a * Math.sinh(end)]);
      const arc = half.slice(1).reverse().map(([x, y]) => [x, -y]).concat(half);
      if (arc.length < 2) continue;
      out.push(arc, arc.map(([x, y]) => [-x, y]), arc.map(([x, y]) => [y, x]), arc.map(([x, y]) => [y, -x]));
    }
    return out;
  },
  nodes(o, R, st, spacing, near) {
    const gx = Math.max(0.8, spacing);
    const gy = Math.max(0.8, o.figureRowMm);
    const h = figureHalf(o);
    const shapes = figure(o.figureShape, h);
    const rows = Math.ceil(R / gy);
    const cols = Math.ceil(R / gx) + 1;
    const out = [];
    for (let j = -rows; j <= rows; j++) {
      const row = [];
      for (let i = -cols; i <= cols; i++) {
        const x = i * gx + (o.figureShift && j % 2 ? gx / 2 : 0);
        if (near(x, j * gy, h)) row.push(...shapes.map((pl) => pl.map(([u, v]) => [x + u, j * gy + v])));
      }
      out.push(...(j % 2 ? row.reverse() : row)); // slangegang gir kortere pennvei
    }
    return out;
  },
  sun(o, R, st, spacing, near) {
    // Hver figur er dreid 137,5 grader fra den forrige, som frøene i en solsikke. 1,9 gjør avstanden mellom dem lik linjeavstanden
    const sp = Math.max(0.8, spacing);
    const c = sp / 1.9;
    const h = figureHalf(o);
    const shapes = figure(o.figureShape, h);
    const seeds = [];
    for (let j = 0; c * Math.sqrt(j + 0.5) <= R; j++) {
      const q = c * Math.sqrt(j + 0.5);
      const [x, y] = [q * Math.cos(j * GOLDEN), q * Math.sin(j * GOLDEN)];
      if (near(x, y, h)) seeds.push([x, y, Math.floor(y / (2 * sp))]);
    }
    seeds.sort((a, b) => a[2] - b[2] || (a[2] % 2 ? b[0] - a[0] : a[0] - b[0]));
    return seeds.flatMap(([x, y]) => shapes.map((pl) => pl.map(([u, v]) => [x + u, y + v])));
  },
  eyes: (o, R, st, sp, near) => eyeLines(o, R, sp, near),
  lissa(o, R, st) {
    let a = Math.max(1, Math.round(o.swingsX));
    let b = Math.max(1, Math.round(o.swingsY));
    let [g, q] = [a, b];
    while (q) [g, q] = [q, g % q];
    a /= g; // en felles faktor ville bare tegnet samme kurve flere ganger
    b /= g;
    const [w, h] = [o.weaveWidthMm / 2, o.weaveHeightMm / 2];
    const n = Math.min(200000, Math.max(200, Math.ceil((TAU * Math.hypot(a * w, b * h)) / Math.min(0.8, st))));
    const d = ((1 + (1 - a) / b) * Math.PI) / 2;
    return [Array.from({ length: n + 1 }, (_, i) => [w * Math.sin(a * (i / n) * TAU + d), h * Math.sin(b * (i / n) * TAU)])];
  },
  penrose: (o, R, st, sp, near) => penrose(Math.max(1.5, sp), R, near),
};

function armsOf(arms, from, R, st, radius) {
  return Array.from({ length: arms }, (_, a) => {
    const a0 = (a / arms) * TAU;
    const pl = [];
    for (let th = 0, r = from; r <= R; ) {
      pl.push([r * Math.cos(th + a0), r * Math.sin(th + a0)]);
      th += spin(st, r);
      r = radius(th);
    }
    return pl;
  });
}

/** Rette linjer med bare to punkter, med én linje gjennom origo. */
function straight(R, sp, a) {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const out = [];
  for (let j = -Math.floor(R / sp); j * sp <= R; j++) out.push([[-R * c - j * sp * s, -R * s + j * sp * c], [R * c - j * sp * s, R * s + j * sp * c]]);
  return out;
}

/** Ringer med voksende areal blir tettere utover. Der avstanden blir under 0,3 mm, stopper mønsteret. */
const fineLimit = (first, R) => Math.min(R, (first * first) / 0.6);

const figureHalf = (o) => Math.max(0.05, o.figureSizeMm) / 2;

/** En liten figur rundt origo; h er halve størrelsen. */
function figure(kind, h) {
  const n = Math.max(12, Math.ceil((TAU * h) / 0.4));
  if (kind === 'dot') {
    // Én spiral utenfra og inn, så hver prikk er ett strøk. 0,3 mm mellom rundene dekker med en vanlig penn
    const turns = Math.max(1, h / 0.3);
    const m = Math.ceil(n * turns * 0.7);
    return [[...ring(h, n, 0), ...Array.from({ length: m }, (_, k) => {
      const t = (k + 1) / m;
      const a = t * turns * TAU;
      return [h * (1 - t) * Math.cos(a), h * (1 - t) * Math.sin(a)];
    })]];
  }
  if (kind === 'cross') return [[[-h, -h], [h, h]], [[-h, h], [h, -h]]];
  if (kind === 'plus') return [[[-h, 0], [h, 0]], [[0, -h], [0, h]]];
  if (kind === 'dash') return [[[-h, 0], [h, 0]]];
  if (kind === 'square') return [[[-h, -h], [h, -h], [h, h], [-h, h], [-h, -h]]];
  if (kind === 'tri') return [ring(h, 3, -Math.PI / 2)];
  if (kind === 'hex') return [ring(h, 6, -Math.PI / 2)];
  if (kind === 'star') return [Array.from({ length: 11 }, (_, j) => {
    const a = -Math.PI / 2 + (j * Math.PI) / 5;
    const r = j % 2 ? h * 0.45 : h;
    return [r * Math.cos(a), r * Math.sin(a)];
  })];
  return [ring(h, n)];
}

/** Høydelinjer i et felt av parallelle linjer med en topp for hvert øye, som kvister i tre. */
function eyeLines(o, R, sp, near) {
  const N = Math.max(1, Math.min(200, Math.round(o.eyeCount)));
  const size = Math.max(3, o.eyeSizeMm) / 2;
  let rs = Math.round(o.eyeVariant) * 7919 + 17;
  const rnd = () => {
    rs = (rs * 1103515245 + 12345) % 2147483648;
    return rs / 2147483648;
  };
  for (let j = 0; j < 5; j++) rnd();
  const a0 = rnd() * TAU;
  const eyes = [];
  for (let j = 0; j < N; j++) {
    const q = N === 1 ? 0 : size * 2.9 * Math.sqrt(j + 0.3);
    const a = a0 + j * GOLDEN;
    const k = 0.75 + rnd() * 0.5;
    eyes.push([q * Math.cos(a) + (rnd() - 0.5) * size, q * Math.sin(a) + (rnd() - 0.5) * size, size * k, (j % 2 ? -3 : 3) * size * k]);
  }
  const lift = (x, y, [ex, ey, s, h]) => h * Math.exp(-(((x - ex) / (1.6 * s)) ** 2 + ((y - ey) / s) ** 2) / 2);
  const height = (x, y) => eyes.reduce((f, e) => f + lift(x, y, e), y);
  const g = Math.max(1, R / 200);
  const m = Math.ceil((2 * R) / g) + 1;
  const start = -R - 0.137 * g;
  const F = new Float64Array(m * m);
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) F[j * m + i] = start + j * g;
  for (const e of eyes) {
    // Bare rundt øyet: resten av toppen er for lav til å synes
    const lim = (c, w, f) => Math.max(0, Math.min(m - 1, f((c + w - start) / g)));
    const [x, y, s] = e;
    for (let j = lim(y, -4 * s, Math.floor); j <= lim(y, 4 * s, Math.ceil); j++)
      for (let i = lim(x, -6.4 * s, Math.floor); i <= lim(x, 6.4 * s, Math.ceil); i++) F[j * m + i] += lift(start + i * g, start + j * g, e);
  }
  // Hver rute deles i to trekanter. En linje går inn og ut av en trekant på to kanter, og stykkene kobles kant for kant
  const pts = new Map();
  const next = new Map();
  const LV = 1e5;
  const cut = (p, q, e, k) => {
    // Punktet på kanten p–q der høyden er k · avstanden
    const key = (p * 3 + e) * LV + k + LV / 2;
    if (!pts.has(key)) {
      const x0 = start + (p % m) * g;
      const y0 = start + Math.floor(p / m) * g;
      const ex = start + (q % m) * g - x0;
      const ey = start + Math.floor(q / m) * g - y0;
      let [a, fa, b, fb] = [0, F[p] - k * sp, 1, F[q] - k * sp];
      let t = fa / (fa - fb);
      for (let i = 0; i < 3; i++) {
        // Treffer selve kurven, så linjen blir jevn
        const f = height(x0 + ex * t, y0 + ey * t) - k * sp;
        if (Math.abs(f) < 1e-3) break;
        if (f >= 0 === fa >= 0) [a, fa] = [t, f];
        else [b, fb] = [t, f];
        t = a + ((b - a) * fa) / (fa - fb);
      }
      pts.set(key, [x0 + ex * t, y0 + ey * t]);
      next.set(key, []);
    }
    return key;
  };
  const triangle = (E) => {
    let [lo, hi] = [Infinity, -Infinity];
    for (const [p, q] of E) (lo = Math.min(lo, F[p], F[q])), (hi = Math.max(hi, F[p], F[q]));
    for (let k = Math.ceil(lo / sp); k * sp <= hi; k++) {
      const c = [];
      for (const [p, q, e] of E) if (F[p] >= k * sp !== F[q] >= k * sp) c.push(cut(p, q, e, k));
      if (c.length === 2) next.get(c[0]).push(c[1]), next.get(c[1]).push(c[0]);
    }
  };
  for (let j = 0; j < m - 1; j++)
    for (let i = 0; i < m - 1; i++) {
      if (!near(start + i * g, start + j * g, 3 * g)) continue;
      const p = j * m + i;
      const [q, u, v] = [p + 1, p + m, p + m + 1];
      triangle([[p, q, 0], [q, v, 1], [p, v, 2]]);
      triangle([[p, u, 1], [u, v, 0], [p, v, 2]]);
    }
  const out = [];
  const seen = new Set();
  const walk = (s) => {
    const pl = [];
    for (let k = s; k !== undefined; k = next.get(k).find((n) => !seen.has(n))) {
      seen.add(k);
      pl.push(pts.get(k));
    }
    if (next.get(s).length === 2 && pl.length > 2) pl.push(pl[0]); // lukket ring
    if (pl.length > 1) out.push(pl);
  };
  for (const [k, n] of next) if (n.length === 1 && !seen.has(k)) walk(k);
  for (const k of next.keys()) if (!seen.has(k)) walk(k);
  return out;
}

/** Penrose-fliser (to slags romber) ved gjentatt deling av trekanter. sp er sidelengden. */
function penrose(sp, R, near) {
  const phi = (1 + Math.sqrt(5)) / 2;
  let size = sp;
  let steps = 0;
  while (size * 0.95 < R) (size *= phi), steps++;
  let T = [];
  for (let i = 0; i < 10; i++) {
    const P = (k) => [size * Math.cos((k * Math.PI) / 10), size * Math.sin((k * Math.PI) / 10)];
    const [b, c] = [P(2 * i - 1), P(2 * i + 1)];
    T.push(i % 2 ? [0, [0, 0], b, c] : [0, [0, 0], c, b]);
  }
  const mid = (a, b) => [a[0] + (b[0] - a[0]) / phi, a[1] + (b[1] - a[1]) / phi];
  const onSheet = ([, A, B, C]) => {
    const [x, y] = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3];
    return near(x, y, Math.max(...[A, B, C].map((p) => Math.hypot(p[0] - x, p[1] - y))));
  };
  for (; steps > 0; steps--) {
    const N = [];
    for (const [kind, A, B, C] of T) {
      if (kind === 0) {
        const P = mid(A, B);
        N.push([0, C, P, B], [1, P, C, A]);
      } else {
        const [Q, S] = [mid(B, A), mid(B, C)];
        N.push([1, S, C, A], [1, Q, S, B], [0, S, Q, A]);
      }
    }
    T = N.filter(onSheet);
  }
  // Hver kant tegnes én gang, og kantene settes sammen til lange strøk så rett fram som mulig
  const V = new Map();
  const id = (p) => {
    const k = `${Math.round(p[0] * 100)},${Math.round(p[1] * 100)}`;
    if (!V.has(k)) V.set(k, { p, n: new Set() });
    return V.get(k);
  };
  for (const [, A, B, C] of T) {
    const a = id(A);
    for (const q of [id(B), id(C)]) a.n.add(q), q.n.add(a);
  }
  const row = (v) => Math.floor(v.p[1] / (4 * sp));
  const nodes = [...V.values()].sort((a, b) => row(a) - row(b) || (row(a) % 2 ? b.p[0] - a.p[0] : a.p[0] - b.p[0]));
  const out = [];
  const walk = (v) => {
    const pl = [v.p];
    let [dx, dy] = [0, 0];
    while (v.n.size) {
      let best = null;
      let bd = -Infinity;
      for (const q of v.n) {
        const d = (q.p[0] - v.p[0]) * dx + (q.p[1] - v.p[1]) * dy;
        if (d > bd) (bd = d), (best = q);
      }
      v.n.delete(best);
      best.n.delete(v);
      [dx, dy] = [best.p[0] - v.p[0], best.p[1] - v.p[1]];
      v = best;
      pl.push(v.p);
    }
    out.push(pl);
  };
  for (const v of nodes) if (v.n.size % 2) walk(v);
  for (const v of nodes) while (v.n.size) walk(v);
  return out;
}
