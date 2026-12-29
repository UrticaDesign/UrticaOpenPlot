// generators/leafVeins.js
// Blader: tegnet etter art, med nervene som bestemmer formen, eller lest fra et foto av et gjennomlyst blad.
// Bregnene har sin egen algoritme (generators/ferns.js).

import { withLatin } from '../core/latinNames.js';
import { leafMeta, leafSheet, isDrawn, isPhoto } from '../core/leafSheet.js';
import { LEAVES } from '../core/leafVeins.js';
import { LEAF_FILES } from '../core/tracedLeaves.js';

const LABELS = {
  // Sporet fra avtrykk av ekte blader (core/tracedLeaves.js)
  tracedBirch: 'Hengebjørk: ekte blad, sporet fra et avtrykk',
  tracedDownyBirch: 'Bjørk: ekte blad, sporet fra et avtrykk',
  tracedOak: 'Sommereik: ekte blad, sporet fra et avtrykk',
  tracedBeech: 'Bøk: ekte blad, sporet fra et avtrykk',
  tracedHazel: 'Hassel: ekte blad, sporet fra et avtrykk',
  tracedAlder: 'Svartor: ekte blad, sporet fra et avtrykk',
  tracedGoatWillow: 'Selje: ekte blad, sporet fra et avtrykk',
  tracedAspen: 'Osp: ekte blad, sporet fra et avtrykk',
  tracedLime: 'Lind: ekte blad, sporet fra et avtrykk',
  tracedElm: 'Alm: ekte blad, sporet fra et avtrykk',
  tracedMaple: 'Spisslønn: ekte blad, sporet fra et avtrykk',
  tracedAsh: 'Ask: ekte blad, sporet fra et avtrykk',
  tracedRowan: 'Rogn: ekte blad, sporet fra et avtrykk',
  tracedChestnut: 'Hestekastanje: ett ekte småblad, sporet fra et avtrykk',
  // Regnet ut etter bladform og nervetype (core/leafVeins.js)
  birch: 'Hengebjørk: spisst blad med doble tenner',
  beech: 'Bøk: ovalt blad med bølget kant',
  oak: 'Sommereik: blad med runde fliker',
  hazel: 'Hassel: bredt blad med spiss',
  alder: 'Svartor: rundt blad med hakk i toppen',
  lime: 'Lind: hjerteformet blad',
  maple: 'Spisslønn: håndnervet blad med fliker',
  willow: 'Pil: smalt blad',
  aspen: 'Osp: nesten rundt blad med buet kant',
  elm: 'Alm: tannet blad med skjev grunn',
  rowan: 'Rogn: blad delt i småblader',
  ash: 'Ask: blad delt i store småblader',
  chestnut: 'Hestekastanje: sju småblader i en vifte',
  ginkgo: 'Ginkgo: vifte der nervene deler seg i to',
  monstera: 'Monstera: spalter og hull',
  waterlily: 'Hvit nøkkerose: rundt flyteblad',
  lily: 'Liljekonvall: buenervet blad',
  mixed: 'Ulike blader på samme ark',
};

export const meta = leafMeta({
  id: 'leafVeins',
  name: 'Blader',
  starts: [
    { name: 'Ekte bjørkeblad', params: {} },
    { name: 'Ekte eikeblad med hele nervenettet', params: { species: 'tracedOak', tracedCoarsePct: 0 } },
    { name: 'Eikeblad med skjeve fliker', params: { species: 'oak', skewPct: 150, localPct: 150 } },
    { name: 'Lønneblad med fint nett', params: { species: 'maple', detail: '4' } },
    { name: 'Kvist med bøkeblader', params: { species: 'beech', count: 9, layout: 'twig' } },
    { name: 'Krans av blader', params: { species: 'mixed', count: 12, layout: 'wreath', detail: '2' } },
    { name: 'Eget foto av et blad', params: { source: 'photo' } },
  ],
  species: { key: 'species', label: 'Art', type: 'select', options: Object.keys(LABELS), labels: withLatin('leafVeins', LABELS), default: 'tracedBirch', onPick: { mixed: { count: { min: 9 } } }, showIf: (p) => !isPhoto(p), help: 'De første bladene er sporet fra avtrykk av ekte blader: omriss og nerver er bladets egne. I de andre er formen og antall nerver anslag ut fra beskrivelser, og de kan formes med valgene under.' },
  detail: { 1: 'Nivå 1: omriss og hovednerve', 2: 'Nivå 2: også sidenervene', 3: 'Nivå 3: også tverrnervene', 4: 'Nivå 4: også det fine nettet' },
  own: [
    { key: 'skewPct', label: 'Ulikhet mellom de to halvdelene (% av det vanlige for arten)', type: 'range', min: 0, max: 200, step: 5, default: 100, showIf: isDrawn, help: '0 gir to like halvdeler. Hver art har sin egen skjevhet: alm og lind er skjeve ved stilken, og hos eik sitter flikene annenhver gang.' },
    { key: 'localPct', label: 'Lokale skjevheter (% av det vanlige for arten)', type: 'range', min: 0, max: 200, step: 5, default: 100, showIf: isDrawn, help: 'Små feil her og der: en flik som er kortere, en tann som mangler plass, og nerver med ujevn avstand.' },
    { key: 'wavePct', label: 'Bølger i bladet (%)', type: 'range', min: 0, max: 100, step: 1, default: 20, showIf: isDrawn, help: 'Bladet ligger ikke helt flatt, så kanten løfter og senker seg.' },
  ],
  sideLabel: 'Antall sidenerver (% av det vanlige)',
  toothLabel: 'Tenner og fliker (%)',
  fieldLabel: 'Annethvert felt mellom sidenervene',
  net: true,
});

// De sporede bladene hentes når de velges (core/tracedData.js)
meta.traced = { folder: 'leafPlates', key: 'species', files: LEAF_FILES, when: (p) => !isPhoto(p) };

export const generate = leafSheet(Object.keys(LEAVES));
