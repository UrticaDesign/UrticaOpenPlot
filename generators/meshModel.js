// generators/meshModel.js
// 3D-modell: innebygde legemer (platonske og arkimediske, geodetisk kule, Menger-svamp, edelsten …)
// eller en opplastet STL/OBJ (fra 3D-printing), tegnet med skjulte linjer fjernet. Tre uttrykk som kan
// kombineres: kanter (knekk og silhuett), skyggeskravering som følger flatene, og snitt som lagene i en
// 3D-printer. Bro mellom 3D-printing og penplotter.

import { builtinModel, meshFromTriangles, renderMesh, MODEL_IDS, MODEL_LABELS } from '../core/mesh3d.js';

const STROKE_NAMES = {
  hand: 'Tegnet for hånd (ekte pennestrøk)', calm: 'Lange, rolige strøk', tremble: 'Skjelvende linjer', open: 'Åpne, lange strøk',
  rough: 'Grove, løse strøk', press: 'Grove strøk med mer trykk', short: 'Korte strøk', ragged: 'Korte, ujevne strøk',
  cross: 'Kryssede strøk', patches: 'Flekker i flere retninger', zigzag: 'For hånd, uten å løfte pennen så ofte', dots: 'Prikker',
};
const STROKES = Object.keys(STROKE_NAMES);
const LINES = STROKES.filter((k) => k !== 'dots');
const byHand = { hatchOn: true, hatchStyle: '!ruled' };
const mixed = { ...byHand, hatchMix: ['dark', 'over', 'faces'] };

export const meta = {
  id: 'meshModel',
  name: '3D-modell (STL og legemer)',
  category: '3D og romlig',
  seedless: true,
  usesModel: true,
  params: [
    { key: 'source', label: 'Modell', type: 'select', options: ['builtin', 'upload'], labels: { builtin: 'Innebygd legeme', upload: 'Opplastet STL eller OBJ' }, default: 'builtin', noRandom: true, help: 'Last opp en STL fra 3D-printing (Tinkercad, Printables) i seksjonen «3D-modell» i panelet.' },
    { key: 'model', label: 'Legeme', type: 'select', options: MODEL_IDS, labels: MODEL_LABELS, default: 'truncatedIcosahedron', showIf: { source: 'builtin' } },
    { key: 'detail', label: 'Detalj (fin ← → grov; geodetisk kule, Menger, edelsten)', type: 'range', flip: true, min: 1, max: 4, step: 1, default: 2, showIf: { source: 'builtin', model: ['geodesic', 'menger', 'roundedCube', 'gem'] } },
    { key: 'yawDeg', label: 'Dreiing (°)', type: 'range', min: -180, max: 180, step: 1, default: 30 },
    { key: 'elevationDeg', label: 'Kamerahøyde (°)', type: 'range', min: -90, max: 90, step: 1, default: 25 },
    { key: 'rollDeg', label: 'Rull (°)', type: 'range', min: -180, max: 180, step: 1, default: 0 },
    { key: 'perspective', label: 'Perspektiv (0 = ortografisk)', type: 'range', min: 0, max: 1, step: 0.01, default: 0.25 },
    { key: 'sizePct', label: 'Størrelse på arket (%)', type: 'range', min: 20, max: 100, step: 1, default: 94 },
    { type: 'heading', label: 'Kanter' },
    { key: 'edges', label: 'Kanter', type: 'select', options: ['feature', 'silhouette', 'all', 'none'], labels: { feature: 'Knekk og omriss', silhouette: 'Bare omriss', all: 'Alle trekanter (trådmodell)', none: 'Ingen' }, default: 'feature' },
    { key: 'featureDeg', label: 'Knekk fra vinkel (°)', type: 'range', min: 1, max: 90, step: 1, default: 25, showIf: { edges: 'feature' }, help: 'Lav verdi viser flere kanter. Høy verdi viser bare skarpe knekk.' },
    { type: 'heading', label: 'Skygge' },
    { key: 'hatchOn', label: 'Skyggeskravering', type: 'checkbox', default: true },
    { key: 'hatchStyle', label: 'Strøkene', type: 'select', pictures: true, options: [...STROKES, 'ruled'], labels: { ...STROKE_NAMES, ruled: 'Med linjal (rette linjer)' }, default: 'hand', showIf: { hatchOn: true }, help: 'Strøkene er sporet fra skraveringen i to tegnebøker fra 1900 og 1903. Hver flate får sin egen retning, og ingen strøk går utenfor flaten.' },
    { key: 'hatchSpacingMm', label: 'Linjeavstand (tett ← → åpen; mm)', type: 'range', min: 0.3, max: 4, step: 0.05, default: 1.2, showIf: { hatchOn: true } },
    { key: 'hatchLevels', label: 'Antall tonetrinn (kryss)', type: 'range', min: 1, max: 5, step: 1, default: 3, showIf: { hatchOn: true } },
    { key: 'hatchVariant', label: 'Variant av strøkene', type: 'range', min: 1, max: 40, step: 1, default: 1, showIf: byHand, help: 'Samme skygge med andre strøk, som om hånden tegnet den en gang til.' },
    { type: 'heading', fold: true, label: 'Endre strøkene', showIf: { hatchOn: true } },
    { key: 'hatchAngleDeg', label: 'Vinkel på skraveringen (°)', type: 'range', min: 0, max: 180, step: 1, default: 45, showIf: { hatchOn: true, hatchStyle: '!dots' } },
    { key: 'hatchLengthPct', label: 'Lengde på strøkene (korte ← → lange; %)', type: 'range', min: 40, max: 250, step: 5, default: 100, showIf: { hatchOn: true, hatchStyle: LINES } },
    { key: 'hatchUneven', label: 'Ujevn hånd (0 = jevn, 1 = som på originalen)', type: 'range', min: 0, max: 2, step: 0.1, default: 1, showIf: byHand },
    { key: 'hatchTwicePct', label: 'Trykk: strøk som tegnes to ganger (%)', type: 'range', min: 0, max: 100, step: 5, default: 0, showIf: { hatchOn: true, hatchStyle: LINES } },
    { type: 'heading', fold: true, label: 'Kombiner med et slag til', showIf: byHand },
    { key: 'hatchMix', label: 'Hvor det andre slaget tegnes', type: 'select', options: ['none', 'dark', 'over', 'faces'], labels: { none: 'Bare ett slag strøk', dark: 'I det mørke, og det første i det lyse', over: 'Oppå det første', faces: 'På annenhver flate' }, default: 'none', showIf: byHand, help: 'Det andre slaget får sitt eget lag, så det kan tegnes med en annen penn. En kule har bare én flate.' },
    { key: 'hatch2Style', label: 'Det andre slaget', type: 'select', pictures: true, options: STROKES, labels: STROKE_NAMES, default: 'cross', showIf: mixed },
    { key: 'hatchMixAt', label: 'Hvor mørkt det er der de møtes', type: 'range', min: 0.2, max: 0.9, step: 0.05, default: 0.6, showIf: { ...mixed, hatchMix: 'dark' }, help: 'Lav verdi gir mer av det andre slaget.' },
    { key: 'hatch2SpacingMm', label: 'Linjeavstand i det andre slaget (tett ← → åpen; mm)', type: 'range', min: 0.3, max: 4, step: 0.05, default: 1.2, showIf: mixed },
    { key: 'hatch2AngleDeg', label: 'Vinkel på det andre slaget (°)', type: 'range', min: 0, max: 180, step: 1, default: 110, showIf: { ...mixed, hatch2Style: LINES } },
    { key: 'hatch2LengthPct', label: 'Lengde på strøkene i det andre slaget (korte ← → lange; %)', type: 'range', min: 40, max: 250, step: 5, default: 100, showIf: { ...mixed, hatch2Style: LINES } },
    { key: 'hatch2Uneven', label: 'Ujevn hånd i det andre slaget (0 = jevn, 1 = som på originalen)', type: 'range', min: 0, max: 2, step: 0.1, default: 1, showIf: mixed },
    { key: 'hatch2TwicePct', label: 'Trykk i det andre slaget: strøk som tegnes to ganger (%)', type: 'range', min: 0, max: 100, step: 5, default: 0, showIf: { ...mixed, hatch2Style: LINES } },
    { type: 'heading', fold: true, label: 'Lyset', showIf: { hatchOn: true } },
    { key: 'lightYawDeg', label: 'Lyset fra siden (°)', type: 'range', min: -180, max: 180, step: 1, default: -45, showIf: { hatchOn: true } },
    { key: 'lightElevDeg', label: 'Lyset ovenfra (°)', type: 'range', min: -80, max: 80, step: 1, default: 35, showIf: { hatchOn: true } },
    { key: 'smoothShade', label: 'Myk skygge på runde flater', type: 'checkbox', default: true, showIf: { hatchOn: true }, help: 'Skyggen glir jevnt over runde flater, men skarpe knekk beholdes.' },
    { key: 'ambient', label: 'Grunnlys', type: 'range', min: 0, max: 0.8, step: 0.01, default: 0.15, showIf: { hatchOn: true } },
    { type: 'heading', label: 'Snitt (som lag i 3D-printer)' },
    { key: 'slices', label: 'Antall snitt (0 = av)', type: 'range', min: 0, max: 200, step: 1, default: 0 },
    { key: 'sliceAxis', label: 'Snittretning', type: 'select', options: ['z', 'x', 'y'], labels: { z: 'Vannrett (høyde)', x: 'Loddrett, langs x', y: 'Loddrett, langs y' }, default: 'z', showIf: { slices: '!0' } },
    { key: 'depthToleranceMm', advanced: true, label: 'Toleranse for skjulte linjer', type: 'range', min: 0.001, max: 0.05, step: 0.001, default: 0.012 },
    { key: 'layerMode', label: 'Lag', type: 'select', options: ['own', 'single'], labels: { own: 'Kanter, skygge og snitt på hvert sitt lag', single: 'Alt på ett lag' }, default: 'own' },
  ],
};

let cache = { key: null, mesh: null };

function getMesh(p, modelData) {
  if (p.source === 'upload' && modelData && modelData.triangles && modelData.triangles.length >= 9) {
    const key = `up:${modelData.id}`;
    if (cache.key !== key) cache = { key, mesh: meshFromTriangles(modelData.triangles) };
    return { mesh: cache.mesh, note: null };
  }
  const key = `b:${p.model}:${p.detail}`;
  if (cache.key !== key) cache = { key, mesh: builtinModel(p.model, p.detail) };
  return { mesh: cache.mesh, note: p.source === 'upload' ? 'Ingen 3D-fil lastet opp ennå: viser et innebygd legeme.' : null };
}

export function generate({ boundsMm: b, params: p, modelData, progress }) {
  const { mesh } = getMesh(p, modelData);
  progress?.(0.2);
  const r = renderMesh(mesh, b, {
    camera: { yawDeg: p.yawDeg, elevationDeg: p.elevationDeg, rollDeg: p.rollDeg, perspective: p.perspective },
    fill: p.sizePct / 100,
    edges: p.edges,
    featureDeg: p.featureDeg,
    hatch: p.hatchOn ? { style: p.hatchStyle ?? 'hand', variant: p.hatchVariant, lengthPct: p.hatchLengthPct, uneven: p.hatchUneven, twicePct: p.hatchTwicePct, mix: p.hatchMix, mixAt: p.hatchMixAt, second: { style: p.hatch2Style, spacingMm: p.hatch2SpacingMm, angleDeg: p.hatch2AngleDeg, lengthPct: p.hatch2LengthPct, uneven: p.hatch2Uneven, twicePct: p.hatch2TwicePct }, levels: p.hatchLevels, spacingMm: p.hatchSpacingMm, angleDeg: p.hatchAngleDeg, lightYawDeg: p.lightYawDeg, lightElevDeg: p.lightElevDeg, ambient: p.ambient, smooth: p.smoothShade } : null,
    slices: p.slices > 0 ? { count: p.slices, axis: p.sliceAxis } : null,
    depthTol: p.depthToleranceMm,
  });
  progress?.(1);
  if (p.layerMode === 'single') return [{ layerIndex: 0, name: '3D-modell', polylines: [...r.hatch, ...r.hatch2, ...r.slices, ...r.edges] }];
  return [
    { layerIndex: 0, name: 'Kanter', polylines: r.edges },
    { layerIndex: 1, name: 'Skygge', polylines: r.hatch, handMade: p.hatchStyle !== 'ruled' },
    { layerIndex: 2, name: 'Skygge 2', polylines: r.hatch2, handMade: true },
    { layerIndex: 3, name: 'Snitt', polylines: r.slices },
  ]
    .filter((l) => l.polylines.length)
    .map((l, i) => ({ ...l, layerIndex: i }));
}
