// core/statues.js
// Figurene i «Statuer», modellert for programmet med formene i core/sculpt.js. Ingen bestemt statue er tegnet av.
// Hver figur står med midten i (0, 0) og er omtrent to enheter høy. natural: hvor mye hvert eksemplar skiller seg ut.

import { blob, limb, slab, soft, spin, turned } from './sculpt.js';

const TAU = Math.PI * 2;

/** Et hode med ansikt, med midten i (0, 0) og omtrent 0,8 høyt. hair: 'curls', 'cap' eller 'bun'. */
function headForms(v, hair) {
  const w = v(1, 0.05);
  const list = [
    blob([0, -0.08, -0.06], [0.275 * w, 0.33, 0.33], { part: 'skin' }),
    blob([0, 0.12, 0.02], [0.215 * w, 0.27, 0.25], { k: 0.12, part: 'skin' }),
    blob([0, 0.335, 0.13], [0.085, 0.07, 0.09], { k: 0.09, part: 'skin' }),
    // Panne og øyenbryn
    limb([[-0.17, -0.055, 0.2, 0.034], [-0.09, -0.085, 0.26, 0.036], [-0.02, -0.06, 0.27, 0.03]], { k: 0.05, part: 'skin' }),
    limb([[0.17, -0.055, 0.2, 0.034], [0.09, -0.085, 0.26, 0.036], [0.02, -0.06, 0.27, 0.03]], { k: 0.05, part: 'skin' }),
    // Øyehulene, og øyne med lokk
    blob([-0.105, 0.005, 0.33], [0.075, 0.05, 0.085], { cut: true, k: 0.05 }),
    blob([0.105, 0.005, 0.33], [0.075, 0.05, 0.085], { cut: true, k: 0.05 }),
    blob([-0.103, 0.008, 0.2], [0.058, 0.04, 0.055], { k: 0.008, part: 'eye' }),
    blob([0.103, 0.008, 0.2], [0.058, 0.04, 0.055], { k: 0.008, part: 'eye' }),
    // Kinn
    blob([-0.14, 0.13, 0.13], [0.07, 0.075, 0.075], { k: 0.1, part: 'skin' }),
    blob([0.14, 0.13, 0.13], [0.07, 0.075, 0.075], { k: 0.1, part: 'skin' }),
    // Nese
    limb([[0, -0.05, 0.27, 0.026], [0, 0.07, 0.315, 0.03], [0, 0.118, 0.335, 0.036]], { k: 0.035, part: 'skin' }),
    blob([-0.034, 0.128, 0.29], 0.026, { k: 0.02, part: 'skin' }),
    blob([0.034, 0.128, 0.29], 0.026, { k: 0.02, part: 'skin' }),
    // Munn
    blob([0, 0.215, 0.235], [0.1, 0.055, 0.05], { k: 0.05, part: 'skin' }),
    limb([[-0.072, 0.213, 0.262, 0.01], [-0.02, 0.197, 0.283, 0.018], [0.02, 0.197, 0.283, 0.018], [0.072, 0.213, 0.262, 0.01]], { k: 0.012, part: 'skin' }),
    limb([[-0.058, 0.226, 0.262, 0.012], [0, 0.236, 0.28, 0.022], [0.058, 0.226, 0.262, 0.012]], { k: 0.012, part: 'skin' }),
    blob([0, 0.285, 0.27], [0.06, 0.02, 0.04], { cut: true, k: 0.05 }),
    // Ører
    blob([-0.272 * w, 0.04, -0.02], [0.03, 0.075, 0.05], { k: 0.02, turn: 0.15, part: 'skin' }),
    blob([0.272 * w, 0.04, -0.02], [0.03, 0.075, 0.05], { k: 0.02, turn: -0.15, part: 'skin' }),
  ];
  if (hair === 'curls') {
    list.push(blob([0, -0.12, -0.1], [0.292 * w, 0.31, 0.325], { k: 0.02, part: 'hair' }));
    // Lokkene ligger i rader over panne og isse
    for (let r = 0; r < 6; r++) {
      const e = 0.36 + r * 0.22;
      const n = Math.round(14 - r * 1.7);
      for (let i = 0; i < n; i++) {
        const a = -1.75 + ((i + (r % 2) * 0.5) / (n - 0.5)) * 3.5;
        const [c, s] = [Math.cos(e), Math.sin(e)];
        list.push(blob([Math.sin(a) * c * 0.305 * w, -0.08 - s * 0.35, -0.05 + Math.cos(a) * c * 0.33], v(0.064, 0.007), { k: 0.012, part: 'curl' }));
      }
    }
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) list.push(blob([s * (0.28 - (i % 2) * 0.03) * w, -0.1 + i * 0.04, -0.06 - (i % 2) * 0.09 - i * 0.012], v(0.058, 0.006), { k: 0.012, part: 'curl' }));
  } else {
    list.push(blob([0, -0.14, -0.1], [0.315 * w, 0.325, 0.345], { k: 0.02, part: 'hair' }));
    for (const s of [-1, 1]) list.push(limb(soft([[s * 0.02, -0.3, 0.2, 0.05], [s * 0.15, -0.24, 0.2, 0.055], [s * 0.25, -0.09, 0.08, 0.055], [s * 0.27, 0.06, -0.06, 0.05]]), { k: 0.03, part: 'hair' }));
    if (hair === 'bun') list.push(blob([0, -0.4, -0.3], [0.15, 0.13, 0.15], { k: 0.04, part: 'hair' }));
  }
  return list;
}
const put = (list, x, y, k, z = 0) => list.map(({ near, ...q }) => ({ ...q, k: q.k * k, box: [x + q.box[0] * k, y + q.box[1] * k, q.box[2] * k], d: (a, b, c) => q.d((a - x) / k, (b - y) / k, (c - z) / k) * k }));

/** En sokkel: rund med profil, eller firkantet. */
const socle = (y, r, h) => turned([0, 0], [[r * 0.8, y], [r * 0.78, y + h * 0.16], [r * 0.6, y + h * 0.26], [r * 0.56, y + h * 0.55], [r * 0.78, y + h * 0.72], [r * 0.98, y + h * 0.8], [r, y + h * 0.82], [r, y + h]], { part: 'socle' });
const block = (y, w, h, d = w) => [slab([0, y + h * 0.4, 0], [w * 0.92, h * 0.4, d * 0.92], { part: 'socle' }), slab([0, y + h * 0.88, 0], [w, h * 0.14, d], { part: 'socle' })];

export const STATUES = {
  /** Byste: hode, hals og skuldre på en rund sokkel */
  bust(v, o) {
    const turn = v(-0.42, 0.16);
    return [
      ...spin(put(headForms(v, o.woman ? 'bun' : 'curls'), 0, -0.52, 1.02), turn, [0, -0.05], [0, 0, 0.05]),
      limb([[0, -0.3, -0.08, 0.17], [0, 0.0, -0.09, 0.165], [0, 0.12, -0.08, 0.2]], { k: 0.1, part: 'skin' }),
      limb([[-0.44, 0.24, -0.1, 0.14], [0, 0.15, -0.09, 0.16], [0.44, 0.24, -0.1, 0.14]], { k: 0.14, part: 'skin' }),
      blob([0, 0.36, -0.04], [0.43, 0.3, 0.24], { k: 0.12, part: 'skin' }),
      limb([[-0.02, 0.17, 0.09, 0.02], [-0.2, 0.13, 0.05, 0.018], [-0.38, 0.13, -0.02, 0.018]], { k: 0.05, part: 'skin' }),
      limb([[0.02, 0.17, 0.09, 0.02], [0.2, 0.13, 0.05, 0.018], [0.38, 0.13, -0.02, 0.018]], { k: 0.05, part: 'skin' }),
      // Kappen over den ene skulderen
      limb(soft([[0.5, 0.2, -0.06, 0.13], [0.32, 0.26, 0.1, 0.12], [0.05, 0.44, 0.17, 0.12], [-0.3, 0.58, 0.1, 0.1]]), { k: 0.06, part: 'cloth' }),
      limb(soft([[0.5, 0.34, -0.06, 0.12], [0.3, 0.44, 0.1, 0.13], [0, 0.58, 0.14, 0.1]]), { k: 0.06, part: 'cloth' }),
      socle(0.62, 0.3, 0.38),
    ];
  },
  /** Stående skikkelse i lang kjole med folder */
  figure(v) {
    const sway = v(0.05, 0.03);
    const arm = v(0, 0.05);
    return [
      ...spin(put(headForms(v, 'bun'), sway * 0.6, -0.77, 0.36), v(0.35, 0.3), [sway * 0.6, 0]),
      limb([[sway * 0.6, -0.68, -0.02, 0.062], [sway * 0.4, -0.56, -0.02, 0.07]], { k: 0.04, part: 'skin' }),
      limb([[-0.17, -0.5, -0.02, 0.07], [0, -0.53, -0.01, 0.08], [0.17, -0.49, -0.02, 0.07]], { k: 0.06, part: 'cloth' }),
      blob([0, -0.37, 0], [0.17, 0.2, 0.12], { k: 0.08, part: 'cloth' }),
      blob([-0.075, -0.38, 0.08], [0.07, 0.07, 0.06], { k: 0.05, part: 'cloth' }),
      blob([0.075, -0.38, 0.08], [0.07, 0.07, 0.06], { k: 0.05, part: 'cloth' }),
      turned([sway, 0], [[0.135, -0.24], [0.15, -0.16], [0.215, 0.04], [0.225, 0.3], [0.25, 0.7], [0.27, 0.8]], { flat: 0.8, k: 0.06, part: 'folds' }),
      // Beltet, og kjolen som henger over det
      turned([sway * 0.7, 0], [[0.15, -0.255], [0.165, -0.24], [0.165, -0.21], [0.15, -0.195]], { flat: 0.85, part: 'cloth' }),
      // Kneet som skyver stoffet frem
      limb([[sway + 0.07, 0.1, 0.1, 0.1], [sway + 0.09, 0.32, 0.17, 0.085], [sway + 0.09, 0.72, 0.1, 0.07]], { k: 0.1, part: 'folds' }),
      // Høyre arm bærer en krukke på skulderen, den andre henger
      limb(soft([[0.2, -0.47, 0, 0.055], [0.34, -0.32 + arm, 0.03, 0.045], [0.26, -0.16, 0.12, 0.036], [0.16, -0.1, 0.17, 0.034]]), { k: 0.03, part: 'skin' }),
      limb(soft([[-0.2, -0.47, 0, 0.055], [-0.29, -0.22, -0.01, 0.045], [-0.27, 0.02 + arm, 0.05, 0.034], [-0.265, 0.1 + arm, 0.07, 0.032]]), { k: 0.03, part: 'skin' }),
      turned([0.13, 0.22], [[0.03, -0.2], [0.05, -0.19], [0.032, -0.15], [0.085, -0.07], [0.08, 0], [0.04, 0.05]], { part: 'jar' }),
      ...block(0.8, 0.34, 0.2, 0.3),
    ];
  },
  /** Hestehode på sokkel */
  horse(v) {
    const mane = [];
    for (let i = 0; i < 11; i++) {
      const t = i / 10;
      const [x, y] = [0.2 + 0.24 * Math.sin(t * 2.2) , -0.72 + t * 1.12];
      mane.push(limb(soft([[x - 0.09, y, 0.04, 0.05], [x + 0.04, y + 0.05, 0.08 + v(0, 0.02), 0.056], [x + v(0.1, 0.03), y + 0.2, 0.05, 0.024]], 4), { k: 0.012, part: 'mane' }));
    }
    return [
      ...spin([
        limb(soft([[0.1, -0.52, 0, 0.19], [-0.12, -0.36, 0, 0.165], [-0.34, -0.1, 0, 0.115], [-0.43, 0.02, 0, 0.11]]), { k: 0.08, flat: 0.75, part: 'skin' }),
        blob([0.02, -0.36, 0.02], [0.17, 0.17, 0.14], { k: 0.08, part: 'skin' }),
        limb(soft([[0.16, -0.5, -0.02, 0.17], [0.28, -0.2, -0.02, 0.2], [0.27, 0.15, -0.02, 0.27], [0.16, 0.5, -0.02, 0.36]]), { k: 0.12, flat: 0.7, part: 'skin' }),
        limb([[-0.12, -0.47, 0.1, 0.03], [-0.3, -0.24, 0.07, 0.022], [-0.4, -0.08, 0.05, 0.02]], { k: 0.05, part: 'skin' }),
        blob([-0.03, -0.47, 0.13], [0.05, 0.036, 0.04], { k: 0.012, turn: 0.5, part: 'eye' }),
        limb([[-0.09, -0.53, 0.1, 0.02], [-0.02, -0.54, 0.14, 0.022], [0.04, -0.49, 0.13, 0.018]], { k: 0.02, part: 'skin' }),
        blob([-0.47, -0.02, 0.09], [0.022, 0.035, 0.04], { cut: true, k: 0.02, turn: 0.5 }),
        limb([[-0.5, 0.085, 0.09, 0.008], [-0.42, 0.1, 0.1, 0.008], [-0.35, 0.06, 0.1, 0.006]], { cut: true, k: 0.015 }),
        blob([-0.35, 0.09, 0], [0.09, 0.055, 0.075], { k: 0.05, turn: -0.35, part: 'skin' }),
        limb([[0.07, -0.66, 0.05, 0.05], [0.05, -0.78, 0.06, 0.04], [0.03, -0.87, 0.05, 0.012]], { k: 0.03, part: 'skin' }),
        limb([[0.17, -0.66, -0.06, 0.05], [0.18, -0.78, -0.06, 0.04], [0.18, -0.86, -0.06, 0.012]], { k: 0.03, part: 'skin' }),
        ...mane,
      ], v(0.12, 0.1)),
      ...block(0.66, 0.5, 0.3, 0.36),
    ];
  },
  /** Sittende katt, sett litt fra siden */
  cat(v) {
    return [
      ...spin([
        blob([0, -0.6, 0.12], [0.185, 0.16, 0.17], { k: 0.05, part: 'fur' }),
        blob([0, -0.545, 0.27], [0.085, 0.062, 0.07], { k: 0.05, part: 'fur' }),
        limb([[-0.115, -0.71, 0.09, 0.062], [-0.14, -0.83, 0.07, 0.03], [-0.147, -0.88, 0.06, 0.01]], { k: 0.04, flat: 0.5, part: 'fur' }),
        limb([[0.115, -0.71, 0.09, 0.062], [0.14, -0.83, 0.07, 0.03], [0.147, -0.88, 0.06, 0.01]], { k: 0.04, flat: 0.5, part: 'fur' }),
        blob([-0.076, -0.62, 0.262], [0.038, 0.022, 0.03], { k: 0.008, turn: 0.25, part: 'eye' }),
        blob([0.076, -0.62, 0.262], [0.038, 0.022, 0.03], { k: 0.008, turn: -0.25, part: 'eye' }),
        blob([0, -0.565, 0.338], [0.022, 0.014, 0.014], { k: 0.008, part: 'eye' }),
        limb([[0, -0.46, 0.04, 0.12], [0, -0.2, 0, 0.17], [0, 0.18, -0.08, 0.27]], { k: 0.1, part: 'fur' }),
        blob([0, 0.38, -0.12], [0.31, 0.32, 0.34], { k: 0.1, part: 'fur' }),
        blob([-0.23, 0.45, 0.02], [0.13, 0.22, 0.25], { k: 0.04, part: 'fur' }),
        blob([0.23, 0.45, 0.02], [0.13, 0.22, 0.25], { k: 0.04, part: 'fur' }),
        limb([[-0.085, -0.06, 0.1, 0.075], [-0.085, 0.3, 0.17, 0.06], [-0.085, 0.6, 0.2, 0.052]], { k: 0.04, part: 'fur' }),
        limb([[0.085, -0.06, 0.1, 0.075], [0.085, 0.3, 0.17, 0.06], [0.085, 0.6, 0.2, 0.052]], { k: 0.04, part: 'fur' }),
        blob([-0.09, 0.64, 0.27], [0.068, 0.045, 0.1], { k: 0.03, part: 'fur' }),
        blob([0.09, 0.64, 0.27], [0.068, 0.045, 0.1], { k: 0.03, part: 'fur' }),
        limb(soft([[0.28, 0.62, -0.2, 0.05], [0.42, 0.63, 0, 0.05], [0.36, 0.64, 0.24, 0.045], [0.2, 0.645, 0.34, 0.034]]), { k: 0.02, part: 'fur' }),
        turned([0, 0.05], [[0.135, -0.425], [0.15, -0.41], [0.155, -0.35], [0.14, -0.335]], { part: 'jar' }),
      ], v(-0.5, 0.25)),
      ...block(0.69, 0.48, 0.24, 0.42),
    ];
  },
  /** Ugle på en stein */
  owl(v) {
    return [
      blob([0, -0.42, 0.02], [0.33, 0.29, 0.27], { k: 0.08, part: 'feather' }),
      blob([0, 0.12, -0.04], [0.37, 0.53, 0.31], { k: 0.12, part: 'feather' }),
      ...[-1, 1].flatMap((s) => [
        blob([s * 0.135, -0.43, 0.22], [0.155, 0.155, 0.075], { k: 0.012, part: 'face', yaw: s * 0.25 }),
        blob([s * 0.13, -0.43, 0.33], [0.105, 0.105, 0.05], { cut: true, k: 0.03 }),
        blob([s * 0.13, -0.43, 0.26], [0.06, 0.06, 0.045], { k: 0.006, part: 'eye' }),
        limb([[s * 0.03, -0.53, 0.29, 0.02], [s * 0.16, -0.62, 0.2, 0.045], [s * 0.27, -0.74, 0.08, 0.02]], { k: 0.03, part: 'feather' }),
        limb(soft([[s * 0.29, -0.14, 0.03, 0.09], [s * 0.33, 0.14, 0.06, 0.125], [s * 0.27, 0.46, 0.05, 0.08], [s * 0.2, 0.7, 0, 0.03]]), { k: 0.02, part: 'wing' }),
        ...[-1, 0, 1].map((t) => limb([[s * 0.13 + t * 0.05, 0.6, 0.2, 0.03], [s * 0.13 + t * 0.06, 0.65, 0.27, 0.026], [s * 0.13 + t * 0.065, 0.71, 0.27, 0.014]], { k: 0.01, part: 'eye' })),
      ]),
      limb([[0, -0.44, 0.32, 0.026], [0, -0.38, 0.36, 0.028], [0, -0.32, 0.34, 0.01]], { k: 0.012, part: 'eye' }),
      blob([v(0.02, 0.03), 0.84, 0], [0.5, 0.2, 0.36], { k: 0.03, part: 'rock' }),
      blob([v(-0.2, 0.06), 0.9, 0.12], [0.34, 0.14, 0.3], { k: 0.04, part: 'rock' }),
    ];
  },
  /** Søyle med riller og voluter */
  column(v, o) {
    const n = o.flutes;
    const flute = (a, y) => (y > -0.62 && y < 0.74 ? -0.075 * Math.abs(Math.cos((a * n) / 2)) ** 1.5 * Math.min(1, (y + 0.62) * 14, (0.74 - y) * 14) : 0);
    const volute = (s) => {
      const pts = Array.from({ length: 40 }, (_, i) => {
        const a = -Math.PI / 2 - s * (i / 39) * TAU * 1.9;
        const r = 0.15 * (1 - i / 46);
        return [s * 0.27 + Math.cos(a) * r * 1, -0.76 + Math.sin(a) * r, 0.27, 0.017 - i * 0.00015];
      });
      return [blob([s * 0.27, -0.76, 0.1], [0.165, 0.165, 0.16], { k: 0.01, part: 'socle' }), limb(pts, { k: 0.012, part: 'skin' }), blob([s * 0.27, -0.76, 0.27], 0.03, { k: 0.01, part: 'skin' })];
    };
    return [
      turned([0, 0], [[0.2, -0.68], [0.205, -0.3], [0.235, 0.4], [0.245, 0.76]], { wave: flute, part: 'shaft' }),
      turned([0, 0], [[0.2, -0.72], [0.235, -0.7], [0.235, -0.67], [0.2, -0.655]], { part: 'socle' }),
      slab([0, -0.86, 0.06], [0.28, 0.05, 0.2], { part: 'socle' }),
      limb([[-0.27, -0.85, 0.2, 0.05], [0, -0.83, 0.2, 0.05], [0.27, -0.85, 0.2, 0.05]], { k: 0.01, part: 'skin' }), blob([0, -0.74, 0], [0.24, 0.1, 0.24], { k: 0.01, part: 'socle' }),
      ...volute(-1), ...volute(1),
      slab([0, -0.94, 0], [0.4, 0.035, 0.3], { round: 0.012, part: 'socle' }),
      turned([0, 0], [[0.25, 0.74], [0.29, 0.765], [0.29, 0.79], [0.255, 0.81], [0.255, 0.83], [0.32, 0.86], [0.335, 0.885], [0.32, 0.91]], { part: 'socle' }),
      slab([0, 0.95, 0], [0.37, 0.05, 0.33], { round: 0.012, part: 'socle' }),
    ];
  },
  /** Hageurne med hanker og blader */
  urn(v, o) {
    const n = o.flutes;
    const w = v(1, 0.06);
    const gadroon = (a, y) => (y > 0.12 && y < 0.52 ? 0.07 * Math.abs(Math.sin((a * n) / 2)) * Math.min(1, (y - 0.12) * 9, (0.52 - y) * 9) : 0);
    return [
      turned([0, 0], [[0.46, -0.86], [0.5, -0.84], [0.5, -0.8], [0.42, -0.76], [0.31, -0.64], [0.27, -0.5], [0.3, -0.38], [0.43, -0.2], [0.49, 0], [0.475, 0.16], [0.36, 0.36], [0.17, 0.5], [0.1, 0.56]].map(([r, y]) => [r * w, y]), { wave: gadroon, part: 'shaft' }),
      turned([0, 0], [[0.5 * w, -0.14], [0.525 * w, -0.12], [0.525 * w, -0.09], [0.5 * w, -0.07]], { part: 'socle' }),
      ...[-1, 1].map((s) => limb(soft([[s * 0.3, -0.52, 0, 0.035], [s * 0.52, -0.62, 0, 0.036], [s * 0.66, -0.46, 0, 0.036], [s * 0.6, -0.2, 0, 0.034], [s * 0.46, -0.08, 0, 0.036]]), { k: 0.03, part: 'skin' })),
      ...Array.from({ length: 9 }, (_, i) => {
        const a = -1.35 + (i / 8) * 2.7;
        const at = (y, r, t) => [Math.sin(a) * r * w, y, Math.cos(a) * r * w, t];
        return limb(soft([at(-0.4, 0.29, 0.02), at(-0.32, 0.35, 0.045), at(-0.24, 0.42, 0.04), at(-0.17, 0.48, 0.012)]), { k: 0.012, part: 'skin' });
      }),
      turned([0, 0], [[0.1, 0.54], [0.15, 0.57], [0.1, 0.6], [0.11, 0.68], [0.24, 0.74], [0.27, 0.77], [0.27, 0.8]], { part: 'socle' }),
      slab([0, 0.88, 0], [0.33, 0.08, 0.3], { part: 'socle' }),
    ];
  },
  /** Knute: en fri, moderne form */
  knot(v) {
    const [a, b] = [v(0.44, 0.03), v(0.17, 0.02)];
    const pts = Array.from({ length: 97 }, (_, i) => {
      const t = (i / 96) * TAU;
      const r = a + b * Math.cos(3 * t);
      return [Math.sin(2 * t) * r * 1.08, -0.2 - Math.cos(2 * t) * r * 1.08, 0.2 * Math.sin(3 * t), 0.115];
    });
    return [limb(pts, { k: 0.015, part: 'skin' }), limb([[0, 0.28, 0, 0.05], [0, 0.72, 0, 0.05]], { k: 0.03, part: 'socle' }), ...block(0.7, 0.42, 0.26, 0.32)];
  },
};

/** Overflaten på delene: hår, folder, fjær og stein. noise er core/noise.js. */
export function statueSkin(noise, { natural, age }) {
  return (x, y, z, part) => {
    let v = 0;
    if (part === 'hair') v = 0.006 * Math.sin(x * 62 + y * 38 + 3 * noise.simplex2(x * 4, y * 4));
    else if (part === 'curl') v = 0.006 * Math.sin((x - y * 0.7 + 0.05 * noise.simplex2(x * 7, y * 7)) * 120);
    else if (part === 'cloth') v = 0.016 * Math.sin((x * 0.75 + y) * 34 + 2.2 * noise.simplex2(x * 2.4, y * 2.4));
    else if (part === 'folds') v = 0.02 * Math.min(1, (y + 0.24) * 3) * Math.sin(Math.atan2(x, z + 0.05) * 13 + 2.6 * noise.simplex2(x * 1.6, y * 1.3) + 1.2 * Math.sin(y * 3));
    else if (part === 'mane') v = 0.007 * Math.sin((x * 0.6 - y) * 62 + 2 * noise.simplex2(x * 3, y * 3));
    else if (part === 'feather') {
      // Fjærene ligger i rader som takstein, med rund kant
      const w = 13;
      const row = Math.floor(y * w);
      const at = (r) => { const u = (((x * w * 0.9 + r * 0.5) % 1) + 1) % 1 - 0.5; return r + 0.55 + 0.95 * Math.sqrt(Math.max(0, 0.25 - u * u)) - y * w; };
      const near = at(row - 1);
      v = 0.016 * (1 - Math.max(0, near > 0 ? near : at(row)) );
    }
    else if (part === 'wing') v = 0.007 * Math.sin(Math.abs(x) * 74 + y * 17) * Math.min(1, Math.max(0, (y + 0.05) * 4));
    else if (part === 'rock') v = 0.03 * noise.simplex2(x * 5, y * 5 + z * 3);
    v += 0.004 * natural * noise.simplex2(x * 6 + z * 2, y * 6);
    if (age) {
      // Vær og vind tar det som stikker frem, og store flak kan være borte
      const chip = noise.simplex2(x * 2.3 + z * 1.5, y * 2.3 + 40);
      v = v * (1 - 0.7 * age) - age * 0.012 * (1 + noise.simplex2(x * 14, y * 14 + z * 9)) - Math.max(0, chip - (1 - 0.62 * age)) * 0.3;
    }
    return v;
  };
}
