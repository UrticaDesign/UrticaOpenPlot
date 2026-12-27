// core/haeckelForams.js
// Tre foraminiferer (poredyr) fra tavle 2, «Thalamophora», i Ernst Haeckels «Kunstformen der Natur» (1904), tegnet
// på nytt som rene streker. Formene er regnet ut etter figurene og Haeckels egen tekst til tavlen: antall kamre,
// ribber og pigger kan derfor endres. Ingen bildedata fra plansjen følger med; målene er lest av skannet hos
// Biodiversity Heritage Library, https://www.biodiversitylibrary.org/page/33543284 (merket «Public domain»).
// Litografiene til boken ble laget av Adolf Giltsch etter Haeckels tegninger.

import { keepWhere } from './blochFish.js';

const ss = (t) => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};
const ellipse = (cx, cy, rx, ry, n = 36, from = 0, to = 2 * Math.PI) => Array.from({ length: n + 1 }, (_, i) => {
  const a = from + ((to - from) * i) / n;
  return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
});
/** Vinklene til ribbene som vender mot oss, fra venstre kant til høyre kant. */
const facing = (ribs) => {
  const n = Math.max(2, Math.round(ribs / 2));
  return Array.from({ length: n + 1 }, (_, j) => -Math.PI / 2 + (j * Math.PI) / n);
};
const empty = () => ({ main: [], ribs: [], spines: [], fine: [] });

/**
 * Fig. 1, Nodosaria spinicosta: kamre på rett rad, hvert med ribber som ender i en tagget kant over det neste.
 * Heter i dag Amphicoryna spinicosta. Haeckel: skallet er 1 mm langt, har seks kamre, og 16 ribber stråler ut fra munningen.
 */
export function nodosaria({ chambers = 6, ribs = 16, level = 2 } = {}) {
  const out = empty();
  const n = Math.max(2, Math.round(chambers));
  const angles = facing(ribs);
  const meridian = (hw, y0, h, th, t0, t1, steps = 28) => Array.from({ length: steps + 1 }, (_, i) => {
    const t = t0 + ((t1 - t0) * i) / steps;
    return [hw(t) * Math.sin(th), y0 + h * t];
  });
  const draw = (hw, y0, h, t1, skirt) => {
    angles.forEach((th, j) => {
      const edge = j === 0 || j === angles.length - 1;
      if (edge) out.main.push(meridian(hw, y0, h, th, 0, t1));
      else if (level >= 2) out.ribs.push(meridian(hw, y0, h, th, 0.02, t1));
      if (level >= 3 && !edge) out.fine.push(meridian(hw, y0, h, th + 0.07, 0.12, Math.min(0.9, t1)));
      // Kanten mellom to ribber buer seg opp, så skjørtet blir tagget
      if (skirt && j > 0) out.main.push(Array.from({ length: 9 }, (_, i) => {
        const u = i / 8;
        const a = angles[j - 1] + (th - angles[j - 1]) * u;
        return [hw(1 - 0.08 * Math.sin(Math.PI * u)) * Math.sin(a) * (1 - 0.02 * Math.sin(Math.PI * u)), y0 + h * (t1 - 0.085 * Math.sin(Math.PI * u))];
      }));
    });
  };
  const bell = (W, top, tm) => (t) => W * ((top + (1 - top) * Math.sin((Math.PI / 2) * Math.min(1, t / tm)) ** 0.8) * (1 - 0.2 * ss((t - tm) / (0.88 - tm))) + 0.1 * ss((t - 0.88) / 0.14));

  // Halsen med krage og munning
  const neck = 22;
  out.main.push([[-neck, 0], [-neck * 0.85, -45], [-neck * 1.05, -80], [-neck * 1.8, -104]], [[neck, 0], [neck * 0.85, -45], [neck * 1.05, -80], [neck * 1.8, -104]]);
  out.main.push(ellipse(0, -104, neck * 1.8, 11), ellipse(0, -52, neck * 1.25, 7, 18, 0, Math.PI), ellipse(0, -4, neck * 1.3, 6, 18, 0, Math.PI));
  if (level >= 2) out.ribs.push(ellipse(0, -104, neck * 1.15, 6));

  let y = 0;
  for (let k = 0; k < n - 1; k++) {
    const W = k === 0 ? 225 : n > 3 ? 165 - ((165 - 90) * (k - 1)) / (n - 3) : 150;
    const h = k === 0 ? 470 : W * 1.45;
    draw(bell(W, k === 0 ? neck / W : 0.78, k === 0 ? 0.5 : 0.4), y, h, 1.05, true);
    y += h * 1.05;
  }
  // Det eldste kammeret nederst er en dråpe som ender i en pigg
  const [W, h] = [n > 2 ? 78 : 120, n > 2 ? 215 : 300];
  draw((t) => W * (t < 0.32 ? 0.72 + 0.28 * Math.sin((Math.PI / 2) * (t / 0.32)) : Math.max(0, 1 - (t - 0.32) / 0.68) ** 1.25), y, h, 1, false);
  out.spines.push([[0, y + h * 0.97], [0, y + h * 1.12]]);
  return out;
}

/**
 * Fig. 18, Lagena interrupta: ett kammer formet som en flaske. Haeckel: halsen har en spiralkant, og 16 taggete
 * ribber stråler ned fra den, åtte lange og åtte kortere annenhver gang.
 */
export function lagena({ ribs = 16, teeth = true, level = 2 } = {}) {
  const out = empty();
  const Wb = 250;
  const H = 640;
  const nw = 30;
  const hw = (t) => nw * (1 - t) ** 3 + (Wb - nw * (1 - 0.574) ** 3) * Math.sin(Math.PI * Math.max(0, Math.min(1, t)) ** 1.25) ** 0.75;
  const angles = facing(ribs);
  const rib = (th, t0, t1, toothed) => {
    const count = Math.round((t1 - t0) * 46);
    const line = [];
    const lean = Math.sin(th);
    const amp = 13 * (0.3 + 0.7 * Math.abs(lean)) * (lean < -0.01 ? -1 : 1);
    for (let i = 0; i <= count; i++) {
      const t = t0 + ((t1 - t0) * i) / count;
      line.push([hw(t) * lean, H * t]);
      if (toothed && i < count) {
        const tt = t + ((t1 - t0) / count) * 0.72;
        const fade = Math.sin(Math.PI * Math.min(1, (i + 1) / count)) ** 0.4;
        line.push([hw(tt) * lean + amp * fade, H * tt]);
      }
    }
    return line;
  };
  angles.forEach((th, j) => {
    const edge = j === 0 || j === angles.length - 1;
    if (edge) out.main.push(rib(th, 0, 1, teeth && level >= 2));
    else if (level >= 2) out.ribs.push(j % 2 === 0 ? rib(th, 0.03, 0.97, teeth) : rib(th, 0.2, 0.9, teeth));
  });
  // Halsen: to sider, munningen og spiralkanten som fem skrå vindinger
  const top = -Wb * 1.1;
  const turns = 5;
  const pitch = (-top - 40) / turns;
  out.main.push([[-nw, 0], [-nw * 0.8, top + 30], [-nw * 1.7, top]], [[nw, 0], [nw * 0.8, top + 30], [nw * 1.7, top]], ellipse(0, top, nw * 1.7, 10));
  if (level >= 2) {
    out.ribs.push(ellipse(0, top, nw * 1.1, 6));
    for (let i = 0; i < turns; i++) {
      const y0 = top + 34 + i * pitch;
      const swing = (dy) => Array.from({ length: 11 }, (_, k) => {
        const u = k / 10;
        return [-nw * 1.25 * Math.cos(Math.PI * u), y0 + dy + pitch * 0.55 * u + 5 * Math.sin(Math.PI * u)];
      });
      out.ribs.push(swing(0));
      if (level >= 3) out.fine.push(swing(pitch * 0.3));
    }
  }
  return out;
}

/** Punkter jevnt fordelt på en kule (Fibonacci-gitter). */
const onSphere = (count) => Array.from({ length: count }, (_, i) => {
  const z = 1 - (2 * (i + 0.5)) / count;
  const r = Math.sqrt(1 - z * z);
  const a = i * 2.399963229728653;
  return [r * Math.cos(a), r * Math.sin(a), z];
});
// De eldre kamrene ligger bak det yngste og største, slik figuren viser dem: [x, y, radius], i enheter av det største
const BEHIND = [[-0.56, -0.98, 0.72], [0.62, -1.03, 0.72], [-1.2, -0.12, 0.46], [1.24, -0.05, 0.42]];

/**
 * Fig. 10, Globigerina bulloides: få kuleformede kamre, det siste mye større enn de andre. Haeckel: overflaten er
 * som en bikake, og fra den stråler tusenvis av lange, tynne kalknåler som holder dyret svevende.
 */
export function globigerina({ chambers = 3, pores = 70, spines = 220, spineLen = 1.5, level = 2 } = {}) {
  const out = empty();
  const R = 235;
  const balls = [[0, 0, R], ...BEHIND.slice(0, Math.max(0, Math.round(chambers) - 1)).map(([x, y, r]) => [x * R, y * R, r * R])];
  const total = balls.reduce((m, b) => m + b[2], 0);
  balls.forEach(([cx, cy, r], bi) => {
    const nearer = balls.slice(0, bi);
    const free = (x, y) => nearer.every(([ox, oy, or]) => Math.hypot(x - ox, y - oy) > or + 1.5);
    out.main.push(...keepWhere(ellipse(cx, cy, r, r, 96), free));
    if (level >= 2) {
      const n = Math.round(pores * (r / R) ** 2) * 2;
      const pr = (r * 1.25) / Math.sqrt(n);
      for (const [nx, ny, nz] of onSphere(n)) {
        if (nz < 0.22) continue;
        const [px, py] = [cx + nx * r, cy + ny * r];
        const turn = Math.atan2(ny, nx);
        const ring = (size) => ellipse(0, 0, size * nz, size, 14).map(([u, v]) => [px + u * Math.cos(turn) - v * Math.sin(turn), py + u * Math.sin(turn) + v * Math.cos(turn)]);
        if (!ring(pr).every(([x, y]) => free(x, y))) continue;
        out.ribs.push(ring(pr));
        if (level >= 3) out.fine.push(ring(pr * 0.4));
      }
    }
    const count = Math.round((spines * r) / total / 0.62);
    const far = r + R * spineLen;
    for (const [nx, ny, nz] of onSphere(count)) {
      const flat = Math.hypot(nx, ny);
      if (flat < 0.6 || nz > 0.35) continue;
      const t0 = nz >= 0 ? r : r / flat;
      const line = Array.from({ length: 25 }, (_, i) => {
        const t = t0 + ((far - t0) * i) / 24;
        return [cx + nx * t, cy + ny * t];
      });
      out.spines.push(...keepWhere(line, (x, y) => balls.every(([ox, oy, or], oi) => oi === bi || Math.hypot(x - ox, y - oy) > or + 1.5) && (nz >= 0 || Math.hypot(x - cx, y - cy) > r + 1)));
    }
  });
  return out;
}

export const FORAMS = { nodosaria, globigerina, lagena };
