// generators/flowHatching.js
// Konturfølgende skravering (Kategori 5 #6): strøk som ligger side om side langs formene i bildet, som i et
// kobberstikk. Tettheten følger tonen, mørke partier får kryssende strøk, og motivet får omriss.
import { shadingParams } from '../core/imageShading.js';
import { formField } from '../core/formField.js';
import { formDetails } from '../core/formDetails.js';
import { formHatching } from '../core/formHatching.js';
import { length, simplify } from '../core/polyline.js';

const lines = shadingParams({ toneLevels: 6, hatchSpacingMinMm: 0.5, hatchSpacingMaxMm: 1.8, strokeLengthMinMm: 10, strokeLengthMaxMm: 60, wobbleAmplitudeMm: 0.05, handJitterMm: 0.05, curvatureAmount: 0.05 }, { follow: true, secondary: false, protect: false });
const hand = lines.findIndex((d) => d.type === 'heading');

export const meta = {
  id: 'flowHatching',
  name: 'Konturfølgende skravering',
  category: 'Bilde til plotter',
  usesImage: true,
  // Form og dybde står rett etter linjene, og håndtegnet uttrykk til slutt
  params: [
    ...lines.slice(0, hand),
    { type: 'heading', label: 'Form og dybde' },
    { key: 'formSmoothMm', label: 'Detalj i retningen (fin ← → rolig; mm)', type: 'range', min: 0.5, max: 6, step: 0.1, default: 1.6 },
    { key: 'crossDark', label: 'Kryssende strøk i mørke partier', type: 'checkbox', default: true },
    { key: 'crossFrom', label: 'Kryssende strøk fra mørkhet', type: 'range', min: 0.2, max: 0.9, step: 0.01, default: 0.65, showIf: { crossDark: true } },
    { key: 'crossAngleDeg', label: 'Vinkel på kryssende strøk (°)', type: 'range', min: 15, max: 90, step: 1, default: 55, showIf: { crossDark: true } },
    { key: 'outline', label: 'Tegn omriss rundt motivet', type: 'checkbox', default: true },
    { key: 'outlineSpots', label: 'Tegn omriss rundt små, mørke felt', type: 'checkbox', default: true },
    { key: 'smallDots', label: 'Ta med små prikker i lyse flater', type: 'checkbox', default: true },
    ...lines.slice(hand),
  ],
};

export function generate({ boundsMm, params: p, rng, noise, imageSampler: img, progress }) {
  const details = formDetails(boundsMm, (x, y) => img.sampleDarkness(x, y), { spots: p.outlineSpots, dots: p.smallDots });
  const field = formField(boundsMm, details.dark, { smoothMm: p.formSmoothMm, toneMm: 0.35 });
  const strokes = formHatching(boundsMm, field, { ...p, details, minDarkness: 1 / Math.max(2, p.toneLevels) }, rng, noise, progress);
  return [{ layerIndex: 0, name: 'Skravering', polylines: strokes.map((s) => simplify(s, 0.05)).filter((s) => s.length >= 2 && length(s) >= 0.6) }];
}
