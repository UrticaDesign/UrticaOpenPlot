// generators/wildPlants.js
// Vanlige ville planter: svartsøtvier, slyngsøtvier, hestehov, kongslys, svarthyll, løvetann, groblad, smalkjempe,
// tusenfryd, røsslyng, markjordbær, kornvalmue og kornblom, fjorten nordiske planter fra Flora Danica (1761–1771),
// og 21 planter omtolket fra de malte plansjene i Lindmans «Billeder af Nordens Flora» (1901 og 1917).
// Hver tegning er sporet strek for strek fra et gammelt tresnitt, trestikk eller kobberstikk som er fri for opphavsrett
// (Urtica 27. des. 2026: «Skal alltid være trofast mot originalen og ikke stilisert»).
// Kildene med lenker står i generators/credits.js og vises under «Om algoritmen».

import { WILD_PLANTS, WILD_PLANT_KINDS, wildPlant } from '../core/wildPlants.js';
import { withLatin } from '../core/latinNames.js';

// Navnene er de som brukes i dag (Artsdatabanken og GBIF, slått opp 28. des. 2026). Navnet i den gamle boka står
// bare i kildene. Det latinske navnet settes inn av withLatin().
const LABELS = {
  nigrumFuchs: 'Svartsøtvier: hele planten med rot, tresnitt fra 1542',
  nigrumFitch: 'Svartsøtvier: skudd med blomster og bær',
  dulcamaraFitch: 'Slyngsøtvier: skudd med blomster og bær',
  tussilagoFuchs: 'Hestehov: blader, blomster og rot, tresnitt fra 1542',
  thapsusFuchs: 'Filtkongslys: hele planten med rot, tresnitt fra 1542',
  verbascumNigrumFuchs: 'Mørkkongslys: hele planten med rot, tresnitt fra 1542',
  sambucusFuchs: 'Svarthyll: busk med blomster og bær, tresnitt fra 1542',
  taraxacumFuchs: 'Løvetann: hele planten med rot, tresnitt fra 1542',
  plantagoMajorFuchs: 'Groblad: hele planten med rot, tresnitt fra 1542',
  plantagoLanceolataFuchs: 'Smalkjempe: hele planten med rot, tresnitt fra 1542',
  bellisFuchs: 'Tusenfryd: hele planten med rot, tresnitt fra 1542',
  callunaFuchs: 'Røsslyng: hele planten med rot, tresnitt fra 1542',
  fragariaFuchs: 'Markjordbær: hele planten med blomster og bær, tresnitt fra 1542',
  papaverFuchs: 'Kornvalmue: hele planten med rot, tresnitt fra 1542',
  cyanusFuchs: 'Kornblom: hele planten med rot, tresnitt fra 1542',
  rubusChamaemorusFD: 'Molte: kobberstikk fra Flora Danica, 1761',
  cornusSuecicaFD: 'Skrubbær: kobberstikk fra Flora Danica, 1761',
  vacciniumVitisIdaeaFD: 'Tyttebær: kobberstikk fra Flora Danica, 1761',
  geraniumSylvaticumFD: 'Skogstorkenebb: kobberstikk fra Flora Danica, 1764',
  parisQuadrifoliaFD: 'Firblad: kobberstikk fra Flora Danica, 1764',
  vacciniumUliginosumFD: 'Blokkebær: kobberstikk fra Flora Danica, 1765',
  epilobiumFD: 'Geitrams: kobberstikk fra Flora Danica, 1766',
  maianthemumFD: 'Maiblom: kobberstikk fra Flora Danica, 1766',
  callaFD: 'Myrkongle: kobberstikk fra Flora Danica, 1769',
  veronicaChamaedrysFD: 'Tveskjeggveronika: kobberstikk fra Flora Danica, 1769',
  irisPseudacorusFD: 'Sverdlilje: kobberstikk fra Flora Danica, 1770',
  anemoneNemorosaFD: 'Hvitveis: kobberstikk fra Flora Danica, 1771',
  rosaCaninaFD: 'Steinnype: kobberstikk fra Flora Danica, 1771',
  lychnisFD: 'Hanekam: kobberstikk fra Flora Danica, 1771',
  leucanthemumLindman: 'Prestekrage: omtolket fra malt plansje hos Lindman, 1901',
  vacciniumMyrtillusLindman: 'Blåbær: omtolket fra malt plansje hos Lindman, 1901',
  calthaLindman: 'Soleihov: omtolket fra malt plansje hos Lindman, 1901',
  anemoneNemorosaLindman: 'Hvitveis: omtolket fra malt plansje hos Lindman, 1901',
  jacobaeaLindman: 'Landøyda: omtolket fra malt plansje hos Lindman, 1901',
  solidagoLindman: 'Gullris: omtolket fra malt plansje hos Lindman, 1901',
  viburnumLindman: 'Krossved: omtolket fra malt plansje hos Lindman, 1901',
  primulaVerisLindman: 'Marianøkleblom: omtolket fra malt plansje hos Lindman, 1901',
  ranunculusAcrisLindman: 'Engsoleie: omtolket fra malt plansje hos Lindman, 1901',
  hepaticaLindman: 'Blåveis: omtolket fra malt plansje hos Lindman, 1901',
  trolliusLindman: 'Ballblom: omtolket fra malt plansje hos Lindman, 1901',
  aquilegiaLindman: 'Akeleie: omtolket fra malt plansje hos Lindman, 1901',
  oxalisLindman: 'Gjøksyre: omtolket fra malt plansje hos Lindman, 1901',
  lotusLindman: 'Tiriltunge: omtolket fra malt plansje hos Lindman, 1917',
  trifoliumPratenseLindman: 'Rødkløver: omtolket fra malt plansje hos Lindman, 1917',
  rubusIdaeusLindman: 'Bringebær: omtolket fra malt plansje hos Lindman, 1917',
  rubusSaxatilisLindman: 'Teiebær: omtolket fra malt plansje hos Lindman, 1917',
  lythrumLindman: 'Kattehale: omtolket fra malt plansje hos Lindman, 1917',
  convallariaLindman: 'Liljekonvall: omtolket fra malt plansje hos Lindman, 1917',
  nartheciumLindman: 'Rome: omtolket fra malt plansje hos Lindman, 1917',
  cypripediumLindman: 'Marisko: omtolket fra malt plansje hos Lindman, 1917',
};
const GREEN = '#2f5d34';
// Kobberstikkene fra Flora Danica har også omrisset av formen (laget av tools/clean_plate.py)
const hasOutline = (p) => /FD$/.test(p.species ?? '');
const outlineOnly = (p) => hasOutline(p) && p.wildLook === 'outline';

export const meta = {
  id: 'wildPlants',
  name: 'Vanlige planter',
  category: 'Natur',
  seedless: true, // ingenting er tilfeldig: tegningen følger originalen
  fileVariant: 'species',
  // En serie viser én tegning i hver kopi, siden ingenting er tilfeldig
  series: () => ['species', WILD_PLANT_KINDS],
  traced: { folder: 'plantPlates', key: 'species' }, // strekene hentes når tegningen velges (core/tracedData.js)
  maxLayers: 2,
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Svartsøtvier, hele planten', params: {} },
    { name: 'Slyngsøtvier, skudd', params: { species: 'dulcamaraFitch' } },
    { name: 'Hestehov', params: { species: 'tussilagoFuchs' } },
    { name: 'Filtkongslys', params: { species: 'thapsusFuchs' } },
    { name: 'Svarthyll', params: { species: 'sambucusFuchs' } },
    { name: 'Hvitveis', params: { species: 'anemoneNemorosaFD' } },
    { name: 'Tyttebær', params: { species: 'vacciniumVitisIdaeaFD' } },
  ],
  closeGaps: (p) => (p.wildJoin === 'near' ? p.wildJoinMm ?? 0.6 : 0),
  params: [
    { key: 'species', label: 'Plante', type: 'select', options: WILD_PLANT_KINDS, labels: withLatin('wildPlants', LABELS), default: 'nigrumFuchs', help: 'Hver tegning er sporet strek for strek fra et gammelt tresnitt, trestikk eller kobberstikk: Leonhart Fuchs (1542), Flora Danica (1761–1771) og W. H. Fitch (1880). Kobberstikkene har svært mange fine streker og trenger en tynn penn. Plantene hos Lindman (1901 og 1917) er omtolket fra malte plansjer: de trykte linjene under fargen er fulgt og bundet sammen, så det blir få penneløft. Lenke til hver original står under «Om algoritmen».' },
    {
      key: 'wildLook', label: 'Streker', type: 'select', options: ['all', 'outline'], default: 'all', noRandom: true, showIf: hasOutline,
      labels: { all: 'Alle strekene fra kobberstikket', outline: 'Bare omriss: få linjer, rask å tegne' },
      help: 'Et kobberstikk tegner bladene med tett skravering og har mange tusen streker. «Bare omriss» følger kanten av formen strekene fyller i originalen. Det gir få linjer, men nervene og skyggene er ikke med.',
    },
    {
      key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3'], showIf: (p) => !outlineOnly(p),
      labels: { 1: 'Nivå 1: bare strekene som henger sammen i store grupper', 2: 'Nivå 2: også de mindre gruppene', 3: 'Nivå 3: alle strekene fra tegningen' }, default: '3', noRandom: true,
      help: 'Nivået tar bort små, løse grupper av streker, aldri en strek som andre henger i. Nivå 3 trenger en tynn penn.',
    },
    { key: 'wildSizePct', label: 'Størrelse (% av arket)', type: 'range', min: 20, max: 100, step: 1, default: 96 },
    { key: 'wildTurnDeg', label: 'Drei tegningen (°)', type: 'range', min: -180, max: 180, step: 1, default: 0, help: 'Tegningen dreies som den er, og fyller fortsatt arket.' },
    {
      key: 'wildJoin', label: 'Hull mellom streker', type: 'select', options: ['scan', 'ink', 'near'], default: 'near', showIf: (p) => !outlineOnly(p),
      labels: { scan: 'Som i skannet: ingen hull lukkes', ink: 'Lukk der skannet viser blekk i hullet', near: 'Sammenhengende linjer: lukk også der en ende peker mot en strek like ved' },
      help: 'Gamle trykk har små brudd i strekene. Det midterste valget lukker bare brudd der skannet viser svakt blekk, så det er tryggest mot originalen. Det siste valget lukker også små hull der en strek peker mot en annen, så pennen løfter sjeldnere. I de to første valgene ligger forbindelsene i sitt eget lag med egen farge.',
    },
    { key: 'wildJoinMm', label: 'Største hull som lukkes (mm, små ← → store)', type: 'range', min: 0.2, max: 6, step: 0.1, default: 0.6, showIf: (p) => p.wildJoin === 'near' && !outlineOnly(p) },
  ],
};

export function generate({ boundsMm: b, params: p }) {
  const kind = WILD_PLANT_KINDS.includes(p.species) ? p.species : 'nigrumFuchs';
  const size = Math.max(0.05, Math.min(1, (p.wildSizePct ?? 96) / 100));
  const mode = ['scan', 'ink', 'near'].includes(p.wildJoin) ? p.wildJoin : 'near';
  const frame = WILD_PLANTS[kind];
  // Tegningen kan dreies som den er: rammen rundt den dreide tegningen skal fortsatt få plass på arket
  const turn = (((Number(p.wildTurnDeg) || 0) * Math.PI) / 180), cos = Math.cos(turn), sin = Math.sin(turn);
  const wide = Math.abs(frame.w * cos) + Math.abs(frame.h * sin), high = Math.abs(frame.w * sin) + Math.abs(frame.h * cos);
  const k = Math.min(b.w / wide, b.h / high) * size; // mm per bildepunkt
  const whole = outlineOnly({ ...p, species: kind }) && frame.outline;
  const d = whole
    ? { w: frame.w, h: frame.h, joins: [], lines: frame.outline.map((s) => Array.from({ length: s.length / 2 }, (_, i) => [s[2 * i], s[2 * i + 1]])) }
    : wildPlant(kind, { detail: Number(p.detail) || 3, join: mode, maxPx: (p.wildJoinMm ?? 0.6) / k });
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const place = (line) => line.map(([x, y]) => {
    const u = (x - d.w / 2) * k, v = (y - d.h / 2) * k;
    return [cx + u * cos - v * sin, cy + u * sin + v * cos];
  });
  return [
    { layerIndex: 0, name: whole ? 'Omriss av formen i tegningen' : 'Streker fra tegningen', color: GREEN, polylines: (mode === 'near' ? [...d.lines, ...d.joins] : d.lines).map(place) },
    { layerIndex: 1, name: 'Forbindelser over hull', color: '#c0392b', polylines: mode === 'near' ? [] : d.joins.map(place) },
  ].filter((l) => l.polylines.length);
}
