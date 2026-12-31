// generators/gearSet.js
// Tannhjulsett: tegningen som en ring og et hjul med hull lager, og selve delene. Delene lastes ned i full
// størrelse fra panelet «Delene til laserkutting og 3D-print» (core/gearFiles.js).

import { onLayers, ring as circle, spin, TAU } from '../core/machine.js';
import { DEFAULT_WHEELS, buildParts, chosenWheel, gearCurve, packParts, parseWheels, wheelPose } from '../core/gearSet.js';

const draws = (p) => p.show !== 'parts';

export const meta = {
  id: 'gearSet',
  name: 'Tannhjulsett til rosetter (laserkutting og 3D-print)',
  category: 'Tegnemaskiner',
  seedless: true,
  usesGears: true,
  fileVariant: 'show',
  series: (p) => ['wheelNo', parseWheels(p.wheelTeeth).map((_, i) => i + 1)],
  starts: [
    { name: 'Vanlig sett', params: {} },
    { name: 'Lite sett', params: { ringIn: 60, ringOut: 80, wheelTeeth: '18, 22, 25, 28, 32, 36, 42, 48', wheelNo: 5, holeNo: 2 } },
    { name: 'Stort sett', params: { ringIn: 144, ringOut: 168, toothMm: 1.2, wheelTeeth: '32, 40, 45, 52, 60, 64, 75, 80, 84, 100, 112, 126', wheelNo: 10, holeNo: 3 } },
    { name: 'Hjulet utenpå ringen', params: { side: 'outside', ringIn: 60, ringOut: 80, wheelTeeth: '18, 22, 25, 28, 32, 36, 42, 48', wheelNo: 4, holeNo: 1 } },
    { name: 'Kraftige tenner til 3D-print', params: { toothMm: 2.5, ringIn: 60, ringOut: 78, wheelTeeth: '18, 21, 25, 32, 36, 45', wheelNo: 4, playMm: 0.4 } },
  ],
  params: [
    { key: 'show', label: 'Vis på arket', type: 'select', options: ['drawing', 'together', 'parts'], labels: { drawing: 'Tegningen som delene lager', together: 'Tegningen med ringen og hjulet', parts: 'Delene i settet' }, default: 'drawing', noRandom: true },
    { type: 'heading', label: 'Tegningen' },
    { key: 'side', label: 'Hjulet ruller', type: 'select', options: ['inside', 'outside'], labels: { inside: 'Inni ringen', outside: 'Utenpå ringen' }, default: 'inside', showIf: (p) => draws(p) && p.ringEdge !== 'plain' },
    { key: 'wheelNo', label: 'Hjul (nummer 1 er det minste)', type: 'range', min: 1, max: 12, step: 1, default: 6, showIf: draws, help: 'Listen over delene viser hvor mange spisser hvert hjul gir.' },
    { key: 'holeNo', label: 'Hull (nummer 1 er ytterst)', type: 'range', min: 1, max: 30, step: 1, default: 2, showIf: draws },
    { key: 'figures', label: 'Antall figurer oppå hverandre', type: 'range', min: 1, max: 12, step: 1, default: 1, showIf: draws },
    { key: 'holeSkip', label: 'Hull innover for hver figur', type: 'range', min: 0, max: 5, step: 1, default: 1, showIf: (p) => draws(p) && p.figures > 1 },
    { key: 'toothSkip', label: 'Flytt starten for hver figur (tenner)', type: 'range', min: 0, max: 20, step: 1, default: 0, showIf: (p) => draws(p) && p.figures > 1 },
    { key: 'separateLayers', label: 'Fordel figurene på flere lag', type: 'checkbox', default: false, showIf: (p) => draws(p) && p.figures > 1 },
    { key: 'drawSize', label: 'Størrelse på tegningen', type: 'select', options: ['real', 'fill'], labels: { real: 'Som med de ekte delene', fill: 'Fyll arket' }, default: 'real', showIf: draws, help: 'Som med de ekte delene gir samme mål på arket som ringen og hjulet. Er arket for lite, blir tegningen gjort mindre.' },
    { type: 'heading', label: 'Ringen' },
    { key: 'ringIn', label: 'Tenner på innsiden av ringen', type: 'range', min: 36, max: 200, step: 1, default: 96 },
    { key: 'ringEdge', label: 'Utsiden av ringen', type: 'select', options: ['teeth', 'plain'], labels: { teeth: 'Med tenner', plain: 'Glatt' }, default: 'teeth' },
    { key: 'ringOut', label: 'Tenner på utsiden av ringen', type: 'range', min: 48, max: 240, step: 1, default: 120, showIf: { ringEdge: 'teeth' }, help: 'Ringen må ha nok materiale mellom tennene. Er tallet for lavt, brukes det laveste som holder.' },
    { key: 'ringWidthMm', label: 'Bredde på ringen (mm)', type: 'range', min: 8, max: 50, step: 1, default: 16, showIf: { ringEdge: 'plain' } },
    { key: 'pins', label: 'Hull til å feste ringen med', type: 'range', min: 0, max: 8, step: 1, default: 4, help: 'Ringen må ligge helt i ro. Fest den med nåler eller små skruer i en plate under papiret, eller velg 0 og bruk tape.' },
    { key: 'pinMm', label: 'Størrelse på festehullene (mm)', type: 'range', min: 0.8, max: 8, step: 0.1, default: 3, showIf: (p) => p.pins > 0 },
    { type: 'heading', label: 'Hjulene' },
    { key: 'wheelTeeth', label: 'Hjulene i settet (antall tenner)', type: 'text', default: DEFAULT_WHEELS, singleLine: true, noRandom: true, help: 'Skriv antall tenner for hvert hjul, med komma mellom. Fra 12 til 200 tenner, og opptil 12 hjul. Hjul som ikke går opp i ringen, gir flest spisser.' },
    { key: 'penHoleMm', label: 'Størrelse på hullene til pennen (mm)', type: 'range', min: 0.8, max: 12, step: 0.1, default: 2.5, help: 'Mål spissen på pennen så langt opp som delen er tykk. Et trangt hull gir jevnere linjer.' },
    { key: 'holeStepMm', label: 'Avstand innover fra hull til hull (mm)', type: 'range', min: 0.8, max: 10, step: 0.1, default: 2.5 },
    { type: 'heading', label: 'Tenner og tilpasning' },
    { key: 'toothMm', label: 'Størrelse på tennene (modul, mm)', type: 'range', min: 0.8, max: 5, step: 0.1, default: 1.5, help: 'Større tenner gir større deler. 1,5 passer til laserkutting, og 2 eller mer er enklere å 3D-printe.' },
    { key: 'playMm', label: 'Klaring mellom tennene (mm)', type: 'range', min: 0, max: 1, step: 0.05, default: 0.2, help: 'Går hjulet tregt, trengs mer klaring. Prøv 0,1 til 0,2 for laserkutting og 0,3 til 0,5 for 3D-print.' },
    { key: 'kerfMm', label: 'Bredden på laserstrålen (mm)', type: 'range', min: 0, max: 0.6, step: 0.01, default: 0.15, noRandom: true, help: 'Strålen brenner bort litt på hver side av linjen. SVG og PDF tar hensyn til det, og STL gjør det ikke. Skal delene klippes eller bare skrives ut, velg 0.' },
    { key: 'thickMm', label: 'Tykkelse på 3D-printede deler (mm)', type: 'range', min: 1, max: 10, step: 0.1, default: 3, noRandom: true },
    { key: 'numbers', label: 'Tall på delene', type: 'checkbox', default: true, noRandom: true, help: 'Antall tenner står på hver del. Med laser graveres også nummeret på hvert femte hull.' },
    { type: 'heading', label: 'Platen delene kuttes av' },
    { key: 'plate', label: 'Størrelse på platen', type: 'select', options: ['210x297', '297x420', '300x200', '400x300', '600x400', 'custom'], labels: { '210x297': 'A4 (210 × 297 mm)', '297x420': 'A3 (297 × 420 mm)', '300x200': '300 × 200 mm', '400x300': '400 × 300 mm', '600x400': '600 × 400 mm', custom: 'Egne mål' }, default: '210x297', noRandom: true },
    { key: 'plateWmm', label: 'Bredde på platen (mm)', type: 'range', min: 60, max: 1500, step: 1, default: 300, showIf: { plate: 'custom' }, noRandom: true },
    { key: 'plateHmm', label: 'Høyde på platen (mm)', type: 'range', min: 60, max: 1500, step: 1, default: 300, showIf: { plate: 'custom' }, noRandom: true },
    { key: 'partGapMm', label: 'Avstand mellom delene (mm)', type: 'range', min: 1, max: 15, step: 0.5, default: 3, noRandom: true },
  ],
};

const closed = (pl) => [...pl, pl[0]];
const at = (pl, x, y, turn = 0) => pl.map((q) => spin(q, turn)).map(([a, b]) => [a + x, b + y]);

/** Alle linjene i en del, plassert: [omriss og hull, tall]. */
function drawPart(part, x, y, turn = 0) {
  const cuts = [part.outline, ...(part.opening ? [part.opening] : [])].map(closed);
  return [[...cuts, ...part.circles.map((c) => circle(c.x, c.y, c.r))].map((pl) => at(pl, x, y, turn)), part.marks.map((pl) => at(pl, x, y, turn))];
}

/** Delene samlet på arket. De krympes like mye alle sammen når de ikke får plass i full størrelse. */
function partSheet(b, p) {
  const parts = buildParts(p);
  let k = 1;
  let sheets = packParts(parts, b.w, b.h, p.partGapMm);
  while (sheets.length > 1 || sheets[0].tooBig) {
    k *= 0.95;
    sheets = packParts(parts, b.w / k, b.h / k, p.partGapMm);
  }
  const [cuts, marks] = [[], []];
  for (const { part, x, y } of sheets[0].parts) {
    const [c, m] = drawPart(part, x, y);
    cuts.push(...c);
    marks.push(...m);
  }
  const place = (pls) => pls.map((pl) => pl.map(([x, y]) => [b.x + x * k, b.y + y * k]));
  return [{ layerIndex: 0, name: 'Omriss og hull', polylines: place(cuts) }, { layerIndex: 1, name: 'Tall', polylines: place(marks) }].filter((l) => l.polylines.length);
}

export function generate({ boundsMm: b, params: p }) {
  const w = draws(p) ? chosenWheel(p) : null;
  if (!w) return partSheet(b, p);
  const figures = [];
  for (let i = 0; i < Math.round(p.figures); i++) {
    const hole = w.hole + i * Math.round(p.holeSkip);
    if (hole > w.holes.length) break;
    const turn = (TAU * i * Math.round(p.toothSkip)) / w.ring;
    if (i && !turn && hole === w.hole) break;
    figures.push([gearCurve(w, hole).map((q) => spin(q, turn))]);
  }
  const layers = onLayers(figures, p.separateLayers, 'Figur', p.show === 'together' ? 5 : 6);
  if (p.show === 'together') {
    const parts = buildParts(p);
    const pose = wheelPose(w, 0);
    const wheel = parts.find((q) => q.kind === 'wheel' && q.teeth === w.z);
    layers.push({ layerIndex: layers.length, name: 'Ring og hjul', polylines: [...drawPart(parts[0], 0, 0), ...drawPart(wheel, pose.x, pose.y, pose.turn)].flat() });
  }
  // Midten av ringen står midt på arket
  const all = layers.flatMap((l) => l.polylines);
  let R = 0;
  for (const pl of all) for (const [x, y] of pl) R = Math.max(R, Math.hypot(x, y));
  const fit = (Math.min(b.w, b.h) * 0.49) / R;
  const k = p.drawSize === 'fill' ? fit : Math.min(1, fit);
  return layers.map((l) => ({ ...l, polylines: l.polylines.map((pl) => pl.map(([x, y]) => [b.x + b.w / 2 + x * k, b.y + b.h / 2 + y * k])) }));
}
