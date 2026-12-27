// core/textDemo.js
// Testbilder til «Tekst fra bilde», regnet ut av programmet: skjermbilde fra nett, skjev bokside med to spalter, slitt
// gotisk trykk og håndskrift i ujevnt lys. Tekstene er skrevet til dette, og bokstavene kommer fra core/strokeFont.js.
// DOM-fri: gir { data, width, height }.

import { createNoise } from './noise.js';
import { textPolylines, textWidth } from './strokeFont.js';

export const TEXT_DEMOS = { web: 'Testbilde av tekst fra en nettside', book: 'Testbilde av en skjev bokside med to spalter', gothic: 'Testbilde av slitt gotisk trykk', script: 'Testbilde av håndskrift i ujevnt lys' };

const STORY = 'Havet lå stille den morgenen. Måkene seilte lavt over skjæret, og tangen duvet i det grønne vannet. På stranden lå skjell og stein i lange rader, slik bølgene hadde lagt dem. En krabbe gikk sidelengs mellom røttene. Lenger inne sto furuene tett, med kongler i mosen under seg. Der luktet det av kvae og regn. Ingen skyndte seg. Lyset flyttet seg langsomt fra stamme til stamme, og skyggene ble korte og så lange igjen.';

/** Dekning 0–1 for streker tegnet med en flat penn: wide × thin piksler, holdt i vinkelen a. */
function pen(cover, W, H, polylines, wide, thin, a = 0, warp = (q) => q) {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const [rx, ry] = [wide / 2, thin / 2];
  const reach = Math.ceil(Math.max(rx, ry) + 1.5);
  const dab = (x, y) => {
    for (let j = Math.max(0, Math.floor(y - reach)); j <= Math.min(H - 1, y + reach); j++) for (let i = Math.max(0, Math.floor(x - reach)); i <= Math.min(W - 1, x + reach); i++) {
      const [dx, dy] = [i + 0.5 - x, j + 0.5 - y];
      const [u, v] = [Math.abs(dx * c + dy * s) - rx, Math.abs(-dx * s + dy * c) - ry];
      const d = u > 0 && v > 0 ? Math.hypot(u, v) : Math.max(u, v);
      cover[j * W + i] = Math.max(cover[j * W + i], Math.min(1, Math.max(0, 0.5 - d)));
    }
  };
  for (const pl of polylines) for (let i = 1; i < pl.length; i++) {
    const [p, q] = [warp(pl[i - 1]), warp(pl[i])];
    const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.6));
    for (let k = 0; k <= n; k++) dab(p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n);
  }
}

/** Teksten brutt i linjer med rett venstre og høyre kant. */
function column(text, x, y, width, size, lead, rows, style) {
  const wide = (s) => textWidth(s, size, { keepCase: true, style });
  const words = text.split(' ');
  const out = [];
  for (let r = 0, i = 0; r < rows && i < words.length; r++) {
    const line = [];
    while (i < words.length && wide([...line, words[i]].join(' ')) <= width) line.push(words[i++]);
    if (!line.length) line.push(words[i++]);
    const sum = line.reduce((n, w) => n + wide(w), 0);
    const gap = i < words.length && line.length > 1 ? (width - sum) / (line.length - 1) : size * 0.45;
    let at = x;
    for (const w of line) {
      out.push(...textPolylines(w, at, y + r * lead, size, { keepCase: true, style }));
      at += wide(w) + gap;
    }
  }
  return out;
}

export function textDemo(kind = 'web') {
  const [W, H] = kind === 'web' ? [1000, 640] : kind === 'book' ? [1300, 940] : kind === 'gothic' ? [1000, 760] : [1100, 700];
  const noise = createNoise(41);
  const cover = new Float32Array(W * H);
  const mix = (a, b, t) => a + (b - a) * t;
  let paper = () => [250, 250, 250];
  let ink = [28, 30, 34];
  let strength = () => 1;
  const opts = { keepCase: true };
  if (kind === 'web') {
    pen(cover, W, H, textPolylines('Stille hav', 70, 170, 96, { ...opts, letterSpacing: 6 }), 13, 6, 0);
    pen(cover, W, H, column(STORY, 70, 270, 860, 30, 58, 6, 'simplex'), 4.4, 2.6, 0);
  } else if (kind === 'book') {
    // Siden er dreid litt, og linjene bøyer seg ned mot ryggen i midten
    const a = -0.035;
    const bend = ([x, y]) => {
      const mid = Math.abs(x - W / 2) / (W / 2);
      const [u, v] = [x - W / 2, y - H / 2 + 26 * Math.exp(-((mid / 0.16) ** 2))];
      return [W / 2 + u * Math.cos(a) - v * Math.sin(a), H / 2 + u * Math.sin(a) + v * Math.cos(a)];
    };
    const half = STORY.indexOf('Lenger');
    pen(cover, W, H, column(STORY.slice(0, half).trim(), 110, 190, 440, 25, 50, 13, 'simplex'), 4.2, 2.4, 0.3, bend);
    pen(cover, W, H, column(STORY.slice(half), 750, 190, 440, 25, 50, 13, 'simplex'), 4.2, 2.4, 0.3, bend);
    paper = (x, y) => {
      const spine = Math.exp(-(((x - W / 2) / 60) ** 2));
      const light = 1 - 0.62 * spine - 0.16 * (y / H) - 0.1 * (x / W) + 0.02 * noise.simplex2(x / 90, y / 90);
      const edge = y > H - 34 + 6 * noise.simplex2(x / 200, 1) ? 0.25 : 1; // mørkt bord under boka
      return [236 * light * edge, 222 * light * edge, 190 * light * edge];
    };
    ink = [58, 44, 34];
  } else if (kind === 'gothic') {
    const g = { ...opts, style: 'broadnib' };
    pen(cover, W, H, textPolylines('Regn og sol', W / 2, 200, 100, { ...g, align: 'center', letterSpacing: 4 }), 17, 4, -0.72);
    pen(cover, W, H, column('Etter regn kommer sol, og etter sol kommer regn igjen. Slik går dagene, og slik går årene med dem.', 90, 350, 820, 52, 92, 4, 'broadnib'), 9, 2.2, -0.72);
    // Slitt trykk: fargen mangler flekkvis, og tynne streker er brutt
    strength = (x, y) => Math.max(0.12, Math.min(1, 1.05 + 0.7 * noise.simplex2(x / 13, y / 13) + 0.45 * noise.simplex2(x / 45, y / 45 + 9)));
    paper = (x, y) => {
      const l = 1 + 0.035 * noise.simplex2(x / 7, y / 7) + 0.05 * noise.simplex2(x / 120, y / 120);
      return [226 * l, 206 * l, 166 * l];
    };
    ink = [46, 30, 22];
  } else {
    const s = { ...opts, style: 'script' };
    const wave = ([x, y]) => [x + 3 * noise.simplex2(x / 60, y / 60), y + 5 * noise.simplex2(x / 90, y / 200 + 5)];
    pen(cover, W, H, textPolylines('Kjære deg', 110, 200, 104, { ...s, letterSpacing: 2 }), 9, 2.4, -0.7, wave);
    pen(cover, W, H, column('Takk for skjellene du sendte. De ligger i vinduet nå, og om kvelden skinner de som måner.', 110, 330, 860, 54, 96, 4, 'script'), 6, 1.8, -0.7, wave);
    strength = (x) => 0.72 + 0.28 * Math.sin(x / 47) * Math.cos(x / 19);
    paper = (x, y) => {
      const l = mix(1.02, 0.42, Math.min(1, Math.hypot(x / W, y / H) / 1.35)) + 0.012 * noise.simplex2(x / 5, y / 5);
      return [246 * l, 240 * l, 228 * l];
    };
    ink = [40, 48, 92];
  }
  const data = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    const base = paper(x, y);
    const dim = base[0] / 246; // blekket ligger i det samme lyset som papiret
    const k = cover[i] * strength(x, y);
    for (let c = 0; c < 3; c++) data[i * 4 + c] = mix(base[c], ink[c] * Math.max(0.3, Math.min(1, dim)), k);
    data[i * 4 + 3] = 255;
  }
  // Skitt og støv på papiret
  if (kind !== 'web') for (let n = 0; n < 70; n++) {
    const [x, y] = [Math.floor((0.5 + 0.5 * noise.simplex2(n * 3.7, 1)) * W), Math.floor((0.5 + 0.5 * noise.simplex2(n * 5.1, 8)) * H)];
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1]]) {
      const i = (Math.min(H - 1, y + dy) * W + Math.min(W - 1, x + dx)) * 4;
      for (let c = 0; c < 3; c++) data[i + c] *= 0.55;
    }
  }
  return { data, width: W, height: H };
}
