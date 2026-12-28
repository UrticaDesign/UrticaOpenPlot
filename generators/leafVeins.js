// generators/leafVeins.js
// Blader: tegnet etter art, med nervene som bestemmer formen, eller lest fra et foto av et gjennomlyst blad.
// Bregnene har sin egen algoritme (generators/ferns.js).

import { withLatin } from '../core/latinNames.js';
import { leafMeta, leafSheet, isDrawn } from '../core/leafSheet.js';
import { LEAVES } from '../core/leafVeins.js';

const LABELS = {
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
    { name: 'Bjørkeblad', params: {} },
    { name: 'Eikeblad med skjeve fliker', params: { species: 'oak', skewPct: 150, localPct: 150 } },
    { name: 'Lønneblad med fint nett', params: { species: 'maple', detail: '4' } },
    { name: 'Kvist med bøkeblader', params: { species: 'beech', count: 9, layout: 'twig' } },
    { name: 'Krans av blader', params: { species: 'mixed', count: 12, layout: 'wreath', detail: '2' } },
    { name: 'Blad med ornamenter', params: { species: 'lime', detail: '2', fantasy: 100 } },
    { name: 'Eget foto av et blad', params: { source: 'photo' } },
  ],
  species: { key: 'species', label: 'Art', type: 'select', options: Object.keys(LABELS), labels: withLatin('leafVeins', LABELS), default: 'birch', onPick: { mixed: { count: { min: 9 } } }, showIf: isDrawn, help: 'Formen på bladet og antall nerver er anslag ut fra beskrivelser, ikke målinger.' },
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

export const generate = leafSheet(Object.keys(LEAVES));
