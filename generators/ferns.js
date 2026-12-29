// generators/ferns.js
// Bregner: tegnet etter hvordan arten er delt i finner og småfinner, eller lest fra et foto.

import { FERN_KINDS } from '../core/ferns.js';
import { withLatin } from '../core/latinNames.js';
import { leafMeta, leafSheet, isDrawn, isTraced } from '../core/leafSheet.js';
import { plateLines } from '../core/carvingPlates.js';
import newman23 from '../core/carvingPlates/newman23.js';
import newman193 from '../core/carvingPlates/newman193.js';
import newman207 from '../core/carvingPlates/newman207.js';
import newman41 from '../core/carvingPlates/newman41.js';
import newman17 from '../core/carvingPlates/newman17.js';
import newman249 from '../core/carvingPlates/newman249.js';
import { tracedData } from '../core/tracedData.js';

// Sporet etter Edward Newman, «A History of British Ferns» (1854)
const TRACED = { tracedMaleFern: newman193, tracedBracken: newman23, tracedLadyFern: newman207, tracedPolypody: newman41, tracedHardFern: newman17, tracedSpleenwort: newman249 };
// Omtolket fra malte plansjer: Lindman, «Billeder af Nordens Flora», bind 2 (1917). Strekene hentes når bregnen velges
const PAINTED = { tracedBeechFern: 'phegopterisLindman', tracedHartsTongue: 'scolopendriumLindman', tracedRoyalFern: 'osmundaLindman', tracedWallRue: 'rutaMurariaLindman' };

const LABELS = {
  tracedMaleFern: 'Ormetelg: blad med sporehoper, sporet etter Newman (1854)',
  tracedBracken: 'Einstape: hele planten med jordstengel og unge skudd, sporet etter Newman (1854)',
  tracedLadyFern: 'Skogburkne: helt blad, sporet etter Newman (1854)',
  tracedPolypody: 'Sisselrot: blader, jordstengel og sporehoper, sporet etter Newman (1854)',
  tracedHardFern: 'Bjønnkam: hele planten, sporet etter Newman (1854)',
  tracedSpleenwort: 'Svartburkne: hele planten og småblader med sporehoper, sporet etter Newman (1854)',
  tracedBeechFern: 'Hengeving: omtolket fra malt plansje hos Lindman, 1917',
  tracedHartsTongue: 'Hjortetunge: omtolket fra malt plansje hos Lindman, 1917',
  tracedRoyalFern: 'Kongsbregne: omtolket fra malt plansje hos Lindman, 1917',
  tracedWallRue: 'Murburkne: omtolket fra malt plansje hos Lindman, 1917',
  bracken: 'Einstape: stor, trekantet bregne',
  maleFern: 'Ormetelg: smal bregne med butte småfinner',
  ladyFern: 'Skogburkne: fint delt bregne med spisse småfinner',
  ostrichFern: 'Strutseving: bregne som er bredest øverst',
  oakFern: 'Fugletelg: liten bregne i tre deler',
  polypody: 'Sisselrot: bregne med hele fliker',
  hardFern: 'Bjønnkam: smal bregne som en kam',
  spleenwort: 'Svartburkne: liten bregne med runde småblader',
  hartsTongue: 'Hjortetunge: hel bregne uten finner',
  mixedFerns: 'Ulike bregner på samme ark',
};

// Bygde arter som er tatt ut av valgene fordi arten er sporet. Gamle oppsett og lenker tegner dem fortsatt.
const BUILT_OUT = ['bracken', 'maleFern', 'ladyFern', 'polypody', 'hardFern', 'spleenwort', 'hartsTongue', 'mixedFerns'];

export const meta = { traced: { folder: 'plantPlates', key: 'species', files: PAINTED }, ...leafMeta({
  id: 'ferns',
  name: 'Bregner',
  starts: [
    { name: 'Ormetelg, sporet', params: {} },
    { name: 'Einstape, sporet', params: { species: 'tracedBracken' } },
    { name: 'Skogburkne, sporet', params: { species: 'tracedLadyFern' } },
    { name: 'Sisselrot, sporet', params: { species: 'tracedPolypody' } },
    { name: 'Bjønnkam, sporet', params: { species: 'tracedHardFern' } },
    { name: 'Svartburkne, sporet', params: { species: 'tracedSpleenwort' } },
    { name: 'Eget foto av en bregne', params: { source: 'photo' } },
  ],
  species: { key: 'species', label: 'Art', type: 'select', options: Object.keys(LABELS).filter((k) => !BUILT_OUT.includes(k)), legacy: BUILT_OUT, labels: withLatin('ferns', LABELS), default: 'tracedMaleFern', onPick: { mixedFerns: { count: { min: 9 } } }, showIf: (p) => p.source !== 'photo', help: 'Formen på bladet og antall finner er anslag ut fra beskrivelser, ikke målinger.' },
  detail: { 1: 'Nivå 1: finnene som hele flater', 2: 'Nivå 2: også småfinnene', 3: 'Nivå 3: også midtnervene i dem', 4: 'Nivå 4: også nervene som deler seg i to' },
  own: [
    { key: 'unfold', label: 'Hvor utrullet bregna er (%)', type: 'range', min: 5, max: 100, step: 1, default: 100, showIf: isDrawn, help: 'Unge bregner er rullet sammen i spissen.' },
    { key: 'sori', label: 'Vis undersiden med sporehoper', type: 'checkbox', default: false, showIf: isDrawn, help: 'Sporehopene har ulik form og plass hos hver art. Strutseving har dem på egne, smale blader.' },
  ],
  traced: {
    coarseLabel: 'Løse småstreker (alle ← → bare de lange)',
    coarseHelp: 'Helt til venstre er alle strekene i originalen med. Mot høyre tas de korteste løse strekene bort, så tegningen passer en tykkere penn. Ingen strek flyttes.',
    coarseDefault: 0,
    sizeLabel: 'Størrelse på tegningen (% av arket)',
    turnLabel: 'Drei tegningen (°)',
    mirrorLabel: 'Speilvend tegningen',
  },
  sideLabel: 'Antall finner (% av det vanlige)',
  toothLabel: 'Tenner og bukter i kanten (%)',
  fieldLabel: 'Annenhver finne',
  net: false,
}) };

const built = leafSheet(FERN_KINDS);

export function generate(ctx) {
  const p = ctx.params;
  if (!isTraced(p)) return built(ctx);
  const b = ctx.boundsMm;
  // Glidebryteren tar bare bort de korteste løse strekene. Ingen strek flyttes.
  let lines = plateLines(PAINTED[p.species] ? tracedData('plantPlates', PAINTED[p.species]) : TRACED[p.species] ?? newman193, b, { fill: (p.tracedSizePct ?? 96) / 100, mirror: !!p.tracedMirror, shortest: ((p.tracedCoarsePct ?? 0) / 100) * 0.02 });
  const turn = ((p.tracedTurnDeg ?? 0) * Math.PI) / 180;
  if (turn) {
    // Dreid om midten av arket, og gjort mindre hvis den ellers går utenfor
    const [cx, cy, co, si] = [b.x + b.w / 2, b.y + b.h / 2, Math.cos(turn), Math.sin(turn)];
    lines = lines.map((l) => l.map(([x, y]) => [(x - cx) * co - (y - cy) * si, (x - cx) * si + (y - cy) * co]));
    let k = 1;
    for (const l of lines) for (const [x, y] of l) k = Math.min(k, b.w / 2 / Math.max(Math.abs(x), 1e-9), b.h / 2 / Math.max(Math.abs(y), 1e-9));
    lines = lines.map((l) => l.map(([x, y]) => [cx + x * k, cy + y * k]));
  }
  return [{ layerIndex: 0, name: 'Omriss og hovednerver', polylines: lines }];
}
