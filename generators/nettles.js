// generators/nettles.js
// Brennesler: stornesle (Urtica dioica) og smånesle (Urtica urens), med hele planter,
// skudd, blomster, frukt og brennhår. Hver tegning er sporet strek for strek fra et gammelt tresnitt eller trestikk
// som er fri for opphavsrett (Urtica 27. des. 2026: «Skal alltid være trofast mot originalen og ikke stilisert»).
// Kildene med lenker står i generators/credits.js og vises under «Om algoritmen».

import { NETTLES, NETTLE_KINDS, nettle } from '../core/nettles.js';
import { withLatin } from '../core/latinNames.js';

// Navnene er de som brukes i dag (Artsdatabanken og GBIF, slått opp 28. des. 2026). Navnet i den gamle boka står
// bare i kildene. Det latinske navnet settes inn av withLatin().
const LABELS = {
  dioicaFuchs: 'Stornesle: hele planten med rot, tresnitt fra 1542',
  urensFuchs: 'Smånesle: hele planten med rot, tresnitt fra 1542',
  urensFitch: 'Smånesle: skudd med blomster, og blomster forstørret',
  urensLemaout: 'Smånesle: toppen av et skudd',
  flowerMale: 'Nesle: hannblomst, forstørret',
  flowerFemale: 'Nesle: hunnblomst, forstørret',
  raceme: 'Nesle: blomsterklase med hann- og hunnblomster, forstørret',
  fruit: 'Nesle: frukt, hel og gjennomskåret',
  hairs: 'Stornesle: brennhår på bladet, sett i mikroskop',
  hairTip: 'Nesle: tuppen av et brennhår, sterkt forstørret',
};
const GREEN = '#2f5d34';

export const meta = {
  id: 'nettles',
  name: 'Brennesler',
  category: 'Natur',
  seedless: true, // ingenting er tilfeldig: tegningen følger originalen
  fileVariant: 'species',
  // En serie viser én tegning i hver kopi, siden ingenting er tilfeldig
  series: () => ['species', NETTLE_KINDS],
  traced: { folder: 'plantPlates', key: 'species' }, // strekene hentes når tegningen velges (core/tracedData.js)
  maxLayers: 2,
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Stornesle, hele planten', params: {} },
    { name: 'Smånesle, hele planten', params: { species: 'urensFuchs' } },
    { name: 'Smånesle, skudd', params: { species: 'urensLemaout' } },
    { name: 'Hannblomst', params: { species: 'flowerMale' } },
    { name: 'Brennhår', params: { species: 'hairs' } },
  ],
  closeGaps: (p) => (p.nettleJoin === 'near' ? p.nettleJoinMm ?? 0.6 : 0),
  params: [
    { key: 'species', label: 'Brennesle', type: 'select', options: NETTLE_KINDS, labels: withLatin('nettles', LABELS), default: 'dioicaFuchs', help: 'Hver tegning er sporet strek for strek fra et gammelt tresnitt eller trestikk: Leonhart Fuchs (1542), W. H. Fitch (1880), Le Maout og Decaisne (1876) og Kerner von Marilaun (1895). Ingenting er regnet ut eller pyntet på. Lenke til hver original står under «Om algoritmen».' },
    {
      key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3'],
      labels: { 1: 'Nivå 1: bare strekene som henger sammen i store grupper', 2: 'Nivå 2: også de mindre gruppene', 3: 'Nivå 3: alle strekene fra tegningen' }, default: '3', noRandom: true,
      help: 'Nivået tar bort små, løse grupper av streker, aldri en strek som andre henger i. Nivå 3 trenger en tynn penn.',
    },
    { key: 'nettleSizePct', label: 'Størrelse (% av arket)', type: 'range', min: 20, max: 100, step: 1, default: 96 },
    { key: 'nettleTurnDeg', label: 'Drei tegningen (°)', type: 'range', min: -180, max: 180, step: 1, default: 0, help: 'Tegningen dreies som den er, og fyller fortsatt arket.' },
    {
      key: 'nettleJoin', label: 'Hull mellom streker', type: 'select', options: ['scan', 'ink', 'near'], default: 'near',
      labels: { scan: 'Som i skannet: ingen hull lukkes', ink: 'Lukk der skannet viser blekk i hullet', near: 'Sammenhengende linjer: lukk også der en ende peker mot en strek like ved' },
      help: 'Gamle trykk har små brudd i strekene. Det midterste valget lukker bare brudd der skannet viser svakt blekk, så det er tryggest mot originalen. Det siste valget lukker også små hull der en strek peker mot en annen, så pennen løfter sjeldnere. I de to første valgene ligger forbindelsene i sitt eget lag med egen farge.',
    },
    { key: 'nettleJoinMm', label: 'Største hull som lukkes (mm, små ← → store)', type: 'range', min: 0.2, max: 6, step: 0.1, default: 0.6, showIf: (p) => p.nettleJoin === 'near' },
  ],
};

export function generate({ boundsMm: b, params: p }) {
  const kind = NETTLE_KINDS.includes(p.species) ? p.species : 'dioicaFuchs';
  const size = Math.max(0.05, Math.min(1, (p.nettleSizePct ?? 96) / 100));
  const mode = ['scan', 'ink', 'near'].includes(p.nettleJoin) ? p.nettleJoin : 'near';
  const frame = NETTLES[kind];
  // Tegningen kan dreies som den er: rammen rundt den dreide tegningen skal fortsatt få plass på arket
  const turn = (((Number(p.nettleTurnDeg) || 0) * Math.PI) / 180), cos = Math.cos(turn), sin = Math.sin(turn);
  const wide = Math.abs(frame.w * cos) + Math.abs(frame.h * sin), high = Math.abs(frame.w * sin) + Math.abs(frame.h * cos);
  const k = Math.min(b.w / wide, b.h / high) * size; // mm per bildepunkt
  const d = nettle(kind, { detail: Number(p.detail) || 3, join: mode, maxPx: (p.nettleJoinMm ?? 0.6) / k });
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const place = (line) => line.map(([x, y]) => {
    const u = (x - d.w / 2) * k, v = (y - d.h / 2) * k;
    return [cx + u * cos - v * sin, cy + u * sin + v * cos];
  });
  return [
    { layerIndex: 0, name: 'Streker fra tegningen', color: GREEN, polylines: (mode === 'near' ? [...d.lines, ...d.joins] : d.lines).map(place) },
    { layerIndex: 1, name: 'Forbindelser over hull', color: '#c0392b', polylines: mode === 'near' ? [] : d.joins.map(place) },
  ].filter((l) => l.polylines.length);
}
