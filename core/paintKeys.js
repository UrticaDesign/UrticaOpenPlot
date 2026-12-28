// core/paintKeys.js
// Fargenøkler til «Maling etter tall»: fargene fra bildet byttes med en harmonisk nøkkel, egne farger eller
// farger som kan blandes av malingene man har. Lysheten følger bildet, så motivet fortsatt kan leses.
// Harmoniene regnes på malernes fargesirkel (rødt mot grønt, gult mot fiolett, blått mot oransje).
// Kilder: Johannes Itten «Kunst der Farbe» (1961), Michel Eugène Chevreul (1839), Anders Zorns fire farger.
// DOM-fri: brukes både av generatoren (i workeren) og av panelet.

import { hexToRgb, rgbToHex, rgbToHsl, hslToRgb, toLab, COLOR_PALETTES } from './colorHelp.js';
import { PIGMENTS, mixHint } from './paintSegment.js';

const isHex = (c) => /^#[0-9a-f]{6}$/i.test(c || '');
const mod = (h) => ((h % 360) + 360) % 360;
export const hueDist = (a, b) => 180 - Math.abs(180 - mod(a - b));

// Skjermens kulør ↔ malernes fargesirkel. Ankre: rød, oransje, gul, grønn, blå, fiolett
const RYB = [0, 60, 120, 180, 240, 300, 360];
const HSL = [0, 30, 56, 120, 215, 275, 360];
const between = (v, from, to) => {
  const i = Math.min(5, Math.max(0, from.findIndex((f) => f > v) - 1));
  return to[i] + ((v - from[i]) / (from[i + 1] - from[i])) * (to[i + 1] - to[i]);
};
export const toRyb = (hslHue) => between(mod(hslHue), HSL, RYB);
export const fromRyb = (ryb) => between(mod(ryb), RYB, HSL);

/**
 * Fargen med gitt kulør (på malernes sirkel) og metning, og med lysheten L* den skal ha. maxC demper kulører som
 * ellers blir mye sterkere enn de andre på skjermen (turkis, fiolett og rosa) og ikke kan blandes med maling.
 */
export function colorAt(ryb, sat, L, maxC = 52) {
  const hex = atLightness(fromRyb(ryb), sat, L);
  const c = chroma(toLab(hex));
  return c > maxC ? atLightness(fromRyb(ryb), (sat * maxC) / c, L) : hex;
}
function atLightness(h, sat, L) {
  let lo = 0, hi = 1;
  for (let i = 0; i < 14; i++) {
    const m = (lo + hi) / 2;
    if (toLab(rgbToHex(hslToRgb([h, sat, m])))[0] < L) lo = m;
    else hi = m;
  }
  return rgbToHex(hslToRgb([h, sat, (lo + hi) / 2]));
}

const nature = (id) => ({ colors: COLOR_PALETTES.find((p) => p.id === id).colors });
/**
 * hues: faste avstander fra hovedfargen i bildet, arc: glidende fra lyst til mørkt ([lys, mørk]),
 * fixed: ikke målt fra hovedfargen, edit: bildets egne farger endres, why: forklaringen ut fra fargesirkelen.
 */
export const KEY_PALETTES = {
  photo: { label: 'Som i bildet', why: 'Fargene er hentet rett fra bildet.' },
  analogous: { label: 'Nabofarger', arc: [-35, 35], why: 'Nabofarger ligger side om side på fargesirkelen. De ligner på hverandre, og derfor virker de rolige sammen.' },
  complementary: { label: 'Motfarger', hues: [0, 180], why: 'Motfarger ligger rett overfor hverandre på fargesirkelen. De får hverandre til å lyse sterkere, så bildet får tydelig kontrast.' },
  triad: { label: 'Tre i balanse', hues: [0, 120, 240], why: 'Tre farger med lik avstand på fargesirkelen holder hverandre i balanse. Det gir et livlig bilde der ingen side tar over.' },
  earth: { label: 'Jordfarger', arc: [105, 25], fixed: true, sat: 0.42, why: 'Jordfarger er dempede farger fra gult til rødt på fargesirkelen. De er i slekt med hverandre og passer nesten alltid sammen.' },
  muted: { label: 'Dempet', edit: 'muted', why: 'Fargene står på samme plass rundt fargesirkelen som i bildet, men er gjort gråere. Når alle er like dempet, roper ingen høyere enn de andre.' },
  split: { label: 'Myke motfarger', hues: [0, 150, 210], why: 'Hovedfargen møter de to naboene til motfargen sin. Det gir kontrast, men mykere enn to rene motfarger.' },
  tetrad: { label: 'To par motfarger', hues: [0, 60, 180, 240], why: 'To par motfarger gir mange farger på én gang. Hver farge har motfargen sin i nøkkelen, så helheten holder balansen.' },
  mono: { label: 'Én farge', arc: [0, 0], why: 'Alle fargene har samme plass rundt fargesirkelen. Bare lys og mørke skiller dem, så bildet blir helt rolig.' },
  warm: { label: 'Varme farger', arc: [115, 345], fixed: true, sat: 0.68, why: 'De varme fargene ligger på den ene halvdelen av fargesirkelen, fra gult til rødt. De hører sammen og kjennes nære og lune.' },
  cool: { label: 'Kalde farger', arc: [170, 290], fixed: true, sat: 0.5, why: 'De kalde fargene ligger på den ene halvdelen av fargesirkelen, fra grønt til fiolett. De hører sammen og kjennes rolige og fjerne.' },
  warmcool: { label: 'Varmt lys, kalde skygger', hues: [75, 250], fixed: true, byLight: true, why: 'Lyset er varmt og skyggene kalde, fra hver sin side av fargesirkelen. Slik ser sollys ut, og formene blir tydelige.' },
  vivid: { label: 'Klare farger', edit: 'vivid', why: 'Fargene står på samme plass rundt fargesirkelen som i bildet, men er gjort renere og sterkere.' },
  pastel: { label: 'Pastell', edit: 'pastel', why: 'Fargene står på samme plass rundt fargesirkelen som i bildet, men er blandet med mye hvitt. Det hvite binder dem sammen.' },
  zorn: { label: 'Fire malinger (Zorn)', paints: ['Gul oker', 'Kadmiumrød', 'Elfenbenssort', 'Titanhvit'], why: 'Alt blandes av gul oker, rødt, sort og hvitt, som hos maleren Anders Zorn. Fordi hver farge har noe felles med de andre, passer de sammen.' },
  autumn: { label: 'Høstskog', ...nature('nature-autumn'), why: 'Fargene er hentet fra naturen og fordelt etter lys og mørke.' },
  sea: { label: 'Fjord og hav', ...nature('nature-sea'), why: 'Fargene er hentet fra naturen og fordelt etter lys og mørke.' },
  heath: { label: 'Lyng og mose', ...nature('nature-heath'), why: 'Fargene er hentet fra naturen og fordelt etter lys og mørke.' },
  own: { label: 'Mine farger', why: 'Fargene du har valgt, er fordelt etter lys og mørke i bildet.' },
  paints: { label: 'Malingene mine', paints: 'mine', why: 'Hver farge i bildet er byttet med den nærmeste som kan blandes av malingene du har.' },
};
export const KEY_IDS = Object.keys(KEY_PALETTES);
/** De som alltid vises. Resten ligger under «Flere fargenøkler». */
export const MAIN_KEYS = ['photo', 'analogous', 'complementary', 'triad', 'earth', 'muted', 'own', 'paints'];
/** Kan hovedfargen flyttes rundt sirkelen? */
export const canTurn = (id) => !!(KEY_PALETTES[id]?.arc || KEY_PALETTES[id]?.hues) && !KEY_PALETTES[id].fixed;

export const DEFAULT_OWN = ['#e0a526', '#b5472f', '#2f5d73'];
export const MAX_OWN = 8;
/** Egne farger som tekst: «#e0a526,#b5472f». Ugyldige koder hoppes over. */
export function parseColors(txt) {
  const list = String(txt || '').split(',').map((c) => c.trim().toLowerCase()).filter(isHex).slice(0, MAX_OWN);
  return list.length ? list : DEFAULT_OWN;
}
/** Egen farge for enkelte tall: «3:#aa0000,5:#00aa00» → Map(nummer → farge). */
export function parseNumbers(txt) {
  const out = new Map();
  for (const part of String(txt || '').split(',').slice(0, 64)) {
    const m = /^\s*(\d{1,2}):(#[0-9a-f]{6})\s*$/i.exec(part);
    if (m) out.set(Number(m[1]), m[2].toLowerCase());
  }
  return out;
}
export const formatNumbers = (map) => [...map].sort((a, b) => a[0] - b[0]).map(([n, c]) => `${n}:${c}`).join(',');
/**
 * Malingene man har: nummeret i PIGMENTS, eller fargekoden til en egen maling. Tom tekst betyr alle de vanlige.
 * @returns {{ std: Set<number>, extra: string[] }}
 */
export function parsePaints(txt) {
  const items = String(txt || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean).slice(0, 64);
  const std = new Set(items.filter((s) => /^\d{1,2}$/.test(s) && PIGMENTS[+s]).map(Number));
  const extra = items.filter(isHex).slice(0, 24);
  return std.size || extra.length ? { std, extra } : { std: new Set(PIGMENTS.keys()), extra: [] };
}
export const formatPaints = ({ std, extra }) => (std.size === PIGMENTS.length && !extra.length ? '' : [...[...std].sort((a, b) => a - b), ...extra].join(','));
const paintList = (txt) => {
  const { std, extra } = parsePaints(txt);
  return [...[...std].map((i) => PIGMENTS[i]), ...extra.map((hex, i) => [`Egen maling ${i + 1}`, hex])];
};

const satOf = (hex) => rgbToHsl(hexToRgb(hex))[1];
const rybOf = (hex) => toRyb(rgbToHsl(hexToRgb(hex))[0]);
const chroma = (lab) => Math.hypot(lab[1], lab[2]);
/** Har fargen en tydelig kulør, eller er den nesten hvit, grå eller sort? */
export function hasHue(hex) {
  const lab = toLab(hex);
  return chroma(lab) > 7 && lab[0] > 4 && lab[0] < 98;
}

/** Hovedfargen i bildet på malernes sirkel: kuløren med mest farge rundt seg, der store og klare flater teller mest. */
export function mainHue(base) {
  const hued = base.filter((c) => hasHue(c.hex)).map((c) => ({ hue: rybOf(c.hex), w: Math.sqrt(c.count || 1) * chroma(toLab(c.hex)) }));
  if (!hued.length) return 240;
  const near = (h) => hued.map((c) => ({ ...c, w: c.w * Math.max(0, 1 - hueDist(c.hue, h) / 50) }));
  const sum = (h) => near(h).reduce((t, c) => t + c.w, 0);
  const top = hued.reduce((a, c) => (sum(c.hue) > sum(a.hue) ? c : a)).hue;
  // Snittet av naboene, målt fra toppen
  const list = near(top);
  return mod(top + list.reduce((t, c) => t + c.w * (mod(c.hue - top + 180) - 180), 0) / list.reduce((t, c) => t + c.w, 0));
}

/** Nesten hvitt og nesten sort står fast i alle nøklene, så papiret og de dypeste skyggene blir som de var. */
const isAnchor = (lab) => (lab[0] > 95 && chroma(lab) < 7) || lab[0] < 7;

/** Lysheten til hver farge, med nok avstand til at to tall ikke får samme farge når kuløren blir lik. */
function spacedLightness(base) {
  const L = base.map((c) => toLab(c.hex)[0]);
  const free = base.map((c, i) => i).filter((i) => !isAnchor(toLab(base[i].hex)));
  const n = free.length;
  if (!n) return L;
  const gap = Math.min(9, 84 / n);
  const v = free.map((i) => Math.min(94, Math.max(9, L[i])));
  for (let k = 1; k < n; k++) v[k] = Math.min(v[k], v[k - 1] - gap);
  v[n - 1] = Math.max(9, v[n - 1]);
  for (let k = n - 2; k >= 0; k--) v[k] = Math.max(v[k], v[k + 1] + gap);
  free.forEach((i, k) => (L[i] = v[k]));
  return L;
}

/**
 * Fordeler kulørene i nøkkelen på tallene: lyse tall får de lyse kulørene, og har bildet selv tydelige farger,
 * trekkes hvert tall mot den kuløren det ligner. Alle kulørene blir brukt når det er nok tall.
 */
function assign(base, idx, spots, byLight) {
  const m = spots.length, n = idx.length;
  const cost = idx.map((i, k) => {
    const w = byLight || !hasHue(base[i].hex) ? 0 : Math.min(1.5, chroma(toLab(base[i].hex)) / 40);
    return spots.map((s, j) => Math.abs((n > 1 ? k / (n - 1) : 0) - (m > 1 ? j / (m - 1) : 0)) + (w * hueDist(rybOf(base[i].hex), s.hue)) / 180);
  });
  const pick = cost.map((c) => c.indexOf(Math.min(...c)));
  const min = Math.min(Math.floor(n / m), Math.max(1, Math.floor(n / (m + 1))));
  const used = (j) => pick.filter((p) => p === j).length;
  for (let j = 0; j < m; j++)
    while (used(j) < min) {
      let best = -1, loss = Infinity;
      for (let k = 0; k < n; k++) {
        if (pick[k] === j || used(pick[k]) <= min) continue;
        const d = cost[k][j] - cost[k][pick[k]];
        if (d < loss) { loss = d; best = k; }
      }
      if (best < 0) break;
      pick[best] = j;
    }
  return pick;
}

/**
 * Fargene i den valgte nøkkelen.
 * @param {{hex:string,count?:number}[]} base  fargene fra bildet, lysest først
 * @param {{keyPalette?:string,keyTurnDeg?:number,keyColors?:string,keyNumbers?:string,keyPaints?:string}} p
 * @returns {{ n:number, hex:string, own:boolean }[]}
 */
export function keyColors(base, p = {}) {
  const id = KEY_PALETTES[p.keyPalette] ? p.keyPalette : 'photo';
  const def = KEY_PALETTES[id];
  let out = base.map((c) => c.hex);
  if (def.paints) {
    const list = def.paints === 'mine' ? paintList(p.keyPaints) : PIGMENTS.filter(([name]) => def.paints.includes(name));
    out = out.map((hex) => mixHint(hexToRgb(hex).map((v) => v / 255), list).hex);
  } else if (def.edit) {
    out = out.map((hex) => {
      const lab = toLab(hex);
      if (isAnchor(lab) && def.edit !== 'pastel') return hex;
      const s = satOf(hex);
      const L = def.edit === 'pastel' ? 58 + 0.4 * lab[0] : lab[0];
      const sat = { muted: s * 0.4, vivid: hasHue(hex) ? Math.min(0.95, 0.35 + s * 0.8) : s, pastel: hasHue(hex) ? 0.3 + s * 0.45 : s * 0.5 }[def.edit];
      return colorAt(rybOf(hex), sat, L, 90);
    });
  } else if (id !== 'photo') {
    const L = spacedLightness(base);
    const idx = base.map((c, i) => i).filter((i) => !isAnchor(toLab(base[i].hex)));
    const main = def.fixed ? 0 : mainHue(base) + (Number(p.keyTurnDeg) || 0);
    const sat = (i) => def.sat ?? 0.45 + 0.25 * Math.min(1, chroma(toLab(base[i].hex)) / 50);
    if (def.arc) {
      // Enden nærmest gult er lysest: gult er den lyseste kuløren og fiolett den mørkeste
      let [a, b] = def.arc;
      if (!def.fixed && hueDist(main + b, 120) < hueDist(main + a, 120)) [a, b] = [b, a];
      const span = def.fixed && id === 'warm' ? -130 : b - a;
      idx.forEach((i, k) => (out[i] = colorAt(main + a + span * (idx.length > 1 ? k / (idx.length - 1) : 0.5), sat(i), L[i])));
    } else {
      const spots = def.hues
        ? def.hues.map((h) => ({ hue: mod(main + h), order: hueDist(main + h, 120) }))
        : (def.colors || parseColors(p.keyColors)).map((hex) => ({ hue: rybOf(hex), sat: hasHue(hex) ? satOf(hex) : 0, order: -toLab(hex)[0] }));
      spots.sort((a, b) => a.order - b.order);
      const pick = assign(base, idx, spots, def.byLight);
      idx.forEach((i, k) => {
        const s = spots[pick[k]];
        out[i] = colorAt(s.hue, s.sat ?? sat(i), L[i]);
      });
    }
  }
  const own = parseNumbers(p.keyNumbers);
  return out.map((hex, i) => ({ n: i + 1, hex: own.get(i + 1) || hex, own: own.has(i + 1) }));
}

/** Nøkkelen med blandingsråd, ut fra malingene man har. */
export function buildKey(base, p = {}) {
  const def = KEY_PALETTES[p.keyPalette];
  const list = Array.isArray(def?.paints) ? PIGMENTS.filter(([name]) => def.paints.includes(name)) : p.keyPaints ? paintList(p.keyPaints) : undefined;
  return keyColors(base, p).map((c) => {
    const m = mixHint(hexToRgb(c.hex).map((v) => v / 255), list);
    return { ...c, mix: m.text, mixHex: m.hex, far: m.dE > 14 };
  });
}

/** Tall som bryter rekkefølgen fra lyst til mørkt: [lysere tall, mørkere tall] som er byttet om, eller null. */
export function orderBreak(colors) {
  for (let i = 1; i < colors.length; i++) if (toLab(colors[i].hex)[0] > toLab(colors[i - 1].hex)[0] + 6) return [colors[i - 1].n, colors[i].n];
  return null;
}

// ---------------------------------------------------------------- forklaring ut fra fargesirkelen
export const HUE_NAMES = ['rød', 'rødoransje', 'oransje', 'guloransje', 'gul', 'gulgrønn', 'grønn', 'blågrønn', 'blå', 'blåfiolett', 'fiolett', 'rødfiolett'];
export const RELATIONS = {
  none: 'Nøkkelen har bare hvitt, grått og sort, og de har ingen plass rundt fargesirkelen.',
  one: 'Alle fargene ligger nesten på samme sted rundt fargesirkelen, og skilles av lys og mørke.',
  near: 'Fargene ligger nær hverandre på fargesirkelen, så de virker rolige sammen.',
  opposite: 'Fargene ligger på to motsatte sider av fargesirkelen, så de gir kontrast til hverandre.',
  spread: 'Fargene er spredt rundt fargesirkelen, så bildet blir variert og livlig.',
};
/** Hvordan fargene i nøkkelen faktisk står til hverandre på malernes sirkel. */
export function relationOf(colors) {
  const hs = colors.filter((c) => hasHue(c.hex)).map((c) => rybOf(c.hex)).sort((a, b) => a - b);
  if (!hs.length) return 'none';
  const gaps = hs.map((h, i) => (i + 1 < hs.length ? hs[i + 1] - h : hs[0] + 360 - h));
  const arc = 360 - Math.max(...gaps);
  if (arc <= 30) return 'one';
  if (arc <= 100) return 'near';
  const far = hs.flatMap((a) => hs.map((b) => [a, hueDist(a, b)])).sort((a, b) => b[1] - a[1])[0];
  return far[1] >= 145 && hs.every((h) => Math.min(hueDist(h, far[0]), hueDist(h, far[0] + 180)) <= 45) ? 'opposite' : 'spread';
}
/** Forklaringen som setninger og navn på kulørene; hver del oversettes for seg. */
export function explainKey(colors, p = {}) {
  const id = KEY_PALETTES[p.keyPalette] ? p.keyPalette : 'photo';
  const def = KEY_PALETTES[id];
  const changed = colors.some((c) => c.own);
  const wheel = (def.hues || def.arc) && !changed;
  const names = [...new Set(colors.filter((c) => hasHue(c.hex)).map((c) => HUE_NAMES[Math.round(rybOf(c.hex) / 30) % 12]))];
  return {
    text: [def.why, ...(changed ? ['Noen av tallene har fått en farge du har valgt selv.'] : []), ...(wheel ? [] : [RELATIONS[relationOf(colors)]])],
    names,
  };
}

/**
 * Malernes fargesirkel som SVG-innhold, med tallene i nøkkelen på plassen sin: kuløren rundt, mørkt innerst og
 * lyst ytterst. Gråtoner har ingen kulør og står i en rad under. Tegnes i et felt på 200 × height.
 */
export function wheelSvg(colors) {
  const f = (v) => v.toFixed(2);
  const C = 100, R0 = 18, R1 = 88, RINGS = 6, SECT = 24;
  // Gult øverst, som i Ittens fargesirkel
  const pt = (ryb, r) => { const a = ((ryb - 120 - 90) * Math.PI) / 180; return [C + r * Math.cos(a), C + r * Math.sin(a)]; };
  const radius = (L) => R0 + ((Math.min(96, Math.max(8, L)) - 8) / 88) * (R1 - R0);
  let out = '';
  for (let k = 0; k < RINGS; k++) {
    const a = R0 + ((R1 - R0) * k) / RINGS, b = R0 + ((R1 - R0) * (k + 1)) / RINGS;
    const L = 8 + (88 * (k + 0.5)) / RINGS;
    for (let s = 0; s < SECT; s++) {
      const h = (s * 360) / SECT, d = 180 / SECT + 0.2;
      const q = [pt(h - d, a), pt(h - d, b), pt(h + d, b), pt(h + d, a)].map((v) => v.map(f).join(' '));
      out += `<path d="M${q[0]}L${q[1]}A${f(b)} ${f(b)} 0 0 1 ${q[2]}L${q[3]}A${f(a)} ${f(a)} 0 0 0 ${q[0]}Z" fill="${colorAt(h, 0.62, L)}" fill-opacity="0.45"/>`;
    }
  }
  const hued = colors.filter((c) => hasHue(c.hex)), grey = colors.filter((c) => !hasHue(c.hex));
  const spokes = [];
  for (const c of hued) if (!spokes.some((h) => hueDist(h, rybOf(c.hex)) < 14)) spokes.push(rybOf(c.hex));
  for (const h of spokes) { const [a, b] = [pt(h, 0), pt(h, R1 + 6)]; out += `<path d="M${a.map(f).join(' ')}L${b.map(f).join(' ')}" stroke="#222222" stroke-width="0.8" stroke-dasharray="3 2" fill="none"/>`; }
  const dot = (c, x, y) => {
    const ink = toLab(c.hex)[0] > 55 ? '#111111' : '#ffffff';
    return `<circle cx="${f(x)}" cy="${f(y)}" r="6.4" fill="${c.hex}" stroke="#222222" stroke-width="0.9"/><text x="${f(x)}" y="${f(y + 2.6)}" font-size="7.4" font-family="sans-serif" font-weight="bold" text-anchor="middle" fill="${ink}">${c.n}</text>`;
  };
  // Tall som ville dekket hverandre, flyttes litt til siden
  const placed = [];
  for (const c of hued) {
    const at = (d) => pt(rybOf(c.hex) + d, radius(toLab(c.hex)[0]));
    const room = (d) => Math.min(99, ...placed.map((q) => Math.hypot(q[0] - at(d)[0], q[1] - at(d)[1])));
    const tries = [0, 5, -5, 9, -9, 13, -13, 18, -18];
    const spot = at(tries.find((d) => room(d) >= 11.5) ?? tries.reduce((a, d) => (room(d) > room(a) ? d : a)));
    placed.push(spot);
    out += dot(c, ...spot);
  }
  const perRow = 13;
  grey.forEach((c, i) => {
    const row = Math.floor(i / perRow), inRow = Math.min(perRow, grey.length - row * perRow);
    out += dot(c, C + ((i % perRow) - (inRow - 1) / 2) * 14.5, 208 + row * 15);
  });
  return { svg: out, width: 200, height: 200 + (grey.length ? 2 + Math.ceil(grey.length / perRow) * 15 : 0) };
}
