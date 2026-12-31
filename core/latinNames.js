// core/latinNames.js
// Latinske (vitenskapelige) navn på artene i naturverktøyene. De er like på alle språk og ligger derfor her, ikke i i18n/.
// Navnene er de som er gyldige nå (kontrollert desember 2026, se DATA_CREDITS). Der valget er en slekt eller en
// gruppe, står navnet på slekten, familien eller underfamilien. Er valget for vidt, står det ikke noe navn.
// Skjell, fjær, skjeletter, endeved og sjøpiggsvin har egne navnelister. DOM-fritt.

/** Verktøy → { valg: latinsk navn } */
export const LATIN_NAMES = {
  mammals: { fox: 'Vulpes vulpes', badger: 'Meles meles', hedgehog: 'Erinaceus europaeus', squirrel: 'Sciurus vulgaris', hare: 'Lepus europaeus', mhare: 'Lepus timidus', seal: 'Phoca vitulina', otter: 'Lutra lutra', elk: 'Alces alces', reddeer: 'Cervus elaphus', reindeer: 'Rangifer tarandus', roedeer: 'Capreolus capreolus' },
  insects: {
    bombusTerrestris: 'Bombus terrestris', bombusLapidarius: 'Bombus lapidarius', bombusSylvarum: 'Bombus sylvarum', geotrupes: 'Geotrupes stercorarius', lucanus: 'Lucanus cervus',
    melolontha: 'Melolontha melolontha', cetonia: 'Cetonia aurata', trichius: 'Trichius fasciatus', anatis: 'Anatis ocellata', pyrrhocoris: 'Pyrrhocoris apterus',
    libellula: 'Libellula depressa', araneus: 'Araneus diadematus', salticus: 'Salticus scenicus', eratigena: 'Eratigena saeva', tegenaria: 'Tegenaria domestica',
  },
  birds: {
    tufted: 'Aythya fuligula', eagleowl: 'Bubo bubo', robin: 'Erithacus rubecula', bluetit: 'Cyanistes caeruleus', greattit: 'Parus major', muteswan: 'Cygnus olor',
    wren: 'Troglodytes troglodytes', raven: 'Corvus corax', lapwing: 'Vanellus vanellus', woodpigeon: 'Columba palumbus', stockdove: 'Columba oenas',
    magpie: 'Pica pica', blackbird: 'Turdus merula', sparrow: 'Passer domesticus', chaffinch: 'Fringilla coelebs', bullfinch: 'Pyrrhula pyrrhula', starling: 'Sturnus vulgaris', wagtail: 'Motacilla alba',
    swallow: 'Hirundo rustica', woodpecker: 'Dendrocopos major', crow: 'Corvus cornix', mallard: 'Anas platyrhynchos', heron: 'Ardea cinerea', gull: 'Larus canus', oystercatcher: 'Haematopus ostralegus',
  },
  leafVeins: {
    tracedBirch: 'Betula pendula', tracedDownyBirch: 'Betula pubescens', tracedOak: 'Quercus robur', tracedBeech: 'Fagus sylvatica', tracedHazel: 'Corylus avellana', tracedAlder: 'Alnus glutinosa',
    tracedGoatWillow: 'Salix caprea', tracedAspen: 'Populus tremula', tracedLime: 'Tilia cordata', tracedElm: 'Ulmus glabra', tracedMaple: 'Acer platanoides', tracedAsh: 'Fraxinus excelsior', tracedRowan: 'Sorbus aucuparia', tracedChestnut: 'Aesculus hippocastanum',
    birch: 'Betula pendula', beech: 'Fagus sylvatica', oak: 'Quercus robur', hazel: 'Corylus avellana', alder: 'Alnus glutinosa', lime: 'Tilia cordata',
    maple: 'Acer platanoides', willow: 'Salix', aspen: 'Populus tremula', elm: 'Ulmus glabra', rowan: 'Sorbus aucuparia', ash: 'Fraxinus excelsior',
    chestnut: 'Aesculus hippocastanum', ginkgo: 'Ginkgo biloba', monstera: 'Monstera deliciosa', waterlily: 'Nymphaea alba', lily: 'Convallaria majalis',
  },
  // Blomster, frukt og tuppen av brennhåret er tegnet av «nesle» uten art: slekten
  nettles: {
    dioicaFuchs: 'Urtica dioica', urensFuchs: 'Urtica urens', urensFitch: 'Urtica urens', urensLemaout: 'Urtica urens',
    flowerMale: 'Urtica', flowerFemale: 'Urtica', raceme: 'Urtica', fruit: 'Urtica', hairs: 'Urtica dioica', hairTip: 'Urtica',
  },
  // «Solanum hortense» og «Verbascum candidum mas» hos Fuchs regnes i dag som Solanum nigrum og Verbascum thapsus
  wildPlants: {
    nigrumFuchs: 'Solanum nigrum', nigrumFitch: 'Solanum nigrum', dulcamaraFitch: 'Solanum dulcamara', tussilagoFuchs: 'Tussilago farfara',
    thapsusFuchs: 'Verbascum thapsus', verbascumNigrumFuchs: 'Verbascum nigrum', sambucusFuchs: 'Sambucus nigra',
    // Løvetann er en stor gruppe småarter: slekten
    taraxacumFuchs: 'Taraxacum', plantagoMajorFuchs: 'Plantago major', plantagoLanceolataFuchs: 'Plantago lanceolata', bellisFuchs: 'Bellis perennis',
    callunaFuchs: 'Calluna vulgaris', fragariaFuchs: 'Fragaria vesca', papaverFuchs: 'Papaver rhoeas', cyanusFuchs: 'Centaurea cyanus',
    // Flora Danica (1761–1771): «Epilobium angustifolium», «Convallaria bifolia» og «Lychnis flos-cuculi» har nye navn i dag
    rubusChamaemorusFD: 'Rubus chamaemorus', cornusSuecicaFD: 'Cornus suecica', vacciniumVitisIdaeaFD: 'Vaccinium vitis-idaea', geraniumSylvaticumFD: 'Geranium sylvaticum',
    parisQuadrifoliaFD: 'Paris quadrifolia', vacciniumUliginosumFD: 'Vaccinium uliginosum', epilobiumFD: 'Chamaenerion angustifolium', maianthemumFD: 'Maianthemum bifolium',
    callaFD: 'Calla palustris', veronicaChamaedrysFD: 'Veronica chamaedrys', irisPseudacorusFD: 'Iris pseudacorus', anemoneNemorosaFD: 'Anemone nemorosa',
    rosaCaninaFD: 'Rosa canina', lychnisFD: 'Silene flos-cuculi',
    // Lindman, «Billeder af Nordens Flora» (1901 og 1917)
    leucanthemumLindman: 'Leucanthemum vulgare', vacciniumMyrtillusLindman: 'Vaccinium myrtillus', calthaLindman: 'Caltha palustris', anemoneNemorosaLindman: 'Anemone nemorosa', jacobaeaLindman: 'Jacobaea vulgaris',
    solidagoLindman: 'Solidago virgaurea', viburnumLindman: 'Viburnum opulus', primulaVerisLindman: 'Primula veris', ranunculusAcrisLindman: 'Ranunculus acris', hepaticaLindman: 'Hepatica nobilis',
    trolliusLindman: 'Trollius europaeus', aquilegiaLindman: 'Aquilegia vulgaris', oxalisLindman: 'Oxalis acetosella', lotusLindman: 'Lotus corniculatus', trifoliumPratenseLindman: 'Trifolium pratense',
    rubusIdaeusLindman: 'Rubus idaeus', rubusSaxatilisLindman: 'Rubus saxatilis', lythrumLindman: 'Lythrum salicaria', convallariaLindman: 'Convallaria majalis', nartheciumLindman: 'Narthecium ossifragum',
    cypripediumLindman: 'Cypripedium calceolus',
  },
  ferns: {
    tracedBeechFern: 'Phegopteris connectilis', tracedHartsTongue: 'Asplenium scolopendrium', tracedRoyalFern: 'Osmunda regalis', tracedWallRue: 'Asplenium ruta-muraria',
    tracedMaleFern: 'Dryopteris filix-mas', tracedBracken: 'Pteridium aquilinum', tracedLadyFern: 'Athyrium filix-femina', tracedPolypody: 'Polypodium vulgare', tracedHardFern: 'Struthiopteris spicant', tracedSpleenwort: 'Asplenium trichomanes',
    bracken: 'Pteridium aquilinum', maleFern: 'Dryopteris filix-mas', ladyFern: 'Athyrium filix-femina', ostrichFern: 'Matteuccia struthiopteris', oakFern: 'Gymnocarpium dryopteris',
    polypody: 'Polypodium vulgare', hardFern: 'Struthiopteris spicant', spleenwort: 'Asplenium trichomanes', hartsTongue: 'Asplenium scolopendrium',
  },
  bark: {
    oak: 'Quercus', ash: 'Fraxinus excelsior', pine: 'Pinus sylvestris', spruce: 'Picea abies', plane: 'Platanus × hispanica', birch: 'Betula', cherry: 'Prunus', beech: 'Fagus sylvatica',
  },
  treeCrown: {
    oak: 'Quercus', beech: 'Fagus sylvatica', birch: 'Betula pendula', ash: 'Fraxinus excelsior', elm: 'Ulmus glabra', lime: 'Tilia', maple: 'Acer', aspen: 'Populus tremula', rowan: 'Sorbus aucuparia',
    poplar: "Populus nigra 'Italica'", weepingWillow: 'Salix', spruce: 'Picea abies', weepingSpruce: 'Picea abies', pine: 'Pinus sylvestris', larch: 'Larix',
  },
  cones: {
    pine: 'Pinus sylvestris', corsican: 'Pinus nigra subsp. laricio', lodgepole: 'Pinus contorta', spruce: 'Picea abies', sitka: 'Picea sitchensis', larch: 'Larix decidua', japlarch: 'Larix kaempferi',
    douglas: 'Pseudotsuga menziesii', noblefir: 'Abies procera', hemlock: 'Tsuga', cedar: 'Cedrus',
  },
  // Dagens navn (GBIF og WoRMS, 28. des. 2026). Navnene i de gamle bøkene står bare i kildelista.
  jellyfish: { aurelia: 'Aurelia aurita', aureliaUnder: 'Aurelia aurita', cyanea: 'Cyanea capillata', rhizostoma: 'Rhizostoma octopus', periphylla: 'Periphylla periphylla', pleurobrachia: 'Pleurobrachia pileus' },
  seaLife: {
    asterias: 'Asterias rubens', crossaster: 'Crossaster papposus', astropecten: 'Astropecten irregularis', luidia: 'Luidia ciliaris', ophiothrix: 'Ophiothrix fragilis',
    gorgonocephalus: 'Gorgonocephalus caputmedusae', antedonYoung: 'Antedon bifida', echinus: 'Echinus esculentus', thyone: 'Thyone fusus', virgularia: 'Virgularia mirabilis',
    serpula: 'Serpula vermicularis', bryopsis: 'Bryopsis plumosa', cladophora: 'Cladophora hutchinsiae', corallina: 'Corallina officinalis', griffithsia: 'Griffithsia corallinoides',
    deltalsia: 'Deltalsia parasitica', laminaria: 'Laminaria digitata',
    // Krepsdyrene (GBIF 29. des. 2026)
    cancer: 'Cancer pagurus', liocarcinus: 'Liocarcinus depurator', corystes: 'Corystes cassivelaunus', hyas: 'Hyas araneus', macropodia: 'Macropodia rostrata',
    pagurus: 'Pagurus bernhardus', galathea: 'Galathea squamifera', nephrops: 'Nephrops norvegicus', pandalus: 'Pandalus borealis',
  },
  // «Tistel» er flere slekter
  seedHeads: { umbel: 'Anthriscus sylvestris', dandelion: 'Taraxacum', poppy: 'Papaver', oat: 'Avena sativa', wheat: 'Triticum aestivum', tansy: 'Tanacetum vulgare', honesty: 'Lunaria annua' },
  bulbCut: { cabbage: 'Brassica oleracea', cabbageCross: 'Brassica oleracea', onion: 'Allium cepa', onionLong: 'Allium cepa', leek: 'Allium ampeloprasum' },
  // Echeveria, Aeonium og Agave er slektsnavn fra før, og «tønnekaktus» er flere slekter
  succulents: { houseleek: 'Sempervivum tectorum', star: 'Astrophytum', nipple: 'Mammillaria', pear: 'Opuntia', saguaro: 'Carnegiea gigantea' },
  gills: { field: 'Agaricus', agaric: 'Amanita', russula: 'Russula', waxcap: 'Hygrophoraceae', rollrim: 'Paxillus involutus', chanterelle: 'Cantharellus cibarius', bolete: 'Boletus edulis', hedgehog: 'Hydnum' },
  // «Bladlav» er en vekstform, ikke en art
  lichen: { map: 'Rhizocarpon geographicum', rings: 'Arctoparmelia centrifuga' },
  spiderWeb: { cross: 'Araneus diadematus', square: 'Araneus quadratus', sector: 'Zygiella x-notata', autumn: 'Metellina segmentata', wasp: 'Argiope bruennichi', sheet: 'Linyphiidae', funnel: 'Agelenidae' },
  beetleTracks: { spruce: 'Ips typographus', star: 'Pityogenes chalcographus', hook: 'Tomicus piniperda', gull: 'Tomicus minor', birch: 'Scolytus ratzeburgii', elm: 'Scolytus' },
  wings: {
    bluehawker: 'Aeshna cyanea', fourspot: 'Libellula quadrimaculata', demoiselle: 'Calopteryx virgo', banded: 'Calopteryx splendens', bluet: 'Coenagrion hastulatum', nettle: 'Aglais urticae',
    peacock: 'Aglais io', admiral: 'Vanessa atalanta', swallowtail: 'Papilio machaon', cloak: 'Nymphalis antiopa', emperor: 'Saturnia pavonia',
  },
  // Sjiraffene: fire arter siden 2025 (IUCN). Snøleopard: Panthera uncia hos IUCN og Mammal Diversity Database
  coats: {
    plains: 'Equus quagga', grevy: 'Equus grevyi', mountain: 'Equus zebra', tiger: 'Panthera tigris', reticulated: 'Giraffa reticulata', masai: 'Giraffa tippelskirchi',
    leopard: 'Panthera pardus', jaguar: 'Panthera onca', cheetah: 'Acinonyx jubatus', snowleopard: 'Panthera uncia',
  },
  scales: {
    adder: 'Vipera berus', grass: 'Natrix natrix', python: 'Python', viviparous: 'Zootoca vivipara', slowworm: 'Anguis fragilis', chameleon: 'Chamaeleonidae',
    carp: 'Cyprinus carpio', perch: 'Perca fluviatilis', salmon: 'Salmo salar',
  },
  turtleShell: {
    hermann: 'Testudo hermanni', radiated: 'Astrochelys radiata', slider: 'Trachemys scripta elegans', green: 'Chelonia mydas', hawksbill: 'Eretmochelys imbricata', loggerhead: 'Caretta caretta', leatherback: 'Dermochelys coriacea',
  },
  combs: { bee: 'Apis mellifera', waspcomb: 'Vespinae', waspnest: 'Vespinae', waspcut: 'Vespinae', bumble: 'Bombus' },
  // Hjernekorall og stjernekorall er navn på mange arter i flere slekter
  corals: { mushroom: 'Fungiidae', staghorn: 'Acropora cervicornis', seafan: 'Gorgonia', lophelia: 'Desmophyllum pertusum' },
};

const KNOWN = new Set(Object.values(LATIN_NAMES).flatMap((o) => Object.values(o)));

/**
 * «Hengebjørk: spisst blad» → «Hengebjørk (Betula pendula): spisst blad». Uten kolon eller komma settes navnet sist.
 * På språk der arten ikke har noe navn i bruk, står det latinske navnet alene, og da legges det ikke til en gang til.
 */
export function addLatin(label, latin) {
  if (label.startsWith(latin)) return label;
  const at = label.search(/[:,]/);
  return at < 0 ? `${label} (${latin})` : `${label.slice(0, at)} (${latin})${label.slice(at)}`;
}

/** Skiller det latinske navnet fra etiketten: { text, latin }, eller null når det ikke står noe kjent navn der. */
export function splitLatin(label) {
  for (const m of label.matchAll(/ \(([^()]+)\)/g)) {
    if (KNOWN.has(m[1])) return { text: label.slice(0, m.index) + label.slice(m.index + m[0].length), latin: m[1] };
  }
  return null;
}

/** Etikettene til et artsvalg, med latinsk navn der det finnes. */
export function withLatin(tool, labels) {
  const names = LATIN_NAMES[tool];
  return Object.fromEntries(Object.entries(labels).map(([key, label]) => [key, names[key] ? addLatin(label, names[key]) : label]));
}
