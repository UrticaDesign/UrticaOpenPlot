// core/statues.js
// Figurene i «Statuer», modellert for programmet med formene i core/sculpt.js. Ingen bestemt statue er tegnet av.
// Hver figur står med midten i (0, 0) og er omtrent to enheter høy. natural: hvor mye hvert eksemplar skiller seg ut.

import { blob, limb, slab, soft, spin, turned } from './sculpt.js';

const TAU = Math.PI * 2;

/** Punktet på hårets flate i en retning fra midten av hodet. */
const onSkull = ([x, y, z], w, lift = 0) => {
  const l = Math.hypot(x, y, z) || 1;
  return [(x / l) * (0.292 * w + lift), -0.115 + (y / l) * (0.315 + lift), -0.085 + (z / l) * (0.335 + lift)];
};

/** En hårlokk som følger hodet fra én retning til en annen, i myke bølger. via: retningen lokken buer ut mot. */
function lock(from, to, via, w, { r = 0.03, waves = 2, swing = 0.05, lift = 0, n = 9, part }) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const d = [0, 1, 2].map((j) => from[j] * (1 - t) ** 2 + via[j] * 2 * t * (1 - t) + to[j] * t * t);
    // Bølgen går på tvers av lokken, langs hodet
    const side = [d[1] * (to[2] - from[2]) - d[2] * (to[1] - from[1]), d[2] * (to[0] - from[0]) - d[0] * (to[2] - from[2]), d[0] * (to[1] - from[1]) - d[1] * (to[0] - from[0])];
    const sl = Math.hypot(...side) || 1;
    const a = swing * Math.sin(t * Math.PI * waves) * Math.sin(t * Math.PI);
    const [x, y, z] = onSkull(d.map((q, j) => q + (side[j] / sl) * a), w, lift);
    pts.push([x, y, z, r * (0.75 + 0.5 * Math.sin(Math.min(1, t * 1.3) * Math.PI))]);
  }
  return limb(pts, { k: 0.014, part });
}

/**
 * Et hode med ansikt, med midten i (0, 0) og omtrent 0,8 høyt. Målene følger den klassiske tredelingen:
 * hårfeste, bryn, nesefot og hake ligger like langt fra hverandre, og øynene sitter midt i hodet.
 * hair: 'curls' (korte lokker) eller 'bun' (midtskill og knute i nakken).
 */
function headForms(v, hair) {
  const w = v(1, 0.04);
  // Mannshodet har bredere kjeve, tyngre bryn og større hake
  const strong = hair === 'curls' ? 1 : 0;
  const jaw = v(1 + 0.1 * strong, 0.04);
  const list = [
    // Hodeskallen, ansiktet og kjeven
    blob([0, -0.1, -0.07], [0.27 * w, 0.31, 0.33], { part: 'skin' }),
    blob([0, 0.09, 0.03], [0.2 * w, 0.28, 0.245], { k: 0.14, part: 'skin' }),
    blob([0, 0.33 + 0.008 * strong, 0.125 + 0.01 * strong], [0.088 * jaw, 0.072, 0.09], { k: 0.1, part: 'skin' }),
  ];
  for (const s of [-1, 1]) list.push(
    // Kjevelinjen fra øret til haken, kinnbeinet og brynbuen
    limb([[s * 0.185 * w, 0.12, -0.08, 0.05], [s * 0.118 * w * jaw, 0.25, 0.02, 0.045], [s * 0.045, 0.335, 0.1, 0.05]], { k: 0.1, part: 'skin' }),
    blob([s * 0.142, 0.08, 0.115], [0.08, 0.07, 0.085], { k: 0.13, part: 'skin' }),
    limb([[s * 0.205, -0.035, 0.15, 0.03], [s * 0.115, -0.07, 0.235 + 0.012 * strong, 0.03 + 0.004 * strong], [s * 0.035, -0.052, 0.258 + 0.01 * strong, 0.028 + 0.004 * strong]], { k: 0.07, part: 'skin' }),
    // Øyehulen, øyeeplet og lokkene
    blob([s * 0.108, 0.002, 0.33], [0.074, 0.046, 0.085], { cut: true, k: 0.05 }),
    blob([s * 0.108, 0.004, 0.208], [0.05, 0.05, 0.05], { k: 0.005, part: 'eye' }),
    // Iris og pupill er risset inn, slik romerske billedhuggere gjorde det
    blob([s * 0.108, 0.002, 0.2535], [0.021, 0.021, 0.006], { k: 0.003, part: 'iris' }),
    blob([s * 0.108, 0.0, 0.263], [0.008, 0.008, 0.01], { cut: true, k: 0.004 }),
    limb(soft([[s * 0.048, 0.018, 0.212, 0.008], [s * 0.076, -0.018, 0.242, 0.012], [s * 0.11, -0.03, 0.25, 0.013], [s * 0.144, -0.016, 0.232, 0.012], [s * 0.17, 0.014, 0.19, 0.008]], 4), { k: 0.01, part: 'lid' }),
    limb(soft([[s * 0.05, 0.02, 0.212, 0.007], [s * 0.08, 0.036, 0.236, 0.009], [s * 0.112, 0.04, 0.24, 0.009], [s * 0.144, 0.032, 0.224, 0.008], [s * 0.168, 0.015, 0.192, 0.007]], 4), { k: 0.012, part: 'skin' }),
    // Neseving og nesebor
    blob([s * 0.033, 0.152, 0.297], [0.019, 0.018, 0.026], { k: 0.022, part: 'skin' }),
    blob([s * 0.019, 0.177, 0.314], [0.009, 0.006, 0.012], { cut: true, k: 0.01 }),
    // Munnviken
    blob([s * 0.082, 0.238, 0.262], [0.012, 0.012, 0.014], { cut: true, k: 0.03 }),
  );
  list.push(
    // Neseryggen og nesetippen
    limb([[0, -0.05, 0.256 + 0.008 * strong, 0.024], [0, 0.05, 0.305 + 0.01 * strong, 0.022 + 0.003 * strong], [0, 0.125, 0.345 + 0.006 * strong, 0.024]], { k: 0.04, part: 'skin' }),
    blob([0, 0.137, 0.35], [0.028, 0.026, 0.03], { k: 0.025, part: 'skin' }),
    // Partiet rundt munnen, og leppene. Linjen mellom leppene tegnes der de to møtes
    blob([0, 0.232, 0.195], [0.105, 0.07, 0.085], { k: 0.08, part: 'skin' }),
    limb(soft([[-0.074, 0.238, 0.252, 0.008], [-0.03, 0.221, 0.283, 0.017], [0, 0.226, 0.29, 0.015], [0.03, 0.221, 0.283, 0.017], [0.074, 0.238, 0.252, 0.008]], 3), { k: 0.012, part: 'lip' }),
    limb(soft([[-0.066, 0.243, 0.252, 0.009], [-0.03, 0.254, 0.277, 0.02], [0.03, 0.254, 0.277, 0.02], [0.066, 0.243, 0.252, 0.009]], 3), { k: 0.012, part: 'lip2' }),
    blob([0, 0.292, 0.285], [0.055, 0.017, 0.04], { cut: true, k: 0.045 }),
  );
  // Ørene: en flat skål med fold langs kanten og flipp nederst
  for (const s of [-1, 1]) {
    const x = s * 0.268 * w;
    const rim = Array.from({ length: 9 }, (_, i) => {
      const a = -0.5 + (i / 8) * 3.9;
      return [x + s * (0.02 + 0.012 * Math.sin(a)), 0.03 - Math.cos(a) * 0.075, -0.05 - Math.sin(a) * 0.045, i > 6 ? 0.016 : 0.011];
    });
    list.push(
      blob([x + s * 0.006, 0.03, -0.05], [0.02, 0.072, 0.044], { k: 0.015, part: 'ear' }),
      limb(soft(rim, 3), { k: 0.008, part: 'ear' }),
      blob([x + s * 0.036, 0.02, -0.045], [0.012, 0.022, 0.013], { cut: true, k: 0.012 }),
    );
  }
  const names = ['hair', 'hair2'];
  if (hair === 'curls') {
    list.push(blob([0, -0.115, -0.085], [0.284 * w, 0.305, 0.325], { k: 0.02, part: 'hair' }));
    // Korte lokker i rader fra issen og ned mot pannen, som takstein. Hver lokk buer som et komma
    let n = 0;
    for (let row = 0; row < 7; row++) {
      const up = 1.32 - row * 0.2;
      const count = Math.round(5 + row * 2.2);
      for (let i = 0; i < count; i++) {
        const a = -2.05 + ((i + (row % 2) * 0.5) / count) * 4.1 + v(0, 0.03);
        const at = (da, du) => [Math.sin(a + da) * Math.cos(up + du), -Math.sin(up + du), Math.cos(a + da) * Math.cos(up + du)];
        const bend = (n % 2 ? 1 : -1) * 0.14;
        if (up < 0.2 && Math.abs(a) < 0.95) continue;
        list.push(lock(at(0, 0.06), at(bend, -0.2), at(bend * 1.4, -0.06), w, { r: v(0.036, 0.004), waves: 1, swing: 0.02, lift: 0.012, n: 5, part: names[n++ % 2] }));
      }
    }
    // Lokkene foran ørene
    for (const s of [-1, 1]) list.push(lock([s * 0.86, -0.2, 0.46], [s * 0.93, 0.3, 0.3], [s * 0.98, 0.05, 0.5], w, { r: 0.03, waves: 1, swing: 0.03, n: 5, part: 'hair2' }));
  } else {
    list.push(blob([0, -0.115, -0.085], [0.292 * w, 0.325, 0.34], { k: 0.02, part: 'hair' }));
    // Midtskill: lokkene går fra skillen, i bølger over tinningen og øret, og samles i nakken
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) {
      const t = i / 11;
      const up = 0.4 + t * 1.45;
      const from = [s * 0.07, -Math.sin(up), Math.cos(up)];
      const to = [s * (0.75 - t * 0.35), 0.45 - t * 0.55, -0.7];
      const via = [s * (1.05 - t * 0.2), -0.05 - t * 0.6, 0.6 - t * 0.8];
      list.push(lock(from, to, via, w, { r: 0.03, waves: 3, swing: v(0.06, 0.012) * (1 - t * 0.4), lift: 0.03, n: 9, part: names[(i + (s > 0)) % 2] }));
    }
    // Knuten bak på hodet, snodd
    list.push(blob([0, -0.02, -0.47], [0.17, 0.16, 0.15], { k: 0.03, part: 'hair' }));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      list.push(limb(soft(Array.from({ length: 7 }, (_, j) => {
        const b = a + j * 0.5;
        const r = 0.02 + j * 0.02;
        return [Math.sin(b) * 0.15 * Math.cos(j * 0.25 - 0.75), -0.02 + Math.sin(j * 0.25 - 0.75) * 0.15, -0.47 - Math.cos(b) * 0.14 * Math.cos(j * 0.25 - 0.75), 0.032];
      }), 3), { k: 0.012, part: names[i % 2] }));
    }
  }
  return list;
}
const put = (list, x, y, k, z = 0) => list.map(({ near, remap, ...q }) => (remap
  ? remap(([a, b, c, r]) => [x + a * k, y + b * k, z + c * k, r * k], { k: q.k * k })
  : { ...q, k: q.k * k, box: [x + q.box[0] * k, y + q.box[1] * k, q.box[2] * k], d: (a, b, c) => q.d((a - x) / k, (b - y) / k, (c - z) / k) * k }));

/** En sokkel: rund med profil, eller firkantet. */
const socle = (y, r, h) => turned([0, 0], [[r * 0.8, y], [r * 0.78, y + h * 0.16], [r * 0.6, y + h * 0.26], [r * 0.56, y + h * 0.55], [r * 0.78, y + h * 0.72], [r * 0.98, y + h * 0.8], [r, y + h * 0.82], [r, y + h]], { part: 'socle' });
const block = (y, w, h, d = w) => [slab([0, y + h * 0.4, 0], [w * 0.92, h * 0.4, d * 0.92], { part: 'socle' }), slab([0, y + h * 0.88, 0], [w, h * 0.14, d], { part: 'socle' })];

export const STATUES = {
  /** Byste: hode, hals og skuldre på en rund sokkel */
  bust(v, o) {
    const turn = v(-0.32, 0.14);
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
  /** Hestehode på sokkel, sett fra siden */
  horse(v) {
    const names = ['mane', 'mane2'];
    // Manken følger nakken, og lokkene faller i bølger ned over halsen
    const crest = (t) => [0.235 + 0.22 * Math.sin(t * 2.1), -0.62 + t * 1.04];
    const mane = Array.from({ length: 16 }, (_, i) => {
      const [x, y] = crest(i / 15);
      const long = v(1, 0.12) * (0.6 + 0.5 * Math.sin((i / 15) * Math.PI));
      const sway = v(0, 0.02);
      return limb(soft([[x + 0.04, y - 0.03, 0.0, 0.036], [x - 0.03 * long, y + 0.06 * long, 0.09, 0.04], [x - 0.07 * long + sway, y + 0.16 * long, 0.13, 0.032], [x - 0.09 * long - sway, y + 0.26 * long, 0.142, 0.022], [x - 0.13 * long, y + 0.34 * long, 0.135, 0.01]], 3), { k: 0.012, part: names[i % 2] });
    });
    mane.push(limb(Array.from({ length: 9 }, (_, i) => [...crest(i / 8).map((q, j) => q + (j ? 0 : 0.03)), 0, 0.055]), { k: 0.03, part: 'mane' }));
    const forelock = [-1, 0, 1].map((i) => limb(soft([[0.1 + i * 0.012, -0.64, 0.03 + i * 0.03, 0.03], [0.03 + i * 0.02, -0.6, 0.07 + i * 0.03, 0.03], [-0.03 + i * 0.03, -0.53 + Math.abs(i) * 0.02, 0.1 + i * 0.02, 0.012]], 3), { k: 0.012, part: names[(i + 1) % 2] }));
    return [
      ...spin([
        // Skallen fra nakken til mulen, og den runde kjeven
        limb(soft([[0.1, -0.5, 0, 0.15], [-0.08, -0.36, 0, 0.122], [-0.26, -0.16, 0, 0.082], [-0.4, 0.0, 0, 0.074]]), { k: 0.07, flat: 0.78, part: 'skin' }),
        blob([0.02, -0.33, 0.035], [0.145, 0.16, 0.15], { k: 0.035, part: 'skin' }),
        limb([[0.0, -0.22, 0, 0.07], [-0.2, -0.1, 0, 0.068], [-0.37, 0.07, 0, 0.045]], { k: 0.09, flat: 0.8, part: 'skin' }),
        // Mulen med overleppe, underleppe og hake
        blob([-0.425, 0.02, 0], [0.072, 0.08, 0.075], { k: 0.05, part: 'lip' }),
        blob([-0.415, 0.115, 0], [0.05, 0.034, 0.05], { k: 0.03, part: 'lip2' }),
        limb([[-0.5, 0.082, 0.07, 0.007], [-0.42, 0.088, 0.085, 0.008], [-0.34, 0.06, 0.08, 0.008], [-0.3, 0.02, 0.07, 0.005]], { cut: true, k: 0.012 }),
        // Neseboret: en åpning formet som et komma, med en fold rundt
        limb(soft([[-0.435, -0.045, 0.062, 0.012], [-0.47, -0.02, 0.058, 0.014], [-0.465, 0.02, 0.06, 0.013], [-0.44, 0.03, 0.062, 0.01]], 3), { k: 0.012, part: 'skin' }),
        blob([-0.452, -0.008, 0.075], [0.014, 0.026, 0.02], { cut: true, k: 0.012, turn: 0.4 }),
        // Kinnbeinet under øyet, og buen over det
        limb([[-0.03, -0.375, 0.1, 0.024], [-0.13, -0.29, 0.085, 0.017], [-0.22, -0.2, 0.07, 0.01]], { k: 0.04, part: 'skin' }),
        limb(soft([[-0.085, -0.475, 0.085, 0.018], [-0.04, -0.51, 0.115, 0.024], [0.02, -0.5, 0.125, 0.024], [0.06, -0.455, 0.115, 0.018]], 3), { k: 0.03, part: 'skin' }),
        // Øyet med lokk over og under
        blob([-0.012, -0.455, 0.098], [0.046, 0.04, 0.04], { k: 0.006, part: 'eye' }),
        limb(soft([[-0.066, -0.452, 0.1, 0.008], [-0.03, -0.486, 0.128, 0.011], [0.01, -0.484, 0.131, 0.011], [0.044, -0.45, 0.112, 0.008]], 3), { k: 0.008, part: 'skin' }),
        limb(soft([[-0.064, -0.448, 0.1, 0.006], [-0.025, -0.424, 0.126, 0.008], [0.012, -0.426, 0.127, 0.008], [0.044, -0.448, 0.112, 0.006]], 3), { k: 0.008, part: 'skin' }),
        // Halsen: bred nederst, med struperøret foran
        limb(soft([[0.16, -0.5, -0.02, 0.17], [0.28, -0.2, -0.02, 0.2], [0.27, 0.15, -0.02, 0.27], [0.16, 0.5, -0.02, 0.36]]), { k: 0.12, flat: 0.7, part: 'skin' }),
        limb([[0.06, -0.2, 0.06, 0.04], [0.02, 0.1, 0.09, 0.04], [-0.06, 0.42, 0.1, 0.04]], { k: 0.09, part: 'skin' }),
        // Ørene: spisse, og hule foran
        ...[[0.06, 0.05, 0.04], [0.17, -0.06, 0.17]].flatMap(([x, z, tip]) => [
          limb([[x, -0.64, z, 0.05], [x - 0.005, -0.75, z + 0.008, 0.042], [tip - 0.02, -0.86, z, 0.01]], { k: 0.03, part: 'skin' }),
          limb([[x - 0.012, -0.68, z + 0.045, 0.02], [x - 0.016, -0.76, z + 0.045, 0.02], [tip - 0.026, -0.83, z + 0.03, 0.006]], { cut: true, k: 0.012 }),
        ]),
        ...forelock,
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
        blob([-0.076, -0.62, 0.29], [0.007, 0.018, 0.006], { k: 0.003, part: 'iris' }),
        blob([0.076, -0.62, 0.29], [0.007, 0.018, 0.006], { k: 0.003, part: 'iris' }),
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
        blob([s * 0.13, -0.43, 0.298], [0.027, 0.027, 0.01], { k: 0.003, part: 'iris' }),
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
      return [blob([s * 0.27, -0.76, 0.1], [0.165, 0.165, 0.16], { k: 0.01, part: 'socle' }), limb(pts, { k: 0.012, part: 'scroll' }), blob([s * 0.27, -0.76, 0.27], 0.03, { k: 0.01, part: 'scroll' })];
    };
    return [
      // Annenhver rille er sin egen del, så kanten mellom dem kan tegnes
      { ...turned([0, 0], [[0.2, -0.68], [0.205, -0.3], [0.235, 0.4], [0.245, 0.76]], { wave: flute, part: 'shaft' }), parts: ['shaft2'], pick: (x, y, z) => (Math.floor(((Math.atan2(x, z) * n) / Math.PI - 1) / 2) % 2 ? 'shaft2' : 'shaft') },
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
    else if (part === 'feather' || part === 'wing') {
      // Fjærene ligger som takstein: hver fjær er rund nederst og ligger over raden under
      const [wx, wy] = part === 'wing' ? [20, 5.5] : [11.5, 12];
      const row = Math.floor(y * wy);
      const one = (r) => {
        const u = ((((Math.abs(x) * wx + r * 0.5) % 1) + 1) % 1) - 0.5;
        const t = y * wy - r;
        const long = 1.1 + 0.8 * Math.sqrt(Math.max(0, 1 - 4 * u * u));
        return t >= 0 && t < long ? 0.25 + 0.75 * (t / long) ** 2 : 0;
      };
      v = 0.03 * Math.max(one(row), one(row - 1));
    }
    else if (part === 'rock') v = 0.03 * noise.simplex2(x * 5, y * 5 + z * 3);
    // Søyler og sokler er hugget rette: de får bare litt ujevnhet
    v += (part === 'shaft' || part === 'socle' ? 0.001 : 0.004) * natural * noise.simplex2(x * 6 + z * 2, y * 6);
    if (age) {
      // Vær og vind tar det som stikker frem, og store flak kan være borte
      const chip = noise.simplex2(x * 2.3 + z * 1.5, y * 2.3 + 40);
      v = v * (1 - 0.7 * age) - age * 0.012 * (1 + noise.simplex2(x * 14, y * 14 + z * 9)) - Math.max(0, chip - (1 - 0.62 * age)) * 0.3;
    }
    return v;
  };
}
