// core/resetAll.js
// «Nullstill» øverst, og merket som viser at en form klipper tegningen (Urtica 28. des.: «alt var rammet inn
// med en sirkel og jeg vil ikke lete»). DOM-fritt.

import { EXPORT_SECTION, GLOBAL_SECTIONS, MAKER_SECTION } from './settings.js';
import { SHAPE_LABELS } from './shapes.js';
import { MAP_SECTION } from './mapContext.js';

const MASK_LABELS = MAP_SECTION.params.find((d) => d.key === 'maskShape').labels;
const sectionKeys = (s) => s.params.filter((d) => d.key).map((d) => d.key);

/** Det «Nullstill» lar stå: tegningens navn og seed, papiret, stedet på kartet, og det som beskriver utstyret og filene. */
export const KEPT_ON_RESET = new Set([
  'seed', 'designName',
  // Papiret
  'paperFormat', 'paperCustomWidthMm', 'paperCustomHeightMm', 'orientation', 'autoPaper', 'paperTurnWait', 'paperType',
  'linkMargins', 'marginTopMm', 'marginRightMm', 'marginBottomMm', 'marginLeftMm',
  // Stedet på kartet er valgt på samme måte som et bilde
  'mapPreset', 'mapLat', 'mapLon', 'radiusKm', 'mapScaleMode', 'scaleDenominator', 'mapPlaceName',
  // Pennen og plotteren
  'penType', 'penWidthMm', 'penMinStrokeMm', 'penPasses', 'penStrokeDirection', 'penInkMeters', 'profileCheck',
  'dipEnabled', 'dipEveryMm', 'dipSequence', 'dipWater', 'dipPaintPerLayer', 'dipMotion', 'dipRepeats', 'dipWipe',
  'dipWellPlacement', 'dipWellXmm', 'dipWellYmm', 'dipWellRow', 'dipWellSizeMm', 'dipWellGapMm',
  'plotMachine', 'plotReachXMm', 'plotReachYMm', 'plotSpeedMmPerSec', 'layerCodes',
  // Teksten i signaturen blir stående, men signaturen slås av
  'signatureSource', 'signatureText', 'signatureSvg',
  // Filer og kontroll
  ...sectionKeys(EXPORT_SECTION), ...sectionKeys(MAKER_SECTION),
  ...GLOBAL_SECTIONS.filter((s) => s.title === 'Filnavn' || s.title === 'Kontroll før nedlasting').flatMap(sectionKeys),
]);

/** De felles innstillingene etter «Nullstill»: fresh, men med det som skal bli stående, fra globals. */
export function resetGlobals(globals, fresh) {
  const out = { ...fresh };
  for (const k of KEPT_ON_RESET) if (k in globals) out[k] = globals[k];
  return out;
}

const ownShape = (e) => (e.enabled === false ? null : /^shape(?:out)?:(.+)$/.exec(e.shapeArea || '')?.[1]);

/**
 * Formen som klipper tegningen nå, eller null. Den kan være valgt under «Form», for et lag i lagstabelen eller
 * for kartet, og blir med videre når en annen tegning velges.
 */
export function activeShape(globals, stack, usesMap = false) {
  if (globals.shapeType && globals.shapeType !== 'none') return { from: 'form', label: SHAPE_LABELS[globals.shapeType] || globals.shapeType };
  const own = (stack || []).map(ownShape).find(Boolean);
  if (own) return { from: 'layer', label: SHAPE_LABELS[own] || own };
  if (usesMap && globals.maskShape && globals.maskShape !== 'rectangle') return { from: 'map', label: MASK_LABELS[globals.maskShape] };
  return null;
}
