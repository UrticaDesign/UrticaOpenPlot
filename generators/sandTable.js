// generators/sandTable.js
// Kinetisk sandbord: en magnet under bordet trekker en stålkule gjennom sanden, og kulen løftes aldri. Hele tegningen
// er derfor én eneste linje. Kulen går i en form som vokser eller krymper litt for hver runde mens den vris.

import { spin, ring, clipToCircle, TAU, DEG } from '../core/machine.js';

/** Formene som lukkede kurver med største radius 1: u (0–1) → [x, y]. */
const star = (n, deep) => (u) => {
  const k = u * n * 2;
  const i = Math.floor(k);
  const at = (j) => {
    const r = j % 2 ? deep : 1;
    return [r * Math.sin((j * Math.PI) / n), -r * Math.cos((j * Math.PI) / n)];
  };
  const [[ax, ay], [bx, by]] = [at(i), at(i + 1)];
  return [ax + (bx - ax) * (k - i), ay + (by - ay) * (k - i)];
};
const petals = (n, deep) => (u) => {
  const r = 1 - (1 - deep) * (0.5 - 0.5 * Math.cos(n * u * TAU));
  return [r * Math.sin(u * TAU), -r * Math.cos(u * TAU)];
};
const heart = (() => {
  const at = (u, size) => {
    const t = u * TAU;
    return [(16 * Math.sin(t) ** 3) / size, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5) / size];
  };
  const far = Math.max(...Array.from({ length: 720 }, (_, i) => Math.hypot(...at(i / 720, 1))));
  return (u) => at(u, far);
})();
/** Kochs snøfnugg etter tre delinger, med lik fart langs kanten. */
const snowflake = (() => {
  let pts = [0, 1, 2, 3].map((i) => [Math.sin((i * TAU) / 3), -Math.cos((i * TAU) / 3)]);
  for (let k = 0; k < 3; k++) {
    const next = [pts[0]];
    for (let i = 0; i + 1 < pts.length; i++) {
      const [[ax, ay], [bx, by]] = [pts[i], pts[i + 1]];
      const [dx, dy] = [(bx - ax) / 3, (by - ay) / 3];
      const tip = spin([dx, dy], -Math.PI / 3);
      next.push([ax + dx, ay + dy], [ax + dx + tip[0], ay + dy + tip[1]], [ax + 2 * dx, ay + 2 * dy], [bx, by]);
    }
    pts = next;
  }
  return (u) => {
    const k = Math.min(pts.length - 2, Math.floor(u * (pts.length - 1)));
    const t = u * (pts.length - 1) - k;
    return [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * t, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * t];
  };
})();

const FORMS = {
  spiral: () => (u) => [Math.sin(u * TAU), -Math.cos(u * TAU)],
  polygon: (n) => star(n, Math.cos(Math.PI / n)),
  star: (n, deep) => star(n, deep),
  petals: (n, deep) => petals(n, deep),
  heart: () => heart,
  snowflake: () => snowflake,
};
const hasPoints = { form: ['polygon', 'star', 'petals'] };

export const meta = {
  id: 'sandTable',
  name: 'Kule i sand (sandbord)',
  category: 'Fysikk og felt',
  seedless: true,
  series: () => ['form', Object.keys(FORMS)],
  fileVariant: 'form',
  starts: [
    { name: 'Vridd blomst', params: {} },
    { name: 'Virvel av mangekanter', params: { form: 'polygon', points: 5, twistDeg: 3, grooveMm: 2 } },
    { name: 'Ut og inn igjen', params: { form: 'petals', points: 6, twistDeg: 3, back: true, grooveMm: 5 } },
    { name: 'Snøfnugg', params: { form: 'snowflake', twistDeg: 0, grooveMm: 2.6 } },
    { name: 'Småløkker utover', params: { form: 'spiral', loops: 24.5, loopMm: 7, grooveMm: 7 } },
  ],
  params: [
    { key: 'form', label: 'Formen kulen går i', type: 'select', options: Object.keys(FORMS), labels: { spiral: 'Spiral', polygon: 'Mangekant', star: 'Stjerne', petals: 'Blomst', heart: 'Hjerte', snowflake: 'Snøfnugg' }, default: 'petals' },
    { key: 'points', label: 'Antall blader eller hjørner', type: 'range', min: 3, max: 24, step: 1, default: 8, showIf: hasPoints },
    { key: 'deepPct', label: 'Hvor dypt det går inn mellom dem (%)', type: 'range', min: 0, max: 80, step: 1, default: 24, showIf: { form: ['star', 'petals'] } },
    { key: 'grooveMm', label: 'Avstand mellom sporene (mm)', type: 'range', min: 0.5, max: 15, step: 0.1, default: 2 },
    { key: 'twistDeg', label: 'Vri per runde (°)', type: 'range', min: -30, max: 30, step: 0.25, default: 1.5 },
    { key: 'loops', label: 'Småløkker per runde', type: 'range', min: 0, max: 60, step: 0.5, default: 0 },
    { key: 'loopMm', label: 'Størrelse på småløkkene (mm)', type: 'range', min: 0.5, max: 25, step: 0.5, default: 5, showIf: (p) => p.loops > 0 },
    { key: 'back', label: 'Kulen går ut og så inn igjen', type: 'checkbox', default: false, help: 'Formen vris videre samme vei på vei inn, så sporene krysser hverandre.' },
    { key: 'border', label: 'Tegn kanten på bordet', type: 'checkbox', default: true },
  ],
};

export function generate({ boundsMm: b, params: p }) {
  const [cx, cy, R] = [b.x + b.w / 2, b.y + b.h / 2, (Math.min(b.w, b.h) / 2) * 0.98];
  const shape = (FORMS[p.form] || FORMS.spiral)(Math.round(p.points), 1 - p.deepPct / 100);
  const loop = p.loops > 0 ? p.loopMm : 0;
  const far = R - 3 - loop;
  const rounds = Math.max(1, far / p.grooveMm);
  // Fram til kanten, en hel runde langs den, og eventuelt tilbake
  const legs = p.back ? [[0, 1], [1, 1], [1, 0]] : [[0, 1], [1, 1]];
  const pl = [];
  let u = 0;
  let twist = 0;
  for (const [from, to] of legs) {
    const way = from === to ? 0 : 1;
    const turns = from === to ? 1 : rounds;
    const per = Math.max(240, Math.ceil(p.loops * 28));
    const n = Math.min(60000, Math.ceil(turns * per));
    for (let i = pl.length ? 1 : 0; i <= n; i++) {
      const t = i / n;
      const now = u + t * turns;
      const r = far * (from + (to - from) * t);
      let q = shape(now - Math.floor(now)).map((v) => v * r);
      q = spin(q, twist + way * t * turns * p.twistDeg * DEG);
      // Nær midten er løkkene mindre, så sanden der ikke blir et svart hull
      const small = Math.min(loop, 0.5 + r * 0.45);
      if (loop) q = [q[0] + small * Math.cos(now * p.loops * TAU), q[1] + small * Math.sin(now * p.loops * TAU)];
      pl.push([cx + q[0], cy + q[1]]);
    }
    u += turns;
    twist += way * turns * p.twistDeg * DEG;
  }
  const layers = [{ layerIndex: 0, name: 'Kulens spor', keepRetrace: true, polylines: clipToCircle([pl], cx, cy, R) }];
  if (p.border) layers.push({ layerIndex: 1, name: 'Kant', polylines: [ring(cx, cy, R)] });
  return layers;
}
