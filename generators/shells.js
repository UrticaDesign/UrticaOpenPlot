// generators/shells.js
// Skjell og sneglehus, sporet strek for strek fra kobberstikkene i Thomas Pennants «British Zoology» fra 1777
// (core/tracedShells.js), eller lest fra et foto. Nautilen har ingen sporet original og regnes ut etter hvordan den
// vokser (core/shells.js). Det gjør også de gamle utregnede skjellene, som bare eldre oppsett og lenker bruker.

import { gridSpots } from '../core/gridSpots.js';
import { fillFields, isDrawn, isPhoto, isShaped, naturePattern, photoFields } from '../core/naturePattern.js';
import { lightFields } from '../core/light.js';
import { createNoise } from '../core/noise.js';
import { surfaceGrows } from '../core/photoSurface.js';
import { createRng } from '../core/prng.js';
import { joinedTraces, tracedGapMm, tracedParams } from '../core/tracedPlate.js';
import { SHELL_FILES, TRACED_SHELLS, shellsOnSheet, tracedShells } from '../core/tracedShells.js';
import { SHELL_FANTASIES, SHELL_KINDS, SHELL_MARKS, SHELL_VIEWS, placeShell, shell } from '../core/shells.js';

const LABELS = {
  tracedScallop: 'Stort kamskjell (Pecten maximus)', tracedQueen: 'Harpeskjell (Aequipecten opercularis)', tracedCockle: 'Saueskjell (Cerastoderma edule): hjerteskjell med ribber', tracedMussel: 'Blåskjell (Mytilus edulis)',
  tracedOyster: 'Østers (Ostrea edulis)', tracedCyprine: 'Kuskjell (Arctica islandica)', tracedRazor: 'Slireskjell (Ensis siliqua): langt og smalt knivskjell', tracedGaper: 'Vanlig sandskjell (Mya arenaria)', tracedPearlmussel: 'Elvemusling (Margaritifera margaritifera): lever i elver',
  tracedLimpet: 'Albusnegl (Patella vulgata): albueskjell, sett ovenfra', tracedOrmer: 'Øresnegl (Haliotis tuberculata): flat, med en rad hull', tracedWhelk: 'Kongsnegl (Buccinum undatum)', tracedRedwhelk: 'Neptunea antiqua: stor havsnegl',
  tracedPeriwinkle: 'Storstrandsnegl (Littorina littorea)', tracedDogwhelk: 'Purpursnegl (Nucella lapillus)', tracedTower: 'Tårnsnegl (Turritellinella tricarinata)', tracedWentletrap: 'Trappesnegl (Epitonium clathrus)', tracedPelican: 'Pelikanfotsnegl (Aporrhais pespelecani)', tracedTopshell: 'Storkjeglesnegl (Calliostoma zizyphinum)',
  tracedSnail: 'Vinbergsnegl (Helix pomatia)', tracedGardensnail: 'Flekkbåndsnegl (Cornu aspersum): lever i hager', tracedPondsnail: 'Stordamsnegl (Lymnaea stagnalis): lever i dammer', tracedRamshorn: 'Storskivesnegl (Planorbarius corneus): flat ferskvannssnegl',
  tracedMixed: 'Ulike skjell og snegler på samme ark',
  scallop: 'Stort kamskjell (Pecten maximus): vifte med ører', cockle: 'Saueskjell (Cerastoderma edule): hvelvet, med mange ribber', mussel: 'Blåskjell (Mytilus edulis): lang og glatt', oyster: 'Østers (Ostrea edulis): ujevn, i mange lag', cyprine: 'Kuskjell (Arctica islandica): rund, med tette årslinjer', razor: 'Slireskjell (Ensis siliqua): lang og smal', limpet: 'Albusnegl (Patella vulgata): en flat kjegle',
  whelk: 'Kongsnegl (Buccinum undatum): høyt hus med folder', periwinkle: 'Storstrandsnegl (Littorina littorea): lite, spisst hus', dogwhelk: 'Purpursnegl (Nucella lapillus): tykt skall med lister', tower: 'Tårnsnegl (Turritellinella tricarinata): høyt og smalt, mange omganger', wentletrap: 'Trappesnegl (Epitonium clathrus): høye ribber på tvers', pelican: 'Pelikanfotsnegl (Aporrhais pespelecani): leppe med fingre', topshell: 'Storkjeglesnegl (Calliostoma zizyphinum): som en kjegle', snail: 'Vinbergsnegl, sett ovenfra (Helix pomatia)', nautilus: 'Nautil delt i to, med kamre (Nautilus pompilius)',
  mixed: 'Ulike skjell på samme ark',
};
// De utregnede skjellene er tatt ut av valgene fordi arten er sporet. Gamle oppsett og lenker tegner dem fortsatt.
const BUILT_OUT = [...SHELL_KINDS.filter((k) => k !== 'nautilus'), 'mixed'];
// Rundt et foto tegnes utregnede skjell. Et sporet valg gir da skjellet som ligner mest.
const LOOKALIKE = { queen: 'scallop', gaper: 'mussel', pearlmussel: 'mussel', ormer: 'limpet', redwhelk: 'whelk', gardensnail: 'snail', pondsnail: 'whelk', ramshorn: 'snail' };
const builtKind = (species) => (species === 'tracedMixed' ? 'mixed' : LOOKALIKE[SHELL_FILES[species]] ?? SHELL_FILES[species] ?? species);

const isTraced = (p) => !isPhoto(p) && String(p.species ?? '').startsWith('traced');
const isBuilt = (p) => isShaped(p) && !isTraced(p);
const solid = (p) => isBuilt(p) && builtKind(p.species) !== 'nautilus';
const drawnMany = (p) => !isPhoto(p) && p.count > 1;

export const meta = {
  id: 'shells',
  name: 'Skjell',
  category: 'Natur',
  maxLayers: 8, // fem deler, fyll, fiktiv del og skygge
  seedless: true, // «Variant av skjellet» bestemmer i stedet
  usesImage: isPhoto,
  wholeSheet: surfaceGrows,
  readsRawImage: true,
  // Strekene hentes når skjellet velges (core/tracedData.js)
  traced: { folder: 'shellPlates', key: 'species', files: SHELL_FILES, when: isTraced, more: (p) => (p.species === 'tracedMixed' ? shellsOnSheet(p) : []) },
  plateBehind: (p) => isTraced(p) && !(p.count > 1), // originalen kan vises bak tegningen med «🖼 Vis bildet» (sketch.js)
  series: (p) => (isTraced(p) ? ['species', TRACED_SHELLS] : null), // en serie viser et nytt skjell i hver kopi
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Kamskjell', params: {} },
    { name: 'Kongsnegl', params: { species: 'tracedWhelk' } },
    { name: 'Vinbergsnegl', params: { species: 'tracedSnail' } },
    { name: 'Skjellsamling', params: { species: 'tracedMixed', count: 12, shellGapMm: 0.5 } },
    { name: 'Skjell på stranda', params: { species: 'tracedMixed', count: 18, arrange: 'beach', shellGapMm: 0.5 } },
    { name: 'Nautil med kamre', params: { species: 'nautilus' } },
    { name: 'Eget foto av et skjell', params: { source: 'photo' } },
  ],
  // Er det valgt luft mellom strekene, skal de ikke møtes
  closeGaps: (p) => (isTraced(p) && !(p.shellGapMm > 0) ? tracedGapMm(p) : 0),
  params: [
    { key: 'source', label: 'Skjellene kommer fra', type: 'select', options: ['drawn', 'photo'], labels: { drawn: 'Velges etter art', photo: 'Leses fra et foto' }, default: 'drawn', noRandom: true },
    { key: 'species', label: 'Slags skjell', type: 'select', options: [...TRACED_SHELLS, 'tracedMixed', 'nautilus'], legacy: BUILT_OUT, labels: LABELS, default: 'tracedScallop', onPick: { tracedMixed: { count: { min: 12 }, shellGapMm: { min: 0.5 } } }, showIf: isShaped, help: 'Skjellene er sporet strek for strek fra kobberstikk i en bok fra 1777. Trykk «🖼 Vis bildet» over arket for å se originalen bak tegningen. Lenke til boken står under «Om algoritmen». Nautilen er ikke med i boken, så den regnes ut. Små snegler tegnes mindre enn arket, så de mørke partiene blir like mørke som i stikket. De kan gjøres større under «Størrelse».' },
    ...tracedParams({ onPick: { faithful: { shellGapMm: 0 }, sketch: { shellGapMm: 0.5 }, outline: { shellGapMm: 1 } } }).map((d) => ({ ...d, showIf: isTraced })),
    { key: 'shellGapMm', label: 'Luft mellom strekene (mm, alle strekene ← → færre)', type: 'range', min: 0, max: 2, step: 0.05, default: 0, noRandom: true, showIf: isTraced, help: 'Helt til venstre er alle strekene fra stikket med, og de ligger svært tett. Det krever en tynn penn og et stort skjell. Mot høyre er en strek bare med der den har plass, og et omriss holder formen samlet. Mørke partier får fortsatt tettere streker enn lyse. 0,5 mm passer til en kulepenn.' },
    {
      key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3', '4'],
      labels: { 1: 'Nivå 1: omriss og ribber', 2: 'Nivå 2: også vekstlinjer', 3: 'Nivå 3: også fine ribber og bånd', 4: 'Nivå 4: også korte streker mellom vekstlinjene' }, default: '3', noRandom: true, showIf: (p) => !isTraced(p),
      help: 'Nivå 1 passer til tykk tusj og kutting. Nivå 4 passer til en tynn penn og store skjell.',
    },
    { key: 'count', label: 'Antall skjell', type: 'range', min: 1, max: 60, step: 1, default: 1, showIf: isShaped, help: 'Små skjell har lite plass til strekene. Øk «Luft mellom strekene», så blir ikke tegningen for tett.' },
    { key: 'arrange', label: 'Plassering', type: 'select', options: ['rows', 'beach'], labels: { rows: 'På rekke, som i en samling', beach: 'Strødd utover, som på en strand' }, default: 'rows', showIf: drawnMany },
    { key: 'airPct', label: 'Luft mellom skjellene (%)', type: 'range', min: 0, max: 60, step: 1, default: 14, showIf: drawnMany },
    { key: 'turnDeg', label: 'Drei hvert skjell (°)', type: 'range', min: -180, max: 180, step: 1, default: 0, showIf: isShaped },
    { key: 'lines', label: 'Antall vekstlinjer', type: 'range', min: 2, max: 60, step: 1, default: 12, showIf: (p) => solid(p) && Number(p.detail) > 1 },
    { key: 'shellVariation', label: 'Variant av skjellet', type: 'range', min: 1, max: 99, step: 1, default: 1, showIf: (p) => isBuilt(p) || p.species === 'tracedMixed' || (isTraced(p) && p.count > 1 && p.arrange === 'beach') },
    { key: 'fantasy', label: 'Fra virkelighet til fantasi (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, showIf: isBuilt },
    { key: 'fantasyForm', label: 'Slags fantasi', type: 'select', options: [...SHELL_FANTASIES, 'mixed'], labels: { twist: 'Vridd: ribbene og åpningen vrir seg', spikes: 'Lange pigger', uncoil: 'Løs spiral: omgangene slipper hverandre', frill: 'Bølger og krusete kanter', mixed: 'Ulikt for hvert skjell' }, default: 'twist', showIf: (p) => isBuilt(p) && p.fantasy > 0 },

    { key: 'look', label: 'Tegnemåte', type: 'select', options: ['natural', 'simple'], labels: { natural: 'Naturtro: korte streker etter lys, relieff og farge', simple: 'Enkel: rene linjer' }, default: 'natural', showIf: solid, help: 'Naturtro gir ujevne ribber og ører, og mørkere streker i furene. Enkel gir få, hele linjer og passer til tykk penn og kutting.' },
    { key: 'strokeMm', label: 'Avstand mellom strekene (mm)', type: 'range', min: 0.35, max: 3, step: 0.05, default: 0.7, showIf: (p) => solid(p) && p.look === 'natural' && Number(p.detail) > 1 },

    ...lightFields((p) => !isTraced(p)), // de sporede skjellene har stikkets egne streker og ingen utregnet skygge

    { type: 'heading', label: 'Form på skjellet' },
    { key: 'view', label: 'Skjellet sees', type: 'select', options: SHELL_VIEWS, labels: { species: 'Slik arten kjennes best igjen', front: 'Forfra', back: 'Bakfra eller fra innsiden', top: 'Rett ovenfra', tilted: 'På skrå' }, default: 'species', showIf: solid },
    { key: 'agePct', label: 'Alder (%)', type: 'range', min: 0, max: 100, step: 1, default: 60, showIf: isBuilt, help: 'Eldre skjell har flere omganger og flere vekstlinjer, og de er mer hvelvet.' },
    { key: 'widthPct', label: 'Bredde (%)', type: 'range', min: 60, max: 150, step: 1, default: 100, showIf: solid },
    { key: 'ribs', label: 'Antall ribber, folder eller kamre (0 = som hos arten)', type: 'range', min: 0, max: 60, step: 1, default: 0, showIf: isBuilt },
    { key: 'marks', label: 'Tegninger på skallet', type: 'select', options: SHELL_MARKS, labels: { none: 'Ingen', bands: 'Bånd', flames: 'Flammer', spots: 'Flekker', net: 'Nett' }, default: 'none', showIf: solid },
    { key: 'wobblePct', label: 'Ujevn vekst (%)', type: 'range', min: 0, max: 200, step: 5, default: 50, showIf: isBuilt },
    { key: 'wornPct', label: 'Slitt av havet (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, showIf: solid, help: 'Kanten får hakk, og sneglehusene mister spissen. Mye slitasje gir også et lite, rundt hull, slik rovsnegler lager.' },
    { key: 'differPct', label: 'Forskjell mellom skjellene (%)', type: 'range', min: 0, max: 100, step: 1, default: 40, showIf: (p) => drawnMany(p) && !isTraced(p), help: 'Alder, bredde, tegninger og slitasje blir ulike for hvert skjell.' },

    ...photoFields({ heading: 'Lese skjellet i fotoet', area: 'auto', grow: 'Fiktiv del: flere skjell rundt fotoet' }),
    ...fillFields('shellFill', { share: true, when: (p) => !isTraced(p) }),
  ],
};

/** Oppsett som er lagret før «Tegnemåte» kom, tegnes som før. */
export const upgradeParams = (params) => (params.look === undefined ? { ...params, look: 'simple' } : params);

function make(p, b, { alone }) {
  const species = builtKind(p.species);
  const seed = Math.round(p.shellVariation) * 43;
  const rng = createRng(seed);
  // Rundt et foto ligger det alltid flere skjell
  const n = alone ? 1 : Math.max(isPhoto(p) ? 12 : 1, Math.round(p.count));
  const beach = n > 1 && p.arrange === 'beach';
  // Omtrent så høyt blir hvert skjell på arket. Det styrer hvor tett linjene kan ligge.
  const tall = Math.max(4, Math.min(b.h, Math.sqrt((b.w * b.h) / n)));
  const made = Array.from({ length: n }, (_, i) => {
    const kind = species === 'mixed' ? SHELL_KINDS[(i + Math.round(p.shellVariation) - 1) % SHELL_KINDS.length] : species;
    // Hvert skjell får sin egen alder, bredde, slitasje og tegning
    const own = createRng(seed + i * 17 + 3);
    const differ = n > 1 ? p.differPct / 100 : 0;
    const vary = (v, by, lo, hi) => Math.max(lo, Math.min(hi, v + own.range(-by, by) * differ));
    const mark = own.pick(SHELL_MARKS);
    const form = own.pick(SHELL_FANTASIES);
    const s = shell(kind, {
      ribs: Math.round(p.ribs), lines: p.lines, level: Number(p.detail), mm: tall / (beach ? 1.3 : 1), cells: p.shellFill !== 'none',
      look: p.look, strokeMm: p.strokeMm, lightDeg: p.lightDeg, lightHeightDeg: p.lightHeightDeg,
      view: p.view, age: vary(p.agePct / 100, 0.5, 0, 1), fat: vary(p.widthPct / 100, 0.14, 0.5, 1.6), wobble: vary(p.wobblePct / 100, 0.5, 0, 2), worn: vary(p.wornPct / 100, 0.35, 0, 1),
      marks: p.marks === 'none' && own.random() < differ * 0.4 ? mark : p.marks, fantasy: p.fantasy / 100, fantasyForm: p.fantasyForm === 'mixed' ? form : p.fantasyForm,
      rng: createRng(seed + i * 17), noise: createNoise(seed + i * 17),
    });
    return { s, a: (p.turnDeg * Math.PI) / 180 + (beach ? rng.range(-Math.PI, Math.PI) : 0) };
  });
  // Rammen rundt et dreid skjell med høyde 1
  const frame = ({ s, a }) => {
    let [w, h] = [0, 0];
    for (const pl of s.rim) for (const [x, y] of pl) {
      w = Math.max(w, Math.abs(x * Math.cos(a) - y * Math.sin(a)) * 2);
      h = Math.max(h, Math.abs(x * Math.sin(a) + y * Math.cos(a)) * 2);
    }
    return [w, h];
  };
  const air = n > 1 ? 1 - p.airPct / 100 : 1;
  const out = { rim: [], ribs: [], growth: [], marks: [], fine: [], cells: [], solids: [] };
  const add = (q) => {
    for (const key of ['rim', 'ribs', 'growth', 'marks', 'fine', 'cells']) out[key].push(...q[key]);
    out.solids.push(q);
  };
  if (beach) {
    // Store skjell først, så mindre i mellomrommene. Blir det for trangt, gjøres alle mindre.
    const round = made.map(({ s }) => Math.max(...s.rim.flat().map(([x, y]) => Math.hypot(x, y))));
    for (let base = Math.sqrt((b.w * b.h) / n) * 0.95; base > 1; base *= 0.93) {
      const put = [];
      const dice = createRng(seed + 5);
      for (let i = 0; i < n; i++) {
        const h = (base * (1.25 - (0.8 * i) / n)) / (round[i] * 2);
        const r = base * (1.25 - (0.8 * i) / n) * 0.5;
        let spot = null;
        for (let k = 0; k < 220 && !spot; k++) {
          const q = [dice.range(b.x + r, b.x + b.w - r), dice.range(b.y + r, b.y + b.h - r)];
          if (b.w > r * 2 && b.h > r * 2 && put.every((o) => Math.hypot(o.x - q[0], o.y - q[1]) > (o.r + r) * (0.86 + p.airPct / 100))) spot = q;
        }
        if (!spot) break;
        put.push({ x: spot[0], y: spot[1], r, h });
      }
      if (put.length < n) continue;
      put.forEach((q, i) => add(placeShell(made[i].s, { ...q, a: made[i].a })));
      return out;
    }
    return out;
  }
  const frames = made.map(frame);
  const spots = gridSpots(b, n, frames.reduce((m, [w, h]) => m + h / w, 0) / n, air);
  made.forEach((m, i) => {
    const [w, h] = frames[i];
    add(placeShell(m.s, { x: spots[i].x, y: spots[i].y, h: Math.min(spots[i].w / w, spots[i].h / h), a: m.a }));
  });
  return out;
}

const built = naturePattern({
  parts: [['rim', 'Omriss'], ['ribs', 'Ribber og vegger', '#6b5646'], ['growth', 'Vekstlinjer', '#b07a4a'], ['fine', 'Fine detaljer', '#5f7f95'], ['marks', 'Tegninger på skallet', '#8a4f3d']],
  make, kind: 'shell', fillKey: 'shellFill', seedKey: 'shellVariation', minCell: 1.5, joined: true, photoRelief: { body: 0.8 },
});

export function generate(ctx) {
  const p = ctx.params;
  if (!isTraced(p)) return built(ctx);
  const { outline, lines: traced, dark, joins: over, plate } = tracedShells(p, ctx.boundsMm);
  const { lines, joins } = joinedTraces(p, traced, over);
  return [
    { layerIndex: 0, name: 'Streker i skjellet', color: '#111111', polylines: lines, ...(plate && { plate }) },
    { layerIndex: 1, name: 'Svarte flater', color: '#111111', polylines: dark },
    { layerIndex: 2, name: 'Forbindelser over hull', color: '#111111', polylines: joins },
    { layerIndex: 3, name: 'Omriss', color: '#111111', polylines: outline },
  ].filter((l) => l.polylines.length);
}
