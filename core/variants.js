// core/variants.js
// Fjerde nivå i velgeren: valgene inne i en tegning, for eksempel arten i «Skjeletter» eller figuren i «Fraktaler».
// VARIANTS sier hvilken innstilling som er valget. Navnene hentes fra innstillingen selv, så de alltid er like i velger og panel.
//   'species'                         én innstilling
//   [{ key, with: { … } }, …]         flere lister under hverandre; «with» settes samtidig
//   'starts'                          utgangspunktene i «Kom i gang» (meta.starts), alene eller som en av listene
//   null                              ingen naturlige varianter: tegningen velges rett fra gruppen
// Slik legges en ny art til, med bilde i velgeren:
//   1. valget og navnet i innstillingen i generators/<id>.js (norsk og latinsk navn, se core/latinNames.js)
//   2. verdien i riktig gruppe i VARIANT_GROUPS, hvis tegningen står der
//   3. node tools/build-guide-images.mjs variants missing
// Nye algoritmer må stå her (tests/variants.test.js), og bildene lages med
//   node tools/build-guide-images.mjs variants missing     (alle som mangler bilde)
//   node tools/build-guide-images.mjs variants only=id     (når tegningen har endret seg)

import { isRelevant } from './relevance.js';

export const VARIANTS = {
  // Kurver, maskiner og 3D
  mathCurves: 'curve', spirograph: 'mode', lissajous: null, epicycles: 'mode', modularCircle: 'mode', spaceFilling: 'curveType', fractals: 'kind', torusKnot: 'knot',
  harmonograph: 'pendulumType', pintograph: null, cycloidMachine: null, chaosPendulum: 'pendulumMode',
  hootNanny: 'starts', meccanograph: 'starts', cycloidotrope: 'starts', ellipsograph: 'starts', eidophone: 'starts', heleShaw: 'starts',
  guilloche: 'baseShape', roseEngine: 'cam', geometricChuck: 'machine', pantograph: 'motif', curveTracer: 'starts', harmonicSynth: 'wave', tideMachine: 'tide',
  chladni: null, faraday: 'pattern', sandTable: 'form', ferrofluid: 'magnets',
  opArt: 'style', moire: [{ key: 'patternType' }, 'starts'], wireframe3d: 'shape', meshModel: 'model', isometric: 'mode',
  // Mønstre
  schotter: 'shapeType', truchet: 'style', noodles: 'style', tenPrint: 'patternSet', tessellation: 'type', wallpaper: 'group', mondrian: null, rhythm: 'rule', celticKnot: 'style', maze: null,
  voronoi: 'mode', circlePacking: 'innerStyle', starNet: 'spread', cellularAutomaton: null,
  flowField: 'fieldType', joyPlot: null, noiseTopo: 'noiseType', sandLines: 'style', differentialGrowth: 'startShape', spaceColonization: 'attractorMask', lSystem: 'preset',
  reactionDiffusion: 'preset', phyllotaxis: 'style', substrate: 'style', physarum: 'style', dla: 'style', attractors: 'type', fieldLines: 'layout', boids: 'style',
  // Natur, kultur og håndverk
  nettles: 'species', wildPlants: 'species', wood: 'species', treeCrown: 'species', leafVeins: 'species', ferns: 'species', succulents: 'species', bark: 'species', seedHeads: 'species', bulbCut: 'kind', cones: 'species', lichen: 'kind', gills: 'species',
  cracks: 'kind', cobbles: 'laying', stone: [{ key: 'kind', with: { look: 'eye' } }, { key: 'thinRock', with: { look: 'thin' } }], water: 'kind', seismograph: 'quake',
  spiderWeb: 'species', beetleTracks: 'species', shells: 'species', feathers: 'species', skeletons: 'species', seaUrchins: 'species', seaLife: 'species', oldPlates: 'motif', birds: 'species', mammals: 'species', insects: 'species', jellyfish: 'species',
  wings: 'species', coats: 'species', scales: 'species', turtleShell: 'species', combs: 'kind', corals: 'kind',
  rockArt: 'figure', coins: 'coin', woodCarving: 'carving', statues: 'statue', paintings: 'painting', latticework: 'lattice', suminagashi: 'drag', marbling: 'pattern', graining: 'wood', paintedMarble: 'marble', crazing: 'kind', pastePaper: 'pattern', shibori: 'kind', nameSashiko: 'code',
  // Foto: valget er hvordan bildet tegnes. Verktøy der alt følger bildet, har ingen varianter
  photoSketch: 'sketchPreset', vectorize: 'mode', stippling: 'dotStyle', halftone: 'colorMode', spiralPortrait: 'spiralType', concentricRings: 'mode', shortStrokes: 'direction',
  centerline: null, scribbleSketch: null, greedyLines: null, imageTopography: null, charcoalGuide: null, crossHatching: null, flowHatching: null, imageFlow: null, lowPoly: null,
  crossStitch: null, tspArt: null, squiggleCam: 'lineLook', stringArt: null, connectedSketch: null, preciseLines: null, colorLayer: null, paintFromImage: 'strokeStyle', paintByNumber: null, photoTiles: null, textImage: 'look',
  // Kart og landskap
  topoContours: null, terrainJoy: null, coastline: null, streetMap: null, figureGround: null, gpxTrack: null, qgisMap: null, mapFromImage: null, orienteeringMap: null, seaChart: null,
  riverMap: null, circleMap: null, metroMap: null, mapFill: null, worldMap: 'region', reliefMap: 'style', starMap: 'place', planetLoops: 'planet',
  landscape: [{ key: 'terrainType', with: { landStyle: 'terrain' } }], fantasyMap: 'islandShape', skyline: 'style', cityMap: 'cityStyle',
  // Pensel, tekst og lyd
  brushStrokes: 'arrangement', enso: 'layout', watercolorWash: 'shape', brushDabs: 'pattern', inkBlot: 'blot',
  textFrame: 'template', poster: 'layout', wordPattern: 'pattern', calendar: 'layout', morseCode: null, audioWave: 'audioMode', penTest: 'testType', jigsaw: 'kind', vectorImport: null,
};

/**
 * Et nivå mellom tegningen og arten, for tegninger med mange arter: { id: [[navn, [verdier]], …] }.
 * Hver verdi av innstillingen må stå i én gruppe. Unntaket er blandingene i MIXED, som vises for seg.
 * Rekkefølgen her er rekkefølgen i velgeren. Nye arter må inn her, ellers sier tests/variants.test.js fra.
 */
export const VARIANT_GROUPS = {
  wallpaper: [
    ['Flyttet, dreid en halv omgang eller speilet', ['p1', 'p2', 'pm', 'pg', 'cm', 'pmm', 'pmg', 'pgg', 'cmm']],
    ['Dreid en kvart omgang', ['p4', 'p4m', 'p4g']],
    ['Tre og seks rundt et punkt', ['p3', 'p3m1', 'p31m', 'p6', 'p6m']],
  ],
  wildPlants: [
    ['Eng og plen', ['taraxacumFuchs', 'plantagoMajorFuchs', 'plantagoLanceolataFuchs', 'bellisFuchs', 'geraniumSylvaticumFD', 'veronicaChamaedrysFD', 'leucanthemumLindman', 'primulaVerisLindman', 'ranunculusAcrisLindman', 'trolliusLindman', 'lotusLindman', 'trifoliumPratenseLindman']],
    ['Veikant og åker', ['nigrumFuchs', 'nigrumFitch', 'tussilagoFuchs', 'thapsusFuchs', 'verbascumNigrumFuchs', 'papaverFuchs', 'cyanusFuchs', 'epilobiumFD', 'jacobaeaLindman']],
    ['Skog, hei og kratt', ['dulcamaraFitch', 'sambucusFuchs', 'callunaFuchs', 'fragariaFuchs', 'anemoneNemorosaFD', 'maianthemumFD', 'parisQuadrifoliaFD', 'vacciniumVitisIdaeaFD', 'cornusSuecicaFD', 'rosaCaninaFD', 'vacciniumMyrtillusLindman', 'anemoneNemorosaLindman', 'solidagoLindman', 'viburnumLindman', 'hepaticaLindman', 'aquilegiaLindman', 'oxalisLindman', 'rubusIdaeusLindman', 'rubusSaxatilisLindman', 'convallariaLindman', 'cypripediumLindman']],
    ['Myr og vannkant', ['rubusChamaemorusFD', 'vacciniumUliginosumFD', 'callaFD', 'irisPseudacorusFD', 'lychnisFD', 'calthaLindman', 'lythrumLindman', 'nartheciumLindman']],
  ],
  insects: [
    ['Humler', ['bombusTerrestris', 'bombusLapidarius', 'bombusSylvarum']],
    ['Biller', ['geotrupes', 'melolontha', 'lucanus', 'cetonia', 'trichius', 'anatis']],
    ['Teger og øyenstikkere', ['pyrrhocoris', 'libellula']],
    ['Edderkopper', ['araneus', 'salticus', 'eratigena', 'tegenaria']],
  ],
  birds: [
    ['Vannfugler og vadere', ['tufted', 'mallard', 'muteswan', 'heron', 'gull', 'oystercatcher', 'lapwing']],
    ['Ugle og spett', ['eagleowl', 'woodpecker']],
    ['Kråkefugler og duer', ['magpie', 'crow', 'raven', 'woodpigeon', 'stockdove']],
    ['Småfugler', ['blackbird', 'starling', 'robin', 'wren', 'bluetit', 'greattit', 'wagtail', 'swallow', 'sparrow', 'chaffinch', 'bullfinch']],
  ],
  treeCrown: [
    ['Løvtrær', ['oak', 'beech', 'birch', 'ash', 'elm', 'lime', 'maple', 'aspen', 'rowan', 'poplar', 'weepingWillow']],
    ['Bartrær', ['spruce', 'weepingSpruce', 'pine', 'larch']],
  ],
  wood: [
    ['Løvtrær', ['oak', 'birch', 'ash', 'beech', 'elm', 'alder', 'maple', 'lime', 'aspen', 'rowan', 'willow', 'cherry', 'hazel']],
    ['Bartrær', ['pine', 'spruce', 'juniper', 'yew']],
    ['Tre med eget mønster', ['curlyBirch', 'flameBirch']],
  ],
  cones: [
    ['Furu', ['pine', 'corsican', 'lodgepole']],
    ['Gran og edelgran', ['spruce', 'sitka', 'douglas', 'noblefir', 'hemlock']],
    ['Lerk og seder', ['larch', 'japlarch', 'cedar']],
  ],
  leafVeins: [
    ['Ekte blader, sporet fra avtrykk', ['tracedBirch', 'tracedDownyBirch', 'tracedOak', 'tracedBeech', 'tracedHazel', 'tracedAlder', 'tracedGoatWillow', 'tracedAspen', 'tracedLime', 'tracedElm', 'tracedMaple', 'tracedAsh', 'tracedRowan', 'tracedChestnut']],
    ['Hele og tannede blader', ['birch', 'beech', 'hazel', 'alder', 'lime', 'willow', 'aspen', 'elm']],
    ['Blader med fliker', ['oak', 'maple', 'ginkgo', 'monstera']],
    ['Blader delt i småblader', ['rowan', 'ash', 'chestnut']],
    ['Blader fra urter og vann', ['waterlily', 'lily']],
  ],
  shells: [
    ['Muslinger', ['tracedScallop', 'tracedQueen', 'tracedCockle', 'tracedMussel', 'tracedOyster', 'tracedCyprine', 'tracedRazor', 'tracedGaper', 'tracedPearlmussel']],
    ['Snegler i havet', ['tracedLimpet', 'tracedOrmer', 'tracedWhelk', 'tracedRedwhelk', 'tracedPeriwinkle', 'tracedDogwhelk', 'tracedTower', 'tracedWentletrap', 'tracedPelican', 'tracedTopshell']],
    ['Snegler på land og i ferskvann', ['tracedSnail', 'tracedGardensnail', 'tracedPondsnail', 'tracedRamshorn']],
    ['Blekkspruter', ['nautilus']],
  ],
  seaLife: [
    ['Sjøstjerner og slangestjerner', ['asterias', 'crossaster', 'astropecten', 'luidia', 'ophiothrix', 'gorgonocephalus', 'antedonYoung']],
    ['Andre dyr i havet', ['echinus', 'thyone', 'virgularia', 'serpula']],
    ['Krepsdyr', ['cancer', 'liocarcinus', 'corystes', 'hyas', 'macropodia', 'pagurus', 'galathea', 'nephrops', 'pandalus']],
    ['Alger', ['bryopsis', 'cladophora', 'corallina', 'griffithsia', 'deltalsia', 'laminaria']],
  ],
  seaUrchins: [
    ['Sjøpiggsvin', ['green', 'edible', 'diadema', 'pencil', 'slate', 'heart', 'dollar', 'urchins']],
    ['Fossiler', ['tylocidaris', 'micraster', 'echinocorys', 'encrinus', 'pentacrinites', 'fossils']],
  ],
  skeletons: [
    ['Dinosaurer og urtidsdyr', ['archaeopteryx', 'triceratops', 'stegosaurus', 'trex', 'brontosaurus', 'iguanodon', 'compsognathus', 'scelidosaurus', 'hypsilophodon', 'ichthyosaur']],
    ['Fugler', ['pigeon']],
    ['Fisk', ['moonfish', 'barbel', 'haddock']],
    ['Pattedyr', ['cat']],
    ['Krypdyr og frosker', ['cobra', 'adder', 'draco', 'frog']],
  ],
  feathers: [
    ['Skogsfugler', ['jay', 'magpie', 'woodpigeon', 'woodpecker', 'greenwoodpecker', 'goldfinch', 'pheasant']],
    ['Ugler og rovfugler', ['tawnyowl', 'eagleowl', 'buzzard']],
    ['Ender, påfugl og struts', ['mallard', 'down', 'peacock', 'ostrich']],
    ['Dinosaurer med fjær', ['microraptor', 'caudipteryx']],
  ],
  wings: [
    ['Sommerfugler', ['nettle', 'peacock', 'admiral', 'swallowtail', 'cloak', 'emperor', 'dione']],
    ['Øyenstikkere', ['bluehawker', 'fourspot', 'demoiselle', 'banded', 'bluet']],
  ],
};
/** «Ulike arter på samme ark» hører ikke til noen gruppe. */
export const MIXED = new Set(['mixed', 'tracedMixed']);

const cache = new Map();

/** Listene med valg i en tegning: [{ label, items: [{ id, name, key, value, with } | { id, name, start }] }]. Tom når den ikke har noen. */
export function variantLists(meta) {
  if (cache.has(meta.id)) return cache.get(meta.id);
  const spec = VARIANTS[meta.id];
  let lists = [];
  if (spec)
    lists = (Array.isArray(spec) ? spec : [spec === 'starts' ? spec : { key: spec }]).map((part) => {
      if (part === 'starts') return { label: 'Kom i gang', items: meta.starts.map((start) => ({ id: `start:${start.name}`, name: start.name, start })) };
      const { key, with: also = {} } = part;
      const def = meta.params.find((d) => d.key === key);
      return { label: def.label, items: def.options.map((value) => ({ id: `${key}:${value}`, name: String(def.labels?.[value] ?? value), key, value, with: also })) };
    });
  cache.set(meta.id, lists);
  return lists;
}

/** Gruppene med arter i en tegning: { groups: [{ name, items }], rest: [variant] }, eller null når alle artene vises rett under tegningen. */
export function variantGroups(meta) {
  const spec = VARIANT_GROUPS[meta.id];
  if (!spec) return null;
  const all = variantLists(meta).flatMap((l) => l.items);
  const groups = spec.map(([name, values]) => ({ name, items: values.map((x) => all.find((v) => v.value === x)).filter(Boolean) })).filter((g) => g.items.length);
  const placed = new Set(groups.flatMap((g) => g.items));
  // En art som er glemt i VARIANT_GROUPS, skal likevel kunne velges
  return { groups, rest: all.filter((v) => !placed.has(v)) };
}

export const variantCount = (meta) => variantLists(meta).reduce((n, l) => n + l.items.length, 0);

/** Valget som gjelder nå, eller null (også når feltet ikke er i bruk, som når tegningen leses fra et foto). */
export function currentVariant(meta, params) {
  for (const { items } of variantLists(meta))
    for (const v of items) {
      if (!v.key || String(params[v.key]) !== String(v.value)) continue;
      if (Object.entries(v.with).every(([k, x]) => params[k] === x) && isRelevant(meta.params.find((d) => d.key === v.key), params)) return v;
    }
  return null;
}

/** Innstillingene som må settes for at valget skal gjelde. Leses tegningen fra et foto, går den tilbake til å regnes ut. */
export function variantParams(meta, params, v) {
  const next = { ...params, ...v.with, [v.key]: v.value };
  const def = meta.params.find((d) => d.key === v.key);
  for (const d of meta.params) {
    if (isRelevant(def, next)) break;
    if (d.type === 'select' && d.key !== v.key && !(d.key in v.with)) next[d.key] = d.default;
  }
  return next;
}
