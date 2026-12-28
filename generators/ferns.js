// generators/ferns.js
// Bregner: tegnet etter hvordan arten er delt i finner og småfinner, eller lest fra et foto.

import { FERN_KINDS } from '../core/ferns.js';
import { withLatin } from '../core/latinNames.js';
import { leafMeta, leafSheet, isDrawn } from '../core/leafSheet.js';

const LABELS = {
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

export const meta = leafMeta({
  id: 'ferns',
  name: 'Bregner',
  starts: [
    { name: 'Ormetelg', params: {} },
    { name: 'Bregne med rull i spissen', params: { unfold: 55 } },
    { name: 'Rosett av strutseving', params: { species: 'ostrichFern', count: 7, layout: 'rosette', detail: '2' } },
    { name: 'Skogburkne med alle småfinnene', params: { species: 'ladyFern', detail: '4' } },
    { name: 'Undersiden med sporehoper', params: { species: 'polypody', sori: true } },
    { name: 'Bregne med spiraler', params: { species: 'maleFern', fantasy: 70 } },
    { name: 'Eget foto av en bregne', params: { source: 'photo' } },
  ],
  species: { key: 'species', label: 'Art', type: 'select', options: Object.keys(LABELS), labels: withLatin('ferns', LABELS), default: 'maleFern', onPick: { mixedFerns: { count: { min: 9 } } }, showIf: isDrawn, help: 'Formen på bladet og antall finner er anslag ut fra beskrivelser, ikke målinger.' },
  detail: { 1: 'Nivå 1: finnene som hele flater', 2: 'Nivå 2: også småfinnene', 3: 'Nivå 3: også midtnervene i dem', 4: 'Nivå 4: også nervene som deler seg i to' },
  own: [
    { key: 'unfold', label: 'Hvor utrullet bregna er (%)', type: 'range', min: 5, max: 100, step: 1, default: 100, showIf: isDrawn, help: 'Unge bregner er rullet sammen i spissen.' },
    { key: 'sori', label: 'Vis undersiden med sporehoper', type: 'checkbox', default: false, showIf: isDrawn, help: 'Sporehopene har ulik form og plass hos hver art. Strutseving har dem på egne, smale blader.' },
  ],
  sideLabel: 'Antall finner (% av det vanlige)',
  toothLabel: 'Tenner og bukter i kanten (%)',
  fieldLabel: 'Annenhver finne',
  net: false,
});

export const generate = leafSheet(FERN_KINDS);
