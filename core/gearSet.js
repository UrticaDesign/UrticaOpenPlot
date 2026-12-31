// core/gearSet.js
// Tannhjulsett for rosetter: en ring med tenner og hjul med hull til pennen. Delene kan laserkuttes eller
// 3D-printes, og linjen regnes ut fra de samme tennene og hullene, så papiret viser det delene faktisk tegner.
// Tennene er evolventtenner: flankene ruller mot hverandre med jevn fart. Alt er i mm, med y nedover. DOM-fri.

import { TAU, DEG, gcd, spin } from './machine.js';
import { textPolylines, textWidth } from './strokeFont.js';

export const MIN_TEETH = 12;
export const MAX_TEETH = 200;
export const MAX_WHEELS = 12;
/** Et hjul må ha minst så mange færre tenner enn ringen det går inni, ellers hekter tennene seg i hverandre. */
export const MIN_DIFFERENCE = 10;
const PRESSURE = 25 * DEG; // trykkvinkel: 25° gir kraftige tenner uten underskjæring på små hjul
const TIP = 0.8; // tannhøyde utenfor delesirkelen, i moduler
const ROOT = 1; // og innenfor, så toppen går klar av bunnen
const WALL = 1.6; // minste gods mellom hull, tenner og tall
const RING_WALL = 8; // minste gods i ringen
export const DEFAULT_WHEELS = '24, 30, 36, 45, 52, 63, 72, 80';

const inv = (a) => Math.tan(a) - a;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Hjulene fra tekstfeltet: hele tall, hver størrelse én gang, minst først. */
export function parseWheels(text) {
  const read = (s) => [...new Set((String(s ?? '').match(/\d+/g) || []).map(Number).filter((n) => n >= MIN_TEETH && n <= MAX_TEETH))].slice(0, MAX_WHEELS).sort((a, b) => a - b);
  const wheels = read(text);
  return wheels.length ? wheels : read(DEFAULT_WHEELS);
}

/**
 * Omrisset av et tannhjul med z tenner om origo, uten gjentatt endepunkt. Tann 0 peker mot høyre.
 * grow flytter hele omrisset utover (mm): pluss for laserstrålen, minus for klaring. En evolvent som flyttes
 * langs normalen, er samme evolvent dreid, så flankene er nøyaktige også da.
 */
export function gearOutline(z, m, { tip = TIP, root = ROOT, grow = 0 } = {}) {
  const rp = (z * m) / 2;
  const rb = rp * Math.cos(PRESSURE);
  const half = (r) => Math.PI / (2 * z) + inv(PRESSURE) - inv(Math.acos(Math.min(1, rb / r))) + grow / rb;
  const ra = rp + tip * m + grow;
  const rf = rp - root * m + grow;
  const r0 = Math.max(rf, rb);
  const flank = Array.from({ length: 7 }, (_, i) => r0 + ((ra - r0) * i) / 6).map((r) => [r, half(r)]);
  if (rf < rb) flank.unshift([rf, half(rb)]);
  const tooth = [...flank.map(([r, a]) => [r, -a]), [ra, 0], ...flank.reverse().map(([r, a]) => [r, a]), [rf, Math.PI / z]];
  const out = [];
  for (let k = 0; k < z; k++) for (const [r, a] of tooth) out.push([r * Math.cos(a + (TAU * k) / z), r * Math.sin(a + (TAU * k) / z)]);
  return out;
}

/** Målene som henger sammen, regnet ut én gang. */
export function gearDims(p) {
  const m = p.toothMm;
  const ringIn = Math.round(p.ringIn);
  const toothed = p.ringEdge !== 'plain';
  const least = Math.ceil((ringIn * m + 2 * (RING_WALL + (TIP + ROOT) * m)) / m);
  const ringOut = toothed ? Math.max(least, Math.round(p.ringOut)) : 0;
  const inner = (ringIn * m) / 2;
  const outer = toothed ? (ringOut * m) / 2 : inner + m + Math.max(RING_WALL, p.ringWidthMm);
  return { m, ringIn, ringOut, toothed, inner, outer, wheels: parseWheels(p.wheelTeeth) };
}

/** Hullene i et hjul: en spiral fra kanten og innover, nummerert utenfra. free = fri plass i midten til tallet. */
export function wheelHoles(z, m, { holeMm, stepMm, free }) {
  const rf = (z * m) / 2 - ROOT * m;
  const start = Math.max(0, rf - WALL - holeMm / 2);
  const holes = [];
  let a = 0;
  for (let i = 0; i < 60; i++) {
    const r = start - i * stepMm;
    if (i && r < free) break;
    const clear = () => holes.every((h) => Math.hypot(h.x - r * Math.cos(a), h.y - r * Math.sin(a)) >= holeMm + WALL);
    let tries = 0;
    while (!clear() && tries++ < 720) a += DEG / 2;
    if (!clear()) break;
    holes.push({ x: r * Math.cos(a), y: r * Math.sin(a), r: holeMm / 2 });
  }
  return holes;
}

const labelSize = (z, m) => clamp((z * m) / 2 * 0.2, 3.5, 9);
/** Plassen tallet i midten av hjulet trenger, som radius. */
const labelRadius = (z, m) => Math.hypot(String(z).length * labelSize(z, m) * 0.4, labelSize(z, m) / 2) + WALL;

const holesOf = (z, p) => wheelHoles(z, p.toothMm, { holeMm: p.penHoleMm, stepMm: p.holeStepMm, free: (p.numbers ? labelRadius(z, p.toothMm) : WALL / 2) + p.penHoleMm / 2 });

/** Hvert femte hull får nummeret sitt der det er plass, så hullene er lette å telle. */
function holeNumbers(holes, z, m) {
  const size = 1.8;
  const rf = (z * m) / 2 - ROOT * m;
  const boxes = [];
  const lines = [];
  holes.forEach((h, i) => {
    if (i && (i + 1) % 5) return;
    const text = String(i + 1);
    const own = Math.hypot(textWidth(text, size), size) / 2;
    for (let k = 0; k < 24; k++) {
      const a = Math.atan2(h.y, h.x) + Math.PI + ((k % 2 ? 1 : -1) * Math.ceil(k / 2) * TAU) / 24;
      const [x, y] = [h.x + (h.r + own + 0.5) * Math.cos(a), h.y + (h.r + own + 0.5) * Math.sin(a)];
      if (Math.hypot(x, y) + own > rf - 0.5 || Math.hypot(x, y) < labelRadius(z, m) + own) continue;
      if (holes.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + own + 0.3) || boxes.some((b) => Math.hypot(b[0] - x, b[1] - y) < b[2] + own + 0.5)) continue;
      boxes.push([x, y, own]);
      lines.push(...textPolylines(text, x, y + size / 2, size, { align: 'center' }));
      break;
    }
  });
  return lines;
}

/**
 * Alle delene om hvert sitt origo. kerfMm = bredden på laserstrålen: omrissene flyttes en halv stråle ut i avfallet.
 * Hver del: { kind, teeth, outline, opening, circles, marks, label, labelAt, labelSize, r, open }.
 * r = plassen delen tar, open = radien på åpningen i ringen.
 */
export function buildParts(p, { kerfMm = 0 } = {}) {
  const d = gearDims(p);
  const { m } = d;
  const beam = kerfMm / 2;
  const slack = p.playMm / 4; // hver flanke gir fra seg en fjerdedel av klaringen
  const cutHole = (h) => ({ ...h, r: Math.max(0.1, h.r - beam) });
  // Åpningen i ringen er formet som et tannhjul der topp og bunn har byttet plass
  const opening = gearOutline(d.ringIn, m, { tip: ROOT, root: TIP, grow: slack - beam });
  const outline = d.toothed
    ? gearOutline(d.ringOut, m, { grow: beam - slack })
    : Array.from({ length: 360 }, (_, i) => spin([d.outer + beam, 0], i * DEG));
  const lo = d.inner + ROOT * m;
  const hi = d.outer - (d.toothed ? ROOT * m : 0);
  const mid = (lo + hi) / 2;
  const pin = Math.min(p.pinMm, hi - lo - 2 * WALL) / 2;
  const n = Math.round(p.pins);
  const pins = pin > 0.3 ? Array.from({ length: n }, (_, i) => spin([mid, 0], (TAU * (i + 0.5)) / n)).map(([x, y]) => ({ x, y, r: pin })) : [];
  const ringText = d.toothed ? `${d.ringIn}-${d.ringOut}` : String(d.ringIn);
  const ringSize = clamp((hi - lo) * 0.4, 3, 7);
  // Tallet står nederst på ringen, midt mellom to festehull
  const angle = n ? (TAU * Math.round(n / 4)) / n : TAU / 4;
  const at = spin([mid, 0], angle);
  const turn = angle - TAU / 4;
  const ring = {
    kind: 'ring', teeth: d.ringIn, outerTeeth: d.ringOut, outline, opening, circles: pins.map(cutHole),
    label: p.numbers ? ringText : '', labelAt: at, labelTurn: turn, labelSize: ringSize,
    r: d.outer + (d.toothed ? TIP * m : 0) + beam, open: d.inner - TIP * m - beam,
  };
  const wheels = d.wheels.map((z) => {
    const holes = holesOf(z, p);
    const size = labelSize(z, m);
    return {
      kind: 'wheel', teeth: z, outline: gearOutline(z, m, { grow: beam - slack }), opening: null, circles: holes.map(cutHole),
      label: p.numbers ? String(z) : '', labelAt: [0, 0], labelTurn: 0, labelSize: size,
      holeMarks: p.numbers ? holeNumbers(holes, z, m) : [], r: (z * m) / 2 + TIP * m + beam, open: 0,
    };
  });
  for (const part of [ring, ...wheels]) {
    const own = part.label ? textPolylines(part.label, 0, part.labelSize / 2, part.labelSize, { align: 'center' }) : [];
    part.marks = [...own.map((pl) => pl.map((q) => spin(q, part.labelTurn)).map(([x, y]) => [x + part.labelAt[0], y + part.labelAt[1]])), ...(part.holeMarks || [])];
    delete part.holeMarks;
  }
  return [ring, ...wheels];
}

/**
 * Legger delene på plater (w × h mm) med gap mm mellom. Hjulene legges i åpningen i ringen når de får plass.
 * Returnerer [{ parts: [{ part, x, y }], tooBig }]. En del som er større enn platen, får sin egen plate.
 */
export function packParts(parts, w, h, gap = 3) {
  const sheets = [];
  const step = 2;
  const fits = (sheet, r, x, y) =>
    sheet.parts.every((o) => {
      const dist = Math.hypot(o.x - x, o.y - y);
      return dist >= o.part.r + r + gap || (o.part.open && dist + r + gap <= o.part.open);
    });
  const place = (sheet, part) => {
    if (sheet.tooBig) return false;
    const e = part.r + gap;
    for (const o of sheet.parts) {
      const room = o.part.open - part.r - gap;
      if (!o.part.open || room < 0) continue;
      // Inntil kanten av åpningen først, så det blir plass til flere
      for (let q = room; q >= 0; q -= step) {
        for (let k = 0; k < 72; k++) {
          const [x, y] = [o.x + q * Math.cos((TAU * k) / 72), o.y + q * Math.sin((TAU * k) / 72)];
          if (fits(sheet, part.r, x, y)) return sheet.parts.push({ part, x, y });
        }
      }
    }
    for (let y = e; y <= h - e + 1e-9; y += step) for (let x = e; x <= w - e + 1e-9; x += step) if (fits(sheet, part.r, x, y)) return sheet.parts.push({ part, x, y });
    return false;
  };
  for (const part of [...parts].sort((a, b) => b.r - a.r)) {
    if (2 * (part.r + gap) > Math.min(w, h)) {
      sheets.push({ parts: [{ part, x: w / 2, y: h / 2 }], tooBig: true });
      continue;
    }
    if (sheets.some((s) => place(s, part))) continue;
    const fresh = { parts: [], tooBig: false };
    sheets.push(fresh);
    place(fresh, part);
  }
  return sheets;
}

/** Hvilket hjul, hvilken side av ringen og hvilket hull tegningen bruker, etter det settet faktisk har. */
export function chosenWheel(p) {
  const d = gearDims(p);
  const inside = d.wheels.filter((z) => z <= d.ringIn - MIN_DIFFERENCE);
  const outside = d.toothed && (p.side === 'outside' || !inside.length);
  const usable = outside ? d.wheels : inside;
  if (!usable.length) return null;
  const z = usable[clamp(Math.round(p.wheelNo), 1, usable.length) - 1];
  const holes = holesOf(z, p);
  return { z, outside, holes, hole: clamp(Math.round(p.holeNo), 1, holes.length), ring: outside ? d.ringOut : d.ringIn, m: d.m };
}

/** Hvor mange spisser figuren får, og hvor mange runder hjulet går før linjen lukker seg. */
export const figureOf = (ring, z) => ({ points: ring / gcd(ring, z), turns: z / gcd(ring, z) });

/** Hjulets midtpunkt og dreining når det har gått vinkelen t rundt ringen. */
export function wheelPose({ z, outside, ring, m }, t) {
  const [R, r] = [(ring * m) / 2, (z * m) / 2];
  const c = outside ? R + r : R - r;
  // Inni: en tann på hjulet står i en luke i ringen. Utenpå: en luke i hjulet står over en tann på ringen.
  return { x: c * Math.cos(t), y: c * Math.sin(t), turn: outside ? Math.PI - Math.PI / z + ((R + r) / r) * t : -((R - r) / r) * t };
}

/** Én sammenhengende, lukket linje: hullet følges til hjulet står der det begynte. */
export function gearCurve(w, hole) {
  const { turns } = figureOf(w.ring, w.z);
  const spins = (turns * (w.outside ? w.ring + w.z : w.ring - w.z)) / w.z;
  const n = Math.min(60000, Math.ceil(Math.max(turns * 120, spins * 90)));
  const h = w.holes[hole - 1];
  const line = Array.from({ length: n }, (_, i) => {
    const q = wheelPose(w, (TAU * turns * i) / n);
    const [x, y] = spin([h.x, h.y], q.turn);
    return [q.x + x, q.y + y];
  });
  return [...line, line[0]];
}

/** Listen i panelet: mål, hull og hva hvert hjul tegner. */
export function describeParts(p) {
  const d = gearDims(p);
  const tip = 2 * TIP * d.m;
  return {
    ring: { teeth: d.ringIn, outerTeeth: d.ringOut, mm: 2 * d.outer + (d.toothed ? tip : 0) },
    ringMoved: d.toothed && d.ringOut !== Math.round(p.ringOut),
    wheels: d.wheels.map((z) => ({
      teeth: z, mm: z * d.m + tip, holes: holesOf(z, p).length,
      inside: z <= d.ringIn - MIN_DIFFERENCE ? figureOf(d.ringIn, z) : null,
      outside: d.toothed ? figureOf(d.ringOut, z) : null,
    })),
  };
}
