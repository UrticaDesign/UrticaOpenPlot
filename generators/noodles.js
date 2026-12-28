// generators/noodles.js
// Nudler: tykke bånd som vokser fra rute til rute i et rutenett, svinger, og går over og under hverandre.
// Idé: «generative-noodles» av Cadin Batrack (Unlicense). Egen kode.
//
// Hvert bånd er en rekke ruter. at(s, t) gjør om avstanden langs båndet (s, i ruter) og plassen på tvers
// (t, −1 til 1) til et punkt på arket, så kanter, mønster og fyll følger svingene av seg selv.

import { clipPolyline } from '../core/clipper.js';
import { fillRings, FILL_PATTERNS, FILL_LABELS } from '../core/fillEngine.js';
import { ownFiller } from '../core/ownFill.js';

const PRESETS = {
  noodles: { corners: 'round', ends: 'round', tails: 'same', pattern: 'none', lineCount: 0, thicknessPct: 62, thicknessVaryPct: 0, straightness: 0.35 },
  snakes: { corners: 'round', ends: 'snake', tails: 'point', pattern: 'mixed', lineCount: 0, thicknessPct: 58, thicknessVaryPct: 20, straightness: 0.2 },
  pipes: { corners: 'square', ends: 'flat', tails: 'same', pattern: 'rings', lineCount: 0, thicknessPct: 54, thicknessVaryPct: 0, straightness: 0.7 },
  ropes: { corners: 'round', ends: 'ball', tails: 'same', pattern: 'twist', lineCount: 0, thicknessPct: 50, thicknessVaryPct: 0, straightness: 0.35 },
  tracks: { corners: 'round', ends: 'round', tails: 'same', pattern: 'none', lineCount: 3, thicknessPct: 80, thicknessVaryPct: 0, straightness: 0.1 },
};
const PATTERNS = ['lines', 'rings', 'twist', 'zigzag', 'scales', 'dots'];
const ENDS = ['round', 'flat', 'point', 'ball', 'snake'];
const END_LABELS = { round: 'Runde', flat: 'Rette', point: 'Spisse', ball: 'Kuler', snake: 'Slangehode' };
const inside = (p) => p.lineCount > 0 || p.pattern !== 'none' || p.noodleFill !== 'none';

export const meta = {
  id: 'noodles',
  name: 'Nudler (bånd som bukter seg)',
  category: 'Geometri og matte',
  shapeAware: true,
  sharedHand: true,
  maxLayers: 7,
  presets: PRESETS,
  params: [
    { key: 'style', label: 'Stil', type: 'select', options: Object.keys(PRESETS), labels: { noodles: 'Nudler', snakes: 'Slanger', pipes: 'Rør', ropes: 'Tau', tracks: 'Løpebaner' }, default: 'noodles', preset: true },
    { key: 'cellMm', label: 'Rutestørrelse (mm)', type: 'range', min: 3, max: 40, step: 0.5, default: 11, help: 'Båndene vokser fra rute til rute. Små ruter gir mange tynne bånd.' },
    { key: 'thicknessPct', label: 'Tykkelse (% av ruten)', type: 'range', min: 10, max: 92, step: 1, default: 62 },
    { key: 'lineCount', label: 'Antall linjer inni båndene', type: 'range', min: 0, max: 20, step: 1, default: 0, help: 'Linjene følger båndet fra ende til ende. Er båndet for smalt til alle, tegnes de det er plass til.' },
    { key: 'insideGapMm', label: 'Avstand fra kanten til det som er inni (mm)', type: 'range', min: 0, max: 8, step: 0.1, default: 0, showIf: inside, help: 'Gjelder linjer, mønster og fyll. Ved 0 fordeles linjene jevnt over hele båndet.' },
    { key: 'edgeNoisePct', label: 'Støy i kantene (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, help: 'Båndene blir ujevne og bukter seg litt i rutene sine. Det som er inni, følger med.' },
    { key: 'pens', label: 'Antall farger på båndene', type: 'range', min: 1, max: 5, step: 1, default: 1 },

    { type: 'heading', fold: true, label: 'Hvor båndene går' },
    { key: 'maxNoodles', label: 'Flest bånd', type: 'range', min: 1, max: 400, step: 1, default: 400, help: 'Det kan bli færre, når det ikke er plass til flere.' },
    { key: 'minCells', label: 'Korteste bånd (ruter)', type: 'range', min: 2, max: 40, step: 1, default: 3 },
    { key: 'maxCells', label: 'Lengste bånd (ruter)', type: 'range', min: 2, max: 200, step: 1, default: 28 },
    { key: 'straightness', label: 'Rette strekninger (0 = mange svinger)', type: 'range', min: 0, max: 0.95, step: 0.01, default: 0.35 },
    { key: 'crossing', label: 'Hvor ofte båndene krysser hverandre', type: 'range', min: 0, max: 1, step: 0.01, default: 0.7 },
    { key: 'gapMm', label: 'Luft der et bånd går under (mm)', type: 'range', min: 0, max: 4, step: 0.1, default: 0.6, showIf: (p) => p.crossing > 0 },
    { key: 'emptyCells', label: 'Tomme ruter', type: 'select', options: ['none', 'rings', 'dots'], labels: { none: 'Står tomme', rings: 'En ring i hver', dots: 'En liten prikk i hver' }, default: 'none' },

    { type: 'heading', fold: true, label: 'Svinger og ender' },
    { key: 'corners', label: 'Svinger', type: 'select', options: ['round', 'square'], labels: { round: 'Runde', square: 'Rette hjørner' }, default: 'round' },
    { key: 'ends', label: 'Ender', type: 'select', options: [...ENDS, 'mixed'], labels: { ...END_LABELS, mixed: 'Blandet' }, default: 'round' },
    { key: 'tails', label: 'Den andre enden', type: 'select', options: ['same', ...ENDS.slice(0, 4)], labels: { same: 'Lik den første', ...END_LABELS }, default: 'same' },

    { type: 'heading', fold: true, label: 'Tilfeldighet og støy' },
    { key: 'thicknessVaryPct', label: 'Ulik tykkelse fra bånd til bånd (%)', type: 'range', min: 0, max: 80, step: 1, default: 0 },
    { key: 'noiseLengthMm', label: 'Lengden på bølgene i støyen (mm)', type: 'range', min: 3, max: 80, step: 1, default: 16, showIf: (p) => p.edgeNoisePct > 0 || (p.lineCount > 0 && p.lineNoisePct > 0) },
    { key: 'lineNoisePct', label: 'Støy i linjene (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, showIf: (p) => p.lineCount > 0 },
    { key: 'lineRandomPct', label: 'Ulikt antall og ulik lengde på linjene (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, showIf: (p) => p.lineCount > 0 },

    { type: 'heading', fold: true, label: 'Mønster på båndene' },
    { key: 'pattern', label: 'Mønster på båndene', type: 'select', options: ['none', ...PATTERNS, 'mixed'], labels: { none: 'Ingen', lines: 'Linjer med fast avstand', rings: 'Ringer på tvers', twist: 'Tvinnet som tau', zigzag: 'Sikksakk', scales: 'Skjell', dots: 'Små ringer', mixed: 'Blandet' }, default: 'none' },
    { key: 'patternShare', label: 'Andel bånd med mønster', type: 'range', min: 0.05, max: 1, step: 0.05, default: 1, showIf: { pattern: '!none' } },
    { key: 'patternMm', label: 'Avstand i mønsteret (mm)', type: 'range', min: 0.4, max: 15, step: 0.1, default: 2, showIf: { pattern: '!none' } },
    { key: 'patternLayer', label: 'Linjer og mønster på eget lag', type: 'checkbox', default: false, showIf: (p) => p.pattern !== 'none' || p.lineCount > 0 },

    { type: 'heading', fold: true, label: 'Fyll' },
    { key: 'noodleFill', label: 'Fyll i båndene', type: 'select', options: ['none', ...FILL_PATTERNS], labels: { none: 'Ingen', ...FILL_LABELS }, default: 'none' },
    { key: 'noodleFillSpacingMm', label: 'Fyll: avstand (mm)', type: 'range', min: 0.3, max: 5, step: 0.05, default: 0.9, showIf: { noodleFill: '!none' } },
    { key: 'noodleFillAngleDeg', label: 'Fyll: vinkel (grader)', type: 'range', min: 0, max: 180, step: 1, default: 45, showIf: { noodleFill: '!none' } },
  ],
};

const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

export function generate(ctx) {
  const { boundsMm: b, params: p, rng, noise, shapeWall } = ctx;
  const cell = Math.max(2, p.cellMm);
  const cols = Math.max(1, Math.floor(b.w / cell)), rows = Math.max(1, Math.floor(b.h / cell));
  const x0 = b.x + (b.w - cols * cell) / 2, y0 = b.y + (b.h - rows * cell) / 2;
  const center = (c) => [x0 + ((c % cols) + 0.5) * cell, y0 + (Math.floor(c / cols) + 0.5) * cell];
  const free = openCells(cols * rows, center, cell, shapeWall);
  const paths = growAll({ cols, rows, free, p, rng });
  const own = ownFiller(ctx);

  // Alt tilfeldig ved et bånd trekkes her, så mønster og farger kan endres uten at båndene flytter seg
  const pens = Math.max(1, Math.round(p.pens));
  const looks = paths.map((path) => ({
    hw: (cell * (p.thicknessPct / 100) * (1 - (p.thicknessVaryPct / 100) * rng.random())) / 2,
    head: p.ends === 'mixed' ? rng.pick(ENDS) : p.ends,
    tail: p.ends === 'mixed' && p.tails === 'same' ? rng.pick(ENDS.slice(0, 4)) : p.tails,
    decorated: rng.random() <= p.patternShare,
    pattern: p.pattern === 'mixed' ? rng.pick(PATTERNS) : p.pattern,
    over: rng.random() < 0.5,
    tie: rng.random(),
    path,
  }));
  looks.forEach((look, i) => { look.wave = p.edgeNoisePct > 0 ? edgeWave(look, i, cell, p, noise) : null; });
  const hidden = crossings(looks, cell, p.gapMm);
  const pen = colorize(looks, cols, rows, pens);

  const name = (k) => (k ? `Bånd ${k + 1}` : 'Bånd');
  const bands = Array.from({ length: pens }, () => []);
  const extra = [];
  looks.forEach((look, i) => {
    const to = bands[pen[i]];
    const at = mapper(look.path.map(center), look.hw / cell, cell, p.corners === 'square', look.wave);
    const n = look.path.length - 1;
    const caps = [cap(look.head, look.hw, cell), cap(look.tail === 'same' ? look.head : look.tail, look.hw, cell)];
    const ends = [at.frame(0), at.frame(n)];
    const place = (e, pts) => pts.map(([o, l]) => ends[e](o, l));
    const from = caps[0].trim, until = n - caps[1].trim;
    // Hvor stor del av bredden det som er inni, får bruke
    const room = Math.max(0, 1 - p.insideGapMm / look.hw);
    const pieces = visible(from, until, hidden[i]);
    for (const [s0, s1] of pieces) {
      const left = at.edge(s0, s1, -1), right = at.edge(s0, s1, 1);
      // Kappen går fra venstre til høyre kant sett utover; i starten er retningen snudd
      const first = s0 === from ? place(0, caps[0].line) : null;
      const last = s1 === until ? place(1, caps[1].line) : null;
      const back = right.slice().reverse();
      if (first && last) to.push([...left, ...last, ...back, ...first, left[0]]);
      else if (first) to.push([...back, ...first, ...left]);
      else if (last) to.push([...left, ...last, ...back]);
      else to.push(left, right);
      if (p.noodleFill !== 'none' && room > 0.03) {
        const ring = room === 1 ? [...left, ...(last || []), ...back, ...(first || [])] : innerRing({ at, s0, s1, room, first: first && caps[0], last: last && caps[1], place, cut: p.insideGapMm / cell });
        const [pattern, sp, deg] = [p.noodleFill, p.noodleFillSpacingMm, p.noodleFillAngleDeg];
        own.fill({
          to, layer: pen[i], name: name(pen[i]), rings: [ring], pattern, spacing: sp, angle: (deg * Math.PI) / 180,
          draw: () => fillRings([ring], { pattern, spacingMm: sp, angleDeg: deg, waveAmpMm: sp * 0.45, waveLenMm: sp * 4, dotSizeMm: pattern === 'circles' ? sp * 0.6 : Math.min(0.5, sp * 0.35), tileMm: sp * 5 }, rng, noise),
        });
      }
    }
    caps.forEach((c, e) => c.details.forEach((pl) => to.push(place(e, pl))));
    const marks = p.patternLayer ? extra : to;
    if (look.pattern !== 'none' && look.decorated && room > 0.03) {
      for (const pl of decorate(look.pattern, from, until, look.hw * room, cell, p.patternMm)) for (const run of splitHidden(pl, pieces)) marks.push(run.map(([s, t]) => at(s, t * room)));
    }
    if (p.lineCount > 0) {
      const kinds = [look.head, look.tail === 'same' ? look.head : look.tail];
      for (const { a, z, t } of innerLines({ p, look, i, from, until, kinds, cell, noise })) {
        for (const [s0, s1] of pieces) {
          const [u, v] = [Math.max(a, s0 === from ? -Infinity : s0), Math.min(z, s1 === until ? Infinity : s1)];
          if ((v - u) * cell > 0.4) marks.push(at.edge(u, v, t));
        }
      }
    }
  });

  if (p.emptyCells !== 'none') {
    const used = new Set(paths.flat());
    const r = p.emptyCells === 'dots' ? Math.min(0.6, cell * 0.1) : (cell * p.thicknessPct) / 200;
    for (let c = 0; c < free.length; c++) if (free[c] && !used.has(c)) bands[c % pens].push(circle(...center(c), r));
  }
  return [
    ...bands.map((polylines, k) => ({ layerIndex: k, name: name(k), polylines })),
    { layerIndex: pens, name: 'Mønster', polylines: extra },
  ].map((l) => ({ ...l, polylines: l.polylines.flatMap((pl) => clipPolyline(pl, b)) })).filter((l) => l.polylines.length).concat(own.guides);
}

const circle = (x, y, r) => {
  const n = Math.max(10, Math.ceil((2 * Math.PI * r) / 0.7));
  return Array.from({ length: n + 1 }, (_, i) => [x + r * Math.cos((i / n) * 2 * Math.PI), y + r * Math.sin((i / n) * 2 * Math.PI)]);
};

/** Rutene båndene kan bruke: hele ruten må ligge på riktig side av formens kant. */
function openCells(count, center, cell, wall) {
  const free = new Uint8Array(count).fill(1);
  if (!wall) return free;
  const h = cell * 0.48;
  for (let c = 0; c < count; c++) {
    const [x, y] = center(c);
    for (const [dx, dy] of [[0, 0], [h, 0], [-h, 0], [0, h], [0, -h], [h, h], [-h, h], [h, -h], [-h, -h]])
      if (wall.inside(x + dx, y + dy) !== (wall.mode === 'inside')) { free[c] = 0; break; }
  }
  return free;
}

/** Bånd som vokser i begge ender til de er lange nok eller står fast. Et bånd kan krysse en rett strekning. */
function growAll({ cols, rows, free, p, rng }) {
  const count = cols * rows;
  const taken = new Uint8Array(count); // 1 = brukt, 2 = brukt av to bånd som krysser hverandre
  const line = new Uint8Array(count); // retningen gjennom ruten: 1 = vannrett, 2 = loddrett
  const step = (c, d) => {
    const x = (c % cols) + DIRS[d][0], y = Math.floor(c / cols) + DIRS[d][1];
    return x < 0 || y < 0 || x >= cols || y >= rows ? -1 : y * cols + x;
  };
  const open = (c) => c >= 0 && free[c] && !taken[c];
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(rng.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const lo = Math.round(Math.min(p.minCells, p.maxCells)), hi = Math.round(Math.max(p.minCells, p.maxCells));
  const paths = [];
  for (const start of order) {
    if (paths.length >= p.maxNoodles) break;
    if (!open(start)) continue;
    const want = lo + Math.floor(rng.random() * (hi - lo + 1));
    const path = [start];
    taken[start] = 1;
    const crossed = [];
    // Retningen inn i ruten ytterst i hver ende: [bakre, fremre]
    const heading = [-1, -1];
    for (const end of [1, 0]) {
      while (path.length < want) {
        const c = end ? path[path.length - 1] : path[0];
        const options = [];
        for (let d = 0; d < 4; d++) {
          const n = step(c, d);
          if (open(n)) options.push([d, [n]]);
          else if (n >= 0 && taken[n] === 1 && line[n] === (d % 2 ? 1 : 2) && path.length + 2 <= hi && rng.random() < p.crossing) {
            const m = step(n, d);
            if (open(m)) options.push([d, [n, m]]);
          }
        }
        if (!options.length) break;
        let pick = options[Math.floor(rng.random() * options.length)];
        const ahead = options.find(([d]) => d === heading[end]);
        if (ahead && rng.random() < p.straightness) pick = ahead;
        const [d, cells] = pick;
        // Ruten båndet kommer fra, er nå midt i båndet. Er den rett, kan andre bånd krysse den.
        const before = heading[end] >= 0 ? heading[end] : heading[1 - end] >= 0 ? (heading[1 - end] + 2) % 4 : -1;
        if (before === d) line[c] = d % 2 ? 2 : 1;
        for (const n of cells) {
          if (taken[n]) crossed.push(n);
          taken[n]++;
          if (end) path.push(n); else path.unshift(n);
        }
        heading[end] = d;
      }
    }
    if (path.length < lo) {
      const twice = new Set(crossed);
      for (const c of path) {
        taken[c]--;
        if (!twice.has(c)) line[c] = 0;
      }
      continue;
    }
    paths.push(path);
  }
  return paths;
}

/** For hvert bånd: strekningene [fra, til] som er skjult fordi et annet bånd ligger over. */
function crossings(looks, cell, gapMm) {
  const seen = new Map();
  const hidden = looks.map(() => []);
  looks.forEach((look, n) => {
    let over = look.over;
    look.path.forEach((c, i) => {
      const other = seen.get(c); // [bånd, plass i båndet]
      if (!other) return seen.set(c, [n, i]);
      const [top, under] = over ? [n, other] : [other[0], [n, i]];
      const half = Math.min(0.5, (looks[top].hw + gapMm) / cell + widest(looks[top], over ? i : other[1]));
      hidden[under[0]].push([under[1] - half, under[1] + half]);
      over = !over; // annethvert kryss over og under, som i en vev
    });
  });
  return hidden.map((h) => h.sort((a, z) => a[0] - z[0]));
}

/** Hvor langt kanten av et bølgete bånd går ut forbi den rette kanten, omkring rute i. */
function widest({ wave }, i) {
  if (!wave) return 0;
  let most = 0;
  for (let u = -0.5; u <= 0.5; u += 0.125) most = Math.max(most, wave(i + u, 1), -wave(i + u, -1));
  return most;
}

/**
 * Støy i kantene: wave(s, side) er hvor langt kanten flyttes på tvers (i ruter), side −1 eller 1. Båndet holder seg
 * alltid i rutene sine, og støyen dør ut mot endene, så de passer til båndet.
 */
function edgeWave({ hw, path, head, tail }, index, cell, p, noise) {
  const h = hw / cell, n = path.length - 1;
  const [first, last] = [cap(head, hw, cell).trim, n - cap(tail === 'same' ? head : tail, hw, cell).trim];
  const free = Math.max(0, 0.48 - h) * (p.edgeNoisePct / 100), k = cell / Math.max(1, p.noiseLengthMm);
  const [both, each] = [free * 0.6, Math.min(free * 0.4, h * 0.45)];
  return (s, side) => {
    const u = Math.max(0, Math.min(1, Math.min(s - first, last - s) / 0.8));
    const fade = u * u * (3 - 2 * u);
    return fade ? fade * (both * noise.simplex2(s * k, index * 7.31) + each * noise.simplex2(s * k * 1.7 + 40, index * 7.31 + side * 3)) : 0;
  };
}

/** Fast «tilfeldig» tall 0–1 for linje k i bånd i, så et nytt antall linjer ikke flytter båndene. */
const chance = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

/** Linjene inni et bånd: { a, z } er fra og til (i ruter), t er plassen på tvers, fast eller som funksjon av s. */
function innerLines({ p, look, i, from, until, kinds, cell, noise }) {
  const { hw } = look, gap = Math.min(p.insideGapMm, hw), rnd = p.lineRandomPct / 100;
  const wide = 2 * (gap > 0 ? hw - gap : hw);
  const fits = gap > 0 ? Math.floor(wide / 0.25) + 1 : Math.max(1, Math.floor(wide / 0.25) - 1);
  const n = Math.max(1, Math.min(fits, Math.round(p.lineCount * (1 - rnd * chance(i, 0)))));
  // Uten avstand fordeles linjene jevnt. Ellers ligger de ytterste nøyaktig så langt fra kanten.
  const step = gap > 0 ? wide / hw / Math.max(1, n - 1) : 2 / (n + 1);
  const first = n === 1 ? 0 : gap > 0 ? gap / hw - 1 : step - 1;
  const outer = gap > 0 ? gap : step * hw; // luften ytterst, også i endene
  const k = cell / Math.max(1, p.noiseLengthMm), amp = Math.min(step * 0.45, (outer / hw) * 0.6) * (p.lineNoisePct / 100);
  // Endene følger en rund eller rett kappe, med samme luft som langs kantene
  const reach = (kind, t) => {
    const r = hw - outer;
    if (kind === 'flat') return Math.max(0, 0.3 - outer / cell);
    return kind === 'round' && r > Math.abs(t) * hw ? Math.sqrt(r * r - t * t * hw * hw) / cell : 0;
  };
  const long = until - from;
  return Array.from({ length: n }, (_, m) => {
    const t = first + m * step;
    const cut = [1, 2].map((e) => rnd * 0.4 * long * chance(i, 10 * m + e));
    return {
      a: from - reach(kinds[0], t) + cut[0],
      z: until + reach(kinds[1], t) - cut[1],
      t: amp > 0 ? (s) => t + amp * noise.simplex2(s * k * 1.3 + 90, i * 5.7 + m * 0.9) : t,
    };
  });
}

/** Omrisset av båndet et stykke innenfor kanten. room = hvor stor del av bredden som er igjen, cut = luften i kuttede ender (ruter). */
function innerRing({ at, s0, s1, room, first, last, place, cut }) {
  const [a, z] = [first ? s0 : s0 + cut, last ? s1 : s1 - cut];
  if (z <= a) return [];
  const shrink = (e, c) => (c ? place(e, c.line.map(([o, l]) => [o * room, l * room])) : []);
  return [...at.edge(a, z, -room), ...shrink(1, last), ...at.edge(a, z, room).reverse(), ...shrink(0, first)];
}

/** Farge til hvert bånd: den naboene bruker minst, så like farger sjelden ligger inntil hverandre. */
function colorize(looks, cols, rows, pens) {
  const pen = looks.map(() => 0);
  if (pens < 2) return pen;
  const at = new Int32Array(cols * rows).fill(-1);
  looks.forEach(({ path, tie }, i) => {
    const near = new Array(pens).fill(0);
    for (const c of path) {
      const x = c % cols;
      for (const n of [c, x > 0 ? c - 1 : -1, x < cols - 1 ? c + 1 : -1, c - cols, c + cols]) if (n >= 0 && n < at.length && at[n] >= 0) near[at[n]]++;
    }
    const least = Math.min(...near);
    const best = near.flatMap((v, k) => (v === least ? [k] : []));
    pen[i] = best[Math.min(best.length - 1, Math.floor(tie * best.length))];
    for (const c of path) at[c] = pen[i];
  });
  return pen;
}

/** at(s, t) → punkt i mm. s = avstand langs båndet i ruter, t = plass på tvers (−1 til 1), h = halv tykkelse i ruter, wave = støy i kantene. */
function mapper(pts, h, cell, square, wave = null) {
  const n = pts.length;
  const dir = (i) => [Math.sign(Math.round((pts[i + 1][0] - pts[i][0]) / cell)), Math.sign(Math.round((pts[i + 1][1] - pts[i][1]) / cell))];
  const dirs = Array.from({ length: n - 1 }, (_, i) => dir(i));
  const into = (i) => dirs[Math.max(0, i - 1)], out = (i) => dirs[Math.min(n - 2, i)];
  // Sving: +1 mot siden der t er positiv, −1 mot den andre, 0 rett fram
  const turn = (i) => { const [a, d] = [into(i), out(i)]; return -a[1] * d[0] + a[0] * d[1]; };
  // Hvor langt fra midten plassen t ligger (i ruter). Med støy flyttes alt mellom de to kantene med dem.
  // Innersiden av en runding er kort, så der dempes støyen, ellers blir den til hakk.
  const calm = (s, side) => {
    let most = 0;
    for (const i of [Math.floor(s), Math.ceil(s)]) if (i >= 0 && i < n && turn(i) === side) most = Math.max(most, Math.min(1, 2 - 2 * Math.abs(s - i)));
    return 1 - most * Math.min(1, 2 * h) * 0.95;
  };
  const edge = (s, side) => wave(s, side) * calm(s, side);
  const across = wave ? (s, t) => t * h + ((1 + t) / 2) * edge(s, 1) + ((1 - t) / 2) * edge(s, -1) : (s, t) => t * h;
  const at = (s, t) => {
    const q = across(s, t);
    const i = Math.max(0, Math.min(n - 1, Math.round(s)));
    const [cx, cy] = pts[i], [a, d] = [into(i), out(i)], u = s - i, k = turn(i);
    let x, y;
    if (!k) [x, y] = [a[0] * u - a[1] * q, a[1] * u + a[0] * q];
    else if (square) {
      const e = k * q, m = 1 - 2 * e;
      if (u <= 0) { const v = -0.5 + (u + 0.5) * m; [x, y] = [a[0] * v - a[1] * q, a[1] * v + a[0] * q]; }
      else { const v = e + u * m; [x, y] = [d[0] * v - d[1] * q, d[1] * v + d[0] * q]; }
    } else {
      const f = (u + 0.5) * (Math.PI / 2), r = 0.5 - k * q;
      x = (d[0] - a[0]) / 2 + r * (a[0] * Math.sin(f) - d[0] * Math.cos(f));
      y = (d[1] - a[1]) / 2 + r * (a[1] * Math.sin(f) - d[1] * Math.cos(f));
    }
    return [cx + x * cell, cy + y * cell];
  };
  const per = Math.max(4, Math.ceil(cell * 1.3));
  /** Linjen langs båndet i t (et tall, eller en funksjon av s). Rette strekninger får bare endepunktene. */
  at.edge = (s0, s1, t) => {
    const S = [s0], alive = wave || typeof t === 'function', where = typeof t === 'function' ? t : () => t;
    for (let i = Math.round(s0); i <= Math.round(s1); i++) {
      const add = alive ? Array.from({ length: 2 * per + 1 }, (_, q) => i - 0.5 + q / (2 * per)) : turn(i) ? (square ? [i - 0.5, i, i + 0.5] : Array.from({ length: per + 1 }, (_, q) => i - 0.5 + q / per)) : [];
      for (const s of add) if (s > S[S.length - 1] + 1e-6 && s < s1 - 1e-6) S.push(s);
    }
    S.push(s1);
    return S.map((s) => at(s, where(s)));
  };
  /** Aksene i en ende: (utover, på tvers) i mm. På tvers går fra venstre til høyre kant i slutten, motsatt i starten. */
  at.frame = (i) => {
    const [cx, cy] = pts[i], sign = i ? 1 : -1, o = i ? into(i) : out(0);
    return (w, l) => [cx + sign * (o[0] * w - o[1] * l), cy + sign * (o[1] * w + o[0] * l)];
  };
  return at;
}

/** Enden på et bånd. line går fra den ene kanten til den andre, trim (i ruter) er hvor mye av båndet enden erstatter. */
function cap(kind, hw, cell) {
  const arc = (r, a0, a1, x = 0, y = 0) => {
    const n = Math.max(6, Math.ceil(((a1 - a0) * r) / 0.6));
    return Array.from({ length: n + 1 }, (_, i) => [x + r * Math.cos(a0 + ((a1 - a0) * i) / n), y + r * Math.sin(a0 + ((a1 - a0) * i) / n)]);
  };
  if (kind === 'flat') return { trim: 0, line: [[cell * 0.3, -hw], [cell * 0.3, hw]], details: [] };
  if (kind === 'point') {
    const side = Array.from({ length: 13 }, (_, i) => { const u = i / 12; return [cell * 0.47 * u, hw * (1 - u * u)]; });
    return { trim: 0, line: [...side.map(([x, y]) => [x, -y]), ...side.slice(0, -1).reverse()], details: [] };
  }
  if (kind === 'ball') {
    const r = Math.max(hw, Math.min(cell * 0.46, hw * 1.45));
    const a = Math.PI - Math.asin(Math.min(1, hw / r));
    return { trim: (r * Math.abs(Math.cos(a))) / cell, line: arc(r, -a, a), details: [] };
  }
  if (kind === 'snake') {
    const w = Math.min(cell * 0.45, hw * 1.3), nose = cell * 0.34, back = cell * 0.2;
    const n = 28;
    // Hodet: bredest midt på og smalere mot snuten
    const line = Array.from({ length: n + 1 }, (_, i) => {
      const u = (i / n) * 2 - 1, v = 1 - Math.abs(u);
      const x = -back + (nose + back) * Math.sin((v * Math.PI) / 2);
      const wide = v < 0.45 ? hw + (w - hw) * Math.sin((v / 0.45) * (Math.PI / 2)) : w * Math.cos((((v - 0.45) / 0.55) * Math.PI) / 2) ** 0.7;
      return [x, Math.sign(u) * wide];
    });
    const eye = Math.max(0.25, w * 0.15);
    const tongue = [[nose, 0], [nose + cell * 0.09, 0]];
    const fork = [[nose + cell * 0.14, -cell * 0.035], [nose + cell * 0.09, 0], [nose + cell * 0.14, cell * 0.035]];
    return { trim: back / cell, line, details: [arc(eye, 0, Math.PI * 2, cell * 0.1, -w * 0.45), arc(eye, 0, Math.PI * 2, cell * 0.1, w * 0.45), tongue, fork] };
  }
  return { trim: 0, line: arc(hw, -Math.PI / 2, Math.PI / 2), details: [] };
}

/** De synlige strekningene av et bånd når de skjulte er trukket fra. */
function visible(from, until, hidden) {
  const out = [];
  let s = from;
  for (const [a, z] of hidden) {
    if (a > s + 0.02) out.push([s, a]);
    s = Math.max(s, z);
  }
  if (until > s + 0.02) out.push([s, until]);
  return out;
}

/** Deler en linje i (s, t) der båndet er skjult. Kuttet legges nøyaktig på kanten. */
function splitHidden(line, pieces) {
  const out = [];
  for (const [a, z] of pieces) {
    let run = [];
    const flush = () => { if (run.length > 1) out.push(run); run = []; };
    line.forEach((q, i) => {
      const prev = line[i - 1];
      if (prev) {
        const cuts = [a, z].filter((c) => (prev[0] - c) * (q[0] - c) < 0).sort((m, n) => (q[0] > prev[0] ? m - n : n - m));
        for (const c of cuts) {
          run.push([c, prev[1] + ((q[1] - prev[1]) * (c - prev[0])) / (q[0] - prev[0])]);
          if (run.length > 1) flush();
        }
      }
      if (q[0] >= a - 1e-9 && q[0] <= z + 1e-9) run.push(q); else flush();
    });
    flush();
  }
  return out;
}

/** Mønster på båndet som linjer i (s, t). */
function decorate(kind, from, until, hw, cell, mm) {
  const ds = mm / cell, out = [];
  const count = Math.floor((until - from) / ds);
  const start = from + (until - from - count * ds) / 2;
  if (kind === 'lines') {
    const n = Math.max(1, Math.round((2 * hw) / mm) - 1);
    const steps = Math.max(2, Math.ceil((until - from) * 12));
    for (let k = 1; k <= n; k++) out.push(Array.from({ length: steps + 1 }, (_, i) => [from + ((until - from) * i) / steps, -1 + (2 * k) / (n + 1)]));
  } else if (kind === 'rings') {
    for (let k = 0; k <= count; k++) out.push([[start + k * ds, -1], [start + k * ds, 1]]);
  } else if (kind === 'twist') {
    // Trådene i et tau: myke s-er på skrå over båndet
    const reach = (2.4 * hw) / cell;
    for (let s = from - reach; s < until; s += ds) {
      const strand = Array.from({ length: 13 }, (_, i) => { const u = i / 12; return [s + reach * (u + 0.13 * Math.sin(2 * Math.PI * u)), -1 + 2 * u]; });
      out.push(strand);
    }
  } else if (kind === 'zigzag') {
    out.push(Array.from({ length: count + 1 }, (_, k) => [start + k * ds, k % 2 ? 0.72 : -0.72]));
  } else if (kind === 'scales') {
    const across = Math.max(1, Math.round((2 * hw) / (mm * 1.3)));
    const wide = 2 / across;
    for (let k = 0; k <= count; k++) {
      const shift = k % 2 ? wide / 2 : 0;
      for (let m = 0; m < across + (shift ? 1 : 0); m++) {
        const t0 = -1 + m * wide - shift;
        const arc = Array.from({ length: 11 }, (_, i) => [start + k * ds + ds * Math.sin((i / 10) * Math.PI), t0 + (wide * i) / 10]).filter(([s, t]) => t >= -1.0001 && t <= 1.0001 && s <= until);
        if (arc.length > 1) out.push(arc);
      }
    }
  } else if (kind === 'dots') {
    const r = hw * 0.5, gap = (2 * r + mm * 0.5) / cell, n = Math.floor((until - from - (2 * r) / cell) / gap);
    for (let k = 0; k <= n; k++) {
      const s = (from + until - n * gap) / 2 + k * gap;
      out.push(Array.from({ length: 17 }, (_, i) => [s + (r / cell) * Math.cos((i / 8) * Math.PI), (r / hw) * Math.sin((i / 8) * Math.PI)]));
    }
  }
  return out;
}
