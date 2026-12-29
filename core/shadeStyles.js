// core/shadeStyles.js
// Skygge med håndverkets strøk: gravering, tresnitt, pengeseddel, buede og korte strøk. Brukes av core/shade.js. DOM-fri.
//
// En plotterpenn har fast tykkelse. Streker som svulmer, bygges derfor av flere streker tett i tett, og de ytterste
// tegnes bare der streken er bred nok.

import { length, resample } from './polyline.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const CRAFT_LABELS = {
  engrave: 'Gravering med svulmende streker',
  lozenge: 'Gravering med ruter og prikker',
  waves: 'Bølgelinjer, som på pengesedler',
  woodcut: 'Tresnitt med kileformede streker',
  bracelet: 'Buede strøk rundt formen',
  patches: 'Felt av strøk i ulike retninger',
  ticks: 'Små, spredte pennestrøk',
};
export const CRAFT_STYLES = Object.keys(CRAFT_LABELS);
export const isCrafted = (style) => style in CRAFT_LABELS;

/** Hvilke innstillinger hver strekmåte bruker. */
const USES = {
  engrave: ['advWeightMm', 'advTaperPct'],
  lozenge: ['advDotMm', 'advCrossDeg'],
  waves: ['advWaveMm', 'advWaveLenMm'],
  woodcut: ['advWeightMm', 'advTaperPct', 'advVaryPct'],
  bracelet: ['advStrokeMm', 'advVaryPct', 'advBendPct', 'advTurnDeg'],
  patches: ['advStrokeMm', 'advVaryPct', 'advBendPct', 'advTurnDeg', 'advOverlapPct'],
  ticks: ['advStrokeMm', 'advVaryPct', 'advBendPct', 'advTurnDeg'],
};
export const usesStroke = (style, key) => !!USES[style]?.includes(key);

/** Standardverdiene, med navnene fra panelet. */
export const STROKE_DEFAULTS = { advWeightMm: 1, advTaperPct: 60, advDotMm: 0.4, advWaveMm: 0.5, advWaveLenMm: 5, advStrokeMm: 5, advVaryPct: 35, advBendPct: 35, advTurnDeg: 15, advOverlapPct: 25 };

/**
 * Strekene i skyggen, som polylines.
 * @param {object} o
 *   hatch(angle, sp, tone, bulge): skraveringslinjer som følger formen, der tone er mørk nok
 *   dark(x, y): 0–1, eller null utenfor formen. height(x, y): høyden på formen
 *   threshold(k): hvor mørkt det må være for linje nummer k. main: retningen. crossRad: vinkelen mellom retningene
 */
export function craft(style, o) {
  const lines = { engrave, lozenge, waves, woodcut, bracelet, patches, ticks }[style](o);
  return lines.flatMap((pl) => keep(pl, (x, y) => o.dark(x, y) !== null));
}

/** Bitene av streken der ok er sann. */
function keep(pl, ok, least = 2) {
  const out = [];
  let run = [];
  for (const q of pl) {
    if (ok(q[0], q[1])) run.push(q);
    else {
      if (run.length >= least) out.push(run);
      run = [];
    }
  }
  if (run.length >= least) out.push(run);
  return out;
}

const above = (from) => (d) => (d > from ? 1 : 0);

/** Normalen til streken i punkt i. */
function normal(pts, i) {
  const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
}

/** En strek som er width(i) mm bred: midtstreken, og flere på hver side der den er bred nok. */
function swell(pts, width, pen) {
  const w = pts.map((_, i) => width(i));
  const out = [pts];
  const most = Math.max(...w) / 2;
  for (let j = 1; (j - 0.6) * pen < most; j++) for (const side of [-1, 1]) {
    let run = [];
    const end = () => {
      if (run.length > 2) out.push(side > 0 ? run : run.reverse());
      run = [];
    };
    pts.forEach((q, i) => {
      if (w[i] / 2 <= (j - 0.6) * pen) return end();
      const n = normal(pts, i);
      const d = side * Math.min(j * pen, w[i] / 2);
      run.push([q[0] + n[0] * d, q[1] + n[1] * d]);
    });
    end();
  }
  return out;
}

/** Hvor bred streken er nær endene: 0 i enden og 1 et stykke inn. */
const pointed = (pts, taper) => {
  const total = length(pts);
  const reach = Math.max(0.01, taper * Math.min(12, total / 2));
  const step = total / Math.max(1, pts.length - 1);
  return (i) => Math.min(1, (Math.min(i, pts.length - 1 - i) * step) / reach);
};

function engrave({ hatch, dark, sp, main, stroke, penMm }) {
  // Brede streker trenger plass, så avstanden øker med bredden
  const most = stroke.advWeightMm;
  const gap = Math.max(sp * 1.3, penMm * 1.6, most / 0.85);
  return hatch(main, gap, above(0.24), 0.4).flatMap((line) => {
    const pts = resample(line, 0.5);
    const end = pointed(pts, stroke.advTaperPct / 100);
    return swell(pts, (i) => most * clamp(((dark(...pts[i]) ?? 0) - 0.28) / 0.6, 0, 1) * end(i), penMm * 0.85);
  });
}

function woodcut({ hatch, dark, sp, main, stroke, penMm, rand }) {
  const most = stroke.advWeightMm * 1.6;
  const gap = Math.max(sp * 1.9, penMm * 2.2, most / 0.95);
  const vary = stroke.advVaryPct / 100;
  return hatch(main, gap, above(0.3), 0.35).flatMap((line) => {
    // Hver kile begynner et litt annet sted, som når jernet slipper treet
    const from = 0.3 + 0.3 * vary * rand();
    return keep(resample(line, 0.5), (x, y) => (dark(x, y) ?? 0) > from, 4).flatMap((pts) => {
      const end = pointed(pts, stroke.advTaperPct / 100);
      return swell(pts, (i) => most * clamp(((dark(...pts[i]) ?? 0) - from) / (0.85 - from), 0.1, 1) * end(i), penMm * 0.85);
    });
  });
}

function waves({ hatch, dark, sp, main, stroke }) {
  const [c, s] = [Math.cos(main), Math.sin(main)];
  return hatch(main, sp, null, 0.4).map((line) => {
    const pts = resample(line, Math.min(0.5, stroke.advWaveLenMm / 10));
    // Bølgen følger stedet på arket, så nabolinjene svinger i takt
    return pts.map(([x, y], i) => {
      const n = normal(pts, i);
      const d = stroke.advWaveMm * (0.35 + 0.65 * (dark(x, y) ?? 0)) * Math.sin((TAU * (x * c + y * s)) / stroke.advWaveLenMm) * (n[0] * -s + n[1] * c < 0 ? -1 : 1);
      return [x + n[0] * d, y + n[1] * d];
    });
  });
}

function lozenge({ hatch, dark, height, sp, main, crossRad, stroke, box }) {
  const gap = sp * 1.7;
  const bulge = 0.5;
  const other = main + crossRad;
  const out = [...hatch(main, gap, above(0.3), bulge), ...hatch(other, gap, above(0.45), bulge)];
  // Midten av rutene: der begge skraveringene er midt mellom to linjer
  const [p, q] = [[-Math.sin(main), Math.cos(main)], [-Math.sin(other), Math.cos(other)]];
  const det = p[0] * q[1] - p[1] * q[0];
  if (Math.abs(det) < 0.05) return out;
  const corners = [[box.x, box.y], [box.x + box.w, box.y], [box.x, box.y + box.h], [box.x + box.w, box.y + box.h]];
  const span = (v) => {
    const all = corners.map(([x, y]) => (x * v[0] + y * v[1]) / gap);
    return [Math.floor(Math.min(...all)), Math.ceil(Math.max(...all) + (bulge * Math.min(box.w, box.h)) / gap)];
  };
  const [[i0, i1], [j0, j1]] = [span(p), span(q)];
  const turn = main + crossRad / 2;
  const half = stroke.advDotMm / 2;
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    let z = 0;
    let at = null;
    for (let round = 0; round < 7; round++) {
      const [a, b] = [(i + 0.5) * gap - bulge * z, (j + 0.5) * gap - bulge * z];
      const next = [(a * q[1] - b * p[1]) / det, (b * p[0] - a * q[0]) / det];
      const h = height(...next);
      if (h === null) {
        at = null;
        break;
      }
      // Der formen er for bratt, faller rutene sammen, og prikken sløyfes
      if (round === 6 && Math.hypot(next[0] - at[0], next[1] - at[1]) > gap * 0.15) at = null;
      else at = next;
      z = h;
    }
    if (!at || (dark(...at) ?? 0) < 0.52) continue;
    out.push([[at[0] - half * Math.cos(turn), at[1] - half * Math.sin(turn)], [at[0] + half * Math.cos(turn), at[1] + half * Math.sin(turn)]]);
  }
  return out;
}

/** Ett strøk med bue, midt på (x, y). */
function arc(x, y, angle, len, bend) {
  const n = Math.max(3, Math.ceil(len / 0.6));
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const [u, v] = [(t - 0.5) * len, bend * len * 0.45 * (4 * t * (1 - t) - 0.5)];
    return [x + c * u - s * v, y + s * u + c * v];
  });
}
const RAD = Math.PI / 180;
const long = (stroke, rand) => stroke.advStrokeMm * (1 + (stroke.advVaryPct / 100) * (rand() * 1.4 - 0.9));

/** Rader av korte, buede strøk som legger seg rundt formen, som et armbånd. */
function bracelet({ hatch, dark, sp, main, stroke, rand, threshold }) {
  const out = [];
  for (const line of hatch(main + Math.PI / 2, stroke.advStrokeMm * 0.7, above(0.3), 0.75)) {
    resample(line, sp).forEach(([x, y], k, pts) => {
      const d = dark(x, y);
      if (d === null || d < threshold(k)) return;
      const n = normal(pts, k);
      const turn = stroke.advTurnDeg * RAD * (rand() * 2 - 1) * 0.6;
      out.push(...keep(arc(x, y, Math.atan2(n[1], n[0]) + turn, long(stroke, rand) * (0.55 + 0.6 * d), stroke.advBendPct / 100), (u, v) => (dark(u, v) ?? 0) > 0.3, 3));
    });
  }
  return out;
}

/** Små felt med parallelle strøk. Hvert felt har sin egen retning, og det er dobbelt lag der det er mørkest. */
function patches({ dark, box, sp, main, stroke, rand, threshold }) {
  const out = [];
  const size = stroke.advStrokeMm;
  const step = Math.max(sp, size * (1 - (stroke.advOverlapPct / 100) * 0.6));
  for (const [turn, from] of [[0, 0], [1.1, 0.3]]) {
    for (let y = box.y + step / 2; y < box.y + box.h + step / 2; y += step) for (let x = box.x + step / 2; x < box.x + box.w + step / 2; x += step) {
      const [cx, cy] = [x + (rand() - 0.5) * step * 0.5, y + (rand() - 0.5) * step * 0.5];
      const a = main + turn + stroke.advTurnDeg * RAD * (rand() * 2 - 1);
      const rows = Math.max(1, Math.round(size / sp));
      for (let k = 0; k < rows; k++) {
        const v = (k - (rows - 1) / 2) * sp;
        const pl = arc(cx - Math.sin(a) * v, cy + Math.cos(a) * v, a, long(stroke, rand), stroke.advBendPct / 100);
        out.push(...keep(k % 2 ? pl.reverse() : pl, (u, w) => {
          const d = dark(u, w);
          return d !== null && d - from > threshold(k);
        }, 3));
      }
    }
  }
  return out;
}

function ticks({ dark, box, sp, main, stroke, rand }) {
  const out = [];
  const step = Math.sqrt(sp * stroke.advStrokeMm * 0.9);
  for (let y = box.y; y < box.y + box.h; y += step) for (let x = box.x; x < box.x + box.w; x += step) {
    const [u, v, dice] = [x + rand() * step, y + rand() * step, rand()];
    const d = dark(u, v);
    const pl = arc(u, v, main + stroke.advTurnDeg * RAD * (rand() * 2 - 1), long(stroke, rand) * (0.6 + 0.5 * (d ?? 0)), stroke.advBendPct / 100);
    if (d !== null && dice < (d - 0.2) * 1.25) out.push(pl);
  }
  return out;
}
