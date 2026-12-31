// core/latinNames.js
// Latinske (vitenskapelige) navn på artene i naturverktøyene. De er like på alle språk og ligger derfor her, ikke i i18n/.
// Navnene er de som er gyldige nå (kontrollert desember 2026, se DATA_CREDITS). Der valget er en slekt eller en
// gruppe, står navnet på slekten, familien eller underfamilien. Er valget for vidt, står det ikke noe navn.
// Skjell, fjær, skjeletter, endeved og sjøpiggsvin har egne navnelister. DOM-fritt.

/** Verktøy → { valg: latinsk navn } */
export const LATIN_NAMES = {
  leafVeins: {
    birch: 'Betula pendula', beech: 'Fagus sylvatica', oak: 'Quercus robur', hazel: 'Corylus avellana', alder: 'Alnus glutinosa', lime: 'Tilia cordata',
    maple: 'Acer platanoides', willow: 'Salix', aspen: 'Populus tremula', elm: 'Ulmus glabra', rowan: 'Sorbus aucuparia', ash: 'Fraxinus excelsior',
    chestnut: 'Aesculus hippocastanum', ginkgo: 'Ginkgo biloba', monstera: 'Monstera deliciosa', waterlily: 'Nymphaea alba', lily: 'Convallaria majalis',
  },
  ferns: {
    ostrichFern: 'Matteuccia struthiopteris', oakFern: 'Gymnocarpium dryopteris',
    // Tegnet av oppsett fra før desember 2026 (generators/ferns.js)
    bracken: 'Pteridium aquilinum', maleFern: 'Dryopteris filix-mas', ladyFern: 'Athyrium filix-femina', polypody: 'Polypodium vulgare', hardFern: 'Struthiopteris spicant', spleenwort: 'Asplenium trichomanes', hartsTongue: 'Asplenium scolopendrium',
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

/** Navnet på et utgangspunkt i «Kom i gang» med det latinske navnet på arten: «Løvetann» → «Løvetann (Taraxacum)».
 * Nevner ikke utgangspunktet arten, står det som det er. */
export function startLatin(meta, start) {
  const d = meta.params.find((x) => (x.key === 'species' || x.key === 'motif') && x.labels);
  const m = d && /^(.+?) \(([A-Z][a-z]+(?: [a-z-]+)*)\)/.exec(d.labels[start.params[d.key] ?? d.default] ?? '');
  if (!m || start.params.source === 'photo') return start.name;
  const [name, own] = [start.name.toLowerCase(), m[1].split(',')[0].toLowerCase()];
  if (!name.includes(own.split(' ')[0]) && !own.endsWith(name.split(/[ ,:]/)[0])) return start.name;
  KNOWN.add(m[2]);
  return addLatin(start.name, m[2]);
}
