// generators/moire.js
// Moiré og interferens (Kategori 2 #2): to til fire lag med tette mønstre, litt forskjøvet, rotert eller skalert i
// forhold til hverandre. Hvert lag kan ha sitt eget mønster og sin egen penn. Mønstrene ligger i core/moirePatterns.js.

import { clipPolyline } from '../core/clipper.js';
import { FIGURES, NO_SPACING, PATTERNS, ROOMY, patternLines } from '../core/moirePatterns.js';

const EXTRA_LAYERS = [2, 3, 4];
/** Lag 1 bruker nøklene slik de alltid har vært. Lag 2–4 har de samme med l2, l3 eller l4 foran. */
const keyOf = (n, key) => (n === 1 ? key : `l${n}${key[0].toUpperCase()}${key.slice(1)}`);

/** Feltene som hører til et mønster, for lag n. Bare de som gjelder for det valgte mønsteret, vises. */
function patternFields(n) {
  const type = keyOf(n, 'patternType');
  const used = (p) => n === 1 || p.moireLayers >= n;
  const when = (...kinds) => (p) => used(p) && kinds.includes(p[type]);
  const field = (key, label, min, max, step, def, showIf, help) => ({ key: keyOf(n, key), label, type: 'range', min, max, step, default: def, showIf, ...(help && { help }) });
  return {
    spacing: [field('lineSpacingMm', 'Linjeavstand (mm)', 0.5, 6, 0.05, 1.6, (p) => used(p) && p[type] !== 'same' && !NO_SPACING.includes(p[type]))],
    own: [
      field('spiralArms', 'Antall spiralarmer', 1, 12, 1, 1, when('spiral', 'log-spiral')),
      ...(n === 1 ? [{ key: 'spiralAlternate', label: 'Annethvert lag snurrer motsatt vei', type: 'checkbox', default: true, showIf: when('spiral', 'log-spiral') }] : []),
      field('spiralHoleMm', 'Hull i midten av spiralen (mm)', 0, 40, 0.5, 1, when('spiral', 'log-spiral')),
      field('waveAmplitudeMm', 'Bølgehøyde (mm)', 0, 15, 0.25, 4, when('wave-lines', 'zigzag', 'petals')),
      field('waveFreq', 'Bølgefrekvens', 0.01, 0.5, 0.005, 0.06, when('wave-lines', 'zigzag')),
      field('radialSpokes', 'Antall stråler', 24, 720, 1, 240, when('radial', 'swirl')),
      field('radialHoleMm', 'Hull i midten av strålene (mm)', 0, 60, 0.5, 3, when('radial', 'swirl'), 'Mange stråler som møtes, legger mye blekk på samme sted. Et større hull skåner papiret.'),
      { key: keyOf(n, 'holeRing'), label: 'Tegn en ring rundt hullet', type: 'checkbox', default: false, showIf: when('radial', 'swirl') },
      field('twistDeg', 'Vridning (°)', -80, 80, 0.5, 45, when('swirl'), 'Hvor mye strålene bøyer av. Negative tall snur retningen.'),
      field('bulgePct', 'Hvor mye kula buler ut (%)', -90, 100, 1, 90, when('bulge'), 'Negative tall gir en grop i stedet for en kule.'),
      field('bulgeRadiusMm', 'Radius på kula (mm)', 5, 200, 1, 60, when('bulge')),
      field('polySides', 'Antall hjørner', 3, 12, 1, 6, when('polys')),
      field('petalCount', 'Antall kronblader', 2, 36, 1, 8, when('petals')),
      field('firstRingMm', 'Avstand til den første kurven (mm)', 8, 60, 0.5, 20, when('fresnel', 'hyper'), 'Bestemmer hvor raskt kurvene blir tettere utover. Der de er 0,3 mm fra hverandre, stopper mønsteret.'),
      field('eyeCount', 'Antall øyne', 1, 20, 1, 9, when('eyes')),
      field('eyeSizeMm', 'Størrelse på øynene (mm)', 8, 60, 1, 22, when('eyes')),
      field('eyeVariant', 'Plassering av øynene (variant)', 1, 50, 1, 7, when('eyes'), 'To lag med samme variant og litt ulik vinkel gir den tydeligste moiréen.'),
      field('swingsX', 'Svingninger vannrett', 1, 60, 1, 23, when('lissa'), 'Bruk to tall som ligger nær hverandre, for eksempel 23 og 24.'),
      field('swingsY', 'Svingninger loddrett', 1, 60, 1, 24, when('lissa')),
      field('weaveWidthMm', 'Bredde på veven (mm)', 10, 300, 1, 160, when('lissa')),
      field('weaveHeightMm', 'Høyde på veven (mm)', 10, 420, 1, 160, when('lissa')),
      { key: keyOf(n, 'figureShape'), label: 'Figur', type: 'select', options: Object.keys(FIGURES), labels: FIGURES, default: 'circle', showIf: when('nodes', 'sun'), help: 'Mange små figurer gir mange penneløft, og plottet tar lengre tid.' },
      field('figureSizeMm', 'Størrelse på figurene (mm)', 0.4, 10, 0.1, 1.8, when('nodes', 'sun')),
      field('figureRowMm', 'Avstand mellom radene (mm)', 0.8, 12, 0.1, 3, when('nodes')),
      { key: keyOf(n, 'figureShift'), label: 'Forskyv annenhver rad', type: 'checkbox', default: false, showIf: when('nodes') },
    ],
  };
}
const PATTERN_KEYS = ['patternType', 'lineSpacingMm', ...patternFields(1).own.map((d) => d.key)];

/** Åpne mønstre får mer luft når de velges, men en større avstand som er valgt, blir stående. */
const roomyPick = (n) => Object.fromEntries(Object.entries(ROOMY).map(([type, min]) => [type, { [keyOf(n, 'lineSpacingMm')]: { min } }]));

const first = patternFields(1);

// Ferdige oppsett fra UrticaOpenMoire, med de samme navnene
const still = { offsetXMm: 0, offsetYMm: 0, angleOffsetDeg: 0 };
const START = (name, params) => ({ name, params: { ...still, ...params } });
const STARTS = [
  START('Stråler og sirkler', { patternType: 'radial', radialSpokes: 240, radialHoleMm: 12, l2PatternType: 'circles', l2LineSpacingMm: 2.5, l2OffsetXMm: 6, l2OffsetYMm: -4 }),
  START('Tre rutenett', { patternType: 'grid', lineSpacingMm: 4, moireLayers: 3, l2AngleDeg: 5, l3AngleDeg: -5 }),
  START('Kule', { patternType: 'bulge', lineSpacingMm: 3, bulgePct: 100, bulgeRadiusMm: 58, angleOffsetDeg: 0, l2AngleDeg: 90 }),
  START('Dobbel virvel', { patternType: 'swirl', radialSpokes: 90, twistDeg: 55, radialHoleMm: 16, l2Mirror: true }),
  START('Solsikke', { patternType: 'sun', lineSpacingMm: 3.2, figureSizeMm: 2, l2AngleDeg: 4 }),
  START('Øyne i tre', { patternType: 'eyes', lineSpacingMm: 2.6, l2AngleDeg: 4 }),
  START('Klassiske linjer', { patternType: 'lines', lineSpacingMm: 2.5, l2AngleDeg: 4 }),
  START('Forskjøvne sirkler', { patternType: 'circles', lineSpacingMm: 2.2, offsetXMm: 9 }),
  START('Spiral over linjer', { patternType: 'spiral', lineSpacingMm: 2.4, l2PatternType: 'lines', l2LineSpacingMm: 2.4, l2AngleDeg: 30 }),
  START('Bølger', { patternType: 'wave-lines', lineSpacingMm: 2.6, waveAmplitudeMm: 5, waveFreq: 0.155, l2PatternType: 'wave-lines', l2LineSpacingMm: 2.6, l2WaveAmplitudeMm: 5, l2WaveFreq: 0.145, l2AngleDeg: 3 }),
  START('Ringer i rutenett', { patternType: 'nodes', lineSpacingMm: 3, figureRowMm: 3, figureSizeMm: 2, l2AngleDeg: 5 }),
  START('Kryss og prikker', { patternType: 'nodes', figureShape: 'cross', lineSpacingMm: 2.6, figureRowMm: 2.6, figureSizeMm: 1.6, l2PatternType: 'nodes', l2FigureShape: 'dot', l2FigureShift: true, l2LineSpacingMm: 2.8, l2FigureRowMm: 2.4, l2FigureSizeMm: 0.9, l2AngleDeg: 2 }),
  START('Trekantstjerner', { patternType: 'tri', lineSpacingMm: 4.5, l2AngleDeg: 7 }),
  START('Dobbel bikube', { patternType: 'hex', lineSpacingMm: 5, l2AngleDeg: 6 }),
  START('Sikksakk i bevegelse', { patternType: 'zigzag', lineSpacingMm: 2.6, waveAmplitudeMm: 7, waveFreq: 0.225, l2PatternType: 'zigzag', l2LineSpacingMm: 2.6, l2WaveAmplitudeMm: 7, l2WaveFreq: 0.205 }),
  START('To kuler', { patternType: 'bulge', lineSpacingMm: 2, bulgePct: 90, bulgeRadiusMm: 50, offsetXMm: 28, offsetYMm: 28, l2AngleDeg: 5 }),
  START('Sekskanttunnel', { patternType: 'polys', polySides: 6, lineSpacingMm: 2.6, l2AngleDeg: 8 }),
  START('Blomst', { patternType: 'petals', petalCount: 8, waveAmplitudeMm: 7, lineSpacingMm: 2.6, l2AngleDeg: 12 }),
  START('Virvel i virvel', { patternType: 'swirl', radialSpokes: 110, twistDeg: 35, radialHoleMm: 18, l2PatternType: 'swirl', l2RadialSpokes: 120, l2TwistDeg: 25, l2RadialHoleMm: 18 }),
  START('Spiralgalakse', { patternType: 'spiral', spiralArms: 8, lineSpacingMm: 2.4, l2PatternType: 'spiral', l2SpiralArms: 3, l2LineSpacingMm: 2.4, offsetXMm: 4 }),
  START('Bølgeringer', { patternType: 'petals', petalCount: 18, waveAmplitudeMm: 3, lineSpacingMm: 2.8, offsetXMm: 7 }),
  START('Forskjøvet Fresnel', { patternType: 'fresnel', firstRingMm: 20, offsetXMm: 12 }),
  START('Dreide hyperbler', { patternType: 'hyper', firstRingMm: 20, l2AngleDeg: 6 }),
  START('Lissajous-vev', { patternType: 'lissa', l2AngleDeg: 5 }),
  START('Dobbel Penrose', { patternType: 'penrose', lineSpacingMm: 6, l2AngleDeg: 6 }),
];

export const meta = {
  id: 'moire',
  name: 'Moiré og interferens',
  category: 'Flyt og felter',
  starts: STARTS,
  startsShown: 6, // resten ligger under «Flere ferdige oppsett»
  params: [
    { key: 'patternType', label: 'Mønster', type: 'select', options: Object.keys(PATTERNS), labels: PATTERNS, default: 'circles', onPick: roomyPick(1) },
    ...first.own,
    ...first.spacing,
    { key: 'moireLayers', label: 'Antall lag', type: 'range', min: 2, max: 4, step: 1, default: 2 },
    ...EXTRA_LAYERS.map((n) => ({
      key: keyOf(n, 'patternType'), label: `Mønster i lag ${n}`, type: 'select', options: ['same', ...Object.keys(PATTERNS)], labels: { same: 'Som lag 1', ...PATTERNS }, default: 'same', onPick: roomyPick(n), showIf: (p) => p.moireLayers >= n,
      ...(n === 2 && { help: 'Velg et annet mønster enn i lag 1, for eksempel stråler over sirkler. Innstillingene til mønsteret ligger i gruppen for laget lenger ned.' }),
    })),
    { key: 'offsetXMm', label: 'Forskyvning x per lag (mm)', type: 'range', min: -40, max: 40, step: 0.5, default: 9 },
    { key: 'offsetYMm', label: 'Forskyvning y per lag (mm)', type: 'range', min: -40, max: 40, step: 0.5, default: 4 },
    { key: 'angleOffsetDeg', label: 'Rotasjon per lag (°)', type: 'range', min: -45, max: 45, step: 0.25, default: 3 },
    { key: 'separatePenLayers', label: 'Hvert lag på egen penn', type: 'checkbox', default: true },
    ...EXTRA_LAYERS.flatMap((n) => {
      const showIf = (p) => p.moireLayers >= n;
      const f = patternFields(n);
      return [
        { type: 'heading', fold: true, label: `Bare lag ${n}`, showIf },
        ...f.spacing,
        ...f.own,
        { key: keyOf(n, 'angleDeg'), label: 'Drei laget (°)', type: 'range', min: -90, max: 90, step: 0.5, default: 0, showIf, ...(n === 2 && { help: 'Kommer i tillegg til forskyvningen og rotasjonen per lag. Små vinkler gir store mønstre.' }) },
        { key: keyOf(n, 'offsetXMm'), label: 'Flytt laget vannrett (mm)', type: 'range', min: -60, max: 60, step: 0.5, default: 0, showIf },
        { key: keyOf(n, 'offsetYMm'), label: 'Flytt laget loddrett (mm)', type: 'range', min: -60, max: 60, step: 0.5, default: 0, showIf },
        { key: keyOf(n, 'mirror'), label: 'Speilvend laget', type: 'checkbox', default: false, showIf },
      ];
    }),
    { type: 'heading', fold: true, label: 'Midten, skalering og punkter' },
    { key: 'scaleStepRatio', label: 'Skalering per lag', type: 'range', min: 0.9, max: 1.1, step: 0.002, default: 1 },
    { key: 'centerXRatio', label: 'Senter vannrett', type: 'range', min: 0, max: 1, step: 0.01, default: 0.5 },
    { key: 'centerYRatio', label: 'Senter loddrett', type: 'range', min: 0, max: 1, step: 0.01, default: 0.5 },
    { key: 'arcStepMm', label: 'Punktavstand (mm)', type: 'range', min: 0.3, max: 3, step: 0.1, default: 1 },
  ],
  seedless: true,
  // Hele sirkler ser like ut når de dreies, så der flyttes lagene i stedet
  series: (p) => (['circles', 'fresnel'].includes(p.patternType) && ['circles', 'fresnel', 'same'].includes(p.l2PatternType ?? 'same')
    ? ['offsetXMm', [2, 4, 6, 8, 10, 12, 15, 18, 22, 26, 32, 40]]
    : ['angleOffsetDeg', [1, 2, 3, 4, 5, 6, 8, 10, 15, 20, 30, 45]]),
};

const isSpiral = (o) => o.patternType === 'spiral' || o.patternType === 'log-spiral';

export function generate({ boundsMm: b, params: p }) {
  const cx = b.x + b.w * p.centerXRatio;
  const cy = b.y + b.h * p.centerYRatio;
  const farthest = (x, y) => Math.hypot(Math.max(x - b.x, b.x + b.w - x), Math.max(y - b.y, b.y + b.h - y));
  const R = farthest(cx, cy) + 60;
  const optionsOf = (n) => Object.fromEntries(PATTERN_KEYS.map((k) => [k, p[keyOf(n, k)] ?? p[k]]));
  const layers = [];
  const L = Math.round(p.moireLayers);
  for (let i = 0; i < L; i++) {
    const n = i + 1;
    const same = n === 1 || (p[keyOf(n, 'patternType')] ?? 'same') === 'same';
    const o = optionsOf(same ? 1 : n);
    const extra = (key) => (n === 1 ? 0 : (p[keyOf(n, key)] ?? 0));
    const a = ((p.angleOffsetDeg * i + extra('angleDeg')) * Math.PI) / 180;
    const k = p.scaleStepRatio ** i;
    const ox = cx + p.offsetXMm * (i - (L - 1) / 2) + extra('offsetXMm');
    const oy = cy + p.offsetYMm * (i - (L - 1) / 2) + extra('offsetYMm');
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    // Speilvendt spiral på annethvert lag gir det sterkeste moiré-mønsteret
    const turned = same && isSpiral(o) && p.spiralAlternate !== false && i % 2 === 1;
    const flip = turned !== !!extra('mirror') ? -1 : 1;
    const place = ([x, y0]) => {
      const y = y0 * flip;
      return [ox + (x * ca - y * sa) * k, oy + (x * sa + y * ca) * k];
    };
    const near = (x, y, r) => {
      const [u, v] = place([x, y]);
      return u >= b.x - r * k && u <= b.x + b.w + r * k && v >= b.y - r * k && v <= b.y + b.h + r * k;
    };
    // Et lag som er flyttet langt, trenger et større mønster. Det vokser med hele linjeavstander, så linjene ligger likt
    const step = Math.max(0.25, o.lineSpacingMm);
    const reach = R + Math.max(0, Math.ceil((farthest(ox, oy) / k + 5 - R) / step)) * step;
    const pls = [];
    for (const pl of patternLines(o, reach, p.arcStepMm, near)) for (const q of clipPolyline(pl.map(place), b)) pls.push(q);
    layers.push({ layerIndex: p.separatePenLayers ? i : 0, name: p.separatePenLayers ? `Lag ${i + 1}` : 'Moiré', polylines: pls });
  }
  if (!p.separatePenLayers) return [{ layerIndex: 0, name: 'Moiré', polylines: layers.flatMap((l) => l.polylines) }];
  return layers;
}
