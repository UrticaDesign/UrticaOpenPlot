// generators/squiggleCam.js
// SquiggleCam (bølgelinjer): parallelle skannelinjer der mørke områder gir
// høyere frekvens og større amplitude. Fase-akkumulator gir glatte overganger.
//
// Frekvens oppgis i bølger per cm. Amplituden begrenses av linjeavstanden
// (linjefyll), slik at nabolinjer ikke kolliderer med mindre man vil det.
//
// Rette terskellinjer: linjene er helt rette, og pennen er nede bare der bildet er mørkere enn linjens terskel. Med flere
// gråtoner har nabolinjene ulik terskel, så det kommer flere linjer jo mørkere bildet er. Ideen er kjent fra «Threshold
// scanlines» hos DrawingBots og «Linescan» i Plotterfun; koden er skrevet på nytt her.

import { drawInks, printParams } from '../core/printColors.js';

const wavy = { lineLook: 'wave' };
const straight = { lineLook: '!wave' };

export const meta = {
  id: 'squiggleCam',
  name: 'Bølgelinjer (etter SquiggleCam)',
  category: 'Bilde til plotter',
  usesImage: true,
  seedless: true,
  params: [
    { key: 'lineLook', label: 'Linjene', type: 'select', options: ['wave', 'straight', 'cross'], labels: { wave: 'Bølger som svinger mer i det mørke', straight: 'Rette linjer der bildet er mørkt nok', cross: 'Rette linjer som krysses i det mørkeste' }, default: 'wave', help: 'Rette linjer gir et rent uttrykk som passer godt til kulepenn: Hver linje tegnes bare der bildet er mørkere enn en grense, og pennen løftes der det er lyst.' },
    { key: 'lineCount', label: 'Antall linjer', type: 'range', min: 20, max: 200, step: 1, default: 70, showIf: wavy },
    { key: 'lineSpacingMm', label: 'Avstand mellom linjene (mm)', type: 'range', min: 0.5, max: 5, step: 0.05, default: 1, showIf: straight },
    { key: 'toneSteps', label: 'Gråtoner', type: 'select', options: ['1', '2', '4', '8'], labels: { 1: 'Bare lyst og mørkt', 2: 'To toner', 4: 'Fire toner', 8: 'Åtte toner' }, default: '4', showIf: straight, help: 'Med flere toner har linjene ulik grense: Noen få går også gjennom det lysegrå, og det blir tettere mellom linjene jo mørkere bildet er.' },
    { key: 'drawFrom', label: 'Tegn der bildet er mørkere enn', type: 'range', min: 0.02, max: 0.95, step: 0.01, default: 0.2, showIf: straight, help: 'Lavt tall tar med nesten alt. Høyt tall tegner bare de mørkeste partiene.' },
    { key: 'fullFrom', label: 'Alle linjene er med fra', type: 'range', min: 0.1, max: 1, step: 0.01, default: 0.75, showIf: { lineLook: '!wave', toneSteps: '!1' }, help: 'Hvor mørkt bildet må være før hver eneste linje tegnes.' },
    { key: 'crossFrom', label: 'Kryss linjene der det er mørkere enn', type: 'range', min: 0.1, max: 1, step: 0.01, default: 0.65, showIf: { lineLook: 'cross' } },
    { key: 'crossAngleDeg', label: 'Vinkel mellom retningene (°)', type: 'range', min: 15, max: 90, step: 1, default: 90, showIf: { lineLook: 'cross' } },
    { key: 'bridgeMm', label: 'Tegn over små åpninger (mm)', type: 'range', min: 0, max: 5, step: 0.05, default: 0.6, showIf: straight, help: 'Åpninger som er kortere enn dette, tegnes over. Det gir færre penneløft.' },
    { key: 'lineAngleDeg', label: 'Linjevinkel (°)', type: 'range', min: -90, max: 90, step: 1, default: 0 },
    { key: 'modulation', label: 'Modulering', type: 'select', options: ['both', 'amplitude', 'frequency'], labels: { both: 'Amplitude + frekvens', amplitude: 'Bare amplitude', frequency: 'Bare frekvens' }, default: 'both', showIf: wavy },
    { key: 'minFreq', label: 'Frekvens lyst (bølger/cm)', type: 'range', min: 0, max: 5, step: 0.1, default: 1, showIf: wavy },
    { key: 'maxFreq', label: 'Frekvens mørkt (bølger/cm)', type: 'range', min: 1, max: 15, step: 0.1, default: 6, showIf: wavy },
    { key: 'maxAmplitudeMm', label: 'Maks amplitude (mm)', type: 'range', min: 0.5, max: 8, step: 0.05, default: 2.5, showIf: wavy },
    { key: 'minAmplitudeMm', label: 'Min. amplitude (mm)', type: 'range', min: 0, max: 2, step: 0.05, default: 0, showIf: wavy },
    { key: 'lineFill', label: 'Linjefyll (1 = rører naboen)', type: 'range', min: 0.3, max: 1.5, step: 0.01, default: 0.85, showIf: wavy },
    { key: 'toneCurve', label: 'Tonekurve', type: 'range', min: 0.3, max: 3, step: 0.01, default: 1 },
    { key: 'smoothingMm', label: 'Utjevning langs linjen (mm)', type: 'range', min: 0, max: 6, step: 0.1, default: 1.2 },
    { key: 'waveShape', label: 'Bølgeform', type: 'select', options: ['sine', 'triangle', 'sawtooth', 'square'], labels: { sine: 'Sinus', triangle: 'Trekant', sawtooth: 'Sagtann', square: 'Firkant (myk)' }, default: 'sine', showIf: wavy },
    { key: 'stepXMm', label: 'Maks steglengde (mm)', type: 'range', min: 0.1, max: 2, step: 0.05, default: 0.25, showIf: wavy },
    { key: 'penLiftOnWhite', label: 'Løft pennen på hvitt', type: 'checkbox', default: true, showIf: wavy },
    { key: 'whiteThreshold', label: 'Hvitt under (mørkhet)', type: 'range', min: 0, max: 0.3, step: 0.005, default: 0.05, showIf: wavy },
    { key: 'minSegmentMm', label: 'Min. segment (mm)', type: 'range', min: 0.5, max: 3, step: 0.05, default: 1 },
    { key: 'alternateDirection', label: 'Annenhver linje motsatt vei', type: 'checkbox', default: true },
    { type: 'heading', label: 'Trykkfarger' },
    ...printParams(),
  ],
};

function wave(shape, phase) {
  const t = phase / (Math.PI * 2);
  const f = t - Math.floor(t);
  switch (shape) {
    case 'triangle':
      return 1 - 4 * Math.abs(f - 0.5);
    case 'sawtooth':
      return 2 * f - 1;
    case 'square': {
      // Myk firkant: pennen får tid til å snu
      const v = Math.sin(phase) * 3;
      return Math.max(-1, Math.min(1, v));
    }
    case 'sine':
    default:
      return Math.sin(phase);
  }
}

/** Glidende gjennomsnitt over et vindu på `radius` prøver. NaN (utenfor) tas ikke med. */
function smoothArray(arr, radius) {
  if (radius < 1) return arr;
  const out = new Float64Array(arr.length);
  let sum = 0;
  let cnt = 0;
  const add = (v, s) => {
    if (!Number.isNaN(v)) {
      sum += s * v;
      cnt += s;
    }
  };
  for (let i = 0; i < Math.min(arr.length, radius + 1); i++) add(arr[i], 1);
  for (let i = 0; i < arr.length; i++) {
    out[i] = Number.isNaN(arr[i]) ? NaN : cnt > 0 ? sum / cnt : 0;
    if (i + radius + 1 < arr.length) add(arr[i + radius + 1], 1);
    if (i - radius >= 0) add(arr[i - radius], -1);
  }
  return out;
}

export function generate(ctx) {
  // Eldre lagrede oppsett har ikke valget, og er bølger
  const straightLook = ctx.params.lineLook === 'straight' || ctx.params.lineLook === 'cross';
  if (!straightLook) return drawInks(ctx, 'Bølger', (one, ink) => drawWaves(one, ink.angleDeg));
  return drawInks(ctx, 'Rette linjer', (one, ink) => {
    const p = one.params;
    const lines = drawStraight(one, ink.angleDeg, thresholds(p));
    if (p.lineLook === 'cross') lines.push(...drawStraight(one, ink.angleDeg + p.crossAngleDeg, [Math.max(p.crossFrom, p.drawFrom)]));
    return lines;
  });
}

/** Rekkefølgen tersklene får fra linje til linje, så linjene i det lyse ligger jevnt fordelt: 0 2 1 3 for fire toner. */
const ORDER = { 1: [0], 2: [0, 1], 4: [0, 2, 1, 3], 8: [0, 4, 2, 6, 1, 5, 3, 7] };

/** Hvor mørkt bildet må være for hver linje i gruppen: den første kommer med i det lyseste, den siste bare i det mørkeste. */
function thresholds(p) {
  const order = ORDER[p.toneSteps] || ORDER[4];
  const top = Math.max(p.fullFrom, p.drawFrom);
  return order.map((k) => (order.length === 1 ? p.drawFrom : p.drawFrom + ((top - p.drawFrom) * k) / (order.length - 1)));
}

function drawStraight({ boundsMm, params: p, imageSampler: img, progress }, turnDeg, levels) {
  const { x: bx, y: by, w: bw, h: bh } = boundsMm;
  const a = ((p.lineAngleDeg + turnDeg) * Math.PI) / 180;
  const dir = [Math.cos(a), Math.sin(a)];
  const nrm = [-dir[1], dir[0]];
  const cx = bx + bw / 2;
  const cy = by + bh / 2;
  const extentN = Math.abs(bw * nrm[0]) / 2 + Math.abs(bh * nrm[1]) / 2;
  const n = Math.max(1, Math.floor((extentN * 2) / p.lineSpacingMm));
  const ds = Math.max(0.1, Math.min(0.3, p.lineSpacingMm / 3));
  const radius = Math.round(p.smoothingMm / 2 / ds);
  const out = [];
  for (let li = 0; li < n; li++) {
    const off = (li - (n - 1) / 2) * p.lineSpacingMm;
    const ends = lineInBox(cx + nrm[0] * off, cy + nrm[1] * off, dir, boundsMm);
    if (!ends) continue;
    const [s0, s1] = ends;
    const steps = Math.max(1, Math.ceil((s1 - s0) / ds));
    const step = (s1 - s0) / steps;
    const at = (s) => [cx + nrm[0] * off + dir[0] * s, cy + nrm[1] * off + dir[1] * s];
    const dark = new Float64Array(steps + 1);
    for (let k = 0; k <= steps; k++) dark[k] = img.sampleDarkness(...at(s0 + k * step));
    const d = smoothArray(dark, radius).map((v) => Math.pow(Math.max(0, Math.min(1, v)), p.toneCurve));
    const runs = darkRuns(d, levels[li % levels.length]).map(([i, j]) => [s0 + i * step, s0 + j * step]);
    // Små åpninger tegnes over, og korte biter faller bort
    const joined = [];
    for (const r of runs) {
      const last = joined.at(-1);
      if (last && r[0] - last[1] < p.bridgeMm) last[1] = r[1];
      else joined.push(r);
    }
    const kept = joined.filter(([i, j]) => j - i >= p.minSegmentMm).map(([i, j]) => [at(i), at(j)]);
    out.push(...(p.alternateDirection && li % 2 ? kept.reverse().map((l) => l.reverse()) : kept));
    progress?.((li + 1) / n);
  }
  return out;
}

/** Strekningene der verdien er minst `level`, med endepunktene regnet ut mellom prøvene. */
function darkRuns(d, level) {
  const runs = [];
  let from = d[0] >= level ? 0 : -1;
  for (let k = 1; k < d.length; k++) {
    const on = d[k] >= level;
    if (on === d[k - 1] >= level) continue;
    const cross = k - 1 + (level - d[k - 1]) / (d[k] - d[k - 1]);
    if (on) from = cross;
    else {
      runs.push([from, cross]);
      from = -1;
    }
  }
  if (from >= 0) runs.push([from, d.length - 1]);
  return runs;
}

/** Hvor en linje gjennom (x, y) går inn i og ut av arket, målt langs retningen. */
function lineInBox(x, y, dir, b) {
  let lo = -Infinity;
  let hi = Infinity;
  for (const [o, v, min, max] of [[x, dir[0], b.x, b.x + b.w], [y, dir[1], b.y, b.y + b.h]]) {
    if (Math.abs(v) < 1e-9) {
      if (o < min || o > max) return null;
      continue;
    }
    const t = [(min - o) / v, (max - o) / v].sort((p, q) => p - q);
    lo = Math.max(lo, t[0]);
    hi = Math.min(hi, t[1]);
  }
  return hi > lo ? [lo, hi] : null;
}

function drawWaves({ boundsMm, params: p, imageSampler: img, progress }, turnDeg) {
  const { x: bx, y: by, w: bw, h: bh } = boundsMm;
  const cx = bx + bw / 2;
  const cy = by + bh / 2;
  const a = ((p.lineAngleDeg + turnDeg) * Math.PI) / 180;
  const dir = [Math.cos(a), Math.sin(a)];
  const nrm = [-Math.sin(a), Math.cos(a)];
  const halfLen = Math.abs(bw * dir[0]) / 2 + Math.abs(bh * dir[1]) / 2;
  const extentN = Math.abs(bw * nrm[0]) / 2 + Math.abs(bh * nrm[1]) / 2;
  const n = Math.round(p.lineCount);
  const spacing = (extentN * 2) / n;

  // Amplitude: begrenset av linjeavstand × linjefyll (fyll 1 = toppene møter naboens bunner)
  const ampMax = Math.min(p.maxAmplitudeMm, (spacing / 2) * p.lineFill);
  const ampMin = Math.min(p.minAmplitudeMm, ampMax);
  const fLight = Math.min(p.minFreq, p.maxFreq) / 10; // bølger per mm
  const fDark = Math.max(p.minFreq, p.maxFreq) / 10;
  // Minst 14 punkter per bølge i de mørkeste partiene, så kurvene blir runde
  const ds = Math.min(p.stepXMm, 1 / (Math.max(fDark, 0.01) * 14));
  const steps = Math.max(2, Math.ceil((halfLen * 2) / ds));
  const smoothRadius = Math.round(p.smoothingMm / 2 / ds);
  const curve = p.toneCurve;
  const mod = p.modulation;

  const polylines = [];
  for (let li = 0; li < n; li++) {
    const off = -extentN + (li + 0.5) * spacing;
    const ox = cx + nrm[0] * off;
    const oy = cy + nrm[1] * off;
    const reverse = p.alternateDirection && li % 2 === 1;

    // 1) Sample mørkhet langs linjen
    const xs = new Float64Array(steps + 1);
    const ys = new Float64Array(steps + 1);
    let dark = new Float64Array(steps + 1);
    for (let k = 0; k <= steps; k++) {
      const s = reverse ? halfLen - k * ds : -halfLen + k * ds;
      const x = ox + dir[0] * s;
      const y = oy + dir[1] * s;
      xs[k] = x;
      ys[k] = y;
      const insideB = x >= bx - 0.5 && x <= bx + bw + 0.5 && y >= by - 0.5 && y <= by + bh + 0.5;
      dark[k] = insideB ? img.sampleDarkness(x, y) : NaN;
    }
    // 2) Jevn ut langs linjen (fjerner flimmer fra bildestøy)
    dark = smoothArray(dark, smoothRadius);

    // 3) Bygg bølgen
    let phase = 0;
    let current = null;
    let whiteRun = 0;
    for (let k = 0; k <= steps; k++) {
      const raw = dark[k];
      if (Number.isNaN(raw)) {
        if (current) polylines.push(current);
        current = null;
        continue;
      }
      const d = Math.pow(Math.max(0, Math.min(1, raw)), curve);
      const freq = mod === 'amplitude' ? (fLight + fDark) / 2 : fLight + (fDark - fLight) * d;
      phase += Math.PI * 2 * freq * ds;
      const amp = mod === 'frequency' ? (raw > p.whiteThreshold ? ampMax : ampMin) : ampMin + (ampMax - ampMin) * d;
      const disp = wave(p.waveShape, phase) * amp;
      const pt = [xs[k] + nrm[0] * disp, ys[k] + nrm[1] * disp];

      if (p.penLiftOnWhite && raw < p.whiteThreshold) {
        whiteRun += ds;
        if (current && whiteRun >= p.minSegmentMm) {
          polylines.push(current);
          current = null;
        } else if (current) {
          current.push(pt);
        }
        continue;
      }
      whiteRun = 0;
      if (!current) current = [];
      current.push(pt);
    }
    if (current) polylines.push(current);
    progress?.((li + 1) / n);
  }

  const kept = polylines.filter((pl) => {
    let len = 0;
    for (let i = 1; i < pl.length; i++) len += Math.hypot(pl[i][0] - pl[i - 1][0], pl[i][1] - pl[i - 1][1]);
    return len >= p.minSegmentMm;
  });
  return kept;
}
