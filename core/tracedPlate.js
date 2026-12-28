// core/tracedPlate.js
// Felles for tegninger som er sporet fra en original med tools/build_plates.py («Gamle naturplansjer», skjeletter,
// statuer): valg av hele strekgrupper, forbindelser over hull og de svake skyggene. Dataene har formen
// { w, h, outline, lines, groups, joins, near, tone }. Standardvalgene holder seg til originalen (Urtica 27. des.).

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
