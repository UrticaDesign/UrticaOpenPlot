// core/tracedShells.js
// Skjell og snegler sporet strek for strek fra Thomas Pennant, «British Zoology», bind 4 (1777), stukket i kobber av
// Peter Mazell. Ingenting regnes ut her. Dataene lages av tools/build_shell_plates.py og tools/export_shell_plates.py, og
// har formen core/tracedPlate.js leser. Filen til et skjell hentes først når det velges (core/tracedData.js). DOM-fri.

import { createRng } from './prng.js';
import { gridSpots } from './gridSpots.js';
import { tracedData } from './tracedData.js';
import { tracedStrokes, unpackLines } from './tracedPlate.js';

/** Valget i «Slags skjell» → filen. Navnene begynner med «traced», så de ikke blandes med de utregnede skjellene. */
export const SHELL_FILES = {
  tracedScallop: 'scallop', tracedQueen: 'queen', tracedCockle: 'cockle', tracedMussel: 'mussel', tracedOyster: 'oyster', tracedCyprine: 'cyprine',
  tracedRazor: 'razor', tracedGaper: 'gaper', tracedPearlmussel: 'pearlmussel',
  tracedLimpet: 'limpet', tracedOrmer: 'ormer', tracedWhelk: 'whelk', tracedRedwhelk: 'redwhelk', tracedPeriwinkle: 'periwinkle', tracedDogwhelk: 'dogwhelk',
  tracedTower: 'tower', tracedWentletrap: 'wentletrap', tracedPelican: 'pelican', tracedTopshell: 'topshell',
  tracedSnail: 'snail', tracedGardensnail: 'gardensnail', tracedPondsnail: 'pondsnail', tracedRamshorn: 'ramshorn',
};
export const TRACED_SHELLS = Object.keys(SHELL_FILES);

/** Rekkefølgen når flere skjell deler arket: ulike former ved siden av hverandre. */
const MIX = [
  'tracedScallop', 'tracedWhelk', 'tracedLimpet', 'tracedTower', 'tracedCockle', 'tracedPelican', 'tracedSnail', 'tracedCyprine', 'tracedWentletrap', 'tracedQueen', 'tracedTopshell', 'tracedPondsnail',
  'tracedOyster', 'tracedPeriwinkle', 'tracedMussel', 'tracedRamshorn', 'tracedGaper', 'tracedRedwhelk', 'tracedOrmer', 'tracedDogwhelk', 'tracedPearlmussel', 'tracedGardensnail', 'tracedRazor',
];

const isTraced = (id) => Object.hasOwn(SHELL_FILES, id);

/** Skjellene på arket, ett for hver plass. «Variant» flytter starten når det er ulike skjell. */
export function shellsOnSheet(p) {
  const n = Math.max(1, Math.round(p.count) || 1);
  const from = Math.round(p.shellVariation || 1) - 1;
  if (p.species === 'tracedMixed') return Array.from({ length: n }, (_, i) => MIX[(from + i) % MIX.length]);
  return new Array(n).fill(isTraced(p.species) ? p.species : 'tracedScallop');
}

/** Bildet av originalen, slik det ligger i programmet. */
export const shellImage = (id) => `assets/plates/shell-${SHELL_FILES[id]}.jpg`;

const ready = new Map();
/** { w, h, penPx, lines, groups, joins, dark } for et skjell. */
export function shellPlate(id) {
  if (!ready.has(id)) {
    const raw = tracedData('shellPlates', SHELL_FILES[id]);
    const lines = unpackLines(raw.lines);
    const ends = unpackLines(raw.ends).flat();
    ready.set(id, {
      w: raw.w, h: raw.h, penPx: raw.penPx, lines, outline: unpackLines(raw.outline)[0],
      groups: unpackLines(raw.groups).flat().slice(0, lines.length),
      joins: unpackLines(raw.joins).map((j, i) => [...j, ends[2 * i], ends[2 * i + 1]]),
      dark: raw.dark.map(unpackLines),
    });
  }
  return ready.get(id);
}

/** Hvor mørkt stikket er, 0–1, i ruter på omtrent åtte streker. Regnet én gang per skjell. */
function toneOf(d) {
  if (d.toneAt) return d.toneAt;
  const cell = d.penPx * 8, gw = Math.ceil(d.w / cell) + 1, sum = new Float32Array(gw * (Math.ceil(d.h / cell) + 1));
  for (const s of [...d.lines, ...d.dark.flat()]) for (let q = 2; q < s.length; q += 2) {
    const x = (s[q] + s[q - 2]) / 2, y = (s[q + 1] + s[q - 1]) / 2;
    sum[Math.floor(y / cell) * gw + Math.floor(x / cell)] += Math.hypot(s[q] - s[q - 2], s[q + 1] - s[q - 1]) * d.penPx;
  }
  d.toneAt = (x, y) => Math.min(1, sum[Math.floor(Math.max(0, y) / cell) * gw + Math.floor(Math.max(0, x) / cell)] / (cell * cell) || 0);
  return d.toneAt;
}

/** Streker med luft mellom seg, til små skjell og brede penner. Omrisset tegnes først, så de lange strekene fra stikket,
 * og en kortere strek er bare med der den har plass. Mørke partier får tettere streker enn lyse. Ingen strek flyttes. */
export function airy(d, lines, gapPx) {
  const tone = toneOf(d), cell = gapPx * 1.7, gw = Math.ceil(d.w / cell) + 3;
  const grid = new Map();
  const slot = (x, y) => (Math.floor(y / cell) + 1) * gw + Math.floor(x / cell) + 1;
  const free = (x, y) => {
    const r = gapPx * (1.7 - 0.9 * tone(x, y)), at = slot(x, y);
    for (const row of [at - gw, at, at + gw]) for (let c = row - 1; c <= row + 1; c++) {
      const list = grid.get(c);
      if (list) for (let q = 0; q < list.length; q += 2) if ((list[q] - x) ** 2 + (list[q + 1] - y) ** 2 < r * r) return false;
    }
    return true;
  };
  const keep = (s) => { for (let q = 0; q < s.length; q += 2) { const at = slot(s[q], s[q + 1]); if (!grid.has(at)) grid.set(at, []); grid.get(at).push(s[q], s[q + 1]); } };
  const step = gapPx / 2;
  const walk = (s) => {
    const out = [s[0], s[1]];
    for (let q = 2; q < s.length; q += 2) {
      const n = Math.max(1, Math.ceil(Math.hypot(s[q] - s[q - 2], s[q + 1] - s[q - 1]) / step));
      for (let i = 1; i <= n; i++) out.push(s[q - 2] + ((s[q] - s[q - 2]) * i) / n, s[q - 1] + ((s[q + 1] - s[q - 1]) * i) / n);
    }
    return out;
  };
  const long = (s) => { let sum = 0; for (let q = 2; q < s.length; q += 2) sum += Math.hypot(s[q] - s[q - 2], s[q + 1] - s[q - 1]); return sum; };
  keep(walk(d.outline));
  const out = [];
  for (const [s] of lines.map((s) => [s, long(s)]).sort((a, b) => b[1] - a[1])) {
    const pts = walk(s), mine = [];
    let run = [];
    const end = () => { if (long(run) >= 2.5 * gapPx) mine.push(run); run = []; };
    for (let q = 0; q < pts.length; q += 2) { if (free(pts[q], pts[q + 1])) run.push(pts[q], pts[q + 1]); else end(); }
    end();
    for (const r of mine) { keep(r); out.push(r); }
  }
  return out;
}

/** Strødd utover: store skjell først, så mindre i mellomrommene. Blir det for trangt, gjøres alle mindre. */
function strewn(b, n, seed, air) {
  for (let base = Math.sqrt((b.w * b.h) / n) * 0.95; base > 1; base *= 0.93) {
    const put = [], dice = createRng(seed + 5);
    for (let i = 0; i < n; i++) {
      const r = base * (1.25 - (0.8 * i) / n) * 0.5;
      let spot = null;
      for (let k = 0; k < 220 && !spot && b.w > r * 2 && b.h > r * 2; k++) {
        const x = dice.range(b.x + r, b.x + b.w - r), y = dice.range(b.y + r, b.y + b.h - r);
        if (put.every((o) => Math.hypot(o.x - x, o.y - y) > (o.r + r) * (0.86 + air))) spot = { x, y, r };
      }
      if (!spot) break;
      put.push(spot);
    }
    if (put.length === n) return put;
  }
  return [];
}

// De minste sneglene er bare noen centimeter høye i boken. Ble de forstørret til hele arket, ville strekene i de mørke
// partiene ligge med luft mellom seg, og mørket ble borte. Så stor er en strek fra stikket på det meste, i mm.
const WIDEST_STROKE_MM = 0.36;

/** Skjellene lagt på arket: { outline, lines, dark, joins } i mm, og plate når det er ett skjell, så originalen kan vises bak. */
export function tracedShells(p, b) {
  const ids = shellsOnSheet(p), n = ids.length;
  const beach = n > 1 && p.arrange === 'beach';
  const seed = Math.round(p.shellVariation || 1) * 43, dice = createRng(seed);
  const air = n > 1 ? p.airPct / 100 : 0;
  const placed = ids.map((id) => {
    const d = shellPlate(id);
    const a = (p.turnDeg * Math.PI) / 180 + (beach ? dice.range(-Math.PI, Math.PI) : 0);
    const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
    return { id, d, a, w: d.w * c + d.h * s, h: d.w * s + d.h * c };
  });
  const spots = beach ? strewn(b, n, seed, air) : gridSpots(b, n, placed.reduce((m, q) => m + q.h / q.w, 0) / n, 1 - air);
  const out = { outline: [], lines: [], dark: [], joins: [], plate: null };
  spots.forEach((spot, i) => {
    const { id, d, a, w, h } = placed[i];
    const k = Math.min(WIDEST_STROKE_MM / d.penPx, beach ? (2 * spot.r) / Math.hypot(d.w, d.h) : Math.min(spot.w / w, spot.h / h)); // mm per bildepunkt
    const co = Math.cos(a) * k, si = Math.sin(a) * k;
    const at = (x, y) => [spot.x + (x - d.w / 2) * co - (y - d.h / 2) * si, spot.y + (x - d.w / 2) * si + (y - d.h / 2) * co];
    const place = (s) => {
      const pl = new Array(s.length / 2);
      for (let q = 0; q < pl.length; q++) pl[q] = at(s[2 * q], s[2 * q + 1]);
      return pl;
    };
    const got = tracedStrokes(d, p, k);
    const gap = Math.max(0, p.shellGapMm || 0) / k;
    if (gap) Object.assign(got, { lines: airy(d, got.lines, gap), dark: [], joins: [] });
    // Med alle strekene er kanten der strekene slutter, slik den er i stikket. Tas mange bort, holder omrisset formen samlet.
    if (gap || (p.traceDetail ?? 0) >= 30) out.outline.push(place(d.outline));
    for (const key of ['lines', 'dark', 'joins']) for (const s of got[key]) out[key].push(place(s));
    if (n === 1) out.plate = { src: shellImage(id), corners: [at(0, 0), at(d.w, 0), at(0, d.h)] };
  });
  return out;
}
