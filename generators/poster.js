// generators/poster.js
// Plakat: overskrift, undertittel, tekst og liten skrift satt sammen med ett eller flere design (ctx.designData:
// streker fra en fil, tegningen som sto på arket, eller et lagret oppsett). Uten design tegnes et enkelt motiv.
// Kantene kommer fra core/borders.js og designet legges i feltet av core/placedDesign.js, som i kalenderen.

import { fontEngine, wrapLines, STYLES, STYLE_LABELS } from './textFrame.js';
import { borderAround, BORDER_STYLES, BORDER_LABELS } from '../core/borders.js';
import { allDesigns, designIn } from '../core/placedDesign.js';
import { thickOutline } from '../core/blockLetters.js';
import { fillRings, FILL_PATTERNS, FILL_LABELS } from '../core/fillEngine.js';
import { ownFiller } from '../core/ownFill.js';
import { knockout } from '../core/knockout.js';
import { clipToShape } from '../core/shapes.js';
import { clipPolyline } from '../core/clipper.js';

const WITH_FIELD = ['below', 'above', 'side'];
const hasField = { layout: WITH_FIELD };
const anyBorder = (p) => (p.border && p.border !== 'none') || (WITH_FIELD.includes(p.layout) && p.artShape === 'rect' && p.artBorder && p.artBorder !== 'none');
const blockTitle = (p) => p.fontStyle === 'uploaded' || p.titleThickPct > 0;
const filledTitle = (p) => blockTitle(p) && p.titleFill !== 'none';

export const meta = {
  id: 'poster',
  keepsSheet: true, // oppsettet er laget for arket, så papiret snur seg ikke etter det (core/paperTurn.js)
  name: 'Plakat',
  category: 'Tekst, lyd og verktøy',
  usesDesign: true,
  usesFont: true,
  maxLayers: 11,
  params: [
    { key: 'layout', label: 'Oppsett', type: 'select', options: ['below', 'above', 'side', 'behind', 'text'], labels: { below: 'Motivet øverst, teksten under', above: 'Overskriften øverst, motivet under', side: 'Overskriften på høykant langs siden', behind: 'Motivet på hele arket, teksten oppå', text: 'Bare tekst' }, default: 'below' },
    { type: 'heading', label: 'Tekst på plakaten' },
    { key: 'title', label: 'Overskrift (flere linjer går fint)', type: 'text', default: 'URTICA\nOPENPLOT', speech: true, drafts: true },
    { key: 'subtitle', label: 'Undertittel', type: 'text', default: '', singleLine: true },
    { key: 'details', label: 'Tekst (for eksempel dato, tid og sted)', type: 'text', default: '', speech: true, drafts: true },
    { key: 'small', label: 'Liten skrift nederst', type: 'text', default: '', singleLine: true },
    { key: 'align', label: 'Justering', type: 'select', options: ['left', 'center', 'right'], labels: { left: 'Venstre', center: 'Midtstilt', right: 'Høyre' }, default: 'left' },
    { key: 'textPlace', label: 'Plassering av teksten', type: 'select', options: ['spread', 'top', 'center', 'bottom'], labels: { spread: 'Fordelt over hele høyden', top: 'Øverst', center: 'Midt på', bottom: 'Nederst' }, default: 'spread', showIf: { layout: ['behind', 'text'] } },
    { type: 'heading', label: 'Skrift' },
    { key: 'fontStyle', label: 'Skrift', type: 'select', options: STYLES, labels: STYLE_LABELS, default: 'simplex' },
    { key: 'titleWidth', label: 'Bredden på overskriften', type: 'select', options: ['natural', 'full'], labels: { natural: 'Samme størrelse på alle linjene', full: 'Hver linje fyller hele bredden' }, default: 'full' },
    { key: 'titleScale', label: 'Størrelse på overskriften', type: 'range', min: 0.3, max: 2, step: 0.05, default: 1 },
    { key: 'textScale', label: 'Størrelse på resten av teksten', type: 'range', min: 0.5, max: 2, step: 0.05, default: 1 },
    { key: 'titleThickPct', label: 'Tykkelse på bokstavene i overskriften (%)', type: 'range', min: 0, max: 24, step: 1, default: 16, showIf: { fontStyle: STYLES.filter((s) => s !== 'uploaded') }, help: 'Helt til venstre er bokstavene én enkel strek. Lenger til høyre blir de tykke, med omriss og fyll.' },
    { key: 'titleOutline', label: 'Kant rundt bokstavene', type: 'checkbox', default: true, showIf: blockTitle },
    { key: 'titleFill', label: 'Fyll i overskriften', type: 'select', options: ['none', ...FILL_PATTERNS], labels: { none: 'Ingen fyll', ...FILL_LABELS }, default: 'parallel', showIf: blockTitle },
    { key: 'titleFillSpacingMm', label: 'Avstand i fyllet (mm)', type: 'range', min: 0.2, max: 6, step: 0.05, default: 0.8, showIf: filledTitle },
    { key: 'titleFillAngleDeg', label: 'Vinkel på fyllet (°)', type: 'range', min: 0, max: 180, step: 1, default: 45, showIf: filledTitle },
    { key: 'titleSpacingPct', label: 'Bokstavavstand i overskriften (%)', type: 'range', min: 0, max: 80, step: 1, default: 4 },
    { type: 'heading', label: 'Motivet' },
    { key: 'motif', label: 'Motiv når ingen design er lastet inn', type: 'select', options: ['sun', 'hills', 'rays', 'none'], labels: { sun: 'Sol over vann', hills: 'Åser og måne', rays: 'Solstråler', none: 'Ingen (tomt felt)' }, default: 'sun', showIf: { layout: '!text' }, help: 'Last inn dine egne design i seksjonen «Design i plakaten» i panelet. Da brukes de i stedet for dette motivet.' },
    { key: 'motifSpacingMm', label: 'Avstand mellom strekene i motivet (mm)', type: 'range', min: 0.8, max: 8, step: 0.1, default: 2.2, showIf: (p) => p.layout !== 'text' && p.motif !== 'none' },
    { key: 'artSharePct', label: 'Hvor mye plass motivet får (%)', type: 'range', min: 20, max: 90, step: 1, default: 64, showIf: hasField, noRandom: true },
    { key: 'artShape', label: 'Form på feltet', type: 'select', options: ['rect', 'circle', 'arch'], labels: { rect: 'Rektangel', circle: 'Sirkel', arch: 'Bue (rund øverst)' }, default: 'rect', showIf: hasField },
    { key: 'artFit', label: 'Tilpasning til feltet', type: 'select', options: ['contain', 'cover'], labels: { contain: 'Vis hele designet', cover: 'Fyll feltet (kantene kuttes)' }, default: 'contain', showIf: { layout: '!text' }, noRandom: true, help: 'Gjelder SVG-filer og design som skaleres.' },
    { key: 'artRecompute', label: 'Lagrede oppsett (JSON)', type: 'select', options: ['fit', 'saved'], labels: { fit: 'Tegnes på nytt så det fyller feltet', saved: 'Slik det er lagret (skaleres)' }, default: 'fit', showIf: { layout: '!text' }, noRandom: true, help: 'Tegnet på nytt får designet samme avstand mellom strekene som på et helt ark. Skalert blir det en liten kopi, og strekene kommer tettere.' },
    { key: 'artRotateDeg', label: 'Snu designet (°)', type: 'select', options: [0, 90, 180, 270], default: 0, showIf: { layout: '!text' }, noRandom: true },
    { key: 'artCols', label: 'Flere design: antall bortover', type: 'select', options: ['auto', 1, 2, 3], labels: { auto: 'Automatisk' }, default: 'auto', showIf: { layout: '!text' }, noRandom: true },
    { key: 'artLayers', label: 'Lag i designet', type: 'select', options: ['file', 'single'], labels: { file: 'Lag og farger fra filen (opptil 6)', single: 'Alt på ett lag' }, default: 'file', showIf: { layout: '!text' }, noRandom: true },
    { key: 'textBack', label: 'Rundt teksten', type: 'select', options: ['lines', 'panel', 'frame'], labels: { lines: 'Luft rundt hver linje', panel: 'Tomt felt bak teksten', frame: 'Tomt felt med ramme' }, default: 'lines', showIf: { layout: 'behind' } },
    { key: 'textClearMm', label: 'Luft rundt teksten (mm)', type: 'range', min: 0, max: 20, step: 0.5, default: 4, showIf: { layout: 'behind' } },
    { type: 'heading', label: 'Kanter og rammer' },
    { key: 'border', label: 'Kant rundt plakaten', type: 'select', options: BORDER_STYLES, labels: BORDER_LABELS, default: 'none' },
    { key: 'artBorder', label: 'Kant rundt motivet', type: 'select', options: BORDER_STYLES, labels: BORDER_LABELS, default: 'none', showIf: hasField, help: 'Er feltet en sirkel eller bue, blir kanten én enkel linje, uansett hvilken kant du velger.' },
    { key: 'borderSizeMm', label: 'Størrelse på kanten (mm)', type: 'range', min: 1, max: 25, step: 0.5, default: 6, showIf: anyBorder },
    { key: 'borderPadMm', label: 'Luft innenfor kanten (mm)', type: 'range', min: 0, max: 25, step: 0.5, default: 6, showIf: anyBorder },
    { key: 'borderLines', label: 'Antall parallelle linjer', type: 'range', min: 1, max: 6, step: 1, default: 1, showIf: anyBorder },
    { key: 'rule', label: 'Strek over teksten', type: 'checkbox', default: true, help: 'En tynn strek mellom overskriften og teksten under.' },
    { key: 'gapMm', label: 'Avstand mellom delene (mm)', type: 'range', min: 1, max: 40, step: 0.5, default: 8, noRandom: true },
  ],
};

const inset = (r, d) => { const e = Math.max(0, Math.min(d, r.w / 2 - 1, r.h / 2 - 1)); return { x: r.x + e, y: r.y + e, w: r.w - 2 * e, h: r.h - 2 * e }; };
const has = (t) => String(t ?? '').trim().length > 0;
const boxOf = (pls) => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const pl of pls) for (const [x, y] of pl) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { x0, y0, x1, y1 };
};
const shift = (pls, dx, dy) => pls.map((pl) => pl.map(([x, y]) => [x + dx, y + dy]));

// ---------------------------------------------------------------- tekst

/** Én linje med skriftstørrelsen size (versalhøyden). Tykke bokstaver får omriss (rings), ellers enkle streker. */
function drawLine(str, size, p, fontData, thickPct, spacingPct) {
  const outlineFont = p.fontStyle === 'uploaded' && !!fontData?.uploaded?.glyphs;
  const r = outlineFont ? 0 : (size * thickPct) / 200;
  const eng = fontEngine({ fontStyle: p.fontStyle, keepCase: true, align: 'left', letterSpacingMm: (size * spacingPct) / 100 + 2 * r }, fontData);
  const { all, letters } = eng.lines(str, 0, 0, size - 2 * r);
  if (r > 0) return { rings: thickOutline(all, r), pls: [] };
  if (eng.outline) return { rings: letters.flatMap((l) => l.pls), pls: [] };
  return { rings: [], pls: all };
}
const lineWidth = (str, size, p, fontData, thickPct, spacingPct) => {
  const thick = p.fontStyle === 'uploaded' && fontData?.uploaded?.glyphs ? 0 : (size * thickPct) / 100;
  return fontEngine({ fontStyle: p.fontStyle, keepCase: true, align: 'left', letterSpacingMm: (size * spacingPct) / 100 + thick }, fontData).width(str, size - thick) + thick;
};

/**
 * En tekstblokk med bredden W: linjene ligger under hverandre fra y = 0. full: hver linje strekkes til hele bredden.
 * Gir { h, lines: [{ rings, pls, box }] }.
 */
function textBlock(str, size, W, p, fontData, { thickPct = 0, spacingPct = 0, lead = 1.55, full = false, maxFull = size }) {
  const measure = (l, s = size) => lineWidth(l, s, p, fontData, thickPct, spacingPct);
  let rows = String(str).split(/\r?\n/).map((l) => l.trim());
  while (rows.length && !rows[rows.length - 1]) rows.pop();
  while (rows.length && !rows[0]) rows.shift();
  if (!full) rows = wrapLines(rows, W, (l) => measure(l));
  // Bredden vokser i takt med størrelsen, så én måling er nok
  const widest = Math.max(1e-6, ...rows.map((l) => measure(l)));
  const common = size * Math.min(1, W / widest);
  const lines = [];
  let y = 0;
  rows.forEach((row, i) => {
    if (!row) { y += common * lead * 0.6; return; }
    const s = full ? Math.min(maxFull, (size * W) / Math.max(1e-6, measure(row))) : common;
    const drawn = drawLine(row, s, p, fontData, thickPct, spacingPct);
    const box = boxOf([...drawn.rings, ...drawn.pls]);
    if (!Number.isFinite(box.x0)) return;
    // Aksenter og ringen over Å stikker opp over versalhøyden og skal ikke treffe linjen over
    const up = i ? Math.max(s, -box.y0) : -box.y0;
    const base = y + up;
    const dx = (p.align === 'center' ? (W - (box.x1 - box.x0)) / 2 : p.align === 'right' ? W - (box.x1 - box.x0) : 0) - box.x0;
    lines.push({ rings: shift(drawn.rings, dx, base), pls: shift(drawn.pls, dx, base), box: { x0: box.x0 + dx, y0: box.y0 + base, x1: box.x1 + dx, y1: box.y1 + base } });
    y = base + s * (lead - 1);
  });
  return { lines, h: lines.length ? Math.max(...lines.map((l) => l.box.y1)) : 0 };
}

/** Delene av teksten med størrelser som følger arket. k krymper alt til det får plass, overskriften mest. */
function textParts(p, u, W, k, fontData) {
  const s = (f) => Math.max(0.6, u * f * Math.sqrt(k) * (p.textScale ?? 1));
  const block = (t, size, o) => (has(t) ? textBlock(t, size, W, p, fontData, o) : null);
  return { title: titleBlock(p, u, W, k, fontData), subtitle: block(p.subtitle, s(0.048), { spacingPct: 6 }), details: block(p.details, s(0.032), {}), small: block(p.small, s(0.02), { spacingPct: 4 }) };
}
function titleBlock(p, u, W, k, fontData) {
  if (!has(p.title)) return null;
  const size = Math.max(0.8, u * 0.15 * k * (p.titleScale ?? 1));
  const full = p.titleWidth === 'full';
  // «Fyller hele bredden» krymper først når plassen i høyden tar slutt
  return textBlock(p.title, size, W * (full ? Math.min(1, (p.titleScale ?? 1) * k) : 1), full ? { ...p, align: 'left' } : p, fontData, { thickPct: p.titleThickPct ?? 0, spacingPct: p.titleSpacingPct ?? 0, lead: 1.28, full, maxFull: u * 0.5 * k });
}
/** Overskriften på hele bredden er bygget smalere når den krympes; da flyttes den etter justeringen. */
const slack = (b, W, p) => {
  const w = Math.max(0, ...b.lines.map((l) => l.box.x1));
  return p.align === 'center' ? (W - w) / 2 : p.align === 'right' ? W - w : 0;
};

/** Finner den største skriften som får plass i høyden H. extra: mellomrom som ikke krymper. */
function fitParts(build, height, H) {
  let k = 1, parts = build(1);
  for (let i = 0; i < 40 && height(parts) > H; i++) {
    k *= Math.max(0.6, Math.min(0.96, Math.sqrt(H / height(parts))));
    parts = build(k);
  }
  return parts;
}

// ---------------------------------------------------------------- motiv når ingen design er lastet inn

const circle = (cx, cy, r, n = Math.max(24, Math.min(240, Math.ceil(r * 3)))) => Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.cos((i / n) * Math.PI * 2), cy + r * Math.sin((i / n) * Math.PI * 2)]);

const MOTIFS = {
  sun(b, sp, rng) {
    const line = b.y + b.h * 0.62, R = Math.min(b.w * 0.34, b.h * 0.4), cx = b.x + b.w / 2, cy = line - R * 0.45;
    const sun = [], sea = [];
    // Solen: vannrette streker som kommer lenger fra hverandre mot horisonten
    let gap = sp * 0.7;
    for (let y = cy - R + gap * 0.5; y < line - sp * 0.4; y += gap) {
      const w = Math.sqrt(Math.max(0, R * R - (y - cy) ** 2));
      if (w > 0.3) sun.push([[cx - w, y], [cx + w, y]]);
      if (y > cy - R * 0.2) gap *= 1.07;
    }
    sea.push([[b.x, line], [b.x + b.w, line]]);
    const phase = rng.random() * 6;
    for (let y = line + sp * 1.4, k = 1; y < b.y + b.h - sp * 0.4; k++) {
      const f = (y - line) / Math.max(1e-6, b.y + b.h - line), amp = sp * (0.15 + 0.3 * f), len = b.w * (0.06 + 0.12 * f);
      const pl = [];
      for (let i = 0, n = Math.ceil(b.w / 1.2); i <= n; i++) { const x = b.x + (b.w * i) / n; pl.push([x, y + amp * Math.sin((x / len) * Math.PI * 2 + phase + k * 1.9)]); }
      sea.push(pl);
      y += sp * (0.9 + 0.9 * f);
    }
    return [sea, sun];
  },
  hills(b, sp, rng) {
    const R = Math.min(b.w, b.h) * 0.13, cx = b.x + b.w * 0.7, cy = b.y + Math.max(R * 1.4, b.h * 0.2);
    const moon = [];
    for (let r = R; r > sp * 0.3; r -= sp * 0.8) moon.push(circle(cx, cy, r));
    const n = Math.max(20, Math.ceil(b.w / 1.2)), top = new Array(n + 1).fill(b.y + b.h);
    const ranges = 5, hills = [];
    const ridge = (k) => {
      const a = Array.from({ length: 4 }, () => rng.random() * 6.28);
      const base = b.y + b.h * (0.42 + 0.13 * k), h = b.h * (0.11 - 0.012 * k);
      return Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * Math.PI * 2; return base - h * (0.6 * Math.sin(t * 0.9 + a[0]) + 0.3 * Math.sin(t * 2.1 + a[1]) + 0.13 * Math.sin(t * 4.7 + a[2])); });
    };
    // Fra den nærmeste åsen og bakover: det som ligger bak, skjules av silhuetten foran
    for (const ys of Array.from({ length: ranges }, (_, k) => ridge(k)).reverse()) {
      for (let d = 0; d < b.h * 0.5; d += sp * (1 + d / (b.h * 0.12))) {
        let cur = [];
        const flush = () => { if (cur.length > 2) hills.push(cur); cur = []; };
        for (let i = 0; i <= n; i++) {
          const y = ys[i] + d;
          if (y < top[i] - 0.2) cur.push([b.x + (b.w * i) / n, y]); else flush();
        }
        flush();
      }
      for (let i = 0; i <= n; i++) top[i] = Math.min(top[i], ys[i] - sp * 0.4);
    }
    return [hills, moon];
  },
  rays(b, sp) {
    const cx = b.x + b.w / 2, cy = b.y + b.h, R = Math.min(b.w * 0.26, b.h * 0.34);
    const sun = [], rays = [];
    for (let r = R; r > sp * 0.3; r -= sp * 0.8) sun.push(circle(cx, cy, r));
    const far = Math.hypot(b.w, b.h), wedges = 13;
    // Annenhver sektor er skravert med streker ut fra solen
    for (let k = 0; k < wedges; k += 2) {
      const a0 = Math.PI * (k / wedges), a1 = Math.PI * ((k + 1) / wedges);
      const n = Math.max(2, Math.round(((a1 - a0) * R * 1.12) / sp));
      // Lenger ute er det plass til en strek til mellom hver av dem
      for (let i = 0; i <= 2 * n; i++) {
        const a = a0 + ((a1 - a0) * i) / (2 * n), from = R * (i % 2 ? 2.1 : 1.12);
        rays.push([[cx - Math.cos(a) * from, cy - Math.sin(a) * from], [cx - Math.cos(a) * far, cy - Math.sin(a) * far]]);
      }
    }
    return [rays, sun];
  },
};

function drawMotif(b, p, rng) {
  const f = MOTIFS[p.motif];
  if (!f || b.w < 5 || b.h < 5) return [];
  const [main, sun] = f(b, Math.max(0.5, p.motifSpacingMm ?? 2.2), rng);
  const cut = (pls) => pls.flatMap((pl) => clipPolyline(pl, b));
  return [{ name: 'Motiv', polylines: cut(main) }, { name: 'Sol og måne', polylines: cut(sun), color: '#d9772b' }];
}

// ---------------------------------------------------------------- feltet til motivet

/** Rutene til n design: så store som mulig, eller med valgt antall bortover. Siste rad midtstilles. */
export function designCells(r, n, cols, gap, ratio = 1) {
  if (n <= 1) return [r];
  const size = (c) => { const q = Math.ceil(n / c), w = (r.w - gap * (c - 1)) / c, h = (r.h - gap * (q - 1)) / q; return Math.min(w, h * ratio); };
  let c = Math.min(n, Number(cols) || 0);
  if (!c) for (let k = 1; k <= n; k++) if (!c || size(k) > size(c) + 1e-6) c = k;
  const rows = Math.ceil(n / c);
  const g = Math.min(gap, r.w / (c * 3), r.h / (rows * 3));
  const w = (r.w - g * (c - 1)) / c, h = (r.h - g * (rows - 1)) / rows;
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / c), inRow = row === rows - 1 ? n - row * c : c;
    const x0 = r.x + (r.w - inRow * w - (inRow - 1) * g) / 2;
    return { x: x0 + (i % c) * (w + g), y: r.y + row * (h + g), w, h };
  });
}

/** Omrisset av en sirkel eller bue så stor som feltet tillater. */
function shapeIn(r, kind) {
  if (kind === 'circle') {
    const R = Math.min(r.w, r.h) / 2, cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    return { ring: circle(cx, cy, R), box: { x: cx - R, y: cy - R, w: 2 * R, h: 2 * R }, inner: { x: cx - R * Math.SQRT1_2, y: cy - R * Math.SQRT1_2, w: 2 * R * Math.SQRT1_2, h: 2 * R * Math.SQRT1_2 } };
  }
  const w = Math.min(r.w, r.h * 0.8), R = w / 2, x = r.x + (r.w - w) / 2, n = Math.max(16, Math.ceil(R * 1.5));
  const ring = [[x, r.y + r.h], ...Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (1 - i / n); return [x + R + R * Math.cos(a), r.y + R - R * Math.sin(a)]; }), [x + w, r.y + r.h], [x, r.y + r.h]];
  const e = R * (1 - Math.SQRT1_2);
  return { ring, box: { x, y: r.y, w, h: r.h }, inner: { x: x + e, y: r.y + e, w: w - 2 * e, h: r.h - e } };
}

const DESIGN_LAYER = 4, MAX_DESIGN_LAYERS = 6;

export function generate(ctx) {
  const { boundsMm: b, params, rng, noise, fontData = null, designData = null, renderSetup = null } = ctx;
  const p = { ...params };
  const own = ownFiller(ctx);
  const title = [], fill = [], text = [], frame = [];
  const taken = []; // hvor teksten står, så motivet bak kan holde avstand

  const framed = (box, style) => {
    if (!style || style === 'none') return box;
    const { polylines, inner } = borderAround(box, { style, sizeMm: p.borderSizeMm ?? 6, lines: p.borderLines ?? 1 });
    frame.push(...polylines);
    return inset(inner, p.borderPadMm ?? 6);
  };
  const area = framed(b, p.border);
  const u = Math.min(area.w, area.h * 0.75);
  const gap = Math.min(p.gapMm ?? 8, area.h / 12);
  const designs = allDesigns(designData);

  /** Legger en blokk på arket. at: lokale mm → arket. */
  const put = (block, at, isTitle = false) => {
    if (!block) return;
    const turned = (() => { const o = at([0, 0]), q = at([1, 0]); return Math.atan2(q[1] - o[1], q[0] - o[0]); })();
    for (const l of block.lines) {
      const map = (pls) => pls.map((pl) => pl.map(at));
      (isTitle ? title : text).push(...map(l.pls));
      const c = [[l.box.x0, l.box.y0], [l.box.x1, l.box.y1]].map(at);
      taken.push(boxOf([c]));
      if (!l.rings.length) continue;
      const rings = map(l.rings);
      const filled = isTitle && p.titleFill && p.titleFill !== 'none';
      // Uten både kant og fyll ville bokstavene vært borte
      if (!isTitle || p.titleOutline !== false || !filled) (isTitle ? title : text).push(...rings.map(close));
      if (filled) {
        const spacingMm = p.titleFillSpacingMm ?? 0.8, angle = ((p.titleFillAngleDeg ?? 45) * Math.PI) / 180;
        own.fill({
          to: fill, layer: 1, name: 'Fyll i overskriften', rings, pattern: p.titleFill, spacing: spacingMm, angle: angle + turned, extra: { insetMm: spacingMm * 0.4 },
          draw: () => fillRings(rings, { pattern: p.titleFill, spacingMm, angleDeg: ((angle + turned) * 180) / Math.PI, insetMm: spacingMm * 0.4 }, rng, noise),
        });
      }
    }
  };
  const move = (x0, y0) => ([x, y]) => [x0 + x, y0 + y];

  const RULE = p.rule !== false;
  const sum = (blocks, g) => { const h = blocks.filter(Boolean).map((q) => q.h); return h.reduce((s, v) => s + v, 0) + g * Math.max(0, h.length - 1); };
  /** Tekstene i r: overskriften øverst (to), resten nederst, eller samlet øverst, midt på eller nederst. */
  const setText = (r, parts, place) => {
    const topPart = [parts.title, parts.subtitle].filter(Boolean), endPart = [parts.details, parts.small].filter(Boolean);
    const g1 = gap * 0.8, ruleRoom = RULE && topPart.length && endPart.length ? gap * 0.8 : 0;
    const all = sum([...topPart, ...endPart], g1) + ruleRoom;
    let y = place === 'bottom' ? r.y + r.h - all : place === 'center' ? r.y + (r.h - all) / 2 : r.y;
    const y0 = y;
    const row = (block) => {
      const isTitle = block === parts.title;
      put(block, move(r.x + (isTitle && p.titleWidth === 'full' ? slack(block, r.w, p) : 0), y), isTitle);
      y += block.h + g1;
    };
    topPart.forEach(row);
    // Fordelt: datoen og resten står helt nederst
    if (place === 'spread' && topPart.length) y = Math.max(y + ruleRoom, r.y + r.h - sum(endPart, g1));
    else y += ruleRoom;
    if (ruleRoom) { const ry = y - gap * 0.8; frame.push([[r.x, ry], [r.x + r.w, ry]]); taken.push({ x0: r.x, y0: ry - 0.1, x1: r.x + r.w, y1: ry + 0.1 }); }
    endPart.forEach(row);
    return { y0, y1: y - g1 };
  };
  const fitText = (W, H, withTitle = true) => {
    const count = (q) => [q.title, q.subtitle, q.details, q.small].filter(Boolean);
    return fitParts((k) => { const q = textParts(p, u, W, k, fontData); return withTitle ? q : { ...q, title: null }; }, (q) => sum(count(q), gap * 0.8) + (RULE ? gap * 0.8 : 0), H);
  };

  /** Motivet eller designene i feltet r. Gir lag fra core/placedDesign.js, uten lagnummer. */
  const drawArt = (field, shaped) => {
    if (field.w < 4 || field.h < 4) return [];
    const kind = shaped && ['circle', 'arch'].includes(p.artShape) ? p.artShape : 'rect';
    const n = Math.max(1, designs.length);
    const out = [], pens = [];
    // Ett design beholder lagene sine. Flere design deler lag når strekene har samme farge
    const slotOf = (l, k) => {
      if (n === 1) return k;
      const c = (l.color || '#111111').toLowerCase();
      if (!pens.includes(c)) pens.push(c);
      return pens.indexOf(c);
    };
    designCells(field, n, p.artCols, gap, kind === 'arch' ? 0.8 : 1).forEach((cell, i) => {
      const d = designs[i];
      let r = cell, edge = null;
      if (kind === 'rect') r = shaped ? framed(cell, p.artBorder) : cell;
      else {
        const s = shapeIn(cell, kind);
        edge = s.ring;
        if (p.artBorder && p.artBorder !== 'none') frame.push(s.ring);
        // Et helt design må få plass i formen; ellers fyller det formen og kuttes rundt
        const whole = d && p.artFit !== 'cover' && (d.kind !== 'setup' || p.artRecompute === 'saved');
        r = whole ? s.inner : s.box;
      }
      let layers = d ? designIn(r, p, d, renderSetup, i) : drawMotif(r, p, rng);
      if (edge) layers = layers.map((l) => ({ ...l, polylines: clipToShape(l.polylines, [edge.slice(0, -1)], 'inside') }));
      layers.filter((l) => l.polylines.length).forEach((l, k) => out.push({ ...l, name: n > 1 ? 'Design' : l.name, slot: slotOf(l, k) }));
    });
    return out;
  };

  let art = [];
  const share = Math.max(0.1, Math.min(0.92, (p.artSharePct ?? 64) / 100));
  const layout = meta.params[0].options.includes(p.layout) ? p.layout : 'below';
  if (layout === 'text') setText(area, fitText(area.w, area.h), p.textPlace || 'spread');
  else if (layout === 'behind') {
    const pad = p.textBack === 'lines' ? 0 : (p.textClearMm ?? 4) + 2;
    const r = inset(area, pad);
    const { y0, y1 } = setText(r, fitText(r.w, r.h * 0.9), p.textPlace || 'spread');
    const c = p.textClearMm ?? 4;
    let holes = taken.map((t) => ({ x0: t.x0 - c, y0: t.y0 - c, x1: t.x1 + c, y1: t.y1 + c }));
    // Smale striper mellom to linjer tett på hverandre tas også bort
    taken.slice(1).forEach((t, i) => {
      const q = taken[i];
      if (t.y0 > q.y1 && t.y0 - q.y1 < 2 * c + gap) holes.push({ x0: Math.max(q.x0, t.x0) - c, x1: Math.min(q.x1, t.x1) + c, y0: q.y1, y1: t.y0 });
    });
    holes = holes.filter((t) => t.x1 > t.x0);
    if (pad && taken.length) {
      const q = p.textPlace === 'spread' ? null : { x0: area.x, y0: y0 - pad, x1: area.x + area.w, y1: y1 + pad };
      // Fordelt tekst får ett felt øverst og ett nederst
      const boxes = q ? [q] : panels(taken, area, pad);
      holes = boxes.map((t) => ({ x0: t.x0 - 0.01, y0: t.y0, x1: t.x1 + 0.01, y1: t.y1 }));
      if (p.textBack === 'frame') for (const t of boxes) frame.push([[t.x0, t.y0], [t.x1, t.y0], [t.x1, t.y1], [t.x0, t.y1], [t.x0, t.y0]]);
    }
    art = drawArt(area, false).map((l) => ({ ...l, polylines: knockout(l.polylines, holes, Math.min(3, c)) }));
  } else if (layout === 'side') {
    // Overskriften leses nedenfra og opp langs venstre kant
    const colMax = area.w * 0.34;
    const t = fitParts((k) => ({ title: titleBlock({ ...p, align: p.titleWidth === 'full' ? 'left' : p.align }, u, area.h, k, fontData) }), (q) => q.title?.h ?? 0, colMax).title;
    const colW = t ? t.h + gap * 1.2 : 0;
    if (t) { const off = p.titleWidth === 'full' ? slack(t, area.h, p) : 0; put(t, ([x, y]) => [area.x + y, area.y + area.h - x - off], true); }
    const r = { x: area.x + colW, y: area.y, w: area.w - colW, h: area.h };
    const any = has(p.subtitle) || has(p.details) || has(p.small);
    const artH = any ? (r.h - gap) * share : r.h;
    art = drawArt({ ...r, h: artH }, true);
    if (any) { const tr = { x: r.x, y: r.y + artH + gap, w: r.w, h: r.h - artH - gap }; setText(tr, fitText(tr.w, tr.h, false), 'spread'); }
  } else {
    const artH = (area.h - gap) * share, room = area.h - artH - (layout === 'above' ? 2 : 1) * gap;
    if (layout === 'below') {
      art = drawArt({ ...area, h: artH }, true);
      const tr = { x: area.x, y: area.y + area.h - room, w: area.w, h: room };
      setText(tr, fitText(tr.w, tr.h), 'spread');
    } else {
      const parts = fitText(area.w, room);
      const end = { ...parts, title: null, subtitle: null }, start = { ...parts, details: null, small: null };
      const endH = sum([parts.details, parts.small], gap * 0.8), startH = sum([parts.title, parts.subtitle], gap * 0.8);
      setText({ ...area, h: startH }, start, 'top');
      setText({ ...area, y: area.y + area.h - endH, h: endH }, end, 'top');
      // Plass som teksten ikke bruker, går til motivet
      const top = area.y + startH + (startH ? gap : 0), bottom = area.y + area.h - endH - (endH ? gap : 0);
      art = drawArt({ x: area.x, y: top + Math.max(0, (bottom - top - artH) / 2), w: area.w, h: Math.min(artH, bottom - top) }, true);
      if (RULE && endH) frame.push([[area.x, bottom + gap * 0.4], [area.x + area.w, bottom + gap * 0.4]]);
    }
  }

  const layers = [
    { layerIndex: 0, name: 'Overskriften', polylines: title },
    { layerIndex: 1, name: 'Fyll i overskriften', polylines: fill },
    { layerIndex: 2, name: 'Tekst', polylines: text },
    { layerIndex: 3, name: 'Ramme', polylines: frame },
  ].filter((l) => l.polylines.length);
  for (const l of art) {
    const k = p.artLayers === 'single' ? 0 : Math.min(MAX_DESIGN_LAYERS - 1, l.slot);
    const same = layers.find((q) => q.layerIndex === DESIGN_LAYER + k);
    if (same) same.polylines = same.polylines.concat(l.polylines);
    else layers.push({ layerIndex: DESIGN_LAYER + k, name: l.name || 'Design', polylines: l.polylines, color: l.color });
  }
  return [...layers, ...own.guides];
}

const close = (r) => (r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1] ? r : [...r, r[0]]);

/** Tekstlinjene samlet i felt på hele bredden: linjer som står nær hverandre, deler felt. */
function panels(taken, area, pad) {
  const out = [];
  for (const t of [...taken].sort((a, c) => a.y0 - c.y0)) {
    const last = out[out.length - 1];
    if (last && t.y0 - pad * 2 <= last.y1) last.y1 = Math.max(last.y1, t.y1 + pad);
    else out.push({ x0: area.x, x1: area.x + area.w, y0: Math.max(area.y, t.y0 - pad), y1: t.y1 + pad });
    out[out.length - 1].y1 = Math.min(area.y + area.h, out[out.length - 1].y1);
  }
  return out;
}
