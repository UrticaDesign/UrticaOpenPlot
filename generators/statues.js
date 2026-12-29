// generators/statues.js
// Statuer tegnet med streker som i et kobberstikk. De innebygde er tegnet fra frie foto (CC0) av ekte skulpturer
// (core/realStatues.js), og et eget foto leses på samme måte: trekkene fra kantene i fotoet, og strekene fra lys og skygge.

import { clipPolyline } from '../core/clipper.js';
import { engrave } from '../core/engrave.js';
import { gridSpots } from '../core/gridSpots.js';
import { applyHandDrawn, HAND_LABELS, HAND_STYLES } from '../core/handDrawn.js';
import { gaussianBlur } from '../core/imageFilters.js';
import { isLit, lightFields } from '../core/light.js';
import { meetEnds } from '../core/meetEnds.js';
import { fillFields, isPhoto, isShaped, naturePattern, photoFields } from '../core/naturePattern.js';
import { cellAt } from '../core/photoPlace.js';
import { readSurface, surfaceGrows } from '../core/photoSurface.js';
import { preciseLines } from '../core/preciseLines.js';
import { createRng } from '../core/prng.js';
import { FAMOUS_STATUES, REAL_STATUES, realStatue } from '../core/realStatues.js';
import { statueTones } from '../core/statueTone.js';
import { divide } from '../core/woodFiction.js';
import { meta as preciseMeta } from './preciseLines.js';

export const STATUE_KINDS = REAL_STATUES;
const LABELS = {
  dancer: 'Liten danserinne på fjorten år (Degas), forfra', dancerSide: 'Liten danserinne på fjorten år (Degas), fra siden', rhino: 'Neshorn (Jacquemart), foran Musée d’Orsay', thinker: 'Tenkeren (Rodin)', sinnataggen: 'Sinnataggen (Vigeland)',
  bust: 'Byste av en romersk kvinne, marmor', head: 'Hode av en ung mann med krøller, marmor', kouros: 'Kouros, en gresk yngling i marmor', horse: 'Hest i bronse, etter Giambologna', owl: 'Ugle, egyptisk relieff i kalkstein',
  column: 'Toppen av en jonisk søyle fra Sardis, marmor', all: 'Alle på samme ark',
};
const STYLES = { none: 'Bare omriss og trekk', form: 'Gravyr: streker som følger formen', waves: 'Bølger som vokser i skyggen', rings: 'Vannrette skiver', dots: 'Prikker' };

export const meta = {
  id: 'statues',
  name: 'Statuer',
  category: 'Kultur og håndverk',
  seedless: true,
  // De kjente statuene hentes først når de velges (core/tracedData.js)
  traced: { folder: 'statues', key: 'statue', files: Object.fromEntries(FAMOUS_STATUES.map((k) => [k, k])), when: (p) => p.source !== 'photo' },
  // En serie av kopier viser én skulptur i hver rute
  series: () => ['statue', STATUE_KINDS],
  usesImage: isPhoto,
  wholeSheet: surfaceGrows,
  readsRawImage: true,
  maxLayers: 12,
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Degas’ lille danserinne', params: { statue: 'dancerSide' } },
    { name: 'Rodins Tenkeren', params: { statue: 'thinker' } },
    { name: 'Neshornet foran Musée d’Orsay', params: { statue: 'rhino' } },
    { name: 'Romersk byste i kobberstikk', params: { statue: 'bust' } },
    { name: 'Gresk yngling i en nisje', params: { statue: 'kouros', backdrop: 'niche' } },
    { name: 'Bronsehest i bølger', params: { statue: 'horse', shade: 'waves' } },
    { name: 'Eget foto av en statue', params: { source: 'photo' } },
  ],
  params: [
    { key: 'source', label: 'Statuen kommer fra', type: 'select', options: ['drawn', 'photo'], labels: { drawn: 'Ekte skulpturer som følger med', photo: 'Leses fra et foto' }, default: 'drawn', noRandom: true, help: 'Nyere statuer er vernet til 70 år etter at kunstneren døde. Da trengs det lov for å bruke en tegning av statuen til annet enn deg selv.' },
    { key: 'statue', label: 'Statue', type: 'select', options: [...FAMOUS_STATUES, ...STATUE_KINDS.filter((k) => !FAMOUS_STATUES.includes(k)), 'all'], labels: LABELS, default: 'bust', onPick: { all: { count: { min: 6 } } }, showIf: isShaped, help: 'Hver statue er tegnet fra et fritt foto av en ekte skulptur. Kildene står under «Om algoritmen».' },
    {
      key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3', '4'],
      labels: { 1: 'Nivå 1: omriss, trekk og én strekretning', 2: 'Nivå 2: to strekretninger', 3: 'Nivå 3: også de fine trekkene, tre strekretninger', 4: 'Nivå 4: fire strekretninger, og tykkere strek i skyggen' }, default: '2', noRandom: true,
      help: 'Flere strekretninger gir mørkere skygger, som i et gammelt kobberstikk. Nivå 4 passer til en tynn penn.',
    },
    { key: 'count', label: 'Antall statuer', type: 'range', min: 1, max: 12, step: 1, default: 1, showIf: isShaped },
    { key: 'statueVariation', label: 'Hvilken statue som står først', type: 'range', min: 1, max: 99, step: 1, default: 1, showIf: (p) => isShaped(p) && p.statue === 'all' },
    { key: 'mirror', label: 'Speilvend statuen', type: 'checkbox', default: false, showIf: isShaped },

    { type: 'heading', label: 'Gå videre fra den sporede tegningen' },
    { key: 'gapClose', label: 'Hull mellom streker', type: 'select', options: ['off', 'nearest', 'direction'], labels: { off: 'Som lest fra fotoet: ingen hull lukkes', nearest: 'Lukk til nærmeste ende eller strek', direction: 'Lukk der en ende peker mot en strek like ved' }, default: 'nearest', help: 'En strek som stopper like ved en annen, trekkes helt bort til den, så konturene henger sammen.' },
    { key: 'gapMm', label: 'Største hull som lukkes (mm, små ← → store)', type: 'range', min: 0.3, max: 8, step: 0.1, default: 2.5, showIf: (p) => p.gapClose !== 'off' },
    { key: 'looseEnds', label: 'Løse streker', type: 'select', options: ['keep', 'drop'], labels: { keep: 'Behold', drop: 'Ta bort dem som ikke møter noe' }, default: 'keep', showIf: (p) => p.gapClose !== 'off', help: 'En enslig fold eller rynke møter ingen andre streker. Ta dem bort for en renere tegning.' },
    { key: 'statueHand', label: 'Håndtegnet uttrykk', type: 'select', options: HAND_STYLES, labels: HAND_LABELS, default: 'none', noRandom: true, help: 'Strekene tegnes som med en hånd, og de som møtes, møtes fortsatt. Flere valg, som løft og gjentatte strøk, ligger i modulet «Håndtegnet uttrykk».' },
    { key: 'zoomPct', label: 'Utsnitt: forstørr (%)', type: 'range', min: 100, max: 400, step: 5, default: 100, showIf: isShaped, help: 'Over 100 fyller en del av statuen ruten, for eksempel bare ansiktet.' },
    { key: 'focusX', label: 'Utsnittet ligger mot venstre eller høyre (%)', type: 'range', min: 0, max: 100, step: 1, default: 50, showIf: (p) => isShaped(p) && p.zoomPct > 100 },
    { key: 'focusY', label: 'Utsnittet ligger mot toppen eller bunnen (%)', type: 'range', min: 0, max: 100, step: 1, default: 30, showIf: (p) => isShaped(p) && p.zoomPct > 100 },
    { key: 'ownLight', label: 'Legg til eget lys', type: 'checkbox', default: false, showIf: (p) => isShaped(p) && isLit(p), help: 'Av: lys og skygge er som i fotoet. På: det legges skygge på den siden som vender bort fra lyset du velger.' },
    { key: 'lightDeg', label: 'Lyset kommer fra (°)', type: 'range', min: 0, max: 359, step: 1, default: 315, showIf: (p) => isShaped(p) && isLit(p) && p.ownLight, help: '0 er rett ovenfra på arket, 90 er fra høyre, 180 er nedenfra og 270 er fra venstre.' },
    { key: 'ownLightPct', label: 'Styrke på det egne lyset (%)', type: 'range', min: 10, max: 200, step: 5, default: 100, showIf: (p) => isShaped(p) && isLit(p) && p.ownLight },

    ...lightFields(undefined, { shade: 'form' }).filter((f) => !['castShadow', 'lightDeg', 'lightHeightDeg'].includes(f.key)).map((f) => {
      if (f.key === 'shade') return { ...f, label: 'Tegnes med', options: Object.keys(STYLES), labels: STYLES, help: 'Lys og skygge er som i fotoet av skulpturen. Der det er mørkt, blir strekene tettere.' };
      if (f.key === 'shadeSpacingMm') return { ...f, default: 0.5 };
      if (f.key === 'shadeAngleDeg') return { ...f, showIf: (p) => p.shade === 'form' || p.shade === 'waves' };
      return f;
    }),
    { key: 'bulgePct', label: 'Hvor mye strekene buer med formen (%)', type: 'range', min: 0, max: 150, step: 5, default: 80, showIf: (p) => isLit(p) && p.shade !== 'dots' },
    { key: 'penMm', label: 'Pennebredde (mm)', type: 'range', min: 0.1, max: 1, step: 0.05, default: 0.3, showIf: (p) => p.shade === 'waves' || (p.shade === 'form' && p.detail === '4'), help: 'Holder bølgene fra hverandre, og legger strekene tett inntil hverandre der de skal bli tykkere.' },

    { type: 'heading', label: 'Omriss, bakgrunn og størrelse' },
    { key: 'edges', label: 'Tegn omriss og trekk', type: 'checkbox', default: true, help: 'Uten omriss er det bare strekene som viser formen.' },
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

// Oppsett som er lagret med de modellerte figurene, får den ekte statuen som ligner mest
const BEFORE = { woman: 'bust', figure: 'kouros', cat: 'owl', urn: 'column', knot: 'bust' };

function make(p, b, { alone, avoid = null }) {
  const out = { main: [], inner: [], cut1: [], cut2: [], cut3: [], cut4: [], back: [], cells: [] };
  const n = alone ? 1 : avoid ? Math.max(12, Math.round(p.count)) : Math.round(p.count);
  const first = Math.round(p.statueVariation) - 1;
  const level = Number(p.detail);
  // Hver rute får formen til statuen som skal stå der, så en bred hest og en smal yngling begge fyller arket
  const only = p.statue === 'all' ? null : realStatue(BEFORE[p.statue] ?? p.statue);
  const spots = gridSpots(b, n, only ? Math.max(0.4, Math.min(4, 1 / only.w)) : 1.3, 1 - p.airPct / 100);
  let i = -1;
  for (const spot of spots) {
    if (avoid && spot.x + spot.w / 2 > avoid.x && spot.x - spot.w / 2 < avoid.x + avoid.w && spot.y + spot.h / 2 > avoid.y && spot.y - spot.h / 2 < avoid.y + avoid.h) continue;
    i++;
    const s = only ?? realStatue(STATUE_KINDS[(i + first) % STATUE_KINDS.length]);
    const zoom = Math.max(1, p.zoomPct / 100);
    const k = Math.min(spot.h, spot.w / s.w) * zoom; // høyden på statuen i mm
    if (k < 8) continue;
    // Utsnitt: ruten er et vindu, og statuen flyttes så det valgte stedet ligger i den
    const view = { x: spot.x - Math.min(spot.w, k * s.w) / 2, y: spot.y - Math.min(spot.h, k) / 2, w: Math.min(spot.w, k * s.w), h: Math.min(spot.h, k) };
    const slide = (size, room, share) => (size > room ? -(size - room) * share : (room - size) / 2);
    const [x0, y0] = [view.x + slide(k * s.w, view.w, p.focusX / 100), view.y + slide(k, view.h, p.focusY / 100)];
    const u = (x) => (p.mirror ? s.w - (x - x0) / k : (x - x0) / k);
    const inView = (x, y) => x >= view.x && y >= view.y && x <= view.x + view.w && y <= view.y + view.h;
    const move = (l) => l.map(([a, c]) => [x0 + (p.mirror ? s.w - a : a) * k, y0 + c * k]);
    const cut = (lists) => (zoom > 1 ? lists.flatMap((l) => clipPolyline(l, view)) : lists);
    // Små statuer får bare de lange trekkene, ellers gror de igjen
    const worth = (l) => l.length > 1 && (k > 150 || long(l) * k > 1.6 * (150 / k));
    const rim = cut(s.rim.map(move));
    if (p.edges || !isLit(p)) {
      const got = traits(s, p, k, level > 2);
      out.main.push(...rim);
      if (zoom > 1) out.main.push([[view.x, view.y], [view.x + view.w, view.y], [view.x + view.w, view.y + view.h], [view.x, view.y + view.h], [view.x, view.y]]);
      out.inner.push(...cut(got.filter(worth).map(move)));
    }
    const rings = zoom > 1 ? [] : rim.filter((l) => l.length > 8);
    if (rings.length) out.cells.push(...wholes(rings));
    const facing = (x, y) => {
      if (!inView(x, y)) return null;
      const t = s.tone(u(x), (y - y0) / k);
      return t < 0 ? null : { n: [0, 0, 1], z: s.form(u(x), (y - y0) / k) * k * 0.1, id: 0, hollow: false, tone: t };
    };
    // Eget lys: flaten heller som formen sier, og siden som vender bort fra lyset, blir mørkere
    const a = (p.lightDeg * Math.PI) / 180;
    const [lx, ly] = [Math.sin(a), -Math.cos(a)];
    const e = k * 0.012;
    const rise = (x, y) => s.form(u(x), (y - y0) / k);
    const away = (x, y) => Math.max(0, Math.min(0.75, (((rise(x + e, y) - rise(x - e, y)) * lx + (rise(x, y + e) - rise(x, y - e)) * ly) / 0.024) * 0.12 * (p.ownLightPct / 100)));
    strokes(out, p, { box: view, facing }, (q, x, y) => q.tone + (p.ownLight ? away(x, y) : 0), createRng(first * 61 + i * 17 + 3));
    if (p.backdrop !== 'none') out.back.push(...backdrop(p, { x: spot.x, y: spot.y }, view.h / 2, Math.max(view.h * 0.35, view.w * 0.56), facing));
  }
  return out;
}

// Trekkene med glippene lukket slik det er valgt. De siste som er regnet ut, huskes
const kept = new Map();
function traits(s, p, k, fine) {
  const key = [s.w, p.gapClose, p.gapMm, p.looseEnds, Math.round(k), fine].join();
  if (kept.has(key)) return kept.get(key);
  let lines = fine ? [...s.lines, ...s.fine] : s.lines;
  if (p.gapClose !== 'off') {
    const got = meetEnds(lines, p.gapMm / k, s.rim, 0.0002, p.gapClose);
    lines = p.looseEnds === 'drop' ? got.lines.filter((l, n) => !got.free[n]) : got.lines;
  }
  kept.set(key, lines);
  if (kept.size > 12) kept.delete(kept.keys().next().value);
  return lines;
}

const long = (l) => l.reduce((sum, q, j) => sum + (j ? Math.hypot(q[0] - l[j - 1][0], q[1] - l[j - 1][1]) : 0), 0);

/** Omrisset av en statue, med åpningene i den som hull. */
function wholes(rings) {
  const size = (r) => Math.abs(r.reduce((s, [x, y], i) => s + x * r[(i + 1) % r.length][1] - y * r[(i + 1) % r.length][0], 0));
  const [big, ...rest] = rings.slice().sort((a, b) => size(b) - size(a));
  return [[big, ...rest.filter((r) => size(r) > size(big) * 0.002)]];
}

/** Vannrette streker bak statuen, eller en nisje med rund bue og skygge på den ene siden. */
function backdrop(p, spot, k, w, facing) {
  const [top, end] = [spot.y - k * 1.01, spot.y + k * 1.01];
  const gap = Math.max(1, p.shadeSpacingMm * 2.2);
  const free = (x, y) => !facing(x, y) && !facing(x - 0.6, y) && !facing(x + 0.6, y);
  const out = [];
  const niche = p.backdrop === 'niche';
  const half = (y) => (niche && y < top + w ? Math.sqrt(Math.max(0, w * w - (top + w - y) ** 2)) : w);
  let j = 0;
  for (let y = top + gap; y < end; y += gap / 2, j++) {
    const h = half(y);
    const row = Array.from({ length: 80 }, (_, i) => [spot.x - h + (2 * h * i) / 79, y]);
    // Annenhver strek er bare med i skyggen, som ligger til venstre i nisjen
    const dark = (x) => (niche ? 0.15 - 0.7 * ((x - spot.x) / w) : 0);
    out.push(...divide([row], (x, yy) => free(x, yy) && (j % 2 === 0 || dark(x) > 0.3), 0.8).yes);
  }
  if (niche) for (const r of [w, w * 1.1]) {
    const arch = Array.from({ length: 49 }, (_, i) => [spot.x - Math.cos((i / 48) * Math.PI) * r, top + w - Math.sin((i / 48) * Math.PI) * r]);
    out.push(...divide([[[spot.x - r, end], ...arch, [spot.x + r, end]]], free, 0.8).yes);
  }
  return out;
}

/** Statuen i et foto, tegnet som de innebygde: trekkene fra kantene i fotoet, og strekene fra lys og skygge. */
function readStatue(p, b, img, o) {
  const got = readSurface(p, b, img, { ...o, cells: false });
  const { W, H, place, mask } = got;
  const level = Number(p.detail);
  const raw = img.grids.raw('grey');
  const tones = statueTones(raw, mask, W, H);
  // Formen: lyse flater ligger lengst frem
  const form = gaussianBlur(raw, W, H, Math.max(3, Math.min(W, H) / 70));
  const deep = Math.min(place.w, place.h) * 0.1;
  const at = (g, x, y) => {
    const u = Math.max(0, Math.min(W - 1.001, (place.flip ? W - (x - place.x) / place.perPx : (x - place.x) / place.perPx) - 0.5));
    const v = Math.max(0, Math.min(H - 1.001, (y - place.y) / place.perPx - 0.5));
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [s, t] = [u - i, v - j];
    const q = j * W + i;
    return (g[q] * (1 - s) + g[Math.min(q + 1, g.length - 1)] * s) * (1 - t) + (g[Math.min(q + W, g.length - 1)] * (1 - s) + g[Math.min(q + W + 1, g.length - 1)] * s) * t;
  };
  const on = (x, y) => {
    const i = cellAt(place, W, H, x, y);
    return i >= 0 && mask[i] > 0;
  };
  const facing = (x, y) => (on(x, y) ? { n: [0, 0, 1], z: at(form, x, y) * deep, id: 0, hollow: false } : null);
  const out = { cut1: [], cut2: [], cut3: [], cut4: [] };
  strokes(out, p, { box: { x: place.x, y: place.y, w: place.w, h: place.h }, facing }, (q, x, y) => at(tones, x, y), createRng(5));
  // Trekkene leses med «Presis strektegning», der fotoet ligger, og flyttes dit statuen tegnes
  const base = Object.fromEntries(preciseMeta.params.filter((q) => q.key).map((q) => [q.key, q.default]));
  const from = img.placement;
  const there = (l) => l.map(([x, y]) => place.toMm((x - from.x) / img.mmPerPx, (y - from.y) / img.mmPerPx));
  const found = (sensitivity, minLengthMm) => preciseLines(img, from, { ...base, sensitivity, minLengthMm }).map(there).filter((l) => l.filter(([x, y]) => on(x, y)).length > l.length * 0.7);
  const lines = p.edges || !isLit(p);
  let inner = lines ? found(level > 2 ? 0.74 : 0.6, level > 2 ? 1.6 : 2.2) : [];
  if (p.gapClose !== 'off' && inner.length) {
    const met = meetEnds(inner, p.gapMm, got.rims, 0.03, p.gapClose);
    inner = p.looseEnds === 'drop' ? met.lines.filter((l, n) => !met.free[n]) : met.lines;
  }
  got.lists = [lines ? got.rims : [], inner, out.cut1, out.cut2, out.cut3, out.cut4, []];
  got.sets = got.rims.length ? wholes(got.rims) : [];
  got.info.culture = 'statue';
  return got;
}

const CUTS = ['Strekretning 1', 'Strekretning 2', 'Strekretning 3', 'Strekretning 4'];
const traced = naturePattern({
  parts: [['main', 'Omriss'], ['inner', 'Trekk', '#33302c'], ['cut1', CUTS[0], '#3d3a36'], ['cut2', CUTS[1], '#5a4a3a'], ['cut3', CUTS[2], '#6b5a48'], ['cut4', CUTS[3], '#7d6d5a'], ['back', 'Bakgrunn', '#8c97a3']],
  photoNames: ['Omriss', 'Trekk', ...CUTS, 'Bakgrunn'],
  make, read: readStatue, kind: 'statue', fillKey: 'statueFill', seedKey: 'statueVariation', minCell: 3, joined: true,
});

/** Håndtegnet uttrykk fra verktøyet selv: hånden får ikke løfte pennen eller stoppe før enden, så strekene fortsatt møtes. */
export function generate(ctx) {
  const layers = traced(ctx);
  const style = ctx.params.statueHand;
  if (!style || style === 'none') return layers;
  const hand = { handStyle: style, handAmountPct: 100, handEndsMm: 0, handLiftMm: 0, handSkipPct: 0, handGuides: false, handCurls: 0, penWidthMm: ctx.params.penMm };
  return applyHandDrawn(layers, hand, 7, { bounds: ctx.boundsMm });
}
