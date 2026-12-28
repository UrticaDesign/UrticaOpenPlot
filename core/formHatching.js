// core/formHatching.js
// Skravering som i et kobberstikk: strøkene ligger side om side og følger formene i bildet. Tonen kommer fra
// avstanden mellom dem, og i mørke partier legges det nye strøk på skrå over de første.

import { SpatialHash } from './spatialHash.js';
import { isolines } from './marchingSquares.js';
import { handStroke } from './hatching.js';
import { chaikin, length, simplify } from './polyline.js';

const STEP = 0.4;

/** Linjeavstand som gir riktig tone: dobbelt så mørkt betyr dobbelt så mange linjer. */
const spacingFor = (t, minS, maxS) => 1 / (1 / maxS + (1 / minS - 1 / maxS) * Math.max(0, Math.min(1, t)));

/** Ett lag: linjer side om side langs dirAt, bare der toneAt gir mer enn null. */
function layer(b, toneAt, dirAt, o, rng, progress) {
  const { minS, maxS } = o;
  const hash = new SpatialHash(Math.max(0.5, minS));
  const inside = (x, y) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
  const cand = [];
  for (let y = b.y; y < b.y + b.h; y += minS)
    for (let x = b.x; x < b.x + b.w; x += minS) {
      const p = [x + rng.random() * minS, y + rng.random() * minS];
      if (toneAt(p[0], p[1]) > 0) cand.push(p);
    }
  // Mørke partier først: der er formen tydeligst, og resten av linjene legger seg langs dem
  const starts = cand.map((p) => [p, toneAt(p[0], p[1]) + rng.random() * 0.4]).sort((a, c) => c[1] - a[1]).map((c) => c[0]);
  const queue = [];
  const strokes = [];
  let id = 0;
  let head = 0;
  let n = 0;
  while (head < queue.length || n < starts.length) {
    const [sx, sy] = head < queue.length ? queue[head++] : starts[n++];
    if ((n & 511) === 0) progress?.(n / Math.max(1, starts.length));
    if (!inside(sx, sy)) continue;
    const t0 = toneAt(sx, sy);
    if (t0 <= 0 || hash.hasNear(sx, sy, spacingFor(t0, minS, maxS) * 0.92)) continue;
    const mine = id++;
    const target = rng.range(Math.min(o.lenMin, o.lenMax), Math.max(o.lenMin, o.lenMax));
    const trace = (sign) => {
      const pts = [];
      let x = sx;
      let y = sy;
      let prev = dirAt(x, y) + (sign < 0 ? Math.PI : 0);
      for (let l = 0; l < target / 2; l += STEP) {
        let a = dirAt(x, y);
        if (Math.cos(a - prev) < 0) a += Math.PI;
        if (Math.cos(a - prev) < 0.6) break; // brå sving: to former møtes
        const nx = x + Math.cos(a) * STEP;
        const ny = y + Math.sin(a) * STEP;
        const t = inside(nx, ny) ? toneAt(nx, ny) : 0;
        if (t <= 0 || hash.hasNear(nx, ny, spacingFor(t, minS, maxS) * 0.65, (e) => e.item !== mine)) break;
        pts.push([nx, ny]);
        x = nx;
        y = ny;
        prev = a;
      }
      return pts;
    };
    const pl = trace(-1).reverse().concat([[sx, sy]], trace(1));
    if ((pl.length - 1) * STEP < o.shortest) continue;
    for (const p of pl) hash.insert(p[0], p[1], mine);
    strokes.push(pl);
    // Neste strøk legges ved siden av dette, på begge sider
    for (let i = 0; i < pl.length; i += 4) {
      const [x, y] = pl[i];
      const a = dirAt(x, y) + Math.PI / 2;
      const s = spacingFor(toneAt(x, y), minS, maxS);
      for (const k of [s, -s]) queue.push([x + Math.cos(a) * k, y + Math.sin(a) * k]);
    }
  }
  return strokes;
}

/** Fyller lyse felt inne i motivet, så omrisset bare går mot bakgrunnen. Bakgrunnen er det lyse som når bildekanten. */
function motif(grid, level) {
  const { cols: W, rows: H, data } = grid;
  const outside = new Uint8Array(W * H);
  const stack = [];
  const visit = (i) => {
    if (outside[i] || data[i] >= level) return;
    outside[i] = 1;
    stack.push(i);
  };
  for (let x = 0; x < W; x++) {
    visit(x);
    visit((H - 1) * W + x);
  }
  for (let y = 0; y < H; y++) {
    visit(y * W);
    visit(y * W + W - 1);
  }
  while (stack.length) {
    const i = stack.pop();
    const x = i % W;
    if (x > 0) visit(i - 1);
    if (x < W - 1) visit(i + 1);
    if (i >= W) visit(i - W);
    if (i < W * (H - 1)) visit(i + W);
  }
  return [{ ...grid, data: data.map((v, i) => (outside[i] ? v : Math.max(v, level * 1.5))) }, level];
}

/**
 * @param b      tegneområdet i mm
 * @param field  fra core/formField.js
 * @param o      parametrene i generators/flowHatching.js, med minDarkness
 */
export function formHatching(b, field, o, rng, noise, progress) {
  const base = (o.primaryAngleDeg * Math.PI) / 180;
  const follow = o.followImageContours;
  const floor = o.minDarkness;
  const dirAt = (x, y) => {
    const { angle, sure } = field.dir(x, y);
    const w = follow * (0.35 + 0.65 * sure);
    // Blandes som dobbel vinkel, siden strøket kan gå begge veier
    return Math.atan2(Math.sin(2 * angle) * w + Math.sin(2 * base) * (1 - w) * 0.6, Math.cos(2 * angle) * w + Math.cos(2 * base) * (1 - w) * 0.6) / 2;
  };
  const above = (from) => (x, y) => {
    const d = field.tone(x, y);
    return d <= from ? 0 : (d - from) / (1 - from);
  };
  const common = { minS: o.hatchSpacingMinMm, maxS: Math.max(o.hatchSpacingMaxMm, o.hatchSpacingMinMm), lenMin: o.strokeLengthMinMm, lenMax: o.strokeLengthMaxMm, shortest: 0.8 };
  const strokes = layer(b, above(floor), dirAt, common, rng, (v) => progress?.(v * 0.6));
  if (o.crossDark) {
    const turn = (o.crossAngleDeg * Math.PI) / 180;
    const from = o.crossFrom;
    strokes.push(...layer(b, above(from), (x, y) => dirAt(x, y) + turn, { ...common, maxS: Math.max(common.minS * 1.8, common.minS + 0.3) }, rng, (v) => progress?.(0.6 + v * 0.3)));
  }
  const out = strokes.map((s) => handStroke(s, { ...o, angleJitterDeg: o.angleJitterDeg * 0.3 }, rng, noise));
  if (o.outline) {
    // Der motivet er skåret av bildekanten, skal det ikke tegnes noen ramme
    const edge = 0.6;
    const inner = ([x, y]) => x > b.x + edge && x < b.x + b.w - edge && y > b.y + edge && y < b.y + b.h - edge;
    for (const l of isolines(...motif(field.grid, Math.max(0.05, floor * 0.8)))) {
      let part = [];
      for (const pt of [...l, null]) {
        if (pt && inner(pt)) {
          part.push(pt);
          continue;
        }
        if (part.length > 1 && length(part) >= 6) out.push(chaikin(simplify(part, 0.12), 1));
        part = [];
      }
    }
  }
  return out;
}
