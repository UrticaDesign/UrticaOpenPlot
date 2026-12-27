// generators/wordPattern.js
// Ordsky og ordmønstre: egne ord pakket i en sky eller en form, eller skrevet i linjer, bølger, spiraler, ringer og
// kanter. Skriftene er de samme som i «Tekst og rammer», også egen håndskrift og skrift fra fil.

import { insetRings } from '../core/fillEngine.js';
import { FONT_STYLES, FONT_STYLE_LABELS } from '../core/strokeFont.js';
import { SHAPE_LABELS, shapeRings, shapeTester } from '../core/shapes.js';
import { occupancy, packWords, parseWords, samplesOf, wordsAlong } from '../core/wordPack.js';
import { createRng } from '../core/prng.js';
import { fontEngine } from './textFrame.js';

const TAU = Math.PI * 2;
const FORMS = ['sheet', 'circle', 'ellipse', 'roundedRect', 'heart', 'star', 'cloud', 'tree', 'leaf', 'drop', 'flower', 'egg', 'house', 'crescent', 'shield', 'speech', 'blob'];
const run = (p) => p.pattern !== 'cloud';
const cloud = (p) => p.pattern === 'cloud';
const rounds = (p) => ['spiral', 'rings', 'border'].includes(p.pattern);

export const meta = {
  id: 'wordPattern',
  name: 'Ordsky og ordmønstre',
  category: 'Mønster og ornament',
  seedless: true, // «Variant av mønsteret» bestemmer i stedet
  usesFont: true,
  shapeAware: true,
  series: () => ['pattern', ['cloud', 'spiral', 'waves', 'lines', 'rings', 'border']],
  starts: [
    { name: 'Ordsky', params: {} },
    { name: 'Hjerte av ord', params: { shape: 'heart', repeat: 300, maxMm: 22, minMm: 3 } },
    { name: 'Tekst i spiral', params: { pattern: 'spiral', shape: 'circle', sizeMm: 5 } },
    { name: 'Bølger av ord', params: { pattern: 'waves', sizeMm: 5.5 } },
    { name: 'Tre fylt med små ord', params: { pattern: 'lines', shape: 'tree', sizeMm: 3.5, outline: true } },
    { name: 'Ramme av ord', params: { pattern: 'border', roundsMax: 3, sizeMm: 5 } },
    { name: 'Loddrett og vannrett', params: { angles: 'cross', turnedPct: 50, repeat: 300, minMm: 3 } },
  ],
  params: [
    { key: 'words', noRandom: true, label: 'Ordene dine', type: 'text', default: 'hav 10, fjord 8, fjell 8, skog 7, måke 6, tang, skjell, vind 6, bølge 5, stein, øy 5, lyng, bjørk, elv 4, regn, snø 4, nordlys 5, sild, torsk, furu, mose, gress, sol 6, måne, stjerne, strand 4, molte, blåbær, ørn, rev', speech: true, drafts: true, help: 'Skill ordene med komma eller linjeskift. Et tall etter ordet gjør det større: «hav 10». Et helt dikt kan også limes inn. Da teller hvert ord for seg, og ordene som gjentas, blir størst.' },
    { key: 'pattern', label: 'Mønster', type: 'select', options: ['cloud', 'lines', 'waves', 'spiral', 'rings', 'border'], labels: { cloud: 'Ordsky', lines: 'Linjer som fyller flaten', waves: 'Bølger', spiral: 'Spiral', rings: 'Ringer', border: 'Langs kanten av formen' }, default: 'cloud' },
    { key: 'shape', label: 'Ordene fyller', type: 'select', options: FORMS, labels: { ...Object.fromEntries(FORMS.slice(1).map((k) => [k, SHAPE_LABELS[k]])), sheet: 'Hele tegneområdet' }, default: 'sheet', help: 'Er «Form» i panelet brukt, følger ordene den i stedet. Der kan du også laste opp din egen form.' },
    { key: 'stretch', label: 'Strekk formen til hele tegneområdet', type: 'checkbox', default: false, showIf: (p) => p.shape !== 'sheet' && p.shape !== 'ellipse' },
    { key: 'side', label: 'Ordene står', type: 'select', options: ['inside', 'outside'], labels: { inside: 'Inne i formen', outside: 'Rundt formen, som blir tom' }, default: 'inside', showIf: (p) => p.shape !== 'sheet' && p.pattern !== 'border' },
    { key: 'fontStyle', label: 'Skrift', type: 'select', options: [...FONT_STYLES, 'uploaded', 'hand'], labels: { ...FONT_STYLE_LABELS, uploaded: 'Skrift fra fil (TTF, OTF, WOFF)', hand: 'Egen håndskrift' }, default: 'simplex' },

    { type: 'heading', label: 'Ordsky', showIf: cloud },
    { key: 'maxMm', label: 'Største ord (mm høyt)', type: 'range', min: 4, max: 80, step: 0.5, default: 30, showIf: cloud },
    { key: 'minMm', label: 'Minste ord (mm høyt)', type: 'range', min: 1.5, max: 20, step: 0.1, default: 4, showIf: cloud },
    { key: 'contrastPct', label: 'Forskjell på store og små ord (%)', type: 'range', min: 20, max: 300, step: 5, default: 110, showIf: cloud },
    { key: 'sizeBy', label: 'Størrelsen følger', type: 'select', options: ['auto', 'order', 'same'], labels: { auto: 'Tallene, eller hvor ofte ordet er med', order: 'Rekkefølgen: det første ordet er størst', same: 'Alle ord like store' }, default: 'auto', showIf: cloud },
    { key: 'angles', label: 'Retning på ordene', type: 'select', options: ['level', 'cross', 'tilt', 'free'], labels: { level: 'Bare vannrett', cross: 'Vannrett og loddrett', tilt: 'Litt på skrå', free: 'Alle veier' }, default: 'cross', showIf: cloud },
    { key: 'turnedPct', label: 'Hvor mange ord som snus (%)', type: 'range', min: 0, max: 100, step: 5, default: 30, showIf: (p) => cloud(p) && p.angles !== 'level' },
    { key: 'airMm', label: 'Luft mellom ordene (mm)', type: 'range', min: 0.4, max: 10, step: 0.1, default: 1.4, showIf: cloud },
    { key: 'repeat', label: 'Små ord i tomrommene (antall)', type: 'range', min: 0, max: 600, step: 10, default: 220, showIf: cloud },

    { type: 'heading', label: 'Linjer med ord', showIf: run },
    { key: 'sizeMm', label: 'Tekststørrelse (mm)', type: 'range', min: 1.5, max: 40, step: 0.1, default: 5, showIf: run },
    { key: 'lineSpacing', label: 'Linjeavstand', type: 'range', min: 1.1, max: 4, step: 0.05, default: 1.7, showIf: run },
    { key: 'wordGap', label: 'Mellomrom mellom ordene (× tekststørrelsen)', type: 'range', min: 0.2, max: 5, step: 0.05, default: 0.8, showIf: run },
    { key: 'order', label: 'Rekkefølge', type: 'select', options: ['text', 'random'], labels: { text: 'Slik teksten er skrevet', random: 'Tilfeldig' }, default: 'text', showIf: run },
    { key: 'angleDeg', label: 'Vinkel på linjene (°)', type: 'range', min: -90, max: 90, step: 1, default: 0, showIf: (p) => ['lines', 'waves'].includes(p.pattern) },
    { key: 'waveMm', label: 'Høyde på bølgene (mm)', type: 'range', min: 1, max: 50, step: 0.5, default: 9, showIf: { pattern: 'waves' } },
    { key: 'waveLengthMm', label: 'Lengde på bølgene (mm)', type: 'range', min: 20, max: 400, step: 5, default: 95, showIf: { pattern: 'waves' } },
    { key: 'roundsMax', label: 'Antall runder (0 = til det er fullt)', type: 'range', min: 0, max: 40, step: 1, default: 0, showIf: rounds },

    { type: 'heading', label: 'Uttrykk' },
    { key: 'wordVariation', label: 'Variant av mønsteret', type: 'range', min: 1, max: 99, step: 1, default: 1 },
    { key: 'letterSpacingMm', label: 'Bokstavavstand (mm)', type: 'range', min: -1, max: 10, step: 0.1, default: 0.2 },
    { key: 'caseMode', label: 'Store og små bokstaver', type: 'select', options: ['typed', 'upper', 'lower'], labels: { typed: 'Slik de er skrevet', upper: 'BARE STORE', lower: 'bare små' }, default: 'typed' },
    { key: 'skipCommon', label: 'Ta bort småord som «og», «i» og «det»', type: 'checkbox', default: true, showIf: cloud },
    { key: 'boldPasses', label: 'Fetere store ord (ekstra strøk)', type: 'range', min: 0, max: 4, step: 1, default: 1, showIf: cloud },
    { key: 'boldMm', label: 'Avstand mellom strøkene (mm)', type: 'range', min: 0.1, max: 1, step: 0.05, default: 0.3, showIf: (p) => cloud(p) && p.boldPasses > 0 },
    { key: 'handPct', label: 'Ujevn hånd (%)', type: 'range', min: 0, max: 100, step: 1, default: 0 },
    { key: 'outline', label: 'Tegn kanten av formen', type: 'checkbox', default: false, showIf: (p) => p.shape !== 'sheet' },
    { key: 'layerMode', label: 'Lag', type: 'select', options: ['single', 'size'], labels: { single: 'Alle ordene i ett lag', size: 'Store, middels og små ord hver for seg' }, default: 'size', showIf: cloud },
  ],
};

export function generate({ boundsMm: b, params: p, fontData, noise, shapeWall, progress = () => {} }) {
  const rng = createRng(1000 + Math.round(p.wordVariation || 1) * 77);
  const eng = fontEngine({ ...p, keepCase: true, align: 'left', connectLetters: false }, fontData);
  const cased = (w) => (p.caseMode === 'upper' ? w.toUpperCase() : p.caseMode === 'lower' ? w.toLowerCase() : w);

  // Området ordene skal stå i: «Form» i panelet, formen valgt her, eller hele tegneområdet
  const own = p.shape && p.shape !== 'sheet' ? shapeRings({ shapeType: p.shape, shapeSizePct: 100, shapeStretch: !!p.stretch, shapePoints: 5, shapeInnerRatio: 0.45, shapeCornerRadiusMm: 12 }, b, 7) : null;
  const rings = own ?? shapeWall?.rings ?? null;
  const test = own ? shapeTester(own) : shapeWall?.inside ?? null;
  const outside = own ? p.side === 'outside' && p.pattern !== 'border' : shapeWall?.mode === 'outside';
  const inside = (x, y) => x >= b.x && y >= b.y && x <= b.x + b.w && y <= b.y + b.h && (!test || test(x, y) !== outside);
  const layers = [];
  const add = (layerIndex, name, polylines) => polylines.length && layers.push({ layerIndex, name, polylines });

  // Ujevn hånd: strekene skjelver litt, og hele ordet kan løfte seg fra linjen
  const shake = (p.handPct || 0) / 100;
  let nth = 0;
  const byHand = (lines, size) => {
    if (!shake) return lines;
    const k = nth++ * 7.3;
    const lift = shake * size * 0.09 * noise.simplex2(k, 3);
    return lines.map((pl) => pl.map(([x, y]) => [x + shake * size * 0.045 * noise.simplex2(x / size + k, y / size), y + lift + shake * size * 0.045 * noise.simplex2(x / size, y / size + k + 40)]));
  };

  if (p.pattern === 'cloud') {
    const words = parseWords(p.words, { skipCommon: p.skipCommon, sizeBy: p.sizeBy });
    const angles = { level: [0], cross: [0, -Math.PI / 2], tilt: [0, -0.21, 0.21, -0.35, 0.12], free: [0, ...Array.from({ length: 11 }, (_, i) => (i + 1) * (TAU / 24) - TAU / 4)] }[p.angles] ?? [0];
    const minMm = Math.min(p.minMm, p.maxMm);
    const { placed } = packWords(words, {
      b, inside, maxMm: p.maxMm, minMm, contrast: p.contrastPct / 100, air: p.airMm, angles, turnedShare: p.turnedPct / 100, repeat: Math.round(p.repeat), rng, progress,
      draw: (w, size) => eng.lines(cased(w), 0, 0, size).all,
    });
    const groups = [[], [], []];
    const top = Math.max(minMm, ...placed.map((q) => q.size));
    for (const q of placed) {
      const t = (q.size - minMm) / Math.max(1e-6, top - minMm);
      const g = t > 0.45 ? 0 : t > 0.12 ? 1 : 2;
      const lines = byHand(q.lines, q.size);
      groups[g].push(...lines);
      // Bare ord som er store nok for det, får flere strøk
      const passes = q.size > 6 * p.boldMm * (p.boldPasses + 1) ? Math.round(p.boldPasses * (g === 0 ? 1 : g === 1 ? 0.5 : 0)) : 0;
      for (let k = 1; k <= passes; k++) {
        const [dx, dy] = [p.boldMm * k * Math.cos(q.angle), p.boldMm * k * Math.sin(q.angle)];
        groups[g].push(...lines.map((pl) => pl.map(([x, y]) => [x + dx, y + dy])));
      }
    }
    if (p.layerMode === 'size') ['Store ord', 'Middels ord', 'Små ord'].forEach((name, i) => add(i, name, groups[i]));
    else add(0, 'Ord', groups.flat());
  } else {
    const size = p.sizeMm;
    const list = String(p.words ?? '').split(/[,;\s]+/).filter((w) => w && !/^\d+$/.test(w)).map(cased);
    if (!list.length) return [];
    // Ordene som venter på tur, om igjen fra begynnelsen når listen er brukt opp
    let n = 0;
    const waiting = [];
    const peek = (i) => {
      while (waiting.length <= i) waiting.push(p.order === 'random' ? rng.pick(list) : list[n++ % list.length]);
      return waiting[i];
    };
    const queue = { peek, take: (i) => (peek(i), waiting.splice(i, 1)[0]) };
    const memo = new Map();
    const letters = (word) => {
      if (!memo.has(word)) {
        const chars = [...word];
        memo.set(word, chars.map((ch, i) => {
          const w = eng.width(ch, size);
          return { x: eng.width(chars.slice(0, i + 1).join(''), size) - w, w, lines: eng.lines(ch, 0, 0, size).all };
        }));
      }
      return memo.get(word);
    };
    const cell = Math.max(0.3, Math.min(0.8, size / 8));
    const room = occupancy(b, cell, inside);
    const lead = size * p.lineSpacing;
    const words = [];
    const lay = (path, closed = false) => {
      const found = wordsAlong(path, {
        size, gap: size * p.wordGap, width: (w) => eng.width(w, size), letters, queue, closed, free: room.free,
        take: (lines) => samplesOf(lines, cell * 1.3).every(([x, y]) => room.free(x, y)),
      });
      // Først når hele linjen er lagt, er plassen opptatt for de neste
      for (const q of found) {
        room.take(samplesOf(q.lines, cell * 1.3), Math.min(size * 0.22, lead - size));
        words.push(...byHand(q.lines, size));
      }
    };
    const [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2];
    const limit = p.roundsMax > 0 ? Math.round(p.roundsMax) : Infinity;
    if (p.pattern === 'lines' || p.pattern === 'waves') {
      const a = (p.angleDeg * Math.PI) / 180;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const reach = Math.hypot(b.w, b.h) / 2;
      const high = p.pattern === 'waves' ? p.waveMm / 2 : 0;
      const phase = rng.range(0, TAU);
      // Vannrette linjer begynner ved margen, så venstre kant blir rett
      const from = p.angleDeg === 0 ? -b.w / 2 : -reach;
      const half = p.angleDeg === 0 ? b.h / 2 : reach;
      const rows = Math.floor((2 * half - size) / lead) + 1;
      for (let i = p.angleDeg === 0 && !high ? 0 : -Math.ceil(high / lead); i < rows + Math.ceil(high / lead); i++) {
        const v = -half + size + i * lead;
        const steps = high ? 240 : 1;
        lay(Array.from({ length: steps + 1 }, (_, k) => {
          const u = from + ((-2 * from) * k) / steps;
          const w = v + high * Math.sin((u / p.waveLengthMm) * TAU + phase);
          return [cx + u * c - w * s, cy + u * s + w * c];
        }));
        progress(i / rows);
      }
    } else if (p.pattern === 'spiral') {
      const reach = Math.hypot(b.w, b.h) / 2;
      const turns = Math.min(limit, reach / lead);
      const r0 = size * 1.1;
      const count = Math.ceil(turns * 90);
      lay(Array.from({ length: count + 1 }, (_, i) => {
        const t = (i / count) * turns;
        const r = r0 + lead * t;
        return [cx + r * Math.sin(t * TAU), cy - r * Math.cos(t * TAU)];
      }));
    } else if (p.pattern === 'rings') {
      for (let k = 0, r = size * 1.3; k < limit && r < Math.hypot(b.w, b.h) / 2; k++, r += lead) {
        const a0 = rng.range(0, TAU);
        lay(Array.from({ length: 181 }, (_, i) => [cx + r * Math.sin(a0 + (i / 180) * TAU), cy - r * Math.cos(a0 + (i / 180) * TAU)]), true);
      }
    } else {
      // Langs kanten: grunnlinjen ligger innenfor kanten, og bokstavene har toppen ut mot den
      const edge = (rings ?? [[[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]]]).map((r) => {
        const area = r.reduce((sum, [x, y], i) => sum + x * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * y, 0);
        return area < 0 ? [...r].reverse() : r;
      });
      for (let k = 0; k < Math.min(limit, 60); k++) {
        const lines = insetRings(edge, size * 1.15 + k * lead);
        if (!lines.length) break;
        for (const r of lines) lay([...r, r[0]], true);
      }
    }
    add(0, 'Ord', words);
  }
  if (p.outline && own) add(p.pattern === 'cloud' && p.layerMode === 'size' ? 3 : 1, 'Kant', own.map((r) => [...r, r[0]]));
  progress(1);
  return layers;
}
