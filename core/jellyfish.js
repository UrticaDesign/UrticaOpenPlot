// core/jellyfish.js
// Maneter (dansk: gopler): glassmanet, rød og blå brennmanet, kompassmanet, lungemanet, kronemanet og sjøstikkelsbær.
// Klokka er en dreid form som sees litt ovenfra. Det som henger under, følger strømmen. Formene er anslag etter
// beskrivelser av artene, ikke målinger, og ingen tegninger er brukt som forlegg. DOM-fri.

import { through } from './wings.js';
import { cutAway } from './woodDetails.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const DOWN = Math.PI / 2;

/** Randen med n like lapper. Kløftene ligger slik at det alltid er en kløft rett ut til hver side. */
const scallop = (n, sharp = 0.7) => (phi) => Math.abs(Math.sin((n * phi) / 2)) ** sharp;
/** Brennmanetenes rand: åtte dype kløfter, og en grunnere kløft midt i hver lapp. */
const cleft = (phi) => {
  const env = Math.sin(4 * phi) ** 2;
  return 0.45 * env + (1 - 0.45 * env) * Math.abs(Math.sin(8 * phi)) ** 0.6;
};

/*
 * calm og tight: klokka fra toppen og ut til randen, avslappet og sammentrukket, som [radius, høyde] i andeler av
 * klokkas radius. lobe: formen på randen. lobeDepth: hvor langt lappene henger ned. clear: klokka er gjennomsiktig.
 * top: arten kan også sees rett ovenfra. Tallene i kommentarene er fakta fra kildene i generators/credits.js.
 */
export const JELLY = {
  // Glassmanet (vannmann): flat og gjennomsiktig, åtte grunne innbuktninger, fire hesteskoformede gonader, fire munnarmer
  // omtrent så lange som radien, og flere hundre korte, trådfine tentakler langs randen
  moon: {
    calm: [[0, 0], [0.38, 0.035], [0.72, 0.13], [0.93, 0.27], [1, 0.4]], tight: [[0, 0], [0.3, 0.05], [0.58, 0.22], [0.76, 0.5], [0.82, 0.8]],
    lobe: scallop(8, 0.35), lobeDepth: 0.03, clear: true, top: true, tilt: 0.7,
  },
  // Rød brennmanet: fatformet klokke, åtte grupper med 70–150 tentakler som fester på undersiden, fire foldete munnarmer
  lion: {
    calm: [[0, 0], [0.4, 0.05], [0.75, 0.17], [0.95, 0.33], [1, 0.46]], tight: [[0, 0], [0.32, 0.06], [0.6, 0.24], [0.78, 0.5], [0.84, 0.76]],
    lobe: cleft, lobeDepth: 0.2, clear: false, top: true, tilt: 0.3, strands: 1,
  },
  // Blå brennmanet: mindre, med omtrent halvparten så mange tentakler i hver gruppe (40–60)
  blue: {
    calm: [[0, 0], [0.4, 0.06], [0.74, 0.2], [0.94, 0.38], [1, 0.52]], tight: [[0, 0], [0.32, 0.07], [0.6, 0.27], [0.78, 0.54], [0.84, 0.8]],
    lobe: cleft, lobeDepth: 0.18, clear: true, top: true, tilt: 0.3, strands: 0.55,
  },
  // Kompassmanet: 16 brune V-er ut fra en mørk flekk på toppen, 32 lapper, 24 tentakler i åtte grupper på tre, fire
  // lange, foldete munnarmer som er lengre enn tentaklene
  compass: {
    calm: [[0, 0], [0.35, 0.07], [0.68, 0.25], [0.9, 0.48], [1, 0.7]], tight: [[0, 0], [0.3, 0.08], [0.56, 0.3], [0.74, 0.62], [0.8, 0.95]],
    lobe: scallop(32), lobeDepth: 0.07, clear: true, top: true, tilt: 0.36,
  },
  // Lungemanet: høyt hvelvet klokke uten tentakler, 8–12 små lapper i hver åttedel, åtte tykke munnarmer med kølle i enden
  barrel: {
    calm: [[0, 0], [0.4, 0.1], [0.72, 0.33], [0.92, 0.62], [1, 0.92]], tight: [[0, 0], [0.36, 0.11], [0.64, 0.38], [0.8, 0.72], [0.85, 1.08]],
    lobe: scallop(80, 0.45), lobeDepth: 0.035, clear: false, top: true, tilt: 0.3,
  },
  // Kronemanet: høyere enn bred, med en fure rundt klokka midt på, 16 fortykkelser nedenfor den og 12 stive tentakler
  crown: {
    calm: [[0, 0], [0.24, 0.07], [0.44, 0.3], [0.58, 0.66], [0.66, 1.0], [0.8, 1.12], [0.94, 1.32], [1, 1.52]],
    tight: [[0, 0], [0.24, 0.07], [0.44, 0.3], [0.58, 0.66], [0.66, 1.0], [0.76, 1.15], [0.84, 1.4], [0.86, 1.62]],
    lobe: scallop(16, 0.5), lobeDepth: 0.16, clear: false, top: false, tilt: 0.24, groove: 4 / 7,
  },
  // Sjøstikkelsbær: en ribbemanet, ikke en ekte manet. Eggformet, åtte rader med flimmerplater og to lange tentakler
  // med sidetråder
  gooseberry: { clear: true, top: false, tilt: 0.2 },
};
export const JELLY_KINDS = Object.keys(JELLY);
export const TOP_KINDS = JELLY_KINDS.filter((k) => JELLY[k].top);

/**
 * Én manet. Klokkas topp står i origo, og dyret svømmer oppover på arket.
 * @param {object} o  size: klokkas bredde (mm). view: 'side' eller 'top'. level 1–4. gap: avstand mellom strekene (mm).
 *   pulse 0–1: hvor sammentrukket klokka er. reach: lengden på tentakler og munnarmer (1 = vanlig). sway 0–2: bølger.
 *   drift: strømmen drar det som henger under, til siden (radianer). uneven 0–2. fantasy 0–1. rng, noise
 * @returns {{main, inner, trail, cells, domes}}  cells: [ring, …dekket av]. domes: former som kan skyggelegges
 */
export function jellyfish(kind, o) {
  const { size, view = 'side', level = 3, gap = 0.9, pulse = 0.3, reach = 1, sway = 1, drift = 0, uneven = 1, fantasy = 0, rng, noise } = o;
  const spec = JELLY[kind];
  const R = size / 2;
  const k0 = rng.range(0, 400);
  const out = { main: [], inner: [], trail: [], cells: [], domes: [] };
  // Dyret er dreid om sin egen akse. Glassmaneten fra siden dreies bare litt, så de fire ringene ikke dekker hverandre
  const turn = kind === 'moon' && view !== 'top' ? rng.range(-0.25, 0.25) * Math.min(1, uneven) : rng.range(0, TAU) * Math.min(1, uneven);
  const way = rng.bool() ? 1 : -1;
  let ids = 0;

  /** En tråd som henger og følger strømmen. Gir en linje fra start. a0: retningen den begynner i. */
  function strand(start, a0, len, { waves = 1, stiff = 0, curl = fantasy, id = ids++ } = {}) {
    const n = clamp(Math.round(len / Math.max(0.5, R * 0.035)), 10, 140);
    const d = len / n;
    let [x, y] = start;
    const pl = [[x, y]];
    const side = id % 2 ? 1 : -1;
    for (let i = 1; i <= n; i++) {
      const u = i / n;
      const base = mix(a0, DOWN - drift * (1 - stiff * 0.5), clamp(u * 2.2, 0, 1) ** 0.8);
      const wave = sway * waves * (1 - stiff) * Math.min(1, u * 5) * (0.55 * noise.simplex2(id * 3.17 + k0, (u * len) / (R * 1.3)) + 0.25 * noise.simplex2(id * 5.3 + k0 + 60, (u * len) / (R * 0.42)));
      const a = base + wave + curl * side * u * u * 9;
      x += Math.cos(a) * d;
      y += Math.sin(a) * d;
      pl.push([x, y]);
    }
    return pl;
  }

  /** En foldet munnarm langs en vei: omriss med rysjer, og folder innover fra kanten. */
  function frill(path, width, { depth = 0.3, wave = 0.5, id = ids++, folds = level } = {}) {
    const fine = through(path.filter((_, i) => i % 3 === 0 || i === path.length - 1), 8);
    const n = fine.length - 1;
    let l = 0;
    const [left, right, creases] = [[], [], []];
    const mid = [];
    fine.forEach(([x, y], i) => {
      const [a, c] = [fine[Math.max(0, i - 1)], fine[Math.min(n, i + 1)]];
      const s = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
      const [tx, ty] = [(c[0] - a[0]) / s, (c[1] - a[1]) / s];
      if (i) l += Math.hypot(x - fine[i - 1][0], y - fine[i - 1][1]);
      const w = width(i / n) / 2;
      const k = (l / (R * wave)) * TAU;
      const edge = (sgn, ph) => {
        // Runde rysjer med et hakk mellom hver
        const f = 1 + depth * 1.5 * (Math.abs(Math.sin((k + ph) / 2)) ** 0.7 - 0.55) + depth * 0.45 * noise.simplex2(id * 9.1 + k0 + sgn * 20, l / (R * 0.3));
        return [x - ty * w * f * sgn, y + tx * w * f * sgn];
      };
      left.push(edge(1, id * 1.3));
      right.push(edge(-1, id * 1.3 + 2.1));
      mid.push([x, y]);
      // Folder: fra toppen av hver rysj og inn mot midten
      for (const [sgn, ph, list] of [[1, id * 1.3, left], [-1, id * 1.3 + 2.1, right]]) {
        const notch = Math.floor((k + ph) / TAU);
        const key = sgn > 0 ? 'l' : 'r';
        if (i && notch !== creases[key] && w > gap * 0.6) {
          const e = list[i];
          const back = fine[Math.max(0, i - Math.round(n * 0.04) - 1)];
          creases.push([e, [mix(e[0], back[0], 0.5), mix(e[1], back[1], 0.5)]]);
          if (folds > 3 && i > 3) { const h = list[i - 2]; creases.push([[mix(h[0], x, 0.25), mix(h[1], y, 0.25)], [mix(h[0], back[0], 0.6), mix(h[1], back[1], 0.6)]]); }
        }
        creases[key] = notch;
      }
    });
    const ring = [...left, ...right.reverse()];
    ring.push([...ring[0]]);
    const lines = [ring];
    if (folds > 1) lines.push(mid.slice(Math.round(n * 0.04), Math.round(n * 0.9)));
    if (folds > 2) lines.push(...creases);
    return { ring, lines };
  }

  /** En jevn, avsmalnende form langs en vei (tentakel eller kølle). */
  function taper(path, width) {
    const n = path.length - 1;
    const [left, right] = [[], []];
    path.forEach(([x, y], i) => {
      const [a, c] = [path[Math.max(0, i - 1)], path[Math.min(n, i + 1)]];
      const s = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
      const w = width(i / n) / 2;
      left.push([x - ((c[1] - a[1]) / s) * w, y + ((c[0] - a[0]) / s) * w]);
      right.push([x + ((c[1] - a[1]) / s) * w, y - ((c[0] - a[0]) / s) * w]);
    });
    const ring = [...left, ...right.reverse()];
    ring.push([...ring[0]]);
    return ring;
  }

  const oval = (cx, cy, rx, ry, n = 48) => Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos((i / n) * TAU) * rx, cy + Math.sin((i / n) * TAU) * ry]);
  const count = (list) => Math.max(1, Math.round(list[level - 1]));

  if (view === 'top' && spec.top) fromAbove();
  else if (kind === 'gooseberry') gooseberry();
  else fromSide();
  return out;

  // ---------------------------------------------------------------------------------------------------------------
  /** Klokka som dreid form: steder på overflaten, om de vender mot oss, og omrisset. */
  function shape() {
    const pts = spec.calm.map((p, i) => [mix(p[0], spec.tight[i][0], pulse) * R, mix(p[1], spec.tight[i][1], pulse) * R]);
    const prof = through(pts, 16);
    const n = prof.length - 1;
    const at = (s) => {
      const f = clamp(s, 0, 1) * n;
      const i = Math.min(n - 1, Math.floor(f));
      return [mix(prof[i][0], prof[i + 1][0], f - i), mix(prof[i][1], prof[i + 1][1], f - i)];
    };
    const [ct, st] = [Math.cos(spec.tilt), Math.sin(spec.tilt)];
    const [Rr, h1] = at(1);
    const put = (phi, s) => {
      const [r, h] = at(s);
      return [r * Math.sin(phi), h * ct + r * Math.cos(phi) * st];
    };
    const facing = (phi, s) => {
      const [[r0, h0], [r1, h1b]] = [at(s - 0.02), at(s + 0.02)];
      const l = Math.hypot(r1 - r0, h1b - h0) || 1;
      return ((h1b - h0) / l) * Math.cos(phi) * ct + ((r1 - r0) / l) * st > 0.02;
    };
    const rim = (phi) => [Rr * Math.sin(phi), (h1 + spec.lobe(phi) * spec.lobeDepth * R) * ct + Rr * Math.cos(phi) * st];
    /** Et sted i flaten under klokka. f: andel av radien. */
    const under = (phi, f, drop = 0) => [Rr * f * Math.sin(phi), (h1 + drop * R) * ct + Rr * f * Math.cos(phi) * st];
    // Toppen av omrisset: det høyeste punktet på flaten over hver x
    const samples = Array.from({ length: 161 }, (_, i) => at(i / 160));
    const top = Array.from({ length: 121 }, (_, i) => {
      const x = Rr * Math.sin(((i / 120) * 2 - 1) * (Math.PI / 2));
      let y = Infinity;
      for (const [r, h] of samples) if (r >= Math.abs(x) - 1e-9) y = Math.min(y, h * ct - st * Math.sqrt(Math.max(0, r * r - x * x)));
      return [x, y];
    });
    top[0] = rim(-Math.PI / 2);
    top[120] = rim(Math.PI / 2);
    const steps = Math.max(160, Math.round(Rr * 3));
    const front = Array.from({ length: steps + 1 }, (_, i) => rim(Math.PI / 2 - (i / steps) * Math.PI));
    const back = Array.from({ length: steps + 1 }, (_, i) => rim(Math.PI / 2 + (i / steps) * Math.PI));
    const ring = [...top, ...front.slice(1)];
    return { at, put, facing, rim, under, ring, back, Rr, h1, ct, st };
  }

  /** En linje på klokka, delt der den går over på baksiden. pts: [[phi, s], …] */
  function onBell(B, pts, both = false) {
    const runs = [];
    let run = [];
    for (const [phi, s] of pts) {
      if (both || B.facing(phi, s)) run.push(B.put(phi, s));
      else {
        if (run.length > 1) runs.push(run);
        run = [];
      }
    }
    if (run.length > 1) runs.push(run);
    return runs;
  }
  function meridian(phi, s0, s1, n = 24) {
    return Array.from({ length: n + 1 }, (_, i) => [phi, mix(s0, s1, i / n)]);
  }

  function fromSide() {
    const B = shape();
    const { Rr } = B;
    const hole = [{ ring: B.ring }];
    out.domes.push({ rings: [B.ring] });
    const behind = []; // det som henger under: bakfra og framover
    const marks = []; // lukkede felt på klokka

    if (kind === 'moon') {
      // Fire hesteskoformede gonader, åpne inn mot midten, i en flate inne i klokka
      const hg = B.at(0.5)[1] + (B.h1 - B.at(0.5)[1]) * 0.25;
      const flat = ([x, y]) => [x, hg * B.ct + y * B.st];
      for (let j = 0; j < 4; j++) {
        const phi = turn + Math.PI / 4 + (j * TAU) / 4;
        const [cx, cy] = [Math.sin(phi) * Rr * 0.37, Math.cos(phi) * Rr * 0.37];
        const size0 = Rr * 0.19 * rng.range(1 - 0.12 * uneven, 1 + 0.12 * uneven);
        const arc = (r, flip) => Array.from({ length: 33 }, (_, i) => {
          const a = (flip ? 1 - i / 32 : i / 32) * 5 - 2.5; // åpningen vender inn mot midten
          return flat([cx + r * (Math.sin(phi) * Math.cos(a) - Math.cos(phi) * Math.sin(a)), cy + r * (Math.cos(phi) * Math.cos(a) + Math.sin(phi) * Math.sin(a))]);
        });
        const ring = [...arc(size0, false), ...arc(size0 * 0.58, true)];
        ring.push([...ring[0]]);
        marks.push(ring);
        if (level > 2) out.inner.push(...Array.from({ length: level > 3 ? 2 : 1 }, (_, m) => arc(size0 * (level > 3 ? 0.72 + m * 0.14 : 0.79), false)));
      }
      // Kanaler fra magen ut til randen: 16 rette, og 16 som deler seg
      if (level > 2) for (let j = 0; j < 16; j++) out.inner.push(...onBell(B, meridian(turn + ((j + 0.5) * TAU) / 16, 0.55, 0.97)));
      if (level > 3) for (let j = 0; j < 16; j++) {
        const phi = turn + (j * TAU) / 16;
        out.inner.push(...onBell(B, meridian(phi, 0.6, 0.72, 6)));
        for (const s1 of [-1, 1]) {
          out.inner.push(...onBell(B, Array.from({ length: 9 }, (_, i) => [phi + s1 * 0.07 * Math.min(1, i / 3), mix(0.72, 0.84, i / 8)])));
          for (const s2 of [-1, 1]) out.inner.push(...onBell(B, Array.from({ length: 9 }, (_, i) => [phi + s1 * 0.07 + s2 * 0.035 * Math.min(1, i / 3), mix(0.84, 0.97, i / 8)])));
        }
      }
      // Etter foto: lange, flate bånd med fint rysjet kant, lengre enn radien hos voksne dyr
      arms(4, { len: 1.4, width: 0.24, depth: 0.2, spread: 0.45, wave: 0.3 });
      fringe(count([28, 64, 120, 190]), 0.2);
    } else if (kind === 'lion' || kind === 'blue') {
      // Magen og lommene rundt den skinner gjennom som et mønster
      if (level > 1) {
        out.inner.push(...onBell(B, Array.from({ length: 65 }, (_, i) => [(i / 64) * TAU, 0.3]), spec.clear));
        for (let j = 0; j < 16; j++) out.inner.push(...onBell(B, meridian((j * TAU) / 16 + TAU / 32, 0.3, level > 2 ? 0.8 : 0.62)));
      }
      if (level > 3) for (let j = 0; j < 16; j++) out.inner.push(...onBell(B, meridian((j * TAU) / 16, 0.45, 0.72, 8)));
      // Åtte grupper av tentakler fester på undersiden, et stykke inn fra randen
      const per = Math.max(2, Math.round(count([4, 9, 17, 28]) * spec.strands));
      const back = [];
      const frontOnes = [];
      for (let j = 0; j < 8; j++) {
        const phi = (j * TAU) / 8 + Math.PI / 8;
        for (let m = 0; m < per; m++) {
          const [dphi, f] = [rng.range(-0.3, 0.3), rng.range(0.42, 0.78)];
          const start = B.under(phi + dphi, f, 0.05);
          const line = strand(start, DOWN - 0.5 * Math.sin(phi + dphi), R * rng.range(2.1, 4.3) * reach, { waves: 0.8 });
          (Math.cos(phi + dphi) < 0 ? back : frontOnes).push(line);
        }
      }
      const curtains = arms(4, { len: kind === 'blue' ? 1.1 : 1.5, width: kind === 'blue' ? 0.6 : 0.8, depth: 0.5, spread: 0.5, wave: 0.36, keep: true });
      out.trail.push(...cutAway(back, [...hole, ...curtains], gap));
      out.trail.push(...cutAway(frontOnes, hole, gap));
    } else if (kind === 'compass') {
      // En mørk flekk på toppen og 16 V-er som stråler ut fra den
      const spot = Array.from({ length: 41 }, (_, i) => B.put((i / 40) * TAU, 0.1));
      marks.push(spot);
      for (let j = 0; j < 16; j++) {
        const phi = turn + (j * TAU) / 16;
        const [wide, slim] = [TAU / 16 * 0.44, TAU / 16 * 0.27];
        const v = (apex, half, n = 14) => [...Array.from({ length: n }, (_, i) => [phi - half * (1 - i / n), mix(0.9, apex, i / n)]), [phi, apex], ...Array.from({ length: n }, (_, i) => [phi + (half * (i + 1)) / n, mix(apex, 0.9, (i + 1) / n)])];
        const [outer, inner] = [v(0.2, wide), v(0.33, slim)];
        const all = [...outer, ...inner.reverse()];
        if (all.every(([a, s]) => B.facing(a, s))) {
          const ring = all.map(([a, s]) => B.put(a, s));
          ring.push([...ring[0]]);
          marks.push(ring);
          if (level > 2) out.inner.push(...onBell(B, v(0.265, (wide + slim) / 2)));
          if (level > 3) out.inner.push(...onBell(B, v(0.232, wide * 0.9)), ...onBell(B, v(0.298, slim * 1.15)));
        } else if (level > 1) out.inner.push(...onBell(B, outer), ...onBell(B, inner));
      }
      const long = arms(4, { len: 2.6, width: 0.3, depth: 0.36, spread: 0.3, wave: 0.38, keep: true, curl: 0.25 });
      // 24 tentakler: tre og tre mellom de åtte sanseorganene
      const [back, frontOnes] = [[], []];
      for (let j = 0; j < 8; j++) for (let m = 1; m <= 3; m++) {
        const phi = turn + ((j + m / 4) * TAU) / 8;
        const line = strand(B.rim(phi), DOWN - 0.75 * Math.sin(phi), R * rng.range(1.5, 2.3) * reach, { waves: 0.9 });
        (Math.cos(phi) < 0 ? back : frontOnes).push(line);
      }
      out.trail.push(...cutAway(back, [...hole, ...long], gap), ...frontOnes);
    } else if (kind === 'barrel') {
      // Kanalene i klokka: 16 som stråler ut, og et nett ytterst
      if (level > 2) for (let j = 0; j < 16; j++) out.inner.push(...onBell(B, meridian(turn + (j * TAU) / 16, 0.34, 0.95)));
      if (level > 3) for (const s of [0.7, 0.84]) out.inner.push(...onBell(B, Array.from({ length: 97 }, (_, i) => [(i / 96) * TAU, s + 0.02 * Math.sin((i / 96) * TAU * 16)])));
      // Åtte tykke munnarmer med rysjer øverst og en glatt kølle i enden
      const order = Array.from({ length: 8 }, (_, j) => turn + (j * TAU) / 8).sort((a, b) => Math.cos(a) - Math.cos(b));
      const shapes = [];
      for (const phi of order) {
        const start = B.under(phi, 0.3, 0.02);
        const path = strand(start, DOWN - 0.32 * Math.sin(phi), R * 1.05 * Math.sqrt(reach), { waves: 0.3, stiff: 0.5, curl: fantasy * 0.3 });
        const arm = frill(path, (u) => R * 0.3 * (1 - 0.4 * u), { depth: 0.4, wave: 0.2 });
        const [a, b] = [path.at(-3), path.at(-1)];
        const dir = Math.atan2(b[1] - a[1], b[0] - a[0]);
        const club = taper(strand(b, dir, R * 0.45 * Math.sqrt(reach), { waves: 0.2, stiff: 0.6 }), (u) => R * 0.13 * Math.sin(Math.PI * clamp(0.12 + u * 0.88, 0, 1)) ** 0.6);
        shapes.push({ ring: arm.ring, lines: arm.lines }, { ring: club, lines: [club], smooth: true });
      }
      // Kragen av små rysjer (skulderlappene) rett under klokka
      const collar = oval(0, 0, 1, 1, 128).map(([x, y], i) => {
        const f = 1 + 0.13 * Math.sin((i / 128) * TAU * 16) + 0.05 * noise.simplex2(k0 + i * 0.2, 3);
        return [x * Rr * 0.6 * f, (B.h1 + R * 0.2) * B.ct + y * R * 0.2 * f];
      });
      shapes.push({ ring: collar, lines: [collar, ...(level > 2 ? Array.from({ length: level > 3 ? 32 : 16 }, (_, i) => { const a = (i / (level > 3 ? 32 : 16)) * TAU + 0.1; return [0.55, 0.9].map((f) => [Math.cos(a) * Rr * 0.6 * f, (B.h1 + R * 0.2) * B.ct + Math.sin(a) * R * 0.2 * f]); }) : [])] });
      behind.push(...shapes);
    } else if (kind === 'crown') {
      const g = spec.groove;
      // Furen rundt klokka, og furene mellom de 16 fortykkelsene nedenfor den
      out.main.push(...onBell(B, Array.from({ length: 97 }, (_, i) => [(i / 96) * TAU, g])));
      if (level > 1) for (let j = 0; j < 16; j++) out.main.push(...onBell(B, meridian((j * TAU) / 16, g + 0.02, 1, 12)));
      // Den mørke magen fyller toppen av klokka
      const belly = [...Array.from({ length: 25 }, (_, i) => B.put(-Math.PI / 2, mix(0.06, g - 0.03, i / 24))), ...Array.from({ length: 25 }, (_, i) => B.put(Math.PI / 2, mix(g - 0.03, 0.06, i / 24)))].map(([x, y]) => [x * 0.72, y + R * 0.07]);
      belly.push([...belly[0]]);
      marks.push(belly);
      if (level > 2) {
        // Tråder i magen, og kjønnsorganene som U-er under furen
        const n = level > 3 ? 13 : 7;
        for (let i = 1; i < n; i++) {
          const f = i / n;
          const [a, b] = [belly[Math.round(f * 10) + 2], belly[49 - Math.round(f * 10) - 2]];
          out.inner.push(Array.from({ length: 12 }, (_, m) => [mix(a[0], b[0], 0.08 + 0.84 * (m / 11)), mix(a[1], b[1], 0.08 + 0.84 * (m / 11)) + Math.sin(m * 1.9 + i) * R * 0.012]));
        }
        for (let j = 0; j < 4; j++) {
          const phi = turn * 0 + Math.PI / 4 + (j * TAU) / 4;
          out.inner.push(...onBell(B, Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * Math.PI; return [phi + Math.cos(a) * 0.3, g + 0.3 - Math.sin(a) * 0.22]; })));
        }
      }
      // 12 stive tentakler: tre og tre mellom de fire sanseorganene
      const list = [];
      for (let j = 0; j < 16; j++) if (j % 4) list.push((j * TAU) / 16);
      list.sort((a, b) => Math.cos(a) - Math.cos(b));
      for (const phi of list) {
        const path = strand(B.rim(phi), DOWN - 1.05 * Math.sin(phi) - 0.25 * way * Math.cos(phi), R * rng.range(2.0, 2.6) * reach, { waves: 0.5, stiff: 0.55 });
        const ring = taper(path, (u) => R * 0.1 * (1 - u) ** 0.8 + 0.05);
        behind.push({ ring, lines: [ring], back: Math.cos(phi) < 0, smooth: true });
      }
    }

    /** n munnarmer fra midten under klokka. keep: gi ringene tilbake, så tentakler bak dem kan skjules. */
    function arms(n, { len, width, depth, spread, wave = 0.5, keep = false, curl = 0 }) {
      const order = Array.from({ length: n }, (_, j) => turn + 0.3 + (j * TAU) / n).sort((a, b) => Math.cos(a) - Math.cos(b));
      const made = [];
      for (const phi of order) {
        const path = strand(B.under(phi, 0.14, 0.02), DOWN - spread * Math.sin(phi), R * len * Math.sqrt(reach) * rng.range(1 - 0.12 * uneven, 1 + 0.12 * uneven), { waves: 0.6, curl: fantasy + curl * (1 - fantasy) * 0.12 });
        const arm = frill(path, (u) => R * width * (1 - u) ** 0.7 + R * 0.03, { depth, wave });
        made.push(arm);
        behind.push(arm);
      }
      return keep ? made : [];
    }

    /** Korte, trådfine tentakler langs hele randen. */
    function fringe(n, len) {
      const lines = [];
      for (let i = 0; i < n; i++) {
        const phi = ((i + 0.5) / n) * TAU;
        lines.push(strand(B.rim(phi), DOWN - 0.9 * Math.sin(phi), R * len * rng.range(0.7, 1.2) * Math.sqrt(reach), { waves: 0.5, id: 900 + (i % 37) }));
      }
      out.trail.push(...cutAway(lines, hole, gap * 0.5));
    }

    // Det som henger under: hver form skjules av klokka og av formene foran den
    behind.forEach((q, i) => {
      const covers = [...hole, ...behind.slice(i + 1)];
      out.main.push(...cutAway(q.lines, covers, gap * 0.6));
      out.cells.push([q.ring, B.ring, ...behind.slice(i + 1).map((c) => c.ring)]);
      if (q.smooth) out.domes.push({ rings: [q.ring] });
    });
    // Klokka: omriss, randen på baksiden, og mønsteret
    out.main.push(B.ring);
    if (spec.clear && level > 1) out.inner.push(B.back);
    for (const ring of marks) {
      out.inner.push(ring);
      out.cells.push([ring]);
    }
    out.cells.push([B.ring, ...marks]);
    // Sanseorganene sitter i kløftene: åtte, eller fire hos kronemaneten
    if (level > 1 && kind !== 'crown') for (let j = 0; j < 8; j++) {
      const phi = (kind === 'lion' || kind === 'blue' ? 0 : turn) + (j * TAU) / 8;
      if (Math.cos(phi) > 0.05) out.inner.push(oval(...B.rim(phi), R * 0.014, R * 0.014, 8));
    }
  }

  // ---------------------------------------------------------------------------------------------------------------
  function fromAbove() {
    const depth = spec.lobeDepth * (kind === 'lion' || kind === 'blue' ? 0.85 : 0.6);
    const edge = (phi) => R * (1 - depth * (1 - spec.lobe(phi)));
    const steps = Math.max(360, Math.round(R * 6));
    const ring = Array.from({ length: steps + 1 }, (_, i) => { const a = (i / steps) * TAU; return [Math.sin(a) * edge(a), Math.cos(a) * edge(a)]; });
    const hole = [{ ring }];
    const polar = (phi, r) => [Math.sin(phi) * r, Math.cos(phi) * r];
    const ray = (phi, r0, r1, n = 12) => Array.from({ length: n + 1 }, (_, i) => polar(phi, R * mix(r0, r1, i / n)));
    const marks = [];
    out.domes.push({ rings: [ring] });
    /** En tråd som stråler ut fra dyret. */
    const out0 = (start, phi, len, opt) => {
      const drifted = drift;
      const a0 = Math.atan2(Math.cos(phi), Math.sin(phi));
      const pl = [start];
      const id = ids++;
      const n = clamp(Math.round(len / Math.max(0.5, R * 0.035)), 10, 120);
      let [x, y] = start;
      for (let i = 1; i <= n; i++) {
        const u = i / n;
        const a = a0 + drifted * u * 0.6 + sway * (opt?.waves ?? 1) * Math.min(1, u * 4) * (0.5 * noise.simplex2(id * 3.17 + k0, (u * len) / (R * 1.2)) + 0.22 * noise.simplex2(id * 5.3 + k0 + 60, (u * len) / (R * 0.4))) + fantasy * (id % 2 ? 1 : -1) * u * u * 9;
        x += (Math.cos(a) * len) / n;
        y += (Math.sin(a) * len) / n;
        pl.push([x, y]);
      }
      return pl;
    };
    const under = (lines) => (spec.clear && level > 2 ? out.inner.push(...lines.flatMap((l) => (Array.isArray(l[0][0]) ? l : [l]))) : null);
    const armsOut = (n, len, width, depth0) => {
      const made = [];
      for (let j = 0; j < n; j++) {
        const phi = turn + (j * TAU) / n;
        const arm = frill(out0(polar(phi, R * 0.08), phi, R * len * Math.sqrt(reach), { waves: 0.6 }), (u) => R * width * (1 - u) ** 0.7 + R * 0.03, { depth: depth0, wave: 0.4 });
        made.push(arm);
      }
      return made;
    };

    if (kind === 'moon') {
      for (let j = 0; j < 4; j++) {
        const phi = turn + Math.PI / 4 + (j * TAU) / 4;
        const [cx, cy] = polar(phi, R * 0.33);
        const size0 = R * 0.21 * rng.range(1 - 0.12 * uneven, 1 + 0.12 * uneven);
        const arc = (r, flip) => Array.from({ length: 41 }, (_, i) => {
          const a = (flip ? 1 - i / 40 : i / 40) * 5 - 2.5;
          return [cx + r * (Math.sin(phi) * Math.cos(a) - Math.cos(phi) * Math.sin(a)), cy + r * (Math.cos(phi) * Math.cos(a) + Math.sin(phi) * Math.sin(a))];
        });
        const horseshoe = [...arc(size0, false), ...arc(size0 * 0.58, true)];
        horseshoe.push([...horseshoe[0]]);
        marks.push(horseshoe);
        if (level > 2) out.inner.push(...Array.from({ length: level > 3 ? 2 : 1 }, (_, m) => arc(size0 * (level > 3 ? 0.72 + m * 0.14 : 0.79), false)));
      }
      // De fire munnarmene sees gjennom klokka, som et kors
      const cross = armsOut(4, 0.86, 0.2, 0.3);
      if (level > 1) out.inner.push(...cross.flatMap((a) => cutAway(level > 2 ? a.lines : [a.ring], marks.map((m) => ({ ring: m })), gap)));
      if (level > 2) for (let j = 0; j < 16; j++) out.inner.push(ray(turn + ((j + 0.5) * TAU) / 16, 0.6, 0.965));
      if (level > 3) for (let j = 0; j < 16; j++) {
        const phi = turn + (j * TAU) / 16 + TAU / 64;
        for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) out.inner.push([polar(phi, R * 0.66), polar(phi + s1 * 0.05, R * 0.8), polar(phi + s1 * 0.05 + s2 * 0.025, R * 0.965)]);
      }
      if (level > 2) out.inner.push(Array.from({ length: 145 }, (_, i) => polar((i / 144) * TAU, R * 0.965 * (edge((i / 144) * TAU) / R))));
      const n = count([40, 96, 180, 280]);
      for (let i = 0; i < n; i++) {
        const phi = ((i + 0.5) / n) * TAU;
        out.trail.push(out0(polar(phi, edge(phi)), phi, R * 0.16 * rng.range(0.7, 1.2) * Math.sqrt(reach), { waves: 0.5 }));
      }
    } else if (kind === 'compass') {
      marks.push(oval(0, 0, R * 0.1, R * 0.1));
      for (let j = 0; j < 16; j++) {
        const phi = turn + (j * TAU) / 16;
        const [wide, slim] = [TAU / 16 * 0.44, TAU / 16 * 0.27];
        const v = (apex, half) => [polar(phi - half, R * 0.9), polar(phi, R * apex), polar(phi + half, R * 0.9)];
        const mark = [...v(0.2, wide), ...v(0.33, slim).reverse()];
        mark.push([...mark[0]]);
        marks.push(mark);
        if (level > 2) out.inner.push(v(0.265, (wide + slim) / 2));
        if (level > 3) out.inner.push(v(0.232, wide * 0.9), v(0.298, slim * 1.15));
      }
      const long = armsOut(4, 1.7, 0.26, 0.36);
      for (const a of long) {
        out.main.push(...cutAway(level > 1 ? a.lines : [a.ring], hole, gap));
        out.cells.push([a.ring, ring]);
      }
      const lines = [];
      for (let j = 0; j < 8; j++) for (let m = 1; m <= 3; m++) {
        const phi = turn + ((j + m / 4) * TAU) / 8;
        lines.push(out0(polar(phi, edge(phi)), phi, R * rng.range(0.9, 1.4) * reach, { waves: 0.9 }));
      }
      out.trail.push(...cutAway(lines, long, gap));
    } else if (kind === 'lion' || kind === 'blue') {
      if (level > 1) {
        out.inner.push(oval(0, 0, R * 0.3, R * 0.3, 64));
        for (let j = 0; j < 16; j++) out.inner.push(ray((j * TAU) / 16 + TAU / 32, 0.3, level > 2 ? 0.8 : 0.62));
      }
      if (level > 3) for (let j = 0; j < 16; j++) out.inner.push(ray((j * TAU) / 16, 0.45, 0.72));
      const per = Math.max(2, Math.round(count([5, 11, 20, 32]) * spec.strands));
      const lines = [];
      for (let j = 0; j < 8; j++) {
        const phi = (j * TAU) / 8 + Math.PI / 8;
        for (let m = 0; m < per; m++) {
          const at = phi + rng.range(-0.3, 0.3);
          lines.push(out0(polar(at, R * rng.range(0.5, 0.8)), at, R * rng.range(1.0, 2.1) * reach, { waves: 0.8 }));
        }
      }
      out.trail.push(...cutAway(lines, hole, gap));
      under(armsOut(4, 0.8, 0.4, 0.42).map((a) => a.lines));
    } else if (kind === 'barrel') {
      // Den korsformede magen, 16 kanaler og nettet ytterst
      const belly = Array.from({ length: 97 }, (_, i) => { const a = (i / 96) * TAU; return polar(a + turn, R * (0.2 + 0.12 * Math.abs(Math.cos(2 * a)) ** 1.5)); });
      marks.push(belly);
      if (level > 1) for (let j = 0; j < 16; j++) out.inner.push(ray(turn + (j * TAU) / 16, j % 4 ? 0.26 : 0.34, 0.95));
      if (level > 2) for (const r of level > 3 ? [0.62, 0.74, 0.86] : [0.74]) out.inner.push(Array.from({ length: 193 }, (_, i) => polar((i / 192) * TAU, R * (r + 0.02 * Math.sin((i / 192) * TAU * 16)))));
    }

    out.main.push(ring);
    for (const m of marks) {
      out.inner.push(m);
      out.cells.push([m]);
    }
    out.cells.push([ring, ...marks]);
    if (level > 1) for (let j = 0; j < 8; j++) {
      const phi = (kind === 'lion' || kind === 'blue' ? 0 : turn) + (j * TAU) / 8;
      out.inner.push(oval(...polar(phi, edge(phi) - R * 0.03), R * 0.014, R * 0.014, 8));
    }
  }

  // ---------------------------------------------------------------------------------------------------------------
  function gooseberry() {
    const [a, b] = [R, R * 1.22];
    const [ct, st] = [Math.cos(spec.tilt), Math.sin(spec.tilt)];
    // Munnen er oppe (s = 0), og tentaklene kommer ut på hver side nær den andre enden
    const at = (s) => [a * Math.sin(Math.PI * s) ** 0.92, b * (1 - Math.cos(Math.PI * s))];
    const put = (phi, s) => { const [r, h] = at(s); return [r * Math.sin(phi), h * ct + r * Math.cos(phi) * st]; };
    const facing = (phi, s) => {
      const [[r0, h0], [r1, h1]] = [at(s - 0.01), at(s + 0.01)];
      const l = Math.hypot(r1 - r0, h1 - h0) || 1;
      return ((h1 - h0) / l) * Math.cos(phi) * ct + ((r1 - r0) / l) * st > 0.04;
    };
    const B = { put, facing };
    const tall = Math.sqrt((b * ct) ** 2 + (a * st) ** 2);
    const ring = Array.from({ length: 121 }, (_, i) => { const t = (i / 120) * TAU; return [a * Math.sin(t), b * ct - tall * Math.cos(t)]; });
    out.domes.push({ rings: [ring] });
    const hole = [{ ring }];
    // Åtte rader med flimmerplater, fra nær munnen og nesten ned til den andre enden
    const every = gap * [2.2, 1.7, 1.05, 0.65][level - 1];
    for (let j = 0; j < 8; j++) {
      const phi = turn + (j * TAU) / 8;
      const row = meridian(phi, 0.16, 0.93, 60);
      out.main.push(...onBell(B, row));
      if (level < 2) continue;
      let left = 0;
      for (let i = 1; i < row.length; i++) {
        const [p, q] = [put(...row[i - 1]), put(...row[i])];
        left += Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (left < every || !facing(...row[i])) continue;
        left = 0;
        const half = (0.075 * a) / Math.max(0.2 * a, at(row[i][1])[0]);
        out.main.push([put(phi - half, row[i][1]), put(phi + half, row[i][1])]);
      }
    }
    // Svelget i midten, og de to lommene tentaklene trekkes inn i
    const exits = [-1, 1].map((sgn) => put((sgn * Math.PI) / 2, 0.8));
    if (level > 1) {
      const gullet = taper(Array.from({ length: 13 }, (_, i) => [0, mix(b * 0.06, b * 0.95, i / 12) * ct]), (u) => a * 0.2 * Math.sin(Math.PI * clamp(0.1 + 0.9 * u, 0, 1)) ** 0.5);
      out.inner.push(gullet);
      for (const [i, e] of exits.entries()) {
        const sgn = i ? 1 : -1;
        const path = through([[sgn * a * 0.16, b * 0.85 * ct], [sgn * a * 0.42, b * 1.05 * ct], [sgn * a * 0.66, b * 1.36 * ct], e], 8);
        out.inner.push(taper(path, (u) => a * 0.2 * Math.sin(Math.PI * clamp(0.06 + 0.9 * u, 0, 1)) ** 0.6).slice(0, -1));
      }
      if (level > 2) out.inner.push(oval(0, b * 1.93 * ct, a * 0.07, a * 0.05, 12));
    }
    // To lange tentakler med sidetråder på den ene siden
    const side = count([5, 9, 15, 24]);
    const lines = [];
    exits.forEach((e, i) => {
      const sgn = i ? 1 : -1;
      const main = strand(e, DOWN - sgn * 0.9, R * rng.range(5.2, 6.4) * reach, { waves: 0.7 });
      lines.push(main);
      for (let m = 1; m <= side; m++) {
        const from = main[Math.round((m / (side + 1)) * (main.length - 1) * 0.94 + 2)];
        lines.push(strand(from, DOWN - sgn * 0.5 + rng.range(-0.3, 0.3), R * rng.range(0.9, 1.6) * Math.sqrt(reach), { waves: 0.7, id: 40 + m + i * 60 }));
      }
    });
    out.trail.push(...cutAway(lines, hole, gap * 0.5));
    out.main.push(ring);
    out.cells.push([ring]);
  }
}
