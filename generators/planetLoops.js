// generators/planetLoops.js
// Planetløkker: banen til en planet slik den ser ut fra jorden. Jorden går selv i bane rundt solen, så planeten kommer
// nærmere og fjerner seg igjen, og på himmelen snur den og går en løkke. Plassene regnes ut i core/planets.js.

import { longDate, t } from '../core/i18n.js';
import { ring } from '../core/machine.js';
import { backwards, dateOf, dayNumber, fromEarth, onSky, turned } from '../core/planets.js';
import { textPolylines, textWidth } from '../core/strokeFont.js';

const PLANETS = { mercury: 'Merkur', venus: 'Venus', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn', uranus: 'Uranus', neptune: 'Neptun' };
/** Hele år til mønsteret omtrent går opp, og planetens egen omløpstid i dager. */
const WHOLE_YEARS = { mercury: 7, venus: 8, mars: 15, jupiter: 12, saturn: 29, uranus: 84, neptune: 165 };
const ORBIT_DAYS = { mercury: 88, venus: 225, mars: 687, jupiter: 4333, saturn: 10759, uranus: 30687, neptune: 60190 };

const above = { view: 'above' };
const sky = { view: 'sky' };
const between = { period: 'dates' };
const date = (part, label, def, extra = {}) => ({ key: part, noRandom: true, label, type: 'range', step: 1, default: def, ...extra });

export const meta = {
  id: 'planetLoops',
  name: 'Planetløkker',
  category: 'Astronomi, lyd og verktøy',
  seedless: true,
  series: () => ['planet', Object.keys(PLANETS)],
  fileVariant: 'planet',
  params: [
    { key: 'planet', label: 'Planet', type: 'select', options: Object.keys(PLANETS), labels: PLANETS, default: 'venus' },
    { key: 'view', label: 'Vis', type: 'select', options: ['above', 'sky'], labels: { above: 'Hele banen, med jorden i midten', sky: 'Løkkene på himmelen, én om gangen' }, default: 'above', help: 'Jorden går selv i bane rundt solen. Sett herfra kommer planeten derfor nærmere og fjerner seg igjen, og noen måneder om gangen ser den ut til å gå baklengs.' },
    { type: 'heading', label: 'Periode' },
    { key: 'period', noRandom: true, label: 'Hvor lenge', type: 'select', options: ['whole', 'today', 'dates'], labels: { whole: 'Til mønsteret går opp', today: 'Fra en dato til i dag', dates: 'Mellom to datoer' }, default: 'whole', help: 'Til mønsteret går opp: hele år, for eksempel åtte for Venus og tolv for Jupiter. Til i dag: tegningen blir litt lengre for hver dag. Velg «Mellom to datoer» for å låse den.' },
    date('startYear', 'Fra år', 2000, { min: 1900, max: 2100 }),
    date('startMonth', 'Fra måned', 1, { min: 1, max: 12 }),
    date('startDay', 'Fra dag', 1, { min: 1, max: 31 }),
    date('endYear', 'Til år', 2026, { min: 1900, max: 2100, showIf: between }),
    date('endMonth', 'Til måned', 12, { min: 1, max: 12, showIf: between }),
    date('endDay', 'Til dag', 31, { min: 1, max: 31, showIf: between }),
    { type: 'heading', label: 'Tegningen' },
    { key: 'earthMm', label: 'Jorden i midten (mm)', type: 'range', min: 0, max: 15, step: 0.5, default: 3, showIf: above },
    { key: 'sunPath', label: 'Tegn også solens bane', type: 'checkbox', default: false, showIf: above },
    { key: 'yearMarks', label: 'Et merke for hvert nyttår', type: 'checkbox', default: false, showIf: above },
    { key: 'endMarks', label: 'Ring rundt starten og slutten', type: 'checkbox', default: false },
    { key: 'skyStretch', label: 'Strekk løkkene i høyden (ganger)', type: 'range', min: 1, max: 12, step: 0.1, default: 3, showIf: sky, help: 'På himmelen er løkkene ofte svært flate. Lengst til venstre har de sin virkelige form.' },
    { key: 'runUpPct', label: 'Hvor mye av banen før og etter løkken (%)', type: 'range', min: 10, max: 200, step: 5, default: 70, showIf: sky },
    { key: 'showLabel', label: 'Navn og datoer', type: 'checkbox', default: true },
    { key: 'textMm', label: 'Høyde på teksten (mm)', type: 'range', min: 1.5, max: 15, step: 0.1, default: 4.5, showIf: { showLabel: true } },
    { key: 'partLayers', label: 'Eget lag for hver del', type: 'checkbox', default: true, advanced: true },
  ],
};

/** En dato som finnes: 31. februar blir den siste i måneden. */
const realDate = (y, m, d) => dayNumber(y, m, Math.min(d, new Date(Date.UTC(y, m, 0)).getUTCDate()));

/** Første og siste dag som tegnes, i dagnummer. */
export function periodOf(p, today = new Date()) {
  const from = realDate(p.startYear, p.startMonth, p.startDay);
  if (p.period === 'whole') return [from, realDate(p.startYear + WHOLE_YEARS[p.planet], p.startMonth, p.startDay)];
  const to = p.period === 'today' ? dayNumber(today.getFullYear(), today.getMonth() + 1, today.getDate()) : realDate(p.endYear, p.endMonth, p.endDay);
  return from <= to ? [from, to] : [to, from];
}

/** Følger banen fra dag til dag, med så korte steg at kurvene blir runde. */
function track(from, to, step, at) {
  const n = Math.max(1, Math.ceil((to - from) / step));
  return Array.from({ length: n + 1 }, (_, k) => at(from + ((to - from) * k) / n));
}

export function generate({ boundsMm: b, params: p, uiLang = 'nb' }) {
  const [from, to] = periodOf(p);
  const say = (days) => longDate(...dateOf(days), uiLang);
  const parts = { path: [], sun: [], marks: [], text: [] };
  const label = `${t(PLANETS[p.planet], uiLang)} · ${say(from)} – ${say(to)}`;
  let size = p.showLabel ? Math.min(p.textMm, b.h * 0.1) : 0;
  if (size) size = Math.min(size, (size * b.w) / textWidth(label, size, { keepCase: true }));
  const field = { ...b, h: b.h - size * 2.4 };

  if (p.view === 'sky') drawSky(p, field, [from, to], uiLang, parts, say);
  else drawAbove(p, field, [from, to], parts);

  if (size) {
    // Teksten står rett under tegningen, ikke nederst på arket
    let low = -Infinity;
    for (const pl of [...parts.path, ...parts.sun, ...parts.marks, ...parts.text]) for (const [, y] of pl) low = Math.max(low, y);
    parts.text.push(...textPolylines(label, b.x + b.w / 2, Math.min(b.y + b.h - size * 0.3, low + size * 2.1), size, { align: 'center', keepCase: true }));
  }
  const names = { path: 'Banen', sun: 'Solens bane', marks: 'Merker', text: 'Tekst' };
  const used = Object.keys(names).filter((k) => parts[k].length);
  if (!p.partLayers) return [{ layerIndex: 0, name: 'Banen', polylines: used.flatMap((k) => parts[k]) }];
  return used.map((k, i) => ({ layerIndex: i, name: names[k], polylines: parts[k] }));
}

/** Banen sett ovenfra (fra nord), med jorden i ro i midten. */
function drawAbove(p, b, [from, to], parts) {
  const step = Math.min(ORBIT_DAYS[p.planet], 365) / 200;
  const path = track(from, to, step, (d) => fromEarth(p.planet, d));
  const sun = p.sunPath ? track(from, Math.min(to, from + 365.25), 3, (d) => fromEarth('sun', d)) : [];
  // Målestokken følger den største avstanden, så hele banen får plass rundt jorden
  const far = Math.max(...[...path, ...sun].map(([x, y]) => Math.hypot(x, y)), 1e-6);
  const mark = p.endMarks ? 2 : 0.2;
  const k = (Math.min(b.w, b.h) / 2 - mark) / far;
  const [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2];
  const at = ([x, y]) => [cx + x * k, cy - y * k];
  parts.path.push(path.map(at));
  if (sun.length) parts.sun.push(sun.map(at));
  if (p.earthMm > 0) {
    const r = p.earthMm / 2;
    // Tegnet for jorden: en sirkel med et kors i
    parts.marks.push(ring(cx, cy, r), [[cx - r, cy], [cx + r, cy]], [[cx, cy - r], [cx, cy + r]]);
  }
  if (p.endMarks) for (const q of [path[0], path.at(-1)]) parts.marks.push(ring(...at(q), 1.6));
  if (p.yearMarks) {
    for (let y = dateOf(from)[0] + 1; dayNumber(y, 1, 1) <= to; y++) {
      const d = dayNumber(y, 1, 1);
      const [a, c] = [at(fromEarth(p.planet, d - 0.5)), at(fromEarth(p.planet, d + 0.5))];
      const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
      const [nx, ny] = [(-(c[1] - a[1]) / l) * 1.2, ((c[0] - a[0]) / l) * 1.2];
      const m = at(fromEarth(p.planet, d));
      parts.marks.push([[m[0] - nx, m[1] - ny], [m[0] + nx, m[1] + ny]]);
    }
  }
}

/** Én rute for hver gang planeten går baklengs, alle i samme målestokk. Øst er til venstre, som når vi ser opp mot sør. */
function drawSky(p, b, [from, to], lang, parts, say) {
  const loops = backwards(p.planet, from, to);
  const spans = loops.length ? loops.map(([a, c]) => [a - (c - a) * (p.runUpPct / 100), c + (c - a) * (p.runUpPct / 100), (a + c) / 2]) : [[from, to, (from + to) / 2]];
  const step = Math.min(ORBIT_DAYS[p.planet], 365) / 250;
  const drawn = spans.map(([a, c, mid]) => {
    const [lon0] = onSky(p.planet, mid);
    let at = turned(lon0, onSky(p.planet, a)[0]);
    let was = onSky(p.planet, a)[0];
    const pts = track(a, c, step, (d) => {
      const [lon, lat] = onSky(p.planet, d);
      at += turned(was, lon);
      was = lon;
      return [-at, -lat * p.skyStretch];
    });
    const [xs, ys] = [pts.map((q) => q[0]), pts.map((q) => q[1])];
    return { pts, mid, x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  });
  const [w, h] = [Math.max(...drawn.map((d) => d.w)), Math.max(...drawn.map((d) => d.h), 0.01)];
  // Så mange kolonner som gir de største løkkene
  let best = null;
  for (let cols = 1; cols <= drawn.length; cols++) {
    const rows = Math.ceil(drawn.length / cols);
    const [cw, ch] = [b.w / cols, b.h / rows];
    const text = p.showLabel && loops.length ? Math.min(p.textMm * 0.7, cw * 0.066) : 0;
    const k = Math.min((cw * 0.84) / w, (ch * 0.84 - text * 2.6) / h);
    if (k > 0 && (!best || k > best.k)) best = { cols, rows, cw, ch, text, k };
  }
  if (!best) return;
  const { cols, cw, text, k } = best;
  // Radene trekkes sammen når løkkene er lave, så de ikke flyter med mye tomrom mellom seg
  const ch = Math.min(best.ch, h * k + text * 2.6 + Math.max(6, cw * 0.14));
  const top = b.y + (b.h - ch * best.rows) / 2;
  drawn.forEach((d, i) => {
    const row = Math.floor(i / cols);
    const inRow = Math.min(cols, drawn.length - row * cols);
    const cx = b.x + b.w / 2 + ((i % cols) - (inRow - 1) / 2) * cw;
    const cy = top + (row + 0.5) * ch - text * 1.3;
    const line = d.pts.map(([x, y]) => [cx + (x - d.x - d.w / 2) * k, cy + (y - d.y - d.h / 2) * k]);
    parts.path.push(line);
    if (p.endMarks) for (const q of [line[0], line.at(-1)]) parts.marks.push(ring(...q, 1.2));
    if (text > 1) parts.text.push(...textPolylines(say(d.mid), cx, cy + (h * k) / 2 + text * 2.1, text, { align: 'center', keepCase: true }));
  });
}
