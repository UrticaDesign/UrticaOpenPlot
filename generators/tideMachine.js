// generators/tideMachine.js
// Tidevannsmaskin, som Lord Kelvins fra 1872: trinser og tannhjul legger sammen syklusene fra månen og solen, og
// pennen tegner flo og fjære. Datoen bestemmer hvor månen og solen står, så springflo kommer ved nymåne og fullmåne.
// Høydene er Kartverkets tall for et sted i Norge, eller eksempler på hvordan tidevannet kan arte seg.

import { hideBehind, onLayers, TAU } from '../core/machine.js';
import { tideHeight, parseDay } from '../core/tides.js';
import { HARBOURS, harbourTide } from '../core/tideHarbours.js';

const DAY = 86400000;
const TYPES = {
  semi: { M2: 1, S2: 0.38, N2: 0.2, K1: 0.07, O1: 0.05, M4: 0.02 },
  mixed: { M2: 0.6, S2: 0.16, N2: 0.13, K1: 0.4, O1: 0.25, M4: 0.02 },
  daily: { M2: 0.05, S2: 0.02, N2: 0.01, K1: 0.45, O1: 0.42, M4: 0 },
  shallow: { M2: 0.7, S2: 0.22, N2: 0.13, K1: 0.07, O1: 0.06, M4: 0.24 },
};
/** Den høyeste floa i cm på noe av stedene, over middelvann. */
const HIGHEST = 170;
const own = { tide: 'custom' };

export const meta = {
  id: 'tideMachine',
  name: 'Tidevannsmaskin (flo og fjære)',
  category: 'Tegnemaskiner',
  seedless: true,
  // Én kopi for hvert sted, eller for hver måned framover
  series: (p) => {
    if (p.tide === 'harbour') return ['harbour', Object.keys(HARBOURS)];
    const from = new Date(parseDay(p.startDate) ?? Date.UTC(2027, 0, 1));
    return ['startDate', Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + i, 1)).toISOString().slice(0, 10))];
  },
  fileVariant: ['harbour', 'tide'],
  starts: [
    { name: 'En måned, dag for dag', params: {} },
    { name: 'Et år i ring', params: { layout: 'ring', days: 365, perTurn: 29.5, tide: 'mixed' } },
    { name: 'Én lang papirremse', params: { layout: 'strip', days: 60, rows: 6, tide: 'mixed' } },
    { name: 'Én flo i døgnet', params: { tide: 'daily', days: 58 } },
    { name: 'Lofoten, dag for dag', params: { tide: 'harbour', harbour: 'lofoten' } },
    { name: 'Et år i Oslo', params: { tide: 'harbour', harbour: 'oslo', layout: 'ring', days: 365, perTurn: 29.5 } },
  ],
  params: [
    { key: 'tide', label: 'Slags tidevann', type: 'select', options: ['semi', 'mixed', 'daily', 'shallow', 'harbour', 'custom'], labels: { harbour: 'Et ekte sted i Norge', semi: 'To like floer i døgnet', mixed: 'To ulike floer i døgnet', daily: 'Én flo i døgnet', shallow: 'Grunt vann (skjev bølge)', custom: 'Egne høyder' }, default: 'semi', help: 'Ekte steder er regnet ut fra Kartverkets tall. De andre er eksempler. Må ikke brukes til sjøs.' },
    { key: 'harbour', noRandom: true, label: 'Sted', type: 'select', options: Object.keys(HARBOURS), labels: Object.fromEntries(Object.entries(HARBOURS).map(([k, v]) => [k, v.name])), default: 'bergen', showIf: { tide: 'harbour' } },
    { key: 'sameScale', noRandom: true, label: 'Samme målestokk for alle stedene', type: 'checkbox', default: false, showIf: { tide: 'harbour' }, help: 'Forskjellen mellom flo og fjære er liten i Oslo og stor i Lofoten. Slå på for å sammenligne stedene.' },
    { key: 'startDate', label: 'Fra dato (år-måned-dag)', type: 'text', default: '2027-01-01', help: 'Datoen styrer månen og solen, så de høyeste floene kommer rundt nymåne og fullmåne. Fortid og framtid går like bra.' },
    { key: 'days', label: 'Antall dager', type: 'range', min: 2, max: 366, step: 1, default: 59 },
    { key: 'layout', label: 'Oppsett', type: 'select', options: ['days', 'strip', 'ring'], labels: { days: 'Én linje per døgn', strip: 'Papirremse i rader', ring: 'Spiral' }, default: 'days' },
    { key: 'rows', label: 'Antall rader', type: 'range', min: 1, max: 30, step: 1, default: 8, showIf: { layout: 'strip' } },
    { key: 'perTurn', label: 'Dager per runde', type: 'range', min: 1, max: 60, step: 0.5, default: 14.5, showIf: { layout: 'ring' } },
    { key: 'heightMm', label: 'Høyde på bølgene (mm)', type: 'range', min: 1, max: 60, step: 0.5, default: 13 },
    { key: 'hide', label: 'Skjul linjer bak de fremre', type: 'checkbox', default: true, showIf: { layout: 'days' } },
    { type: 'heading', label: 'Egne høyder' },
    { key: 'm2', label: 'Månen, to ganger i døgnet (M2)', type: 'range', min: 0, max: 100, step: 1, default: 70, showIf: own },
    { key: 's2', label: 'Solen, to ganger i døgnet (S2)', type: 'range', min: 0, max: 100, step: 1, default: 30, showIf: own },
    { key: 'n2', label: 'Månens avstand (N2)', type: 'range', min: 0, max: 100, step: 1, default: 15, showIf: own },
    { key: 'k1', label: 'Sol og måne, én gang i døgnet (K1)', type: 'range', min: 0, max: 100, step: 1, default: 25, showIf: own },
    { key: 'o1', label: 'Månen, én gang i døgnet (O1)', type: 'range', min: 0, max: 100, step: 1, default: 18, showIf: own },
    { key: 'm4', label: 'Grunt vann (M4)', type: 'range', min: 0, max: 100, step: 1, default: 0, showIf: own },
  ],
};

export function generate({ boundsMm: b, params: p }) {
  const { heights, lags } = p.tide === 'harbour' ? harbourTide(p.harbour) : { heights: TYPES[p.tide] || { M2: p.m2, S2: p.s2, N2: p.n2, K1: p.k1, O1: p.o1, M4: p.m4 } };
  const start = parseDay(p.startDate) ?? Date.UTC(2027, 0, 1);
  const days = Math.round(p.days);
  const level = (day) => tideHeight(start + day * DAY, heights, lags);
  let peak = 1e-9;
  for (let i = 0; i <= days * 48; i++) peak = Math.max(peak, Math.abs(level(i / 48)));
  if (p.tide === 'harbour' && p.sameScale) peak = Math.max(peak, HIGHEST);
  const h = (day) => level(day) / peak;
  if (p.layout === 'ring') {
    const [cx, cy, R] = [b.x + b.w / 2, b.y + b.h / 2, (Math.min(b.w, b.h) / 2) * 0.98];
    const turns = days / p.perTurn;
    const hole = R * 0.2;
    // Bølgene kan ikke være høyere enn plassen mellom to runder tillater uten at spiralen blir et nøste
    const amp = Math.min(p.heightMm, R * 0.3, Math.max(1.2, ((R - hole) / turns) * 1.5));
    const n = Math.min(60000, Math.max(days * 48, Math.ceil(turns * 720)));
    const pl = Array.from({ length: n + 1 }, (_, i) => {
      const day = (i / n) * days;
      const a = (day / p.perTurn) * TAU - Math.PI / 2;
      const r = hole + amp + ((R - hole - 2 * amp) * i) / n + h(day) * amp;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    });
    return onLayers([[pl]], false, 'Tidevann');
  }
  const rows = p.layout === 'days' ? days : Math.round(p.rows);
  const span = days / rows;
  const amp = Math.min(p.heightMm, b.h / 2 - 1, p.layout === 'strip' ? (b.h / rows / 2) * 0.95 : Infinity);
  const N = Math.min(2400, Math.max(240, Math.ceil(span * 60)));
  const lines = [];
  for (let r = 0; r < rows; r++) {
    const y = p.layout === 'strip' ? b.y + (b.h / rows) * (r + 0.5) : b.y + amp + ((b.h - 2 * amp) * r) / Math.max(1, rows - 1);
    lines.push(Array.from({ length: N + 1 }, (_, i) => [b.x + (b.w * i) / N, y - h((r + i / N) * span) * amp]));
  }
  if (p.layout !== 'days' || !p.hide) return onLayers([lines], false, 'Tidevann');
  // Det siste døgnet ligger foran
  return onLayers([hideBehind(lines)], false, 'Tidevann');
}
