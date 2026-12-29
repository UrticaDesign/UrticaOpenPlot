// core/paintScenes.js
// Motivene i «Malerier», satt sammen av flater med farge og lys, bakfra og framover. Laget for programmet: ingen
// bestemte malerier er tegnet av. DOM-fri.
//
// En flate er { ring: lukket omriss (mm), rgb: [r, g, b] fra 0 til 1, light(x, y): −1 (skygge) til 1 (lys), lines: streker inni,
// soft: uten kontur, main: hører til hovedmotivet }.

import { flow } from './strokeForm.js';

const TAU = Math.PI * 2;
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const oval = (x, y, rx, ry = rx, turn = 0, n = 48) => Array.from({ length: n + 1 }, (_, i) => {
  const a = ((i % n) / n) * TAU;
  const [u, v] = [Math.cos(a) * rx, Math.sin(a) * ry];
  return [x + u * Math.cos(turn) - v * Math.sin(turn), y + u * Math.sin(turn) + v * Math.cos(turn)];
});
const closed = (pts, per = 8) => flow({ pts: [...pts, pts[0]], r: 0 }, per).map(([x, y]) => [x, y]);
const open = (pts, per = 8) => flow({ pts, r: 0 }, per).map(([x, y]) => [x, y]);
const poly = (pts) => [...pts, pts[0]];
/** Rund form med lys øverst til venstre. */
const ball = (x, y, r) => (a, b) => ((x - a) * 0.75 + (y - b) * 0.75) / r;

/** Et blad fra (x, y) i retningen a. */
function leaf(x, y, l, a, wide, colour, v) {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const go = ([u, w]) => [x + u * c - w * s, y + u * s + w * c];
  const bend = v(0, 0.12) * l;
  const side = (k) => Array.from({ length: 13 }, (_, i) => { const t = i / 12; return go([t * l, k * wide * l * Math.sin(Math.PI * t ** 0.8) + bend * t * t]); });
  const mid = Array.from({ length: 9 }, (_, i) => go([(i / 9) * l, bend * (i / 9) ** 2]));
  const veins = [0.25, 0.42, 0.6, 0.76].flatMap((t) => [-1, 1].map((k) => [go([t * l, bend * t * t]), go([(t + 0.13) * l, k * wide * l * 0.72 * Math.sin(Math.PI * (t + 0.13) ** 0.8) + bend * t * t])]));
  return { ring: [...side(1), ...side(-1).reverse().slice(1)], rgb: colour, main: true, light: (p, q) => ((p - x) * -s + (q - y) * c) / (wide * l) * -0.8, lines: [mid, ...veins] };
}

export const SCENES = {
  /** Fjord med fjell, båt og hus */
  fjord(b, { v, rng, noise }) {
    const X = (t) => b.x + t * b.w;
    const Y = (t) => b.y + t * b.h;
    const sea = v(0.56, 0.03);
    const out = [{ ring: poly([[X(0), Y(0)], [X(1), Y(0)], [X(1), Y(1)], [X(0), Y(1)]]), rgb: rgb('#cfdfe6'), soft: true, light: (x, y) => 0.5 - ((y - b.y) / b.h) * -0.8 - 0.3 }];
    const sun = [X(v(0.3, 0.16)), Y(v(0.17, 0.04)), Math.min(b.w, b.h) * 0.065];
    out.push({ ring: oval(...sun), rgb: rgb('#f3c766'), light: () => 0.4 });
    for (let i = 0; i < 3; i++) {
      const [x, y, k] = [X(rng.range(0.1, 0.9)), Y(rng.range(0.06, 0.22)), b.w * rng.range(0.1, 0.16)];
      out.push({ ring: closed([[x - k, y], [x - k * 0.6, y - k * 0.2], [x - k * 0.1, y - k * 0.32], [x + k * 0.45, y - k * 0.2], [x + k, y], [x + k * 0.3, y + k * 0.07], [x - k * 0.5, y + k * 0.06]]), rgb: rgb('#eef0ea'), light: (p, q) => (y - q) / k });
    }
    // Fjellkjedene blir mørkere jo nærmere de er
    [['#9fb4bf', 0.25, 0.15], ['#6d8894', 0.36, 0.13], ['#48616a', 0.46, 0.09]].forEach(([c, h, high], k) => {
      const at = (t) => h - high * (0.55 * noise.simplex2(t * 2.1 + k * 9, k * 5) + 0.3 * noise.simplex2(t * 5.5, k * 7 + 2) + 0.1 * noise.simplex2(t * 15, k * 3));
      const top = Array.from({ length: 121 }, (_, i) => [X(i / 120), Y(Math.min(sea - 0.01, at(i / 120)))]);
      out.push({ ring: [...top, [X(1), Y(sea)], [X(0), Y(sea)], top[0]], rgb: rgb(c), main: true, light: (x, y) => { const t = (x - b.x) / b.w; return (at(t + 0.02) - at(t - 0.02)) * 16 - ((y - b.y) / b.h - at(t)) * 1.5; } });
      if (k < 2) {
        // Snø på de høyeste toppene
        const line = Math.min(...top.map((q) => q[1])) + b.h * high * 0.42;
        for (let i = 0, run = []; i < top.length; i++) {
          if (top[i][1] < line) run.push(top[i]);
          if ((top[i][1] >= line || i === top.length - 1) && run.length) {
            if (run.length > 4) {
              // Nedre kant er tunger som følger skrentene
              const low = run.map(([x, y], j) => [x, y + Math.min(1, j / 4, (run.length - 1 - j) / 4) * b.h * (0.018 + 0.03 * Math.abs(noise.simplex2(x / b.w * 26, k * 4 + 1)))]);
              out.push({ ring: [...run, ...open(low.filter((_, j) => j % 2 === 0), 4).reverse(), run[0]], rgb: rgb('#f2f4f3'), light: () => 0.2 });
            }
            run = [];
          }
        }
      }
    });
    out.push({ ring: poly([[X(0), Y(sea)], [X(1), Y(sea)], [X(1), Y(1)], [X(0), Y(1)]]), rgb: rgb('#5d8a9c'), light: (x, y) => 0.5 * Math.sin((y - b.y) / b.h * 70 + 2.5 * noise.simplex2(x / b.w * 3, y / b.h * 14)) - (Math.abs(x - sun[0]) < sun[2] * 1.2 ? -0.6 : 0.1) });
    // Båten: skrog med bordganger, mast og seil
    const left = rng.random() < 0.5;
    const [bx, by, k] = [X(left ? v(0.68, 0.05) : v(0.32, 0.05)), Y(v(0.71, 0.03)), b.w * 0.165];
    const hull = [...open([[bx - k * 1.15, by - k * 0.28], [bx - k * 0.75, by - k * 0.02], [bx, by + k * 0.02], [bx + k * 0.7, by - k * 0.02], [bx + k * 1.1, by - k * 0.32]]), ...open([[bx + k * 0.8, by + k * 0.2], [bx + k * 0.3, by + k * 0.34], [bx - k * 0.4, by + k * 0.34], [bx - k * 0.85, by + k * 0.18]])];
    const sail = [...open([[bx - k * 0.62, by - k * 1.6], [bx, by - k * 1.66], [bx + k * 0.62, by - k * 1.6]]), ...open([[bx + k * 0.86, by - k * 0.95], [bx + k * 0.74, by - k * 0.3]]), ...open([[bx, by - k * 0.2], [bx - k * 0.66, by - k * 0.3]]), ...open([[bx - k * 0.5, by - k * 0.95]])];
    out.push({ ring: poly([[bx - k * 0.02, by - k * 1.85], [bx + k * 0.02, by - k * 1.85], [bx + k * 0.03, by], [bx - k * 0.03, by]]), rgb: rgb('#5b3d28'), main: true, light: () => 0 });
    out.push({ ring: poly(sail), rgb: rgb('#e6d3ab'), main: true, light: (x) => (bx - x) / k, lines: [-0.3, 0.02, 0.34].map((t) => open([[bx + k * t, by - k * 1.63], [bx + k * (t + 0.16), by - k * 0.95], [bx + k * t, by - k * 0.25]])) });
    out.push({ ring: poly(hull), rgb: rgb('#7a4a2b'), main: true, light: (x, y) => (by + k * 0.14 - y) / (k * 0.3), lines: [0.12, 0.22].map((t) => open([[bx - k * (1.02 - t * 0.8), by - k * (0.2 - t)], [bx, by + k * t], [bx + k * (0.98 - t * 0.8), by - k * (0.24 - t)]])) });
    // Odden foran, med hus og trær
    const F = (t) => X(left ? t : 1 - t);
    const land = open([[F(-0.02), Y(0.78)], [F(0.16), Y(0.755)], [F(0.32), Y(0.8)], [F(0.44), Y(0.9)], [F(0.62), Y(1.01)]]);
    out.push({ ring: [...land, [F(-0.02), Y(1.01)], land[0]], rgb: rgb('#5f7440'), main: true, light: (x, y) => 0.4 - ((y - Y(0.78)) / b.h) * 5 + 0.6 * noise.simplex2(x / b.w * 9, y / b.h * 9) });
    const [hx, hy, u] = [F(0.2), Y(0.775), b.w * 0.06];
    out.push({ ring: poly([[hx - u, hy - u * 0.9], [hx + u, hy - u * 0.9], [hx + u, hy + u * 0.35], [hx - u, hy + u * 0.35]]), rgb: rgb('#a63f2c'), main: true, light: (x) => (hx - x) / u * 0.4, lines: [-0.7, -0.35, 0, 0.35, 0.7].map((t) => [[hx + u * t, hy - u * 0.9], [hx + u * t, hy + u * 0.35]]) });
    out.push({ ring: poly([[hx - u * 1.2, hy - u * 0.85], [hx - u * 0.85, hy - u * 1.75], [hx + u * 0.85, hy - u * 1.75], [hx + u * 1.2, hy - u * 0.85]]), rgb: rgb('#51483f'), main: true, light: () => 0.1 });
    for (const t of [-0.5, 0.45]) out.push({ ring: poly([[hx + u * (t - 0.18), hy - u * 0.62], [hx + u * (t + 0.18), hy - u * 0.62], [hx + u * (t + 0.18), hy - u * 0.2], [hx + u * (t - 0.18), hy - u * 0.2]]), rgb: rgb('#f0e7cf'), main: true, light: () => 0.2, lines: [[[hx + u * t, hy - u * 0.62], [hx + u * t, hy - u * 0.2]]] });
    for (const t of [0.05, 0.09, 0.33]) {
      const [x, y, h] = [F(t + v(0, 0.012)), Y(t > 0.2 ? 0.84 : 0.79), b.h * v(0.13, 0.02)];
      const side = (s) => Array.from({ length: 9 }, (_, i) => [x + s * h * 0.17 * (Math.ceil(i / 2) / 4) * (i % 2 ? 1.25 : 0.85), y - h + (h * i) / 9]);
      out.push({ ring: [...side(1), [x + h * 0.03, y - h * 0.08], [x + h * 0.03, y], [x - h * 0.03, y], [x - h * 0.03, y - h * 0.08], ...side(-1).reverse()], rgb: rgb('#2f4a35'), main: true, light: (p) => ((x - p) / h) * 4 });
    }
    return out;
  },

  /** Stilleben: mugge, skål og frukt på et bord */
  still(b, { v, rng, noise }) {
    const X = (t) => b.x + t * b.w;
    const Y = (t) => b.y + t * b.h;
    const m = Math.min(b.w, b.h * 0.85);
    const table = Y(0.66);
    const out = [
      { ring: poly([[X(0), Y(0)], [X(1), Y(0)], [X(1), table], [X(0), table]]), rgb: rgb('#4f5b52'), soft: true, light: (x, y) => 0.7 - ((x - b.x) / b.w) * 1.2 - ((y - b.y) / b.h) * 0.4 },
      { ring: poly([[X(0), table], [X(1), table], [X(1), Y(1)], [X(0), Y(1)]]), rgb: rgb('#8b5e3a'), light: (x, y) => 0.4 * noise.simplex2(x / b.w * 2, y / b.h * 34) },
    ];
    const hem = Array.from({ length: 25 }, (_, i) => [X(0.45 + (0.5 * i) / 24), table + m * (0.36 + 0.022 * Math.sin(i * 1.05) + v(0, 0.004))]);
    out.push({ ring: [[X(0.49), table + m * 0.03], [X(0.92), table + m * 0.03], ...hem.slice().reverse(), [X(0.49), table + m * 0.03]], rgb: rgb('#e9e2d0'), main: true, light: (x, y) => (y > table + m * 0.2 ? Math.sin((x - X(0.45)) / b.w * 48 * 1.05) * 0.8 : 0.3), lines: [2, 5, 8, 11, 14, 17, 20, 23].map((i) => open([[hem[i][0], hem[i][1]], [hem[i][0] - m * 0.006, table + m * 0.3], [hem[i][0] + m * 0.008, table + m * 0.24]])) });
    // Muggen
    const [jx, jy, k] = [X(v(0.3, 0.03)), table + m * 0.1, m * v(0.36, 0.03)];
    const prof = [[0.3, -1.52], [0.24, -1.3], [0.22, -1.12], [0.44, -0.85], [0.56, -0.5], [0.48, -0.16], [0.32, 0]];
    out.push({ ring: [...closed([[jx - k * 0.2, jy - k * 1.3], [jx - k * 0.62, jy - k * 1.36], [jx - k * 0.78, jy - k * 0.95], [jx - k * 0.48, jy - k * 0.55], [jx - k * 0.52, jy - k * 0.7], [jx - k * 0.66, jy - k * 0.95], [jx - k * 0.55, jy - k * 1.22], [jx - k * 0.22, jy - k * 1.18]])], rgb: rgb('#35608c'), main: true, light: ball(jx - k * 0.6, jy - k, k * 0.4) });
    out.push({ ring: [...open(prof.map(([x, y]) => [jx + x * k, jy + y * k])), ...open([[jx + k * 0.32, jy], [jx, jy + k * 0.06], [jx - k * 0.32, jy]]).slice(1), ...open(prof.map(([x, y]) => [jx - x * k, jy + y * k]).reverse()).slice(1), [jx + k * 0.3, jy - k * 1.52]], rgb: rgb('#3f74a6'), main: true, light: (x, y) => ball(jx - k * 0.1, jy - k * 0.6, k * 0.6)(x, y), lines: [[-1.1, 0.24], [-0.2, 0.5]].map(([y, w]) => open([[jx - k * w, jy + k * y], [jx, jy + k * (y + 0.08)], [jx + k * w, jy + k * y]])) });
    out.push({ ring: oval(jx, jy - k * 1.52, k * 0.3, k * 0.075), rgb: rgb('#1f3346'), main: true, light: () => -0.3 });
    // Skålen med epler bak
    const [sx, sy, w] = [X(v(0.68, 0.02)), table + m * 0.17, m * 0.25];
    const fruit = (x, y, r, c, n) => {
      out.push({ ring: closed(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TAU; const q = r * (1 - 0.14 * Math.exp(-(((a - 1.5 * Math.PI) / 0.4) ** 2)) + v(0, 0.02)); return [x + Math.cos(a) * q * 1.03, y + Math.sin(a) * q]; })), rgb: rgb(c), main: true, light: ball(x, y, r * 1.1), lines: [open([[x, y - r * 0.8], [x + r * 0.05, y - r * 1.05], [x + r * 0.18, y - r * 1.25]])] });
      if (n) out.push(leaf(x + r * 0.12, y - r * 1.12, r * 0.8, -0.3, 0.24, rgb('#5b7c3a'), v));
    };
    const reds = ['#b83a2b', '#d9a13a', '#a9b04a', '#c4552f'];
    const c = (i) => reds[(i + Math.floor(rng.random() * 4)) % 4];
    fruit(sx - w * 0.48, sy - w * 0.62, w * 0.3, c(0));
    fruit(sx + w * 0.5, sy - w * 0.62, w * 0.3, c(1));
    fruit(sx, sy - w * 0.78, w * 0.33, c(2), true);
    const rim = oval(sx, sy - w * 0.42, w, w * 0.16);
    out.push({ ring: [...rim.slice(0, 25), ...open([[sx - w, sy - w * 0.42], [sx - w * 0.72, sy + w * 0.1], [sx - w * 0.3, sy + w * 0.32], [sx, sy + w * 0.34], [sx + w * 0.3, sy + w * 0.32], [sx + w * 0.72, sy + w * 0.1], [sx + w, sy - w * 0.42]]).slice(1)], rgb: rgb('#c98a54'), main: true, light: ball(sx - w * 0.2, sy, w * 0.9), lines: [-0.05, 0.08].map((t) => open([[sx - w * (0.8 - t), sy + w * (t - 0.05)], [sx, sy + w * (t + 0.1)], [sx + w * (0.8 - t), sy + w * (t - 0.05)]])) });
    fruit(X(0.17), table + m * 0.2, m * 0.075, c(1));
    fruit(X(0.88), table + m * 0.32, m * 0.08, c(3), true);
    return out;
  },

  /** Blomster i en vase */
  flowers(b, { v, rng }) {
    const X = (t) => b.x + t * b.w;
    const Y = (t) => b.y + t * b.h;
    const m = Math.min(b.w, b.h * 0.8);
    const [cx, neck] = [X(0.5), Y(0.62)];
    const out = [
      { ring: poly([[X(0), Y(0)], [X(1), Y(0)], [X(1), Y(0.84)], [X(0), Y(0.84)]]), rgb: rgb('#d9c9a3'), soft: true, light: (x, y) => 0.6 - Math.hypot(x - X(0.35), y - Y(0.3)) / m },
      { ring: poly([[X(0), Y(0.84)], [X(1), Y(0.84)], [X(1), Y(1)], [X(0), Y(1)]]), rgb: rgb('#7d5236'), light: () => 0 },
    ];
    const n = 9;
    const heads = Array.from({ length: n }, (_, i) => {
      const ring = i < 5 ? 1 : i < 8 ? 0.55 : 0.12;
      const a = i < 5 ? -Math.PI * (0.06 + (0.88 * i) / 4) : i < 8 ? -Math.PI * (0.24 + 0.26 * (i - 5)) : -Math.PI / 2;
      return [cx + Math.cos(a) * m * 0.36 * ring + v(0, 0.015) * m, neck - m * 0.24 + Math.sin(a) * m * 0.33 * ring + v(0, 0.015) * m, m * v(0.095, 0.014)];
    });
    for (const [x, y] of heads) {
      const mid = open([[cx, neck + m * 0.06], [(cx + x) / 2 + (x - cx) * 0.12, (neck + y) / 2 - m * 0.02], [x, y]]);
      const off = m * 0.005;
      out.push({ ring: [...mid.map(([p, q]) => [p - off, q]), ...mid.slice().reverse().map(([p, q]) => [p + off, q]), [mid[0][0] - off, mid[0][1]]], rgb: rgb('#4d6b35'), main: true, light: () => 0 });
    }
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI * (0.04 + (0.92 * i) / 8);
      out.push(leaf(cx + Math.cos(a) * m * 0.06, neck - m * 0.03, m * v(0.25, 0.04), a + v(0, 0.1), 0.17, rgb(i % 2 ? '#5b7c3a' : '#3f5f36'), v));
    }
    const colours = [['#b5423a', '#7a1f22'], ['#e3b448', '#8a4f1c'], ['#e8e1cf', '#d39a2f'], ['#7b5a9a', '#e3b448'], ['#d77f8c', '#8c2f3d']];
    const from = Math.floor(rng.random() * 5);
    heads.forEach(([x, y, r], i) => {
      const [petal, eye] = colours[(i * 2 + from) % 5].map(rgb);
      const count = [6, 8, 5, 11, 7][(i + from) % 5];
      const start = rng.range(0, TAU);
      for (const [size, turn] of count > 7 ? [[1.2, 0]] : [[1.2, 0], [0.85, 0.5]]) for (let j = 0; j < count; j++) {
        const a = start + ((j + turn) / count) * TAU + v(0, 0.05);
        const w = Math.min(0.62, 2.7 / count) * r * size;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        const go = ([p, q]) => [x + p * c - q * s, y + p * s + q * c];
        const R = r * size * v(1, 0.05);
        out.push({ ring: closed([[r * 0.12, 0], [R * 0.55, -w * 0.8], [R * 0.95, -w * 0.45], [R * (count > 7 ? 1.02 : 0.93), 0], [R * 0.95, w * 0.45], [R * 0.55, w * 0.8]].map(go)), rgb: petal, main: true, light: (p, q) => Math.hypot(p - x, q - y) / R * 1.4 - 0.9, lines: [[go([R * 0.3, 0]), go([R * 0.72, 0])]] });
      }
      out.push({ ring: oval(x, y, r * 0.27), rgb: eye, main: true, light: ball(x, y, r * 0.3), lines: [oval(x, y, r * 0.13, r * 0.13, 0, 14)] });
    });
    // Vasen
    const k = m * 0.3;
    const prof = [[0.42, 0], [0.34, 0.12], [0.36, 0.24], [0.66, 0.52], [0.7, 0.82], [0.5, 1.14], [0.42, 1.24]];
    const base = Math.min(neck, Y(0.93) - k * 1.24);
    out.push({ ring: [...open(prof.map(([x, y]) => [cx + x * k, base + y * k])), ...open(prof.map(([x, y]) => [cx - x * k, base + y * k]).reverse()), [cx + prof[0][0] * k, base]], rgb: rgb('#3b6f86'), main: true, light: ball(cx, base + k * 0.7, k * 0.75), lines: [[0.45, 0.6], [0.52, 0.66], [0.98, 0.6]].map(([y, w]) => open([[cx - w * k, base + y * k], [cx, base + (y + 0.07) * k], [cx + w * k, base + y * k]])) });
    return out;
  },

  /** Ranker, blomster og stjerner, slik hvelv ble dekorert med kalkfarger */
  vine(b, { v, rng }) {
    const out = [{ ring: poly([[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]]), rgb: rgb('#efe6d2'), soft: true, light: () => 0.2 }];
    const cols = Math.max(1, Math.round((b.w / b.h) * 1.5));
    const w = b.w / cols;
    const [red, green, dark, ochre] = ['#a4452f', '#5d7a55', '#3b3a38', '#c9973f'].map(rgb);
    for (let c = 0; c < cols; c++) {
      const x0 = b.x + (c + 0.5) * w;
      const turns = Math.max(1, Math.round((b.h / w) * 0.62));
      const step = b.h / turns;
      const flip = c % 2 ? -1 : 1;
      const at = (t) => [x0 + flip * Math.sin(t * Math.PI) * w * 0.2, b.y + b.h - t * step * 0.5];
      const stem = Array.from({ length: turns * 40 + 1 }, (_, i) => at(i / 20));
      const thick = w * 0.016;
      const tube = (l, r) => [...l.map((q, i) => side(l, i, r(i / (l.length - 1)))), ...l.map((q, i) => side(l, i, -r(i / (l.length - 1)))).reverse()];
      const side = (l, i, r) => { const [p, q] = [l[Math.max(0, i - 1)], l[Math.min(l.length - 1, i + 1)]]; const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [l[i][0] - ((q[1] - p[1]) / d) * r, l[i][1] + ((q[0] - p[0]) / d) * r]; };
      const add = (ring, colour, lines, light = () => 0) => out.push({ ring: [...ring, ring[0]], rgb: colour, main: true, light, lines });
      for (let j = 0; j < turns * 2; j++) {
        // En krøll ut til hver side, med en blomst i midten
        const s = flip * (j % 2 ? 1 : -1);
        const [px, py] = at(j + 0.02);
        const R = Math.min(w * 0.175, step * 0.27) * v(1, 0.06);
        // Krøllen går ut av stilken i samme retning, og ruller seg inn
        const [cx, cy] = [px + s * (R * 1.2 + w * 0.05), py - step * 0.27];
        const curl = Array.from({ length: 64 }, (_, i) => { const t = i / 63; const a = (s > 0 ? Math.PI : 0) + s * t * 5.7; const r = R * (1.12 - 0.6 * t); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
        const path = open([[px, py], [px + (curl[0][0] - px) * 0.35, (py + curl[0][1]) / 2 + R * 0.12], curl[0], curl[4]], 6).slice(0, 13).concat(curl.slice(1));
        add(tube(path, (t) => thick * (1 - 0.55 * t)), green);
        [7, 17, 27, 37, 47].forEach((i, n) => {
          const [p, q] = [curl[i], curl[i + 1]];
          const a = Math.atan2(q[1] - p[1], q[0] - p[0]);
          out.push(leaf(p[0], p[1], R * v(0.5, 0.05) * (1 - n * 0.09), a + s * -0.85, 0.27, n % 2 ? red : green, v));
        });
        const petals = [5, 6, 8][Math.floor(rng.random() * 3)];
        for (let n = 0; n < petals; n++) {
          const a = (n / petals) * TAU;
          add(oval(cx + Math.cos(a) * R * 0.2, cy + Math.sin(a) * R * 0.2, R * 0.17, R * (petals > 6 ? 0.075 : 0.11), a, 20), j % 3 ? red : ochre);
        }
        add(oval(cx, cy, R * 0.09, R * 0.09, 0, 18), j % 3 ? ochre : red);
        // Stjerner i de tomme feltene
        const [ex, ey] = [x0 + s * w * 0.4, py + step * 0.03];
        const star = Array.from({ length: 12 }, (_, n) => { const r = R * (n % 2 ? 0.055 : 0.15); return [ex + Math.sin((n / 12) * TAU) * r, ey - Math.cos((n / 12) * TAU) * r]; });
        add(star, dark);
        for (const [u, w2] of [[0.42, 0.2], [0.33, -0.12], [0.12, 0.17]]) for (let n = 0; n < 3; n++) add(oval(x0 + s * w * u + Math.sin((n / 3) * TAU) * R * 0.07, py + step * w2 - Math.cos((n / 3) * TAU) * R * 0.07, R * 0.035, R * 0.035, 0, 12), n ? red : ochre);
      }
      add(tube(stem, () => thick * 1.25), green);
    }
    return out;
  },

  /** Fisk og bølger på en vegg */
  sea(b, { v, rng, noise }) {
    const X = (t) => b.x + t * b.w;
    const Y = (t) => b.y + t * b.h;
    const out = [{ ring: poly([[X(0), Y(0)], [X(1), Y(0)], [X(1), Y(1)], [X(0), Y(1)]]), rgb: rgb('#bcd3cc'), soft: true, light: (x, y) => 0.5 * noise.simplex2(x / b.w * 2.2, y / b.h * 5) }];
    const m = Math.min(b.w, b.h);
    // Tang fra bunnen
    for (let i = 0; i < 6; i++) {
      const [x, h] = [X(0.06 + i * 0.176 + v(0, 0.02)), b.h * rng.range(0.16, 0.3)];
      const w = m * 0.016;
      const mid = Array.from({ length: 24 }, (_, j) => [x + Math.sin(j / 3.4 + i) * m * 0.022, Y(1) - (h * j) / 23]);
      out.push({ ring: [...mid.map(([p, q], j) => [p - w * (1 - j / 25), q]), ...mid.map(([p, q], j) => [p + w * (1 - j / 25), q]).reverse(), [mid[0][0] - w, mid[0][1]]], rgb: rgb('#5f7d4c'), main: true, light: (p) => (x - p) / m * 12, lines: [mid] });
    }
    for (let i = 0; i < 5; i++) {
      const [x, r] = [X(0.1 + i * 0.2 + v(0, 0.03)), m * rng.range(0.04, 0.075)];
      out.push({ ring: closed(Array.from({ length: 9 }, (_, j) => [x + Math.cos((j / 9) * TAU) * r * v(1.25, 0.12), Y(0.985) + Math.sin((j / 9) * TAU) * r * v(0.7, 0.08)])), rgb: rgb(i % 2 ? '#a98f6c' : '#8b7a6a'), main: true, light: ball(x, Y(0.98), r) });
    }
    const kinds = [['#c4623c', '#f0dfb8'], ['#2f5f7d', '#e6c46a'], ['#d6a441', '#7c3d2a'], ['#3f7f78', '#efe6cf']];
    const cols = Math.max(1, Math.round(b.w / (m * 0.42)));
    const rows = Math.max(1, Math.round((b.h * 0.74) / (m * 0.235)));
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols + (r % 2 ? 0 : 0); c++) {
      const s = r % 2 ? -1 : 1;
      const k = Math.min(b.w / cols, ((b.h * 0.74) / rows) * 2) * 0.44 * v(0.92, 0.07);
      const [x, y] = [X((c + 0.5 + v(0, 0.05)) / cols), Y(0.05 + (0.74 * (r + 0.5 + v(0, 0.07))) / rows)];
      const tilt = v(0, 0.13);
      const [body, stripe] = kinds[(r * 2 + c + Math.floor(rng.random() * 2)) % 4].map(rgb);
      const go = ([p, q]) => [x + s * (p * Math.cos(tilt) - q * Math.sin(tilt)) * k, y + (p * Math.sin(tilt) + q * Math.cos(tilt)) * k];
      const deep = v(0.36, 0.05);
      const line = (...pts) => open(pts.map(go), 5);
      const add = (pts, colour, lines = [], light = () => 0) => out.push({ ring: closed(pts.map(go), 6), rgb: colour, main: true, light, lines });
      add([[-0.62, 0], [-0.98, -0.34], [-0.86, 0], [-0.98, 0.34]], stripe, [-0.2, 0, 0.2].map((t) => line([-0.7, t * 0.4], [-0.9, t * 1.1])));
      add([[0.1, -deep * 0.8], [-0.1, -deep * 1.5], [-0.38, -deep * 1.15], [-0.4, -deep * 0.5]], stripe, [-0.05, -0.17, -0.29].map((t) => line([t, -deep * 0.8], [t - 0.06, -deep * 1.25])));
      add([[0.1, deep * 0.8], [-0.04, deep * 1.35], [-0.2, deep * 0.75]], stripe);
      const eye = go([0.66, -deep * 0.22]);
      const scales = [];
      for (let i = 0; i < 5; i++) for (let j = -2; j <= 2; j++) {
        const p = 0.24 - i * 0.17 - (j % 2 ? 0.085 : 0);
        const q = j * deep * 0.3;
        if (Math.abs(q) < deep * 0.92 * Math.sqrt(Math.max(0, 1 - (p / 0.8) ** 2)) - 0.03) scales.push(line([p, q - deep * 0.15], [p - 0.07, q], [p, q + deep * 0.15]));
      }
      add([[0.95, 0.02], [0.7, -deep * 0.72], [0.2, -deep], [-0.3, -deep * 0.72], [-0.68, -deep * 0.2], [-0.68, deep * 0.2], [-0.3, deep * 0.72], [0.2, deep], [0.7, deep * 0.72]], body, [line([0.42, -deep * 0.78], [0.33, 0], [0.42, deep * 0.78]), line([0.93, 0.05], [0.8, 0.08], [0.74, 0.04]), ...scales], (p, q) => (y - q) / (k * deep) * 0.9);
      out.push({ ring: oval(...eye, k * 0.075, k * 0.075, 0, 22), rgb: rgb('#f4efe2'), main: true, light: () => 0.2 }, { ring: oval(...eye, k * 0.035, k * 0.035, 0, 14), rgb: rgb('#22262b'), main: true, light: () => 0 });
    }
    return out;
  },

  /** Et tre med fugler, likt på begge sider */
  tree(b, { v, rng }) {
    const X = (t) => b.x + b.w / 2 + t * m;
    const m = Math.min(b.w, b.h * 0.78);
    const Y = (t) => b.y + b.h - (b.h - m * 1.26) / 2 - (1 - t) * m * 1.26;
    const out = [{ ring: poly([[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]]), rgb: rgb('#e8dcc0'), soft: true, light: () => 0.1 }];
    const [red, blue, green, ochre, dark, cream] = ['#a63d2f', '#3c5f7e', '#55713f', '#cf9b3c', '#5a3b25', '#f4ecd8'].map(rgb);
    const both = (f) => [-1, 1].forEach(f);
    out.push({ ring: poly([[b.x, Y(0.93)], [b.x + b.w, Y(0.93)], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]]), rgb: green, light: () => -0.1 });
    const branch = (pts, w0, w1) => {
      const l = open(pts.map(([x, y]) => [X(x), Y(y)]), 8);
      const at = (i, s) => { const [p, q] = [l[Math.max(0, i - 1)], l[Math.min(l.length - 1, i + 1)]]; const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; const r = (w0 + ((w1 - w0) * i) / l.length) * m * s; return [l[i][0] - ((q[1] - p[1]) / d) * r, l[i][1] + ((q[0] - p[0]) / d) * r]; };
      const ring = [...l.map((_, i) => at(i, 1)), ...l.map((_, i) => at(i, -1)).reverse()];
      out.push({ ring: [...ring, ring[0]], rgb: dark, main: true, light: () => 0 });
      return l;
    };
    const wild = [v(0, 0.02), v(0, 0.02), v(0, 0.02)];
    const arms = [];
    both((s) => {
      arms.push([s, branch([[0, 0.62], [s * 0.16, 0.6 + wild[0]], [s * 0.34, 0.68], [s * 0.42, 0.6], [s * 0.36, 0.55]], 0.016, 0.006)]);
      arms.push([s, branch([[0, 0.45], [s * 0.14, 0.4 + wild[1]], [s * 0.32, 0.44], [s * 0.42, 0.34], [s * 0.34, 0.29]], 0.014, 0.005)]);
      arms.push([s, branch([[0, 0.28], [s * 0.1, 0.22 + wild[2]], [s * 0.2, 0.22], [s * 0.26, 0.14], [s * 0.2, 0.1]], 0.012, 0.005)]);
    });
    branch([[0, 0.95], [0.012, 0.7], [-0.008, 0.4], [0, 0.12]], 0.04, 0.012);
    const sizes = Array.from({ length: 6 }, () => v(1, 0.1));
    for (const [s, l] of arms) [6, 11, 16, 21, 26, 30].forEach((i, n) => {
      if (i + 1 >= l.length) return;
      const a = Math.atan2(l[i + 1][1] - l[i][1], l[i + 1][0] - l[i][0]);
      out.push(leaf(l[i][0], l[i][1], m * 0.075 * sizes[n], a + (n % 2 ? 1 : -1) * 0.95, 0.27, n % 2 ? green : ochre, () => 0));
    });
    const flower = (x, y, r, c) => {
      for (let i = 0; i < 8; i++) out.push({ ring: oval(x + Math.cos((i / 8) * TAU) * r * 0.62, y + Math.sin((i / 8) * TAU) * r * 0.62, r * 0.4, r * 0.24, (i / 8) * TAU, 20), rgb: c, main: true, light: () => 0 });
      out.push({ ring: oval(x, y, r * 0.3, r * 0.3, 0, 20), rgb: ochre, main: true, light: () => 0.1 });
    };
    for (const [, l] of arms) flower(...l.at(-1), m * 0.05, rng.random() < 2 ? red : red);
    flower(X(0), Y(0.09), m * 0.085, red);
    // Fuglene vender mot stammen
    both((s) => {
      for (const [bx, by, k, c, w] of [[0.24, 0.55, 0.13, blue, red], [0.25, 0.34, 0.11, red, blue]]) {
        const go = ([p, q]) => [X(s * (bx - p * k)), Y(by) + q * k * m];
        const add = (pts, colour, lines = []) => out.push({ ring: closed(pts.map(go), 6), rgb: colour, main: true, light: () => 0, lines: lines.map((l) => open(l.map(go), 5)) });
        add([[-0.45, 0.08], [-1.05, 0.42], [-1.12, 0.22], [-0.95, 0.1], [-1.08, -0.02], [-0.5, -0.12]], w, [[[-0.55, 0.05], [-0.98, 0.26]], [[-0.55, -0.03], [-0.92, 0.05]]]);
        add([[0.98, -0.52], [0.72, -0.62], [0.74, -0.46]], ochre);
        add([[0.8, -0.55], [0.6, -0.74], [0.38, -0.6], [0.2, -0.28], [-0.2, -0.2], [-0.6, 0], [-0.4, 0.22], [0.05, 0.34], [0.46, 0.18], [0.66, -0.18]], c, [[[0.3, 0.2], [0.42, 0.05], [0.46, -0.12]]]);
        add([[0.2, -0.16], [-0.1, -0.14], [-0.62, 0.08], [-0.16, 0.16], [0.16, 0.08]], cream, [[[0.02, -0.06], [-0.4, 0.05]], [[0.04, 0.04], [-0.3, 0.09]]]);
        out.push({ ring: oval(...go([0.58, -0.54]), k * m * 0.06, k * m * 0.06, 0, 16), rgb: cream, main: true, light: () => 0 });
      }
    });
    return out;
  },

  /** Rene former: sirkler, bånd og felt */
  shapes(b, { v, rng }) {
    const colours = ['#c0392b', '#2c5d8a', '#e0b33c', '#2f2f33', '#4e8a77', '#e7ddc6', '#d8773a'].map(rgb);
    const pick = () => colours[Math.floor(rng.random() * colours.length)];
    const out = [];
    const cut = (x, y, w, h, depth) => {
      if (depth === 0 || (depth < 3 && rng.random() < 0.18) || Math.min(w, h) < 16) return out.push({ ring: poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]), rgb: pick(), light: (p, q) => ((x + w / 2 - p) / w + (y + h / 2 - q) / h) * 0.5 });
      const t = 0.5 + v(0, 0.17);
      if (w > h) { cut(x, y, w * t, h, depth - 1); cut(x + w * t, y, w * (1 - t), h, depth - 1); } else { cut(x, y, w, h * t, depth - 1); cut(x, y + h * t, w, h * (1 - t), depth - 1); }
    };
    cut(b.x, b.y, b.w, b.h, 4);
    const m = Math.min(b.w, b.h);
    for (let i = 0; i < 7; i++) {
      const [x, y, r] = [b.x + rng.range(0.14, 0.86) * b.w, b.y + rng.range(0.12, 0.88) * b.h, m * rng.range(0.06, 0.2)];
      const a = rng.range(0, TAU);
      const kind = Math.floor(rng.random() * 3);
      const ring = kind === 0 ? oval(x, y, r) : kind === 1 ? [...oval(x, y, r).slice(0, 25).map(([p, q]) => [x + (p - x) * Math.cos(a) - (q - y) * Math.sin(a), y + (p - x) * Math.sin(a) + (q - y) * Math.cos(a)]), [x + r * Math.cos(a), y + r * Math.sin(a)]] : poly([0, 1, 2].map((k) => [x + Math.cos(a + (k * TAU) / 3) * r * 1.2, y + Math.sin(a + (k * TAU) / 3) * r * 1.2]));
      out.push({ ring, rgb: pick(), main: true, light: ball(x, y, r) });
      if (kind === 0) out.push({ ring: oval(x, y, r * 0.55), rgb: pick(), main: true, light: ball(x, y, r) });
    }
    return out;
  },
};

export const bounds = (r) => r.reduce((m, [x, y]) => [Math.min(m[0], x), Math.min(m[1], y), Math.max(m[2], x), Math.max(m[3], y)], [Infinity, Infinity, -Infinity, -Infinity]);

/** Maler flatene i et rutenett. res: rutestørrelsen (mm). depth: hvor mye lys og skygge som er med. top: rutene som hører til motivet. */
export function rasterScene(shapes, b, res, depth) {
  const [W, H] = [Math.ceil(b.w / res) + 1, Math.ceil(b.h / res) + 1];
  const [R, G, B] = [0, 1, 2].map(() => new Float32Array(W * H).fill(1));
  const top = new Uint8Array(W * H);
  for (const s of shapes) {
    const [x0, y0, x1, y1] = bounds(s.ring);
    for (let j = Math.max(0, Math.floor((y0 - b.y) / res)); j <= Math.min(H - 1, Math.ceil((y1 - b.y) / res)); j++) {
      const y = b.y + (j + 0.5) * res;
      const xs = [];
      for (let i = 1; i < s.ring.length; i++) {
        const [q, r] = [s.ring[i - 1], s.ring[i]];
        if ((q[1] <= y) !== (r[1] <= y)) xs.push(q[0] + ((y - q[1]) / (r[1] - q[1])) * (r[0] - q[0]));
      }
      xs.sort((q, r) => q - r);
      for (let e = 0; e + 1 < xs.length; e += 2) for (let i = Math.max(0, Math.ceil((xs[e] - b.x) / res - 0.5)); i <= Math.min(W - 1, Math.floor((xs[e + 1] - b.x) / res - 0.5)); i++) {
        const o = j * W + i;
        const l = depth ? depth * Math.max(-1.1, Math.min(1.1, s.light(b.x + (i + 0.5) * res, y))) : 0;
        const go = (c) => (l > 0 ? c + (1 - c) * l * 1.4 : c * (1 + l * 1.7));
        [R[o], G[o], B[o]] = s.rgb.map(go);
        top[o] = s.main ? 1 : 0;
      }
    }
  }
  return { W, H, R, G, B, top };
}
