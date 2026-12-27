// core/echinoParts.js
// Byggeklossene til kråkeboller og slektninger (core/seaUrchins.js og core/seaStars.js). En del av et dyr er
// { ring, z, lines, round, holes, facing, sharp } der ring er omrisset, z er høyden (størst er nærmest), og lines er
// linjene inni den: [[lag, linje], …]. En del uten ring er bare tynne streker. DOM-fri.

const TAU = Math.PI * 2;
export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Omrisset av et bånd langs path. width(t): halv bredde, t fra 0 til 1. tip: 'round', 'flat' eller 'point'. */
export function band(path, width, tip = 'round') {
  const n = path.length - 1;
  const left = [];
  const right = [];
  let last = [0, -1];
  for (let i = 0; i <= n; i++) {
    const [a, b] = [path[Math.max(0, i - 1)], path[Math.min(n, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l > 1e-9) last = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    const w = width(i / n);
    left.push([path[i][0] + last[1] * w, path[i][1] - last[0] * w]);
    right.push([path[i][0] - last[1] * w, path[i][1] + last[0] * w]);
  }
  const end = [];
  const w = width(1);
  if (tip === 'round' && w > 0) for (const a of [0.45, 0.9, 1.35, 1.8, 2.25, 2.7]) {
    const [c, s] = [Math.cos(a), Math.sin(a)];
    end.push([path[n][0] + last[1] * w * c + last[0] * w * s, path[n][1] - last[0] * w * c + last[1] * w * s]);
  }
  const ring = [...left, ...end, ...right.reverse()];
  return [...ring, ring[0]];
}

/** En bue som starter i from med retningen a og dreier litt for hvert steg. turn(t): radianer per lengde. */
export function curve(from, a, length, turn, steps = 24) {
  const out = [from];
  let [x, y] = from;
  for (let i = 0; i < steps; i++) {
    a += turn((i + 0.5) / steps) * (length / steps);
    out.push([x += (Math.cos(a) * length) / steps, y += (Math.sin(a) * length) / steps]);
  }
  return out;
}
/** Punktet på en linje ved t (0–1), og retningen der. */
export function along(path, t) {
  const n = path.length - 1;
  const f = clamp(t, 0, 1) * n;
  const i = Math.min(n - 1, Math.floor(f));
  const [a, b] = [path[i], path[i + 1]];
  return { p: [mix(a[0], b[0], f - i), mix(a[1], b[1], f - i)], a: Math.atan2(b[1] - a[1], b[0] - a[0]) };
}
export const circle = ([x, y], r, n = 18, turn = 0) => Array.from({ length: n + 1 }, (_, i) => [x + r * Math.cos(turn + (i / n) * TAU), y + r * Math.sin(turn + (i / n) * TAU)]);

const bell = (x, w) => Math.exp(-((x / w) ** 2));
/** Halv bredde langs en pigg, fra festet (t = 0) til spissen (1), der 1 er den største bredden. */
const PROFILES = {
  // Smal ved leddet, en krage like over, og så jevnt spissere
  point: (t) => (0.8 + 0.2 * bell(t - 0.08, 0.06)) * (1 - 0.82 * t ** 1.25),
  // Kort og butt, nesten like tykk hele veien
  peg: (t) => (0.7 + 0.3 * bell(t - 0.1, 0.08)) * (1 - 0.25 * t ** 2),
  // Som et penneskaft: smal hals, tykkest nederst på skaftet, og en tverr ende som er litt utvidet
  blunt: (t) => 0.55 + 0.45 * clamp((t - 0.05) * 9, 0, 1) - 0.5 * clamp(t - 0.15, 0, 1) + 0.1 * clamp((t - 0.95) * 20, 0, 1),
  // Som en griffel: hals, og så bredere mot en flat og avrundet ende
  paddle: (t) => 0.42 + 0.58 * clamp((t - 0.04) * 1.5, 0, 1) ** 0.6 - 0.22 * clamp((t - 0.86) * 7, 0, 1) ** 2,
  club: (t) => 0.32 + 0.68 * clamp((t - 0.28) * 3.2, 0, 1) ** 0.8 * Math.sqrt(clamp((1.01 - t) * 3.4, 0, 1)),
};
export const SPINE_SHAPES = Object.keys(PROFILES);

/**
 * En pigg fra base til tip på arket. Smale pigger blir én strek.
 * shape: se PROFILES. bend: hvor mye den bøyer av (del av lengden). thorns: rader med torner. facet: en kant langs piggen
 */
export function spine(base, tip, { w, z, shape = 'point', mm, stripes = 0, ridges = 0, thorns = 0, facet = false, bend = 0, fantasy = 0, form = '', rng }) {
  const [dx, dy] = [tip[0] - base[0], tip[1] - base[1]];
  const l = Math.hypot(dx, dy);
  const a = Math.atan2(dy, dx);
  const out = [];
  const steps = Math.abs(bend) > 0.01 && l * mm > 1.5 ? 10 : 8;
  const path = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const off = bend * l * t * t;
    return [base[0] + dx * t - Math.sin(a) * off, base[1] + dy * t + Math.cos(a) * off];
  });
  if (w * 2 * mm < 0.55 || l < 1e-6) out.push({ z, lines: [['spines', Math.abs(bend) * l * mm > 0.08 ? path.filter((_, i) => i % 2 === 0) : [path[0], path.at(-1)]]] });
  else {
    const profile = PROFILES[shape];
    // Ingen pigg er dreid på en benk: tykkelsen skifter litt, og festet er rundt
    const [p1, p2, p3] = [rng.range(0, TAU), rng.range(5, 9), shape === 'point' ? 0.02 : 0.055];
    const wide = (t) => w * Math.max(0.06, profile(t)) * (1 + p3 * (Math.sin(p1 + t * p2) + 0.5 * Math.sin(p1 * 3 + t * p2 * 2.7))) * Math.sqrt(clamp(0.12 + t * 30, 0, 1));
    const fine = [0, 0.005, 0.014, 0.03, ...Array.from({ length: 20 }, (_, i) => 0.06 + i * 0.0465), 0.97, 0.985, 0.995, 1].map((t) => ({ t, p: along(path, t).p }));
    const lines = [];
    const edge = (t, k) => {
      const q = along(path, t);
      return [q.p[0] - Math.sin(q.a) * wide(t) * k, q.p[1] + Math.cos(q.a) * wide(t) * k];
    };
    const cross = (t) => {
      const { a: turn } = along(path, t);
      return [-1, -0.5, 0, 0.5, 1].map((k) => { const q = edge(t, k); return [q[0] + Math.cos(turn) * w * 0.35 * (1 - k * k), q[1] + Math.sin(turn) * w * 0.35 * (1 - k * k)]; });
    };
    // Kragen nederst på piggen, og lyse og mørke ringer hos arter som har det
    if (l > w * 4 && w * mm > 0.8) lines.push(['fine', cross(0.07)]);
    // Ringene er aldri helt jevne: de blir tettere mot enden
    for (let i = 1; i <= stripes; i++) {
      const t = 0.1 + 0.86 * (i / (stripes + 1)) ** 0.85;
      lines.push(['fine', cross(t)], ['fine', cross(t + 0.028)]);
    }
    if (facet && w * mm > 0.9) lines.push(['fine', Array.from({ length: 9 }, (_, j) => edge(mix(0.12, 0.93, j / 8), facet))]);
    if (ridges && w * mm > 1.1) for (let i = 0; i < ridges; i++) {
      const k = ((i + 0.5) / ridges) * 2 - 1;
      lines.push(['fine', Array.from({ length: 7 }, (_, j) => edge(mix(shape === 'club' ? 0.42 : 0.14, 0.93, j / 6), k * 0.86))]);
    }
    if (thorns && w * mm > 0.7) for (let i = 0; i < thorns; i++) {
      // Rader med små torner langs skaftet, forskjøvet fra rad til rad
      const k = Math.sin((((i + 0.5) / thorns) * 2 - 1) * 1.25) * 0.9;
      const every = Math.max(0.05, 1.5 / (l * mm));
      for (let t = 0.16 + (i % 2) * every * 0.5; t < 0.95; t += every) lines.push(['fine', [edge(t, k), edge(Math.min(0.97, t + every * 0.42), k * 1.04)]]);
    }
    out.push({ ring: band(fine.map((q) => q.p), (u) => wide(fine[Math.round(u * (fine.length - 1))].t), shape === 'point' ? 'point' : shape === 'blunt' ? 'flat' : 'round'), z, key: 'spines', lines });
  }
  if (fantasy > 0) out.push(...dream(path, l, a, { fantasy, form, z, mm, w, rng }));
  return out;
}

/** Fantasi i enden av en pigg eller en arm: kvister eller spiraler. */
export function dream(path, l, a, { fantasy, form, z, mm, w = 0, rng }) {
  const out = [];
  const tip = path[path.length - 1];
  const line = (pl) => out.push({ z: z + 0.001, lines: [['spines', pl]] });
  if (form === 'twigs') {
    const n = Math.round(1 + 3 * fantasy);
    for (let i = 0; i < n; i++) for (const d of [-1, 1]) {
      const { p } = along(path, 0.95 - i * 0.2);
      const long = l * 0.34 * fantasy * (0.55 + 0.2 * i) * rng.range(0.8, 1.2);
      if (long * mm < 0.7) continue;
      const twig = curve(p, a + d * 0.75, long, () => (-d * 0.5) / Math.max(long, 1e-6), 5);
      line(twig);
      if (fantasy > 0.5 && long * mm > 2.5) line(curve(along(twig, 0.55).p, a + d * 1.5, long * 0.45, () => 0, 2));
    }
  }
  if (form === 'curls') {
    const r = Math.max(l * 0.2, w * 1.5) * (0.35 + 0.65 * fantasy);
    if (r * mm > 0.5) {
      const d = rng.random() < 0.5 ? 1 : -1;
      const turns = 1.2 + 1.3 * fantasy;
      const n = Math.round(turns * 16);
      const mid = [tip[0] - Math.sin(a) * d * r, tip[1] + Math.cos(a) * d * r];
      line(Array.from({ length: n + 1 }, (_, i) => {
        const [t, q] = [a - (d * Math.PI) / 2 + (d * i * turns * TAU) / n, r * (1 - (0.88 * i) / n)];
        return [mid[0] + Math.cos(t) * q, mid[1] + Math.sin(t) * q];
      }));
    }
  }
  return out;
}
