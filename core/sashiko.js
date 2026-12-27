// core/sashiko.js
// Sashikomønstre: japansk broderi med forsting (lys tråd på mørkt stoff, tradisjonelt indigo). Mønstrene
// er tradisjonelle. Tegningene her er regnet ut fra bunnen av, ikke tatt etter noen bestemt modell. DOM-fri.
//
// Hvert mønster er et nett av strek fra knutepunkt til knutepunkt. Stingene fordeles jevnt på hver
// strek, med luft i begge ender, så stingene aldri krysser hverandre der strekene møtes.

import { joinPolylines } from './optimizer.js';

const TAU = Math.PI * 2;

export const SASHIKO = ['asanoha', 'shippo', 'kikko', 'hishi', 'juji', 'masu', 'amime', 'tatewaku', 'yamagata', 'komezashi', 'hitomezashi'];
export const SASHIKO_LABELS = {
  asanoha: 'Sashiko: asanoha (hampeblad)',
  shippo: 'Sashiko: shippō (sirkler i hverandre)',
  kikko: 'Sashiko: kikkō (skilpaddeskall)',
  hishi: 'Sashiko: hishi (ruter)',
  juji: 'Sashiko: jūji (kors)',
  masu: 'Sashiko: masu (firkanter i hverandre)',
  amime: 'Sashiko: amime (fiskegarn)',
  tatewaku: 'Sashiko: tatewaku (stigende damp)',
  yamagata: 'Sashiko: yamagata (fjell)',
  komezashi: 'Sashiko: komezashi (riskorn)',
  hitomezashi: 'Sashiko: hitomezashi (tilfeldig rutemønster)',
};
export const isSashiko = (k) => Object.hasOwn(SASHIKO_LABELS, k);

/** Stinglengde og luft (mm) når brukeren ikke har valgt noe: følger mønsterstørrelsen. */
export const autoStitch = (sizeMm) => Math.max(0.7, Math.min(3, sizeMm * 0.22));

/** Lengden på en polylinje. */
const lengthOf = (pl) => {
  let s = 0;
  for (let i = 1; i < pl.length; i++) s += Math.hypot(pl[i][0] - pl[i - 1][0], pl[i][1] - pl[i - 1][1]);
  return s;
};

/** Deler en strek i hele sting med lik lengde, og halv luft i hver ende. stitchMm 0: hele streken. */
export function stitchLine(pl, stitchMm, gapMm = stitchMm * 0.5, out = []) {
  if (!(stitchMm > 0)) {
    out.push(pl);
    return out;
  }
  const L = lengthOf(pl);
  if (!(L > 0)) return out;
  const gap = Math.max(0.1, gapMm);
  const n = Math.max(1, Math.round(L / (stitchMm + gap)));
  const step = L / n;
  const on = (step * stitchMm) / (stitchMm + gap);
  let from = (step - on) / 2, k = 0, s = 0, cur = null;
  for (let i = 1; i < pl.length; i++) {
    const a = pl[i - 1], b = pl[i];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!(d > 0)) continue;
    const at = (q) => [a[0] + ((b[0] - a[0]) * (q - s)) / d, a[1] + ((b[1] - a[1]) * (q - s)) / d];
    while (k < n) {
      if (!cur) {
        if (from > s + d) break;
        cur = [at(Math.max(s, from))];
      }
      if (from + on > s + d) {
        cur.push([b[0], b[1]]);
        break;
      }
      cur.push(at(from + on));
      out.push(cur);
      cur = null;
      k++;
      from += step;
    }
    s += d;
  }
  if (cur?.length > 1) out.push(cur);
  return out;
}

const arc = (cx, cy, r, a0, a1) => {
  const n = Math.max(4, Math.ceil((Math.abs(a1 - a0) * r) / 0.5));
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
};

/**
 * Strekene i mønsteret over [-w, w] × [-h, h], fra knutepunkt til knutepunkt. S = mønsterstørrelsen (mm).
 * free: streker som er sting i seg selv, og ikke skal deles.
 */
function strokes(kind, w, h, S, rand) {
  const out = [], free = [];
  const range = (r, d) => { const n = Math.ceil(r / d) + 1; return [-n, n]; };
  const grid = (dx, dy, fn) => {
    const [i0, i1] = range(w, dx), [j0, j1] = range(h, dy);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) fn(i, j);
  };
  switch (kind) {
    case 'asanoha': {
      // Trekantnett der midten i hver trekant er bundet til hjørnene
      const hy = (S * Math.sqrt(3)) / 2;
      grid(S, hy, (i, j) => {
        const ox = j % 2 ? S / 2 : 0;
        const a = [i * S + ox, j * hy], b = [a[0] + S, a[1]], c = [a[0] + S / 2, a[1] + hy], d = [a[0] - S / 2, a[1] + hy];
        out.push([a, b], [a, c], [a, d]);
        for (const [m, ps] of [[[a[0] + S / 2, a[1] + hy / 3], [a, b, c]], [[a[0], a[1] + (hy * 2) / 3], [a, c, d]]]) for (const p of ps) out.push([m, p]);
      });
      break;
    }
    case 'shippo': {
      // Sirkler med midten på et rutenett, så hver sirkel skjærer fire naboer
      const r = S / Math.SQRT2;
      grid(S, S, (i, j) => { for (let q = 0; q < 4; q++) out.push(arc(i * S, j * S, r, ((q * 2 + 1) * TAU) / 8, ((q * 2 + 3) * TAU) / 8)); });
      break;
    }
    case 'kikko': {
      // Sekskanter med en mindre inni
      const r = S / Math.sqrt(3), dy = r * 1.5;
      const P = (x, y, q, k) => [x + r * q * Math.sin((k * TAU) / 6), y - r * q * Math.cos((k * TAU) / 6)];
      grid(S, dy, (i, j) => {
        const x = i * S + (j % 2 ? S / 2 : 0), y = j * dy;
        for (let k = 0; k < 3; k++) out.push([P(x, y, 1, k), P(x, y, 1, k + 1)]);
        for (let k = 0; k < 6; k++) out.push([P(x, y, 0.58, k), P(x, y, 0.58, k + 1)]);
      });
      break;
    }
    case 'hishi': {
      // Liggende ruter med en mindre inni
      const a = S / 2, b = S * 0.3;
      grid(S, b, (i, j) => {
        const x = i * S + (j % 2 ? a : 0), y = j * b;
        out.push([[x, y - b], [x + a, y]], [[x, y - b], [x - a, y]]);
        const q = 0.5;
        out.push([[x, y - b * q], [x + a * q, y]], [[x + a * q, y], [x, y + b * q]], [[x, y + b * q], [x - a * q, y]], [[x - a * q, y], [x, y - b * q]]);
      });
      break;
    }
    case 'juji': {
      // Like kors som dekker flaten: hver rute hører til korset med midte (2, 1)·m + (−1, 2)·n
      const u = S / 3;
      const owner = (i, j) => {
        for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const x = i + dx, y = j + dy;
          if ((((2 * x + y) % 5) + 5) % 5 === 0) return x * 8191 + y;
        }
        return 0;
      };
      grid(u, u, (i, j) => {
        const o = owner(i, j);
        if (o !== owner(i + 1, j)) out.push([[(i + 1) * u, j * u], [(i + 1) * u, (j + 1) * u]]);
        if (o !== owner(i, j + 1)) out.push([[i * u, (j + 1) * u], [(i + 1) * u, (j + 1) * u]]);
      });
      break;
    }
    case 'masu': {
      grid(S, S, (i, j) => {
        for (const q of [1, 0.62, 0.26]) {
          const x0 = (i + 0.5 - q / 2) * S, y0 = (j + 0.5 - q / 2) * S, x1 = x0 + q * S, y1 = y0 + q * S;
          out.push([[x0, y0], [x1, y0]], [[x0, y0], [x0, y1]]);
          if (q < 1) out.push([[x1, y0], [x1, y1]], [[x0, y1], [x1, y1]]);
        }
      });
      break;
    }
    case 'amime':
    case 'tatewaku': {
      // Bølgelinjer der annenhver er speilvendt. I garnet møtes de, i dampen holder de avstand
      const net = kind === 'amime';
      const gap = net ? S * 0.5 : S * 0.5, amp = net ? gap / 2 : gap * 0.36, half = net ? S / 2 : S;
      const n = Math.max(8, Math.ceil(half / 0.6));
      const [R, Q] = net ? [w, h] : [h, w];
      const [i0, i1] = range(R, half), [j0, j1] = range(Q, gap);
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const pl = Array.from({ length: n + 1 }, (_, k) => {
            const t = i + k / n;
            const v = j * gap + (j % 2 ? -1 : 1) * amp * Math.cos(Math.PI * t);
            return net ? [t * half, v] : [v, t * half];
          });
          out.push(pl);
        }
      break;
    }
    case 'yamagata': {
      const a = S / 2, d = S * 0.3;
      grid(S, d, (i, j) => out.push([[i * S, j * d], [i * S + a, j * d - a * 0.75]], [[i * S + a, j * d - a * 0.75], [(i + 1) * S, j * d]]));
      break;
    }
    case 'komezashi': {
      // Fire sting mot et tomt midtpunkt, og korte skråsting i rutene mellom
      const c = S / 2, l0 = c * 0.16, l1 = c * 0.42;
      grid(c, c, (i, j) => {
        const x = i * c, y = j * c;
        for (const [ux, uy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) free.push([[x + ux * l0, y + uy * l0], [x + ux * l1, y + uy * l1]]);
        const mx = x + c / 2, my = y + c / 2, q = c * 0.14;
        free.push((i + j) % 2 ? [[mx - q, my - q], [mx + q, my + q]] : [[mx - q, my + q], [mx + q, my - q]]);
      });
      break;
    }
    case 'hitomezashi': {
      // Ett sting per rute: annenhver over og under, og hver rad og kolonne begynner tilfeldig
      const c = S / 3;
      const [i0, i1] = range(w, c), [j0, j1] = range(h, c);
      for (let j = j0; j <= j1; j++) for (let i = i0 + (rand() < 0.5 ? 1 : 0); i <= i1; i += 2) free.push([[i * c, j * c], [(i + 1) * c, j * c]]);
      for (let i = i0; i <= i1; i++) for (let j = j0 + (rand() < 0.5 ? 1 : 0); j <= j1; j += 2) free.push([[i * c, j * c], [i * c, (j + 1) * c]]);
      break;
    }
    default:
  }
  return { out, free };
}

/**
 * Mønsteret over rammen b, dreid rundt midten. o: sizeMm, angleDeg, stitchMm (0 = hele streker), gapMm.
 */
export function sashikoLines(kind, b, { sizeMm = 6, angleDeg = 0, stitchMm = null, gapMm = null } = {}, rand = Math.random) {
  const S = Math.max(1, sizeMm);
  const a = (angleDeg * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const w = (Math.abs(b.w * ca) + Math.abs(b.h * sa)) / 2 + S, h = (Math.abs(b.w * sa) + Math.abs(b.h * ca)) / 2 + S;
  const { out, free } = strokes(kind, w, h, S, rand);
  const st = stitchMm ?? autoStitch(S);
  // Hele streker skjøtes, så pennen løftes sjelden
  const lines = st > 0 ? out.reduce((acc, pl) => stitchLine(pl, st, gapMm ?? st * 0.5, acc), []) : joinPolylines(out, 0.01);
  for (const pl of free) lines.push(pl);
  return lines.map((pl) => pl.map(([x, y]) => [cx + x * ca - y * sa, cy + x * sa + y * ca]));
}
