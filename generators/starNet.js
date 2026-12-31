// generators/starNet.js
// Stjernenett: punkter bindes bare til sine nærmeste naboer, som i et stjernebilde eller et spinn. Metoden kalles
// k nærmeste naboer. Grupper som ikke henger sammen, kan bindes med de korteste linjene som finnes mellom dem.

import { ring, TAU } from '../core/machine.js';

const PLACES = {
  even: 'Jevnt fordelt',
  clusters: 'I klynger',
  galaxy: 'Spiralgalakse',
  halo: 'Ring',
  center: 'Tettest i midten',
  band: 'Melkevei på skrå',
  random: 'Helt tilfeldig',
};
const STARS = { none: 'Ingen', dot: 'Små prikker', circle: 'Sirkler', star: 'Stjerner', mixed: 'Blandet' };

/** Minste avstand mellom punktene, som andel av avstanden de ville hatt jevnt fordelt på hele arket. */
const GAPS = { even: 0.78, clusters: 0.34, galaxy: 0.2, halo: 0.3, center: 0.26, band: 0.28, random: 0 };

const hasStars = { starStyle: '!none' };

export const meta = {
  id: 'starNet',
  name: 'Stjernenett',
  category: 'Mønstre',
  fileVariant: 'spread',
  params: [
    { key: 'spread', label: 'Punktene ligger', type: 'select', options: Object.keys(PLACES), labels: PLACES, default: 'clusters' },
    { key: 'pointCount', label: 'Antall punkter', type: 'range', min: 10, max: 1500, step: 1, default: 260 },
    { key: 'neighbours', label: 'Naboer hvert punkt bindes til', type: 'range', min: 1, max: 8, step: 1, default: 2, help: 'Lavt tall gir et åpent stjernebilde, høyt tall gir et tett spinn. Et punkt kan få flere linjer enn dette, siden naboene også velger sine nærmeste.' },
    { key: 'maxLineMm', label: 'Lengste linje (mm)', type: 'range', min: 3, max: 150, step: 1, default: 40 },
    { key: 'joinAll', label: 'Bind sammen alle gruppene', type: 'checkbox', default: false, help: 'Grupper som ligger for seg selv, bindes til hverandre med de korteste linjene som finnes. Da kan linjene bli lengre enn grensen over.' },
    { key: 'spreadPct', label: 'Hvor samlet punktene ligger (%)', type: 'range', min: 0, max: 100, step: 1, default: 60, showIf: { spread: ['clusters', 'galaxy', 'halo', 'center', 'band'] } },
    { key: 'clusterCount', label: 'Antall klynger', type: 'range', min: 1, max: 30, step: 1, default: 9, showIf: { spread: 'clusters' } },
    { key: 'arms', label: 'Armer i galaksen', type: 'range', min: 1, max: 6, step: 1, default: 2, showIf: { spread: 'galaxy' } },
    { key: 'windings', label: 'Hvor mye armene snor seg (omganger)', type: 'range', min: 0.2, max: 2, step: 0.05, default: 0.9, showIf: { spread: 'galaxy' } },
    { type: 'heading', label: 'Stjernene' },
    { key: 'starStyle', label: 'Tegn punktene som', type: 'select', options: Object.keys(STARS), labels: STARS, default: 'mixed' },
    { key: 'starMm', label: 'Størrelse på de største (mm)', type: 'range', min: 0.4, max: 10, step: 0.1, default: 3.4, showIf: hasStars },
    { key: 'sizeSpreadPct', label: 'Forskjell på store og små (%)', type: 'range', min: 0, max: 90, step: 1, default: 65, showIf: hasStars },
    { key: 'airMm', label: 'Luft mellom linje og stjerne (mm)', type: 'range', min: 0, max: 4, step: 0.05, default: 0, showIf: hasStars, help: 'Uten luft går linjen helt inn til stjernen.' },
    { key: 'partLayers', label: 'Eget lag for hver del', type: 'checkbox', default: true, advanced: true },
  ],
};

/** Normalfordelt tall, laget av to jevnt fordelte. */
const bell = (rng) => Math.sqrt(-2 * Math.log(1 - rng.random() * 0.999999)) * Math.cos(TAU * rng.random());

/** Gir en funksjon som foreslår ett punkt om gangen. */
function placer(p, b, rng) {
  const [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2];
  const R = Math.min(b.w, b.h) / 2;
  const tight = 1 - p.spreadPct / 100;
  const anywhere = () => [b.x + rng.random() * b.w, b.y + rng.random() * b.h];
  switch (p.spread) {
    case 'clusters': {
      const n = Math.round(p.clusterCount);
      const size = Math.sqrt((b.w * b.h) / n);
      const spots = [];
      for (let k = 0; k < n; k++) {
        // Hver ny klynge legges der det er lengst til de andre, av ti forsøk
        const tries = Array.from({ length: 10 }, anywhere).map((q) => [q[0] * 0.86 + cx * 0.14, q[1] * 0.86 + cy * 0.14]);
        spots.push(tries.reduce((best, q) => (spots.length && Math.min(...spots.map((o) => Math.hypot(o[0] - q[0], o[1] - q[1]))) > Math.min(...spots.map((o) => Math.hypot(o[0] - best[0], o[1] - best[1]))) ? q : best)));
      }
      const sizes = spots.map(() => size * (0.1 + 0.42 * tight) * rng.range(0.6, 1.4));
      return () => {
        if (rng.random() < 0.05) return anywhere();
        const k = rng.int(0, n - 1);
        return [spots[k][0] + bell(rng) * sizes[k], spots[k][1] + bell(rng) * sizes[k]];
      };
    }
    case 'galaxy': {
      const arms = Math.round(p.arms);
      const start = rng.range(0, TAU);
      return () => {
        if (rng.random() < 0.16) {
          const [r, a] = [Math.abs(bell(rng)) * R * 0.09, rng.range(0, TAU)];
          return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
        }
        const t = Math.sqrt(rng.range(0.01, 1));
        const a = start + (rng.int(0, arms - 1) / arms) * TAU + t * p.windings * TAU;
        const wide = R * (0.02 + 0.16 * tight) * (0.4 + t);
        return [cx + t * R * 0.98 * Math.cos(a) + bell(rng) * wide, cy + t * R * 0.98 * Math.sin(a) + bell(rng) * wide];
      };
    }
    case 'halo':
      return () => {
        const r = R * (0.74 + bell(rng) * (0.02 + 0.2 * tight));
        const a = rng.range(0, TAU);
        return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      };
    case 'center':
      return () => [cx + bell(rng) * b.w * (0.1 + 0.25 * tight), cy + bell(rng) * b.h * (0.1 + 0.25 * tight)];
    case 'band': {
      const a = Math.atan2(b.h, b.w) * -1;
      const long = Math.hypot(b.w, b.h) / 2;
      return () => {
        if (rng.random() < 0.12) return anywhere();
        const [s, t] = [rng.range(-1, 1) * long, bell(rng) * R * (0.06 + 0.4 * tight)];
        return [cx + s * Math.cos(a) - t * Math.sin(a), cy + s * Math.sin(a) + t * Math.cos(a)];
      };
    }
    default:
      return anywhere;
  }
}

function scatter(p, b, rng) {
  const n = Math.round(p.pointCount);
  const next = placer(p, b, rng);
  const mean = Math.sqrt((b.w * b.h) / n);
  // Avstanden punktene minst må ha. Finnes det ikke plass, senkes kravet litt etter litt.
  let gap = mean * GAPS[p.spread];
  const cell = Math.max(gap, mean * 0.2, 0.5);
  const grid = new Map();
  const key = (i, j) => i * 100003 + j;
  const free = ([x, y]) => {
    const [i, j] = [Math.floor(x / cell), Math.floor(y / cell)];
    for (let u = i - 1; u <= i + 1; u++) for (let v = j - 1; v <= j + 1; v++) for (const q of grid.get(key(u, v)) || []) if (Math.hypot(q[0] - x, q[1] - y) < gap) return false;
    return true;
  };
  const m = p.starStyle === 'none' ? 0 : p.starMm / 2;
  const out = [];
  let misses = 0;
  for (let t = 0; out.length < n && t < n * 400; t++) {
    const q = next();
    if (q[0] < b.x + m || q[1] < b.y + m || q[0] > b.x + b.w - m || q[1] > b.y + b.h - m) continue;
    if (!free(q)) {
      if (++misses > 40) {
        gap *= 0.97;
        misses = 0;
      }
      continue;
    }
    misses = 0;
    out.push(q);
    const k = key(Math.floor(q[0] / cell), Math.floor(q[1] / cell));
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(q);
  }
  return out;
}

/** Linjene mellom hvert punkt og de k nærmeste, uten dubletter: [i, j, lengde]. */
export function nearestLinks(pts, k, max) {
  const seen = new Set();
  const out = [];
  pts.forEach((p, i) => {
    const near = [];
    pts.forEach((q, j) => {
      if (i === j) return;
      const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (d > max || (near.length === k && d >= near[k - 1][1])) return;
      near.push([j, d]);
      near.sort((a, b) => a[1] - b[1]);
      if (near.length > k) near.pop();
    });
    for (const [j, d] of near) {
      const id = i < j ? i * pts.length + j : j * pts.length + i;
      if (!seen.has(id)) {
        seen.add(id);
        out.push([i, j, d]);
      }
    }
  });
  return out;
}

/** De korteste linjene som binder gruppene sammen til ett nett. */
export function bridges(pts, links) {
  const root = pts.map((_, i) => i);
  const find = (i) => {
    while (root[i] !== i) i = root[i] = root[root[i]];
    return i;
  };
  for (const [i, j] of links) root[find(i)] = find(j);
  const out = [];
  for (;;) {
    // Hver gruppe finner sin nærmeste nabogruppe, og så begynner det på nytt med færre grupper
    const best = new Map();
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      const [a, b] = [find(i), find(j)];
      if (a === b) continue;
      const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
      for (const g of [a, b]) if (!best.has(g) || d < best.get(g)[2]) best.set(g, [i, j, d]);
    }
    if (!best.size) return out;
    for (const l of best.values()) {
      if (find(l[0]) === find(l[1])) continue;
      root[find(l[0])] = find(l[1]);
      out.push(l);
    }
  }
}

/** Avstanden fra hvert punkt til det nærmeste andre. */
const nearest = (pts) => pts.map((p, i) => pts.reduce((m, q, j) => (i === j ? m : Math.min(m, Math.hypot(p[0] - q[0], p[1] - q[1]))), Infinity));

/** En liten stjerne med fem tagger, eller en prikk eller sirkel. r er avstanden fra midten til spissene. */
function starMark([x, y], r, style, turn) {
  if (style === 'dot') {
    const out = [];
    for (let q = r; q > 0.08; q -= 0.3) out.push(ring(x, y, q, 14));
    return out;
  }
  if (style === 'circle') return [ring(x, y, r)];
  return [Array.from({ length: 11 }, (_, k) => {
    const a = turn + (k / 10) * TAU;
    const q = k % 2 ? r * 0.42 : r;
    return [x + q * Math.cos(a), y + q * Math.sin(a)];
  })];
}

export function generate({ boundsMm: b, params: p, rng }) {
  const pts = scatter(p, b, rng);
  const links = nearestLinks(pts, Math.round(p.neighbours), p.maxLineMm);
  if (p.joinAll) links.push(...bridges(pts, links));
  // Noen få store og mange små stjerner, som på himmelen
  const small = 1 - p.sizeSpreadPct / 100;
  const room = nearest(pts);
  const stars = pts.map((_, i) => {
    const big = rng.random() ** 3;
    // To stjerner tett ved hverandre blir så små at de ikke dekker hverandre
    const r = Math.min((p.starMm / 2) * (small + (1 - small) * big), room[i] * 0.4);
    const style = p.starStyle === 'mixed' ? (r > p.starMm * 0.32 ? 'star' : r > p.starMm * 0.2 ? 'circle' : 'dot') : p.starStyle;
    return { r: style === 'dot' ? Math.min(r, 0.8) : r, style, turn: -Math.PI / 2 + rng.range(-0.3, 0.3) };
  });
  const shown = p.starStyle !== 'none';
  const lines = [];
  // Hvor langt fra punktet linjen skal begynne
  const edge = (s, from, to) => {
    if (!shown) return 0;
    if (s.style !== 'star' || p.airMm > 0) return s.r + p.airMm;
    return starReach(s, Math.atan2(to[1] - from[1], to[0] - from[0]));
  };
  for (const [i, j, d] of links) {
    const [A, B] = [pts[i], pts[j]];
    const [a, c] = [edge(stars[i], A, B), edge(stars[j], B, A)];
    if (d - a - c < 0.05) continue;
    const [ux, uy] = [(B[0] - A[0]) / d, (B[1] - A[1]) / d];
    lines.push([[A[0] + ux * a, A[1] + uy * a], [B[0] - ux * c, B[1] - uy * c]]);
  }
  const marks = shown ? pts.flatMap((q, i) => starMark(q, stars[i].r, stars[i].style, stars[i].turn)) : [];
  if (!p.partLayers || !marks.length) return [{ layerIndex: 0, name: 'Nett', polylines: [...lines, ...marks] }];
  return [{ layerIndex: 0, name: 'Nett', polylines: lines }, { layerIndex: 1, name: 'Stjerner', polylines: marks }];
}

/** Hvor langt ut fra midten kanten av stjernen er i en bestemt retning, så linjen kan ende nøyaktig der. */
function starReach({ r, turn }, a) {
  const step = TAU / 10;
  const u = (((a - turn) % (2 * step)) + 2 * step) % (2 * step);
  const v = u > step ? 2 * step - u : u; // vinkelen fra nærmeste spiss, 0 til 36 grader
  const q = r * 0.42;
  // Skjæringen med den rette kanten fra spissen (r, 0) til hakket (q, 36 grader)
  return (r * q * Math.sin(step)) / (r * Math.sin(v) + q * Math.sin(step - v));
}
