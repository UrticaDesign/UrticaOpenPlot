// generators/seismograph.js
// Seismograf: ekte målinger av jordskjelv, tegnet som på papirtrommelen til en seismograf, som rygglinjer, som spiral,
// i tre retninger eller som veien bakken flyttet seg. Målingene endres ikke: ingen støy eller tilfeldighet legges til.

import { ARCHIVE } from '../core/seismicArchive.js';
import { STATIONS } from '../core/seismicStations.js';
import { COMPONENTS, GAP, PEAK, traceKey, unpackTrace } from '../core/seismicTrace.js';
import { longDate, t } from '../core/i18n.js';
import { textPolylines, textWidth } from '../core/strokeFont.js';

const known = (p) => p.source !== 'date';
const rowed = (p) => p.style === 'drum' || p.style === 'ridge';
const COLORS = { main: '#1a1a1a', side: '#1f6f8b', third: '#a8452e', text: '#6b6b6b' };

export const QUAKES = {
  tohoku: 'Tohoku i Japan, 2011',
  sumatra: 'Sumatra i Indonesia, 2004',
  kamtsjatka: 'Kamtsjatka i Russland, 2025',
  chile: 'Maule i Chile, 2010',
  tyrkia: 'Tyrkia og Syria, 2023',
  nepal: 'Nepal, 2015',
  myanmar: 'Myanmar, 2025',
  haiti: 'Haiti, 2010',
  kobe: 'Kobe i Japan, 1995',
  janmayen: 'Jan Mayen, 2012',
  svalbard: 'Svalbard, 2008',
  skaane: 'Skåne i Sverige, 2008',
  dagmar: 'Uten jordskjelv: bølgene fra havet under orkanen Dagmar, 2011',
};

export const meta = {
  id: 'seismograph',
  name: 'Seismograf (ekte målinger)',
  category: 'Natur og kultur',
  seedless: true,
  usesSeismic: true,
  fileVariant: 'quake',
  series: (p) => (p.source === 'date' ? ['style', ['drum', 'ridge', 'spiral', 'three', 'motion']] : ['quake', Object.keys(QUAKES)]),
  starts: [
    { name: 'Papirtrommel: Japan 2011', params: {} },
    { name: 'Rygglinjer: Chile 2010', params: { quake: 'chile', style: 'ridge', rows: 40, amplitudeMm: 26 } },
    { name: 'Spiral: Sumatra 2004', params: { quake: 'sumatra', style: 'spiral', amplitudeMm: 16 } },
    { name: 'Veien bakken gikk: Kamtsjatka 2025', params: { quake: 'kamtsjatka', style: 'motion', fromPct: 15 } },
    { name: 'Tre retninger: Svalbard 2008', params: { quake: 'svalbard', style: 'three', toPct: 60 } },
    { name: 'Havet under orkanen Dagmar', params: { quake: 'dagmar', rows: 30, amplitudeMm: 5 } },
  ],
  params: [
    { key: 'source', label: 'Målingen kommer fra', type: 'select', options: ['known', 'date'], labels: { known: 'Kjente jordskjelv (virker uten nett)', date: 'Egen dato og stasjon' }, default: 'known', noRandom: true, help: 'Med egen dato velger du dag, klokkeslett og seismograf under «Seismograf» og trykker «Hent målinger».' },
    { key: 'quake', label: 'Jordskjelv', type: 'select', options: Object.keys(QUAKES), labels: QUAKES, default: 'tohoku', showIf: known, help: 'Målt i Kongsberg, unntatt Svalbard, som er målt i Ny-Ålesund. Mange mistet livet i flere av disse jordskjelvene. Tenk over det når du velger, deler eller gir bort tegningen.' },
    { key: 'style', label: 'Tegnes som', type: 'select', options: ['drum', 'ridge', 'spiral', 'three', 'motion'], labels: { drum: 'Papirtrommel: linje under linje', ridge: 'Rygglinjer: skjuler det som er bak', spiral: 'Spiral', three: 'Tre retninger, hver i sitt lag', motion: 'Veien bakken gikk' }, default: 'drum' },
    { key: 'component', label: 'Retning', type: 'select', options: COMPONENTS, labels: { z: 'Opp og ned', n: 'Vannrett, omtrent nord–sør', e: 'Vannrett, omtrent øst–vest' }, default: 'z', showIf: (p) => p.style !== 'three' && p.style !== 'motion' },
    { key: 'plane', label: 'Sett', type: 'select', options: ['above', 'side'], labels: { above: 'Ovenfra: vannrette bevegelser', side: 'Fra siden: opp, ned og øst–vest' }, default: 'above', showIf: { style: 'motion' } },
    { key: 'rows', label: 'Antall linjer', type: 'range', min: 1, max: 120, step: 1, default: 24, showIf: rowed },
    { key: 'turns', label: 'Antall runder', type: 'range', min: 1, max: 60, step: 1, default: 14, showIf: { style: 'spiral' } },
    { key: 'innerPct', label: 'Hull i midten (%)', type: 'range', min: 0, max: 90, step: 1, default: 18, showIf: { style: 'spiral' } },
    { key: 'amplitudeMm', label: 'Største utslag (mm)', type: 'range', min: 1, max: 100, step: 0.5, default: 30, showIf: (p) => p.style !== 'motion' },
    { key: 'fromPct', label: 'Utsnitt: start (%)', type: 'range', min: 0, max: 99, step: 0.5, default: 0, noRandom: true },
    { key: 'toPct', label: 'Utsnitt: slutt (%)', type: 'range', min: 1, max: 100, step: 0.5, default: 100, noRandom: true },

    { type: 'heading', label: 'Målingen' },
    { key: 'waves', label: 'Bølger som vises', type: 'select', options: ['all', 'long', 'short'], labels: { all: 'Alle, slik de ble målt', long: 'Bare de lange, rolige bølgene', short: 'Bare de korte, raske bølgene' }, default: 'all', advanced: true },
    { key: 'keepApart', label: 'Hold rolige linjer fra hverandre', type: 'checkbox', default: true, showIf: rowed, advanced: true, help: 'På en rolig dag blir alle linjene omtrent like høye. Da senkes høyden på hele tegningen, så linjene ikke flyter sammen.' },
    { key: 'liftPct', label: 'Løft fram svake utslag (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, noRandom: true, advanced: true, help: 'Ved 0 er høyden i riktig forhold til målingen. Høyere verdier gjør små utslag større enn de var.' },
    { key: 'stepMm', label: 'Avstand mellom punktene (mm)', type: 'range', min: 0.1, max: 2, step: 0.05, default: 0.25, advanced: true, help: 'Lave tall gir flere detaljer og flere punkter. Høye tall gir en grovere linje.' },

    { type: 'heading', label: 'Tekst og tid' },
    { key: 'labels', label: 'Tekst på arket', type: 'select', options: ['full', 'source', 'none'], labels: { full: 'Sted, tid og kilde', source: 'Bare kilden', none: 'Ingen' }, default: 'full', noRandom: true, help: 'Målingene kan brukes fritt når kilden er nevnt (CC BY 4.0). Velger du «Ingen» og deler tegningen, må kilden stå et annet sted.' },
    { key: 'textMm', label: 'Høyde på teksten (mm)', type: 'range', min: 1.5, max: 10, step: 0.1, default: 2.6, showIf: { labels: '!none' }, advanced: true },
    { key: 'timeMarks', label: 'Klokkeslett og minuttmerker', type: 'checkbox', default: true, showIf: { style: 'drum' }, advanced: true },

    // Settes i seksjonen «Seismograf» (sketch.js)
    { key: 'station', label: 'Seismograf', type: 'select', options: Object.keys(STATIONS), labels: Object.fromEntries(Object.entries(STATIONS).map(([k, v]) => [k, v[1]])), default: 'KONO', hidden: true, noRandom: true },
    { key: 'day', label: 'Dato (UTC)', type: 'text', default: '', hidden: true, noRandom: true },
    { key: 'startTime', label: 'Klokkeslett (UTC)', type: 'text', default: '00:00', hidden: true, noRandom: true },
    { key: 'lengthMin', label: 'Lengde', type: 'select', options: ['5', '10', '20', '30', '60', '120', '180', '360', '720', '1440'], labels: { 5: '5 minutter', 10: '10 minutter', 20: '20 minutter', 30: '30 minutter', 60: '1 time', 120: '2 timer', 180: '3 timer', 360: '6 timer', 720: '12 timer', 1440: '24 timer' }, default: '1440', hidden: true, noRandom: true },
  ],
};

const quakeOf = (p) => (Object.hasOwn(ARCHIVE, p.quake) ? p.quake : 'tohoku');
const unpacked = new Map();
/** Målingen som skal tegnes, eller null når den ikke er hentet ennå. */
function traceFor(p, data) {
  if (!known(p)) return data?.traces?.[traceKey(p)] ?? null;
  const id = quakeOf(p);
  if (!unpacked.has(id)) unpacked.set(id, unpackTrace(ARCHIVE[id]));
  return unpacked.get(id);
}

/** Glidende snitt over w verdier, tre ganger. Hull forblir hull. */
function calm(v, w) {
  let cur = v;
  const half = Math.max(1, Math.round(w / 2));
  for (let pass = 0; pass < 3; pass++) {
    const sum = new Float64Array(v.length + 1);
    const hits = new Uint32Array(v.length + 1);
    for (let i = 0; i < v.length; i++) {
      const ok = cur[i] === cur[i];
      sum[i + 1] = sum[i] + (ok ? cur[i] : 0);
      hits[i + 1] = hits[i] + (ok ? 1 : 0);
    }
    cur = cur.map((x, i) => {
      if (x !== x) return x;
      const a = Math.max(0, i - half);
      const b = Math.min(v.length, i + half + 1);
      return (sum[b] - sum[a]) / (hits[b] - hits[a]);
    });
  }
  return cur;
}

/** Utsnittet av én retning, fra −1 til 1. NaN der det ikke er målt. */
function pick(trace, c, p) {
  const lo = Math.min(p.fromPct, p.toPct);
  const hi = Math.max(lo + 0.5, p.fromPct, p.toPct);
  const n = trace[c].length;
  const a = Math.min(n - 2, Math.floor((n * lo) / 100));
  const b = Math.max(a + 2, Math.ceil((n * hi) / 100));
  let v = Float64Array.from(trace[c], (x) => (x === GAP ? NaN : x / PEAK));
  if (p.waves === 'long') {
    // Instrumentet driver sakte gjennom døgnet. Det er ikke bølger, og ville skjøvet linjene bort fra klokkeslettet
    const drift = calm(v, 400 * trace.rate);
    v = calm(v, 15 * trace.rate).map((x, i) => x - drift[i]);
  }
  if (p.waves === 'short') {
    const slow = calm(v, Math.max(3, 5 * trace.rate));
    v = v.map((x, i) => x - slow[i]);
  }
  return { v: v.slice(a, b), start: trace.start + (a / trace.rate) * 1000, seconds: (b - a) / trace.rate };
}

const topOf = (list) => list.reduce((m, v) => v.reduce((q, x) => (Math.abs(x) > q ? Math.abs(x) : q), m), 0) || 1;
const lift = (x, p) => (p.liftPct ? Math.sign(x) * Math.abs(x) ** (1 - (0.75 * p.liftPct) / 100) : x);

/**
 * Leser `count` jevnt fordelte verdier fra i0 til i1 (desimaltall). Er målingen tettere enn punktene, brukes høyeste og
 * laveste verdi annenhver gang, i den rekkefølgen de kom, så ingen topper blir borte.
 */
function resample(v, i0, i1, count) {
  const out = new Float64Array(count);
  const step = (i1 - i0) / (count - 1);
  if (step <= 1) {
    for (let k = 0; k < count; k++) {
      const at = Math.min(v.length - 1, i0 + k * step);
      const a = Math.floor(at);
      const b = Math.min(v.length - 1, a + 1);
      out[k] = at === a ? v[a] : v[a] + (v[b] - v[a]) * (at - a);
    }
    return out;
  }
  for (let k = 0; k < count; k += 2) {
    const a = Math.floor(i0 + k * step);
    const b = Math.min(v.length, Math.max(a + 1, Math.ceil(i0 + (k + 2) * step)));
    let min = -1;
    let max = -1;
    for (let i = a; i < b; i++) {
      if (v[i] !== v[i]) continue;
      if (min < 0 || v[i] < v[min]) min = i;
      if (max < 0 || v[i] > v[max]) max = i;
    }
    out[k] = min < 0 ? NaN : v[Math.min(min, max)];
    if (k + 1 < count) out[k + 1] = min < 0 ? NaN : v[Math.max(min, max)];
  }
  return out;
}

/** Polylinjer gjennom punktene, brutt der at(k) gir null. */
function chain(count, at) {
  const out = [];
  let cur = [];
  for (let k = 0; k < count; k++) {
    const q = at(k);
    if (q) cur.push(q);
    else if (cur.length) {
      if (cur.length > 1) out.push(cur);
      cur = [];
    }
  }
  if (cur.length > 1) out.push(cur);
  return out;
}

const pad = (n) => String(n).padStart(2, '0');
const clock = (ms, seconds = false) => {
  const d = new Date(ms);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}${seconds ? `:${pad(d.getUTCSeconds())}` : ''}`;
};

/** Linjene under hverandre. Avstanden velges så også de høyeste utslagene får plass. */
function stackRows(b, p, part, { count, left, clear = 0, roomy = 0.8 }) {
  const x0 = b.x + left;
  const w = b.w - left;
  const cols = Math.max(8, Math.ceil(w / p.stepMm) + 1);
  const per = (part.v.length - 1) / count;
  const top = topOf([part.v]);
  const lines = Array.from({ length: count }, (_, r) => resample(part.v, r * per, (r + 1) * per, cols).map((x) => lift(x / top, p)));
  let amp = Math.min(p.amplitudeMm, b.h / 2);
  if (p.keepApart && count > 1) {
    // Den midterste av linjene etter høyde avgjør: et jordskjelv får fortsatt gå over nabolinjene
    const highs = lines.map((l) => l.reduce((m, y) => Math.max(m, Math.abs(y) || 0), 0)).sort((q, r) => q - r);
    amp = Math.min(amp, ((b.h / count) * roomy) / (highs[count >> 1] || 1));
  }
  const up = lines.map((l) => l.reduce((m, y) => (y > m ? y : m), 0) * amp);
  const down = lines.map((l) => l.reduce((m, y) => (-y > m ? -y : m), 0) * amp);
  up[0] = Math.max(up[0], clear); // plass til klokkeslettet ved den øverste linjen
  let head = up[0];
  let foot = down[count - 1];
  for (let pass = 0; pass < 6 && count > 1; pass++) {
    const gap = Math.max(0, b.h - head - foot) / (count - 1);
    head = Math.max(...up.map((u, r) => u - r * gap));
    foot = Math.max(...down.map((u, r) => u - (count - 1 - r) * gap));
  }
  const gap = count > 1 ? Math.max(0, b.h - head - foot) / (count - 1) : 0;
  const baseOf = (r) => (count > 1 ? b.y + head + r * gap : b.y + (b.h + head - foot) / 2);
  return { lines, cols, amp, baseOf, xOf: (k) => x0 + (w * k) / (cols - 1), x0, w };
}

function drum(b, p, part) {
  const count = Math.round(p.rows);
  const size = Math.min(2.2, (b.h / count) * 0.6);
  const marks = p.timeMarks && size >= 1;
  const rowMs = (part.seconds * 1000) / count;
  const withSeconds = rowMs < 60000;
  const left = marks ? textWidth(withSeconds ? '00:00:00' : '00:00', size) + 2.5 : 0;
  const s = stackRows(b, p, part, { count, left, clear: marks ? size / 2 : 0 });
  const main = s.lines.flatMap((l, r) => chain(s.cols, (k) => (l[k] === l[k] ? [s.xOf(k), s.baseOf(r) - l[k] * s.amp] : null)));
  const text = [];
  if (marks) {
    // Merker for hvert minutt, eller sjeldnere når det blir trangt
    const every = [1, 5, 15, 60, 180, 360].map((m) => m * 60000).find((ms) => (ms / rowMs) * s.w >= 6) ?? 0;
    for (let r = 0; r < count; r++) {
      const from = part.start + r * rowMs;
      const y = s.baseOf(r);
      text.push(...textPolylines(clock(from, withSeconds), b.x, y + size / 2, size));
      if (every) for (let at = Math.ceil(from / every) * every; at < from + rowMs; at += every) {
        const x = s.x0 + ((at - from) / rowMs) * s.w;
        text.push([[x, y + 0.6], [x, Math.min(b.y + b.h, y + 1.8)]]);
      }
    }
  }
  return { main, text };
}

function ridge(b, p, part) {
  const count = Math.round(p.rows);
  const s = stackRows(b, p, part, { count, left: 0, roomy: 1.6 });
  const horizon = new Float64Array(s.cols).fill(Infinity);
  const main = [];
  for (let r = count - 1; r >= 0; r--) {
    const base = s.baseOf(r);
    const ys = s.lines[r].map((v) => base - v * s.amp);
    const seen = (k) => ys[k] < horizon[k] - 1e-9;
    let cur = [];
    const end = () => {
      if (cur.length > 1) main.push(cur);
      cur = [];
    };
    for (let k = 0; k < s.cols; k++) {
      if (ys[k] !== ys[k]) {
        end();
        continue;
      }
      // Der linjen går bak den foran, regnes krysningspunktet ut, så linjene møtes
      if (k && ys[k - 1] === ys[k - 1] && seen(k) !== seen(k - 1) && Number.isFinite(horizon[k]) && Number.isFinite(horizon[k - 1])) {
        const a = ys[k - 1] - horizon[k - 1];
        const c = ys[k] - horizon[k];
        const f = a / (a - c || 1);
        cur.push([s.xOf(k - 1 + f), ys[k - 1] + (ys[k] - ys[k - 1]) * f]);
        if (!seen(k)) end();
      }
      if (seen(k)) cur.push([s.xOf(k), ys[k]]);
      else if (cur.length > 1) end();
    }
    end();
    for (let k = 0; k < s.cols; k++) if (ys[k] < horizon[k]) horizon[k] = ys[k];
  }
  return { main, text: [] };
}

function spiral(b, p, part) {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const R = Math.min(b.w, b.h) / 2;
  const turns = Math.round(p.turns);
  const amp = Math.min(p.amplitudeMm, R * 0.45);
  const r0 = Math.max(amp * 0.9, (R * p.innerPct) / 100);
  const top = topOf([part.v]);
  // Utslaget ytterst avgjør hvor langt ut spiralen kan gå
  const outer = R - amp;
  const inner = Math.min(r0, outer * 0.95);
  const count = Math.max(200, Math.ceil((turns * Math.PI * (inner + outer)) / p.stepMm));
  // Like lang tid per millimeter hele veien: vinkelen følger buelengden
  const span = outer ** 2 - inner ** 2;
  const vals = resample(part.v, 0, part.v.length - 1, count);
  return {
    main: chain(count, (k) => {
      if (vals[k] !== vals[k]) return null;
      const base = Math.sqrt(inner ** 2 + (span * k) / (count - 1));
      const a = ((base - inner) / (outer - inner)) * turns * 2 * Math.PI - Math.PI / 2;
      const r = Math.max(0, base + lift(vals[k] / top, p) * amp);
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    }),
    text: [],
  };
}

function three(b, p, trace) {
  const parts = COMPONENTS.map((c) => (trace[c] ? pick(trace, c, p) : null));
  const top = topOf(parts.filter(Boolean).map((q) => q.v)); // samme målestokk, så retningene kan sammenlignes
  const h = b.h / 3;
  const amp = Math.min(p.amplitudeMm, h * 0.48);
  const cols = Math.max(8, Math.ceil(b.w / p.stepMm) + 1);
  return parts.map((q, i) => {
    if (!q) return [];
    const l = resample(q.v, 0, q.v.length - 1, cols);
    return chain(cols, (k) => (l[k] === l[k] ? [b.x + (b.w * k) / (cols - 1), b.y + h * (i + 0.5) - lift(l[k] / top, p) * amp] : null));
  });
}

/** Bakkens vei: to retninger tegnet mot hverandre, med myk kurve mellom målingene. */
function motion(b, p, trace) {
  const flat = p.plane === 'above';
  const cy = flat ? 'n' : 'z';
  if (!trace.e || !trace[cy]) return [];
  const [x, y] = ['e', cy].map((c) => pick(trace, c, p).v);
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
  const ok = (i) => x[i] === x[i] && y[i] === y[i];
  for (let i = 0; i < x.length; i++) {
    if (!ok(i)) continue;
    x0 = Math.min(x0, x[i]);
    x1 = Math.max(x1, x[i]);
    y0 = Math.min(y0, y[i]);
    y1 = Math.max(y1, y[i]);
  }
  if (!Number.isFinite(x0)) return [];
  const k = Math.min(b.w / (x1 - x0 || 1), b.h / (y1 - y0 || 1)) * 0.98; // likt i begge retninger
  const at = (i) => [b.x + b.w / 2 + (x[i] - (x0 + x1) / 2) * k, b.y + b.h / 2 - (y[i] - (y0 + y1) / 2) * k];
  const inside = ([u, v]) => [Math.max(b.x, Math.min(b.x + b.w, u)), Math.max(b.y, Math.min(b.y + b.h, v))];
  const out = [];
  let cur = [];
  for (let i = 0; i < x.length; i++) {
    if (!ok(i)) {
      if (cur.length > 1) out.push(cur);
      cur = [];
      continue;
    }
    const q = at(i);
    if (!cur.length) cur.push(q);
    if (i + 1 >= x.length || !ok(i + 1)) continue;
    const r = at(i + 1);
    const before = i && ok(i - 1) ? at(i - 1) : q;
    const after = i + 2 < x.length && ok(i + 2) ? at(i + 2) : r;
    const steps = Math.max(1, Math.min(24, Math.ceil(Math.hypot(r[0] - q[0], r[1] - q[1]) / Math.max(0.3, p.stepMm * 2))));
    for (let s = 1; s <= steps; s++) {
      const f = s / steps;
      cur.push(inside([0, 1].map((d) => 0.5 * (2 * q[d] + (r[d] - before[d]) * f + (2 * before[d] - 5 * q[d] + 4 * r[d] - after[d]) * f * f + (3 * q[d] - before[d] - 3 * r[d] + after[d]) * f ** 3))));
    }
  }
  if (cur.length > 1) out.push(cur);
  return out;
}

const decimal = (x, lang) => (lang === 'en' ? String(x) : String(x).replace('.', ','));

/** Tekstlinjene nederst på arket. */
function captions(p, trace, part, lang) {
  const place = STATIONS[trace.station];
  const source = `${t('Data', lang)}: ${place[0]}/${trace.station}, EarthScope, CC BY 4.0`;
  if (p.labels === 'source') return [source];
  const d = new Date(part.start);
  const date = longDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), lang);
  const when = `${date}, ${clock(part.start)}–${clock(part.start + part.seconds * 1000).replace('00:00', '24:00')} UTC`;
  const quake = known(p) ? ARCHIVE[quakeOf(p)] : null;
  const title = quake ? t(QUAKES[quakeOf(p)], lang).replace(/, \d{4}$/, '') + (quake.magnitude ? ` · M ${decimal(quake.magnitude, lang)}` : '') : '';
  return [title, `${t('Målt i', lang)} ${t(place[1], lang)} · ${when}`, source].filter(Boolean);
}

export function generate({ boundsMm: b, params: p, seismicData, uiLang = 'nb', progress }) {
  const trace = traceFor(p, seismicData);
  if (!trace) return [];
  const component = trace[p.component] ? p.component : 'z';
  const part = pick(trace, component, p);
  let texts = [];
  let area = b;
  if (p.labels !== 'none') {
    const lines = captions(p, trace, part, uiLang);
    // Lange linjer gjøres mindre, så de får plass i bredden
    const size = Math.min(p.textMm, ...lines.map((s) => (p.textMm * b.w) / Math.max(1, textWidth(s, p.textMm, { keepCase: true }))));
    const pitch = size * 1.75;
    const high = lines.length * pitch + size;
    if (high < b.h * 0.4) {
      area = { ...b, h: b.h - high };
      texts = lines.flatMap((s, i) => textPolylines(s, b.x, b.y + b.h - size * 0.35 - (lines.length - 1 - i) * pitch, size, { keepCase: true }));
    }
  }
  progress?.(0.3);
  const text = { name: 'Tekst og tid', color: COLORS.text };
  if (p.style === 'three') {
    const names = ['Opp og ned', 'Vannrett, omtrent nord–sør', 'Vannrett, omtrent øst–vest'];
    return [
      ...three(area, p, trace).map((polylines, i) => ({ layerIndex: i, name: names[i], color: [COLORS.main, COLORS.side, COLORS.third][i], polylines })),
      { layerIndex: 3, ...text, polylines: texts },
    ];
  }
  const drawn = p.style === 'motion' ? { main: motion(area, p, trace), text: [] } : (p.style === 'ridge' ? ridge : p.style === 'spiral' ? spiral : drum)(area, p, part);
  return [
    { layerIndex: 0, name: 'Seismogram', color: COLORS.main, polylines: drawn.main },
    { layerIndex: 1, ...text, polylines: [...texts, ...drawn.text] },
  ];
}
