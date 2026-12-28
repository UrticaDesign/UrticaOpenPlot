// core/formHatching.js
// Skravering som i et kobberstikk: strøkene ligger side om side og følger formene i bildet. Tonen kommer fra
// avstanden mellom dem, og i mørke partier legges det nye strøk på skrå over de første.

import { gaussianBlur } from './imageFilters.js';
import { SpatialHash } from './spatialHash.js';
import { isolines } from './marchingSquares.js';
import { handStroke } from './hatching.js';
import { hatchSpot } from './formDetails.js';
import { shapeTester } from './shapes.js';
import { chaikin, length, simplify } from './polyline.js';

const STEP = 0.4;

/** Linjeavstand som gir riktig tone: dobbelt så mørkt betyr dobbelt så mange linjer. */
const spacingFor = (t, minS, maxS) => 1 / (1 / maxS + (1 / minS - 1 / maxS) * Math.max(0, Math.min(1, t)));


/**
 * Ett lag: linjer side om side langs dirAt. Først trekkes lange linjer med stor avstand gjennom hele motivet,
 * så legges nye midt imellom der det er mørkere, slik en kobberstikker bygger opp tonen. Da brytes ikke
 * linjene hver gang tonen skifter.
 * @param tone  mørkhet der 0 og lavere ikke skal ha strøk
 */
function layer(b, tone, dirAt, o, rng, progress) {
  const { minS, maxS, rim } = o;
  const hash = new SpatialHash(Math.max(0.5, minS));
  const inside = (x, y) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
  const passes = Math.max(1, Math.round(Math.log2(maxS / minS)) + 1);
  const strokes = [];
  let id = 0;
  for (let k = 0; k < passes; k++) {
    const s = passes === 1 ? minS : maxS * (minS / maxS) ** (k / (passes - 1));
    // Så mørkt må det være for at linjene i denne runden skal være med
    const need = k === 0 ? 0 : Math.max(0, (1 / (s * 1.25) - 1 / maxS) / (1 / minS - 1 / maxS));
    const near = (x, y, r, mine) => hash.hasNear(x, y, r, (e) => e.item !== mine);
    const starts = [];
    const cell = Math.max(s * 0.7, 0.5);
    for (let y = b.y; y < b.y + b.h; y += cell)
      for (let x = b.x; x < b.x + b.w; x += cell) {
        const p = [x + rng.random() * cell, y + rng.random() * cell];
        const t = tone(p[0], p[1]);
        if (t > need) starts.push([p, t + rng.random() * 0.4]);
      }
    // Mørke partier først: der er formen tydeligst, og resten av linjene legger seg langs dem
    starts.sort((p, q) => q[1] - p[1]);
    // Linjene fra forrige runde er også utgangspunkt, så de nye havner midt imellom
    const queue = [];
    const beside = (pl) => {
      for (let i = 0; i < pl.length; i += 4) {
        const [x, y] = pl[i];
        const a = dirAt(x, y) + Math.PI / 2;
        for (const d of [s, -s]) queue.push([x + Math.cos(a) * d, y + Math.sin(a) * d]);
      }
    };
    if (k > 0) strokes.forEach(beside);
    let head = 0;
    let n = 0;
    while (head < queue.length || n < starts.length) {
      const [sx, sy] = head < queue.length ? queue[head++] : starts[n++][0];
      if (((head + n) & 511) === 0) progress?.((k + n / Math.max(1, starts.length)) / passes);
      if (!inside(sx, sy)) continue;
      const t0 = tone(sx, sy);
      if (t0 <= need || near(sx, sy, s * 0.85, -1) || rim?.near(sx, sy, s * 0.6)) continue;
      const mine = id++;
      // Strøkene slutter litt ulikt, så overgangen mellom to toner blir myk
      const limit = need * rng.range(0.85, 1.15);
      const trace = (sign) => {
        const pts = [];
        let x = sx;
        let y = sy;
        let prev = dirAt(x, y) + (sign < 0 ? Math.PI : 0);
        let sure = 0; // antall punkter fram til siste sted som er mørkt nok
        let turned = 0;
        for (let l = 0; l < 400; l += STEP) {
          let a = dirAt(x, y);
          if (Math.cos(a - prev) < 0) a += Math.PI;
          const da = Math.atan2(Math.sin(a - prev), Math.cos(a - prev));
          if (Math.abs(da) > 0.7) break; // brå sving: to former møtes
          turned = turned * 0.8 + da;
          if (Math.abs(turned) > 1.6) break; // krøller seg sammen
          x += Math.cos(a) * STEP;
          y += Math.sin(a) * STEP;
          prev = a;
          if (!inside(x, y) || near(x, y, s * 0.55, mine)) break;
          if (rim?.beside(x, y, s * 0.4, a)) break;
          const t = tone(x, y);
          pts.push([x, y]);
          if (t > limit) sure = pts.length;
          // En liten lys flekk bryter ikke linjen
          else if ((pts.length - sure) * STEP > (t <= 0 && k > 0 ? 0.6 : 1.6)) break;
        }
        pts.length = sure;
        return pts;
      };
      const pl = trace(-1).reverse().concat([[sx, sy]], trace(1));
      const len = (pl.length - 1) * STEP;
      // Korte strøk bare i små, mørke detaljer. I lyse felt ville de sett ut som løst rusk
      if (len < o.shortest || (len < o.lightShortest && t0 < 0.45) || (len < o.lightShortest * 1.8 && t0 < 0.15)) continue;
      for (const p of pl) hash.insert(p[0], p[1], mine);
      strokes.push(pl);
      beside(pl);
    }
  }
  return strokes;
}

/**
 * Roligere utgave av feltet: retningen i hvert punkt støtter seg på de tydelige formene rundt, så korn og prikker i
 * et trykk ikke får strøkene til å slingre. Tonen er jevnet ut til de kryssende strøkene, som skal ligge i samlede flater.
 */
function calmField(field, reachMm, drawn) {
  const { cols: W, rows: H, cellMm, x0, y0, data } = field.grid;
  const c = new Float32Array(W * H);
  const s = new Float32Array(W * H);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const { angle, sure } = field.dir(x0 + (i + 0.5) * cellMm, y0 + (j + 0.5) * cellMm);
      c[j * W + i] = Math.cos(2 * angle) * sure * sure;
      s[j * W + i] = Math.sin(2 * angle) * sure * sure;
    }
  const wide = (a) => gaussianBlur(a, W, H, reachMm / cellMm);
  const close = (a) => gaussianBlur(a, W, H, 0.8 / cellMm);
  const [cw, sw, cn, sn] = [wide(c), wide(s), close(c), close(s)];
  for (let i = 0; i < W * H; i++) {
    c[i] = cn[i] + 1.2 * cw[i];
    s[i] = sn[i] + 1.2 * sw[i];
    if (!drawn) continue;
    // I et stikk viser strekene selv hvilken vei formen går
    const [dc, ds, w] = drawn(x0 + ((i % W) + 0.5) * cellMm, y0 + (Math.floor(i / W) + 0.5) * cellMm);
    const l = Math.max(1, Math.hypot(c[i], s[i]));
    c[i] = (c[i] / l) * (1 - w) + dc * w;
    s[i] = (s[i] / l) * (1 - w) + ds * w;
  }
  if (drawn) {
    c.set(gaussianBlur(c, W, H, 0.7 / cellMm));
    s.set(gaussianBlur(s, W, H, 0.7 / cellMm));
  }
  const soft = gaussianBlur(data, W, H, 0.9 / cellMm);
  const at = (a, x, y) => {
    const fx = Math.max(0, Math.min(W - 1.001, (x - x0) / cellMm - 0.5));
    const fy = Math.max(0, Math.min(H - 1.001, (y - y0) / cellMm - 0.5));
    const i = Math.floor(fx);
    const j = Math.floor(fy);
    const u = fx - i;
    const v = fy - j;
    const k = j * W + i;
    return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + W] * (1 - u) + a[k + W + 1] * u) * v;
  };
  return { soft, dir: (x, y) => [at(c, x, y), at(s, x, y)], tone: (x, y) => at(soft, x, y) };
}

/** Deler lange linjer i strøk med et lite løft imellom. Det siste strøket blir aldri en kort stump. */
function lifts(pl, minMm, maxMm, rng) {
  const lo = Math.min(minMm, maxMm);
  const hi = Math.max(minMm, maxMm);
  const out = [];
  let from = 0;
  while ((pl.length - 1 - from) * STEP > hi + lo * 0.5) {
    const n = Math.max(2, Math.round(rng.range(Math.max(lo, hi * 0.5), hi) / STEP));
    out.push(pl.slice(from, from + n + 1));
    from += n + 2;
  }
  out.push(pl.slice(from));
  return out.filter((s) => s.length > 1);
}

/**
 * Finner motivet: alt som ikke er lys bakgrunn. Bakgrunnen er det lyse som når bildekanten, så lyse felt inne i
 * motivet hører til motivet. Flekker i papiret er små og ligger alene, og blir ikke med.
 */
function motif(grid, level, minAreaMm2, soft) {
  const { cols: W, rows: H, data, cellMm } = grid;
  const outside = new Uint8Array(W * H);
  const flood = (start, free, mark) => {
    const stack = [];
    const got = [];
    const visit = (i) => {
      if (!free(i)) return;
      mark(i);
      got.push(i);
      stack.push(i);
    };
    visit(start);
    while (stack.length) {
      const i = stack.pop();
      const x = i % W;
      if (x > 0) visit(i - 1);
      if (x < W - 1) visit(i + 1);
      if (i >= W) visit(i - W);
      if (i < W * (H - 1)) visit(i + W);
    }
    return got;
  };
  const light = (i) => !outside[i] && data[i] < level;
  const out = (i) => (outside[i] = 1);
  for (let x = 0; x < W; x++) for (const i of [x, (H - 1) * W + x]) flood(i, light, out);
  for (let y = 0; y < H; y++) for (const i of [y * W, y * W + W - 1]) flood(i, light, out);
  // Papir som er stengt inne mellom to former, er også bakgrunn. Et høylys inne i motivet går mykt over i skyggen,
  // mens papiret har en skarp kant hele veien rundt
  const looked = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    if (outside[i] || looked[i] || data[i] >= level) continue;
    const hole = flood(i, (j) => !outside[j] && !looked[j] && data[j] < level, (j) => (looked[j] = 1));
    if (hole.length * cellMm * cellMm < 40) continue;
    let sharp = 0;
    let n = 0;
    const far = Math.max(1, Math.round(1.2 / cellMm));
    for (const j of hole)
      for (const step of [1, -1, W, -W]) {
        const k = j + step;
        const q = j + step * far;
        if (k < 0 || q < 0 || k >= W * H || q >= W * H || data[k] < level) continue;
        sharp += soft[q];
        n++;
      }
    if (n && sharp / n > level + 0.14) hole.forEach(out);
  }
  const seen = new Uint8Array(W * H);
  const speck = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    if (outside[i] || seen[i]) continue;
    const part = flood(i, (j) => !outside[j] && !seen[j], (j) => (seen[j] = 1));
    const area = part.length * cellMm * cellMm;
    // Bokstaver og andre små, mørke merker er tegnet med vilje og blir stående
    const dark = part.reduce((m, j) => Math.max(m, data[j]), 0) > 0.45;
    if (area < (dark ? 0.8 : minAreaMm2)) for (const j of part) speck[j] = 1;
  }
  // Omrisset følger bakgrunnen, ikke lyse felt inne i motivet
  const filled = data.map((v, i) => (outside[i] ? v : speck[i] ? 0 : Math.max(v, level * 1.5)));
  return { filled: { ...grid, data: filled }, outside, speck };
}

/**
 * Hvor mørkt det må være for å regnes som motiv. Er papiret rent, settes grensen lavt, så også lyse deler av
 * motivet (en hvit buk, en lys kant) får omriss. Er papiret flekkete, holdes den oppe.
 */
function rimLevel(grid, floor) {
  const { cols: W, rows: H, data } = grid;
  const d = Math.max(2, Math.round(Math.min(W, H) * 0.03));
  const ring = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x < d || y < d || x >= W - d || y >= H - d) ring.push(data[y * W + x]);
  ring.sort((p, q) => p - q);
  const paper = ring[Math.floor(ring.length * 0.85)];
  return Math.min(floor, Math.max(floor * 0.45, paper * 1.4 + 0.02));
}

/** Omrisset som hinder og mål: strøk skal ikke ligge oppå det, men gjerne ende i det. */
function rimOf(lines) {
  const hash = new SpatialHash(1);
  for (const l of lines)
    for (let i = 1; i < l.length; i++) {
      const [[x0, y0], [x1, y1]] = [l[i - 1], l[i]];
      const d = Math.hypot(x1 - x0, y1 - y0);
      const a = Math.atan2(y1 - y0, x1 - x0);
      for (let k = 0, n = Math.ceil(d / 0.25); k < n; k++) hash.insert(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, a);
    }
  return {
    near: (x, y, r) => hash.hasNear(x, y, r),
    beside: (x, y, r, angle) => hash.hasNear(x, y, r, (e) => Math.abs(Math.cos(e.item - angle)) > 0.94),
    /** Forlenger enden av et strøk til omrisset når den stopper like ved. */
    reach(pl) {
      for (const first of [true, false]) {
        const e = first ? pl[0] : pl[pl.length - 1];
        const q = first ? pl[Math.min(3, pl.length - 1)] : pl[Math.max(0, pl.length - 4)];
        const ux = e[0] - q[0];
        const uy = e[1] - q[1];
        const l = Math.hypot(ux, uy) || 1;
        let hit = null;
        for (let d = 0; d <= 1.2 && !hit; d += 0.15) {
          const p = [e[0] + (ux / l) * d, e[1] + (uy / l) * d];
          const c = hash.nearest(p[0], p[1], 0.2);
          if (c) hit = [c.x, c.y];
        }
        if (hit) first ? pl.unshift(hit) : pl.push(hit);
      }
      return pl;
    },
  };
}

/**
 * @param b      tegneområdet i mm
 * @param field  fra core/formField.js
 * @param o      parametrene i generators/flowHatching.js, med minDarkness, og gjerne details fra core/formDetails.js
 */
export function formHatching(b, field, o, rng, noise, progress) {
  const base = (o.primaryAngleDeg * Math.PI) / 180;
  const follow = o.followImageContours;
  const floor = o.minDarkness;
  const { grid } = field;
  const details = o.details;
  const calm = calmField(field, 3 * (o.formSmoothMm || 1.6) ** 0.5, details?.drawn);
  const edgeTone = rimLevel(grid, floor);
  const { filled, speck, outside } = motif(grid, edgeTone, 8, calm.soft);
  const marked = (mask, x, y) => {
    const i = Math.floor((x - grid.x0) / grid.cellMm);
    const j = Math.floor((y - grid.y0) / grid.cellMm);
    return i >= 0 && j >= 0 && i < grid.cols && j < grid.rows && mask[j * grid.cols + i] === 1;
  };
  // Mørke felt tegnes for seg, så linjene rundt stopper i omrisset deres
  const spots = (details?.spots || []).filter((p) => !marked(outside, p.x, p.y));
  const spotHash = new SpatialHash(4);
  for (const p of spots) spotHash.insert(p.x, p.y, shapeTester([p.line]));
  const inSpot = (x, y) => spots.length > 0 && spotHash.forEachNear(x, y, 6, (e) => e.item(x, y));
  const dirAt = (x, y) => {
    const [c, s2] = calm.dir(x, y);
    const sure = Math.min(1, Math.hypot(c, s2) * 1.5);
    const angle = Math.atan2(s2, c);
    // Blandes som dobbel vinkel, siden strøket kan gå begge veier. Hovedvinkelen teller bare der formen er utydelig
    const u = 1 - follow + follow * 0.2 * (1 - sure) ** 3;
    return Math.atan2(Math.sin(angle) * (1 - u) + Math.sin(2 * base) * u, Math.cos(angle) * (1 - u) + Math.cos(2 * base) * u) / 2;
  };
  const above = (from, toneAt = field.tone) => (x, y) => {
    const d = toneAt(x, y);
    return d <= from || marked(speck, x, y) || inSpot(x, y) ? 0 : (d - from) / (1 - from);
  };

  const rims = [];
  if (o.outline) {
    // Der motivet er skåret av bildekanten, skal det ikke tegnes noen ramme
    const edge = 0.6;
    const inner = ([x, y]) => x > b.x + edge && x < b.x + b.w - edge && y > b.y + edge && y < b.y + b.h - edge;
    for (const l of isolines(filled, edgeTone)) {
      let part = [];
      for (const pt of [...l, null]) {
        if (pt && inner(pt)) {
          part.push(pt);
          continue;
        }
        if (part.length > 1 && length(part) >= 6) rims.push(chaikin(simplify(part, 0.12), 2));
        part = [];
      }
    }
  }
  rims.push(...spots.map((p) => p.line));
  const rim = rims.length ? rimOf(rims) : null;

  const minS = o.hatchSpacingMinMm;
  const common = { minS, maxS: Math.max(o.hatchSpacingMaxMm, minS), shortest: 1, lightShortest: 4, rim };
  const strokes = layer(b, above(floor), dirAt, common, rng, (v) => progress?.(v * 0.6));
  if (o.crossDark) {
    const turn = (o.crossAngleDeg * Math.PI) / 180;
    const s = Math.max(minS * 1.4, minS + 0.2);
    strokes.push(...layer(b, above(o.crossFrom, calm.tone), (x, y) => dirAt(x, y) + turn, { ...common, minS: s, maxS: s, lightShortest: 1.6 }, rng, (v) => progress?.(0.6 + v * 0.3)));
  }
  const hand = { ...o, angleJitterDeg: o.angleJitterDeg * 0.3 };
  const out = [];
  for (const pl of strokes)
    for (const s of lifts(pl, o.strokeLengthMinMm, o.strokeLengthMaxMm, rng)) {
      // Lange strøk får ikke større utslag enn korte: hånden retter seg inn underveis
      const k = Math.min(1, 12 / Math.max(1, (s.length - 1) * STEP));
      const h = handStroke(s, { ...hand, angleJitterDeg: hand.angleJitterDeg * k, curvatureAmount: hand.curvatureAmount * k }, rng, noise);
      out.push(rim ? rim.reach(h) : h);
    }
  for (const p of spots) {
    const angle = dirAt(p.x, p.y) + 0.6;
    const s = Math.max(0.35, spacingFor(p.tone, minS, common.maxS) * 0.8);
    for (const l of hatchSpot(p.line, angle, s)) out.push(l);
  }
  for (const d of details?.dots || []) {
    if (marked(outside, d.x, d.y) || marked(speck, d.x, d.y)) continue;
    const [ux, uy] = [(Math.cos(d.angle) * d.len) / 2, (Math.sin(d.angle) * d.len) / 2];
    out.push([[d.x - ux, d.y - uy], [d.x + ux, d.y + uy]]);
  }
  return out.concat(rims);
}
