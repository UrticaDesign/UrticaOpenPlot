// core/shade.js
// Skyggelegging med streker eller prikker. Hver linje i skraveringen har sin egen terskel, så det blir flere linjer jo
// mørkere flaten er, og avstanden mellom dem er aldri mindre enn den valgte. DOM-fri.
//
// Et legeme er { box: { x, y, w, h }, facing(x, y) → { n: [x, y, z], z, id, hollow } | null } i mm på arket.

import { darkness, isLit, lightFrom } from './light.js';
import { LOOSE_GAP, isLoose, loosen } from './looseStrokes.js';
import { createNoise } from './noise.js';
import { resample, simplify } from './polyline.js';
import { createRng } from './prng.js';
import { STROKE_DEFAULTS, craft, isCrafted } from './shadeStyles.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Rekkefølgen linjene kommer i når det blir mørkere: først hver åttende, så de midt mellom
const ORDER = [0, 4, 2, 6, 1, 5, 3, 7];
const threshold = (k) => 0.35 + (0.61 * ORDER[((k % 8) + 8) % 8]) / 8;

/** Skyggene på legemene, som polylines. p: feltene fra lightFields, og eventuelt shadeMore (core/advShade.js). */
export const shadeLines = (p, solids, o) => shadeTones(p, solids, o).flat();

/** Som shadeLines, men delt i lys tone, mellomtone og mørk tone når shadeMore.split er valgt. Ellers én liste. */
export function shadeTones(p, solids, { seed = 1 } = {}) {
  const lists = p.shadeMore?.split ? [[], [], []] : [[]];
  if (!isLit(p)) return lists;
  const light = lightFrom(p.lightDeg, p.lightHeightDeg);
  const power = p.shadePct / 100;
  const sp = p.shadeSpacingMm;
  // Skjelving: hvert strøk får sin egen, men veldig korte strøk og prikker røres ikke
  const shake = p.shade === 'dots' ? 0 : (p.shadeMore?.wobble ?? 0) * 0.45;
  const noise = shake ? createNoise(seed + 901) : null;
  let row = 0;
  const put = (lines, tone) => {
    for (const line of lines) {
      const pl = shake ? shaken(line, shake, noise, ++row * 5.17) : line;
      lists[Math.min(lists.length - 1, tone)].push(pl);
    }
  };
  for (const solid of solids) shadeOne(p, solid, { light, power, sp, rng: createRng(seed + 900), put });
  return lists;
}

/** Skyggelagene. De to siste tonene får en plass etter alle de andre lagene (generateAll i core/pipeline.js). */
export function toneLayers(lists, layerIndex) {
  const named = lists.length > 1 ? [['Skygge: lys tone', '#9aa0a8'], ['Skygge: mellomtone', '#6b7078'], ['Skygge: mørk tone', '#2f3338']] : [['Lys og skygge', '#4a4f57']];
  return lists.map((polylines, tone) => ({ layerIndex, name: named[tone][0], color: named[tone][1], polylines, shade: true, tone })).filter((l) => l.polylines.length);
}

function shaken(line, mm, noise, row) {
  if (length(line) < 1) return line;
  const pts = resample(line, 0.7);
  return pts.map(([x, y], i) => {
    const s = i * 0.7;
    return [x + mm * noise.simplex2(s / 9, row) + mm * 0.4 * noise.simplex2(s / 2.5, row), y + mm * noise.simplex2(s / 9, row + 300) + mm * 0.4 * noise.simplex2(s / 2.5, row + 300)];
  });
}

/** Hvor mørkt det blir i et punkt på et legeme (0–1). */
function toneAt({ light, power, more }) {
  if (!more) return (q) => clamp((q.tone ?? darkness(q.n, light, q.hollow)) * power, 0, 1);
  const { lamp, mid, highlight, reflect, edge, contrast, tones } = more;
  return (q, x, y) => {
    let l = light;
    let near = 1;
    if (lamp) {
      const v = [lamp.x - x, lamp.y - y, Math.max(3, lamp.z - q.z)];
      const far = Math.hypot(...v);
      l = v.map((c) => c / far);
      near = 1 / (1 + (Math.max(0, far - lamp.z) / lamp.reach) ** 2 * 0.7);
    }
    const flat = q.tone !== undefined; // et bilde: mørket er gitt, og flaten har ingen form
    const raw = flat ? q.tone : 1 - (1 - darkness(q.n, l, q.hollow)) * near;
    let d = raw;
    if (!flat) {
      const [nx, ny, nz] = q.n.map((c) => c / (Math.hypot(...q.n) || 1));
      if (edge) d += edge * 0.8 * (1 - clamp(nz, 0, 1)) ** 1.5;
      if (reflect) d -= reflect * 0.4 * Math.max(0, -(nx * l[0] + ny * l[1]) / (Math.hypot(l[0], l[1]) || 1)) ** 3;
    }
    if (contrast !== 1) d = 0.5 + (d - 0.5) * contrast;
    if (mid) {
      // Mellomtonen dekker alt unntatt høylyset, med en myk overgang
      const t = highlight ? clamp((raw - highlight * 0.35) / 0.15, 0, 1) : 1;
      d = Math.max(d, (0.35 + 0.5 * mid) * t);
    }
    d = clamp(d * power, 0, 1);
    if (!tones) return d;
    const step = Math.min(tones, Math.floor(d * (tones + 1)));
    return step ? 0.35 + (0.62 * step) / tones : 0;
  };
}

/** Skyggesiden av tynne strå og stengler: en strek til, på siden bort fra lyset, der strået står på tvers av det. */
export function lineShadows(p, lines, least = 20) {
  if (!isLit(p)) return [];
  const [lx, ly] = lightFrom(p.lightDeg, p.lightHeightDeg);
  const off = Math.min(0.6, p.shadeSpacingMm * 0.7);
  const out = [];
  for (const line of lines) {
    if (length(line) < least) continue;
    const pts = resample(line, 1);
    let run = [];
    const end = () => {
      if (run.length > 3) out.push(simplify(run, 0.03));
      run = [];
    };
    pts.forEach(([x, y], i) => {
      const [a, b] = [pts[Math.max(0, i - 2)], pts[Math.min(pts.length - 1, i + 2)]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [nx, ny] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
      const lit = nx * lx + ny * ly;
      if (Math.abs(lit) * p.shadePct < 25) return end();
      const side = lit > 0 ? -1 : 1;
      run.push([x + nx * side * off, y + ny * side * off]);
    });
    end();
  }
  return out;
}

/** Laget med skygge, klart til å legges sammen med de andre lagene. Tomt når skyggen er av. stems: tynne linjer som får en skyggeside. */
export function shadeLayer(p, solids, { layerIndex, seed = 1, stems = [], clip = (l) => l }) {
  if (!isLit(p)) return [];
  const lists = shadeTones(p, solids(), { seed });
  lists.at(-1).push(...lineShadows(p, stems));
  return toneLayers(lists.map(clip), layerIndex);
}

function shadeOne(p, { box, facing }, { light, power, sp, rng, put }) {
  const more = p.shadeMore ?? null;
  const lamp = more?.lamp;
  // Kastet skygge faller utenfor legemet, så ruten må være større
  const flat = Math.hypot(light[0], light[1]) || 1e-6;
  const cell = clamp(Math.max(sp * 0.6, Math.sqrt(box.w * box.h) / 420), 0.25, 1.5);
  const sample = (b) => {
    const [cols, rows] = [Math.ceil(b.w / cell) + 3, Math.ceil(b.h / cell) + 3];
    const g = { cols, rows, cellMm: cell, x0: b.x - cell, y0: b.y - cell };
    const at = Array.from({ length: cols * rows }, (_, o) => facing(g.x0 + ((o % cols) + 0.5) * cell, g.y0 + (Math.floor(o / cols) + 0.5) * cell));
    return { ...g, at };
  };
  const g = sample(box);
  let [low, high] = [Infinity, -Infinity];
  for (const q of g.at) if (q && !q.hollow) {
    low = Math.min(low, q.z);
    high = Math.max(high, q.z);
  }
  if (low > high) return;
  const dark = toneAt({ light, power, more });
  const angleDeg = more?.followLight ? p.lightDeg - 90 : p.shadeAngleDeg;
  const main = (angleDeg * Math.PI) / 180;
  const soft = more?.soft ? { amount: more.soft, rng } : null;
  /** Lag for et strøk som ikke hører til en bestemt linje i skraveringen: etter hvor mørkt det er midt på. */
  const byTone = (pl) => {
    const [x, y] = pl[pl.length >> 1];
    const q = facing(x, y);
    const d = q ? dark(q, x, y) : 1;
    return d < 0.55 ? 0 : d < 0.78 ? 1 : 2;
  };

  if (p.shade === 'dots') {
    const step = sp * 1.25;
    for (let y = box.y; y < box.y + box.h; y += step) for (let x = box.x; x < box.x + box.w; x += step) {
      const [u, v, dice, a] = [x + rng.range(0, 0.9) * step, y + rng.range(0, 0.9) * step, rng.random(), rng.range(0, Math.PI)];
      const q = facing(u, v);
      if (!q) continue;
      const pl = [[u, v], [u + 0.3 * Math.cos(a), v + 0.3 * Math.sin(a)]];
      if (dice < (dark(q, u, v) - 0.2) * 1.25) put([pl], byTone(pl));
    }
  } else if (isCrafted(p.shade)) {
    const at = (x, y) => {
      const q = facing(x, y);
      return q ? dark(q, x, y) : null;
    };
    const lines = craft(p.shade, {
      box, sp, main, threshold, dark: at,
      height: (x, y) => {
        const q = facing(x, y);
        return q ? q.z - low : null;
      },
      hatch: (angle, gap, tone, bulge) => hatch(g, facing, { angle, bulge, sp: gap, low, tone: tone ? (q, x, y) => tone(dark(q, x, y)) : dark, soft }).flat(),
      crossRad: ((more?.crossDeg ?? 72) * Math.PI) / 180,
      stroke: more?.stroke ?? STROKE_DEFAULTS,
      penMm: more?.penMm ?? 0.3,
      rand: () => rng.random(),
    });
    for (const pl of lines) put([simplify(pl, 0.03)], byTone(pl));
  } else if (isLoose(p.shade)) {
    // Færre linjer, som så løses opp i strøk, sikksakk eller løkker
    const lines = hatch(g, facing, { angle: main, bulge: 0.75, sp: sp * LOOSE_GAP[p.shade], low, tone: dark, soft }).flat();
    const inside = (x, y) => !!facing(x, y);
    const tone = (x, y) => {
      const q = facing(x, y);
      return q ? dark(q, x, y) : 0.5;
    };
    for (const pl of loosen(lines, { style: p.shade, sp, rand: () => rng.random(), inside, tone })) put([simplify(pl, 0.03)], byTone(pl));
  } else {
    hatch(g, facing, { angle: main, bulge: p.shade === 'straight' ? 0 : 0.75, sp, low, tone: dark, soft, split: more?.split }).forEach(put);
    // Hver ny retning kommer der det er enda mørkere
    if (p.shade === 'cross') [[0.4, 1.5], [0.58, 2.1], [0.7, 2.8]].slice(0, (more?.crossCount ?? 2) - 1).forEach(([from, gain], i) => {
      const angle = main + (i + 1) * (more ? (more.crossDeg * Math.PI) / 180 : 1.25);
      put(hatch(g, facing, { angle, bulge: 0.75, sp, low, tone: (q, x, y) => (dark(q, x, y) - from) * gain, soft }).flat(), i + 1);
    });
  }
  if (p.castShadow && high > low) {
    // En lampe nær arket kaster skygge til alle kanter, og lengst der den står langt unna
    const away = lamp ? Math.max(...[[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => Math.hypot(box.x + i * box.w - lamp.x, box.y + j * box.h - lamp.y))) : 0;
    const slope = lamp ? away / Math.max(1, lamp.z - (high - low)) : flat / Math.max(0.08, light[2]);
    const reach = Math.min((high - low) * slope, Math.max(box.w, box.h) * 1.2);
    const [dx, dy] = [(-light[0] / flat) * reach, (-light[1] / flat) * reach];
    const b = lamp ? { x: box.x - reach, y: box.y - reach, w: box.w + 2 * reach, h: box.h + 2 * reach } : { x: box.x + Math.min(0, dx), y: box.y + Math.min(0, dy), w: box.w + Math.abs(dx), h: box.h + Math.abs(dy) };
    if (more) {
      // Ikke let etter skygge utenfor tegneområdet
      const s = more.sheet;
      const [x1, y1] = [Math.min(b.x + b.w, s.x + s.w), Math.min(b.y + b.h, s.y + s.h)];
      [b.x, b.y] = [Math.max(b.x, s.x), Math.max(b.y, s.y)];
      [b.w, b.h] = [Math.max(0, x1 - b.x), Math.max(0, y1 - b.y)];
    }
    const step = Math.max(cell * 1.5, reach / 40);
    const covered = (x, y) => {
      if (facing(x, y)) return false;
      let [ux, uy, rise, end] = [light[0] / flat, light[1] / flat, light[2] / flat, reach];
      if (lamp) {
        const far = Math.hypot(lamp.x - x, lamp.y - y) || 1e-6;
        [ux, uy, rise, end] = [(lamp.x - x) / far, (lamp.y - y) / far, lamp.z / far, Math.min(reach, far)];
      }
      for (let t = step / 2; t < end && t * rise - step * 0.2 <= high - low; t += step) {
        const q = facing(x + ux * t, y + uy * t);
        if (q && q.z - low >= t * rise - step * 0.2) return true;
      }
      return false;
    };
    const angle = p.shade === 'dots' ? 0 : main;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    const free = isLoose(p.shade);
    const gap = sp * (2 / clamp(power, 0.4, 2)) * (free ? LOOSE_GAP[p.shade] * 0.75 : 1);
    const cast = [];
    const corners = [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]];
    const [us, vs] = [corners.map(([x, y]) => x * c + y * s), corners.map(([x, y]) => -x * s + y * c)];
    for (let v = Math.ceil(Math.min(...vs) / gap) * gap; v < Math.max(...vs); v += gap) {
      let from = null;
      const put = (u) => {
        if (from !== null && u - from > 0.8) cast.push([[from * c - v * s, from * s + v * c], [u * c - v * s, u * s + v * c]]);
        from = null;
      };
      for (let u = Math.min(...us); u <= Math.max(...us) + cell; u += cell * 0.7) {
        if (covered(u * c - v * s, u * s + v * c)) from ??= u;
        else put(u - cell * 0.7);
      }
      put(Math.max(...us));
    }
    put(free ? loosen(cast, { style: p.shade, sp: gap / LOOSE_GAP[p.shade], rand: () => rng.random(), inside: covered }).map((pl) => simplify(pl, 0.03)) : cast, 2);
  }
}

/**
 * Linjer der flaten kuttes av skrå plan. bulge: hvor mye linjene buer med formen (0 = rette). soft: { amount, rng } gir ujevne ender.
 * split: del linjene etter tone.
 * @returns {Array} tre lister: linjene som kommer først når det blir mørkere, de neste, og de siste. Uten split ligger alle i den første
 */
export function hatch(g, facing, { angle, bulge, sp, low, tone, soft = null, split = false }) {
  const [c, s] = [-Math.sin(angle), Math.cos(angle)];
  const { cols, rows, cellMm, x0, y0, at } = g;
  // Utenfor legemet brukes høyden i kanten, så linjene ikke knekker der
  const z = Float32Array.from(at, (q) => (q ? q.z - low : NaN));
  for (let round = 0; round < 3; round++) {
    const was = z.slice();
    for (let o = 0; o < z.length; o++) if (Number.isNaN(was[o])) {
      for (const d of [o % cols ? -1 : 0, (o + 1) % cols ? 1 : 0, -cols, cols]) if (was[o + d] >= -1e9) z[o] = was[o + d];
    }
  }
  // Høydene kommer fra et rutenett: jevnes de litt ut, blir ikke linjene hakkete. Kanter mellom deler beholdes.
  for (let round = 0; round < 3; round++) {
    const was = z.slice();
    for (let o = cols; o < z.length - cols; o++) {
      if (Number.isNaN(was[o])) continue;
      let [sum, n] = [was[o] * 2, 2];
      for (const d of [-1, 1, -cols, cols]) if (Math.abs(was[o + d] - was[o]) < cellMm * 4) {
        sum += was[o + d];
        n++;
      }
      z[o] = sum / n;
    }
  }
  const data = Float32Array.from({ length: cols * rows }, (_, o) => (x0 + ((o % cols) + 0.5) * cellMm) * c + (y0 + (Math.floor(o / cols) + 0.5) * cellMm) * s + bulge * (Number.isNaN(z[o]) ? 0 : z[o]));
  let [min, max] = [Infinity, -Infinity];
  data.forEach((v, o) => {
    if (!at[o]) return;
    min = Math.min(min, v);
    max = Math.max(max, v);
  });
  /** Hvor mange ganger tettere linjene ligger her enn på en flat flate. */
  const squeeze = ([x, y]) => {
    const i = clamp(Math.round((x - x0) / cellMm - 0.5), 1, cols - 2);
    const o = clamp(Math.round((y - y0) / cellMm - 0.5), 1, rows - 2) * cols + i;
    return Math.hypot(data[o + 1] - data[o - 1], data[o + cols] - data[o - cols]) / (2 * cellMm);
  };
  const out = [[], [], []];
  for (const [k, lines] of levels({ cols, rows, data, cellMm, x0, y0 }, sp, Math.ceil(min / sp), Math.floor(max / sp))) {
    for (const pl of lines) {
      const uneven = soft ? soft.rng.range(-0.16, 0.16) * soft.amount : 0;
      let run = [];
      let rank = 0;
      let before = null;
      let miss = 0;
      const end = () => {
        if (run.length > 2 && length(run) > sp * 1.6) out[!split || rank < 2 ? 0 : rank < 5 ? 1 : 2].push(simplify(run, 0.03));
        run = [];
        before = null;
        miss = 0;
      };
      for (const q of pl) {
        const f = facing(...q);
        // Et hopp i høyden er en kant mellom to deler: der brytes linjen
        if (!f || (before && Math.abs(f.z - before.z) > cellMm * 5)) {
          end();
          if (!f) continue;
        }
        // Små glipp i skyggen tettes, så linjene blir hele
        // Der linjene klemmes sammen, tegnes bare annenhver, hver fjerde og så videre
        const tight = squeeze(q);
        let stride = 1;
        while (stride * 1.25 < tight && stride < 64) stride *= 2;
        if (k % stride || tone(f, ...q) < threshold(k / stride) + uneven) miss++;
        else {
          miss = 0;
          if (!run.length) rank = ORDER[(((k / stride) % 8) + 8) % 8];
        }
        if (miss > 2 || (miss && !run.length)) {
          end();
          continue;
        }
        run.push(q);
        before = f;
      }
      end();
    }
  }
  return out;
}

/** Alle nivålinjene i ett gjennomløp: [[k, linjer], …] der flaten er k · step. Mye raskere enn ett gjennomløp for hvert nivå. */
function levels({ cols, rows, data, cellMm, x0, y0 }, step, from, to) {
  const found = new Map(); // k → [[kant, kant], …]
  const at = (o) => [x0 + ((o % cols) + 0.5) * cellMm, y0 + (Math.floor(o / cols) + 0.5) * cellMm];
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
    const o = j * cols + i;
    const c = [o, o + 1, o + cols + 1, o + cols];
    const v = c.map((q) => data[q]);
    const [lo, hi] = [Math.min(...v), Math.max(...v)];
    for (let k = Math.max(from, Math.ceil(lo / step)); k <= to && k * step <= hi; k++) {
      const t = k * step;
      const cut = [];
      for (let e = 0; e < 4; e++) if ((v[e] < t) !== (v[(e + 1) % 4] < t)) cut.push([o * 2, (o + 1) * 2 + 1, (o + cols) * 2, o * 2 + 1][e]);
      if (!found.has(k)) found.set(k, []);
      for (let e = 0; e + 1 < cut.length; e += 2) found.get(k).push([cut[e], cut[e + 1]]);
    }
  }
  // Kant 2o ligger mellom o og naboen til høyre, 2o + 1 mellom o og naboen under
  const point = (e, t) => {
    const o = e >> 1;
    const q = e & 1 ? o + cols : o + 1;
    const f = (t - data[o]) / (data[q] - data[o]);
    const [a, b] = [at(o), at(q)];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  };
  return [...found].map(([k, parts]) => {
    const near = new Map();
    parts.forEach((p, i) => p.forEach((e) => (near.has(e) ? near.get(e).push(i) : near.set(e, [i]))));
    const used = new Uint8Array(parts.length);
    const walk = (e) => {
      const chain = [e];
      for (let i = near.get(e).find((q) => !used[q]); i !== undefined; i = near.get(e).find((q) => !used[q])) {
        used[i] = 1;
        e = parts[i][0] === e ? parts[i][1] : parts[i][0];
        chain.push(e);
      }
      return chain;
    };
    const lines = [];
    for (const [e, list] of near) if (list.length === 1 && !used[list[0]]) lines.push(walk(e));
    parts.forEach((p, i) => used[i] || lines.push(walk(p[0])));
    return [k, lines.map((l) => l.map((e) => point(e, k * step)))];
  });
}
const length = (pl) => pl.reduce((m, q, i) => (i ? m + Math.hypot(q[0] - pl[i - 1][0], q[1] - pl[i - 1][1]) : 0), 0);
