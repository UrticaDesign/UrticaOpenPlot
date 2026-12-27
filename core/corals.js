// core/corals.js
// Seks slags koraller: hjernekorall, stjernekorall, soppkorall, hjortehornkorall, hornkorall (sjøvifte) og øyekorall.
// Skjelettet er bygget av tynne kalkplater (septa) som stråler inn mot midten av hvert dyr. DOM-fri.

import { centroid, clipHalfPlane } from './convex.js';
import { frame, pointCells } from './crackNet.js';
import { insideRings } from './fillEngine.js';
import { isolines } from './marchingSquares.js';
import { clipToShape } from './shapes.js';
import { through } from './wings.js';
import { cutAway, ribbon } from './woodDetails.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
export const CORAL_KINDS = ['brain', 'star', 'mushroom', 'staghorn', 'seafan', 'lophelia'];

/**
 * @param {object} b  rammen (mm)
 * @param {object} o  size: bredden på dalene, koppene eller greinene (mm). whole: hele korallen (ellers fyller mønsteret arket).
 *   level 1–4, gap (mm), dense: hvor tett korallen forgreiner seg (0,3–2), uneven 0–2, fantasy 0–1, rng, noise
 * @returns {{main, septa, fine, cells}}  cells: [ring, …dekket av]
 */
export function coral(kind, b, o) {
  const { size, whole = true, level = 3, gap = 0.8, dense = 1, uneven = 1, fantasy = 0, rng, noise } = o;
  const k = rng.range(0, 500);
  const out = { main: [], septa: [], fine: [], cells: [] };
  const [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2];
  ({ brain, star, mushroom, staghorn, seafan, lophelia })[kind]();
  return out;

  /** Et kuppelformet skjelett: mønsteret lages flatt og bøyes så det blir smalere mot kanten. */
  function dome() {
    if (!whole) return { box: { x: b.x - size, y: b.y - size, w: b.w + 2 * size, h: b.h + 2 * size }, put: (p) => p, edge: null, has: () => true };
    const R = Math.min(b.w, b.h) / 2;
    const [sx, sy] = [Math.min(1.18, b.w / 2 / R), Math.min(1.12, b.h / 2 / R)];
    const reach = 1.42; // hvor langt ut på kula flaten går, i radianer
    const rim = (a) => 1 - 0.05 * uneven * (0.5 + 0.5 * noise.simplex2(Math.cos(a) * 1.2 + k, Math.sin(a) * 1.2)) - 0.012 * uneven * (0.5 + 0.5 * noise.simplex2(Math.cos(a) * 6 + k, Math.sin(a) * 6));
    const F = R * reach;
    const put = ([x, y]) => {
      const [u, v] = [x - cx, y - cy];
      const r = Math.hypot(u, v);
      if (r < 1e-6) return [cx, cy];
      const a = Math.atan2(v, u);
      const f = ((Math.sin(Math.min(1, r / F) * reach) / Math.sin(reach)) * R * rim(a)) / r;
      return [cx + u * f * sx, cy + v * f * sy];
    };
    const edge = Array.from({ length: 181 }, (_, i) => { const a = ((i % 180) / 180) * TAU; return put([cx + Math.cos(a) * F, cy + Math.sin(a) * F]); });
    return { box: { x: cx - F, y: cy - F, w: 2 * F, h: 2 * F }, put, edge, has: (x, y) => Math.hypot(x - cx, y - cy) < F, F };
  }

  function brain() {
    const d = dome();
    const period = size * 1.55;
    const cell = clamp(period / 11, 0.3, 2);
    const [cols, rows] = [Math.ceil(d.box.w / cell), Math.ceil(d.box.h / cell)];
    let u = new Float32Array(cols * rows).map(() => rng.range(-1, 1));
    // Rygger støter fra seg nye rygger på en fast avstand. Etter noen runder blir støyen til lange, buktende daler.
    const r = period / cell;
    const [near, wide] = [Math.max(1, Math.round(r * 0.13)), Math.max(2, Math.round(r * 0.27))];
    for (let i = 0; i < 26; i++) {
      const [p, q] = [smooth(u, cols, rows, near), smooth(u, cols, rows, wide)];
      for (let j = 0; j < u.length; j++) {
        const [x, y] = [j % cols, Math.floor(j / cols)];
        // Langs fantasien følger dalene en spiral
        const pull = fantasy ? fantasy * 0.5 * Math.sin((Math.hypot(x - cols / 2, y - rows / 2) / r) * TAU * 0.86 + 2 * Math.atan2(y - rows / 2, x - cols / 2)) : 0;
        u[j] = Math.tanh(7 * (p[j] - q[j]) + pull);
      }
    }
    // Høyden som brukes videre, er rund på toppen av ryggene og i bunnen av dalene
    u = smooth(u, cols, rows, Math.max(1, Math.round(r * 0.13)));
    const top = u.reduce((m, v) => Math.max(m, Math.abs(v)), 1e-6);
    u = u.map((v) => v / top);
    const grid = { cols, rows, data: u, cellMm: cell, x0: d.box.x, y0: d.box.y };
    const at = (x, y) => {
      const [i, j] = [clamp((x - d.box.x) / cell - 0.5, 0, cols - 1.001), clamp((y - d.box.y) / cell - 0.5, 0, rows - 1.001)];
      const [a, c] = [Math.floor(i), Math.floor(j)];
      const [f, g] = [i - a, j - c];
      return mix(mix(u[c * cols + a], u[c * cols + a + 1], f), mix(u[(c + 1) * cols + a], u[(c + 1) * cols + a + 1], f), g);
    };
    // Dalene er bredere enn ryggene
    const lvl = 0.22;
    const walls = isolines(grid, lvl).filter((pl) => pl.length > 6);
    const show = (to, lines) => {
      const flat = d.edge ? clipDisc(lines, cx, cy, d.F) : lines;
      out[to].push(...flat.filter((pl) => pl.length > 1).map((pl) => pl.map(d.put)));
    };
    show('main', walls);
    out.cells = nest(d.edge ? walls.map((pl) => pl.map(([x, y]) => { const q = Math.hypot(x - cx, y - cy); const f = q > d.F ? d.F / q : 1; return [cx + (x - cx) * f, cy + (y - cy) * f]; })) : walls, at, lvl).map((g) => g.map((ring) => ring.map(d.put)));
    if (d.edge) out.main.push(d.edge);
    if (level < 2) return;
    // Septa: tynne plater på tvers av veggen, ned i dalen og litt inn over ryggen
    const every = gap * (level === 2 ? 1.7 : level === 3 ? 1.15 : 0.8);
    const lines = [];
    let count = 0;
    for (const pl of walls) {
      let left = 0;
      for (let i = 1; i < pl.length; i++) {
        const [p, q] = [pl[i - 1], pl[i]];
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        while (left < l) {
          const [x, y] = [mix(p[0], q[0], left / l), mix(p[1], q[1], left / l)];
          const squash = d.edge ? Math.max(0.25, Math.cos((Math.hypot(x - cx, y - cy) / d.F) * 1.42)) : 1;
          left += (every * rng.range(1 - 0.25 * uneven, 1 + 0.25 * uneven)) / squash ** 0.5;
          const e = cell * 0.7;
          const [gx, gy] = [at(x + e, y) - at(x - e, y), at(x, y + e) - at(x, y - e)];
          const g = Math.hypot(gx, gy);
          if (g < 1e-4) continue;
          const [nx, ny] = [-gx / g, -gy / g];
          const long = count++ % 2 ? 0.5 : 1;
          const walk = (s, max) => {
            const line = [[x, y]];
            let was = at(x, y) * s;
            for (let m = size * 0.06; m <= max; m += size * 0.06) {
              const z = [x + nx * m * s, y + ny * m * s];
              const now = at(...z) * s;
              if (now >= was - 1e-4) break;
              was = now;
              line.push(z);
            }
            return line;
          };
          const [into, over] = [walk(1, size * 0.46 * long * rng.range(0.85, 1.05)), walk(-1, size * 0.2)];
          const [e0, e1] = [into.at(-1), over.at(-1)];
          if (into.length + over.length > 2) lines.push([e1, [x, y], e0]);
        }
        left -= l;
      }
    }
    show('septa', lines);
    if (level > 2) {
      // Rillen på toppen av ryggen og den smale midtlinjen i dalen
      show('fine', isolines(grid, 0.72).filter((pl) => pl.length > 8));
      if (level > 3) show('fine', isolines(grid, -0.78).filter((pl) => pl.length > 8));
    }
  }

  /** En rund kopp med plater. Midten er en svampete klump. at: der koppen står, turn: der den første platen peker. */
  function cup([x, y], r, { squash = 1, lean = 0, major = 12, covers = [], costae = null, put = (p) => p, deep = 0.3 }) {
    const id = rng.range(0, 99);
    const [ca, sa] = [Math.cos(lean), Math.sin(lean)];
    const spot = (a, f) => {
      const g = r * f * (1 + 0.06 * uneven * noise.simplex2(Math.cos(a) * 1.3 + id, Math.sin(a) * 1.3));
      const [u, v] = [Math.cos(a) * g, Math.sin(a) * g * squash];
      return put([x + u * ca - v * sa, y + u * sa + v * ca]);
    };
    const ring = Array.from({ length: 41 }, (_, i) => spot(((i % 40) / 40) * TAU, 1));
    const show = (to, lines, least = 0.25) => out[to].push(...cutAway(lines, covers, least));
    show('main', [ring]);
    out.cells.push([ring, ...covers.map((q) => q.ring)]);
    if (level < 2) return ring;
    const n = major * (level > 3 ? 4 : level > 2 ? 2 : 1);
    const fits = Math.max(6, Math.min(n, Math.floor((TAU * r * Math.sqrt(squash)) / (gap * 0.62))));
    const step = fits < n ? Math.max(6, Math.floor(fits / 2) * 2) : n;
    for (let i = 0; i < step; i++) {
      const a = (i / step) * TAU + rng.range(-0.1, 0.1) * uneven * (TAU / step) * 2;
      // Annenhver plate er kortere
      const to = i % 4 === 0 ? deep : i % 2 === 0 ? deep + 0.12 : deep + 0.38;
      const from = costae ? 1 + costae * rng.range(0.6, 1) : 1.03;
      show('septa', [Array.from({ length: 6 }, (_, j) => { const f = mix(from, to, j / 5); return spot(a + fantasy * 1.6 * (1 - f) + 0.05 * uneven * noise.simplex2(f * 3, i + id), f); })]);
    }
    if (level > 2 && r > 1.6) show('fine', [Array.from({ length: Math.round(clamp(r * 9, 14, 60)) }, () => spot(rng.range(0, TAU), deep * 0.72 * Math.sqrt(rng.random())))]);
    return ring;
  }

  function star() {
    const d = dome();
    const r = size / 2;
    // Dyrene deler seg og presser hverandre til jevn avstand
    const pts = [];
    const hash = new Map();
    const step = size * mix(1.3, 0.9, clamp((dense - 0.3) / 1.7, 0, 1));
    const key = (x, y) => `${Math.floor(x / step)},${Math.floor(y / step)}`;
    const area = d.box.w * d.box.h;
    for (let i = 0; i < Math.min(60000, (area / (step * step)) * 90); i++) {
      const p = [rng.range(d.box.x, d.box.x + d.box.w), rng.range(d.box.y, d.box.y + d.box.h)];
      let ok = true;
      for (let s = -1; s < 2 && ok; s++) for (let t = -1; t < 2 && ok; t++) for (const q of hash.get(key(p[0] + s * step, p[1] + t * step)) ?? []) if (Math.hypot(p[0] - q[0], p[1] - q[1]) < step) ok = false;
      if (!ok) continue;
      hash.set(key(...p), [...(hash.get(key(...p)) ?? []), p]);
      pts.push(p);
    }
    const even = pointCells(frame(d.box), pts, 4).map((q) => centroid(q)).filter((q) => d.has(...q));
    for (const p of even) {
      const close = Math.min(step * 1.5, ...even.map((q) => (q === p ? Infinity : Math.hypot(q[0] - p[0], q[1] - p[1]))));
      const mine = r * (1 + rng.range(-0.16, 0.1) * uneven);
      if (d.edge && Math.hypot(p[0] - cx, p[1] - cy) + mine > d.F) continue;
      cup(p, mine, { put: d.put, costae: level > 2 ? clamp((close / 2 / mine - 1) * 0.95, 0.12, 1) : null, major: 12, deep: 0.26 });
    }
    if (d.edge) out.main.push(d.edge);
  }

  function mushroom() {
    // En løs, rund korall av ett eneste stort dyr. Platene stråler ut fra en smal munn.
    const R = size / 2;
    const cols = Math.max(1, Math.floor(b.w / (size * 1.03)));
    const rows = Math.max(1, Math.floor(b.h / (size * 1.03)));
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const c = [b.x + ((i + 0.5) / cols) * b.w, b.y + ((j + 0.5) / rows) * b.h];
      const id = rng.range(0, 99);
      const turn = rng.range(0, TAU);
      const [mouth, oval] = [R * rng.range(0.13, 0.2), 1 - 0.1 * uneven * rng.random()];
      const r = Math.min(R, (Math.min(b.w / cols, b.h / rows) / 2) * 0.98) * (cols * rows > 1 ? 1 - 0.18 * uneven * rng.random() : 1);
      const rim = (a) => r * (0.965 + 0.03 * uneven * noise.simplex2(Math.cos(a) * 1.5 + id, Math.sin(a) * 1.5));
      // f = 0 er munnen, f = 1 er kanten. Munnen er en sprekk, så platene står på tvers av den på langsidene.
      const spot = (a, f) => {
        const s = a + fantasy * 1.8 * (1 - f) + 0.035 * uneven * noise.simplex2(Math.cos(a) * 3 + id, Math.sin(a) * 3 + f * 2.2);
        const g = rim(a);
        const [u, v] = [mix(Math.cos(a) * mouth, Math.cos(s) * g, f), mix(Math.sin(a) * mouth * 0.13, Math.sin(s) * g * oval, f)];
        return [c[0] + u * Math.cos(turn) - v * Math.sin(turn), c[1] + u * Math.sin(turn) + v * Math.cos(turn)];
      };
      const n = Math.max(12, Math.floor((TAU * r) / (gap * (level === 1 ? 2.6 : level === 2 ? 1.6 : level === 3 ? 1.15 : 0.85))));
      const count = 2 ** Math.round(Math.log2(n));
      const edge = [];
      for (let m = 0; m < count; m++) {
        const a = (m / count) * TAU;
        const order = m === 0 ? count : m & -m;
        // Nye plater skyves inn der det blir plass: de korteste er yngst
        const f0 = clamp((1.15 * (count / order) * gap) / (TAU * r), 0, 0.97) * rng.range(0.85, 1.15);
        if (f0 > 0.95) continue;
        const strong = order >= count / 32;
        const from = strong && f0 < 0.12 ? 0.01 : f0;
        const steps = Math.max(5, Math.round((r * (1 - from)) / 2.2));
        const tooth = level > 2 ? Math.min(0.22, gap * 0.2) / r : 0;
        const line = Array.from({ length: steps + 1 }, (_, s) => { const f = mix(from, 1, s / steps); return spot(a + (tooth / Math.max(0.2, f)) * noise.simplex2(f * r * 0.9, m * 7.7), f); });
        out[strong ? 'main' : 'septa'].push(line);
        // Hver plate stikker litt ut i kanten
        edge.push(spot(a, 1 + (level > 1 ? 0.012 : 0)), spot(a + Math.PI / count, 1 - (level > 1 ? 0.006 : 0)));
      }
      edge.push(edge[0]);
      out.main.push(edge);
      const lip = Array.from({ length: 41 }, (_, m) => spot((m / 40) * TAU, 0.012));
      out.main.push(lip);
      out.cells.push([edge]);
      if (level > 2) for (const f of [0.03, 0.055]) out.fine.push(...Array.from({ length: 12 }, (_, m) => { const a = rng.range(0, TAU); return [spot(a, f), spot(a + 0.25, f + 0.01)]; }));
    }
  }

  function branching({ first, reach, split, bend, up, thick, taper }) {
    // Greinene vokser fra bunnen og opp mot lyset. Hver grein: path fra roten til tuppen.
    const list = [];
    const grow = (p, a, w, len, depth, z) => {
      const path = [p];
      const step = Math.max(1, size * 0.35);
      const n = Math.max(3, Math.round(len / step));
      let [x, y, dir] = [p[0], p[1], a];
      const id = rng.range(0, 99);
      const curl = fantasy * rng.range(-1, 1) * 0.55;
      for (let i = 0; i < n; i++) {
        dir += bend * uneven * noise.simplex2(i * 0.16 + id, 7) + (up * Math.sin(-Math.PI / 2 - dir)) * 0.06 + (curl * i) / n;
        x += Math.cos(dir) * step;
        y += Math.sin(dir) * step;
        if (x < b.x + w * 1.2 || x > b.x + b.w - w * 1.2 || y < b.y + w * 1.2 || y > b.y + b.h) break;
        path.push([x, y]);
      }
      if (path.length < 3) return;
      list.push({ path, w, z, depth });
      if (depth >= 3) return;
      let side = rng.bool() ? 1 : -1;
      for (let i = Math.max(2, Math.round(n * 0.22)); i < path.length - 2; i += Math.max(2, Math.round((split * rng.range(0.7, 1.35)) / (step * dense)))) {
        side = rng.bool(0.82) ? -side : side;
        const at = Math.atan2(path[i + 1][1] - path[i - 1][1], path[i + 1][0] - path[i - 1][0]);
        grow(path[i], at + side * rng.range(0.55, 1.05), w * mix(1, taper, 0.6), len * (1 - i / n) * rng.range(0.65, 0.95) + size, depth + 1, z - rng.range(0.1, 1));
      }
    };
    for (const [p, a, len] of first) grow(p, a, thick, len * reach, 0, rng.range(-0.6, 0.6));
    return list;
  }

  function staghorn() {
    const foot = Math.max(3, Math.round((b.w / size / 7) * dense ** 0.5 + 1));
    const sheet = !whole;
    const first = Array.from({ length: foot * (sheet ? 2 : 1) }, (_, i) => {
      const u = ((i + 0.5) / (foot * (sheet ? 2 : 1))) * 2 - 1;
      const x = cx + u * b.w * (sheet ? 0.5 : 0.13) + rng.range(-1, 1);
      return [[x, b.y + b.h], -Math.PI / 2 + u * (sheet ? 0.15 : 0.95) + rng.range(-0.12, 0.12) * uneven, b.h * (sheet ? 1.05 : 0.95) * rng.range(0.75, 1.05)];
    });
    const list = branching({ first, reach: 1, split: size * 6.5, bend: 0.09, up: 1, thick: size, taper: 0.82 }).sort((p, q) => p.depth - q.depth).slice(0, 260);
    list.sort((p, q) => q.z - p.z);
    const placed = [];
    for (const { path, w } of list) {
      const line = through(path.length > 14 ? path.filter((_, i) => i % 2 === 0 || i === path.length - 1) : path, 4).reverse();
      const n = line.length - 1;
      const width = (t) => w * (0.62 + 0.38 * t) * Math.min(1, 0.5 + Math.sqrt(t * n) * 0.2);
      const { ring, outline } = ribbon(line, width, { open: 'end' });
      const box = [Math.min(...line.map((p) => p[0])) - 2 * w, Math.min(...line.map((p) => p[1])) - 2 * w, Math.max(...line.map((p) => p[0])) + 2 * w, Math.max(...line.map((p) => p[1])) + 2 * w];
      const covers = placed.filter((q) => q.box[0] < box[2] && q.box[2] > box[0] && q.box[1] < box[3] && q.box[3] > box[1]);
      const put = (to, lines, extra = [], least = 0.4) => out[to].push(...cutAway(lines, [...covers, ...extra], least));
      const normal = (i) => { const [p, q] = [line[Math.max(0, i - 1)], line[Math.min(n, i + 1)]]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(p[0] - q[0]) / l, (p[1] - q[1]) / l]; };
      // Små rør langs hele greina, vendt mot tuppen
      const tubes = [];
      const every = Math.max(1, Math.round((size * 0.62) / (Math.hypot(line[1][0] - line[0][0], line[1][1] - line[0][1]) || 1)));
      // Ytterst på greina sitter det største røret, det som greina vokser fra
      if (level > 1) {
        const [tx, ty] = normal(0);
        const r = width(0) / 2;
        const mouth = Array.from({ length: 17 }, (_, m) => { const a = (m / 16) * TAU; const [u, v] = [Math.cos(a) * r, Math.sin(a) * r * 0.45]; return [line[0][0] - ty * u + tx * v, line[0][1] + tx * u + ty * v]; });
        tubes.push({ ring: mouth, mouth, sides: [] });
      }
      if (level > 1) for (let i = every; i < n - 1; i += every) {
        const wide = width(i / n) / 2;
        const [tx, ty] = normal(i);
        for (const s of [-1, 1, -0.45, 0.1, 0.55]) {
          const rim = Math.abs(s) === 1;
          if (rng.random() < (rim ? 0.2 : 0.45)) continue;
          const r = size * 0.125 * rng.range(0.8, 1.2);
          const off = s * wide * 0.96 + rng.range(-0.08, 0.08) * wide;
          const shift = rng.range(-0.5, 0.5) * size * 0.3;
          const base = [line[i][0] - ty * off + tx * shift, line[i][1] + tx * off + ty * shift];
          // Rørene i kanten stikker ut, de på forsiden ses rett inn
          const [dx, dy] = rim ? [tx * 0.72 - ty * s * 0.7, ty * 0.72 + tx * s * 0.7] : [tx * (0.85) - ty * s * 0.5, ty * 0.85 + tx * s * 0.5];
          const long = size * (rim ? 0.34 : 0.22);
          const end = [base[0] + dx * long, base[1] + dy * long];
          const mouth = Array.from({ length: 11 }, (_, m) => { const a = (m / 10) * TAU; const [u, v] = [Math.cos(a) * r, Math.sin(a) * r * (rim ? 0.45 : 0.72)]; return [end[0] - dy * u + dx * v, end[1] + dx * u + dy * v]; });
          const body = [[base[0] - dy * r * 1.25, base[1] + dx * r * 1.25], [end[0] - dy * r, end[1] + dx * r], ...mouth.slice(0, 6), [end[0] + dy * r, end[1] - dx * r], [base[0] + dy * r * 1.25, base[1] - dx * r * 1.25]];
          tubes.push({ ring: [...body, body[0]], mouth, sides: [body.slice(0, 2), body.slice(-2)] });
        }
      }
      put('main', [outline], tubes);
      tubes.forEach((t, i) => {
        const [x, y] = t.mouth[0];
        if (covers.some((q) => insideRings([q.ring], x, y) && insideRings([q.ring], ...t.ring[0]))) return;
        const over = tubes.slice(Math.max(0, i - 12), i);
        put('septa', [t.mouth], over, 0.2);
        put('septa', t.sides, over, 0.2);
        if (level > 2 && size > 7) { const c = t.mouth.reduce((s, q) => [s[0] + q[0] / t.mouth.length, s[1] + q[1] / t.mouth.length], [0, 0]); put('fine', [t.mouth.map(([x, y]) => [mix(c[0], x, 0.5), mix(c[1], y, 0.5)])], over, 0.2); }
      });
      if (level > 2) {
        // Skyggen ligger langs den ene siden av greina
        const m = Math.max(1, Math.round((w * 0.3) / (gap * (level > 3 ? 0.7 : 1))));
        for (let j = 1; j <= m; j++) {
          const f = (0.5 - (j / (m + 1)) * 0.34);
          const side = line.map(([x, y], i) => { const [tx, ty] = normal(i); const o2 = width(i / n) * f * (tx >= 0 || ty < 0 ? 1 : -1); return [x - ty * o2, y + tx * o2]; });
          const cut = [];
          for (let i = Math.floor(rng.range(1, 6)); i < n; i += Math.floor(rng.range(9, 26))) cut.push(side.slice(i, Math.min(n, i + Math.floor(rng.range(6, 22)))));
          put('fine', cut.filter((pl) => pl.length > 2), tubes, 0.8);
        }
      }
      out.cells.push([ring, ...covers.map((q) => q.ring)]);
      placed.push({ ring, box });
    }
  }

  function lophelia() {
    // Hver kopp får en knopp på siden, som vokser ut til en ny kopp. Slik blir greinene knekkete.
    const list = [];
    const grid = new Map();
    const L = size * 1.75;
    const key = (x, y) => `${Math.floor(x / L)},${Math.floor(y / L)}`;
    const roomy = (x, y, r) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of grid.get(key(x + i * L, y + j * L)) ?? []) if (Math.hypot(q[0] - x, q[1] - y) < r) return false; return true; };
    const queue = [];
    const n = whole ? Math.max(3, Math.round(4 * dense)) : Math.max(3, Math.round(b.w / (size * 3)));
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n) * 2 - 1;
      queue.push({ p: [cx + u * b.w * (whole ? 0.12 : 0.48), b.y + b.h], a: -Math.PI / 2 + u * (whole ? 1 : 0.2), side: i % 2 ? 1 : -1, z: rng.range(-0.5, 0.5), turn: 0 });
    }
    while (queue.length && list.length < 1400) {
      const c = queue.splice(Math.floor(rng.random() * Math.min(6, queue.length)), 1)[0];
      const a = c.a + rng.range(-0.18, 0.18) * uneven + fantasy * 0.35 * c.turn;
      const len = L * rng.range(1 - 0.22 * uneven, 1 + 0.25 * uneven);
      const end = [c.p[0] + Math.cos(a) * len, c.p[1] + Math.sin(a) * len];
      const r = (size / 2) * rng.range(1 - 0.16 * uneven, 1);
      if (end[0] < b.x + size * 0.7 || end[0] > b.x + b.w - size * 0.7 || end[1] < b.y + size * 0.7 || end[1] > b.y + b.h - size * 0.2 || !roomy(end[0], end[1], size * mix(1.3, 0.85, clamp(dense / 2, 0, 1)))) continue;
      grid.set(key(...end), [...(grid.get(key(...end)) ?? []), end]);
      list.push({ ...c, a, end, r, len });
      const bud = [mix(c.p[0], end[0], 0.8), mix(c.p[1], end[1], 0.8)];
      const lift = Math.sin(-Math.PI / 2 - a) * 0.22;
      queue.push({ p: bud, a: a + c.side * rng.range(0.55, 0.95) + lift, side: -c.side, z: c.z - rng.range(0.05, 0.6), turn: c.turn + 1 });
      for (let m = 0; m < 2; m++) if (rng.bool(0.3 + 0.35 * dense)) queue.push({ p: bud, a: a - c.side * rng.range(0.5, 1) + lift, side: c.side, z: c.z - rng.range(0.05, 0.6), turn: -c.turn });
    }
    list.sort((p, q) => q.z - p.z);
    const placed = [];
    for (const { p, a, end, r, len } of list) {
      const covers = placed.filter((q) => Math.hypot(q.end[0] - end[0], q.end[1] - end[1]) < L * 2.6);
      const [dx, dy] = [Math.cos(a), Math.sin(a)];
      const face = rng.range(0.42, 0.72); // hvor mye koppen vender mot oss
      const bow = rng.range(-0.12, 0.12) * uneven * len;
      const path = through([[end[0] - dx * r * 0.05, end[1] - dy * r * 0.05], [mix(end[0], p[0], 0.5) - dy * bow, mix(end[1], p[1], 0.5) + dx * bow], p], 9);
      const { ring, outline } = ribbon(path, (t) => r * 2 * (1 - 0.56 * Math.sin((Math.min(1, t * 1.35) * Math.PI) / 2)), { open: 'end' });
      const before = covers.flatMap((q) => q.parts);
      // Koppen ligger foran sin egen stilk
      const mouth = cup(end, r, { squash: face, lean: a + Math.PI / 2, major: 12, covers: before, deep: 0.24 });
      out.main.push(...cutAway([outline], [...before, { ring: mouth }], 0.4));
      if (level > 1) {
        // Rillene på utsiden fortsetter der platene slutter
        const m = level > 2 ? 9 : 5;
        const lines = Array.from({ length: m }, (_, i) => {
          const f = ((i + 1) / (m + 1)) * 2 - 1;
          const stop = rng.range(0.25, 0.7) * (level > 2 ? 1 : 0.7) + (f > 0.3 ? 0.25 : 0);
          return path.slice(0, Math.max(3, Math.round(path.length * stop))).map(([x, y], j, all) => {
            const [q0, q1] = [path[Math.max(0, j - 1)], path[Math.min(path.length - 1, j + 1)]];
            const l = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) || 1;
            const w = r * (1 - 0.56 * Math.sin((Math.min(1, (j / (path.length - 1)) * 1.35) * Math.PI) / 2)) * Math.sin((f * Math.PI) / 2);
            return [x - ((q1[1] - q0[1]) / l) * w, y + ((q1[0] - q0[0]) / l) * w];
          });
        });
        out.fine.push(...cutAway(lines, [...before, { ring: mouth }], 0.6));
      }
      out.cells.splice(-1, 0, [ring, { ring: mouth }, ...before].map((q) => q.ring ?? q));
      placed.push({ end, parts: [{ ring: mouth }, { ring }] });
    }
  }

  function seafan() {
    // Greiner som vokser i ett plan og gror sammen til et nett. Maskene er lengst i vekstretningen.
    const foot = [cx + b.w * 0.03 * uneven * noise.simplex2(k, 1), b.y + b.h * 0.995];
    const start = [foot[0], b.y + b.h * 0.92];
    const [H, Wd] = [start[1] - b.y, b.w / 2];
    const rimAt = (a) => {
      // a: 0 rett opp, ±1,9 ned til sidene
      const lobes = 1 - 0.16 * uneven * (0.5 + 0.5 * noise.simplex2(a * 1.7 + k, 3)) - 0.05 * uneven * (0.5 + 0.5 * noise.simplex2(a * 6 + k, 4));
      const open = clamp((1.95 - Math.abs(a)) / 0.55, 0, 1) ** 0.6;
      const [u, v] = [Math.sin(a), Math.cos(a)];
      // Høyere enn bred: en ellipse med tyngden litt over stilken
      const [ex, ey, oy] = [Wd, H * 0.54, H * 0.46];
      const [A, B, C] = [(u / ex) ** 2 + (v / ey) ** 2, (-2 * v * oy) / ey ** 2, (oy / ey) ** 2 - 1];
      return ((-B + Math.sqrt(Math.max(0, B * B - 4 * A * C))) / (2 * A)) * lobes * mix(0.55, 1, open) * 0.99;
    };
    const has = whole ? (x, y) => { const [u, v] = [x - start[0], start[1] - y]; const a = Math.atan2(u, v); return Math.abs(a) < 1.93 && Math.hypot(u, v) < rimAt(a); } : () => true;
    const origin = whole ? start : [cx, b.y + b.h * 1.25];
    const dirAt = (x, y) => Math.atan2(y - origin[1], x - origin[0]) + 0.35 * uneven * noise.simplex2(x / (b.w * 0.35) + k, y / (b.w * 0.35)) + fantasy * 1.6 * noise.simplex2(x / (b.w * 0.28), y / (b.w * 0.28) - k);
    // Hovedgreinene
    const veins = [];
    const grow = (p, a, w, left, depth) => {
      const path = [p];
      let [x, y, dir] = [...p, a];
      const step = size * 0.8;
      let since = 0;
      while (left > 0 && w > size * 0.2) {
        const want = dirAt(x, y);
        dir += 0.16 * clamp((path.length - 3) / 12, 0, 1) * Math.atan2(Math.sin(want - dir), Math.cos(want - dir)) + 0.13 * uneven * noise.simplex2(x / (size * 7), y / (size * 7) + depth);
        x += Math.cos(dir) * step;
        y += Math.sin(dir) * step;
        left -= step;
        since += step;
        w *= 0.976;
        if (!has(x, y) && path.length > 4) break;
        path.push([x, y]);
        if (since > rng.range(7, 15) * size / dense && depth < 5) {
          since = 0;
          grow([x, y], dir + (rng.bool() ? 1 : -1) * rng.range(0.35, 0.65), w * rng.range(0.6, 0.85), left * 0.9, depth + 1);
        }
      }
      if (path.length > 3) veins.push({ path, w });
    };
    const trunk = size * 1.5;
    if (whole) for (let i = 0; i < 7; i++) grow([start[0] + (i - 3) * trunk * 0.12, start[1]], -Math.PI / 2 + (i - 3) * 0.5 + rng.range(-0.1, 0.1), trunk * 0.62, H, 0);
    else for (let i = 0; i < 6; i++) { const x = b.x + ((i + 0.5) / 6) * b.w; grow([x, b.y + b.h + 2], dirAt(x, b.y + b.h), trunk * 0.6, b.h * 1.3, 0); }
    const ribs = veins.map(({ path, w }) => ({ ...ribbon(through(path, 2), (t) => w * (1 - 0.7 * t)), w }));
    // Maskene
    const [long, wide] = [size * 1.75, size];
    const pts = [];
    const hash = new Map();
    const key = (x, y) => `${Math.floor(x / long)},${Math.floor(y / long)}`;
    const near = (x, y, f) => { for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) for (const q of hash.get(key(x + i * long, y + j * long)) ?? []) f(q); };
    const tries = Math.min(160000, (b.w * b.h * 14) / (long * wide));
    for (let i = 0; i < tries; i++) {
      const [x, y] = [rng.range(b.x, b.x + b.w), rng.range(b.y, b.y + b.h)];
      if (!has(x, y)) continue;
      const a = dirAt(x, y);
      const [ca, sa] = [Math.cos(a), Math.sin(a)];
      let ok = true;
      near(x, y, (q) => { if (!ok) return; const [u, v] = [q.x - x, q.y - y]; if (((u * ca + v * sa) / long) ** 2 + ((v * ca - u * sa) / wide) ** 2 < 0.7) ok = false; });
      if (!ok) continue;
      const q = { x, y, ca, sa };
      const id = key(x, y);
      if (!hash.has(id)) hash.set(id, []);
      hash.get(id).push(q);
      pts.push(q);
    }
    const bar = size * 0.12; // halve tykkelsen på en tynn grein
    const holes = [];
    for (const { x, y, ca, sa } of pts) {
      // Feltet regnes ut i et koordinatsystem som er klemt sammen langs vekstretningen
      let poly = [[-1.6, -1.6], [1.6, -1.6], [1.6, 1.6], [-1.6, 1.6]];
      near(x, y, (q) => {
        const [u, v] = [q.x - x, q.y - y];
        const [s, t] = [(u * ca + v * sa) / long, (v * ca - u * sa) / wide];
        const l = Math.hypot(s, t);
        if (l < 1e-6 || l > 2.6) return;
        const f = l / 2 - (bar / size) * Math.hypot((s / l) / 1.75, t / l);
        poly = clipHalfPlane(poly, [(s / l) * f, (t / l) * f], [s / l, t / l]);
      });
      if (poly.length < 3) continue;
      const m = poly.length;
      const ring = [];
      for (let i = 0; i < m; i++) { const [p, q] = [poly[i], poly[(i + 1) % m]]; for (const f of [0.22, 0.78]) { const [s, t] = [mix(p[0], q[0], f) * long, mix(p[1], q[1], f) * wide]; ring.push([x + s * ca - t * sa, y + s * sa + t * ca]); } }
      ring.push(ring[0]);
      if (whole && !ring.every((p) => has(...p))) {
        // Ytterst er maskene ikke lukket ennå: bare den indre delen er grodd
        const kept = ring.filter((p) => has(...p));
        if (kept.length > 4 && rng.bool(0.6)) out.fine.push(kept);
        continue;
      }
      holes.push(ring);
    }
    out.septa.push(...cutAway(holes, ribs, size * 0.4));
    out.cells = holes.map((ring) => [ring, ...ribs.filter((q) => q.ring.some((p) => Math.abs(p[0] - ring[0][0]) + Math.abs(p[1] - ring[0][1]) < size * 3)).map((q) => q.ring)]);
    const all = whole ? [...ribs, stem()] : ribs;
    all.forEach((q, i) => out.main.push(...cutAway([q.ring], all.filter((_, j) => j !== i), size * 0.3)));
    if (level > 1) for (const { path, w } of veins) {
      // Fibrene i de tykke greinene
      const m = Math.floor((w * 0.8) / (gap * (level > 3 ? 0.5 : level > 2 ? 0.75 : 1.2)));
      const smoothPath = through(path, 2);
      for (let j = 1; j <= m; j++) {
        const f = j / (m + 1) - 0.5;
        out.fine.push(smoothPath.slice(2, Math.round(smoothPath.length * rng.range(0.3, 0.85))).map(([x, y], i, line) => { const [p, q] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; const o2 = f * w * (1 - (0.7 * i) / smoothPath.length); return [x - ((q[1] - p[1]) / l) * o2, y + ((q[0] - p[0]) / l) * o2]; }).filter((_, i, line) => line.length > 3));
      }
    }
    out.fine = out.fine.filter((pl) => pl.length > 1);

    function stem() {
      const r = trunk * 0.75;
      const y = b.y + b.h;
      const left = through([[start[0] - r, start[1] - size * 0.6], [start[0] - r * 0.8, mix(start[1], y, 0.5)], [foot[0] - r * 2.6, y - size * 0.12], [foot[0] - r * 3.1, y]], 6);
      const right = through([[foot[0] + r * 3, y], [foot[0] + r * 2.2, y - size * 0.15], [start[0] + r * 0.85, mix(start[1], y, 0.5)], [start[0] + r, start[1] - size * 0.6]], 6);
      return { ring: [...left, ...right, left[0]] };
    }
  }
}

/** Glatter et rutenett med tre runder av et flytende gjennomsnitt. */
function smooth(u, cols, rows, r) {
  let from = u;
  for (let turn = 0; turn < 3; turn++) {
    const a = new Float32Array(u.length);
    const c = new Float32Array(u.length);
    const n = 2 * r + 1;
    for (let j = 0; j < rows; j++) {
      let s = 0;
      const o = j * cols;
      for (let i = -r; i <= r; i++) s += from[o + mirror(i, cols)];
      for (let i = 0; i < cols; i++) { a[o + i] = s / n; s += from[o + mirror(i + r + 1, cols)] - from[o + mirror(i - r, cols)]; }
    }
    for (let i = 0; i < cols; i++) {
      let s = 0;
      for (let j = -r; j <= r; j++) s += a[mirror(j, rows) * cols + i];
      for (let j = 0; j < rows; j++) { c[j * cols + i] = s / n; s += a[mirror(j + r + 1, rows) * cols + i] - a[mirror(j - r, rows) * cols + i]; }
    }
    from = c;
  }
  return from;
}
const mirror = (i, n) => { const q = i < 0 ? -i - 1 : i >= n ? 2 * n - i - 1 : i; return clamp(q, 0, n - 1); };

/** Klipper linjer til en sirkel. */
function clipDisc(lines, cx, cy, R) {
  const ring = Array.from({ length: 241 }, (_, i) => [cx + Math.cos((i / 240) * TAU) * R, cy + Math.sin((i / 240) * TAU) * R]);
  return clipToShape(lines, [ring], 'inside');
}

/** Ryggene med hullene sine, som felt til fyll og skygge. */
function nest(rings, at, level) {
  const size = (r) => Math.abs(r.reduce((s, [x, y], i) => s + x * r[(i + 1) % r.length][1] - y * r[(i + 1) % r.length][0], 0) / 2);
  const list = rings.map((ring) => ({ ring, a: size(ring) })).sort((p, q) => q.a - p.a);
  // Et omriss er en rygg når høyden er større innenfor enn utenfor
  const ridge = ({ ring }) => {
    const [p, q] = [ring[0], ring[1]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const e = 0.2;
    const s = [(p[0] + q[0]) / 2 - ((q[1] - p[1]) / l) * e, (p[1] + q[1]) / 2 + ((q[0] - p[0]) / l) * e];
    return insideRings([ring], ...s) === at(...s) > level;
  };
  const kinds = list.map(ridge);
  return list.flatMap((r, i) => {
    if (!kinds[i]) return [];
    return [[r.ring, ...list.filter((q, j) => j > i && !kinds[j] && insideRings([r.ring], ...q.ring[0])).map((q) => q.ring)]];
  });
}
