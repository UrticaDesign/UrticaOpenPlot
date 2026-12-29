// generators/jellyfish.js
// Maneter (dansk: gopler): glassmanet eller vannmann, rød brennmanet, lungemanet, kronemanet og
// sjøstikkelsbær. Hver av dem er sporet strek for strek fra en gammel pennetegning som er fri for opphavsrett
// (Urtica 27. des. 2026: «Skal alltid være trofast mot originalen og ikke stilisert»). Kildene med lenker står i
// generators/credits.js og vises under «Om algoritmen».

import { JELLY_KINDS, jellyPlate } from '../core/jellyfish.js';
import { withLatin } from '../core/latinNames.js';
import { tracedParams, tracedStrokes, joinedTraces, tracedGapMm } from '../core/tracedPlate.js';

// Navnet som er gyldig i dag (GBIF, slått opp 27. og 28. des. 2026). Navnet i den gamle boka står bare i kildene.
const LABELS = {
  aurelia: 'Glassmanet eller vannmann, fra siden',
  aureliaUnder: 'Glassmanet eller vannmann, sett nedenfra',
  cyanea: 'Rød brennmanet, klokka sett ovenfra',
  rhizostoma: 'Lungemanet',
  periphylla: 'Kronemanet',
  pleurobrachia: 'Sjøstikkelsbær eller kulekammanet, ungt dyr',
};
// Oppsett fra den første, beregnede utgaven av verktøyet hadde andre navn på artene
const OLD_NAMES = { moon: 'aurelia', lion: 'cyanea', blue: 'cyanea', compass: 'aurelia', barrel: 'rhizostoma', crown: 'periphylla', gooseberry: 'pleurobrachia', mixed: 'aurelia' };
const COLOR = { aurelia: '#3d3a78', aureliaUnder: '#3d3a78', cyanea: '#8a3a26', rhizostoma: '#34467f', periphylla: '#7d2a1d', pleurobrachia: '#2f6f6a' };

export const meta = {
  id: 'jellyfish',
  name: 'Maneter',
  category: 'Natur',
  seedless: true, // ingenting er tilfeldig: tegningen følger originalen
  fileVariant: 'species',
  // En serie viser én manet i hver kopi, siden ingenting er tilfeldig
  series: () => ['species', JELLY_KINDS],
  traced: { folder: 'jellyfishPlates', key: 'species' }, // strekene hentes når maneten velges (core/tracedData.js)
  maxLayers: 2,
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Vannmann fra siden', params: {} },
    { name: 'Vannmann nedenfra', params: { species: 'aureliaUnder' } },
    { name: 'Rød brennmanet ovenfra', params: { species: 'cyanea' } },
    { name: 'Lungemanet', params: { species: 'rhizostoma' } },
    { name: 'Kronemanet', params: { species: 'periphylla' } },
    { name: 'Sjøstikkelsbær', params: { species: 'pleurobrachia' } },
  ],
  closeGaps: tracedGapMm,
  params: [
    { key: 'species', label: 'Manet', type: 'select', options: JELLY_KINDS, labels: withLatin('jellyfish', LABELS), default: 'aurelia', help: 'Hver manet er sporet strek for strek fra en gammel pennetegning i «Nordisches Plankton» (1903 og 1906). Ingenting er regnet ut eller pyntet på. Glassmanet heter også vannmann, og på dansk vandmand eller øregople. Lenke til hver original står under «Om algoritmen».' },
    ...tracedParams(),
    { key: 'jellySizePct', label: 'Størrelse (% av arket)', type: 'range', min: 20, max: 100, step: 1, default: 92 },
    { key: 'jellyTurnDeg', label: 'Drei maneten (°)', type: 'range', min: -180, max: 180, step: 1, default: 0, help: 'Tegningen dreies som den er, og fyller fortsatt arket.' },
  ],
};

// Oppsett fra før de felles glidebryterne: nivå 1–3 og valget for hull svarer omtrent til disse
const OLD_DETAIL = { 1: 70, 2: 35, 3: 0 };
const OLD_JOIN = { scan: 0, ink: 20, near: 60 };

/** Eldre oppsett får maneten og glidebryterne som svarer til de gamle valgene. */
export function upgradeParams(p) {
  let out = p;
  if (OLD_NAMES[p.species]) out = { ...out, species: p.species === 'moon' && p.view === 'top' ? 'aureliaUnder' : OLD_NAMES[p.species] };
  if (out.traceDetail === undefined && out.detail !== undefined) out = { ...out, traceDetail: OLD_DETAIL[Math.round(Number(out.detail))] ?? 0 };
  if (out.traceJoin === undefined && out.jellyJoin !== undefined) out = { ...out, traceJoin: OLD_JOIN[out.jellyJoin] ?? 20 };
  return out;
}

export function generate({ boundsMm: b, params: raw }) {
  const p = upgradeParams(raw);
  const kind = JELLY_KINDS.includes(p.species) ? p.species : 'aurelia';
  const d = jellyPlate(kind);
  const size = Math.max(0.05, Math.min(1, (p.jellySizePct ?? 92) / 100));
  // Tegningen kan dreies som den er: rammen rundt den dreide tegningen skal fortsatt få plass på arket
  const turn = (((Number(p.jellyTurnDeg) || 0) * Math.PI) / 180), cos = Math.cos(turn), sin = Math.sin(turn);
  const wide = Math.abs(d.w * cos) + Math.abs(d.h * sin), high = Math.abs(d.w * sin) + Math.abs(d.h * cos);
  const k = Math.min(b.w / wide, b.h / high) * size; // mm per bildepunkt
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
  const drawn = { ...traced, ...joinedTraces(p, traced.lines, traced.joins) };
  return [
    { layerIndex: 0, name: 'Streker fra tegningen', color: COLOR[kind], polylines: drawn.lines.map(place) },
    { layerIndex: 1, name: 'Forbindelser over hull', color: '#c0392b', polylines: drawn.joins.map(place) },
  ].filter((l) => l.polylines.length);
}
