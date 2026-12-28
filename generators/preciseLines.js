// generators/preciseLines.js
// Presis strektegning (Urtica 25. des.: «selve tegningen må være presis og med detaljer, mens
// fargeleggingen ikke er det»). Streklaget som legges øverst når et bilde bygges i flere lag.

import { preciseLines } from '../core/preciseLines.js';
import { drawingKind, inkLines } from '../core/inkLines.js';

/** Følger strekene i bildet (strektegning) eller kantene i motivet (foto). */
export const followsInk = (img, p) => (['ink', 'outline'].includes(p.lineSource) ? true : p.lineSource === 'edges' ? false : ['lines', 'engraving', 'solid'].includes(drawingKind(img)));
const ink = (p) => ['auto', 'ink'].includes(p.lineSource), edges = (p) => ['auto', 'edges'].includes(p.lineSource);

export const meta = {
  id: 'preciseLines',
  name: 'Presis strektegning',
  category: 'Bilde: farge og strek i lag',
  usesImage: true,
  seedless: true,
  params: [
    { key: 'lineSource', label: 'Hva linjene følger', type: 'select', options: ['auto', 'ink', 'outline', 'edges'], labels: { auto: 'Automatisk (ser på bildet)', ink: 'Midten av strekene (tegning)', outline: 'Omrisset av strekene (tegning)', edges: 'Kantene i motivet (foto)' }, default: 'auto', noRandom: true, help: 'En tegning er alt streker: da følges midten av hver strek, så det blir én linje per strek. Omrisset gir en ren linje på hver side av brede streker. I et foto følges kantene i motivet.' },
    { key: 'maxStrokeMm', label: 'Bredeste strek som blir én linje (mm)', type: 'range', min: 0.3, max: 6, step: 0.05, default: 3, showIf: ink, help: 'Bredere, svarte partier regnes som flater og får et omriss. Det gjør også runde, svarte prikker.' },
    { key: 'sensitivity', label: 'Detaljer (mange ← → få)', type: 'range', flip: true, min: 0, max: 1, step: 0.01, default: 0.6 },
    { key: 'detailMm', label: 'Fineste detalj (fin ← → grov; mm)', type: 'range', min: 0.1, max: 2, step: 0.01, default: 0.22, help: 'Fin gir med nagler, eiker og søm. Grov gir bare de store linjene.', showIf: edges },
    { key: 'shadowLift', label: 'Hent fram linjer i mørke partier', type: 'range', min: 0, max: 1, step: 0.01, default: 0.5, showIf: edges },
    { key: 'colorEdges', label: 'Linjer der bare fargen skifter', type: 'range', min: 0, max: 1, step: 0.01, default: 0.6, showIf: edges },
    { key: 'evenOut', label: 'Jevn ut svake og sterke linjer', type: 'range', min: 0, max: 1, step: 0.01, default: 0.5, showIf: edges },
    { type: 'heading', label: 'Opprydding' },
    { key: 'minLengthMm', label: 'Min. linjelengde (mm)', type: 'range', min: 0.3, max: 15, step: 0.1, default: 1.8 },
    { key: 'mergeMm', label: 'Slå sammen dobbeltlinjer nærmere enn (mm)', type: 'range', min: 0, max: 2, step: 0.05, default: 0.45, help: 'En tynn stripe i bildet har to kanter. Her blir de til én strek.', showIf: edges },
    { key: 'joinMm', label: 'Lukk glipper opp til (mm)', type: 'range', min: 0, max: 5, step: 0.05, default: 1 },
    { key: 'smooth', label: 'Glatte linjer', type: 'range', min: 0, max: 6, step: 1, default: 2 },
    { key: 'simplifyMm', label: 'Forenkling (mm)', type: 'range', min: 0.01, max: 0.5, step: 0.01, default: 0.04 },
  ],
};

export function generate({ boundsMm, params: p, imageSampler: img, progress }) {
  const lines = followsInk(img, p) ? inkLines(img, boundsMm, { ...p, outline: p.lineSource === 'outline' }, progress) : preciseLines(img, boundsMm, p, progress);
  progress?.(1);
  // Ikke #000000: i lagstabelen betyr det «neste standardfarge», og streken skal være svart
  return [{ layerIndex: 0, name: 'Strek', color: '#111111', polylines: lines }];
}
