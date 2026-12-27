// generators/statues.js
// Statuer og gjenstander i rommet, tegnet med streker som i et kobberstikk. Figurene er modellert for programmet
// (core/statues.js), eller formen leses fra lys og skygge i et foto.

import { engrave } from '../core/engrave.js';
import { gridSpots } from '../core/gridSpots.js';
import { gaussianBlur } from '../core/imageFilters.js';
import { isLit, darkness, lightFields, lightFrom } from '../core/light.js';
import { fillFields, isPhoto, isShaped, naturePattern, photoFields } from '../core/naturePattern.js';
import { createNoise } from '../core/noise.js';
import { cellAt } from '../core/photoPlace.js';
import { readSurface, surfaceGrows } from '../core/photoSurface.js';
import { createRng } from '../core/prng.js';
import { bodyOf, edges, sculpt } from '../core/sculpt.js';
import { STATUES, statueSkin } from '../core/statues.js';
import { divide } from '../core/woodFiction.js';

export const STATUE_KINDS = ['bust', 'woman', 'figure', 'horse', 'cat', 'owl', 'column', 'urn', 'knot'];
export const STATUE_FANTASIES = ['twist', 'slices', 'melt'];
const LABELS = {
  bust: 'Byste med krøllete hår', woman: 'Byste med oppsatt hår', figure: 'Skikkelse i kjole med folder', horse: 'Hestehode', cat: 'Sittende katt', owl: 'Ugle på en stein',
  column: 'Søyle med riller', urn: 'Urne med hanker', knot: 'Knute, en fri form', all: 'Alle på samme ark',
};
const FORMS = { twist: 'Statuen vris rundt seg selv', slices: 'Skiver som er skjøvet til siden', melt: 'Statuen smelter' };
const STYLES = { none: 'Bare omriss', form: 'Gravyr: streker som følger formen', waves: 'Bølger som vokser i skyggen', rings: 'Vannrette skiver', dots: 'Prikker' };
const lined = (p) => p.shade === 'form' || p.shade === 'rings';

export const meta = {
  id: 'statues',
  name: 'Statuer',
  category: 'Natur og kultur',
  seedless: true, // «Variant av statuen» bestemmer i stedet
  usesImage: isPhoto,
  wholeSheet: surfaceGrows,
  readsRawImage: true,
  maxLayers: 12,
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Byste i kobberstikk', params: {} },
    { name: 'Søyle med lys fra siden', params: { statue: 'column', lightDeg: 270, lightHeightDeg: 30 } },
    { name: 'Hestehode i bølger', params: { statue: 'horse', shade: 'waves' } },
    { name: 'Ugle med prikker', params: { statue: 'owl', shade: 'dots', shadeSpacingMm: 0.6 } },
    { name: 'Gammel og slitt', params: { statue: 'urn', wearPct: 45 } },
    { name: 'Fantasi: vridd byste', params: { statue: 'woman', fantasy: 60 } },
    { name: 'Eget foto av en statue', params: { source: 'photo' } },
  ],
  params: [
    { key: 'source', label: 'Statuen kommer fra', type: 'select', options: ['drawn', 'photo'], labels: { drawn: 'Regnes ut', photo: 'Leses fra et foto' }, default: 'drawn', noRandom: true, help: 'Nyere statuer er vernet til 70 år etter at kunstneren døde. Da trengs det lov for å bruke en tegning av statuen til annet enn deg selv.' },
    { key: 'statue', label: 'Statue', type: 'select', options: [...STATUE_KINDS, 'all'], labels: LABELS, default: 'bust', onPick: { all: { count: { min: 9 } } }, showIf: isShaped, help: 'Figurene er laget for programmet. Ingen bestemt statue er tegnet av.' },
    {
      key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3', '4'],
      labels: { 1: 'Nivå 1: omriss og én strekretning', 2: 'Nivå 2: også kanter inni, to strekretninger', 3: 'Nivå 3: tre strekretninger', 4: 'Nivå 4: fire strekretninger, og tykkere strek i skyggen' }, default: '2', noRandom: true,
      help: 'Flere strekretninger gir mørkere skygger, som i et gammelt kobberstikk. Nivå 4 passer til en tynn penn.',
    },
    { key: 'count', label: 'Antall statuer', type: 'range', min: 1, max: 12, step: 1, default: 1, showIf: isShaped },
    { key: 'statueVariation', label: 'Variant av statuen', type: 'range', min: 1, max: 99, step: 1, default: 1, showIf: isShaped },
    { key: 'fantasy', label: 'Fra virkelighet til fantasi (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, showIf: isShaped },
    { key: 'fantasyForm', label: 'Slags fantasi', type: 'select', options: STATUE_FANTASIES, labels: FORMS, default: 'twist', showIf: (p) => isShaped(p) && p.fantasy > 0 },

    ...lightFields(undefined, { shade: 'form' }).filter((f) => f.key !== 'castShadow').map((f) => {
      if (f.key === 'shade') return { ...f, label: 'Tegnes med', options: Object.keys(STYLES), labels: STYLES };
      if (f.key === 'lightDeg' || f.key === 'lightHeightDeg') return { ...f, showIf: (p) => isShaped(p) && isLit(p) };
      if (f.key === 'shadeAngleDeg') return { ...f, showIf: (p) => p.shade === 'form' || p.shade === 'waves' };
      return f;
    }),
    { key: 'bulgePct', label: 'Hvor mye strekene buer med formen (%)', type: 'range', min: 0, max: 150, step: 5, default: 80, showIf: (p) => isLit(p) && p.shade !== 'dots' },
    { key: 'penMm', label: 'Pennebredde (mm)', type: 'range', min: 0.1, max: 1, step: 0.05, default: 0.3, showIf: (p) => p.shade === 'waves' || (p.shade === 'form' && p.detail === '4'), help: 'Holder bølgene fra hverandre, og legger strekene tett inntil hverandre der de skal bli tykkere.' },

    { type: 'heading', label: 'Overflate, bakgrunn og størrelse' },
    { key: 'edges', label: 'Tegn omriss', type: 'checkbox', default: true, help: 'Uten omriss er det bare strekene som viser formen.' },
    { key: 'naturalPct', label: 'Naturlig variasjon (%)', type: 'range', min: 0, max: 200, step: 5, default: 70, showIf: isShaped },
    { key: 'wearPct', label: 'Slitasje (%)', type: 'range', min: 0, max: 90, step: 1, default: 0, showIf: isShaped, help: 'Vær og vind gjør flaten ru, og det som stikker ut, kan være slått av.' },
    { key: 'turnDeg', label: 'Drei statuen (°)', type: 'range', min: -80, max: 80, step: 1, default: 0, showIf: isShaped },
    { key: 'backdrop', label: 'Bakgrunn', type: 'select', options: ['none', 'lines', 'niche'], labels: { none: 'Ingen', lines: 'Vannrette streker', niche: 'Nisje i en vegg' }, default: 'none', showIf: isShaped },
    { key: 'airPct', label: 'Luft rundt statuene (%)', type: 'range', min: 0, max: 60, step: 1, default: 6, showIf: isShaped },

    ...photoFields({ heading: 'Lese statuen i fotoet', area: 'auto', grow: 'Fiktiv del: flere statuer rundt fotoet' }),
    ...fillFields('statueFill'),
  ],
};

/** Tegner strekene på et legeme inn i lagene, med det detaljnivået som er valgt. */
function strokes(out, p, body, tone, rng) {
  if (!isLit(p)) return;
  const level = Number(p.detail);
  const power = p.shadePct / 100;
  const got = engrave(body, (q, x, y) => tone(q, x, y) * power, {
    style: p.shade === 'form' ? 'lines' : p.shade, layers: level, sp: p.shadeSpacingMm, angle: (p.shadeAngleDeg * Math.PI) / 180,
    bulge: p.bulgePct / 100, swell: level === 4, pen: p.penMm, rng,
  });
  got.forEach((l, k) => out[`cut${k + 1}`].push(...l));
}

// Figuren er den samme når bare lyset flyttes, så de siste som er regnet ut, huskes
const kept = new Map();
function figure(key, build) {
  if (kept.has(key)) return kept.get(key);
  const g = build();
  kept.set(key, g);
  if (kept.size > 14) kept.delete(kept.keys().next().value);
  return g;
}

function warpOf(p, noise) {
  const f = p.fantasy / 100;
  const turn = (p.turnDeg * Math.PI) / 180;
  if (!f && !turn) return null;
  const spun = (x, z, a) => [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)];
  return (x, y, z) => {
    let a = turn;
    if (f && p.fantasyForm === 'twist') a += Math.min(0, y - 0.62) * -f * 4.2;
    if (f && p.fantasyForm === 'slices' && y < 0.7) {
      const n = Math.round(5 + f * 14);
      const k = Math.floor(y * n);
      x += Math.sin(k * 0.9) * 0.13 * f + noise.simplex2(k * 3.1, 7) * 0.09 * f;
      a += Math.sin(k * 0.6) * 0.35 * f;
    }
    if (f && p.fantasyForm === 'melt' && y < 0.72) {
      x += f * 0.1 * noise.simplex2(x * 1.6, y * 1.7) * (0.72 - y);
      y -= f * 0.22 * (0.72 - y) * (0.5 + 0.7 * noise.simplex2(x * 5, 3)) ;
    }
    if (a) [x, z] = spun(x, z, a);
    return [x, y, z];
  };
}

function make(p, b, { alone, avoid = null }) {
  const seed = Math.round(p.statueVariation) * 61;
  const out = { main: [], inner: [], cut1: [], cut2: [], cut3: [], cut4: [], back: [], cells: [] };
  const n = alone ? 1 : avoid ? Math.max(12, Math.round(p.count)) : Math.round(p.count);
  const spots = gridSpots(b, n, 1.3, 1 - p.airPct / 100);
  const light = lightFrom(p.lightDeg, p.lightHeightDeg);
  const natural = p.naturalPct / 100;
  const level = Number(p.detail);
  let i = -1;
  for (const spot of spots) {
    const k = Math.min(spot.w / 1.56, spot.h / 2.04);
    if (k < 4) continue;
    if (avoid && spot.x + k * 0.8 > avoid.x && spot.x - k * 0.8 < avoid.x + avoid.w && spot.y + k > avoid.y && spot.y - k < avoid.y + avoid.h) continue;
    i++;
    const kind = p.statue === 'all' ? STATUE_KINDS[(i + Math.round(p.statueVariation) - 1) % STATUE_KINDS.length] : p.statue;
    const warp = p.turnDeg || p.fantasy > 0;
    const cell = Math.max(warp ? 0.006 : 0.0048, 0.45 / k);
    const g = figure(JSON.stringify([kind, seed + i, natural, p.wearPct, p.turnDeg, p.fantasy, p.fantasy > 0 && p.fantasyForm, cell.toFixed(5)]), () => {
      const rng = createRng(seed + i * 17);
      const noise = createNoise(seed + i * 17);
      const v = (mid, spread) => mid + spread * natural * rng.range(-1, 1);
      const forms = STATUES[kind === 'woman' ? 'bust' : kind](v, { woman: kind === 'woman', flutes: 2 * Math.round(v(10, 2)) });
      return sculpt(forms, { box: { x: -0.8, y: -1.03, w: 1.6, h: 2.06 }, cell, warp: warpOf(p, noise), skin: statueSkin(noise, { natural, age: p.wearPct / 100 }), steps: 60 });
    });
    const body = bodyOf(g, { x: spot.x, y: spot.y, k });
    const move = (l) => l.map(([x, y]) => [spot.x + x * k, spot.y + y * k]);
    const line = edges(g, { jump: 0.04, marked: ['eye', 'iris', 'face', 'scroll'], seams: SEAMS, fine: { feather: 0.0095, wing: 0.0095 }, least: 0.03 });
    if (p.edges || !isLit(p)) {
      out.main.push(...line.outer.map(move));
      if (level > 1) out.inner.push(...line.inner.map(move));
    }
    const rings = line.outer.map(move).filter((l) => l.length > 8);
    if (rings.length) out.cells.push(...wholes(rings));
    // Mellomtonene holdes lyse, som i marmor: bare det som vender bort fra lyset, og fordypningene, blir mørkt
    strokes(out, p, body, (q) => {
      const dark = darkness(q.n, light) ** 1.2;
      return 0.05 + dark + q.deep * 10 * Math.min(1, 0.45 + dark);
    }, createRng(seed + i * 17 + 3));
    if (p.backdrop !== 'none') out.back.push(...backdrop(p, spot, k, body, light));
  }
  return out;
}

/** Omrisset av en statue, med åpningene i den som hull. */
function wholes(rings) {
  const size = (r) => Math.abs(r.reduce((s, [x, y], i) => s + x * r[(i + 1) % r.length][1] - y * r[(i + 1) % r.length][0], 0));
  const [big, ...rest] = rings.slice().sort((a, b) => size(b) - size(a));
  return [[big, ...rest.filter((r) => size(r) > size(big) * 0.002)]];
}

/** Vannrette streker bak statuen, eller en nisje med rund bue. Skyggen ligger på siden lyset kommer fra. */
function backdrop(p, spot, k, body, light) {
  const [w, top, end] = [k * 0.7, spot.y - k * 1.01, spot.y + k * 1.01];
  const gap = Math.max(1, p.shadeSpacingMm * 2.2);
  const free = (x, y) => !body.facing(x, y) && !body.facing(x - 0.6, y) && !body.facing(x + 0.6, y);
  const out = [];
  const niche = p.backdrop === 'niche';
  const half = (y) => (niche && y < top + w ? Math.sqrt(Math.max(0, w * w - (top + w - y) ** 2)) : w);
  let j = 0;
  for (let y = top + gap; y < end; y += gap / 2, j++) {
    const h = half(y);
    const row = Array.from({ length: 80 }, (_, i) => [spot.x - h + (2 * h * i) / 79, y]);
    // Annenhver strek er bare med i skyggen
    const dark = (x) => (niche ? -light[0] * ((x - spot.x) / w) * -1 + 0.15 : 0);
    out.push(...divide([row], (x, yy) => free(x, yy) && (j % 2 === 0 || dark(x) > 0.3), 0.8).yes);
  }
  if (niche) for (const r of [w, w * 1.1]) {
    const arch = Array.from({ length: 49 }, (_, i) => [spot.x - Math.cos((i / 48) * Math.PI) * r, top + w - Math.sin((i / 48) * Math.PI) * r]);
    out.push(...divide([[[spot.x - r, end], ...arch, [spot.x + r, end]]], free, 0.8).yes);
  }
  return out;
}

/** Statuen i et foto: linjene følger lys og skygge, som om lyse deler lå nærmest. */
function readStatue(p, b, img, o) {
  const got = readSurface(p, b, img, { ...o, cells: false });
  const { W, H, place, mask } = got;
  const level = Number(p.detail);
  const raw = gaussianBlur(img.grids.raw('grey'), W, H, 1.1);
  // Tonene strekkes ut innenfor motivet
  const some = [];
  for (let i = 0; i < raw.length; i += 5) if (mask[i]) some.push(raw[i]);
  some.sort((x, y) => x - y);
  const [lo, hi] = [some[Math.floor(some.length * 0.02)] ?? 0, some[Math.floor(some.length * 0.98)] ?? 1];
  const form = gaussianBlur(raw, W, H, Math.max(3, Math.min(W, H) / 70));
  const deep = Math.min(place.w, place.h) * 0.16;
  const at = (g, x, y) => {
    const u = Math.max(0, Math.min(W - 1.001, (place.flip ? W - (x - place.x) / place.perPx : (x - place.x) / place.perPx) - 0.5));
    const v = Math.max(0, Math.min(H - 1.001, (y - place.y) / place.perPx - 0.5));
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [s, t] = [u - i, v - j];
    const q = j * W + i;
    return (g[q] * (1 - s) + g[Math.min(q + 1, g.length - 1)] * s) * (1 - t) + (g[Math.min(q + W, g.length - 1)] * (1 - s) + g[Math.min(q + W + 1, g.length - 1)] * s) * t;
  };
  const facing = (x, y) => {
    const i = cellAt(place, W, H, x, y);
    return i >= 0 && mask[i] ? { n: [0, 0, 1], z: at(form, x, y) * deep, id: 0, hollow: false } : null;
  };
  const out = { cut1: [], cut2: [], cut3: [], cut4: [] };
  strokes(out, p, { box: { x: place.x, y: place.y, w: place.w, h: place.h }, facing }, (q, x, y) => 1 - (at(raw, x, y) - lo) / (hi - lo || 1), createRng(5));
  const lines = p.edges || !isLit(p);
  got.lists = [lines ? got.rims : [], lines && level > 1 ? [...got.main, ...(level > 2 ? got.side : [])] : [], out.cut1, out.cut2, out.cut3, out.cut4, []];
  got.sets = got.rims.length ? wholes(got.rims) : [];
  got.info.culture = 'statue';
  return got;
}

// Delene som får en linje der de møtes: leppene, lokkene i hår og manke, og rillene i en søyle
const SEAMS = [['lip', 'lip2'], ['hair', 'hair2'], ['mane', 'mane2'], ['shaft', 'shaft2']];
const CUTS = ['Strekretning 1', 'Strekretning 2', 'Strekretning 3', 'Strekretning 4'];
export const generate = naturePattern({
  parts: [['main', 'Omriss'], ['inner', 'Kanter inni', '#33302c'], ['cut1', CUTS[0], '#3d3a36'], ['cut2', CUTS[1], '#5a4a3a'], ['cut3', CUTS[2], '#6b5a48'], ['cut4', CUTS[3], '#7d6d5a'], ['back', 'Bakgrunn', '#8c97a3']],
  photoNames: ['Omriss', 'Kanter inni', ...CUTS, 'Bakgrunn'],
  make, read: readStatue, kind: 'statue', fillKey: 'statueFill', seedKey: 'statueVariation', minCell: 3, joined: true,
});
