// core/lineRoute.js
// Én hel linje gjennom punktene i TSP-kunst, også når bildet har hvite partier og løse deler. Uten hjelp
// skjærer den korteste ruten tvers over det hvite. Her følger den i stedet motivet:
//   1. treeTour: utgangspunktet går rundt et tre av ruter der det er tegnet noe. Slik går linjen ut i en arm og
//      tilbake igjen, og løse deler henger sammen der det hvite er smalest.
//   2. optimizeTour i core/tsp.js, med whiteCost: å krysse hvitt koster ekstra, så det bare skjer der det må.
//   3. shareBridges: går linjen fram og tilbake over det samme hvite, brukes den samme streken begge veier.
//   4. softenLine: utjevning som krymper krøllene uten at linjen begynner å krysse seg selv.
// DOM-fri.

/**
 * Hvilke ruter det er tegnet noe i. grid: tettheten ({ cols, rows, cellMm, x0, y0, data }), xy: punktene i mm.
 * Returnerer { isWhite(x, y), whiteCost(ax, ay, bx, by) } der whiteCost er mm hvitt på veien, ganget med factor.
 */
export function whiteMap(grid, xy, { limit = 0.015, factor = 4 } = {}) {
  const { cols, rows, cellMm, x0, y0, data } = grid;
  const ink = new Uint8Array(cols * rows);
  for (let i = 0; i < ink.length; i++) if (data[i] > limit) ink[i] = 1;
  for (const [x, y] of xy) {
    const i = Math.max(0, Math.min(cols - 1, Math.floor((x - x0) / cellMm)));
    const j = Math.max(0, Math.min(rows - 1, Math.floor((y - y0) / cellMm)));
    ink[j * cols + i] = 1;
  }
  const isWhite = (x, y) => {
    const i = Math.floor((x - x0) / cellMm), j = Math.floor((y - y0) / cellMm);
    return i < 0 || j < 0 || i >= cols || j >= rows || !ink[j * cols + i];
  };
  const whiteMm = (ax, ay, bx, by) => {
    const L = Math.hypot(bx - ax, by - ay);
    const n = Math.max(1, Math.ceil(L / cellMm));
    let w = 0;
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      if (isWhite(ax + (bx - ax) * t, ay + (by - ay) * t)) w++;
    }
    return (w / n) * L;
  };
  return { isWhite, whiteMm, whiteCost: (ax, ay, bx, by) => factor * whiteMm(ax, ay, bx, by) };
}

/**
 * Tar bort små løse biter: grupper med færre enn minPoints punkter og hvitt rundt på alle kanter.
 * Er alt i bildet små biter, blir alle stående.
 */
export function dropSpecks(xy, white, stepMm, minPoints) {
  if (!(minPoints > 1) || xy.length < 3) return xy;
  const cells = new Map();
  const at = (v) => Math.floor(v / stepMm);
  const key = (i, j) => i * 1e6 + j;
  xy.forEach(([x, y], k) => {
    const c = key(at(x), at(y));
    if (!cells.has(c)) cells.set(c, []);
    cells.get(c).push(k);
  });
  const size = new Map(); // rute → antall punkter i gruppen
  for (const c of cells.keys()) {
    if (size.has(c)) continue;
    const seen = new Set([c]);
    let count = 0;
    for (const q of seen) {
      count += cells.get(q)?.length ?? 0;
      const i = Math.floor(q / 1e6), j = q - i * 1e6;
      for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) {
        const e = key(a, b);
        // Tegnet flate uten punkter (svært lys tone) binder også sammen
        if (!seen.has(e) && (cells.has(e) || !white.isWhite((a + 0.5) * stepMm, (b + 0.5) * stepMm))) seen.add(e);
      }
    }
    for (const q of seen) if (cells.has(q)) size.set(q, count);
  }
  const kept = xy.filter(([x, y]) => size.get(key(at(x), at(y))) >= minPoints);
  return kept.length > 1 ? kept : xy;
}

/**
 * Lukket rute rundt et spenntre av ruter på stepMm. Ruter med blekk ved siden av hverandre henger sammen, og
 * løse deler bindes sammen med den korteste veien over det hvite. Returnerer rekkefølgen (indekser).
 */
export function treeTour(xy, white, stepMm, rng) {
  const n = xy.length;
  if (n < 4) return xy.map((_, i) => i);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of xy) {
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  const big = Math.max(stepMm * 2, Math.max(maxX - minX, maxY - minY) / 1500);
  const W = Math.floor((maxX - minX) / big) + 1;
  const H = Math.floor((maxY - minY) / big) + 1;
  const on = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      let k = 0;
      for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) if (!white.isWhite(minX + (i + (a + 0.5) / 3) * big, minY + (j + (b + 0.5) / 3) * big)) k++;
      if (k >= 4) on[j * W + i] = 1;
    }
  }
  for (const [x, y] of xy) on[Math.floor((y - minY) / big) * W + Math.floor((x - minX) / big)] = 1;

  const root = Int32Array.from(on, (_, i) => i);
  const find = (a) => {
    while (root[a] !== a) a = root[a] = root[root[a]];
    return a;
  };
  // Åpninger mellom ruter: høyre (1) og ned (2)
  const open = new Uint8Array(W * H);
  const join = (a, b) => {
    const ra = find(a), rb = find(b);
    if (ra === rb) return;
    root[ra] = rb;
    if (Math.abs(a - b) === 1 && W > 1) open[Math.min(a, b)] |= 1;
    else open[Math.min(a, b)] |= 2;
  };
  // Tilfeldig rekkefølge gir et naturlig forløp uten rader og kolonner
  const edges = [];
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const a = j * W + i;
      if (!on[a]) continue;
      if (i + 1 < W && on[a + 1]) edges.push([a, a + 1, rng.random()]);
      if (j + 1 < H && on[a + W]) edges.push([a, a + W, rng.random()]);
    }
  }
  edges.sort((p, q) => p[2] - q[2] || p[0] - q[0]);
  for (const [a, b] of edges) join(a, b);

  // Løse deler: bølger fra alle delene møtes i det hvite, og de korteste møtene velges først
  const from = new Int32Array(W * H).fill(-1);
  const dist = new Int32Array(W * H);
  const wave = [];
  for (let c = 0; c < on.length; c++) if (on[c]) (from[c] = c), wave.push(c);
  const nbs = (c) => [c % W ? c - 1 : -1, (c + 1) % W ? c + 1 : -1, c - W, c + W < W * H ? c + W : -1];
  for (let q = 0; q < wave.length; q++) {
    for (const b of nbs(wave[q])) if (b >= 0 && from[b] < 0) (from[b] = wave[q]), (dist[b] = dist[wave[q]] + 1), wave.push(b);
  }
  const start = Int32Array.from(wave.length ? on : [], () => -1);
  for (const c of wave) start[c] = on[c] ? c : start[from[c]];
  const meets = [];
  for (let c = 0; c < W * H; c++) {
    for (const b of [(c + 1) % W ? c + 1 : -1, c + W < W * H ? c + W : -1]) {
      if (b >= 0 && find(start[c]) !== find(start[b])) meets.push([c, b, dist[c] + dist[b]]);
    }
  }
  meets.sort((p, q) => p[2] - q[2] || p[0] - q[0]);
  for (const [a, b] of meets) {
    if (find(start[a]) === find(start[b])) continue;
    for (let c of [a, b]) while (!on[c]) (join(c, from[c]), (on[c] = 1), (c = from[c]));
    join(a, b);
  }

  // Gå rundt treet: hver rute er delt i fire, og ruten følger veggen
  const pts = new Map();
  const sub = big / 2;
  xy.forEach(([x, y], i) => {
    const key = Math.floor((y - minY) / sub) * W * 2 + Math.floor((x - minX) / sub);
    if (!pts.has(key)) pts.set(key, []);
    pts.get(key).push(i);
  });
  const isOpen = (x, y, dx, dy) => {
    // Kan man gå fra delrute (x, y) til naboen uten å krysse treet eller veggen?
    const cx = x >> 1, cy = y >> 1;
    const c = cy * W + cx;
    if (dx) {
      const inside = dx > 0 ? !(x & 1) : x & 1;
      if (inside) return y & 1 ? !(open[c] & 2) : !(cy > 0 && open[c - W] & 2);
      return dx > 0 ? !!(open[c] & 1) : cx > 0 && !!(open[c - 1] & 1);
    }
    const inside = dy > 0 ? !(y & 1) : y & 1;
    if (inside) return x & 1 ? !(open[c] & 1) : !(cx > 0 && open[c - 1] & 1);
    return dy > 0 ? !!(open[c] & 2) : cy > 0 && !!(open[c - W] & 2);
  };
  const first = Math.floor((xy[0][1] - minY) / big) * W + Math.floor((xy[0][0] - minX) / big);
  let x = (first % W) * 2, y = Math.floor(first / W) * 2;
  const sx = x, sy = y;
  let px = -1, py = -1;
  const tour = [];
  do {
    const here = pts.get(y * W * 2 + x);
    let step = null;
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      if ((x + dx === px && y + dy === py) || !isOpen(x, y, dx, dy)) continue;
      step = [dx, dy];
      break;
    }
    if (here) {
      // Punktene i samme delrute tas i retningen ruten går
      if (here.length > 1 && step) here.sort((a, b) => (xy[a][0] - xy[b][0]) * step[0] + (xy[a][1] - xy[b][1]) * step[1] || a - b);
      tour.push(...here);
    }
    if (!step) break;
    px = x;
    py = y;
    x += step[0];
    y += step[1];
  } while ((x !== sx || y !== sy) && tour.length <= n);
  return tour;
}

const crosses = (a, b, c, d) => {
  const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0;
};

/**
 * Broer over hvitt som ligger tett ved siden av hverandre (ut til en løs del og tilbake), blir én strek som
 * brukes begge veier: … a→b … c→d … blir … a→b … c→b→a→d …. minWhite: så mange mm hvitt må streken krysse.
 * Returnerer { line, pins }: pins er plassene i linjen som skal ligge i ro når den mykes opp.
 */
export function shareBridges(line, white, { minWhite, near }) {
  const bridges = [];
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i];
    const w = Math.hypot(b[0] - a[0], b[1] - a[1]) > minWhite ? white.whiteMm(...a, ...b) : 0;
    if (w >= minWhite) bridges.push({ i, a, b, w });
  }
  const via = new Map(); // plass i linjen → punktene som settes inn foran
  const pinned = new Set();
  const free = (p, q) => {
    for (let i = 1; i < line.length; i++) {
      const u = line[i - 1], v = line[i];
      if (u !== p && u !== q && v !== p && v !== q && crosses(p, q, u, v)) return false;
    }
    return true;
  };
  const gap = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const used = new Set();
  const pairs = [];
  // Mange broer finnes bare i svært løse bilder; der står de som de er
  if (bridges.length <= 400) {
    for (const p of bridges) for (const q of bridges) {
      if (q.i <= p.i) continue;
      const d1 = gap(p.b, q.a), d2 = gap(p.a, q.b);
      const max = Math.max(near, Math.min(p.w, q.w) * 0.6);
      if (d1 <= max && d2 <= max) pairs.push([d1 + d2, p, q]);
    }
  }
  pairs.sort((s, t) => s[0] - t[0] || s[1].i - t[1].i);
  for (const [, p, q] of pairs) {
    if (used.has(p) || used.has(q)) continue;
    // Den korteste av de to blir stående
    const [keep, move] = gap(p.a, p.b) <= gap(q.a, q.b) ? [p, q] : [q, p];
    if ((move.a !== keep.b && !free(move.a, keep.b)) || (move.b !== keep.a && !free(keep.a, move.b))) continue;
    used.add(p);
    used.add(q);
    via.set(move.i, [keep.b, keep.a]);
    pinned.add(keep.i);
  }
  const out = [], pins = [];
  line.forEach((pt, i) => {
    const extra = via.get(i);
    if (extra) for (const e of extra) if (e !== out[out.length - 1] && e !== pt) (pins.push(out.length), out.push(e));
    if (pinned.has(i)) pins.push(out.length - 1, out.length);
    else if (pinned.has(i + 1)) pins.push(out.length);
    out.push(pt);
  });
  return { line: out, pins: [...new Set(pins)].sort((a, b) => a - b), bridges };
}

/** Bit for bit: hjørnene kuttes, og så trekkes hvert punkt mot naboene. Endene ligger i ro. */
function softenPart(part, amount, closed) {
  if (part.length < 3) return part;
  // Lange linjer får færre punkter per bue, ellers blir filen for tung
  const cuts = amount > 1 && part.length < 30000 ? 2 : 1;
  let p = part;
  for (let r = 0; r < cuts; r++) {
    const m = p.length, out = closed ? [] : [p[0]];
    for (let i = 0; i < (closed ? m : m - 1); i++) {
      const a = p[i], b = p[(i + 1) % m];
      out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    if (!closed) out.push(p[m - 1]);
    p = out;
  }
  const rounds = Math.round((amount - 1) ** 1.6 * 1.6 * (cuts === 2 ? 4 : 1));
  const m = p.length;
  let X = Float64Array.from(p, (q) => q[0]), Y = Float64Array.from(p, (q) => q[1]);
  let X2 = X.slice(), Y2 = Y.slice();
  for (let r = 0; r < rounds; r++) {
    for (let i = closed ? 0 : 1; i < (closed ? m : m - 1); i++) {
      const a = i ? i - 1 : m - 1, b = i + 1 < m ? i + 1 : 0;
      X2[i] = X[i] * 0.5 + (X[a] + X[b]) * 0.25;
      Y2[i] = Y[i] * 0.5 + (Y[a] + Y[b]) * 0.25;
    }
    [X, X2] = [X2, X];
    [Y, Y2] = [Y2, Y];
  }
  return p.map((_, i) => [X[i], Y[i]]);
}

/**
 * Utjevning av en linje. amount: 0 = rett fra punkt til punkt, 1 = runde hjørner, videre opp blir krøllene
 * stadig roligere. pins: plasser som ligger i ro (broene). closed: linjen slutter der den starter.
 */
export function softenLine(line, amount, { pins = [], closed = false } = {}) {
  if (!(amount > 0) || line.length < 3) return line;
  if (closed && !pins.length) {
    const ring = softenPart(line.slice(0, -1), amount, true);
    return [...ring, ring[0].slice()];
  }
  const stops = [...new Set([0, ...pins, line.length - 1])].sort((a, b) => a - b);
  const out = [line[0]];
  for (let k = 1; k < stops.length; k++) {
    const part = softenPart(line.slice(stops[k - 1], stops[k] + 1), amount, false);
    for (let i = 1; i < part.length; i++) out.push(part[i]);
  }
  return out;
}
