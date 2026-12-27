// core/nestCombs.js
// Bol av voks og papir: bikaker, vepsekaker, vepsebol utenpå og i snitt, og krukkene i et humlebol. Cellene er sekskanter
// i to størrelser, og der størrelsene møtes blir noen femkantet og noen sjukantet, som i et ekte bol. DOM-fri.

import { centroid } from './convex.js';
import { frame, insetEach, pointCells } from './crackNet.js';
import { insideRings } from './fillEngine.js';
import { clipToShape } from './shapes.js';
import { through } from './wings.js';
import { cutAway } from './woodDetails.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
export const COMB_KINDS = ['bee', 'waspcomb', 'waspnest', 'waspcut', 'bumble'];

const loop = (cx, cy, rx, ry, n = 28, from = 0, to = TAU) => Array.from({ length: n + 1 }, (_, i) => { const a = mix(from, to, i / n); return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
const about = (ring, [cx, cy], f, dx = 0, dy = 0) => ring.map(([x, y]) => [cx + (x - cx) * f + dx, cy + (y - cy) * f + dy]);
/** Et uregelmessig, rundt omriss. shape(a) gir radien i forhold til rammen. */
const blob = (b, noise, k, amount, shape = () => 1) => Array.from({ length: 361 }, (_, i) => {
  const a = ((i % 360) / 360) * TAU;
  const f = shape(a) * (1 + amount * noise.simplex2(Math.cos(a) * 1.3 + k, Math.sin(a) * 1.3) + amount * 0.35 * noise.simplex2(Math.cos(a) * 4 - k, Math.sin(a) * 4));
  return [b.x + b.w / 2 + (Math.cos(a) * f * b.w) / 2, b.y + b.h / 2 + (Math.sin(a) * f * b.h) / 2];
});
/** Skyver et omriss på plass, så det fyller rammen uten å gå utenfor. */
function fit(ring, b) {
  const [xs, ys] = [ring.map((q) => q[0]), ring.map((q) => q[1])];
  const [x0, y0, x1, y1] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  const s = Math.min(b.w / (x1 - x0), b.h / (y1 - y0)) * 0.985;
  return ring.map(([x, y]) => [b.x + b.w / 2 + (x - (x0 + x1) / 2) * s, b.y + b.h / 2 + (y - (y0 + y1) / 2) * s]);
}

/** Midtpunktene i et sekskantnett der noen områder har større celler. */
function hexPoints(b, size, { large, uneven, noise, rng, k }) {
  const out = [];
  const zone = (x, y) => noise.simplex2(x / (size * 16) + k, y / (size * 16) - k) > large;
  for (const big of [false, true]) {
    const s = big ? size * 1.2 : size;
    const row = s * Math.sqrt(3) / 2;
    let r = 0;
    for (let y = b.y - s * 2; y < b.y + b.h + s * 2; y += row, r++) for (let x = b.x - s * 2 + (r % 2 ? s / 2 : 0); x < b.x + b.w + s * 2; x += s) {
      // Kaken er aldri helt rett: radene bukter seg svakt
      const p = [x + size * 0.42 * uneven * noise.simplex2(x / (size * 14) - k, y / (size * 14)) + rng.range(-0.05, 0.05) * uneven * s, y + size * 0.42 * uneven * noise.simplex2(x / (size * 14), y / (size * 14) + k) + rng.range(-0.05, 0.05) * uneven * s];
      if (zone(...p) !== big) continue;
      out.push([...p, s]);
    }
  }
  // Der de to størrelsene møtes, kan ikke cellene ligge tettere enn det er plass til
  const kept = [];
  const grid = new Map();
  const key = (x, y) => `${Math.floor(x / size)},${Math.floor(y / size)}`;
  for (const p of out) {
    let ok = true;
    for (let i = -1; i <= 1 && ok; i++) for (let j = -1; j <= 1 && ok; j++) for (const q of grid.get(key(p[0] + i * size, p[1] + j * size)) ?? []) if (Math.hypot(p[0] - q[0], p[1] - q[1]) < size * 0.72) ok = false;
    if (!ok) continue;
    const id = key(p[0], p[1]);
    grid.set(id, [...(grid.get(id) ?? []), p]);
    kept.push([p[0], p[1]]);
  }
  // To runder der hver celle flyttes til midten av plassen sin, slik biene retter opp overgangene
  const box = frame({ x: b.x - size * 2.5, y: b.y - size * 2.5, w: b.w + size * 5, h: b.h + size * 5 });
  let points = kept;
  for (let i = 0; i < 2; i++) points = pointCells(box, points).map((q) => centroid(q));
  return points;
}

/**
 * @param {object} o  size: bredden på en celle (mm). shape: 'sheet' (hele arket) eller 'whole' (en hel kake). level 1–4, gap (mm),
 *   filledPct: andel celler med innhold, largePct: andel store celler, bands: avstand mellom papirstripene (mm), uneven 0–2, fantasy 0–1, rng, noise
 * @returns {{main, depth, honey, brood, paper, cells}}
 */
export function combs(kind, b, o) {
  const { size, level = 3, gap = 0.8, filled = 0.6, large = 0.2, bands = 1.4, uneven = 1, fantasy = 0, shape = 'whole', rng, noise } = o;
  const k = rng.range(0, 500);
  const out = { main: [], depth: [], honey: [], brood: [], paper: [], cells: [] };
  if (kind === 'bee' || kind === 'waspcomb') comb();
  else if (kind === 'waspnest') envelope();
  else if (kind === 'waspcut') section();
  else pots();
  return out;

  function comb() {
    const bee = kind === 'bee';
    const [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2];
    // En bikake henger fra taket og er tyngst på midten. En vepsekake er rund.
    const hang = [];
    if (shape === 'whole' && bee) {
      const n = 60;
      hang.push([b.x + b.w * 0.03, b.y], [b.x + b.w * 0.97, b.y]);
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const x = b.x + b.w * mix(0.99, 0.01, t);
        const lobes = 0.72 + 0.2 * Math.sin(t * Math.PI) + 0.09 * uneven * noise.simplex2(t * 2.6 + k, 1) + 0.02 * uneven * noise.simplex2(t * 9 + k, 2);
        hang.push([x, b.y + b.h * clamp(lobes * Math.min(1, Math.sin(Math.PI * clamp(t, 0.012, 0.988)) ** 0.14), 0.08, 0.995)]);
      }
    }
    const ring = shape !== 'whole' ? null : bee ? [...hang, hang[0]] : fit(blob({ x: 0, y: 0, w: 100, h: 100 }, noise, k, 0.06 * uneven), b);
    const points = hexPoints(b, size, { large: 1 - 2 * large, uneven, noise, rng, k });
    const cells = pointCells(frame({ x: b.x - size * 2, y: b.y - size * 2, w: b.w + size * 4, h: b.h + size * 4 }), points).map((poly) => ({ poly, c: centroid(poly) })).filter(({ poly, c }) => (ring ? insideRings([ring], ...c) && poly.every(([x, y]) => x > b.x && (bee || y > b.y) && x < b.x + b.w && y < b.y + b.h) : poly.some(([x, y]) => x > b.x && y > b.y && x < b.x + b.w && y < b.y + b.h)));
    const wall = Math.max(0.22, size * (bee ? 0.045 : 0.03));
    const R = Math.hypot(b.w, b.h) / 2;
    for (const { poly, c } of cells) {
      const inner = insetEach(poly, () => wall);
      if (inner.length < 3) continue;
      const r0 = [...inner, inner[0]];
      // Åpningen er rundet innvendig
      const rim = soften(inner, bee ? 0.17 : 0.1);
      out.main.push(rim);
      out.cells.push([rim]);
      const w = Math.sqrt(Math.abs(inner.reduce((s, p, i) => s + p[0] * inner[(i + 1) % inner.length][1] - p[1] * inner[(i + 1) % inner.length][0], 0) / 2));
      const far = Math.hypot(c[0] - cx, (c[1] - (bee ? cy + b.h * 0.12 : cy)) * (bee ? 1.15 : 1)) / R + 0.1 * noise.simplex2(c[0] / (size * 6), c[1] / (size * 6) + k);
      const luck = rng.random();
      const turn = rng.range(0, TAU);
      const full = luck < filled;
      // Yngel i midten, så et bånd med pollen, og honning ytterst og øverst
      const what = !full ? 'empty' : bee ? (far < 0.27 ? (rng.random() < 0.72 ? 'capped' : 'larva') : far < 0.36 ? 'pollen' : rng.random() < 0.62 ? 'wax' : 'nectar') : rng.random() < 0.55 ? 'silk' : 'larva';
      if (level < 2) {
        if (full) out.brood.push(about(rim, c, 0.55));
        continue;
      }
      const [lx, ly] = [-0.1 * w, -0.13 * w];
      const inward = (f, from = 0.02, to = 0.62) => { const q = about(rim, c, f, lx * (1 - f) * 1.6, ly * (1 - f) * 1.6); const n = q.length - 1; const start = Math.floor(n * from); return Array.from({ length: Math.ceil(n * (to - from)) + 1 }, (_, i) => q[(start + i) % n]); };
      if (what === 'empty' || what === 'larva') {
        // Dybden: bunnen av cellen er tre ruter som møtes i en spiss
        const floor = about(r0, c, 0.56, lx * 0.9, ly * 0.9);
        if (what === 'empty') {
          out.depth.push(floor);
          const m = [c[0] + lx, c[1] + ly];
          if (level > 2 && bee) for (let i = 0; i < floor.length - 1; i += 2) out.depth.push([floor[i], m]);
          if (level > 2) for (let i = 0; i < r0.length - 1; i++) out.depth.push([mixPoint(r0[i], floor[i], 0.3), floor[i]]);
        }
        const n = Math.max(1, Math.round((w * 0.24) / (gap * (level > 3 ? 0.55 : 0.8))));
        // Den ene veggen ligger i skygge
        for (let i = 1; i <= n; i++) out.depth.push(shadowSide(about(rim, c, 1 - (i / (n + 0.6)) * 0.4, lx * (i / n) * 0.75, ly * (i / n) * 0.75), c));
        if (what === 'larva') {
          // Larven ligger krøllet som en C
          const fat = w * 0.12;
          const arc = loop(c[0], c[1], w * 0.24, w * 0.24, 20, turn, turn + TAU * 0.78);
          const side = (s) => arc.map(([x, y], i) => { const a = turn + (i / 20) * TAU * 0.78; const f = fat * Math.sin(Math.PI * (0.16 + 0.76 * (i / 20))) ** 0.6; return [x + Math.cos(a) * f * s, y + Math.sin(a) * f * s]; });
          const [outer, inn] = [side(1), side(-1)];
          out.brood.push([...outer, ...inn.reverse(), outer[0]]);
          if (level > 2 && w > 4) for (let i = 2; i < 19; i += w > 8 ? 2 : 3) out.brood.push([outer[i], mixPoint(outer[i], inn[20 - i], 0.6)]);
        }
      } else if (what === 'capped' || what === 'silk') {
        // Lokket over puppen buler ut
        const [hx, hy] = [c[0] + lx * 0.7, c[1] + ly * 0.7];
        const n = Math.max(2, Math.round((w * 0.42) / (gap * (what === 'silk' ? 1.1 : 1.3))));
        for (let i = 1; i <= n; i++) {
          const f = 1 - (i / (n + 0.4)) * 0.85;
          const q = rim.map(([x, y]) => [mix(hx, x, f), mix(hy, y, f)]);
          out.brood.push(i <= n * 0.6 ? shadowSide(q, c, what === 'silk' ? 0.62 : 0.5) : shadowSide(q, c, 0.3));
        }
        if (level > 2 && what === 'capped') for (let i = 0; i < Math.min(14, w * 1.6); i++) {
          const [a, r] = [rng.range(0, TAU), Math.sqrt(rng.random()) * w * 0.4];
          out.brood.push([[c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r], [c[0] + Math.cos(a) * r + 0.3, c[1] + Math.sin(a) * r + 0.1]]);
        }
      } else if (what === 'pollen') {
        const n = Math.round(clamp((w * w) / 4, 5, 30));
        for (let i = 0; i < n; i++) {
          const [a, r] = [i * 2.39996 + turn, Math.sqrt((i + 0.4) / n) * w * 0.42];
          const g = w * rng.range(0.045, 0.075);
          out.honey.push(loop(c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, g, g * rng.range(0.7, 1), 7));
        }
      } else if (what === 'nectar') {
        // Blank honning: buet overflate med et lysglimt
        const step = gap * 1.15;
        const lines = [];
        for (let y = -w; y < w; y += step) lines.push(Array.from({ length: 9 }, (_, i) => { const x = mix(-w, w, i / 8); return [c[0] + x, c[1] + y + 0.12 * w * (1 - (x / w) ** 2 * 2)]; }));
        const shine = loop(c[0] + lx * 1.4, c[1] + ly * 1.4, w * 0.17, w * 0.1, 16);
        out.honey.push(...cutAway(clipToShape(lines, [about(rim, c, 0.9)], 'inside'), [{ ring: shine }], 0.3));
      } else {
        // Vokslokket er rynkete
        const n = Math.max(2, Math.round((w * 0.8) / (gap * 1.9)));
        const [ca, sa] = [Math.cos(turn / 4), Math.sin(turn / 4)];
        const lines = Array.from({ length: n }, (_, i) => {
          const v = ((i + 0.5) / n - 0.5) * w;
          const cut = [rng.range(0, 0.25), rng.range(0.72, 1)];
          return Array.from({ length: 13 }, (_, j) => { const u = (mix(...cut, j / 12) - 0.5) * w * 1.1; const z = v + w * 0.07 * noise.simplex2(c[0] + u / (w * 0.22), c[1] + i * 3.1); return [c[0] + u * ca - z * sa, c[1] + u * sa + z * ca]; });
        });
        out.honey.push(...clipToShape(lines, [about(rim, c, 0.86)], 'inside'));
      }
      if (fantasy > 0) for (let i = 1; i < 2 + fantasy * 5; i++) out.depth.push(twist(rim, c, 1 - i * 0.14, i * 0.22 * fantasy));
    }
    if (ring && bee && level > 1) {
      // Festet mot taket
      for (let i = 0; i < 3; i++) out.main.push(Array.from({ length: 80 }, (_, j) => [mix(b.x, b.x + b.w, j / 79), b.y + 0.2 + i * gap * 0.9 + 0.35 * Math.abs(noise.simplex2(j / 9, i * 5 + k))]));
    }
  }

  function envelope() {
    // Utsiden: lag på lag av papir som ligger som skjell. Hvert skjell har striper av ulike slags trefibre.
    const nest = fit(blob({ x: 0, y: 0, w: 78, h: 100 }, noise, k, 0.035 * uneven, (a) => 1 - 0.1 * Math.max(0, Math.sin(a)) ** 2 + 0.03 * Math.cos(2 * a)), shape === 'whole' ? b : { x: b.x - b.w * 0.25, y: b.y - b.h * 0.25, w: b.w * 1.5, h: b.h * 1.5 });
    const [xs, ys] = [nest.map((q) => q[0]), nest.map((q) => q[1])];
    const [x0, y0, x1, y1] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    const [cx, rx, cy, ry] = [(x0 + x1) / 2, (x1 - x0) / 2, (y0 + y1) / 2, (y1 - y0) / 2];
    // Hvor langt ut veggen ligger i hver retning, målt mot en jevn ellipse
    const reach = Array.from({ length: 180 }, () => 1);
    for (const [x, y] of nest) { const [u, v] = [(x - cx) / rx, (y - cy) / ry]; reach[Math.floor((Math.atan2(v, u) / TAU + 1) * 180) % 180] = Math.hypot(u, v); }
    const bulge = (u, v) => { const a = ((Math.atan2(v, u) / TAU + 1) * 180) % 180; const i = Math.floor(a); const f = mix(reach[i], reach[(i + 1) % 180], a - i); return [cx + rx * u * f, cy + ry * v * f]; };
    const W = size * 5;
    const rows = Math.max(5, Math.round((ry * Math.PI) / (W * 0.36)));
    const door = [cx + rx * 0.13, y1 - ry * 0.16, W * 0.36, W * 0.24];
    const doorRing = loop(...door, 36);
    const done = [];
    // Øverst ligger ytterst: hvert skjell dekker overkanten av dem under
    for (let i = 0; i < rows; i++) {
      const lat = ((i + 0.2) / (rows - 0.4)) * Math.PI - Math.PI / 2;
      const around = Math.max(3, Math.round((rx * Math.cos(lat) * Math.PI) / (W * 0.8)));
      for (let j = 0; j <= around; j++) {
        const lon = ((j + (i % 2) * 0.5 + rng.range(-0.2, 0.2) * uneven) / around - 0.5) * Math.PI;
        if (Math.abs(lon) > Math.PI * 0.56) continue;
        const [wide, tall] = [W * rng.range(0.75, 1.25) * mix(1, 1.2, uneven * rng.random() * 0.5), W * rng.range(0.5, 0.78)];
        const lean = rng.range(-0.25, 0.25) * uneven;
        const flat = rng.range(1.8, 2.7);
        const at = (u, v) => {
          // u −1…1 langs buen, v 0 øverst og 1 nederst
          const [px, py] = [u * wide * 0.62, v * tall + lean * u * tall * 0.4];
          const la = clamp(lat + (py - tall * 0.5) / ry, -Math.PI / 2, Math.PI / 2);
          const lo = lon + px / (rx * Math.max(0.22, Math.cos(la)));
          return bulge(Math.cos(la) * Math.sin(clamp(lo, -1.62, 1.62)), Math.sin(la));
        };
        const bow = (f, n = 26) => Array.from({ length: n + 1 }, (_, m) => { const u = (m / n) * 2 - 1; return at(u * mix(0.82, 1, f), f * (1 - Math.abs(u) ** flat) + 0.02 * noise.simplex2(u * 2 + i * 7, f * 5 + j * 3)); });
        const edge = bow(1);
        const ring = [...edge, ...[1, 0.5, 0, -0.5, -1].map((u) => at(u * 0.9, -0.28)), edge[0]];
        const covers = [{ ring: doorRing }, ...done.filter((q) => Math.abs(q.i - i) < 5 && Math.hypot(q.c[0] - cx - rx * Math.cos(lat) * Math.sin(lon), q.c[1] - cy - ry * Math.sin(lat)) < W * 2.2)];
        const put = (to, lines, least = 0.8) => out[to].push(...cutAway(clipToShape(lines, [nest], 'inside'), covers, least));
        put('main', [edge], 0.6);
        out.cells.push([ring, ...covers.map((q) => q.ring)]);
        if (level > 1) {
          const n = Math.max(3, Math.round(tall / (bands * (level > 3 ? 0.75 : level > 2 ? 1 : 1.5))));
          const id = rng.range(0, 99);
          for (let m = 1; m < n; m++) {
            const f = 1 - m / n;
            const tone = noise.simplex2(m * 0.62 + id, 4);
            put(tone > 0.32 ? 'paper' : 'depth', [bow(f)]);
            // Mørke fibre gir et tettere bånd
            if (tone > 0.32 && level > 2) put('paper', [bow(f - 0.36 / n), bow(f + 0.36 / n)]);
          }
        }
        done.push({ ring, i, c: at(0, 0.4) });
      }
    }
    out.main.push(nest);
    if (insideRings([nest], door[0], door[1])) {
      out.main.push(doorRing);
      const n = Math.round((door[3] * 2) / (gap * 0.7));
      for (let i = 1; i < n && level > 1; i++) { const y = -1 + (2 * i) / n; const w = Math.sqrt(1 - y * y) * 0.96; out.paper.push([[door[0] - door[2] * w, door[1] + y * door[3]], [door[0] + door[2] * w, door[1] + y * door[3]]]); }
    }
    if (shape === 'whole') return;
    const sheet = [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h], [b.x, b.y]];
    for (const key of ['main', 'depth', 'paper']) out[key] = clipToShape(out[key], [sheet], 'inside');
  }

  function section() {
    // Snittet: flere lag med papir ytterst, og kaker i etasjer som henger under hverandre
    const at = (f, wave) => blob({ x: 0, y: 0, w: 80, h: 100 }, noise, k, 0.03 * uneven, (a) => (1 - 0.1 * Math.max(0, Math.sin(a)) ** 2) * f * (1 + wave * 0.016 * noise.simplex2(Math.cos(a) * 5 + f * 31, Math.sin(a) * 5 + k)));
    const whole = at(1, 0);
    const placed = fit(whole, b);
    const s = (Math.max(...placed.map((q) => q[0])) - Math.min(...placed.map((q) => q[0]))) / (Math.max(...whole.map((q) => q[0])) - Math.min(...whole.map((q) => q[0])));
    const [ox, oy] = [placed[0][0] - whole[0][0] * s, placed[0][1] - whole[0][1] * s];
    const put = (ring) => ring.map(([x, y]) => [ox + x * s, oy + y * s]);
    const layers = level > 1 ? 7 : 4;
    const shells = Array.from({ length: layers }, (_, i) => put(at(1 - i * 0.034, i ? 1.3 * uneven : 0)));
    const gapAt = 90 + 12; // inngangen nederst, litt til siden
    const n = 360;
    shells.forEach((r, i) => out[i % 2 ? 'paper' : 'main'].push(Array.from({ length: n - 20 }, (_, j) => r[(gapAt + 10 + j) % n])));
    for (const e of [gapAt - 10, gapAt + 10]) out.main.push(shells.map((r) => r[e]));
    // Luftlommer mellom lagene
    for (let i = 0; i < layers - 1 && level > 1; i++) for (let j = Math.floor(rng.range(0, 15)); j < n; j += rng.int(12, 28)) {
      if (Math.abs(j - gapAt) < 18) continue;
      const [p, q] = [shells[i][j], shells[i + 1][(j + rng.int(3, 10)) % n]];
      out.depth.push(through([p, [mix(p[0], q[0], 0.5) + rng.range(-0.6, 0.6), mix(p[1], q[1], 0.7)], q], 4));
    }
    const room = shells.at(-1);
    const [ys, xs] = [room.map((q) => q[1]), room.map((q) => q[0])];
    const [top, end] = [Math.min(...ys), Math.max(...ys)];
    const deep = size * 1.75;
    const pitch = deep * 1.75;
    const floors = Math.max(1, Math.floor(((end - top) * 0.82) / pitch));
    const start = top + (end - top - floors * pitch) * 0.42;
    const span = (y) => { const near = clipToShape([[[Math.min(...xs) - 5, y], [Math.max(...xs) + 5, y]]], [room], 'inside')[0]; return near ? [Math.min(near[0][0], near.at(-1)[0]), Math.max(near[0][0], near.at(-1)[0])] : null; };
    let last = null;
    for (let i = 0; i < floors; i++) {
      const y = start + i * pitch + size * 0.4;
      const [p, q] = [span(y), span(y + deep * 1.1)];
      if (!p || !q) continue;
      const [l, r] = [Math.max(p[0], q[0]) + size * 0.55, Math.min(p[1], q[1]) - size * 0.55];
      const count = Math.floor((r - l) / size);
      if (count < 2) continue;
      const lift = (x) => y + size * 0.3 * uneven * (noise.simplex2(x / (size * 9) + k, i * 5) + 0.9 * ((2 * (x - l)) / (r - l) - 1) ** 2);
      const roof = Array.from({ length: count * 3 + 1 }, (_, j) => { const x = l + (j * size) / 3; return [x, lift(x)]; });
      out.main.push(roof, roof.map(([x, v]) => [x, v - size * 0.09]));
      for (let j = 0; j < count; j++) {
        const [xa, xb] = [l + j * size, l + (j + 1) * size];
        const [ya, yb] = [lift(xa), lift(xb)];
        const d = deep * (1 - 0.35 * Math.abs((2 * (j + 0.5)) / count - 1) ** 3) * rng.range(1 - 0.05 * uneven, 1 + 0.05 * uneven);
        const cap = rng.random() < filled;
        // Trekkes for hver celle, så de samme cellene er lukket på alle detaljnivåer
        const jag = Array.from({ length: 12 }, () => rng.range(0.6, 1.1));
        const w = size * 0.05;
        const [a, c] = [xa + w, xb - w];
        const dome = through([[a, ya + d], [mix(a, c, 0.2), ya + d + size * 0.26], [mix(a, c, 0.5), ya + d + size * 0.36], [mix(a, c, 0.8), yb + d + size * 0.26], [c, yb + d]], 4);
        const ring = [[a, ya], ...(cap ? dome : [[a, ya + d], [c, yb + d]]), [c, yb], [a, ya]];
        out.main.push(cap ? ring : [[a, ya + d], [a, ya], [c, yb], [c, yb + d]]);
        out.cells.push([ring]);
        if (level < 2) continue;
        if (cap) {
          // Silkelokket og puppen innenfor
          out.brood.push(dome.map(([x, v]) => [x, v - size * 0.09]));
          const m = [(a + c) / 2, ya + d * 0.58];
          const pupa = loop(m[0], m[1], size * 0.27, d * 0.36, 24);
          out.brood.push(pupa);
          if (level > 2) for (let v = -0.7; v < 0.8; v += Math.max(0.16, (gap * 1.2) / (d * 0.36))) { const h = Math.sqrt(1 - v * v) * size * 0.27; out.brood.push([[m[0] - h, m[1] + v * d * 0.36], [m[0], m[1] + v * d * 0.36 + size * 0.05], [m[0] + h, m[1] + v * d * 0.36]]); }
        } else {
          const near = gap * (level > 3 ? 0.4 : 0.6);
          const lines = Math.max(2, Math.round((size * 0.27) / near));
          for (let v = 1; v < lines + 1; v++) out.depth.push([[a + v * near, ya + size * 0.06], [a + v * near, ya + d * (0.95 - 0.16 * v * (near / gap / 0.6) * jag[v % 12])]]);
        }
      }
      // Søylene som holder etasjen
      const pillars = i ? Math.max(1, Math.round((r - l) / (size * 5))) : 3;
      for (let j = 0; j < pillars; j++) {
        const x = mix(l, r, (j + 0.5 + rng.range(-0.15, 0.15)) / pillars);
        const above = i && last ? last(x) : clipToShape([[[x, top - 5], [x, y]]], [room], 'inside')[0]?.[0][1] ?? top;
        if (!(above < lift(x) - size * 0.2)) continue;
        for (const sd of [-1, 1]) out.main.push(through([[x + sd * size * 0.42, above], [x + sd * size * 0.15, mix(above, lift(x), 0.5)], [x + sd * size * 0.45, lift(x) - size * 0.09]], 6));
        if (level > 1) for (const sd of [-0.4, 0.1, 0.5]) out.paper.push([[x + sd * size * 0.2, above + size * 0.14], [x + sd * size * 0.2, lift(x) - size * 0.2]]);
      }
      last = (x) => (x > l && x < r ? lift(x) + deep * 1.2 : NaN);
    }
  }

  function pots() {
    // Humler bygger runde krukker av voks i en uryddig klynge
    const cluster = shape === 'whole' ? fit(blob({ x: 0, y: 0, w: 100, h: 88 }, noise, k, 0.09 * uneven), b) : null;
    const pads = [];
    for (let tries = 0; tries < 16000 && pads.length < 1500; tries++) {
      const r = size * (tries < 3000 ? rng.range(0.85, 1.3) : tries < 9000 ? rng.range(0.6, 0.95) : rng.range(0.4, 0.7));
      const [x, y] = [rng.range(b.x, b.x + b.w), rng.range(b.y, b.y + b.h)];
      if (cluster && !Array.from({ length: 8 }, (_, i) => (i / 8) * TAU).every((a) => insideRings([cluster], x + Math.cos(a) * r, y + Math.sin(a) * r))) continue;
      if (pads.some((q) => Math.hypot(q.x - x, q.y - y) < (q.r + r) * 0.82)) continue;
      pads.push({ x, y, r, z: rng.random() + r / size });
    }
    pads.sort((p, q) => q.z - p.z);
    const placed = [];
    for (const { x, y, r } of pads) {
      const id = rng.range(0, 99);
      const ring = Array.from({ length: 41 }, (_, i) => { const a = ((i % 40) / 40) * TAU; const f = r * (1 + 0.075 * uneven * noise.simplex2(Math.cos(a) * 1.4 + id, Math.sin(a) * 1.4)); return [x + Math.cos(a) * f, y + Math.sin(a) * f * 0.94]; });
      const covers = placed.filter((q) => Math.hypot(q.x - x, q.y - y) < q.r + r + 1);
      const put = (to, lines) => out[to].push(...cutAway(lines, covers, 0.5));
      put('main', [ring]);
      out.cells.push([ring, ...covers.map((q) => q.ring)]);
      placed.push({ x, y, r, ring });
      const open = rng.random() > filled * 0.75;
      const honey = rng.random() < 0.6;
      if (open) {
        const [mx, my, mr] = [x - r * 0.08, y - r * 0.12, r * rng.range(0.5, 0.62)];
        const mouth = loop(mx, my, mr, mr * 0.86, 30).map(([u, v]) => [u + r * 0.03 * noise.simplex2(u / r, v / r + id), v]);
        put('main', [mouth]);
        if (level > 1) {
          put('main', [mouth.map(([u, v]) => [mx + (u - mx) * 1.13, my + (v - my) * 1.13])]);
          if (honey) {
            const lines = [];
            for (let v = -mr; v < mr; v += gap * 0.95) lines.push([[mx - mr, my + v], [mx, my + v + mr * 0.12], [mx + mr, my + v]]);
            const shine = loop(mx - mr * 0.3, my - mr * 0.35, mr * 0.26, mr * 0.15, 14);
            put('honey', cutAway(clipToShape(lines, [mouth.map(([u, v]) => [mx + (u - mx) * 0.93, my + (v - my) * 0.93])], 'inside'), [{ ring: shine }], 0.3));
          } else for (let i = 1; i < (mr * 0.7) / (gap * 0.8); i++) put('depth', [shadowSide(mouth.map(([u, v]) => { const f = 1 - (i * gap * 0.8) / mr; return [mx + (u - mx) * f, my + (v - my) * f]; }), [mx, my], 0.5)]);
        }
      } else if (level > 1) {
        const n = Math.round((r * 0.85) / (gap * 1.15));
        for (let i = 1; i < n; i++) { const f = 1 - i / n; put('brood', [shadowSide(ring.map(([u, v]) => [mix(x - r * 0.2, u, f), mix(y - r * 0.25, v, f)]), [x, y], mix(0.3, 0.72, f))]); }
      }
      const near = gap * (level > 3 ? 0.6 : 1);
      if (level > 2) for (let i = 1; i < 1 + (r * 0.24) / near; i++) put('depth', [shadowSide(ring.map(([u, v]) => [x + (u - x) * (1 - (i * near) / r), y + (v - y) * (1 - (i * near) / r)]), [x, y], 0.3)]);
      if (fantasy > 0) for (let i = 1; i < 2 + fantasy * 4; i++) put('brood', [ring.map(([u, v], j) => { const f = 1 - i * 0.13 + 0.05 * Math.sin((j / 40) * TAU * 7); return [x + (u - x) * f, y + (v - y) * f]; })]);
    }
  }
}

const mixPoint = (p, q, t) => [mix(p[0], q[0], t), mix(p[1], q[1], t)];
/** Den delen av en ring som vender mot skyggen (ned til høyre). */
function shadowSide(ring, c, share = 0.42) {
  const n = ring.length - 1;
  let [best, far] = [0, -Infinity];
  for (let i = 0; i < n; i++) { const d = (ring[i][0] - c[0]) * 0.6 + (ring[i][1] - c[1]) * 0.8; if (d > far) [far, best] = [d, i]; }
  const half = Math.max(1, Math.round((n * share) / 2));
  return Array.from({ length: half * 2 + 1 }, (_, i) => ring[(best - half + i + n * 2) % n]);
}
/** Runder hjørnene litt, så cellen fortsatt er en tydelig sekskant. */
function soften(poly, cut) {
  const out = poly.flatMap((p, i) => {
    const [a, b] = [mixPoint(p, poly.at(i - 1), cut), mixPoint(p, poly[(i + 1) % poly.length], cut)];
    return [a, mixPoint(mixPoint(a, p, 0.5), mixPoint(p, b, 0.5), 0.5), b];
  });
  return [...out, out[0]];
}
const twist = (ring, [cx, cy], f, a) => ring.map(([x, y]) => { const [u, v] = [(x - cx) * f, (y - cy) * f]; return [cx + u * Math.cos(a) - v * Math.sin(a), cy + u * Math.sin(a) + v * Math.cos(a)]; });
