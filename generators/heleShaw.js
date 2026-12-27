// generators/heleShaw.js
// Hele-Shaw-celle: en tynn væske presses inn i en tykk mellom to glassplater, og kanten deler seg i runde fingre
// (Saffman og Taylor, 1958). Kanten flytter seg dit trykket i den tykke væsken faller brattest, og overflatespenningen
// holder igjen de smaleste fingrene. Linjene viser kanten på ulike tidspunkt.

import { isolines } from '../core/marchingSquares.js';
import { simplify, chaikin, length } from '../core/polyline.js';
import { ring, TAU } from '../core/machine.js';

export const meta = {
  id: 'heleShaw',
  name: 'Viskøse fingre (Hele-Shaw-celle)',
  category: 'Fysikk og felt',
  fileVariant: 'cell',
  starts: [
    { name: 'Rund celle', params: {} },
    { name: 'Tynne fingre', params: { tension: 5, fronts: 3 } },
    { name: 'Brede fingre', params: { tension: 80, fronts: 22 } },
    { name: 'Opp fra kanten', params: { cell: 'channel', fronts: 18 } },
  ],
  params: [
    { key: 'cell', label: 'Væsken kommer fra', type: 'select', options: ['radial', 'channel'], labels: { radial: 'Et hull i midten', channel: 'Nederste kant' }, default: 'radial' },
    { key: 'tension', label: 'Overflatespenning (smale til brede fingre)', help: 'Lav spenning gir mange tynne fingre.', type: 'range', min: 0, max: 100, step: 1, default: 38 },
    { key: 'uneven', label: 'Ujevnheter som starter fingrene (%)', type: 'range', min: 5, max: 100, step: 1, default: 45 },
    { key: 'sizePct', label: 'Hvor langt væsken når (%)', type: 'range', min: 20, max: 98, step: 1, default: 92 },
    { key: 'fronts', label: 'Antall linjer (tidspunkter)', type: 'range', min: 1, max: 40, step: 1, default: 13 },
    { key: 'border', label: 'Tegn glassplaten', type: 'checkbox', default: false },
  ],
};

function channel({ boundsMm: b, params: p, noise, progress }) {
  const area = b;
  // Kanten er alltid like mange ruter tykk, så rutenes størrelse bestemmer hvor smale fingrene kan bli
  const count = Math.round(225 - 1.3 * p.tension);
  const cell = Math.max(area.w, area.h) / count;
  const [W, H] = [Math.floor(area.w / cell), Math.floor(area.h / cell)];
  const n = W * H;
  let fluid = new Float32Array(n); // 1 der den tynne væsken er, 0 ellers, med en myk overgang
  let next = new Float32Array(n);
  const time = new Float32Array(n).fill(-1);
  const press = new Float32Array(n);
  const wall = new Uint8Array(n); // utenfor cellen: trykket er 0
  const bumps = new Float32Array(n);
  const size = 0.09;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const o = j * W + i;
    const d = H - 1 - j;
    bumps[o] = 1 + (p.uneven / 100) * 0.9 * noise.simplex2(i * size, j * size);
    if (j < 2) wall[o] = 1;
    // Starten er litt bulkete, så fingrene får noe å vokse fra
    const edge = 4 + 1.6 * noise.simplex2(i * 0.12, 7);
    fluid[o] = 1 / (1 + Math.exp((d - edge) / 1.4));
    if (fluid[o] > 0.5) {
      time[o] = 0;
      press[o] = 1;
    }
  }
  const goal = p.sizePct / 100;
  const pull = new Float32Array(n);
  let clock = 0;
  let steepest = 0;
  for (let step = 0; step < 2600; step++) {
    // Trykket jevnes ut (overavslappet Gauss–Seidel), og starter fra forrige runde
    for (let k = 0; k < (step ? 3 : 260); k++) for (let odd = 0; odd < 2; odd++) for (let j = 1; j < H - 1; j++) for (let o = j * W + ((j + odd) & 1); o < (j + 1) * W; o += 2) {
      if (wall[o]) continue;
      if (fluid[o] > 0.5) {
        press[o] = 1;
        continue;
      }
      const l = o % W ? press[o - 1] : press[o + 1];
      const r = (o + 1) % W ? press[o + 1] : press[o - 1];
      press[o] += 1.8 * ((l + r + press[o - W] + press[o + W]) / 4 - press[o]);
    }
    // Hvor bratt trykket faller ved kanten, målt over tre ruter så retningen på rutenettet ikke synes
    let top = 1e-9;
    for (let j = 2; j < H - 2; j++) for (let i = 0; i < W; i++) {
      const o = j * W + i;
      const m = fluid[o];
      if (m < 0.02 || m > 0.98 || wall[o]) continue;
      const [l, r] = [i > 1 ? o - 2 : o + 2, i < W - 2 ? o + 2 : o - 2];
      const [l1, r1] = [i > 0 ? o - 1 : o + 1, i < W - 1 ? o + 1 : o - 1];
      const gx = (press[r] - press[l]) * 2 + press[r1 - W] - press[l1 - W] + press[r1 + W] - press[l1 + W];
      const gy = (press[o + 2 * W] - press[o - 2 * W]) * 2 + press[r1 + W] - press[r1 - W] + press[l1 + W] - press[l1 - W];
      const g = Math.sqrt(gx * gx + gy * gy) * bumps[o];
      pull[o] = g;
      if (g > top) top = g;
    }
    steepest = step ? steepest * 0.9 + top * 0.1 : top;
    clock += 1 / steepest;
    // Kanten flytter seg med trykkfallet, og den myke overgangen glatter ut spisser slik overflatespenningen gjør
    let done = false;
    for (let j = 1; j < H - 1; j++) for (let i = 0; i < W; i++) {
      const o = j * W + i;
      const m = fluid[o];
      const [l, r] = [i ? o - 1 : o + 1, i < W - 1 ? o + 1 : o - 1];
      const lap = (4 * (fluid[l] + fluid[r] + fluid[o - W] + fluid[o + W]) + fluid[l - W] + fluid[r - W] + fluid[l + W] + fluid[r + W] - 20 * m) / 6;
      if (!lap && (m === 0 || m === 1)) {
        next[o] = m;
        continue;
      }
      const g = m > 0.02 && m < 0.98 ? Math.min(0.49, (0.47 * pull[o]) / steepest) : m >= 0.98 ? 0.4 : 0;
      let v = m + 0.2 * (lap + 1.1 * m * (1 - m) * (m - 0.5 + g));
      if (v < 1e-4) v = 0;
      else if (v > 0.9999) v = 1;
      next[o] = v;
      if (v > 0.5 && time[o] < 0) {
        time[o] = clock;
        if (H - j >= H * goal) done = true;
      }
    }
    for (let i = 0; i < W; i++) {
      next[i] = next[W + i];
      next[(H - 1) * W + i] = next[(H - 2) * W + i];
    }
    [fluid, next] = [next, fluid];
    if (step % 40 === 0) progress?.(Math.min(0.95, step / 1500));
    if (done) break;
  }
  // Tidspunktet hver rute ble fylt, som et landskap. Høydelinjene er kanten på ulike tidspunkt.
  const end = clock * 1.0001;
  const age = Float32Array.from(time, (t) => (t < 0 ? end * 1.25 : t));
  const grid = { cols: W, rows: H, data: blur(blur(age, W, H), W, H), cellMm: cell, x0: area.x, y0: area.y };
  // Like store mellomrom i areal: tidspunktene velges etter hvor mange ruter som er fylt
  const order = Array.from(time).filter((t) => t > 0).sort((a, c) => a - c);
  const m = Math.round(p.fronts);
  const fronts = [];
  for (let k = 1; k <= m; k++) {
    const share = (k / m) ** 1.6;
    const t = k === m ? end * 1.06 : order[Math.min(order.length - 1, Math.floor(share * order.length))];
    for (const pl of isolines(grid, t, { padValue: 0 })) {
      if (length(pl) < cell * 8) continue;
      const line = simplify(chaikin(pl, 2), 0.02);
      fronts.push(...insideOnly(line, area, cell));
    }
  }
  return fronts;
}

/**
 * Rund celle: hver finger følges for seg. Tuppen søker bort fra de andre fingrene, der trykket faller brattest, og blir
 * bredere mens den vokser. Når den er bredere enn overflatespenningen kan holde sammen, deler den seg i to. Fingre som
 * havner i skyggen av andre, stopper. Slik beskrives fingrene i rund celle hos Lincoln Paterson (1981).
 */
function radial({ boundsMm: b, params: p, rng, progress }) {
  const R = (Math.min(b.w, b.h) / 2) * 0.99;
  const goal = (R * p.sizePct) / 100;
  const widest = (R * (4 + 13 * (p.tension / 100))) / 100; // halv bredde når fingeren deler seg
  const odd = p.uneven / 100;
  const hub = widest * 1.6;
  const pace = widest * 0.22;
  const drops = [[0, 0, hub, 0, 0, -1]]; // x, y, halv bredde, tidspunkt, finger, fingeren den vokste ut av
  const count = Math.max(4, Math.min(9, Math.round((TAU * hub) / (widest * 1.9))));
  const turn = rng.range(0, TAU);
  let id = 0;
  let tips = Array.from({ length: count }, (_, i) => {
    const a = turn + ((i + odd * rng.range(-0.3, 0.3)) / count) * TAU;
    return { x: hub * 0.6 * Math.cos(a), y: hub * 0.6 * Math.sin(a), a, w: widest * rng.range(0.55, 0.8), speed: 1 + odd * rng.range(-0.2, 0.2), id: ++id, kin: 0, stem: 0, age: 0 };
  });
  let clock = 0;
  let front = hub;
  while (tips.length && front + widest * 0.8 < goal && clock < 3000) {
    clock++;
    const next = [];
    for (const t of tips) {
      // Bort fra de andre tuppene og ut fra midten
      const r = Math.hypot(t.x, t.y) || 1;
      let [px, py] = [(t.x / r) * 1.2, (t.y / r) * 1.2];
      for (const o of tips) {
        if (o === t) continue;
        const [dx, dy] = [t.x - o.x, t.y - o.y];
        const d2 = dx * dx + dy * dy + widest;
        px += (dx * widest * 1.6) / d2;
        py += (dy * widest * 1.6) / d2;
      }
      let da = Math.atan2(py, px) - t.a;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      t.a += Math.max(-0.12, Math.min(0.12, da * 0.14)) + odd * rng.range(-0.05, 0.05);
      const step = pace * t.speed * Math.min(1, (r + t.w) / front) ** 1.3;
      const [x, y] = [t.x + step * Math.cos(t.a), t.y + step * Math.sin(t.a)];
      t.age += step;
      // En finger som er i ferd med å treffe en annen, eller har sakket for langt akterut, stopper
      const ahead = t.w * 0.9;
      const [hx, hy] = [x + ahead * Math.cos(t.a), y + ahead * Math.sin(t.a)];
      let free = step > pace * 0.3;
      if (free) for (const [ox, oy, ow, , who, stem] of drops) if (who !== t.id && who !== t.kin && (!t.kin || stem !== t.kin) && (who || r > hub * 1.5) && Math.hypot(ox - hx, oy - hy) < ow + widest * 0.2) {
        free = false;
        break;
      }
      if (!free) continue;
      Object.assign(t, { x, y, w: t.w + step * 0.2 });
      drops.push([x, y, t.w * 0.72, clock, t.id, t.stem]);
      front = Math.max(front, Math.hypot(x, y) + t.w);
      if (t.w > widest * (t.limit ?? 1)) {
        const wide = rng.range(0.42, 0.6);
        for (const s of [-1, 1]) next.push({ x: x - s * Math.sin(t.a) * t.w * 0.42, y: y + s * Math.cos(t.a) * t.w * 0.42, a: t.a + s * wide, w: t.w * 0.6, speed: 1 + odd * rng.range(-0.18, 0.18), id: ++id, kin: t.id, stem: t.id, age: 0, limit: 1 + odd * rng.range(-0.2, 0.35) });
      } else next.push(t);
    }
    // Søsken får vokse fra hverandre før de regnes som naboer
    for (const t of next) if (t.kin && t.age > widest * 2.2) t.kin = 0;
    tips = next;
    if (clock % 20 === 0) progress?.(Math.min(0.6, (front / goal) * 0.6));
  }
  // Figuren fyller den valgte delen av cellen, uansett hvilken finger som kom lengst
  const reached = Math.max(...drops.map(([x, y, w]) => Math.hypot(x, y) + w));
  for (const d of drops) for (let k = 0; k < 3; k++) d[k] *= goal / reached;
  const [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2];
  const cell = Math.max(0.35, Math.min(1, widest / 7));
  const size = Math.ceil((2 * R) / cell) + 6;
  const m = Math.round(p.fronts);
  const out = [];
  for (let f = 1; f <= m; f++) {
    const now = clock * (f / m);
    const grid = { cols: size, rows: size, data: new Float32Array(size * size).fill(-3 * widest), cellMm: cell, x0: cx - (size * cell) / 2, y0: cy - (size * cell) / 2 };
    for (const [x, y, w, born] of drops) {
      if (born > now) continue;
      // Kanten kryper litt videre bak tuppen også, så linjene ikke legger seg oppå hverandre
      const grown = w * (0.45 + 0.55 * Math.min(1, (now - born + 2) / (clock * 0.75 + 2)) ** 0.55);
      const wNow = m === 1 ? w : born ? grown : hub * (0.45 + 0.55 * (f / m));
      const [gx, gy, r] = [(cx + x - grid.x0) / cell - 0.5, (cy + y - grid.y0) / cell - 0.5, (wNow + 3 * cell) / cell];
      for (let j = Math.max(0, Math.ceil(gy - r)); j <= Math.min(size - 1, gy + r); j++) for (let i = Math.max(0, Math.ceil(gx - r)); i <= Math.min(size - 1, gx + r); i++) {
        const v = wNow - Math.hypot(i - gx, j - gy) * cell;
        if (v > grid.data[j * size + i]) grid.data[j * size + i] = v;
      }
    }
    // Overflatespenningen runder av innhuggene mellom fingrene
    for (let k = 0; k < grid.data.length; k++) grid.data[k] = Math.max(-3 * cell, grid.data[k]);
    for (let k = 0; k < 3; k++) grid.data = blur(grid.data, size, size);
    for (const pl of isolines(grid, -0.3 * cell)) if (length(pl) > widest * 3) out.push(simplify(chaikin(pl, 1), 0.02));
    progress?.(0.6 + (0.4 * f) / m);
  }
  return out;
}

export function generate(ctx) {
  const { boundsMm: b, params: p } = ctx;
  const round = p.cell !== 'channel';
  const layers = [{ layerIndex: 0, name: 'Fingre', polylines: round ? radial(ctx) : channel(ctx) }];
  if (p.border) layers.push({ layerIndex: 1, name: 'Glass', polylines: [round ? ring(b.x + b.w / 2, b.y + b.h / 2, (Math.min(b.w, b.h) / 2) * 0.995) : [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h], [b.x, b.y]]] });
  return layers.filter((l) => l.polylines.length);
}

/** Jevner ut et rutenett over 3 × 3 ruter. */
function blur(src, W, H) {
  const out = new Float32Array(src.length);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    let [s, w] = [0, 0];
    for (let y = Math.max(0, j - 1); y <= Math.min(H - 1, j + 1); y++) for (let x = Math.max(0, i - 1); x <= Math.min(W - 1, i + 1); x++) {
      const k = (x === i ? 2 : 1) * (y === j ? 2 : 1);
      s += k * src[y * W + x];
      w += k;
    }
    out[j * W + i] = s / w;
  }
  return out;
}

/** Deler linjene der de følger kanten av cellen. */
function insideOnly(pl, a, cell) {
  const out = [];
  let run = [];
  for (const q of pl) {
    if (q[0] > a.x + cell && q[0] < a.x + a.w - cell * 1.5 && q[1] < a.y + a.h - cell * 2) run.push(q);
    else {
      if (run.length > 1) out.push(run);
      run = [];
    }
  }
  if (run.length > 1) out.push(run);
  return out;
}
