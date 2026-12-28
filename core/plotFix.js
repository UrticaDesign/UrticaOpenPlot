// core/plotFix.js
// Rettelsene i «Kontroll før nedlasting». De er vanlige innstillinger og er av til brukeren trykker på knappen
// i kontrollen, så ingen streker forsvinner av seg selv. DOM-fri.

import { clipPolyline } from './clipper.js';
import { cleanWidth } from './penInfo.js';
import { lengthOf, limitCoats, thinStrokes } from './crowding.js';

/** Korteste strek som gir mer enn en prikk (mm). */
export const SPECK_MM = 0.3;
export const HACK_MM = 0.5; // så korte biter mellom skarpe knekk gjør at pennen hakker på stedet
const HACK_TURN = Math.cos((100 * Math.PI) / 180); // knekk på mer enn 100 grader
/** Så mange lag blekk oppå hverandre merkes på papiret. */
export const COATS = 3;

/** Rettelsene, og verdien som betyr av. */
export const FIX_OFF = { fixSpecks: false, fixHacks: false, fixThin: false, fixWorn: false, fixClip: 'none' };
export const FIX_KEYS = Object.keys(FIX_OFF);
export const fixesOn = (g) => FIX_KEYS.filter((k) => g[k] && g[k] !== FIX_OFF[k]);

/** Er streken for kort til å bli annet enn en prikk? Små lukkede ringer er prikker med vilje. */
export function isSpeck(pl) {
  let len = 0;
  for (let i = 1; i < pl.length; i++) {
    len += Math.hypot(pl[i][0] - pl[i - 1][0], pl[i][1] - pl[i - 1][1]);
    if (len >= SPECK_MM) return false;
  }
  return !(pl.length >= 4 && Math.hypot(pl[0][0] - pl.at(-1)[0], pl[0][1] - pl.at(-1)[1]) < 0.05);
}

/** Skarp knekk mellom to korte biter i punkt i? */
export function isHack(pl, i) {
  if (i < 1 || i + 1 >= pl.length) return false;
  const [ax, ay, bx, by] = [pl[i][0] - pl[i - 1][0], pl[i][1] - pl[i - 1][1], pl[i + 1][0] - pl[i][0], pl[i + 1][1] - pl[i][1]];
  const [d, e] = [Math.hypot(ax, ay), Math.hypot(bx, by)];
  return d > 1e-9 && e > 1e-9 && d < HACK_MM && e < HACK_MM && ax * bx + ay * by < HACK_TURN * d * e;
}

/** Tar bort knekkene der pennen går fram og tilbake på stedet. En enkelt skarp spiss får stå. */
function calm(pl) {
  let line = pl;
  for (let round = 0; round < 8; round++) {
    const sharp = line.map((_, i) => isHack(line, i));
    const next = line.filter((_, i) => !(sharp[i] && (sharp[i - 1] || sharp[i + 1])));
    if (next.length === line.length) break;
    line = next;
  }
  return line;
}

/**
 * Bruker rettelsene som er slått på, etter at linjene er satt sammen og før pennen går flere ganger over dem.
 * done får hvor mye som ble rettet: antall streker, steder og millimeter.
 */
export function applyPlotFixes(layers, g, paper, done = {}, passes = 1) {
  if (!g.fixSpecks && !g.fixHacks && !g.fixThin && !g.fixWorn) return layers;
  const widthAt = (l) => Math.max(0.05, cleanWidth(g.penWidths?.[l.layerIndex]) ?? g.penWidthMm ?? 0.4);
  const cell = Math.max(1, g.penWidthMm ?? 0.4);
  const [cols, rows] = [Math.ceil(paper.widthMm / cell), Math.ceil(paper.heightMm / cell)];
  const ink = { cell, cols, rows, coats: new Float32Array(cols * rows) };
  // Lagene med minst strek først: der ligger som oftest detaljene, og det er flatene som skal gi seg
  const inkOf = (l) => l.polylines.reduce((s, pl) => s + lengthOf(pl), 0);
  const order = g.fixWorn ? layers.map((l, i) => [i, inkOf(l)]).sort((a, b) => a[1] - b[1]).map(([i]) => i) : layers.map((_, i) => i);
  const out = [];
  for (const i of order) out[i] = fix(layers[i]);
  return out;

  function fix(l) {
    if (l.screenOnly) return l;
    let pls = l.polylines;
    if (g.fixHacks) {
      const before = pls;
      pls = pls.map(calm).filter((pl) => pl.length > 1);
      done.fixHacks = (done.fixHacks || 0) + before.reduce((n, pl) => n + pl.length, 0) - pls.reduce((n, pl) => n + pl.length, 0);
    }
    if (g.fixSpecks) {
      const before = pls.length;
      pls = pls.filter((pl) => !isSpeck(pl));
      done.fixSpecks = (done.fixSpecks || 0) + before - pls.length;
    }
    // Én lang linje skal ikke deles opp
    if (g.fixThin && !l.oneLine && !l.keepRetrace) {
      const r = thinStrokes(pls, widthAt(l));
      pls = r.polylines;
      done.fixThin = (done.fixThin || 0) + r.removedMm;
    }
    if (g.fixWorn) {
      const r = limitCoats(pls, widthAt(l), ink, Math.max(1, (COATS - 0.4) / passes));
      pls = r.polylines;
      done.fixWorn = (done.fixWorn || 0) + r.removedMm;
    }
    return pls === l.polylines ? l : { ...l, polylines: pls };
  }
}

/** Klipper alt ved kanten av arket eller ved margen. Kommer aller sist, så også prøvestrek og sløyfer er med. */
export function applyFixClip(layers, g, paper) {
  if (g.fixClip !== 'sheet' && g.fixClip !== 'margin') return layers;
  const b = g.fixClip === 'margin' ? paper.boundsMm : { x: 0, y: 0, w: paper.widthMm, h: paper.heightMm };
  const off = ([x, y]) => x < b.x || y < b.y || x > b.x + b.w || y > b.y + b.h;
  return layers.map((l) => (l.screenOnly || !l.polylines.some((pl) => pl.some(off)) ? l : { ...l, polylines: l.polylines.flatMap((pl) => (pl.some(off) ? clipPolyline(pl, b) : [pl])) }));
}
