// core/tracedPlate.js
// Felles for tegninger som er sporet fra en original med tools/build_plates.py («Gamle naturplansjer», skjeletter,
// statuer): valg av hele strekgrupper, forbindelser over hull og de svake skyggene. Dataene har formen
// { w, h, outline, lines, groups, joins, near, tone }. Standardvalgene holder seg til originalen (Urtica 27. des.).

import { GAP_MM } from './closeGaps.js';

const lengths = new Map();
/** Lengden av hver strek, lagt sammen for gruppen den hører til (streker som møtes). Regnet én gang per motiv. */
export function groupLengths(motif, d) {
  if (!lengths.has(motif)) {
    const own = d.lines.map((s) => {
      let sum = 0;
      for (let i = 2; i < s.length; i += 2) sum += Math.hypot(s[i] - s[i - 2], s[i + 1] - s[i - 1]);
      return sum;
    });
    const total = [];
    own.forEach((len, i) => { total[d.groups[i]] = (total[d.groups[i]] || 0) + len; });
    lengths.set(motif, own.map((_, i) => total[d.groups[i]]));
  }
  return lengths.get(motif);
}

/** Tonen i motivet (0–1) i et punkt gitt i motivets bildepunkter, jevnet ut mellom rutene. */
export function toneAt(d, x, y) {
  const t = d.tone;
  const u = (x / d.w) * t.w - 0.5, v = (y / d.h) * t.h - 0.5;
  const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
  const at = (a, b) => (a < 0 || b < 0 || a >= t.w || b >= t.h ? 0 : t.levels.charCodeAt(b * t.w + a) - 48);
  return ((at(i, j) * (1 - fu) + at(i + 1, j) * fu) * (1 - fv) + (at(i, j + 1) * (1 - fu) + at(i + 1, j + 1) * fu) * fv) / 9;
}

// Skyggene tegnes som håndstrøk (Urtica 27. des.: «De skygger er veldig stiliserte. De må være håndtegnet»).
// Korte strøk slik en hånd skraverer: retningen driver rolig over motivet, hvert strøk har sin egen svake bue, og
// lengde og plass varierer. Der tonen blir lysere, blir strøkene færre og kortere, så kanten er myk. Mørkere partier
// får et lag til, lagt litt på skrå over det første, og de mørkeste et tredje. Tonen kommer fra skannet (d.tone);
// utenfor motivet er den null. (Strøk som fulgte tonens egne konturer ble prøvd og forkastet: de krøllet seg til virvler.)
const SHADES = [{ over: 0.3, turn: 0 }, { over: 0.6, turn: 0.5 }, { over: 0.84, turn: -0.65 }];

/** Faste «tilfeldige» tall: samme motiv gir samme strøk hver gang. */
function steady(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Skyggestrøkene, i millimeter på arket. `k` er mm per bildepunkt, (x0, y0) motivets hjørne, `gapMm` avstanden mellom strøkene. */
export function shadeLines(d, k, x0, y0, gapMm) {
  const out = [];
  const rnd = steady(7919 + d.w * 31 + d.h);
  const gap = Math.max(0.25, gapMm) / k, step = 0.3 / k; // i bildepunkter
  const tone = (x, y) => (x < 0 || y < 0 || x > d.w || y > d.h ? 0 : toneAt(d, x, y));
  // Håndens retning: en skrå grunnretning som driver rolig med stedet, omtrent ±15°
  const wave = 45 / k;
  const drift = (x, y) => -0.88 + 0.26 * (Math.sin((x * 6.283) / wave + 1.3) * Math.cos((y * 6.283) / (wave * 1.4) + 0.4));
  for (const { over, turn } of SHADES) {
    for (let gy = gap / 2; gy < d.h; gy += gap) {
      for (let gx = gap / 2; gx < d.w; gx += gap) {
        const sx = gx + (rnd() - 0.5) * gap * 0.9, sy = gy + (rnd() - 0.5) * gap * 0.9;
        const t = tone(sx, sy), pick = rnd(), size = rnd(), lean = rnd();
        // Lys tone: få strøk. Mørk tone: nesten alle plassene får et strøk
        if (t <= over || pick > 0.18 + (0.95 * (t - over)) / (1 - over)) continue;
        const half = ((1 + 4.5 * t) * (0.55 + 0.9 * size)) / k / 2;
        const angle = drift(sx, sy) + (lean - 0.5) * 0.3 + turn, bend = ((rnd() - 0.5) * 0.5) / Math.max(4, half / step);
        const arms = [1, -1].map((sign) => {
          const pts = [];
          let [x, y] = [sx, sy], a = angle;
          for (let far = 0; far < half; far += step) {
            a += bend * sign;
            x += Math.cos(a) * step * sign;
            y += Math.sin(a) * step * sign;
            if (tone(x, y) < over * 0.75) break; // strøket slutter der det blir lysere
            pts.push([x0 + x * k, y0 + y * k]);
          }
          return pts;
        });
        const pl = [...arms[1].reverse(), [x0 + sx * k, y0 + sy * k], ...arms[0]];
        if (pl.length > 3) out.push(pl);
      }
    }
  }
  return out;
}

/** Forbindelsene over hull, som streker med to punkter i motivets bildepunkter.
 * mode: 'scan' = ingen · 'ink' = der skannet viser blekk · 'near' = også løse ender som peker mot en strek innen maxPx.
 * `kept[i]` sier om strek i er med: en forbindelse tegnes bare når begge strekene den binder sammen, er med. */
export function pickJoins(d, mode, kept, maxPx) {
  if (mode === 'scan') return [];
  const both = (j) => kept[j[4]] && kept[j[5]];
  const out = d.joins.filter(both);
  if (mode === 'near') out.push(...d.near.filter((j) => both(j) && j[6] <= maxPx));
  return out;
}

// Strekene i plansjedataene er pakket som tekst, omtrent en femdel så stor som tallene: se pack() i tools/build_plates.py.
const SIGNS = Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i)).filter((c) => !'\'"\\`$<'.includes(c)).slice(0, 88);
const SIGN_AT = new Map(SIGNS.map((c, i) => [c, i]));

/** Pakker ut strekene: gir [[x, y, x, y, …], …] slik resten av koden leser dem. */
export function unpackLines(text) {
  const out = [];
  let x = 0, y = 0;
  for (const word of text.split(' ')) {
    const flat = [];
    let v = 0, unit = 1, isX = true;
    for (const c of word) {
      const n = SIGN_AT.get(c);
      v += (n % 44) * unit;
      unit *= 44;
      if (n >= 44) continue;
      const step = v % 2 ? -(v + 1) / 2 : v / 2;
      if (isX) x += step;
      else { y += step; flat.push(x, y); }
      isX = !isX;
      v = 0;
      unit = 1;
    }
    if (flat.length) out.push(flat);
  }
  return out;
}

/** Plansjedata der strekene pakkes ut første gang de trengs, så et motiv som ikke brukes, koster lite. */
export function lazyPlate(raw) {
  if (typeof raw.lines !== 'string') return raw;
  let lines = null;
  return Object.defineProperty({ ...raw }, 'lines', { enumerable: true, get: () => (lines ??= unpackLines(raw.lines)) });
}

// ---------------------------------------------------------------------------------------------------------------
// Felles glidebrytere for alle sporede tegninger (Urtica 28. des.): «Sammenheng», «Detaljer» og «Mørke partier», med
// ferdige valg. Helt til venstre er alle tre tro mot originalen. Verktøyet legger feltene fra tracedParams() inn i
// sine egne og kaller tracedStrokes() med motivets data. Dataene har formen
//   { w, h, lines, groups, joins: [[x, y, x, y, strek, strek]], near: [[x, y, x, y, strek, strek, avstand]] }
// og kan i tillegg ha `dark`: runder med streker som fyller brede, svarte partier, der dark[0] er kanten rundt dem.

export const TRACE_PRESETS = {
  faithful: { traceJoin: 40, traceDetail: 0, traceDark: 0 },
  sketch: { traceJoin: 60, traceDetail: 55, traceDark: 70 },
  outline: { traceJoin: 80, traceDetail: 100, traceDark: 100 },
};

/** Største glippe som lukkes på arket (mm) når strekene er plassert, se core/closeGaps.js: ingen til og med 20 på
 * «Sammenheng», 0,6 mm på 40 og 1,5 mm helt til høyre. */
export function tracedGapMm(p) {
  const v = Math.max(0, Math.min(100, Number(p.traceJoin ?? TRACE_PRESETS.faithful.traceJoin) || 0));
  return v <= 40 ? Math.max(0, (v - 20) / 20) * GAP_MM : GAP_MM + ((v - 40) / 60) * 0.9;
}

/** Strekene og forbindelsene mellom dem: over 20 på «Sammenheng» tegnes de med samme penn, i samme lag, så pennen slipper å løfte. */
export const joinedTraces = (p, lines, joins) => (tracedGapMm(p) > 0 ? { lines: [...lines, ...joins], joins: [] } : { lines, joins });

/** Feltene som er felles for sporede tegninger. `onPick` kan gi de ferdige valgene flere felt i verktøyet
 * (for eksempel { outline: { plateStrokes: false } }), `start` andre startverdier. */
export function tracedParams({ onPick = {}, start = {} } = {}) {
  const first = { ...TRACE_PRESETS.faithful, ...start };
  const picks = Object.fromEntries(Object.entries(TRACE_PRESETS).map(([k, v]) => [k, { ...v, ...(k === 'faithful' ? start : {}), ...onPick[k] }]));
  return [
    {
      key: 'tracePreset', label: 'Ferdig valg', type: 'select', options: ['faithful', 'sketch', 'outline'], default: 'faithful', noRandom: true, onPick: picks,
      labels: { faithful: 'Tro mot originalen', sketch: 'Rask skisse', outline: 'Bare de store linjene' },
      help: 'Et ferdig valg stiller de tre glidebryterne under. De kan flyttes videre etterpå. «Tro mot originalen» tegner alle strekene slik de står på originalen.',
    },
    {
      key: 'traceJoin', label: 'Sammenheng (som originalen ← → mest sammenhengende)', type: 'range', min: 0, max: 100, step: 1, default: first.traceJoin, noRandom: true,
      help: 'Helt til venstre tegnes strekene akkurat som de er sporet. Mot høyre lukkes først små hull der en ende peker mot en annen strek, så pennen løfter sjeldnere. Deretter lukkes åpne omriss, små prikker tas bort, og til slutt jevnes skjelvingen i strekene. Opp til 20 ligger forbindelsene i sitt eget lag med egen farge.',
    },
    {
      key: 'traceDetail', label: 'Detaljer (alle strekene ← → bare de store linjene)', type: 'range', min: 0, max: 100, step: 1, default: first.traceDetail, noRandom: true,
      help: 'Helt til venstre er alle strekene fra originalen med. Mot høyre tas de minste gruppene av streker bort først, og lengst til høyre også de korteste strekene, så bare linjene som bærer formen, står igjen. Alle strekene trenger en tynn penn og et stort ark.',
    },
    {
      key: 'traceDark', label: 'Mørke partier (som originalen ← → lysere)', type: 'range', min: 0, max: 100, step: 1, default: first.traceDark, noRandom: true,
      help: 'Der originalen er mørk, ligger strekene tett. Mot høyre tynnes de tetteste partiene ut, så pennen ikke gjør papiret svart. De lange strekene som bærer formen, står igjen.',
    },
    // De neste hører til under «Alle innstillinger»: verktøyet lar dem stå utenfor de enkle feltene (core/basicFields.js)
    {
      key: 'tracePenMm', label: 'Tilpass til pennen (mm, av ← → bred penn)', type: 'range', min: 0, max: 1.5, step: 0.05, default: 0, noRandom: true,
      help: 'Sett pennens bredde her. Der strekene ligger tettere enn pennen er bred, tas noen av dem ut, så partiet ikke blir helt svart på papiret. Helt til venstre gjøres ingenting.',
    },
    {
      key: 'traceSmooth', label: 'Glatthet (som sporet ← → glattere)', type: 'range', min: 0, max: 100, step: 1, default: 0, noRandom: true,
      help: 'Jevner små rykk i strekene. Endene står fast, så strekene møtes som før.',
    },
  ];
}

/** Hvilke streker som møtes, for data uten `groups` fra sporingen: en ende som ligger inntil en annen strek, hører til
 * samme gruppe som den. Gir gruppens nummer for hver strek. */
function meeting(d) {
  const cell = 3, gw = Math.ceil(d.w / cell) + 2;
  const grid = new Map();
  d.lines.forEach((s, i) => {
    for (let q = 0; q < s.length; q += 2) {
      const key = Math.floor(s[q + 1] / cell) * gw + Math.floor(s[q] / cell);
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push(i, s[q], s[q + 1]);
    }
  });
  const root = d.lines.map((_, i) => i);
  const find = (i) => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
  d.lines.forEach((s, i) => {
    for (const e of [0, s.length - 2]) {
      const cx = Math.floor(s[e] / cell), cy = Math.floor(s[e + 1] / cell);
      for (let gy = cy - 1; gy <= cy + 1; gy++) for (let gx = cx - 1; gx <= cx + 1; gx++) {
        const list = grid.get(gy * gw + gx);
        if (list) for (let q = 0; q < list.length; q += 3) if (list[q] !== i && Math.hypot(list[q + 1] - s[e], list[q + 2] - s[e + 1]) <= 2) root[find(i)] = find(list[q]);
      }
    }
  });
  return root.map((_, i) => find(i));
}

const facts = new WeakMap();
/** Det som regnes én gang per motiv: lengden av hver strek og av gruppen den hører til, og hvor tett strekene ligger rundt den. */
function strokeFacts(d) {
  if (facts.has(d)) return facts.get(d);
  const lines = d.lines, side = Math.max(d.w, d.h);
  const own = new Float32Array(lines.length);
  const cell = side / 90, gw = Math.ceil(d.w / cell) + 1, gh = Math.ceil(d.h / cell) + 1;
  const grid = new Float32Array(gw * gh);
  lines.forEach((s, i) => {
    let sum = 0;
    for (let q = 2; q < s.length; q += 2) {
      const len = Math.hypot(s[q] - s[q - 2], s[q + 1] - s[q - 1]);
      sum += len;
      grid[Math.floor((s[q + 1] + s[q - 1]) / 2 / cell) * gw + Math.floor((s[q] + s[q - 2]) / 2 / cell)] += len;
    }
    own[i] = sum;
  });
  const total = [];
  const groups = d.groups || meeting(d);
  lines.forEach((_, i) => { total[groups[i]] = (total[groups[i]] || 0) + own[i]; });
  const group = Float32Array.from(lines, (_, i) => total[groups[i]]);
  // Tettheten måles mot de tetteste rutene i motivet, så 1 betyr «så mørkt som det blir her»
  const filled = Array.from(grid).filter((v) => v > 0).sort((a, b) => a - b);
  const top = filled[Math.floor(filled.length * 0.95)] || 1;
  const dense = Float32Array.from(lines, (s) => {
    let sum = 0;
    for (let q = 0; q < s.length; q += 2) sum += grid[Math.floor(s[q + 1] / cell) * gw + Math.floor(s[q] / cell)];
    return Math.min(1, sum / (s.length / 2) / top);
  });
  const f = { own, group, dense, side, top, cell };
  facts.set(d, f);
  return f;
}

/** Et fast tall mellom 0 og 1 for hver strek, så utvalget i mørke partier er det samme hver gang. */
const lot = (i) => ((Math.imul(i + 1, 2654435761) >>> 0) % 10007) / 10007;

const meets = new WeakMap();
/** Punktene midt i hver strek der enden av en annen strek møter den: { strek: Set(punkt) }. Regnes én gang per motiv. */
function meetingPoints(d) {
  if (meets.has(d)) return meets.get(d);
  const cell = 3, grid = new Map(), key = (x, y) => Math.floor(y / cell) * 100003 + Math.floor(x / cell);
  d.lines.forEach((s, i) => {
    for (const e of [0, s.length - 2]) {
      const k = key(s[e], s[e + 1]);
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(i, s[e], s[e + 1]);
    }
  });
  const out = d.lines.map((s, i) => {
    const held = new Set();
    for (let q = 2; q < s.length - 2; q += 2) {
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const list = grid.get(key(s[q] + a * cell, s[q + 1] + b * cell));
        if (list) for (let n = 0; n < list.length; n += 3) if (list[n] !== i && Math.hypot(list[n + 1] - s[q], list[n + 2] - s[q + 1]) <= 2) held.add(q);
      }
    }
    return held;
  });
  meets.set(d, out);
  return out;
}

/** Jevner skjelvingen i en strek. Endene og punktene i held står fast, så streken fortsatt møter det den møtte. */
function calm(s, amount, held) {
  if (s.length < 8) return s;
  let a = s;
  for (let pass = 0; pass < 2; pass++) {
    const b = a.slice();
    for (let q = 2; q < a.length - 2; q += 2) {
      if (held.has(q)) continue;
      b[q] = a[q] + amount * ((a[q - 2] + a[q + 2]) / 2 - a[q]);
      b[q + 1] = a[q + 1] + amount * ((a[q - 1] + a[q + 3]) / 2 - a[q + 1]);
    }
    a = b;
  }
  return a;
}

/** Sant når forbindelsen fortsetter i den retningen strekens ende peker. Slik bindes ikke skraveringsstreker som ligger
 * side om side, sammen på tvers. */
function pointsAt(s, j) {
  const n = s.length;
  const atStart = Math.hypot(s[0] - j[0], s[1] - j[1]) <= Math.hypot(s[n - 2] - j[0], s[n - 1] - j[1]);
  const e = atStart ? 0 : n - 2, back = atStart ? Math.min(n - 2, 6) : Math.max(0, n - 8);
  const ax = s[e] - s[back], ay = s[e + 1] - s[back + 1], bx = j[2] - j[0], by = j[3] - j[1];
  const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
  return la > 0 && lb > 0 && (ax * bx + ay * by) / (la * lb) >= 0.9;
}

const found = new WeakMap();
/** Løse ender som peker mot en annen strek like ved, for data som ikke har `near` fra sporingen (bare { w, h, lines }).
 * Regnes én gang per motiv: [x, y, x, y, strek, strek, avstand]. En ende som alt møter en strek, får ingen forbindelse. */
function looseEnds(d) {
  if (d.near) return d.near;
  if (found.has(d)) return found.get(d);
  const side = Math.max(d.w, d.h), reach = 0.007 * side, cell = reach, gw = Math.ceil(d.w / cell) + 1;
  const grid = new Map();
  d.lines.forEach((s, i) => {
    for (let q = 0; q < s.length; q += 2) {
      const key = Math.floor(s[q + 1] / cell) * gw + Math.floor(s[q] / cell);
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push(i, s[q], s[q + 1]);
    }
  });
  const near = [];
  d.lines.forEach((s, i) => {
    const n = s.length;
    if (n < 4) return;
    for (const e of [0, n - 2]) {
      const back = e ? Math.max(0, n - 8) : Math.min(n - 2, 6);
      const ax = s[e] - s[back], ay = s[e + 1] - s[back + 1], la = Math.hypot(ax, ay);
      if (!la) continue;
      let best = null, touching = false;
      const cx = Math.floor(s[e] / cell), cy = Math.floor(s[e + 1] / cell);
      for (let gy = cy - 1; gy <= cy + 1 && !touching; gy++) for (let gx = cx - 1; gx <= cx + 1 && !touching; gx++) {
        const list = grid.get(gy * gw + gx);
        if (!list) continue;
        for (let q = 0; q < list.length; q += 3) {
          if (list[q] === i) continue;
          const bx = list[q + 1] - s[e], by = list[q + 2] - s[e + 1], dist = Math.hypot(bx, by);
          if (dist < 1.5) { touching = true; break; }
          if (dist > reach || (ax * bx + ay * by) / (la * dist) < 0.9) continue;
          if (!best || dist < best[6]) best = [s[e], s[e + 1], list[q + 1], list[q + 2], i, list[q], dist];
        }
      }
      if (best && !touching) near.push(best);
    }
  });
  found.set(d, near);
  return near;
}

/** Strekene som skal tegnes med de felles glidebryterne, i motivets bildepunkter.
 * `p` har traceJoin, traceDetail og traceDark (0–100), `mmPerPx` er målestokken på arket.
 * Gir { lines, joins, dark, kept }: lines og dark som flate [x, y, x, y, …], joins som [x, y, x, y], og kept[i] som sier
 * om strek i er med. */
export function tracedStrokes(d, p = {}, mmPerPx = 0.1) {
  const { own, group, dense, side, top, cell } = strokeFacts(d);
  const at = (key) => Math.max(0, Math.min(100, Number(p[key] ?? TRACE_PRESETS.faithful[key] ?? 0) || 0)) / 100;
  const join = at('traceJoin'), detail = at('traceDetail'), dark = at('traceDark');
  const px = (mm) => mm / Math.max(1e-6, mmPerPx);
  // Detaljer: hele grupper av streker som henger sammen, de minste først. Sammenheng tar bare bort prikker.
  const least = Math.max(0.15 * detail * detail * side, join > 0.4 ? Math.min(px(0.9), 0.004 * side) * ((join - 0.4) / 0.6) : 0);
  // Mørke partier: i de tetteste partiene trekkes en del av de korte strekene ut, flere jo tettere de ligger
  // Tilpass til pennen: hvor mange ganger pennen ville dekket ruten. Over én gang tas det overskytende ut.
  const pen = Math.max(0, Number(p.tracePenMm) || 0);
  const cover = (i) => (dense[i] * top * pen) / (cell * cell * Math.max(1e-6, mmPerPx));
  const crowded = (i) => pen > 0 && own[i] < 0.08 * side && lot(i + 7919) > 1 / Math.max(1, cover(i));
  const thin = (i) => crowded(i) || (dark > 0 && own[i] < 0.08 * side && lot(i) < 0.85 * dark * Math.max(0, (dense[i] - 0.3) / 0.7));
  // Lengst til høyre går også de korteste strekene i de store gruppene ut, så bare linjene som bærer formen, står igjen
  const shortest = detail > 0.3 ? 0.014 * side * ((detail - 0.3) / 0.7) ** 2 : 0;
  const kept = d.lines.map((_, i) => group[i] >= least && own[i] >= shortest && !thin(i));
  const closePx = join > 0.5 ? px(3 * ((join - 0.5) / 0.5)) : 0;
  const smooth = Math.max(join > 0.7 ? (join - 0.7) / 0.3 : 0, at('traceSmooth'));
  const lines = [];
  d.lines.forEach((s, i) => {
    if (!kept[i]) return;
    let line = s;
    const n = s.length, gap = Math.hypot(s[0] - s[n - 2], s[1] - s[n - 1]);
    // Åpne omriss lukkes: en lang strek som nesten biter seg selv i halen
    if (closePx && gap > 0 && gap <= closePx && own[i] > 6 * gap) line = [...s, s[0], s[1]];
    lines.push(smooth ? calm(line, 0.8 * smooth, meetingPoints(d)[i]) : line);
  });
  const both = (j) => kept[j[4]] && kept[j[5]];
  const joins = join >= 0.1 ? (d.joins || []).filter(both).map((j) => j.slice(0, 4)) : [];
  if (join > 0.2) {
    const reach = px(1.0 * ((join - 0.2) / 0.8));
    for (const j of looseEnds(d)) if (both(j) && j[6] <= reach && pointsAt(d.lines[j[4]], j)) joins.push(j.slice(0, 4));
  }
  const rounds = d.dark || [];
  const shown = rounds.length ? Math.max(1, Math.ceil((1 - dark) * rounds.length)) : 0;
  return { lines, joins, dark: rounds.slice(0, shown).flat(), kept };
}
