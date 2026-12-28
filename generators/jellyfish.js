// generators/jellyfish.js
// Maneter (dansk: gopler): glassmanet eller vannmann, rød brennmanet, kompassmanet, lungemanet, kronemanet og
// sjøstikkelsbær. Hver av dem er sporet strek for strek fra en gammel pennetegning som er fri for opphavsrett
// (Urtica 27. des. 2026: «Skal alltid være trofast mot originalen og ikke stilisert»). Kildene med lenker står i
// generators/credits.js og vises under «Om algoritmen».

import { JELLY_KINDS, jellyfish } from '../core/jellyfish.js';

// Navnet som er gyldig i dag (GBIF, slått opp 27. og 28. des. 2026). Der tegningen har et eldre navn, står det etter.
const LABELS = {
  aurelia: 'Glassmanet eller vannmann (Aurelia aurita), fra siden',
  aureliaUnder: 'Glassmanet eller vannmann (Aurelia aurita), sett nedenfra',
  cyanea: 'Rød brennmanet (Cyanea capillata), klokka sett ovenfra',
  chrysaora: 'Kompassmanet (Chrysaora hysoscella), på tegningen «Chrysaora mediterranea»',
  rhizostoma: 'Lungemanet (Rhizostoma octopus)',
  periphylla: 'Kronemanet (Periphylla periphylla), på tegningen «Periphylla hyacinthina»',
  pleurobrachia: 'Sjøstikkelsbær (Pleurobrachia pileus), ungt dyr',
};
// Oppsett fra den første, beregnede utgaven av verktøyet hadde andre navn på artene
const OLD_NAMES = { moon: 'aurelia', lion: 'cyanea', blue: 'cyanea', compass: 'chrysaora', barrel: 'rhizostoma', crown: 'periphylla', gooseberry: 'pleurobrachia', mixed: 'aurelia' };
const COLOR = { aurelia: '#3d3a78', aureliaUnder: '#3d3a78', cyanea: '#8a3a26', chrysaora: '#6e3f22', rhizostoma: '#34467f', periphylla: '#7d2a1d', pleurobrachia: '#2f6f6a' };

export const meta = {
  id: 'jellyfish',
  name: 'Maneter',
  category: 'Natur',
  seedless: true, // ingenting er tilfeldig: tegningen følger originalen
  fileVariant: 'species',
  // En serie viser én manet i hver kopi, siden ingenting er tilfeldig
  series: () => ['species', JELLY_KINDS],
  maxLayers: 2,
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Vannmann fra siden', params: {} },
    { name: 'Vannmann nedenfra', params: { species: 'aureliaUnder' } },
    { name: 'Rød brennmanet ovenfra', params: { species: 'cyanea' } },
    { name: 'Kompassmanet', params: { species: 'chrysaora' } },
    { name: 'Lungemanet', params: { species: 'rhizostoma' } },
    { name: 'Kronemanet', params: { species: 'periphylla' } },
    { name: 'Sjøstikkelsbær', params: { species: 'pleurobrachia' } },
  ],
  params: [
    { key: 'species', label: 'Manet', type: 'select', options: JELLY_KINDS, labels: LABELS, default: 'aurelia', help: 'Hver manet er sporet strek for strek fra en gammel pennetegning i «Nordisches Plankton» (1903 og 1906). Ingenting er regnet ut eller pyntet på. Glassmanet heter også vannmann, og på dansk vandmand eller øregople. Lenke til hver original står under «Om algoritmen».' },
    {
      key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3'],
      labels: { 1: 'Nivå 1: bare strekene som henger sammen i store grupper', 2: 'Nivå 2: også de mindre gruppene', 3: 'Nivå 3: alle strekene fra tegningen' }, default: '3', noRandom: true,
      help: 'Nivået tar bort små, løse grupper av streker, aldri en strek som andre henger i. Nivå 3 trenger en tynn penn.',
    },
    { key: 'jellySizePct', label: 'Størrelse (% av arket)', type: 'range', min: 20, max: 100, step: 1, default: 92 },
    { key: 'jellyTurnDeg', label: 'Drei maneten (°)', type: 'range', min: -180, max: 180, step: 1, default: 0, help: 'Tegningen dreies som den er, og fyller fortsatt arket.' },
    {
      key: 'jellyJoin', label: 'Hull mellom streker', type: 'select', options: ['scan', 'ink', 'near'], default: 'ink',
      labels: { scan: 'Som i skannet: ingen hull lukkes', ink: 'Lukk der skannet viser blekk i hullet', near: 'Sammenhengende linjer: lukk også der en ende peker mot en strek like ved' },
      help: 'Gamle trykk har små brudd i strekene. Det midterste valget lukker bare brudd der skannet viser svakt blekk, så det er tryggest mot originalen. Det siste valget gjetter mer. Forbindelsene ligger i sitt eget lag med egen farge, så de kan ses for seg.',
    },
    { key: 'jellyJoinMm', label: 'Største hull som lukkes (mm, små ← → store)', type: 'range', min: 0.2, max: 6, step: 0.1, default: 1, showIf: (p) => p.jellyJoin === 'near' },
  ],
};

/** Oppsett fra den beregnede utgaven får maneten som svarer til det gamle valget. */
export function upgradeParams(p) {
  if (!OLD_NAMES[p.species]) return p;
  const species = p.species === 'moon' && p.view === 'top' ? 'aureliaUnder' : OLD_NAMES[p.species];
  return { ...p, species, detail: ['1', '2', '3'].includes(p.detail) ? p.detail : '3' };
}

export function generate({ boundsMm: b, params: raw }) {
  const p = upgradeParams(raw);
  const kind = JELLY_KINDS.includes(p.species) ? p.species : 'aurelia';
  const size = Math.max(0.05, Math.min(1, (p.jellySizePct ?? 92) / 100));
  const mode = ['scan', 'ink', 'near'].includes(p.jellyJoin) ? p.jellyJoin : 'ink';
  // Først bare målene, så forbindelsenes største lengde kan gis i bildepunkter
  const frame = jellyfish(kind, { detail: 1, join: 'scan' });
  // Tegningen kan dreies som den er: rammen rundt den dreide tegningen skal fortsatt få plass på arket
  const turn = (((Number(p.jellyTurnDeg) || 0) * Math.PI) / 180), cos = Math.cos(turn), sin = Math.sin(turn);
  const wide = Math.abs(frame.w * cos) + Math.abs(frame.h * sin), high = Math.abs(frame.w * sin) + Math.abs(frame.h * cos);
  const k = Math.min(b.w / wide, b.h / high) * size; // mm per bildepunkt
  const d = jellyfish(kind, { detail: Number(p.detail) || 3, join: mode, maxPx: (p.jellyJoinMm ?? 1) / k });
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const place = (line) => line.map(([x, y]) => {
    const u = (x - d.w / 2) * k, v = (y - d.h / 2) * k;
    return [cx + u * cos - v * sin, cy + u * sin + v * cos];
  });
  return [
    { layerIndex: 0, name: 'Streker fra tegningen', color: COLOR[kind], polylines: d.lines.map(place) },
    { layerIndex: 1, name: 'Forbindelser over hull', color: '#c0392b', polylines: d.joins.map(place) },
  ].filter((l) => l.polylines.length);
}
