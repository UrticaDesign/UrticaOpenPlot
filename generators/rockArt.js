// generators/rockArt.js
// Helleristninger: figurer hugget i berget, eller malt på det. Regnes ut del for del, eller leses fra et foto.

import { culturePhotoFields, readCulture } from '../core/culturePhoto.js';
import { fillRings, insideRings } from '../core/fillEngine.js';
import { levelRings } from '../core/heightField.js';
import { isLit, lightFields } from '../core/light.js';
import { fillFields, isPhoto, isShaped, naturePattern, photoFields } from '../core/naturePattern.js';
import { createNoise } from '../core/noise.js';
import { surfaceGrows } from '../core/photoSurface.js';
import { createRng } from '../core/prng.js';
import { relief } from '../core/relief.js';
import { FARMERS, FARM_MIX, FIGURE_SIZE, HUNTERS, HUNT_MIX, rockFigure } from '../core/rockArt.js';
import { scatter } from '../core/scatter.js';
import { flow, formField, formRegions, middle, moveStrokes, strokeBox } from '../core/strokeForm.js';
import { stoneAround } from '../core/stoneSlab.js';
import { cutAway } from '../core/woodDetails.js';
import { ROCK_PLATES, plateRegions } from '../core/rockPlates.js';
import { divide } from '../core/woodFiction.js';

export const ROCK_FANTASIES = ['curls', 'echo', 'hybrid'];
const MIXES = { farmers: FARM_MIX, hunters: HUNT_MIX, all: FARM_MIX.flatMap((k, i) => [k, HUNT_MIX[i % HUNT_MIX.length]]) };
const LABELS = {
  tegneby: 'Feltet på Tegneby i Tanum, sporet etter Montelius’ avtegning (1906)',
  farmers: 'Bronsealderens bønder: skip, hjul, føtter og hester', hunters: 'Steinalderens jegere: elg, rein, bjørn og hval', all: 'Alle motivene på samme berg',
  ship: 'Skip fra eldre bronsealder', lateShip: 'Skip fra yngre bronsealder', wheel: 'Hjul med eiker', rings: 'Ringer i hverandre', spiral: 'Spiral', feet: 'Fotsåler', hand: 'Hånd', cups: 'Skålgroper', human: 'Menneske', horse: 'Hest', rider: 'Rytter', wagon: 'Vogn med hester', tree: 'Tre', axe: 'Øks',
  elk: 'Elg', reindeer: 'Rein', deer: 'Hjort', bear: 'Bjørn', whale: 'Hval', halibut: 'Kveite', salmon: 'Laks', swan: 'Svane', boat: 'Båt med elghode', mesh: 'Rutenett',
};
const LOOKS = { peck: 'Hugget: omriss og hakk', dots: 'Hugget: bare hakk', outline: 'Bare omriss', line: 'Én strek midt i furen', paint: 'Malt med rødt' };
const FORMS = { curls: 'Endene blir spiraler', echo: 'Omriss som gjentar seg', hybrid: 'Skip med bein og dyr med stevner' };
const traced = (p) => isShaped(p) && p.figure in ROCK_PLATES;
const built = (p) => isShaped(p) && !traced(p);
const single = (p) => built(p) && Math.round(p.count) === 1;

// Tegn (hjul, ringer, spiraler, skålgroper) er former i seg selv. Mennesker, dyr og båter som er bygd av enkle former, er tatt ut av valgene.
const SIGNS = ['wheel', 'rings', 'spiral', 'cups'];
const BUILT_FIGURES = ['farmers', 'hunters', 'all', ...FARMERS, ...HUNTERS].filter((f) => !SIGNS.includes(f));

export const meta = {
  id: 'rockArt',
  name: 'Helleristninger',
  category: 'Kultur og håndverk',
  seedless: true, // «Variant av berget» bestemmer i stedet
  usesImage: isPhoto,
  wholeSheet: surfaceGrows,
  readsRawImage: true,
  maxLayers: 12,
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Tegneby i Tanum, sporet', params: { figure: 'tegneby', detail: '2' } },
    { name: 'Tegneby i omriss', params: { figure: 'tegneby', look: 'outline' } },
    { name: 'Tegneby, malt rødt', params: { figure: 'tegneby', look: 'paint', detail: '2' } },
    { name: 'Hjulkors', params: { figure: 'wheel' } },
    { name: 'Ringer og skålgroper', params: { figure: 'rings', count: 9 } },
    { name: 'Fantasi med spiraler', params: { figure: 'spiral', fantasy: 80, count: 12 } },
    { name: 'Eget foto av en helleristning', params: { source: 'photo' } },
  ],
  params: [
    { key: 'source', label: 'Figurene kommer fra', type: 'select', options: ['drawn', 'photo'], labels: { drawn: 'Regnes ut', photo: 'Leses fra et foto' }, default: 'drawn', noRandom: true, help: 'Helleristninger er fredet, med fem meter rundt. Ikke gå på dem, og ikke bruk kritt, maling eller papir på dem. Ta bildet fra siden av feltet i lavt lys, morgen eller kveld.' },
    { key: 'figure', label: 'Motiv', type: 'select', options: [...Object.keys(ROCK_PLATES), 'farmers', 'hunters', 'all', ...FARMERS, ...HUNTERS].filter((f) => !BUILT_FIGURES.includes(f)), legacy: BUILT_FIGURES, labels: LABELS, default: 'tegneby', onPick: { farmers: { count: { min: 12 } }, hunters: { count: { min: 12 } }, all: { count: { min: 16 } } }, showIf: isShaped, help: 'Feltet på Tegneby er sporet kant for kant etter en gammel avtegning av det ekte berget. De andre figurene er tegnet for programmet ut fra beskrivelser, og ikke etter bestemte felt. Hjul med eiker er vanlige i bronsealderen, men lignende tegn har vært misbrukt i nyere tid. Ringer eller spiral er et trygt bytte.' },
    { key: 'look', label: 'Slik er de laget', type: 'select', options: Object.keys(LOOKS), labels: LOOKS, default: 'peck', showIf: isShaped, noRandom: true },
    {
      key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3', '4'],
      labels: { 1: 'Nivå 1: bare figurene', 2: 'Nivå 2: også hakk', 3: 'Nivå 3: også sprekker i berget', 4: 'Nivå 4: også striper etter isen' }, default: '3', noRandom: true,
      help: 'Nivå 1 passer til tykk tusj. Nivå 4 passer til en tynn penn og et stort ark. Det sporede feltet på Tegneby får sprekker i berget først på nivå 4, fordi avtegningen ikke viser dem.',
    },
    { key: 'count', label: 'Antall figurer', type: 'range', min: 1, max: 60, step: 1, default: 1, showIf: built, help: 'Én figur fyller arket. Flere figurer legges utover berget, slik de ligger på et ekte felt.' },
    { key: 'rockVariation', label: 'Variant av berget', type: 'range', min: 1, max: 99, step: 1, default: 1, showIf: isShaped },
    { key: 'fantasy', label: 'Fra virkelighet til fantasi (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, showIf: built },
    { key: 'fantasyForm', label: 'Slags fantasi', type: 'select', options: ROCK_FANTASIES, labels: FORMS, default: 'curls', showIf: (p) => built(p) && p.fantasy > 0 },

    ...lightFields(),

    { type: 'heading', label: 'Figurene og berget' },
    { key: 'sizePct', label: 'Størrelse på figurene (%)', type: 'range', min: 30, max: 200, step: 1, default: 100, showIf: (p) => built(p) && !single(p), help: 'Er det ikke plass til alle, blir de siste mindre eller utelatt.' },
    { key: 'naturalPct', label: 'Naturlig variasjon (%)', type: 'range', min: 0, max: 200, step: 5, default: 80, showIf: built, help: 'Hvor ulike figurene er i form, størrelse og retning.' },
    { key: 'widthPct', label: 'Bredde på furene (%)', type: 'range', min: 40, max: 200, step: 5, default: 100, showIf: built },
    { key: 'edgeMm', label: 'Ujevn kant (mm)', type: 'range', min: 0, max: 1.5, step: 0.05, default: 0.25, showIf: built },
    { key: 'wearPct', label: 'Slitasje (%)', type: 'range', min: 0, max: 90, step: 1, default: 8, showIf: isShaped, help: 'Vær og vind har slitt bort deler av figurene.' },
    { key: 'gapMm', label: 'Avstand mellom figurene (mm)', type: 'range', min: 0.5, max: 20, step: 0.5, default: 3, showIf: (p) => built(p) && !single(p) },
    { key: 'peckMm', label: 'Avstand mellom hakkene (mm)', type: 'range', min: 0.5, max: 4, step: 0.05, default: 1, showIf: (p) => isShaped(p) && ['peck', 'dots', 'paint'].includes(p.look) },
    { key: 'slab', label: 'Kant rundt berget', type: 'checkbox', default: false, showIf: isShaped },
    { key: 'waves', label: 'Bølger under skipene', type: 'checkbox', default: false, showIf: isShaped, help: 'Fantasi: bølgelinjer er ikke vanlige på ekte felt.' },

    ...photoFields({ heading: 'Lese figurene i fotoet', area: 'whole', grow: 'Fiktiv del: flere figurer rundt fotoet' }).flatMap((f) => (f.key === 'sensitivity' ? [...culturePhotoFields('side'), f] : [f])),
    ...fillFields('rockFill'),
  ],
};

const SHIPS = ['ship', 'lateShip', 'boat'];

function make(p, b, { alone, avoid = null }) {
  const seed = Math.round(p.rockVariation) * 71;
  const rng = createRng(seed);
  const noise = createNoise(seed);
  const level = Number(p.detail);
  const natural = p.naturalPct / 100;
  const plate = ROCK_PLATES[p.figure];
  const n = plate ? 0 : alone ? 1 : Math.round(p.count);
  const mix = MIXES[p.figure];
  const kinds = Array.from({ length: n }, (_, i) => (mix ? mix[(i + Math.round(p.rockVariation) - 1) % mix.length] : p.figure));
  const inner = p.slab ? { x: b.x + b.w * 0.06, y: b.y + b.h * 0.06, w: b.w * 0.88, h: b.h * 0.88 } : b;
  const figures = kinds.map((kind, i) => {
    const list = rockFigure(kind, { rng: createRng(seed + 11 + i * 17), natural, fantasy: p.fantasy / 100, form: p.fantasy > 0 ? p.fantasyForm : '' })
      .map((s) => ({ ...s, r: typeof s.r === 'number' ? s.r * (p.widthPct / 100) : s.r.map((v) => v * (p.widthPct / 100)) }));
    const box = strokeBox(list);
    // Midtstill, så dreining og speiling skjer rundt midten
    return { kind, list: moveStrokes(list, { x: -(box[0] + box[2]) / 2, y: -(box[1] + box[3]) / 2 }), w: box[2] - box[0], h: box[3] - box[1] };
  });
  let spots;
  if (n === 0) spots = [];
  else if (n === 1) {
    const f = figures[0];
    const k = Math.min(inner.w / f.w, inner.h / f.h) * 0.86;
    spots = [{ x: inner.x + inner.w / 2, y: inner.y + inner.h / 2, k, turn: 0, flip: false }];
  } else {
    // Omtrent halve flaten dekkes av rammene rundt figurene
    const sum = figures.reduce((s, f) => s + f.w * f.h * FIGURE_SIZE[f.kind] ** 2, 0);
    const base = Math.sqrt((inner.w * inner.h * (avoid ? 0.28 : 0.5)) / sum) * (p.sizePct / 100);
    const things = figures.map((f) => ({ size: base * FIGURE_SIZE[f.kind] * (1 + rng.range(-0.3, 0.3) * natural), pts: f.list.flatMap((s) => flow(s, 3)) }));
    spots = scatter(inner, things, { rng, gap: p.gapMm, lean: 0.22 * natural, avoid });
  }

  const out = { main: [], pecks: [], paint: [], echo: [], rock: [], waves: [], cells: [], solids: [], slab: [] };
  const regions = [];
  const all = [];
  const worn = (x, y) => p.wearPct === 0 || noise.simplex2(x * 0.045 + 40, y * 0.045) * 0.5 + noise.simplex2(x * 0.2, y * 0.2 + 90) * 0.5 < 0.95 - 1.5 * (p.wearPct / 100);
  const keep = (lines) => (p.wearPct === 0 ? lines : divide(lines, worn, 0.6).yes);
  // Et sporet felt står slik det står på berget: ingen figur flyttes, dreies eller jevnes ut
  for (const region of plate ? plateRegions(plate, inner) : []) {
    regions.push(region);
    if (p.look !== 'dots') out.main.push(...keep(region));
  }
  figures.forEach((f, i) => {
    const s = spots[i];
    if (!s) return;
    const list = moveStrokes(f.list, s);
    const size = Math.max(f.w, f.h) * s.k;
    const cell = Math.max(0.16, Math.min(0.5, size / 260));
    const rough = Math.min(p.edgeMm, size * 0.012);
    const g = formField(list, { cell, reach: 0.5, wobble: rough > 0 ? (x, y) => rough * (0.7 * noise.simplex2(x / 2.6, y / 2.6) + 0.5 * noise.simplex2(x / 0.9, y / 0.9 + 50)) : null });
    const own = formRegions(g, 0, 0.25);
    regions.push(...own);
    if (p.look === 'line') out.main.push(...keep(list.map((q) => (q.pts.length > 1 ? middle(q) : circle(...q.pts[0], (typeof q.r === 'number' ? q.r : q.r[0]) * 0.6)))));
    else if (p.look !== 'dots') out.main.push(...keep(own.flat()));
    all.push(...list);
    if (p.waves && SHIPS.includes(f.kind)) out.waves.push(...waves(s, f, rng));
  });
  if (!plate && p.fantasy > 0 && p.fantasyForm === 'echo' && all.length) {
    // Alle figurene i samme felt, så omrissene møtes i stedet for å krysse hverandre
    const [times, step] = [Math.round(1 + (p.fantasy / 100) * 7), Math.max(1.6, Math.min(b.w, b.h) * 0.013)];
    const g = formField(all, { cell: 0.6, reach: times * step + 1 });
    for (let k = 1; k <= times; k++) out.echo.push(...levelRings(g, -k * step, 3));
  }
  out.waves = cutAway(out.waves, regions.map((q) => ({ ring: q[0] })), 2);
  if (p.look === 'paint') for (const q of regions) out.paint.push(...keep(fillRings(q, { pattern: 'parallel', spacingMm: Math.max(0.35, p.peckMm * 0.55), angleDeg: 78 + rng.range(-8, 8) }, rng, noise)));
  if (level > 1 && (p.look === 'peck' || p.look === 'dots')) out.pecks = keep(pecks(regions, p.peckMm * [1, 1.25, 1, 0.8][level - 1], rng));
  // Montelius tegnet ikke sprekkene i berget på Tegneby, så det sporede feltet får dem først på nivå 4.
  if (level > (plate ? 3 : 2)) out.rock = cutAway(surface(b, level, noise, rng), regions.map((q) => ({ ring: q[0] })), 1.5);
  if (p.slab) {
    const box = [inner.x, inner.y, inner.x + inner.w, inner.y + inner.h];
    out.rock = [stoneAround(b, [{ ring: [[b.x, b.y], [b.x, b.y], [b.x, b.y]], box }], seed + 5, 1)[0], ...out.rock.flatMap((pl) => divide([pl], (x, y) => x > inner.x && y > inner.y && x < inner.x + inner.w && y < inner.y + inner.h, 1).yes)];
  }
  out.cells = regions;
  if (isLit(p)) out.solids = relief(regions.map((rings) => ({ rings })), { sign: -1 });
  return out;
}

const circle = (x, y, r) => Array.from({ length: 25 }, (_, i) => [x + Math.cos((i / 24) * Math.PI * 2) * r, y + Math.sin((i / 24) * Math.PI * 2) * r]);

/** Korte hakk etter meiselen, jevnt fordelt men aldri på rekke. */
function pecks(regions, gap, rng) {
  const out = [];
  for (const rings of regions) {
    const m = rings[0].reduce((q, [x, y]) => [Math.min(q[0], x), Math.min(q[1], y), Math.max(q[2], x), Math.max(q[3], y)], [Infinity, Infinity, -Infinity, -Infinity]);
    let row = 0;
    for (let y = m[1]; y < m[3]; y += gap * 0.87, row++) for (let x = m[0] + (row % 2) * gap * 0.5; x < m[2]; x += gap) {
      const [u, v] = [x + rng.range(-0.38, 0.38) * gap, y + rng.range(-0.38, 0.38) * gap];
      const [a, l] = [rng.range(0, Math.PI), rng.range(0.12, 0.3)];
      const [c, s] = [Math.cos(a) * l, Math.sin(a) * l];
      if (insideRings(rings, u - c, v - s) && insideRings(rings, u + c, v + s)) out.push([[u - c, v - s], [u + c, v + s]]);
    }
  }
  return out;
}

/** Lange sprekker i berget, og fine striper etter isen som alle går samme vei. */
function surface(b, level, noise, rng) {
  const out = [];
  const main = rng.range(-0.5, 0.2);
  for (let i = 0; i < 4; i++) {
    let a = i % 3 === 2 ? main + 1.3 : main + rng.range(-0.15, 0.15);
    const pl = [i % 3 === 2 ? [b.x + rng.random() * b.w, b.y] : [b.x, b.y + b.h * ((i + rng.range(0.2, 0.9)) / 4)]];
    while (pl.length < 500) {
      const [x, y] = pl.at(-1);
      if (x < b.x - 1 || y < b.y - 1 || x > b.x + b.w + 1 || y > b.y + b.h + 1) break;
      a += rng.range(-0.2, 0.2) + ((i % 3 === 2 ? main + 1.3 : main) - a) * 0.12;
      const l = rng.range(1.2, 3.4);
      pl.push([x + Math.cos(a) * l, y + Math.sin(a) * l]);
      if (rng.random() < 0.012) break;
    }
    out.push(pl);
  }
  if (level > 3) {
    const [c, s] = [Math.cos(main + 0.25), Math.sin(main + 0.25)];
    const many = Math.round((b.w * b.h) / 90);
    for (let i = 0; i < many; i++) {
      const [x, y] = [b.x + rng.random() * b.w, b.y + rng.random() * b.h];
      if (noise.simplex2(x * 0.012, y * 0.012) < -0.1) continue;
      const l = rng.range(4, 26);
      out.push([[x, y], [x + c * l, y + s * l]]);
    }
  }
  return out;
}

/** Bølgelinjer under et skip. */
function waves(s, f, rng) {
  const w = f.w * s.k;
  return [0, 1, 2].map((j) => {
    const [from, to] = [-w / 2 + rng.range(0, 0.12) * w, w / 2 - rng.range(0, 0.12) * w];
    const y = (f.h * s.k) / 2 + w * (0.05 + j * 0.045);
    return Array.from({ length: 61 }, (_, i) => {
      const u = from + ((to - from) * i) / 60;
      const v = y + Math.sin((i / 60) * Math.PI * 14 + j * 1.3) * w * 0.012;
      return [s.x + u * Math.cos(s.turn) - v * Math.sin(s.turn), s.y + u * Math.sin(s.turn) + v * Math.cos(s.turn)];
    });
  });
}

export const generate = naturePattern({
  parts: [['main', 'Figurer'], ['pecks', 'Hakk', '#6b6259'], ['paint', 'Maling', '#a3341f'], ['echo', 'Gjentatte omriss', '#8a5a2b'], ['rock', 'Berg', '#8d9298'], ['waves', 'Bølger', '#1f6f8b']],
  make, read: readCulture, kind: 'carving', fillKey: 'rockFill', seedKey: 'rockVariation', minCell: 1.5, photoRelief: { sign: -1 },
});
