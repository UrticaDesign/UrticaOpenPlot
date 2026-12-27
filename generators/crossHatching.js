// generators/crossHatching.js
// Kryss-skravering fra bilde (Kategori 5 #5): faste vinkler, ett nytt lag per tonenivå, tettere i mørke partier.
import { shadingParams, runShading } from '../core/imageShading.js';
import { drawInks, printParams } from '../core/printColors.js';

export const meta = {
  id: 'crossHatching',
  name: 'Kryss-skravering',
  category: 'Bilde til plotter',
  usesImage: true,
  params: [
    ...shadingParams({ toneLevels: 5, hatchSpacingMinMm: 0.5, hatchSpacingMaxMm: 2.2, secondaryAngleOffsetDeg: 90, strokeLengthMinMm: 20, strokeLengthMaxMm: 120, handJitterMm: 0, wobbleAmplitudeMm: 0, curvatureAmount: 0, angleJitterDeg: 0 }, { protect: false }),
    { type: 'heading', label: 'Trykkfarger' },
    ...printParams(),
  ],
};

export function generate(ctx) {
  const { params: p } = ctx;
  if ((p.colorMode || 'mono') === 'mono') return [{ layerIndex: 0, name: 'Skravering', polylines: runShading('cross-hatch', ctx) }];
  return drawInks(ctx, 'Skravering', (one, ink) => runShading('cross-hatch', { ...one, params: { ...p, primaryAngleDeg: p.primaryAngleDeg + ink.angleDeg } }));
}
