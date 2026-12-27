// core/turtleShell.js
// Skilpaddeskall sett ovenfra: fem plater langs ryggen, fire eller fem par ved siden av, og en krans av små plater rundt
// kanten. Hver plate vokser utover i ringer fra et gammelt midtfelt. Høyre og venstre side blir aldri helt like. DOM-fri.

import { area, centroid } from './convex.js';
import { facesOf, snapTo } from './faces.js';
import { insideRings } from './fillEngine.js';
import { clipToShape } from './shapes.js';
import { through } from './wings.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;

/*
 * outline: høyre side av skallet, fra midten foran til midten bak, der lengden er 1 og y går bakover. rim: bredden på kransen.
 * costals: antall plater på hver side. marginals: småplater på hver side. ring: hvor tydelige vekstringene er (0–1).
 * mark: 'rays' lyse stråler på mørk bunn, 'blotch' mørke felt i hver plate, 'streak' striper som stråler bakover,
 * 'lines' bølgende linjer. Formene er anslag etter beskrivelser av arten, ikke målinger.
 */
export const TURTLES = {
  hermann: { outline: [[0, -0.485], [0.13, -0.475], [0.26, -0.41], [0.35, -0.27], [0.385, -0.08], [0.405, 0.12], [0.395, 0.29], [0.32, 0.42], [0.17, 0.49], [0, 0.5]], rim: 0.17, costals: 4, marginals: 12, ring: 1, mark: 'blotch', color: '#6a5324', wide: 0.155 },
  radiated: { outline: [[0, -0.485], [0.14, -0.475], [0.27, -0.4], [0.35, -0.25], [0.38, -0.06], [0.39, 0.12], [0.375, 0.29], [0.3, 0.42], [0.16, 0.49], [0, 0.5]], rim: 0.17, costals: 4, marginals: 12, ring: 0.4, mark: 'rays', color: '#2b2622', wide: 0.16 },
  slider: { outline: [[0, -0.485], [0.12, -0.48], [0.24, -0.42], [0.33, -0.28], [0.375, -0.08], [0.395, 0.12], [0.375, 0.3], [0.28, 0.43], [0.14, 0.49], [0, 0.5]], rim: 0.15, costals: 4, marginals: 12, ring: 0.35, mark: 'lines', color: '#4f6b34', wide: 0.125, jag: 0.25 },
  green: { outline: [[0, -0.47], [0.13, -0.485], [0.27, -0.42], [0.37, -0.27], [0.405, -0.08], [0.38, 0.12], [0.3, 0.3], [0.18, 0.43], [0.07, 0.49], [0, 0.5]], rim: 0.12, costals: 4, marginals: 12, ring: 0.15, mark: 'streak', color: '#4f6b34', wide: 0.15 },
  hawksbill: { outline: [[0, -0.47], [0.12, -0.485], [0.26, -0.41], [0.35, -0.26], [0.37, -0.08], [0.35, 0.12], [0.285, 0.3], [0.17, 0.43], [0.06, 0.49], [0, 0.5]], rim: 0.13, costals: 4, marginals: 12, ring: 0.3, mark: 'streak', color: '#8a5a22', wide: 0.16, jag: 0.75, lap: true },
  loggerhead: { outline: [[0, -0.47], [0.14, -0.485], [0.28, -0.42], [0.37, -0.28], [0.385, -0.1], [0.35, 0.11], [0.27, 0.3], [0.16, 0.43], [0.06, 0.49], [0, 0.5]], rim: 0.13, costals: 5, marginals: 12, ring: 0.45, mark: 'none', color: '#8a4f2a', wide: 0.135, jag: 0.2 },
  leatherback: { outline: [[0, -0.46], [0.12, -0.48], [0.24, -0.4], [0.32, -0.25], [0.335, -0.06], [0.295, 0.13], [0.21, 0.3], [0.11, 0.42], [0.035, 0.485], [0, 0.52]], keels: 7, mark: 'none', color: '#2f3a42' },
};
export const TURTLE_KINDS = Object.keys(TURTLES);

const closed = (r) => [...r, r[0]];

/** Skallet med lengde size, rundt (0, 0). o: level 1–4, gap (mm), ringGap (mm), uneven 0–2, fantasy 0–1, marks, rng, noise */
export function turtleShell(kind, { size: S, level = 3, gap = 0.8, ringGap = 1.6, uneven = 1, fantasy = 0, marks = true, rng, noise }) {
  const q = TURTLES[kind];
  const k = rng.range(0, 500);
  const N = 9;
  const wob = 0.007 * uneven;
  const push = ([x, y], amount = wob) => [x + amount * noise.simplex2(x * 3.1 + k, y * 3.1), y + amount * noise.simplex2(x * 3.1, y * 3.1 - k)];
  const right = through(q.outline, N);
  const at = (t) => { const u = clamp(t, 0, 1) * (right.length - 1); const i = Math.min(right.length - 2, Math.floor(u)); return [mix(right[i][0], right[i + 1][0], u - i), mix(right[i][1], right[i + 1][1], u - i)]; };
  // Kanten er takket bakerst hos noen arter
  const tooth = (t) => (q.jag ? 1 + q.jag * 0.055 * clamp((t - 0.42) * 2.4, 0, 1) * (((t * (q.marginals ?? 12)) % 1) - 0.25) : 1);
  const jagged = right.map((p, i) => { const f = tooth(i / (right.length - 1)); return [p[0] * f, p[1] * (1 + (f - 1) * 0.9)]; });
  const shell = [...jagged, ...jagged.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map((p) => push(p));
  const outline = closed(shell);
  const out = { main: [], rings: [], dark: [], cells: [], outline };
  if (q.keels) keeled();
  else plates();
  const mm = (pl) => pl.map(([x, y]) => [x * S, y * S]);
  return { main: out.main.map(mm), rings: out.rings.map(mm), dark: out.dark.map(mm), cells: out.cells.map(mm), outline: mm(outline), box: [Math.min(...shell.map((p) => p[0])) * S, Math.min(...shell.map((p) => p[1])) * S, Math.max(...shell.map((p) => p[0])) * S, Math.max(...shell.map((p) => p[1])) * S] };

  function plates() {
    // Kransen: den indre linjen ligger parallelt med kanten
    const inner = right.map(([x, y], i) => {
      const t = i / (right.length - 1);
      const f = 1 - q.rim * (0.92 + 0.22 * Math.sin(t * Math.PI));
      return [x * f, y * f * (1 + 0.02 * Math.cos(t * TAU))];
    });
    const rim = closed([...inner, ...inner.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map((p) => push(p)));
    const jit = (a) => rng.range(-a, a) * uneven;
    const top = inner[0][1];
    const end = inner.at(-1)[1];
    // Sømmene mellom de fem platene langs ryggen
    const seams = [0.175, 0.375, 0.595, 0.8].map((f) => mix(top, end, f) + jit(0.01));
    const cuts = [top, ...seams, end];
    const w = q.wide;
    const lines = [outline, rim];
    const narrow = [0.62, 0.66, 0.64, 0.56];
    const corners = [-1, 1].map((s) => seams.map((y, i) => [s * w * narrow[i] * (1 + jit(0.07)), y + jit(0.008)]));
    const knees = [-1, 1].map((s) => [1, 2, 3].map((i) => [s * w * [0, 1.12, 1.08, 0.98][i] * (1 + jit(0.06)), mix(cuts[i], cuts[i + 1], 0.5) + jit(0.012)]));
    const seam = (a, b, bulge = 0) => {
      const n = 12;
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const id = rng.range(0, 99);
      return Array.from({ length: n + 1 }, (_, i) => {
        const t = i / n;
        const z = Math.sin(t * Math.PI) * (bulge + 0.035 * uneven * noise.simplex2(t * 2.2 + id, 5)) + 0.012 * uneven * noise.simplex2(t * 9 + id, 8) * Math.sin(t * Math.PI);
        return [a[0] + dx * t - dy * z, a[1] + dy * t + dx * z];
      });
    };
    [-1, 1].forEach((s, e) => {
      const [c, kn] = [corners[e], knees[e]];
      const front = snapTo([s * w * 0.62, top], [rim]);
      const back = snapTo([s * w * 0.5, end], [rim]);
      lines.push(seam(front, c[0]), seam(c[0], kn[0]), seam(kn[0], c[1]), seam(c[1], kn[1]), seam(kn[1], c[2]), seam(c[2], kn[2]), seam(kn[2], c[3]), seam(c[3], back));
      // Sømmene ut til kransen
      const fans = q.costals === 5 ? [[front, null], ...kn.map((p) => [p])] : kn.map((p) => [p]);
      const goal = q.costals === 5 ? [0.33, 0.44, 0.6, 0.76] : [0.4, 0.58, 0.76];
      fans.forEach(([p], i) => {
        const from = q.costals === 5 && i === 0 ? lines.at(-8)[7] : p;
        const u = goal[i] + jit(0.012);
        const to = snapTo([s * inner[Math.round(u * (inner.length - 1))][0], inner[Math.round(u * (inner.length - 1))][1]], [rim]);
        lines.push(seam(from, to, -s * 0.05));
      });
      // Småplatene i kransen
      for (let i = 0; i <= q.marginals; i++) {
        const u = 0.045 + (i / q.marginals) * 0.955 + (i && i < q.marginals ? jit(0.006) : 0);
        if (i === q.marginals && s < 0) continue;
        const [a, b] = [Math.min(1, u), Math.min(1, u + 0.008)].map((v) => v * (right.length - 1));
        lines.push([snapTo([s * inner[Math.round(a)][0], inner[Math.round(a)][1]], [rim]), snapTo([s * at(b / (right.length - 1))[0], at(b / (right.length - 1))[1]], [outline])]);
      }
    });
    seams.forEach((_, i) => lines.push(seam(corners[0][i], corners[1][i], i < 2 ? -0.05 : 0.05)));
    out.main.push(...lines);
    for (const face of facesOf(lines)) {
      const a = Math.abs(area(face));
      if (a < 2e-4) continue;
      const c = centroid(face);
      const edge = !insideRings([rim], c[0] * 1.0, c[1] * 1.0);
      plate(face, c, edge, Math.sqrt(a));
    }
  }

  function plate(face, c, edge, big) {
    out.cells.push(closed(face));
    // Det eldste feltet ligger bak og nær ryggen: der er ringene tettest
    const centre = Math.abs(c[0]) < 0.06;
    const heart = edge ? [c[0] * 1.03, c[1] + 0.008] : [mix(c[0], c[0] * (centre ? 1 : 0.86), 1), c[1] + (centre ? 0.018 : 0.006) + 0.01 * uneven * noise.simplex2(c[0] * 9, c[1] * 9 + k)];
    const even = resampleRing(face, edge ? 40 : 84);
    const n = even.length;
    const softened = (f) => {
      // Innover blir hjørnene rundere
      const r = Math.round((1 - f) * n * 0.07);
      return even.map((_, i) => {
        let [x, y, m] = [0, 0, 0];
        for (let j = -r; j <= r; j++) { const p = even[(i + j + n) % n]; x += p[0]; y += p[1]; m++; }
        return [x / m, y / m];
      });
    };
    const ringAt = (f, wave = 0) => { const base = softened(f); return closed(base.map(([x, y], i) => { const g = f * (1 + wave * 0.02 * noise.simplex2(i / 9 + f * 30, c[0] * 40 + c[1] * 70)); return [mix(heart[0], x, g), mix(heart[1], y, g)]; })); };
    const lap = q.lap && !edge && level > 1;
    if (level > 1) {
      // Vekstringene: brede i starten, smalere jo eldre dyret ble
      const reach = big * 0.5 * S;
      const count = Math.floor((reach / ringGap) * mix(0.45, 1, q.ring) * (edge ? 0.55 : 1) * (level > 2 ? 1 : 0.6));
      for (let i = 1; i <= count; i++) {
        const f = 1 - 0.72 * (i / (count + 0.5)) ** 1.12 + 0.012 * uneven * noise.simplex2(i * 3.3, c[0] * 30);
        const ring = ringAt(f, uneven * (1 + fantasy * 3));
        if (q.ring > 0.6) out.rings.push(ring);
        else {
          // Glatte skall viser bare biter av ringene
          const from = Math.floor(rng.random() * n);
          const len = Math.floor(n * rng.range(0.25, 0.6));
          out.rings.push(Array.from({ length: len }, (_, j) => ring[(from + j) % n]));
        }
      }
      if (q.ring > 0.6 && !edge) for (let i = 0; i < 16 * (level - 1); i++) {
        const [a, r] = [rng.range(0, TAU), Math.sqrt(rng.random()) * 0.24 * big];
        const p = [heart[0] + Math.cos(a) * r, heart[1] + Math.sin(a) * r];
        out.rings.push([p, [p[0] + 0.35 / S, p[1] + 0.12 / S]]);
      }
    }
    if (lap) {
      // Platene ligger over hverandre som takstein: bakkanten kaster en smal skygge
      out.rings.push(...clipToShape([lowerEdge(even, c[1]).map((p) => [p[0], p[1] - 0.011])], [closed(face)], 'inside'));
    }
    if (!marks || level < 2) return;
    const step = gap / S;
    const inside = (lines, hole = null) => {
      let got = clipToShape(lines, [closed(face)], 'inside');
      if (hole) got = clipToShape(got, [hole], 'outside');
      out.dark.push(...got.filter((pl) => pl.length > 1));
    };
    const far = Math.max(...even.map((p) => Math.hypot(p[0] - heart[0], p[1] - heart[1])));
    const radial = (keep, from = heart, reach = far) => {
      const count = Math.ceil((TAU * reach) / step);
      const lines = [];
      for (let i = 1; i < count; i++) {
        const lvl = 2 ** Math.log2(i & -i);
        const a = (i / count) * TAU;
        const r0 = clamp((0.8 * count) / (TAU * lvl), 0, 1e9) * step * 1;
        if (r0 >= reach) continue;
        let line = [];
        const flush = () => { if (line.length > 2) lines.push(line); line = []; };
        for (let r = Math.max(r0 * 1, 0.02 * big); r <= reach; r += 0.6 / S) {
          const b = a + 0.05 * uneven * noise.simplex2(Math.cos(a) * 2 + r * 9, Math.sin(a) * 2 + c[1] * 9);
          if (keep(b, r / big)) line.push([from[0] + Math.cos(b) * r, from[1] + Math.sin(b) * r]);
          else flush();
        }
        flush();
      }
      return lines;
    };
    if (q.mark === 'rays') {
      // Lyse stråler fra midten: der tegnes det ikke
      const m = edge ? 3 : centre ? 9 : 8;
      const rays = Array.from({ length: m }, (_, i) => [((i + 0.5 + rng.range(-0.22, 0.22) * uneven) / m) * TAU, rng.range(0.05, 0.1)]);
      inside(radial((a, r) => !rays.some(([b, w2]) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < w2 + 0.012 / Math.max(0.05, r))), edge ? null : ringAt(0.2));
    } else if (q.mark === 'blotch') {
      const id = rng.range(0, 99);
      const dark = (x, y) => noise.simplex2(x * 7 + id, y * 7) * 0.4;
      if (edge) {
        // Et mørkt felt foran i hver småplate
        const [d0, d1] = [Math.atan2(c[1], c[0]), 0.5];
        inside(radial((a) => Math.sin(a - d0) * Math.sign(c[0]) < -0.15 + d1 * 0.2));
      } else inside(radial((a, r) => (r > 0.33 + dark(Math.cos(a), Math.sin(a)) * 0.22 && (Math.sin(a) < -0.2 + dark(Math.cos(a) * 2, 1) || r > 0.52 + dark(Math.sin(a), 2) * 0.2)) || r < 0.12));
    } else if (q.mark === 'streak') {
      // Striper som stråler ut fra bakkanten av platen, med ulik lengde og bredde
      const from = edge ? [c[0] * 0.86, c[1] * 0.86] : [heart[0] - Math.sign(c[0]) * (centre ? 0 : 0.35 * big), c[1] + big * 0.42];
      const id = rng.range(0, 99);
      const [split, frayed] = [edge ? 2.2 : 3.4, noise.simplex2(id, 3) * 0.15];
      inside(radial((a, r) => {
        const [u, v] = [Math.cos(a), Math.sin(a)];
        const wedge = noise.simplex2(u * split + id, v * split) + 0.35 * noise.simplex2(u * split * 3, v * split * 3 + id);
        const patch = 0.45 * noise.simplex2(u * r * 5 + id, v * r * 5 - id);
        return r > 0.07 && wedge + patch > 0.02 + frayed + r * 0.42;
      }, from, big * 1.9));
    } else if (q.mark === 'lines') {
      // Bølgende striper på tvers av sideplatene, og på langs av ryggen
      const id = rng.range(0, 99);
      const bands = edge ? 3 : centre ? 7 : 8;
      const [x0, x1] = [Math.min(...face.map((p) => p[0])), Math.max(...face.map((p) => p[0]))];
      const [y0, y1] = [Math.min(...face.map((p) => p[1])), Math.max(...face.map((p) => p[1]))];
      const lines = [];
      for (let i = 0; i < bands; i++) {
        const u = (i + 0.5) / bands + rng.range(-0.05, 0.05);
        const thick = Math.max(1, Math.round((big * S * rng.range(0.015, 0.07)) / (gap * 0.7)));
        for (let m = 0; m < thick; m++) lines.push(Array.from({ length: 28 }, (_, j) => {
          const t = j / 27;
          const v = 0.05 * noise.simplex2(t * 1.1 + id, u * 1.5) * big * 2 + m * gap * 0.7 / S;
          return centre ? [mix(x0, x1, u) + v, mix(y0, y1, t)] : [mix(x0, x1, t), mix(y0, y1, u) + v + 0.25 * big * Math.sin(t * Math.PI) * (u - 0.5)];
        }));
      }
      inside(lines);
    }
  }

  function keeled() {
    // Havlærskilpadden har ikke plater, men sju kjøler på langs i et læraktig skall
    out.main.push(outline);
    const n = q.keels;
    const width = (t) => at(t)[0];
    const lineAt = (u) => Array.from({ length: 61 }, (_, i) => {
      const t = 0.02 + (i / 60) * 0.97;
      const [, y] = at(t);
      return push([width(t) * Math.sin((u * Math.PI) / 2), y], wob * 0.8);
    });
    const tops = [];
    for (let i = 0; i < n; i++) {
      const u = ((i / (n - 1)) * 2 - 1) * 0.93;
      const line = lineAt(u);
      tops.push(line);
      // Hver kjøl er en rad av små knuter
      if (level > 1) for (let j = 1; j < 60; j++) {
        if ((j < 8 || j > 50) && (i + j) % 2) continue; // kjølene møtes foran og bak
        const r = (0.006 + 0.004 * noise.simplex2(j * 1.7, i * 9)) * Math.sin((Math.PI * j) / 60) ** 0.8;
        if (r * S > 0.35 && width(0.02 + (j / 60) * 0.97) > 0.05) out.main.push(Array.from({ length: 11 }, (_, m) => [line[j][0] + Math.cos((m / 10) * TAU) * r * 0.75, line[j][1] + Math.sin((m / 10) * TAU) * r * 1.15]));
      } else out.main.push(line);
    }
    for (let i = 0; i < n - 1; i++) out.cells.push(closed([...tops[i], ...[...tops[i + 1]].reverse()]));
    if (level > 1) for (let i = 0; i < n - 1; i++) {
      // Skyggen er tettest rett ved siden av kjølen
      const m = Math.max(3, Math.round((0.1 * S) / gap / 1.4));
      for (let j = 1; j < m; j++) {
        const f = (j / m) ** 1.5;
        const line = lineAt((((i + 0.02 + f * 0.8) / (n - 1)) * 2 - 1) * 0.93);
        const from = Math.floor(rng.range(2, 14) + j);
        out.rings.push(line.slice(from, 60 - Math.floor(rng.range(2, 14) + j)));
      }
    }
    if (marks && level > 2) {
      const count = Math.round((S * S) / 60);
      for (let i = 0; i < count; i++) {
        const [t, u] = [rng.range(0.14, 0.9), rng.range(-0.9, 0.9)];
        const [x, y] = [width(t) * Math.sin((u * Math.PI) / 2), at(t)[1]];
        const r = rng.range(0.2, 0.75) / S;
        out.dark.push(Array.from({ length: 8 }, (_, m) => [x + Math.cos((m / 7) * TAU) * r * 0.8, y + Math.sin((m / 7) * TAU) * r]));
      }
    }
    if (fantasy > 0) for (let i = 1; i < 6; i++) out.rings.push(outline.map(([x, y]) => [x * (1 - i * 0.03 * fantasy), y * (1 - i * 0.03 * fantasy)]));
  }
}

/** Den sammenhengende delen av ringen som ligger bak midten. */
function lowerEdge(ring, y) {
  const n = ring.length;
  const start = ring.findIndex((p, i) => p[1] > y && ring[(i + n - 1) % n][1] <= y);
  const out = [];
  for (let i = 0; i < n && ring[(start + i) % n][1] > y; i++) out.push(ring[(start + i) % n]);
  return out;
}

/** Punkter med jevn avstand rundt en ring (uten gjentatt startpunkt). */
function resampleRing(ring, n) {
  const pts = closed(ring);
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  let j = 1;
  return Array.from({ length: n }, (_, i) => {
    const v = (i / n) * len.at(-1);
    while (len[j] < v) j++;
    const t = (v - len[j - 1]) / (len[j] - len[j - 1] || 1);
    return [mix(pts[j - 1][0], pts[j][0], t), mix(pts[j - 1][1], pts[j][1], t)];
  });
}
