// generators/seaLife.js
// Sjøstjerner, slangestjerner, kråkebolle, sjøpølse, sjøfjær, kalkrørsmark og alger fra nordiske farvann. Hvert motiv er
// sporet strek for strek fra et gammelt tresnitt som er fri for opphavsrett (Urtica 27. des. 2026: «Skal alltid være
// trofast mot originalen og ikke stilisert»). Kildene med lenker står i generators/credits.js og vises under
// «Om algoritmen». Navnene er dagens navn (Urtica 28. des. 2026), slått opp i GBIF og WoRMS 28. des. 2026.

import { withLatin } from '../core/latinNames.js';
import { SEA_ALGAE, SEA_KINDS, seaPlate } from '../core/seaPlates.js';

const LABELS = {
  asterias: 'Vanlig korstroll',
  crossaster: 'Piggsolstjerne',
  astropecten: 'Kamsjøstjerne',
  luidia: 'Sjuarmsjøstjerne',
  ophiothrix: 'Skjørslangestjerne',
  gorgonocephalus: 'Medusahode',
  antedonYoung: 'Fjærstjerne: ung, på stilk',
  echinus: 'Svabergsjøpiggsvin',
  thyone: 'Sjøagurk: med fangarmene ute',
  virgularia: 'Liten piperenser',
  serpula: 'Rød kalkrørsmark',
  bryopsis: 'Grønnfjær',
  cladophora: 'Grønnalge i slekten grønndusk',
  corallina: 'Krasing',
  griffithsia: 'Leddbusk',
  deltalsia: 'Rødalge: vokser på en tarestilk',
  laminaria: 'Fingertare: festet til bunnen',
};
const ANIMAL = '#2d3a4f', ALGA = '#2f5d3a';

export const meta = {
  id: 'seaLife',
  name: 'Sjøstjerner, havdyr og alger',
  category: 'Natur',
  seedless: true, // ingenting er tilfeldig: tegningen følger originalen
  fileVariant: 'species',
  // En serie viser ett motiv i hver kopi, siden ingenting er tilfeldig
  series: () => ['species', SEA_KINDS],
  maxLayers: 2,
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Vanlig korstroll', params: {} },
    { name: 'Piggsolstjerne', params: { species: 'crossaster' } },
    { name: 'Medusahode', params: { species: 'gorgonocephalus' } },
    { name: 'Svabergsjøpiggsvin', params: { species: 'echinus' } },
    { name: 'Liten piperenser', params: { species: 'virgularia' } },
    { name: 'Krasing', params: { species: 'corallina' } },
    { name: 'Bare de lange strekene', params: { species: 'astropecten', detail: '1' } },
  ],
  params: [
    { key: 'species', label: 'Dyr eller alge', type: 'select', options: SEA_KINDS, labels: withLatin('seaLife', LABELS), default: 'asterias', help: 'Hvert motiv er sporet strek for strek fra et gammelt tresnitt: pigghudene fra Edward Forbes (1841), og alger og andre dyr fra William Henry Harvey (1849). Ingenting er regnet ut eller pyntet på, og skyggene er tegnerens egne streker. Navnene er de som gjelder i dag. Lenke til hver original står under «Om algoritmen».' },
    {
      key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3'],
      labels: { 1: 'Nivå 1: bare de lange, sammenhengende strekene', 2: 'Nivå 2: også kortere streker', 3: 'Nivå 3: alle strekene fra tegningen, også prikkene' }, default: '3', noRandom: true,
      help: 'Nivået tar bort korte, løse streker, aldri en strek som andre henger i. Nivå 3 har mange tusen streker og trenger en tynn penn og god tid. Nivå 1 passer til tykk tusj.',
    },
    { key: 'seaSizePct', label: 'Størrelse (% av arket)', type: 'range', min: 20, max: 100, step: 1, default: 92 },
    { key: 'seaTurnDeg', label: 'Drei tegningen (°)', type: 'range', min: -180, max: 180, step: 1, default: 0, help: 'Tegningen dreies som den er, og fyller fortsatt arket.' },
    { key: 'seaJoinMm', label: 'Lukk hull mellom streker (mm, ingen ← → store)', type: 'range', min: 0, max: 2, step: 0.1, default: 0, help: 'På 0 står strekene som i originalen. Høyere tall binder løse ender sammen med nærmeste løse ende, så linjene blir mer sammenhengende. Forbindelsene ligger i sitt eget lag med egen farge, så de kan ses for seg.' },
  ],
};

export function generate({ boundsMm: b, params: p }) {
  const kind = SEA_KINDS.includes(p.species) ? p.species : SEA_KINDS[0];
  const size = Math.max(0.05, Math.min(1, (p.seaSizePct ?? 92) / 100));
  const frame = seaPlate(kind, { detail: 1 });
  // Tegningen kan dreies som den er: rammen rundt den dreide tegningen skal fortsatt få plass på arket
  const turn = ((Number(p.seaTurnDeg) || 0) * Math.PI) / 180, cos = Math.cos(turn), sin = Math.sin(turn);
  const wide = Math.abs(frame.w * cos) + Math.abs(frame.h * sin), high = Math.abs(frame.w * sin) + Math.abs(frame.h * cos);
  const k = Math.min(b.w / wide, b.h / high) * size; // mm per enhet i sporingen
  const d = seaPlate(kind, { detail: Number(p.detail) || 3, joinPx: Math.max(0, Number(p.seaJoinMm) || 0) / k });
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const place = (line) => line.map(([x, y]) => {
    const u = (x - d.w / 2) * k, v = (y - d.h / 2) * k;
    return [cx + u * cos - v * sin, cy + u * sin + v * cos];
  });
  return [
    { layerIndex: 0, name: 'Streker fra tegningen', color: SEA_ALGAE.includes(kind) ? ALGA : ANIMAL, polylines: d.lines.map(place) },
    { layerIndex: 1, name: 'Forbindelser over hull', color: '#c0392b', polylines: d.joins.map(place) },
  ].filter((l) => l.polylines.length);
}
