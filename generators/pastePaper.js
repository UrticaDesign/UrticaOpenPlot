// generators/pastePaper.js
// Klisterpapir: kammer, fingre og stempler gjennom vått, farget klister, eller to ark som trekkes fra hverandre. Sporene kan
// også tegne et foto, eller leses fra et foto av klisterpapir.

import { clipPolyline } from '../core/clipper.js';
import { fillRings } from '../core/fillEngine.js';
import { longGrain } from '../core/longGrain.js';
import { cutRing, thinOut, toneLines } from '../core/marbling.js';
import { fillFields } from '../core/naturePattern.js';
import { createNoise } from '../core/noise.js';
import { ownFiller } from '../core/ownFill.js';
import { brushed, drag, PASTE_PATTERNS, pasteStrokes, press, pulledVeins, stamp, STAMPS, wetPaste } from '../core/pastePaper.js';
import { readBands } from '../core/photoBands.js';
import { chaikin, simplify } from '../core/polyline.js';
import { createRng } from '../core/prng.js';
import { ribbon } from '../core/woodDetails.js';

const tone = (p) => p.source === 'motif';
const read = (p) => p.source === 'photo';
const drawn = (p) => !read(p);
const combed = (p) => drawn(p) && p.pattern !== 'pulled';
const stamped = (p) => combed(p) && p.pattern !== 'fans' && p.stamp !== 'none';
const waved = (p) => combed(p) && p.pattern !== 'fans';

export const meta = {
  id: 'pastePaper',
  name: 'Klisterpapir',
  category: 'Natur og kultur',
  seedless: true, // «Variant av mønsteret» bestemmer i stedet
  usesImage: (p) => p.source !== 'drawn',
  readsRawImage: true,
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Bølger med kam', params: {} },
    { name: 'Rutenett med rosetter', params: { pattern: 'lattice', teeth: 6, stamp: 'rosette' } },
    { name: 'Flettverk', params: { pattern: 'basket', teeth: 9 } },
    { name: 'Vifter', params: { pattern: 'fans', teeth: 11 } },
    { name: 'Fingermaling i løkker', params: { pattern: 'loops', teeth: 3, toothMm: 8, grooveMm: 5, waveMm: 34, longMm: 48 } },
    { name: 'Avtrekk med årer', params: { pattern: 'pulled' } },
    { name: 'Eget foto av klisterpapir', params: { source: 'photo' } },
    { name: 'Eget foto i mønsteret', params: { source: 'motif', teeth: 22, toothMm: 1.2, waveMm: 10, longMm: 60 } },
  ],
  params: [
    { key: 'source', label: 'Mønsteret kommer fra', type: 'select', options: ['drawn', 'motif', 'photo'], labels: { drawn: 'Regnes ut', motif: 'Regnes ut, med flere streker der fotoet er mørkt', photo: 'Leses fra et foto av klisterpapir' }, default: 'drawn', noRandom: true },
    {
      key: 'pattern', label: 'Mønster', type: 'select', options: PASTE_PATTERNS,
      labels: { waves: 'Bølger', braid: 'Bølger som går over hverandre', zigzag: 'Sikksakk', basket: 'Flettverk: ruter på langs og på tvers', lattice: 'Skrått rutenett over kammet bunn', fans: 'Vifter: kammen dreies', loops: 'Løkker', stripes: 'Baner med kam og stempler', pulled: 'Avtrekk: to ark trekkes fra hverandre' },
      default: 'waves', showIf: drawn, help: 'Papiret strykes med farget klister, og mønsteret trekkes i det mens det er vått. Hvert strøk visker ut det som lå under.',
    },
    { key: 'teeth', label: 'Tenner på kammen', type: 'range', min: 2, max: 40, step: 1, default: 10, showIf: combed, help: 'Tre eller fire brede tenner ligner fingre.' },
    { key: 'toothMm', label: 'Avstand mellom tennene (mm)', type: 'range', min: 0.8, max: 15, step: 0.1, default: 2.4, showIf: combed },
    { key: 'waveMm', label: 'Høyde på bølgene (mm)', type: 'range', min: 0, max: 80, step: 1, default: 18, showIf: waved },
    { key: 'longMm', label: 'Lengde på bølgene (mm)', type: 'range', min: 10, max: 200, step: 1, default: 62, showIf: waved },
    { key: 'veinMm', label: 'Avstand mellom årene (mm)', type: 'range', min: 3, max: 40, step: 0.5, default: 9, showIf: (p) => drawn(p) && p.pattern === 'pulled' },
    { key: 'pasteVariation', label: 'Variant av mønsteret', type: 'range', min: 1, max: 99, step: 1, default: 1, showIf: drawn },
    { key: 'fantasy', label: 'Fra virkelighet til fantasi (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, showIf: drawn, help: 'Strøkene slynger seg fritt over arket.' },

    { type: 'heading', label: 'Sporene' },
    { key: 'grooveMm', label: 'Bredde på sporene (mm)', type: 'range', min: 0, max: 12, step: 0.1, default: 0, showIf: combed, help: '0 gir én strek for hvert spor. Brede spor får en strek på hver side.' },
    { key: 'handPct', label: 'Ujevn hånd (%)', type: 'range', min: 0, max: 100, step: 1, default: 35, showIf: combed },
    { key: 'ridgeMm', label: 'Bredde på de tykkeste årene (mm)', type: 'range', min: 0, max: 8, step: 0.1, default: 2.4, showIf: (p) => drawn(p) && p.pattern === 'pulled' },
    { key: 'pullPct', label: 'Trukket i én retning (%)', type: 'range', min: 0, max: 100, step: 1, default: 30, showIf: (p) => drawn(p) && p.pattern === 'pulled' },
    { key: 'turnDeg', label: 'Drei mønsteret (°)', type: 'range', min: -90, max: 90, step: 1, default: 0, showIf: drawn },
    { key: 'brush', label: 'Penselstrøk i bunnen', type: 'checkbox', default: false, showIf: combed, help: 'Synes bare der kammen ikke har gått.' },
    { key: 'minGapMm', label: 'Minste avstand mellom strekene (mm)', type: 'range', min: 0, max: 3, step: 0.05, default: 0.45, showIf: drawn, help: 'Der mønsteret blir trangere enn dette, tegnes ikke alle strekene, så papiret ikke slites.' },
    { key: 'palePct', label: 'Linjer i lyse deler av fotoet (%)', type: 'range', min: 0, max: 100, step: 1, default: 25, showIf: tone },

    { type: 'heading', label: 'Stempler' },
    { key: 'stamp', label: 'Stempel', type: 'select', options: STAMPS, labels: { none: 'Ingen', rosette: 'Rosett', star: 'Stjerne', leaf: 'Kvist med blader', rings: 'Ringer', heart: 'Hjerte', tile: 'Flis' }, default: 'none', showIf: (p) => combed(p) && p.pattern !== 'fans', help: 'Stemplene er tegnet for programmet, ikke av etter gamle stempler.' },
    { key: 'stampMm', label: 'Størrelse på stempelet (mm)', type: 'range', min: 5, max: 80, step: 1, default: 20, showIf: stamped },

    { type: 'heading', label: 'Lese papiret i fotoet' },
    { key: 'readAs', label: 'Tegn det som er lest, som', type: 'select', options: ['bands', 'flow'], labels: { bands: 'Grensene mellom lyst og mørkt', flow: 'Strømlinjer langs mønsteret' }, default: 'bands', showIf: read },
    { key: 'flowMm', label: 'Avstand mellom strømlinjene (mm)', type: 'range', min: 0.8, max: 12, step: 0.1, default: 2.5, showIf: (p) => read(p) && p.readAs === 'flow' },
    { key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3', '4'], labels: { 1: 'Nivå 1: bare de store formene', 2: 'Nivå 2: også mindre former', 3: 'Nivå 3: også toner mellom lyst og mørkt', 4: 'Nivå 4: alt som kan leses' }, default: '2', noRandom: true, showIf: read },
    { key: 'sensitivity', label: 'Svake linjer (alle ← → bare de tydelige)', type: 'range', flip: true, min: 0, max: 1, step: 0.01, default: 0.5, showIf: read },
    { key: 'finePx', label: 'Tykkelse på de fineste linjene (piksler)', type: 'range', min: 1, max: 6, step: 0.1, default: 2, showIf: read },
    { key: 'minLengthMm', label: 'Korteste linje (mm)', type: 'range', min: 0.5, max: 20, step: 0.1, default: 3, showIf: read },

    ...fillFields('pasteFill', { when: (p) => read(p) || (p.source === 'drawn' && (stamped(p) || (p.pattern === 'pulled' && p.ridgeMm > 0))) }),
  ],
};

const COLOURS = { main: '#1f3d5c', stamp: '#a8433a', brush: '#8a8f94', fill: '#9a8f80' };

export function generate(ctx) {
  const p = ctx.params;
  const b = ctx.boundsMm;
  const own = ownFiller(ctx);
  const seed = Math.round(p.pasteVariation) * 71;
  const [pattern, sp, deg] = [p.pasteFill, p.pasteFillSpacingMm, p.pasteFillAngleDeg];
  const fills = [];
  const fill = (rings, layer, main) => own.fill({
    to: fills, layer: p.partLayers ? layer : 0, name: p.partLayers ? 'Fyll' : main, color: p.partLayers ? COLOURS.fill : COLOURS.main, rings, pattern, spacing: sp, angle: (deg * Math.PI) / 180,
    draw: () => (pattern === 'grain' ? longGrain(rings, { spacing: sp, angle: (deg * Math.PI) / 180, noise: createNoise(seed) }) : fillRings(rings, { pattern, spacingMm: sp, angleDeg: deg, waveAmpMm: sp * 0.45, waveLenMm: sp * 4, dotSizeMm: pattern === 'circles' ? sp * 0.6 : Math.min(0.5, sp * 0.35), tileMm: sp * 5 }, createRng(seed), createNoise(seed))),
  });
  const finish = (layers) => {
    if (!p.partLayers) return [{ ...layers[0], polylines: layers.flatMap((l) => l.polylines) }, ...own.guides];
    return [...layers.filter((l, i) => i === 0 || l.polylines.length), ...own.guides];
  };

  if (read(p)) {
    const got = readBands(p, b, ctx.imageSampler, { kind: 'marbled', method: p.readAs, flowMm: p.flowMm, progress: ctx.progress });
    if (pattern !== 'none') for (const rings of got.rings) fill(rings, 3, 'Mønsteret i fotoet');
    return finish([
      { layerIndex: 0, name: 'Mønsteret i fotoet', color: COLOURS.main, polylines: got.main, photo: got.info },
      { layerIndex: 1, name: 'Svakere linjer', color: '#7a5a34', polylines: got.side },
      { layerIndex: 2, name: 'Fine detaljer', color: '#a08a6c', polylines: got.fine },
      { layerIndex: 3, name: 'Fyll', color: COLOURS.fill, polylines: fills },
    ]);
  }

  const [rng, noise] = [createRng(seed), createNoise(seed)];
  const dream = p.fantasy / 100;
  // Mønsteret dreies ved at det regnes ut på et rett ark som er stort nok, og hele flaten dreies til slutt
  const turn = (p.turnDeg * Math.PI) / 180;
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const mid = [b.x + b.w / 2, b.y + b.h / 2];
  const [w, h] = [Math.abs(b.w * c) + Math.abs(b.h * s), Math.abs(b.w * s) + Math.abs(b.h * c)];
  const bench = { x: mid[0] - w / 2, y: mid[1] - h / 2, w, h };
  const flat = ([x, y]) => [mid[0] + (x - mid[0]) * c - (y - mid[1]) * s, mid[1] + (x - mid[0]) * s + (y - mid[1]) * c];
  const lay = (list) => list.flatMap((pl) => clipPolyline(turn ? pl.map(flat) : pl, b)).filter((pl) => pl.length > 1);
  const cells = [];
  let main = [];
  let stamps = [];
  let ground = [];

  if (p.pattern === 'pulled') {
    for (const { pts, width } of pulledVeins(bench, { size: p.veinMm, pull: p.pullPct / 100, angle: Math.PI / 2, dream, rng, noise })) {
      const path = chaikin(pts, 2);
      const mm = p.ridgeMm * width;
      // De tynneste årene ville flyte sammen til én strek
      if (mm < 0.7) main.push(simplify(path, 0.03));
      else {
        const { ring } = ribbon(path, (u) => mm * (1 - 0.75 * u));
        main.push(simplify(ring, 0.03));
        cells.push([ring]);
      }
    }
    main = lay(main);
  } else {
    const n = Math.round(p.teeth);
    const W = n * p.toothMm;
    const groove = Math.min(p.grooveMm, p.toothMm * 0.92);
    const teeth = Array.from({ length: n }, (_, i) => (i + 0.5) * p.toothMm - W / 2).flatMap((o) => (groove >= 0.5 ? [o - groove / 2, o + groove / 2] : [o]));
    const { strokes, spots } = pasteStrokes(p.pattern, bench, { W, wave: p.waveMm, long: p.longMm, hand: p.handPct / 100, dream, stampMm: p.stampMm, rng, noise });
    const paste = wetPaste(bench, Math.max(0.3, Math.sqrt(w * h) / 900));
    const rest = drag(paste, strokes, teeth);
    const marks = stamped(p) ? spots.map(([x, y]) => press(paste, stamp(p.stamp, p.stampMm), x + rng.range(-1, 1) * p.handPct * 0.008, y + rng.range(-1, 1) * p.handPct * 0.008, rng.range(-1, 1) * p.handPct * 0.0012)) : [];
    main = lay(rest().map((pl) => simplify(pl, 0.02)));
    for (const m of marks) {
      const q = m();
      stamps.push(...q.lines);
      cells.push(...q.cells);
    }
    stamps = lay(stamps);
    if (p.brush) ground = lay(brushed(bench, paste, { gap: Math.max(1.2, p.toothMm * 0.7), rng, noise }));
  }

  const img = ctx.imageSampler;
  if (tone(p) && img) {
    const dark = (x, y) => img.sampleDarkness(x, y);
    main = toneLines(main, 0, 1, dark, { base: p.palePct / 100 });
  }
  [stamps, main, ground] = thinOut([stamps, main, ground], p.minGapMm, 2);
  if (p.source === 'drawn' && pattern !== 'none') for (const rings of cells) {
    const cut = rings.map((r) => cutRing(turn ? r.map(flat) : r, b)).filter(Boolean);
    if (cut.length) fill(cut, 3, 'Kamspor');
  }
  return finish([
    { layerIndex: 0, name: p.pattern === 'pulled' ? 'Årer' : 'Kamspor', color: COLOURS.main, polylines: main },
    { layerIndex: 1, name: 'Stempler', color: COLOURS.stamp, polylines: stamps },
    { layerIndex: 2, name: 'Penselstrøk i bunnen', color: COLOURS.brush, polylines: ground },
    { layerIndex: 3, name: 'Fyll', color: COLOURS.fill, polylines: fills },
  ]);
}
