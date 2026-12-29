// generators/seaLife.js
// Sjøstjerner, slangestjerner, kråkebolle, sjøpølse, sjøfjær, kalkrørsmark, krepsdyr og alger fra nordiske farvann. Hvert motiv er
// sporet strek for strek fra et gammelt tresnitt eller en strektegning som er fri for opphavsrett (Urtica 27. des. 2026: «Skal alltid være
// trofast mot originalen og ikke stilisert»). Kildene med lenker står i generators/credits.js og vises under
// «Om algoritmen». Navnene er dagens navn (Urtica 28. des. 2026), slått opp i GBIF og WoRMS 28. des. 2026.

import { withLatin } from '../core/latinNames.js';
import { SEA_ALGAE, SEA_KINDS, seaPlate } from '../core/seaPlates.js';
import { tracedParams, tracedStrokes, joinedTraces, tracedGapMm } from '../core/tracedPlate.js';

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
  cancer: 'Taskekrabbe',
  liocarcinus: 'Vanlig svømmekrabbe',
  corystes: 'Maskekrabbe',
  hyas: 'Storpyntekrabbe',
  macropodia: 'Stankelbeinkrabbe',
  pagurus: 'Bernakeremittkreps: uten sneglehuset',
  galathea: 'Trollhummer',
  nephrops: 'Sjøkreps',
  pandalus: 'Dypvannsreke',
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
  traced: { folder: 'seaPlates', key: 'species' }, // strekene hentes når motivet velges (core/tracedData.js)
  maxLayers: 3,
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Vanlig korstroll', params: {} },
    { name: 'Medusahode', params: { species: 'gorgonocephalus' } },
    { name: 'Svabergsjøpiggsvin', params: { species: 'echinus' } },
    { name: 'Taskekrabbe', params: { species: 'cancer' } },
    { name: 'Sjøkreps', params: { species: 'nephrops' } },
    { name: 'Krasing', params: { species: 'corallina' } },
    { name: 'Bare de store linjene', params: { species: 'astropecten', tracePreset: 'outline', traceJoin: 80, traceDetail: 100, traceDark: 100 } },
  ],
  closeGaps: tracedGapMm,
  params: [
    { key: 'species', label: 'Dyr eller alge', type: 'select', options: SEA_KINDS, labels: withLatin('seaLife', LABELS), default: 'asterias', help: 'Hvert motiv er sporet strek for strek fra en gammel tegning i en bok: pigghudene fra Edward Forbes (1841), alger og andre dyr fra William Henry Harvey (1849), og krepsdyrene fra K. Stephensen (1910). Ingenting er regnet ut eller pyntet på, og skyggene er tegnerens egne streker. Navnene er de som gjelder i dag. Lenke til hver original står under «Om algoritmen».' },
    ...tracedParams(),
    { key: 'seaSizePct', label: 'Størrelse (% av arket)', type: 'range', min: 20, max: 100, step: 1, default: 92 },
    { key: 'seaTurnDeg', label: 'Drei tegningen (°)', type: 'range', min: -180, max: 180, step: 1, default: 0, help: 'Tegningen dreies som den er, og fyller fortsatt arket.' },
  ],
};

export function generate({ boundsMm: b, params: p }) {
  const kind = SEA_KINDS.includes(p.species) ? p.species : SEA_KINDS[0];
  const d = seaPlate(kind);
  const size = Math.max(0.05, Math.min(1, (p.seaSizePct ?? 92) / 100));
  // Tegningen kan dreies som den er: rammen rundt den dreide tegningen skal fortsatt få plass på arket
  const turn = ((Number(p.seaTurnDeg) || 0) * Math.PI) / 180, cos = Math.cos(turn), sin = Math.sin(turn);
  const wide = Math.abs(d.w * cos) + Math.abs(d.h * sin), high = Math.abs(d.w * sin) + Math.abs(d.h * cos);
  const k = Math.min(b.w / wide, b.h / high) * size; // mm per enhet i sporingen
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const place = (s) => {
    const pl = new Array(s.length / 2);
    for (let i = 0; i < pl.length; i++) {
      const u = (s[2 * i] - d.w / 2) * k, v = (s[2 * i + 1] - d.h / 2) * k;
      pl[i] = [cx + u * cos - v * sin, cy + u * sin + v * cos];
    }
    return pl;
  };
  const traced = tracedStrokes(d, p, k);
  const made = { ...traced, ...joinedTraces(p, traced.lines, traced.joins) };
  return [
    { layerIndex: 0, name: 'Streker fra tegningen', color: SEA_ALGAE.includes(kind) ? ALGA : ANIMAL, polylines: made.lines.map(place) },
    { layerIndex: 1, name: 'Svarte flater', color: SEA_ALGAE.includes(kind) ? ALGA : ANIMAL, polylines: (made.dark ?? []).map(place) },
    { layerIndex: 2, name: 'Forbindelser over hull', color: '#c0392b', polylines: made.joins.map(place) },
  ].filter((l) => l.polylines.length);
}
