// generators/coins.js
// Mynter og brakteater: runde relieff med motiv, perlerand og omskrift. Tegnes del for del, eller leses fra et foto.

import { COIN_KINDS, isGold, motif } from '../core/coinMotifs.js';
import { culturePhotoFields, readCulture } from '../core/culturePhoto.js';
import { gridSpots } from '../core/gridSpots.js';
import { isLit, lightFields } from '../core/light.js';
import { fillFields, isPhoto, isShaped, naturePattern, photoFields } from '../core/naturePattern.js';
import { createNoise } from '../core/noise.js';
import { surfaceGrows } from '../core/photoSurface.js';
import { createRng } from '../core/prng.js';
import { relief } from '../core/relief.js';
import { textOnArc, textWidth } from '../core/strokeFont.js';
import { formField, formRegions, moveStrokes } from '../core/strokeForm.js';
import { weave } from '../core/weave.js';
import { cutAway } from '../core/woodDetails.js';
import { divide } from '../core/woodFiction.js';

const TAU = Math.PI * 2;
export const COIN_FANTASIES = ['turns', 'rings', 'melt'];
const MIXES = { silver: ['triquetra', 'cross', 'king', 'ship', 'hollow'], gold: ['bractC', 'bractD', 'bractA', 'bractB'], all: COIN_KINDS };
const LABELS = {
  triquetra: 'Mynt med treenighetsknute, som på 1000-tallet', cross: 'Mynt med dobbelt kors', king: 'Mynt med kronet konge', ship: 'Mynt med skip og seil', hollow: 'Brakteatmynt fra middelalderen, preget på én side',
  bractA: 'Gullbrakteat type A: hode', bractB: 'Gullbrakteat type B: mennesker', bractC: 'Gullbrakteat type C: hode over et dyr', bractD: 'Gullbrakteat type D: dyr i slyng',
  silver: 'Ulike mynter på samme ark', gold: 'Ulike gullbrakteater på samme ark', all: 'Alle typene på samme ark',
};
const FORMS = { turns: 'Motivet gjentas rundt midten', rings: 'Border i mange ringer utover', melt: 'Mynten smelter' };
const BORDERS = { kind: 'Slik typen vanligvis har', pearls: 'Perler', twist: 'Tvunnet snor', stamps: 'Stemplede trekanter og buer', none: 'Ingen' };
const many = (p) => isShaped(p) && p.count > 1;

export const meta = {
  id: 'coins',
  name: 'Mynter og brakteater',
  category: 'Natur og kultur',
  seedless: true, // «Variant av pregingen» bestemmer i stedet
  usesImage: isPhoto,
  wholeSheet: surfaceGrows,
  readsRawImage: true,
  maxLayers: 12,
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Mynt med treenighetsknute', params: {} },
    { name: 'Gullbrakteat med hempe', params: { coin: 'bractC' } },
    { name: 'Dyr i slyng', params: { coin: 'bractD', border: 'stamps' } },
    { name: 'Funn av ulike mynter', params: { coin: 'all', count: 12, wearPct: 18, cut: 'some' } },
    { name: 'Relieff med lys fra siden', params: { coin: 'king', shade: 'form' } },
    { name: 'Fantasi med gjentatt motiv', params: { coin: 'bractD', fantasy: 60 } },
    { name: 'Eget foto av en mynt', params: { source: 'photo' } },
  ],
  params: [
    { key: 'source', label: 'Myntene kommer fra', type: 'select', options: ['drawn', 'photo'], labels: { drawn: 'Regnes ut', photo: 'Leses fra et foto' }, default: 'drawn', help: 'Ta bildet rett ovenfra uten blits, med mykt lys fra siden. Bilder fra museer har egne vilkår, og noen krever at fotografen nevnes.' },
    { key: 'coin', label: 'Type', type: 'select', options: [...COIN_KINDS, ...Object.keys(MIXES)], labels: LABELS, default: 'triquetra', onPick: { silver: { count: { min: 5 } }, gold: { count: { min: 4 } }, all: { count: { min: 9 } } }, showIf: isShaped, help: 'Typene følger kildene, men motivene er tegnet for programmet. Penger som er i bruk i dag, er ikke med, fordi motivene kan være vernet.' },
    { key: 'legend', label: 'Tekst rundt kanten', type: 'text', default: 'URTICA OPENPLOT', maxLength: 60, showIf: isShaped, noRandom: true },
    {
      key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3', '4'],
      labels: { 1: 'Nivå 1: kant og motiv', 2: 'Nivå 2: også perler og tekst', 3: 'Nivå 3: også fine linjer', 4: 'Nivå 4: også riper' }, default: '3', noRandom: true,
      help: 'Nivå 1 passer til tykk tusj eller mange mynter. Nivå 4 passer til en tynn penn og en stor mynt.',
    },
    { key: 'count', label: 'Antall mynter', type: 'range', min: 1, max: 40, step: 1, default: 1, showIf: isShaped },
    { key: 'coinVariation', label: 'Variant av pregingen', type: 'range', min: 1, max: 99, step: 1, default: 1, showIf: isShaped },
    { key: 'fantasy', label: 'Fra virkelighet til fantasi (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, showIf: isShaped },
    { key: 'fantasyForm', label: 'Slags fantasi', type: 'select', options: COIN_FANTASIES, labels: FORMS, default: 'turns', showIf: (p) => isShaped(p) && p.fantasy > 0 },

    ...lightFields(),

    { type: 'heading', label: 'Kant, slitasje og størrelse' },
    { key: 'border', label: 'Bord rundt motivet', type: 'select', options: Object.keys(BORDERS), labels: BORDERS, default: 'kind', showIf: isShaped },
    { key: 'pearls', label: 'Antall perler i randen', type: 'range', min: 20, max: 120, step: 1, default: 64, showIf: (p) => isShaped(p) && ['kind', 'pearls', 'stamps'].includes(p.border) },
    { key: 'loop', label: 'Hempe på gullbrakteatene', type: 'checkbox', default: true, showIf: (p) => isShaped(p) && (isGold(p.coin) || p.coin in MIXES) },
    { key: 'naturalPct', label: 'Naturlig variasjon (%)', type: 'range', min: 0, max: 200, step: 5, default: 70, showIf: isShaped, help: 'Håndlagde mynter er aldri helt runde, og stempelet traff sjelden midt på.' },
    { key: 'wearPct', label: 'Slitasje (%)', type: 'range', min: 0, max: 90, step: 1, default: 4, showIf: isShaped },
    { key: 'cut', label: 'Delte mynter', type: 'select', options: ['none', 'some', 'half', 'quarter'], labels: { none: 'Nei', some: 'Noen er delt', half: 'Halve mynter', quarter: 'Kvarte mynter' }, default: 'none', showIf: isShaped, help: 'Mynter ble klippet i to eller fire for å gi vekslepenger.' },
    { key: 'turnDeg', label: 'Drei myntene (°)', type: 'range', min: -180, max: 180, step: 1, default: 0, showIf: isShaped },
    { key: 'airPct', label: 'Luft mellom myntene (%)', type: 'range', min: 0, max: 60, step: 1, default: 8, showIf: many },

    ...photoFields({ heading: 'Lese mynten i fotoet', area: 'auto', grow: 'Fiktiv del: flere mynter rundt fotoet' }).flatMap((f) => (f.key === 'sensitivity' ? [...culturePhotoFields('side'), f] : [f])),
    ...fillFields('coinFill'),
  ],
};

const circle = (r, n = 120, x = 0, y = 0) => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(((i % n) / n) * TAU) * r, y + Math.sin(((i % n) / n) * TAU) * r]);

/** Alt på én mynt i mm rundt (0, 0). R: radius. */
function coin(kind, p, R, rng, seed) {
  const level = Number(p.detail);
  const natural = p.naturalPct / 100;
  const noise = createNoise(seed);
  const gold = isGold(kind);
  const f = p.fantasy / 100;
  const rings = f > 0 && p.fantasyForm === 'rings' ? Math.round(1 + f * 5) : 0;
  const out = { main: [], motif: [], text: [], border: [], fine: [], cells: [], disc: null };
  // Stempelet: alt som ble slått, ligger litt skjevt på emnet
  const shift = kind === 'hollow' || gold ? 0.01 : 0.03;
  const [sx, sy] = [rng.range(-1, 1) * shift * R * natural, rng.range(-1, 1) * shift * R * natural];
  const uneven = (gold ? 0.006 : 0.022) * natural;
  const disc = circle(1, 200).map(([x, y]) => {
    const k = R * (1 + uneven * (noise.simplex2(x * 1.4, y * 1.4) + 0.4 * noise.simplex2(x * 5, y * 5)));
    return [x * k, y * k];
  });
  out.disc = disc;
  out.main.push(disc);
  if (gold || kind === 'hollow') out.main.push(circle(R * 0.955, 120, sx * 0.5, sy * 0.5));

  const kindBorder = p.border === 'kind' ? (gold ? 'stamps' : 'pearls') : p.border;
  const outer = R * (gold || kind === 'hollow' ? 0.9 : 0.93);
  const words = level > 1 && !gold && kind !== 'hollow' && p.legend.trim() ? p.legend.trim() : '';
  let inner = outer;
  const bead = (r, n, size) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const q = circle(size * (1 + rng.range(-0.12, 0.12) * natural), 10, sx + Math.cos(a) * r, sy + Math.sin(a) * r);
      out.border.push(q);
      out.cells.push([q]);
    }
  };
  const beads = (r) => {
    // Perlene er minst 0,35 mm, og er det ikke plass til alle, blir det færre
    const size = Math.max(0.35, Math.min(R * 0.03, (TAU * r) / p.pearls / 2.6));
    bead(r, Math.max(8, Math.min(Math.round(p.pearls * (r / outer)), Math.floor((TAU * r) / (size * 2.3)))), size);
    return size;
  };
  if (level > 1 && kindBorder !== 'none') {
    if (kindBorder === 'twist') {
      const [w, n] = [R * 0.035, Math.round(Math.min(p.pearls, (TAU * outer) / 1.1))];
      out.border.push(circle(outer + w, 120, sx, sy), circle(outer - w, 120, sx, sy));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        out.border.push([-1, -0.4, 0.4, 1].map((t) => [sx + Math.cos(a + (t * 2.2) / n) * (outer + t * w * 0.92), sy + Math.sin(a + (t * 2.2) / n) * (outer + t * w * 0.92)]));
      }
      inner = outer - w * 1.9;
    } else {
      const s = beads(outer);
      inner = outer - s * 2.4;
      if (kindBorder === 'stamps') {
        const n = Math.max(12, Math.min(Math.round(p.pearls * 0.55), Math.floor((TAU * inner) / 2.4)));
        const h = Math.min(R * 0.085, (TAU * inner) / n) * 0.9;
        out.border.push(circle(inner, 120, sx, sy));
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU;
          const half = (TAU / n) * 0.36;
          const q = (r, d) => [sx + Math.cos(a + d) * r, sy + Math.sin(a + d) * r];
          const tri = [q(inner - h * 0.2, -half), q(inner - h, 0), q(inner - h * 0.2, half), q(inner - h * 0.2, -half)];
          out.border.push(tri);
          out.cells.push([tri]);
        }
        inner -= h * 1.35;
        out.border.push(circle(inner, 120, sx, sy));
        inner -= R * 0.02;
      }
    }
  }
  for (let k = 0; k < rings && inner > R * 0.32; k++) {
    const h = R * 0.075;
    const n = Math.round(((TAU * inner) / h) * 0.6);
    if (k % 3 === 0) out.border.push(Array.from({ length: n * 8 + 1 }, (_, i) => [sx + Math.cos((i / (n * 8)) * TAU) * (inner - h / 2 + Math.sin((i / 8) * TAU) * h * 0.4), sy + Math.sin((i / (n * 8)) * TAU) * (inner - h / 2 + Math.sin((i / 8) * TAU) * h * 0.4)]));
    else if (k % 3 === 1) bead(inner - h / 2, n, h * 0.3);
    else for (let i = 0; i < n; i++) out.border.push(Array.from({ length: 9 }, (_, j) => [sx + Math.cos(((i + j / 8) / n) * TAU) * (inner - h * 0.9 + Math.sin((j / 8) * Math.PI) * h * 0.75), sy + Math.sin(((i + j / 8) / n) * TAU) * (inner - h * 0.9 + Math.sin((j / 8) * Math.PI) * h * 0.75)]));
    out.border.push(circle(inner - h, 120, sx, sy));
    inner -= h * 1.12;
  }
  if (words) {
    // Teksten fyller hele ringen. Er den lang, blir bokstavene mindre.
    const text = `${words}  +  `;
    let size = R * 0.13;
    const round = TAU * (inner - size * 1.15);
    const wide = textWidth(text, size);
    if (wide > round) size *= round / wide;
    if (size > 1.2) {
      const r = inner - size * 1.28;
      const letters = Array.from(text);
      const need = textWidth(text, size);
      const space = Math.max(0, (TAU * r - need) / letters.length);
      out.text.push(...textOnArc(text, sx, sy, r, 0, size, { letterSpacing: Math.min(space, size * 1.4) }));
      inner = r - size * 0.3;
      inner -= kindBorder === 'pearls' || kindBorder === 'stamps' ? beads(inner - R * 0.02) * 2.6 : (out.border.push(circle(inner, 120, sx, sy)), R * 0.02);
    }
  }

  const m = motif(kind, { rng: createRng(seed + 5), natural });
  const times = f > 0 && p.fantasyForm === 'turns' ? Math.round(2 + f * 5) : 1;
  const k = inner * (kind === 'king' ? 1.14 : kind === 'triquetra' ? 1.08 : 0.98) * (times > 1 ? 0.46 : 1);
  const regions = [];
  for (let t = 0; t < times; t++) {
    const a = (t / times) * TAU;
    const [ox, oy] = times > 1 ? [Math.sin(a) * inner * 0.52, -Math.cos(a) * inner * 0.52] : [0, 0];
    const size = times > 3 ? k * (3.4 / times) ** 0.7 : k;
    const [c, s] = [Math.cos(a) * size, Math.sin(a) * size];
    const go = (l) => l.map(([x, y]) => [sx + ox + x * c - y * s, sy + oy + x * s + y * c]);
    const own = m.strokes.length ? formRegions(formField(moveStrokes(m.strokes, { x: sx + ox, y: sy + oy, k: size, turn: a }), { cell: Math.max(0.12, size / 170), wobble: (x, y) => 0.005 * size * natural * noise.simplex2((x / size) * 7, (y / size) * 7) }), 0, 0.15) : [];
    const covers = own.map((q) => ({ ring: q[0] }));
    if (m.bands.length) {
      const w = weave(m.bands.map((b) => ({ ...b, pts: go(b.pts), width: (u) => b.width(u) * size })));
      out.motif.push(...cutAway(w.edges, covers, 0.3));
      if (level > 2) out.fine.push(...cutAway(w.middles, covers, 0.3));
      regions.push(...w.cells.map((q) => [q]));
    }
    out.motif.push(...own.flat(), ...cutAway(m.lines.map(go), covers, 0.3), ...m.holes.map(go));
    if (level > 2) out.fine.push(...cutAway(m.fine.map(go), covers, 0.3));
    regions.push(...own);
  }
  if (times > 1) out.motif.push(circle(inner * 0.1, 40, sx, sy));
  out.cells.push(...regions);
  if (level > 3) for (let i = 0; i < 26; i++) {
    const [a, d, b, l] = [rng.range(0, TAU), Math.sqrt(rng.random()) * 0.92, rng.range(0, Math.PI), rng.range(0.03, 0.16)];
    out.fine.push([[Math.cos(a) * d * R, Math.sin(a) * d * R], [Math.cos(a) * d * R + Math.cos(b) * l * R, Math.sin(a) * d * R + Math.sin(b) * l * R]]);
  }
  if (gold && p.loop) {
    const [w, h] = [R * 0.17, R * 0.2];
    const y = -R * 0.985;
    out.main.push([[-w, y + R * 0.02], [-w, y - h], [w, y - h], [w, y + R * 0.02]]);
    for (const x of [-0.62, 0, 0.62]) out.border.push([[x * w, y], [x * w, y - h]]);
  }
  return out;
}

function make(p, b, { alone, avoid = null }) {
  const seed = Math.round(p.coinVariation) * 53;
  const n = alone ? 1 : Math.round(p.count);
  const mix = MIXES[p.coin];
  const out = { main: [], motif: [], text: [], border: [], fine: [], cells: [], solids: [] };
  const spots = gridSpots(b, n, 1, n > 1 ? 1 - p.airPct / 100 : 1);
  const plates = [];
  spots.forEach((spot, i) => {
    const kind = mix ? mix[(i + Math.round(p.coinVariation) - 1) % mix.length] : p.coin;
    const rng = createRng(seed + i * 31);
    const looped = isGold(kind) && p.loop;
    const least = Math.min(spot.w, looped ? spot.h / 1.1 : spot.h) / 2;
    const natural = p.naturalPct / 100;
    const R = least * 0.96 * (n > 1 ? 1 - Math.min(0.3, 0.14 * natural * rng.random()) : 1);
    if (R < 2) return;
    const noise = createNoise(seed + i * 31 + 7);
    const q = coin(kind, p, R, rng, seed + i * 31);
    const cy = spot.y + (looped ? R * 0.1 : 0);
    const turn = (p.turnDeg * Math.PI) / 180 + (n > 1 && !looped ? rng.range(-0.35, 0.35) * natural : 0);
    const melt = p.fantasy > 0 && p.fantasyForm === 'melt' ? p.fantasy / 100 : 0;
    const go = (l) => l.map(([x, y]) => {
      if (melt) {
        const low = Math.max(0, y / R + 0.35);
        const [x0, y0] = [x, y];
        x += R * melt * 0.07 * noise.simplex2(x0 / R, (y0 / R) * 0.8) * (0.4 + low);
        y += R * melt * (low * low * (0.06 + 0.13 * noise.simplex2((x0 / R) * 1.5, 4)) - 0.12);
      }
      return [spot.x + x * Math.cos(turn) - y * Math.sin(turn), cy + x * Math.sin(turn) + y * Math.cos(turn)];
    });
    // Delte mynter: bare den ene siden av et snitt gjennom midten
    const share = p.cut === 'some' ? (rng.random() < 0.3 ? (rng.random() < 0.6 ? 'half' : 'quarter') : 'none') : p.cut;
    const a = rng.range(0, TAU);
    const keepIn = share === 'none' ? null : (x, y) => {
      const [u, v] = [x * Math.cos(a) + y * Math.sin(a), -x * Math.sin(a) + y * Math.cos(a)];
      return u > R * 0.012 * noise.simplex2(v / 3, 1) && (share === 'half' || v > R * 0.012 * noise.simplex2(u / 3, 9));
    };
    const worn = (x, y) => p.wearPct === 0 || noise.simplex2((x / R) * 1.7, (y / R) * 1.7 + 20) * 0.7 + noise.simplex2(x / 1.4, y / 1.4) * 0.3 < 0.92 - 1.4 * (p.wearPct / 100);
    const clean = (l, rub) => {
      let list = keepIn ? divide(l, keepIn, 0.2).yes : l;
      if (rub && p.wearPct) list = divide(list, worn, 0.4).yes;
      return list.map(go);
    };
    for (const key of ['main', 'motif', 'text', 'border', 'fine']) out[key].push(...clean(q[key], key !== 'main'));
    let rim = [go(q.disc)];
    if (keepIn) {
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const at = (u, v) => [u * c - v * s, u * s + v * c];
      const edge = q.disc.slice(1).map(([x, y]) => [x, y, Math.atan2(-x * s + y * c, x * c + y * s)]).filter((e) => (share === 'half' ? Math.abs(e[2]) < Math.PI / 2 : e[2] > 0 && e[2] < Math.PI / 2)).sort((e, g) => e[2] - g[2]).map(([x, y]) => [x, y]);
      const cutLine = Array.from({ length: 24 }, (_, k) => k / 23);
      const far = Math.hypot(...edge.at(-1));
      const near = Math.hypot(...edge[0]);
      const back = share === 'half' ? cutLine.map((t) => at(0, far - (far + near) * t)) : [...cutLine.map((t) => at(0, far * (1 - t))), ...cutLine.map((t) => at(near * t, 0))];
      rim = [go([...edge, ...back, edge[0]])];
      out.main.push(go(back));
    }
    const inside = (set) => !keepIn || set[0].every(([x, y]) => keepIn(x, y));
    const cells = q.cells.filter(inside).map((set) => set.map(go));
    out.cells.push(...cells);
    plates.push({ rings: rim }, ...cells.map((rings) => ({ rings })));
  });
  if (avoid) for (const key of ['main', 'motif', 'text', 'border', 'fine']) out[key] = out[key].filter((l) => l.every(([x, y]) => x < avoid.x || y < avoid.y || x > avoid.x + avoid.w || y > avoid.y + avoid.h));
  if (isLit(p)) out.solids = relief(plates, { round: 1.6 });
  return out;
}

export const generate = naturePattern({
  parts: [['main', 'Kant'], ['motif', 'Motiv', '#5a3d1e'], ['text', 'Tekst', '#1f2a44'], ['border', 'Bord', '#8a6a3c'], ['fine', 'Fine linjer', '#8a7d6c']],
  make, read: readCulture, kind: 'coin', fillKey: 'coinFill', seedKey: 'coinVariation', minCell: 1, photoRelief: { round: 1.6 },
});
