// core/rockArt.js
// Figurene på bergflatene, tegnet for programmet ut fra beskrivelser av motivene. Ingen figur er tegnet av etter et bestemt felt.
// Hver figur er strøk (core/strokeForm.js) i sitt eget mål, omtrent fra −1 til 1, med y nedover. DOM-fri.

const TAU = Math.PI * 2;
const S = (r, ...pts) => ({ r, pts });
/** Et strøk som ender fritt, så det kan få en spiral i fantasien. */
const free = (r, ...pts) => ({ r, pts, free: true });
const ring = (r, cx, cy, rad, n = 16, squash = 1) => S(r, ...Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos(((i % n) / n) * TAU) * rad, cy + Math.sin(((i % n) / n) * TAU) * rad * squash]));
const dot = (r, x, y) => S(r, [x, y]);

const FIGURES = {
  /** Skip fra eldre bronsealder: to linjer, kjølen rager fram, og stevnene er ulike. */
  ship(v) {
    const [up, crew] = [v(0.42, 0.14), Math.round(v(9, 5))];
    const deep = v(0.2, 0.05);
    const out = [
      S(0.03, [-0.72, 0], [-0.35, 0.05], [0, 0.06], [0.35, 0.05], [0.72, 0]),
      S(0.034, [-0.98, -0.02], [-0.7, deep], [-0.3, deep + 0.05], [0.3, deep + 0.05], [0.7, deep], [0.96, 0.02]),
      free([0.032, 0.03, 0.045, 0.02], [-0.72, 0], [-0.86, -up * 0.45], [-0.84, -up], [-0.68, -up - 0.04], [-0.56, -up + 0.08]),
      free([0.032, 0.028, 0.03, 0.018], [0.72, 0], [0.86, -up * 0.4], [0.86, -up * 0.85], [0.76, -up]),
      free([0.034, 0.02], [-0.98, -0.02], [-1.1, -0.14]),
      S(0.015, [-0.78, -up - 0.03], [-0.77, -up - 0.13]),
    ];
    const ribs = Math.round(v(4, 4));
    for (let i = 0; i < ribs; i++) {
      const x = -0.55 + (1.1 * (i + 0.5)) / ribs;
      out.push(S(0.018, [x, 0.05], [x + 0.01, deep + 0.03]));
    }
    for (let i = 0; i < crew; i++) {
      const x = -0.58 + (1.16 * (i + 0.5)) / crew;
      const h = v(0.2, 0.03);
      out.push(S(0.016, [x, 0.04], [x + v(0, 0.012), -h]), dot(0.032, x, -h - 0.02));
    }
    return out;
  },
  /** Skip fra slutten av bronsealderen: likt i begge ender, med høye stevner som krummer utover. */
  lateShip(v) {
    const [up, crew] = [v(0.62, 0.14), Math.round(v(7, 5))];
    const end = (s) => [
      free([0.036, 0.03, 0.026, 0.02], [s * 0.62, 0.12], [s * 0.88, -0.08], [s * 0.98, -up * 0.6], [s * 0.94, -up], [s * 0.8, -up - 0.1], [s * 0.7, -up + 0.02]),
      free([0.03, 0.022, 0.016], [s * 0.6, 0.02], [s * 0.76, -0.12], [s * 0.8, -up * 0.45]),
    ];
    const out = [S(0.04, [-0.62, 0.12], [-0.3, 0.2], [0.3, 0.2], [0.62, 0.12]), S(0.026, [-0.6, 0.02], [0, 0.07], [0.6, 0.02]), ...end(-1), ...end(1)];
    for (let i = 0; i < crew; i++) {
      const x = -0.5 + (i + 0.5) / crew;
      out.push(S(0.017, [x, 0.04], [x, -v(0.19, 0.04)]));
    }
    return out;
  },
  /** Ringen med kors: hjulet, som ofte tolkes som et solbilde. */
  wheel(v) {
    const n = v(0, 1) > 0.55 ? 6 : 4;
    const out = [ring(0.055, 0, 0, 0.8, 24, v(1, 0.05))];
    for (let i = 0; i < n / 2; i++) {
      const a = (i / n) * TAU + v(0, 0.06);
      out.push(S(0.048, [-Math.cos(a) * 0.8, -Math.sin(a) * 0.8], [Math.cos(a) * 0.8, Math.sin(a) * 0.8]));
    }
    return out;
  },
  rings(v) {
    const n = Math.round(v(3.4, 1.4));
    return [dot(0.12, 0, 0), ...Array.from({ length: n }, (_, i) => ring(0.045, v(0, 0.02), v(0, 0.02), 0.9 * ((i + 1) / n), 24))];
  },
  spiral(v) {
    const turns = v(2.8, 0.7);
    const n = Math.round(turns * 14);
    return [free([0.05, 0.05], ...Array.from({ length: n + 1 }, (_, i) => [Math.cos((i / 14) * TAU) * (0.07 + (0.85 * i) / n), Math.sin((i / 14) * TAU) * (0.07 + (0.85 * i) / n)]))];
  },
  /** To fotsåler, med reim over. */
  feet(v) {
    const foot = (x, s) => [
      S(0.045, ...[[0, -0.92], [0.17, -0.8], [0.22, -0.45], [0.14, 0], [0.17, 0.45], [0.12, 0.78], [0, 0.88], [-0.13, 0.78], [-0.16, 0.4], [-0.13, 0], [-0.2, -0.45], [-0.15, -0.8], [0, -0.92]].map(([a, b]) => [x + a * s, b])),
      ...(v(0, 1) > -0.4 ? [S(0.035, [x - 0.15, 0.02], [x + 0.15, 0.02])] : []),
    ];
    return [...foot(-0.32, -1), ...foot(0.32, 1).map((q) => ({ ...q, pts: q.pts.map(([x, y]) => [x, y + v.once]) }))];
  },
  hand(v) {
    const out = [S([0.16, 0.2, 0.13], [0, 0.72], [0, 0.3], [0, 0.12])];
    [-0.62, -0.28, 0.02, 0.34].forEach((a, i) => {
      const l = [0.62, 0.78, 0.8, 0.62][i] + v(0, 0.04);
      out.push(free([0.07, 0.05], [Math.sin(a) * 0.16, 0.18 - Math.cos(a) * 0.12], [Math.sin(a) * l, 0.16 - Math.cos(a) * l]));
    });
    out.push(free([0.08, 0.055], [0.12, 0.42], [0.42, 0.2], [0.54, -0.02]));
    return out;
  },
  cups(v) {
    const n = Math.round(v(6, 3));
    const out = [dot(0.2, 0, 0)];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + v(0, 0.25);
      const d = v(0.62, 0.1);
      out.push(dot(v(0.12, 0.05), Math.cos(a) * d, Math.sin(a) * d));
    }
    return out;
  },
  /** Et menneske med løftede armer, og av og til en øks. */
  human(v) {
    const lift = v(-0.5, 0.3);
    const step = v(0.24, 0.08);
    const out = [
      dot(0.12, 0, -0.76),
      S([0.05, 0.1, 0.07], [0, -0.68], [0, -0.35], [0, 0.1]),
      free([0.045, 0.035], [0, -0.46], [-0.3, -0.42], [-0.46, -0.46 + lift]),
      free([0.045, 0.035], [0, -0.46], [0.3, -0.42], [0.46, -0.46 + lift * v(1, 0.4)]),
      S([0.07, 0.075, 0.035], [0, 0.08], [-step * 0.8, 0.46], [-step, 0.9], [-step - 0.13, 0.92]),
      S([0.07, 0.075, 0.035], [0, 0.08], [step * 0.8, 0.46], [step, 0.9], [step - 0.12, 0.93]),
    ];
    if (v(0, 1) > 0) {
      const [x, y] = out[3].pts[2];
      out.push(S(0.028, [x - 0.02, y + 0.42], [x + 0.02, y - 0.34]), S([0.03, 0.09], [x + 0.02, y - 0.24], [x + 0.2, y - 0.25]));
    }
    return out;
  },
  /** En hest med slank kropp og høy hals. */
  horse(v) {
    const g = () => v(0, 0.07);
    return [
      S([0.09, 0.075, 0.09], [-0.52, -0.12], [0, -0.1], [0.45, -0.14]),
      S([0.08, 0.055], [0.45, -0.16], [0.62, -0.42], [0.68, -0.58]),
      S([0.06, 0.03], [0.68, -0.6], [0.9, -0.46]),
      S(0.02, [0.66, -0.62], [0.62, -0.76]), S(0.02, [0.71, -0.62], [0.72, -0.76]),
      free([0.035, 0.02], [-0.56, -0.16], [-0.78, -0.12], [-0.86, 0.12]),
      ...[-0.5, -0.38, 0.34, 0.46].map((x) => S([0.045, 0.028], [x, -0.08], [x + g(), 0.28], [x + g(), 0.6])),
    ];
  },
  rider(v) {
    return [...FIGURES.horse(v), S([0.05, 0.05], [-0.02, -0.16], [0, -0.52]), dot(0.085, 0, -0.64), free(0.026, [0, -0.44], [0.24, -0.4], [0.44, -0.42]), free(0.024, [-0.18, -0.12], [-0.3, -0.62], [-0.34, -0.9])];
  },
  /** Vogn sett ovenfra, slik de ofte er hugget: hjulene ligger flatt. */
  wagon(v) {
    const w = (x, y) => [ring(0.03, x, y, 0.2, 14), S(0.025, [x - 0.2, y], [x + 0.2, y]), S(0.025, [x, y - 0.2], [x, y + 0.2])];
    const long = v(0.62, 0.08);
    return [...w(-0.5, -0.36), ...w(-0.5, 0.36), S(0.035, [-0.5, -0.16], [-0.5, 0.16]), ring(0.03, -0.5, 0, 0.16, 12, 0.7), S(0.032, [-0.36, 0], [long, 0]), S(0.03, [long, -0.2], [long, 0.2]),
      ...[-1, 1].map((s) => S([0.05, 0.06, 0.03], [0.24, s * 0.2], [0.55, s * 0.2], [0.92, s * 0.17]))];
  },
  tree(v) {
    const n = Math.round(v(6, 1.4));
    const out = [S([0.055, 0.03], [0, 0.92], [0, -0.92])];
    for (let i = 0; i < n; i++) {
      const y = 0.4 - (1.2 * i) / n;
      const w = 0.52 * (1 - (0.55 * i) / n);
      out.push(free([0.03, 0.022], [0, y], [-w, y - 0.24 + v(0, 0.03)]), free([0.03, 0.022], [0, y], [w, y - 0.24 + v(0, 0.03)]));
    }
    return out;
  },
  axe(v) {
    return [S(0.04, [-0.1, 0.92], [-0.06, -0.8]), S([0.045, 0.07, 0.15], [-0.08, -0.6], [0.2, -0.62], [0.46, -0.6]), S([0.03, 0.045, 0.03], [0.52, -0.88], [0.6, -0.6], [0.5, -0.3]), S([0.05, 0.03], [-0.08, -0.6], [-0.26, v(-0.62, 0.04)])];
  },

  /** Elg: tung bog, pukkel, lang mule og skjegg. */
  elk(v) {
    return [
      S([0.16, 0.17, 0.23, 0.17], [-0.52, -0.1], [-0.15, -0.12], [0.24, -0.16], [0.42, -0.16]),
      S([0.15, 0.09], [0.4, -0.22], [0.62, -0.36], [0.72, -0.46]),
      S([0.09, 0.065, 0.075], [0.72, -0.46], [0.9, -0.34], [1.02, -0.22]),
      S([0.03, 0.015], [0.8, -0.32], [0.78, -0.16]),
      S([0.035, 0.02], [0.68, -0.52], [0.56, -0.7]), S([0.035, 0.02], [0.73, -0.53], [0.68, -0.74]),
      free([0.03, 0.02], [-0.66, -0.16], [-0.74, -0.04]),
      ...legs(v, [-0.56, -0.44, 0.28, 0.42], 0.78),
    ];
  },
  /** Rein med gevir som bøyer seg framover. */
  reindeer(v) {
    const beam = (s) => {
      const top = [[0.62, -0.5], [0.44, -0.74], [0.46, -1.02], [0.66, -1.14]].map(([x, y]) => [x + s, y]);
      return [free([0.03, 0.026, 0.018], ...top), free([0.024, 0.014], top[1], [top[1][0] - 0.14, top[1][1] - 0.08]), free([0.024, 0.014], top[2], [top[2][0] - 0.1, top[2][1] - 0.14]), free([0.024, 0.014], [0.6 + s, -0.55], [0.74 + s, -0.72], [0.84 + s, -0.7])];
    };
    return [
      S([0.13, 0.14, 0.16, 0.13], [-0.52, -0.1], [-0.15, -0.09], [0.22, -0.11], [0.4, -0.13]),
      S([0.12, 0.075], [0.38, -0.16], [0.54, -0.32], [0.62, -0.42]),
      S([0.075, 0.045], [0.62, -0.43], [0.86, -0.32]),
      ...beam(0), ...beam(0.12 + v(0, 0.03)),
      free([0.035, 0.018], [-0.62, -0.16], [-0.7, -0.24]),
      ...legs(v, [-0.52, -0.42, 0.26, 0.38], 0.68),
    ];
  },
  deer(v) {
    const horn = (s) => {
      const q = [[0.62, -0.52], [0.5, -0.78], [0.42, -1.05]].map(([x, y]) => [x + s, y]);
      return [free([0.028, 0.018], ...q), ...[0.35, 0.65, 0.95].map((t) => free([0.022, 0.013], [q[0][0] + (q[2][0] - q[0][0]) * t, q[0][1] + (q[2][1] - q[0][1]) * t], [q[0][0] + (q[2][0] - q[0][0]) * t + 0.15, q[0][1] + (q[2][1] - q[0][1]) * t - 0.12]))];
    };
    return [
      S([0.12, 0.1, 0.14], [-0.5, -0.12], [-0.05, -0.1], [0.4, -0.14]),
      S([0.1, 0.06], [0.42, -0.18], [0.56, -0.36], [0.62, -0.48]),
      S([0.065, 0.035], [0.62, -0.48], [0.84, -0.4]),
      ...horn(0), ...horn(0.12),
      ...legs(v, [-0.5, -0.4, 0.3, 0.42], 0.7),
    ];
  },
  bear(v) {
    return [
      S([0.2, 0.22, 0.23, 0.18], [-0.48, -0.06], [-0.12, -0.12], [0.24, -0.1], [0.46, -0.04]),
      S([0.17, 0.11, 0.06], [0.48, -0.04], [0.72, 0.02], [0.92, 0.1]),
      dot(0.05, 0.62, -0.18), dot(0.045, 0.7, -0.14),
      ...[-0.52, -0.32, 0.22, 0.42].map((x) => S([0.1, 0.075, 0.07], [x, 0.02], [x + v(0, 0.05), 0.4], [x + 0.06 + v(0, 0.05), 0.56])),
    ];
  },
  whale(v) {
    return [
      S([0.12, 0.26, 0.28, 0.2, 0.06], [0.88, 0.02], [0.55, -0.02], [0.15, -0.04], [-0.3, 0], [-0.72, v(0.02, 0.05)]),
      free([0.06, 0.07, 0.025], [-0.72, 0.02], [-0.92, -0.1], [-1.04, -0.28]), free([0.06, 0.07, 0.025], [-0.72, 0.02], [-0.92, 0.12], [-1.02, 0.3]),
      S([0.08, 0.03], [0.32, 0.2], [0.18, 0.44]), S([0.07, 0.025], [-0.1, -0.24], [-0.24, -0.4]),
    ];
  },
  /** Kveite: flat og bred, med spiss hale. */
  halibut(v) {
    return [
      S([0.1, 0.24, 0.32, 0.24, 0.06], [0, -0.86], [0, -0.56], [0, -0.12], [0, 0.3], [0, 0.66]),
      free([0.05, 0.07, 0.03], [0, 0.66], [-0.14, 0.82], [-0.26, 0.94]), free([0.05, 0.07, 0.03], [0, 0.66], [0.14, 0.82], [0.26, 0.94]),
      ...[-1, 1].map((s) => S([0.06, 0.02], [s * 0.28, -0.1], [s * (0.46 + v(0, 0.03)), 0.06])),
    ];
  },
  salmon(v) {
    return [S([0.05, 0.13, 0.15, 0.1, 0.04], [0.9, 0], [0.5, -0.01], [0.05, 0], [-0.4, 0.01], [-0.74, v(0, 0.05)]), free([0.04, 0.05, 0.02], [-0.74, 0], [-0.9, -0.14], [-0.96, -0.24]), free([0.04, 0.05, 0.02], [-0.74, 0], [-0.9, 0.14], [-0.96, 0.24]), S([0.05, 0.02], [0.1, -0.12], [-0.02, -0.26]), S([0.04, 0.015], [0.3, 0.12], [0.2, 0.24])];
  },
  /** Svane med lang hals. */
  swan(v) {
    const n = v(0, 0.08);
    return [
      S([0.05, 0.17, 0.21, 0.14], [-0.8, -0.04], [-0.45, 0.1], [-0.05, 0.16], [0.24, 0.1]),
      S([0.09, 0.05, 0.045], [0.28, 0.08], [0.44, -0.2], [0.34 + n, -0.52], [0.44 + n, -0.78]),
      S([0.065, 0.02], [0.47 + n, -0.8], [0.72 + n, -0.72]),
      S(0.03, [-0.1, 0.32], [-0.08, 0.6], [0.04, 0.64]), S(0.03, [0.06, 0.32], [0.1, 0.6], [0.22, 0.64]),
    ];
  },
  /** Veidefolkets båt, med elghode i stavnen. */
  boat(v) {
    const crew = Math.round(v(4, 2));
    const out = [
      S([0.05, 0.075, 0.05], [-0.88, -0.12], [-0.45, 0.08], [0.45, 0.08], [0.8, -0.1]),
      S([0.045, 0.045], [0.78, -0.08], [0.86, -0.32], [0.82, -0.5]),
      S([0.06, 0.05], [0.82, -0.52], [1.02, -0.44], [1.1, -0.36]),
      S([0.025, 0.015], [0.8, -0.54], [0.7, -0.68]), S([0.025, 0.015], [0.85, -0.55], [0.82, -0.7]),
      free([0.045, 0.03], [-0.86, -0.12], [-0.98, -0.26]),
    ];
    for (let i = 0; i < crew; i++) {
      const x = -0.55 + (1.1 * (i + 0.5)) / crew;
      out.push(S([0.045, 0.035], [x, 0.04], [x, -0.24]), dot(0.06, x, -0.33));
      if (i % 2) out.push(S(0.02, [x, -0.18], [x + 0.2, -0.2], [x + 0.3, 0.28]));
    }
    return out;
  },
  /** Rutenett og siksak, som ofte ligger ved dyrene. */
  mesh(v) {
    const [cols, rows] = [Math.round(v(5, 1.5)), Math.round(v(4, 1.2))];
    const [w, h] = [0.85, 0.6];
    const out = [];
    for (let i = 0; i <= cols; i++) out.push(S(0.028, ...[0, 1, 2, 3].map((k) => [-w + (2 * w * i) / cols + v(0, 0.02), -h + (2 * h * k) / 3])));
    for (let j = 0; j <= rows; j++) out.push(S(0.028, ...[0, 1, 2, 3].map((k) => [-w + (2 * w * k) / 3, -h + (2 * h * j) / rows + v(0, 0.02)])));
    return out;
  },
};

function legs(v, xs, long) {
  return xs.map((x, i) => S([0.065, 0.035, 0.028], [x, -0.02], [x + v(0, 0.05) + (i < 2 ? -0.04 : 0.03), long * 0.45], [x + v(0, 0.08), long]));
}

/** Hvem figurene er knyttet til. Bronsealderens bønder og steinalderens jegere hogg ulike motiver. */
export const FARMERS = ['ship', 'lateShip', 'wheel', 'rings', 'spiral', 'feet', 'hand', 'cups', 'human', 'horse', 'rider', 'wagon', 'tree', 'axe'];
export const HUNTERS = ['elk', 'reindeer', 'deer', 'bear', 'whale', 'halibut', 'salmon', 'swan', 'boat', 'mesh'];
export const ROCK_FIGURES = [...FARMERS, ...HUNTERS];
/** Hvor store figurene er mot hverandre, og hvor ofte de er med når motivene blandes. */
export const FIGURE_SIZE = { ship: 1.5, lateShip: 1.35, wheel: 0.6, rings: 0.65, spiral: 0.6, feet: 0.62, hand: 0.5, cups: 0.5, human: 0.75, horse: 0.8, rider: 0.95, wagon: 0.95, tree: 0.75, axe: 0.7, elk: 1.25, reindeer: 1.05, deer: 1.05, bear: 1, whale: 1.3, halibut: 0.85, salmon: 0.7, swan: 0.75, boat: 1.2, mesh: 0.8 };
export const FARM_MIX = ['ship', 'cups', 'lateShip', 'wheel', 'human', 'ship', 'feet', 'horse', 'rings', 'ship', 'rider', 'cups', 'wagon', 'spiral', 'lateShip', 'human', 'axe', 'tree', 'hand'];
export const HUNT_MIX = ['elk', 'reindeer', 'boat', 'bear', 'elk', 'human', 'whale', 'deer', 'swan', 'reindeer', 'halibut', 'mesh', 'salmon', 'boat', 'reindeer'];

/**
 * Strøkene i en figur. natural: 0 = alltid lik, 1 = så ulike som i virkeligheten.
 * fantasy 0–1 og form: 'curls' (endene blir spiraler), 'hybrid' (skip med bein, dyr med stevner). Gjentatte omriss legges på etterpå.
 */
export function rockFigure(kind, { rng, natural = 0.6, fantasy = 0, form = '' }) {
  const v = (mid, spread) => mid + (rng.random() * 2 - 1) * spread * natural;
  v.once = v(0.03, 0.1);
  let list = FIGURES[kind](v);
  if (fantasy > 0 && form === 'hybrid') list = [...list, ...hybrid(kind, v, fantasy)];
  if (fantasy > 0 && form === 'curls') list = list.flatMap((s) => (s.free ? [s, curl(s, fantasy, rng)] : [s]));
  return list;
}

function hybrid(kind, v, f) {
  const on = [];
  if (['ship', 'lateShip', 'boat', 'whale', 'salmon'].includes(kind)) for (const x of [-0.5, -0.34, 0.34, 0.5]) on.push(S([0.05, 0.03, 0.025], [x, 0.16], [x + v(0.05, 0.05), 0.16 + 0.32 * f], [x + v(0, 0.05), 0.16 + 0.66 * f], [x + 0.09, 0.18 + 0.66 * f]));
  else if (['elk', 'reindeer', 'deer', 'bear', 'horse', 'rider', 'swan'].includes(kind)) {
    // Et skip på ryggen eller som hale
    on.push(free([0.04, 0.03, 0.02], [-0.56, -0.16], [-0.8, -0.28 * f], [-0.96, -0.7 * f], [-0.84, -1 * f], [-0.7, -0.9 * f]));
    const crew = Math.round(2 + 5 * f);
    for (let i = 0; i < crew; i++) on.push(S(0.018, [-0.42 + (0.72 * i) / Math.max(1, crew - 1), -0.2], [-0.42 + (0.72 * i) / Math.max(1, crew - 1), -0.36 - 0.14 * f]));
  } else if (kind === 'human') on.push(...[-1, 1].flatMap((s) => [free([0.03, 0.018], [s * 0.05, -0.84], [s * (0.1 + 0.14 * f), -0.9 - 0.16 * f], [s * (0.1 + 0.1 * f), -1 - 0.36 * f]), free([0.024, 0.014], [s * (0.1 + 0.12 * f), -0.92 - 0.16 * f], [s * (0.16 + 0.26 * f), -0.98 - 0.26 * f])]));
  else for (const s of [-1, 1]) on.push(S([0.045, 0.03, 0.028], [s * 0.2, 0.8], [s * 0.26, 0.8 + 0.3 * f], [s * 0.24, 0.8 + 0.6 * f], [s * 0.36, 0.82 + 0.6 * f]));
  return on;
}

/** En spiral som fortsetter der strøket slutter. */
function curl(s, f, rng) {
  const [a, b] = [s.pts.at(-2), s.pts.at(-1)];
  const r0 = typeof s.r === 'number' ? s.r : s.r.at(-1);
  const heading = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const side = rng.random() < 0.5 ? -1 : 1;
  const size = 0.1 + 0.2 * f;
  const [cx, cy] = [b[0] + Math.cos(heading + (side * Math.PI) / 2) * size, b[1] + Math.sin(heading + (side * Math.PI) / 2) * size];
  const n = Math.round(10 + 18 * f);
  const from = heading - (side * Math.PI) / 2;
  return S([r0, Math.max(0.014, r0 * 0.6)], ...Array.from({ length: n + 1 }, (_, i) => {
    const rad = size * (1 - (0.86 * i) / n);
    return [cx + Math.cos(from + (side * i * TAU) / 12) * rad, cy + Math.sin(from + (side * i * TAU) / 12) * rad];
  }));
}
