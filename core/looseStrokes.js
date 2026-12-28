// core/looseStrokes.js
// Løs, åpen og leken skyggelegging. Gjør vanlige skraveringslinjer om til strøk med luft imellom, til ett sikksakk uten å løfte
// pennen, eller til rekker av løkker. Brukes både av fyllmønstrene (fillEngine.js) og av lys og skygge (shade.js). DOM-fri.

import { length, resample } from './polyline.js';

const TAU = Math.PI * 2;

export const LOOSE_STYLES = ['loose', 'scribble', 'loops'];
export const LOOSE_LABELS = {
  loose: 'Løse, åpne strøk',
  scribble: 'Sikksakk uten å løfte pennen',
  loops: 'Lekne løkker og krøller',
};
export const isLoose = (style) => LOOSE_STYLES.includes(style);

/** Hvor langt fra hverandre linjene under må ligge, i forhold til valgt avstand, for at skyggen skal bli luftig. */
export const LOOSE_GAP = { loose: 1.4, scribble: 1.3, loops: 2.8 };

/**
 * lines: skraveringslinjer, ordnet side om side. o:
 *   style, sp (avstand i mm), rand () → 0–1
 *   inside(x, y): strekene holder seg der dette er sant
 *   tone(x, y): 0–1, hvor mørkt det er (større løkker og færre hull der det er mørkt)
 */
export function loosen(lines, { style, sp, rand, inside = () => true, tone = () => 0.7 }) {
  const long = lines.filter((pl) => pl.length > 1 && length(pl) > sp * 0.8);
  let out;
  if (style === 'loops') out = long.flatMap((pl) => coil(pl, sp, rand, tone));
  else if (style === 'scribble') out = zigzag(long, sp, rand, inside);
  else out = long.flatMap((pl) => strokes(pl, sp, rand, tone));
  return out.flatMap((pl) => keep(pl, inside)).filter((pl) => length(pl) > sp * 0.6);
}

/** Bitene av linjen som ligger innenfor. */
function keep(pl, inside) {
  const out = [];
  let run = [];
  for (const q of pl) {
    if (inside(q[0], q[1])) run.push(q);
    else {
      if (run.length > 1) out.push(run);
      run = [];
    }
  }
  if (run.length > 1) out.push(run);
  return out;
}

/** Ett strøk med litt bue og litt skjev retning, som når hånden svinger rundt albuen. */
function swing(pts, rand, sp) {
  const len = length(pts);
  const [mx, my] = pts[pts.length >> 1];
  const turn = (rand() - 0.5) * Math.min(0.16, (sp * 1.6) / Math.max(len, 1));
  const bow = (rand() - 0.35) * Math.min(len * 0.05, sp * 0.7);
  const [a, b] = [pts[0], pts.at(-1)];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  return pts.map(([x, y], i) => {
    const d = bow * Math.sin((Math.PI * i) / (pts.length - 1));
    return [mx + (x - mx) * c - (y - my) * s + n[0] * d, my + (x - mx) * s + (y - my) * c + n[1] * d];
  });
}

/** Linjen deles i strøk med ulik lengde og luft imellom. Noen strøk uteblir, mest der det er lyst. */
function strokes(pl, sp, rand, tone) {
  const pts = resample(pl, Math.min(0.8, Math.max(0.25, sp * 0.4)));
  const step = length(pl) / Math.max(1, pts.length - 1);
  const out = [];
  let i = Math.floor((rand() * sp * 1.6) / step);
  while (i < pts.length - 2) {
    const n = Math.max(3, Math.round(((9 + 22 * rand()) * Math.max(sp, 0.7)) / step));
    // En kort rest tas med i dette strøket, så det ikke blir smuler i enden
    const end = pts.length - i - n < n * 0.35 ? pts.length - Math.floor((rand() * sp * 1.6) / step) : i + n;
    const run = pts.slice(i, end);
    if (run.length > 2 && rand() > 0.22 - 0.2 * tone(...run[run.length >> 1])) out.push(swing(run, rand, sp));
    i = end + Math.max(1, Math.round(((0.5 + 1.6 * rand()) * sp) / step));
  }
  return out;
}

/** Løkker på rad langs linjen, som når man skriver «eeee». */
function coil(pl, sp, rand, tone) {
  const pts = resample(pl, 0.2);
  if (pts.length < 4) return [];
  const out = [];
  const phase = rand() * TAU;
  let a = rand() * TAU;
  let grow = 0.8 + rand() * 0.4;
  let goal = grow;
  for (let i = 0; i < pts.length; i++) {
    const [p, q] = [pts[Math.max(0, i - 2)], pts[Math.min(pts.length - 1, i + 2)]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const [ux, uy] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    const step = i ? Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) : 0;
    const turns = (step / (sp * 2.1)) * TAU;
    const parts = Math.max(1, Math.ceil(turns / 0.45));
    for (let k = 1; k <= parts; k++) {
      a += turns / parts;
      if (a > TAU) {
        a -= TAU;
        goal = 0.65 + rand() * 0.7;
      }
      grow += (goal - grow) * 0.12;
      const r = sp * 1.2 * grow * (0.55 + 0.6 * tone(...pts[i]));
      const f = k / parts;
      const [x, y] = i ? [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f] : pts[0];
      const sway = Math.sin((i * 0.2) / (sp * 9) + phase) * sp * 0.4;
      const [u, v] = [r * Math.cos(a), r * Math.sin(a) + sway];
      out.push([x + ux * u - uy * v, y + uy * u + ux * v]);
    }
  }
  return [out];
}

/** Nabolinjer bindes sammen i endene, fram og tilbake. Pennen løftes av og til, og der det ikke er plass til bindestreken. */
function zigzag(raw, sp, rand, inside) {
  // Vendingene kommer litt innenfor kanten, på litt ulike steder, så bindestrekene får plass
  const lines = raw.map((pl) => {
    const pts = resample(pl, Math.min(0.8, Math.max(0.2, sp * 0.3)));
    const step = length(pl) / Math.max(1, pts.length - 1);
    const [a, b] = [0, 1].map(() => Math.round(((0.35 + 0.7 * rand()) * sp) / step));
    return pts.length - a - b > 2 ? pts.slice(a, pts.length - b) : pts;
  });
  const reach = sp * 3.2;
  const key = (x, y) => `${Math.floor(x / reach)},${Math.floor(y / reach)}`;
  const ends = new Map();
  lines.forEach((pl, i) => [pl[0], pl.at(-1)].forEach((q, e) => {
    const k = key(...q);
    if (!ends.has(k)) ends.set(k, []);
    ends.get(k).push([i, e, q]);
  }));
  const used = new Uint8Array(lines.length);
  const free = ([x, y], [u, v]) => [0.25, 0.5, 0.75].every((t) => inside(x + (u - x) * t, y + (v - y) * t));
  const next = ([x, y]) => {
    let best = null;
    let near = reach;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      for (const [i, e, q] of ends.get(key(x + dx * reach, y + dy * reach)) ?? []) {
        const d = used[i] ? Infinity : Math.hypot(q[0] - x, q[1] - y);
        if (d < near && free([x, y], q)) [best, near] = [[i, e], d];
      }
    }
    return best;
  };
  const out = [];
  for (let first = 0; first < lines.length; first++) {
    if (used[first]) continue;
    const run = [];
    let rows = 6 + Math.floor(rand() * 16);
    let at = [first, 0];
    while (at) {
      const [i, e] = at;
      used[i] = 1;
      run.push(swing(e ? [...lines[i]].reverse() : lines[i], rand, sp * 0.4));
      at = --rows > 0 ? next(run.at(-1).at(-1)) : null;
    }
    out.push(pointed(run, rand));
  }
  return out;
}

/** Linjene heller mot hverandre, så hver vending blir en spiss, som når hånden går fort fram og tilbake. */
export function pointed(rows, rand) {
  const turns = rows.slice(1).map((row, i) => {
    const [p, q] = [rows[i].at(-1), row[0]];
    const f = 0.3 + 0.4 * rand();
    return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
  });
  return rows.flatMap((row, i) => {
    const [a, b] = [turns[i - 1] ?? row[0], turns[i] ?? row.at(-1)];
    const [p, q] = [row[0], row.at(-1)];
    return row.map(([x, y], k) => {
      const t = k / (row.length - 1);
      return [x + (a[0] - p[0]) * (1 - t) + (b[0] - q[0]) * t, y + (a[1] - p[1]) * (1 - t) + (b[1] - q[1]) * t];
    });
  });
}
