// core/mapGeometry.js
// Maske (rektangel, sirkel, sekskant) og klipping av polylinjer mot konvekse polygoner,
// pluss kartpynt: målestokk, nordpil, tittel og koordinater. DOM-fri.

import { textPolylines, textWidth } from './strokeFont.js';
import { formatLatLon } from './geoProjection.js';
import { t } from './i18n.js';

/** Maskepolygon (med klokka, lukket) innenfor tegneområdet, eller null for rektangel/ingen. */
export function maskPolygon(shape, b) {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const r = Math.min(b.w, b.h) / 2;
  if (shape === 'circle') {
    const n = 180;
    return Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * Math.PI * 2), cy + r * Math.sin((i / n) * Math.PI * 2)]);
  }
  if (shape === 'hexagon') return Array.from({ length: 6 }, (_, i) => [cx + r * Math.cos((i / 6) * Math.PI * 2 + Math.PI / 6), cy + r * Math.sin((i / 6) * Math.PI * 2 + Math.PI / 6)]);
  return null;
}

/** Klipper polylinjer mot et konvekst polygon (Cyrus–Beck per segment, deler linjen der den går ut). */
export function clipToConvex(polylines, poly) {
  const n = poly.length;
  // Innovervendte normaler (polygonet kan gå begge veier)
  let area = 0;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = poly[i];
    const [x1, y1] = poly[(i + 1) % n];
    area += x0 * y1 - x1 * y0;
  }
  const sgn = area > 0 ? 1 : -1;
  const edges = poly.map(([x0, y0], i) => {
    const [x1, y1] = poly[(i + 1) % n];
    return { px: x0, py: y0, nx: -(y1 - y0) * sgn, ny: (x1 - x0) * sgn };
  });
  const clipSeg = (a, b) => {
    let t0 = 0;
    let t1 = 1;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    for (const e of edges) {
      const num = (a[0] - e.px) * e.nx + (a[1] - e.py) * e.ny;
      const den = dx * e.nx + dy * e.ny;
      if (Math.abs(den) < 1e-12) {
        if (num < 0) return null;
        continue;
      }
      const t = -num / den;
      if (den > 0) t0 = Math.max(t0, t);
      else t1 = Math.min(t1, t);
      if (t0 > t1) return null;
    }
    return [t0, t1];
  };
  const out = [];
  for (const pl of polylines) {
    let cur = null;
    for (let i = 1; i < pl.length; i++) {
      const a = pl[i - 1];
      const b = pl[i];
      const r = clipSeg(a, b);
      if (!r) {
        if (cur) out.push(cur), (cur = null);
        continue;
      }
      const pa = [a[0] + (b[0] - a[0]) * r[0], a[1] + (b[1] - a[1]) * r[0]];
      const pb = [a[0] + (b[0] - a[0]) * r[1], a[1] + (b[1] - a[1]) * r[1]];
      if (!cur) cur = [pa];
      cur.push(pb);
      if (r[1] < 1) out.push(cur), (cur = null);
    }
    if (cur && cur.length >= 2) out.push(cur);
  }
  return out.filter((pl) => pl.length >= 2);
}

/** Pen avrunding av målestokklengde: 1, 2 eller 5 · 10^n meter. */
function niceLength(m) {
  const p = 10 ** Math.floor(Math.log10(m));
  for (const k of [5, 2, 1]) if (k * p <= m) return k * p;
  return p;
}

/** Kildene til høydedata, slik de skrives på kartet. */
const DEM_CREDITS = {
  dk: 'KLIMADATASTYRELSEN, DANMARKS HØJDEMODEL',
  no: 'KARTVERKET',
  se: 'LANTMÄTERIET',
  tilezen: 'KARTVERKET, COPERNICUS EU-DEM, USGS',
  mapterhorn: 'MAPTERHORN.COM/ATTRIBUTION',
  etopo: 'NOAA ETOPO1',
};

/** Kort kildetekst for kartdata som faktisk er brukt: 'osm' og 'dem:<kilde>' (se DEM_CREDITS). */
export function mapCreditText(sources, lang = 'nb') {
  const list = [...(sources || [])];
  const parts = [];
  if (list.includes('osm')) parts.push(t('KARTDATA (C) OPENSTREETMAP-BIDRAGSYTERE, ODBL', lang));
  const dem = [...new Set(list.filter((s) => /^dem(:|$)/.test(s)).map((s) => DEM_CREDITS[s.slice(4)] || DEM_CREDITS.tilezen))];
  if (dem.length) parts.push(`${t('HØYDEDATA:', lang)} ${dem.join(', ')}`);
  return parts.join(' · ');
}

/** Deler en tekst i linjer som får plass i bredden. Ett ord som er for bredt, gir en for bred linje. */
function wrapText(text, width, measure) {
  const lines = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const last = lines.length - 1;
    if (last >= 0 && measure(`${lines[last]} ${word}`) <= width) lines[last] += ` ${word}`;
    else lines.push(word);
  }
  return lines;
}

/** Teksten i riktig størrelse: krympes litt før den deles, og krympes videre hvis et ord fortsatt er for bredt. */
function fitText(text, size, width, { keepCase = false, spacing = 0, shrink = 0.7 } = {}) {
  const measure = (s) => (str) => textWidth(str, s, { keepCase }) + s * spacing * Math.max(0, [...str].length - 1);
  const one = measure(size)(text);
  let sz = one > width ? Math.max(size * shrink, (size * width) / one) : size;
  const lines = one * (sz / size) <= width + 1e-6 ? [text] : wrapText(text, width, measure(sz));
  const widest = Math.max(...lines.map(measure(sz)));
  if (widest > width) sz *= width / widest;
  return { lines, size: sz, keepCase, letterSpacing: sz * spacing };
}

/**
 * Teksten under kartet (overskrift, koordinater, målestokk og kilder) i rekkefølge, med plassering fra toppen
 * av tekstfeltet. `area` er hele feltet som kan tegnes på; kartet får resten av høyden (se mapArea).
 */
function textBlock(area, o, maxHeight = area.h / 3) {
  // Teksten følger størrelsen på arket: A4-tegneområde = 1, A3 ≈ 1,4, A5 ≈ 0,7 (pluss brukerens egen skala)
  let k = Math.max(0.35, Math.min(4, Math.sqrt((area.w * area.h) / (170 * 257)))) * Math.max(0.3, o.mapTextScale ?? 1);
  const credit = o.showMapCredit !== false ? mapCreditText(o.sources, o.uiLang || 'nb') : '';
  const title = o.showTitle ? String(o.title || '').trim() : '';
  const own = String(o.mapSubtitleText || '').trim();
  const sub = o.showCoordinates ? own || formatLatLon(o.mapLat, o.mapLon, 4, o.uiLang) : '';
  const build = () => {
    const rows = [];
    let y = 2 * k;
    const add = (text, size, align, opts = {}) => {
      const f = fitText(text, size, opts.width ?? area.w, opts);
      for (const line of f.lines) {
        y += f.size * (/\p{M}/u.test(line.normalize('NFD')) ? 1.3 : 1.05); // plass til ringer og prikker over store bokstaver
        rows.push({ ...f, line, y, align });
        y += f.size * (f.keepCase || align === 'right' ? 0.45 : 0.3);
      }
    };
    if (title) {
      add(title.toUpperCase(), 5 * k, 'center', { spacing: 0.25 });
      y += 0.9 * k;
    }
    let bar = null;
    if (o.showScaleBar) {
      const barTop = y;
      // Høyeste bredde, så plasseringen ikke avhenger av målestokken (den er ikke kjent før kartet har fått plassen sin)
      bar = { maxMm: Math.min(40 * k, area.w * 0.25) };
      const beside = area.w - 2 * (bar.maxMm + 4.5 * k + textWidth('500 KM', 2.2 * k)); // koordinatene står midt på, linjen til venstre
      const size = 2.75 * k;
      const fits = !sub || textWidth(sub, size * 0.85, { keepCase: !!own }) <= beside;
      if (sub && fits) add(sub, size, 'center', { keepCase: !!own, width: beside, shrink: 0.85 });
      bar.y = Math.max(barTop + 2.75 * k, fits && rows.length && sub ? rows[rows.length - 1].y : 0);
      y = Math.max(y, bar.y + 1 * k);
      if (sub && !fits) add(sub, size, 'center', { keepCase: !!own });
    } else if (sub) add(sub, 2.75 * k, 'center', { keepCase: !!own });
    if (credit) {
      if (rows.length || bar) y += 1.4 * k;
      add(credit, Math.max(1.3, 1.5 * Math.min(1.6, k)), 'right', { shrink: 0.85 });
    }
    return { rows, bar, height: rows.length || bar ? y : 0, k };
  };
  // Stor skrift på et lite ark: teksten får høyst en tredel av høyden
  let block = build();
  for (let i = 0; i < 12 && block.height > maxHeight + 1e-6; i++) {
    k *= 0.85;
    block = build();
  }
  return block;
}

/** Kartet får plassen over teksten: feltet det skal tegnes i, når teksten også skal inn i `area`. */
export function mapArea(area, o) {
  return { ...area, h: area.h - Math.min(area.h / 2, textBlock(area, o).height) };
}

/**
 * Kartpynt: teksten nederst i `area` (hele feltet innenfor margene), og nordpilen i kartet `b`.
 * o: globale innstillinger + { title, sources }. Returnerer polylinjer.
 */
export function mapDecorations(view, area, b, o) {
  const out = [];
  const { rows, bar, height, k } = textBlock(area, o, area.y + area.h - b.y - b.h);
  // Er noe av kildeteksten ikke i bruk likevel, står resten samlet nederst
  const top = area.y + area.h - height;
  for (const r of rows) {
    const x = r.align === 'right' ? area.x + area.w : area.x + area.w / 2;
    out.push(...textPolylines(r.line, x, top + r.y, r.size, { align: r.align, letterSpacing: r.letterSpacing, keepCase: r.keepCase }));
  }
  if (bar) {
    const meters = niceLength(bar.maxMm * view.metersPerMm);
    const label = meters >= 1000 ? `${meters / 1000} KM` : `${meters} M`;
    const x0 = area.x, y0 = top + bar.y, x1 = x0 + meters * view.mmPerMeter;
    out.push([[x0, y0 - 1.2 * k], [x0, y0], [x1, y0], [x1, y0 - 1.2 * k]]);
    out.push([[(x0 + x1) / 2, y0], [(x0 + x1) / 2, y0 - 0.8 * k]]);
    out.push(...textPolylines(label, x1 + 1.5 * k, y0 + 0.2 * k, 2.2 * k));
  }
  if (o.showNorthArrow) {
    const s = 7 * k;
    const cx = b.x + b.w - 7 * k;
    const cy = b.y + 9 * k;
    // Pilen dreies like mye som kartet, så den alltid peker mot nord
    const rotDeg = (view.rotationDeg * Math.PI) / 180;
    const R = ([x, y]) => [cx + x * Math.cos(rotDeg) - y * Math.sin(rotDeg), cy + x * Math.sin(rotDeg) + y * Math.cos(rotDeg)];
    out.push([R([0, -s / 2]), R([s * 0.28, s / 2]), R([0, s * 0.25]), R([-s * 0.28, s / 2]), R([0, -s / 2])]);
    out.push([R([0, -s / 2]), R([0, s * 0.25])]);
    out.push(...textPolylines('N', 0, 0, 2.6 * k, { align: 'center' }).map((pl) => pl.map(([x, y]) => R([x, y - s / 2 - 1.2 * k]))));
  }
  return out;
}
