// generators/coats.js
// Pels: striper, ruter og flekker hos navngitte dyr, tegnet hår for hår, med omriss eller med fyll.

import { COATS, COAT_KINDS, coat, coatShapes, fur } from '../core/coats.js';
import { clipPolyline } from '../core/clipper.js';
import { valueAt } from '../core/heightField.js';
import { withLatin } from '../core/latinNames.js';
import { fillFields, naturePattern } from '../core/naturePattern.js';
import { createNoise } from '../core/noise.js';
import { createRng } from '../core/prng.js';

const LABELS = {
  plains: 'Steppesebra: brede striper med skyggestriper', grevy: 'Grevysebra: smale, tette striper', mountain: 'Fjellsebra: middels brede striper', tiger: 'Tiger: spisse, brutte striper',
  reticulated: 'Nettsjiraff: store ruter med smale, lyse linjer', masai: 'Masaisjiraff: flekker med fliker', leopard: 'Leopard: rosetter', jaguar: 'Jaguar: store rosetter med prikker i', cheetah: 'Gepard: små, hele flekker', snowleopard: 'Snøleopard: store, åpne ringer',
};
const striped = (p) => COATS[p.species]?.kind === 'stripes';
const haired = (p) => p.look !== 'outline';

export const meta = {
  id: 'coats',
  name: 'Pels',
  category: 'Natur',
  seedless: true, // «Variant av pelsen» bestemmer i stedet
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Sebra', params: {} },
    { name: 'Leopard', params: { species: 'leopard' } },
    { name: 'Sjiraff', params: { species: 'reticulated' } },
    { name: 'Tiger', params: { species: 'tiger', sizeMm: 24 } },
    { name: 'Gepard, bare omriss', params: { species: 'cheetah', look: 'outline' } },
    { name: 'Store jaguarrosetter', params: { species: 'jaguar', sizeMm: 34 } },
    { name: 'Fantasipels', params: { species: 'grevy', fantasy: 75, sizeMm: 24 } },
  ],
  params: [
    { key: 'species', label: 'Dyr', type: 'select', options: COAT_KINDS, labels: withLatin('coats', LABELS), default: 'plains', help: 'Mønsteret følger beskrivelser av dyret. Hvert dyr i naturen har sitt eget mønster, og det har hver variant her også.' },
    { key: 'look', label: 'Mønsteret tegnes med', type: 'select', options: ['fur', 'both', 'outline'], labels: { fur: 'Hår, uten omriss', both: 'Hår og omriss', outline: 'Bare omriss' }, default: 'fur' },
    {
      key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3', '4'],
      labels: { 1: 'Nivå 1: få, grove hår', 2: 'Nivå 2: tettere hår', 3: 'Nivå 3: også mellomtoner', 4: 'Nivå 4: også tynne hår i den lyse pelsen' }, default: '3', noRandom: true, showIf: haired,
      help: 'Nivå 1 passer til tykk tusj. Nivå 4 gir mange korte streker og tar lengst tid.',
    },
    { key: 'sizeMm', label: 'Størrelse på mønsteret (mm)', type: 'range', min: 5, max: 90, step: 1, default: 20 },
    { key: 'coatVariation', label: 'Variant av pelsen', type: 'range', min: 1, max: 99, step: 1, default: 1 },
    { key: 'fantasy', label: 'Fra virkelighet til fantasi (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, help: 'Stripene og hårene virvler, og flekkene får ringer inni seg.' },

    { type: 'heading', label: 'Form på mønsteret' },
    { key: 'angleDeg', label: 'Retning på mønsteret (°)', type: 'range', min: -90, max: 90, step: 1, default: 78 },
    { key: 'unevenPct', label: 'Naturlig variasjon (%)', type: 'range', min: 0, max: 200, step: 5, default: 100 },
    { key: 'forkPct', label: 'Striper som deler seg (%)', type: 'range', min: 0, max: 200, step: 5, default: 100, showIf: striped },
    { key: 'gradePct', label: 'Mindre mønster øverst eller nederst (%)', type: 'range', min: -100, max: 100, step: 5, default: 0, help: 'Over 0 blir mønsteret mindre nedover, som mot magen og beina. Under 0 blir det mindre oppover.' },

    { type: 'heading', label: 'Hårene' },
    { key: 'hairMm', label: 'Avstand mellom hårene (mm)', type: 'range', min: 0.3, max: 4, step: 0.05, default: 0.7, showIf: haired },
    { key: 'hairLengthMm', label: 'Lengde på hårene (mm)', type: 'range', min: 1.5, max: 25, step: 0.5, default: 5, showIf: haired },
    ...fillFields('coatFill'),
  ],
};

const LEVEL = { 1: 1.7, 2: 1.2, 3: 1, 4: 0.85 };

function make(p, b) {
  const seed = Math.round(p.coatVariation) * 71;
  const [rng, noise] = [createRng(seed), createNoise(seed)];
  const level = Number(p.detail);
  const q = coat(p.species, b, { size: p.sizeMm, angle: p.angleDeg - (striped(p) ? 0 : 60), uneven: p.unevenPct / 100, forks: p.forkPct / 100, grade: p.gradePct / 100, fantasy: p.fantasy / 100, rng, noise });
  const small = q.unit * q.unit * 0.004;
  const { rings, cells } = coatShapes(q.dark, small);
  const out = { main: [], dark: [], mid: [], light: [], cells };
  // Omrisset tegnes ikke langs rammen
  const inner = { x: b.x + 0.05, y: b.y + 0.05, w: b.w - 0.1, h: b.h - 0.1 };
  if (p.look !== 'fur') out.main = rings.flatMap((r) => clipPolyline(r, inner)).filter((pl) => pl.length > 2);
  if (!haired(p)) return out;
  const gap = p.hairMm * LEVEL[level];
  // Hårene er aldri så lange at de visker ut mønsteret
  const long = Math.min(p.hairLengthMm * (level === 1 ? 1.25 : 1), Math.max(1.5, q.unit * (COATS[p.species].kind === 'spots' ? 0.17 : 0.28)));
  // Rutene til sjiraffen er mørkest midt inne
  const keep = q.dome && level > 2 ? (x, y) => 0.72 + 0.28 * Math.min(1, valueAt(q.dark, x, y) / q.dome) : () => 1;
  out.dark = fur(q.dark, b, q.flow, { gap, length: long, rng, noise, keep });
  if (level > 2 && q.mid) {
    const free = { ...q.mid, data: q.mid.data.map((v, i) => Math.min(v, -q.dark.data[i] - 0.04)) };
    const inside = p.fantasy > 0 && COATS[p.species].kind === 'patches' ? q.mid : free;
    out.mid = fur(inside, b, q.flow, { gap: gap * 1.7, length: long, rng, noise });
  }
  if (level > 3) {
    const free = { ...q.dark, data: q.dark.data.map((v, i) => Math.min(-v - 0.1, q.mid ? -q.mid.data[i] + 0.02 : 1)) };
    out.light = fur(free, b, q.flow, { gap: gap * 3.4, length: long * 0.8, rng, noise });
  }
  return out;
}

const partsOf = (p) => [['main', 'Omriss'], ['dark', 'Mørk pels', COATS[p.species]?.kind === 'patches' ? COATS[p.species].color : '#2b2622'], ['mid', 'Mellomtone', COATS[p.species]?.kind === 'patches' ? '#4a2c1a' : COATS[p.species]?.color ?? '#9a8468'], ['light', 'Lys pels', '#b5a894']];

export const generate = (ctx) => naturePattern({ parts: partsOf(ctx.params), make, kind: 'coat', fillKey: 'coatFill', seedKey: 'coatVariation' })(ctx);
