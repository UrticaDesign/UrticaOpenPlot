// generators/skeletons.js
// Skjeletter av navngitte arter, hele eller i deler, sporet strek for strek fra gamle plansjer, eller lest fra et foto.
// Oppsett fra før kan også ha skjeletter som ble regnet ut knokkel for knokkel. De tegnes som før, men kan ikke velges lenger.

import { boneSolid, edgeShade, hollowShade } from '../core/boneShade.js';
import { gridSpots } from '../core/gridSpots.js';
import { fillFields, isPhoto, isShaped, naturePattern, photoFields } from '../core/naturePattern.js';
import { isLit, lightFields, lightFrom } from '../core/light.js';
import { isLoose } from '../core/looseStrokes.js';
import { createNoise } from '../core/noise.js';
import { length, resample } from '../core/polyline.js';
import { surfaceGrows } from '../core/photoSurface.js';
import { createRng } from '../core/prng.js';
import { PLUMED, SKELETONS, SKELETON_FANTASIES, SKELETON_KINDS, SKELETON_PARTS, skeleton } from '../core/skeletons.js';
import { PLATE_KINDS, TONE_KINDS, cellsWithHoles, hasWhole, platePartsOf, platesWithHoles, skeletonPlate } from '../core/skeletonPlates.js';
import { stoneAround } from '../core/stoneSlab.js';
import { cutAway } from '../core/woodDetails.js';

const LABELS = {
  cod: 'Torsk (Gadus morhua)', herring: 'Sild (Clupea harengus)', pigeon: 'Klippedue (Columba livia)', trex: 'Tyrannosaurus rex (dinosaur)', triceratops: 'Triceratops prorsus (dinosaur)', stegosaurus: 'Stegosaurus ungulatus (dinosaur)', diplodocus: 'Diplodocus carnegii (dinosaur)', brontosaurus: 'Brontosaurus excelsus (dinosaur)',
  archaeopteryx: 'Archaeopteryx siemensii (urfugl)', ichthyosaur: 'Ichthyosaurus communis (fiskeøgle)', cat: 'Katt (Felis catus)', adder: 'Hoggorm (Vipera berus)', frog: 'Buttsnutefrosk (Rana temporaria)', lynx: 'Gaupe (Lynx lynx)', capercaillie: 'Storfugl (Tetrao urogallus)', iguanodon: 'Iguanodon bernissartensis (dinosaur)', compsognathus: 'Compsognathus longipes (dinosaur)', scelidosaurus: 'Scelidosaurus harrisonii (dinosaur)', cobra: 'Brilleslange (Naja naja)', draco: 'Flygeagame (Draco volans)', moonfish: 'Selene setapinnis (fisk)', barbel: 'Flodbarbe (Barbus barbus)', haddock: 'Hyse (Melanogrammus aeglefinus)', hypsilophodon: 'Hypsilophodon foxii (dinosaur)', mixed: 'Ulike arter på samme ark',
};
const PART_LABELS = { whole: 'Hele skjelettet', skull: 'Hodeskallen', chest: 'Ryggvirvler og ribbein', fore: 'Arm, vinge eller brystfinne', hind: 'Bekken og bein eller bukfinne', tail: 'Halen' };
const FORMS = { wings: 'Vinger som en drage', heads: 'Flere hoder', swap: 'Hode fra en annen art', spikes: 'Pigger langs ryggen' };
const hasPlate = (p) => isShaped(p) && (p.species === 'mixed' || [...PLATE_KINDS, ...TONE_KINDS].includes(p.species));
const UNTRACED = [...SKELETON_KINDS.filter((k) => !PLATE_KINDS.includes(k)), ...TONE_KINDS]; // finnes bare i eldre oppsett
const PLATE_ONLY = [...PLATE_KINDS, ...TONE_KINDS].filter((k) => !SKELETON_KINDS.includes(k)); // finnes bare som plansje
const traced = (p) => hasPlate(p) && (p.look === 'plate' || PLATE_ONLY.includes(p.species));
const built = (p) => isShaped(p) && !traced(p);
const canPlume = (p) => isShaped(p) && PLUMED.includes(p.species);
const plumed = (p) => canPlume(p) && p.plumes;
const drawnMany = (p) => !isPhoto(p) && p.count > 1;

export const meta = {
  id: 'skeletons',
  name: 'Skjeletter',
  category: 'Natur',
  seedless: true, // «Variant av skjelettet» bestemmer i stedet
  usesImage: isPhoto,
  wholeSheet: surfaceGrows,
  // Strekene hentes når arten velges (core/tracedData.js). «Ulike arter» henter dem arket trenger
  traced: { folder: 'skeletonPlates', key: 'species', files: Object.fromEntries([...PLATE_KINDS, ...TONE_KINDS].map((k) => [k, k])), when: traced },
  readsRawImage: true,
  maxLayers: 12,
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Triceratops', params: {} },
    { name: 'Fiskeskjelett', params: { species: 'barbel' } },
    { name: 'Hodeskaller på rekke', params: { species: 'mixed', part: 'skull', count: 12 } },
    { name: 'Slangeskjelett', params: { species: 'cobra' } },
    { name: 'Fossil i stein', params: { species: 'archaeopteryx', plumes: true, stone: true } },
    { name: 'Katteskjelett', params: { species: 'cat' } },
    { name: 'Eget foto av et skjelett', params: { source: 'photo' } },
  ],
  params: [
    { key: 'source', label: 'Skjelettene kommer fra', type: 'select', options: ['drawn', 'photo'], labels: { drawn: 'Gamle plansjer', photo: 'Leses fra et foto' }, default: 'drawn', noRandom: true },
    { key: 'species', label: 'Art', type: 'select', options: [...PLATE_KINDS, 'mixed'], legacy: UNTRACED, labels: LABELS, default: 'triceratops', onPick: { mixed: { count: { min: 9 } } }, showIf: isShaped, help: 'Alle artene er sporet strek for strek fra gamle plansjer. Navnene er dagens navn. Navnet i boken og hvem som tegnet, står under kildene.' },
    { key: 'look', label: 'Tegnemåte for skjelettet', type: 'select', options: ['plate'], legacy: ['built'], labels: { plate: 'Etter en gammel plansje', built: 'Bygget opp knokkel for knokkel' }, default: 'plate', showIf: (p) => hasPlate(p) && p.look === 'built' && !PLATE_ONLY.includes(p.species), noRandom: true, help: 'Dette oppsettet er fra før plansjene kom, og tegnes som før. Velg plansjen for å få knoklene slik de er i originalen.' },
    { key: 'plateEdge', label: 'Ytterkanten av skjelettet', type: 'select', options: ['strokes', 'whole'], labels: { strokes: 'Som i originalen, med små brudd', whole: 'Sammenhengende linje rundt alt' }, default: 'strokes', showIf: (p) => traced(p) && (p.species === 'mixed' ? p.part === 'whole' : hasWhole(p.species, p.part)), noRandom: true, help: 'Den sammenhengende linjen følger den samme kanten, men lukker bruddene, så pennen kan gå rundt uten å løftes.' },
    { key: 'part', label: 'Vis', type: 'select', options: ['whole', ...SKELETON_PARTS], labels: PART_LABELS, default: 'whole', showIf: isShaped, help: 'Noen av plansjene er ikke delt opp. Da vises hele skjelettet.' },
    { key: 'plumes', label: 'Avtrykk av fjærene', type: 'checkbox', default: false, showIf: canPlume, help: 'Urfuglen ligger som i fossilet fra Berlin, med vingene spredt og nakken bøyd bakover.' },
    { key: 'plumeMm', label: 'Avstand mellom strålene i fjærene (mm)', type: 'range', min: 0.4, max: 3, step: 0.05, default: 0.8, showIf: (p) => plumed(p) && !traced(p) },
    {
      key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3'],
      labels: { 1: 'Nivå 1: kantene av knoklene', 2: 'Nivå 2: også skyggestrekene', 3: 'Nivå 3: alle strekene i originalen' }, default: '3', noRandom: true,
      help: 'Nivå 1 passer til tykk tusj. Nivå 3 har også de korteste strekene og passer til en tynn penn.',
    },
    { key: 'count', label: 'Antall skjeletter', type: 'range', min: 1, max: 24, step: 1, default: 1, showIf: isShaped },
    { key: 'skeletonVariation', label: 'Variant av skjelettet', type: 'range', min: 1, max: 99, step: 1, default: 1, showIf: (p) => built(p) || (isShaped(p) && p.species === 'mixed') },
    { key: 'supplePct', label: 'Myk kroppsholdning (%)', type: 'range', min: 0, max: 150, step: 5, default: 60, showIf: (p) => built(p) && p.species !== 'adder' && p.part !== 'skull' && !plumed(p), help: 'Hvor mye nakke, rygg, hale og bein er bøyd. Null gir en rett og stiv stilling.' },
    { key: 'roundPct', label: 'Avrundede knokler (%)', type: 'range', min: 0, max: 100, step: 5, default: 50, showIf: built, help: 'Høye verdier gir myke, runde former. Tenner, klør og horn er alltid spisse.' },
    { key: 'fantasy', label: 'Fra virkelighet til fantasi (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, showIf: built },
    { key: 'fantasyForm', label: 'Slags fantasi', type: 'select', options: SKELETON_FANTASIES, labels: FORMS, default: 'wings', showIf: (p) => built(p) && p.fantasy > 0 },

    { key: 'plateTone', label: 'Skyggen på knoklene', type: 'select', options: ['plate', 'light'], labels: { plate: 'Som i plansjen', light: 'Fra lyset du flytter' }, default: 'plate', showIf: traced, noRandom: true, help: 'Som i plansjen: skyggestrekene fra originalen, uendret. Noen av plansjene har ingen skyggestreker. Med eget lys regnes skyggen ut fra omrisset.' },
    // Skyggen fra plansjen er fast. Lysfeltene vises når lyset kan flyttes
    ...lightFields(undefined, { shade: 'form' }).map((f) => (['lightDeg', 'lightHeightDeg', 'shadeAngleDeg', 'castShadow', 'shadeSpacingMm'].includes(f.key) ? { ...f, showIf: (p) => f.showIf(p) && !(traced(p) && p.plateTone === 'plate') } : f)),

    { type: 'heading', label: 'Form og funn' },
    { key: 'naturalPct', label: 'Naturlig variasjon (%)', type: 'range', min: 0, max: 200, step: 5, default: 60, showIf: built, help: 'Hvor ulike dyrene er i størrelsesforhold og stilling.' },
    { key: 'scatterPct', label: 'Knoklene er spredt (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, showIf: built, help: 'Som et funn der knoklene har flyttet seg før de ble dekket til.' },
    { key: 'missingPct', label: 'Knokler som mangler (%)', type: 'range', min: 0, max: 80, step: 1, default: 0, showIf: built },
    { key: 'stone', label: 'Fossil i en steinplate', type: 'checkbox', default: false, showIf: isShaped },
    { key: 'turnDeg', label: 'Drei hvert skjelett (°)', type: 'range', min: -180, max: 180, step: 1, default: 0, showIf: isShaped },
    { key: 'airPct', label: 'Luft mellom skjelettene (%)', type: 'range', min: 0, max: 60, step: 1, default: 12, showIf: drawnMany },

    ...photoFields({ heading: 'Lese skjelettet i fotoet', area: 'auto', grow: 'Fiktiv del: flere skjeletter rundt fotoet' }),
    ...fillFields('boneFill'),
  ],
};

const frameOf = (pts) => pts.reduce((m, [x, y]) => [Math.min(m[0], x), Math.min(m[1], y), Math.max(m[2], x), Math.max(m[3], y)], [Infinity, Infinity, -Infinity, -Infinity]);
const spin = (a, [x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const shift = (q, move) => ({ ...q, ...(q.ring && { ring: q.ring.map(move) }), ...(q.line && { line: q.line.map(move) }), ...(q.axis && { axis: q.axis.map(move) }), holes: q.holes.map((h) => h.map(move)), lines: q.lines.map((l) => l.map(move)) });

/** Ett dyr: knoklene med naturlig variasjon, spredning og hull i funnet, i artens egne mål. */
function animal(p, kind, seed) {
  const rng = createRng(seed);
  const noise = createNoise(seed);
  const natural = p.naturalPct / 100;
  const size = SKELETONS[kind].length;
  const pose = [rng.range(-1, 1) * natural, rng.range(-1, 1) * natural];
  const slim = 1 + rng.range(-0.06, 0.06) * natural;
  let bones = skeleton(kind, { part: p.part, fantasy: p.fantasy / 100, form: p.fantasyForm, rng, pose, supple: p.supplePct / 100, round: p.roundPct / 100, plumes: Boolean(p.plumes) && p.species === kind });
  // En myk forskyvning gjør hvert dyr litt forskjellig uten at ledd slipper hverandre
  const soft = (q, k) => noise.simplex2((q[0] / size) * 2.2 + k, (q[1] / size) * 2.2 - k) * size * 0.012 * natural;
  bones = bones.map((q) => shift(q, (v) => [v[0] + soft(v, 3), v[1] * slim + soft(v, 40)]));
  const dice = createRng(seed + 9);
  const loose = p.scatterPct / 100;
  const head = [dice.range(-1, 1), dice.range(-1, 1), dice.range(-1, 1)];
  return bones.filter((q) => {
    const gone = dice.random() < p.missingPct / 100;
    return !gone || (q.part === 'skull' && q.big);
  }).map((q) => {
    // Skallen holder sammen, resten flytter seg hver for seg
    const r = [dice.range(-1, 1), dice.range(-1, 1), dice.range(-1, 1)];
    if (!loose) return q;
    const [dx, dy, da] = q.part === 'skull' && p.part !== 'skull' ? head : r;
    const c = frameOf(q.part === 'skull' ? bones.filter((o) => o.part === 'skull' && o.ring).flatMap((o) => o.ring) : q.ring ?? q.line);
    const mid = [(c[0] + c[2]) / 2, (c[1] + c[3]) / 2];
    const far = size * 0.11 * loose ** 1.3 * (p.part === 'whole' ? 1 : 0.4);
    return shift(q, (v) => {
      const [x, y] = spin(da * loose * 1.4, [v[0] - mid[0], v[1] - mid[1]]);
      return [mid[0] + x + dx * far, mid[1] + y + dy * far];
    });
  });
}

/** Midtlinjen i et smalt omriss: gjennomsnittet av de to sidene mellom endene. */
function midline(ring) {
  let far = [0, 0, -1];
  const pts = ring.slice(0, -1);
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    const d = (pts[i][0] - pts[j][0]) ** 2 + (pts[i][1] - pts[j][1]) ** 2;
    if (d > far[2]) far = [i, j, d];
  }
  const [i, j] = far;
  const [one, two] = [pts.slice(i, j + 1), [...pts.slice(j), ...pts.slice(0, i + 1)].reverse()];
  const at = (l, t) => l[Math.round(t * (l.length - 1))];
  return Array.from({ length: 7 }, (_, k) => [0, 1].map((c) => (at(one, k / 6)[c] + at(two, k / 6)[c]) / 2));
}
/** Vanlig tykkelse på et avlangt omriss. */
function thickness(ring) {
  let [area, around] = [0, 0];
  for (let i = 1; i < ring.length; i++) {
    area += (ring[i - 1][0] * ring[i][1] - ring[i - 1][1] * ring[i][0]) / 2;
    around += Math.hypot(ring[i][0] - ring[i - 1][0], ring[i][1] - ring[i - 1][1]);
  }
  return around ? (2 * Math.abs(area)) / around : 0;
}
const FINE = 0.45; // mm. Smalere knokler tegnes som én strek
const TIGHT = 0.75; // mm. Står virvler og ribbein tettere, tas noen bort
const BOLD = 0.016; // På nivå 1 er grensen minst denne andelen av tegningen, så den tåler en tykk penn

/** Artene som har en egen plansje av delen. Fossilet i stein passer ikke på et ark sammen med tegnede skjeletter,
    og hodet til månefisken har så tette streker at det blir en svart flekk i et ark med hodeskaller. */
const kindsWith = (part) => PLATE_KINDS.filter((k) => k !== 'archaeopteryx' && !(k === 'moonfish' && part === 'skull')).filter((k) => part === 'whole' || platePartsOf(k).includes(part) || (part === 'chest' && platePartsOf(k).length > 1));

/** Skjelettet slik det er sporet fra plansjen: omriss, streker og skygge fra originalen. */
function plateMake(p, b, { alone }) {
  const level = Number(p.detail);
  const turn = (p.turnDeg * Math.PI) / 180;
  const load = (kind) => {
    const plate = skeletonPlate(kind, p.part);
    plate.main = [...plate.main, ...(p.plateEdge === 'whole' && plate.whole.length ? plate.whole : plate.edge)];
    plate.whole = plate.edge = [];
    if (!p.plumes) plate.plume = [];
    if (!p.stone || p.species === 'mixed') plate.stone = [];
    for (const key of Object.keys(plate)) plate[key] = plate[key].map((l) => l.map((v) => spin(turn, v)));
    return { plate, box: frameOf(Object.entries(plate).flatMap(([key, l]) => (key === 'shade' || key === 'cells' ? [] : l.flat()))) };
  };
  const n = alone ? 1 : Math.round(p.count);
  const all = p.species === 'mixed' ? kindsWith(p.part) : [p.species];
  // Er det flere skjeletter enn arter, kommer artene igjen
  const loaded = new Map();
  // Skrittet må ikke gå opp i antall arter, ellers kommer bare noen få av dem med
  let stride = STRIDE;
  while (all.length > 1 && Array.from({ length: all.length - 1 }, (_, i) => i + 1).some((i) => (i * stride) % all.length === 0)) stride++;
  const made = Array.from({ length: n }, (_, i) => {
    const kind = all[(i * stride + Math.round(p.skeletonVariation) - 1) % all.length];
    if (!loaded.has(kind)) loaded.set(kind, load(kind));
    return loaded.get(kind);
  });
  const spots = gridSpots(b, n, made.reduce((s, { box }) => s + (box[3] - box[1]) / (box[2] - box[0]), 0) / n, n > 1 ? 1 - p.airPct / 100 : 1);
  const lit = isLit(p);
  const ownLight = lit && p.plateTone === 'light';
  const sun = lightFrom(p.lightDeg, p.lightHeightDeg);
  const low = Math.hypot(sun[0], sun[1]);
  const light = low > 0.01 ? [sun[0] / low, sun[1] / low] : [0, -1];
  const tone = ownLight && p.shade === 'form' ? Math.min(1.3, (0.78 * low * p.shadePct) / 100) : 0;
  const out = { main: [], sharp: [], hollow: [], shadow: [], fine: [], plume: [], stone: [], cells: [], solids: [] };
  spots.slice(0, n).forEach((spot, i) => {
    const { plate, box } = made[i];
    const k = Math.min(spot.w / (box[2] - box[0]), spot.h / (box[3] - box[1])) * 0.985;
    const place = ([x, y]) => [spot.x + (x - (box[0] + box[2]) / 2) * k, spot.y + (y - (box[1] + box[3]) / 2) * k];
    const least = level === 1 ? 1.6 : 0.35; // mm. Kortere streker blir bare prikker
    const put = (key, lines, min = least) => out[key].push(...lines.map((l) => l.map(place)).filter((l) => length(l) >= min));
    const placed = (list) => list.map((q) => ({ ring: q.ring.map(place), holes: q.holes.map((h) => h.map(place)) })).filter((q) => length(q.ring) >= least * 2);
    const drawn = placed(platesWithHoles(plate.bones));
    const bones = [...drawn, ...placed(cellsWithHoles(plate.cells))];
    for (const { ring, holes } of drawn) out.main.push(ring, ...holes.filter((h) => length(h) >= least * 2));
    put('main', plate.ribs);
    // Strekene i et kobberstikk er delt der de møtes. Korte biter må være med, ellers blir det hull i linjene.
    put('main', plate.main, JOINT);
    if (level > 1) put('fine', plate.inner, plate.main.length ? JOINT : level === 2 ? 2.5 : 0.35);
    if (level > 2) put('fine', plate.twigs, DOT);
    put('plume', plate.plume, level === 1 ? 4 : 0.8);
    put('stone', plate.stone, level === 1 ? 4 : 0.8);
    if (lit && !ownLight) {
      // Alle skyggestrekene i plansjen er med. Skrus styrken ned under 100, blir det færre av dem.
      const share = Math.min(1, p.shadePct / 100);
      if (level > 1) put('shadow', plate.shade.filter((_, j) => Math.floor((j + 1) * share) > Math.floor(j * share)), JOINT);
    } else if (tone > 0.02) {
      const rng = createRng(500 + i);
      for (const { ring, holes } of bones) out.shadow.push(...cutAway(edgeShade(ring, { light, spacing: p.shadeSpacingMm * (level === 1 ? 2 : 1), tone, rng }), holes.map((h) => ({ ring: h }))));
    }
    if (ownLight && (p.shade !== 'form' || p.castShadow)) out.solids.push(boneSolid(bones.map((q) => ({ ...q, box: frameOf(q.ring) })), { plain: p.shade === 'form' ? sun : null }));
    if (p.boneFill !== 'none') out.cells.push(...bones.map((q) => [q.ring, ...q.holes]));
  });
  return out;
}
const JOINT = 0.08; // mm. Den korteste biten som holder to streker sammen
const DOT = 0.05; // mm. Korte prikker i originalen er med
const STRIDE = 7; // Så artene på arket ikke står i samme rekkefølge som i menyen

/** Eldre oppsett ble tegnet før plansjene kom, og skal se ut som før. */
export const upgradeParams = (params) => (params.look === undefined ? { species: 'trex', detail: '2', ...params, look: 'built' } : params);

function make(p, b, { alone }) {
  if (traced(p)) return plateMake(p, b, { alone });
  const seed = Math.round(p.skeletonVariation) * 71;
  const n = alone ? 1 : Math.round(p.count);
  const level = Number(p.detail);
  const turn = (p.turnDeg * Math.PI) / 180;
  const inner = p.stone ? { x: b.x + b.w * 0.07, y: b.y + b.h * 0.07, w: b.w * 0.86, h: b.h * 0.86 } : b;
  const made = Array.from({ length: n }, (_, i) => {
    const kind = p.species === 'mixed' ? SKELETON_KINDS[(i * 5 + Math.round(p.skeletonVariation) + 2) % SKELETON_KINDS.length] : p.species;
    const bones = animal(p, kind, seed + i * 13).map((q) => shift(q, (v) => spin(turn, v)));
    return { bones, box: frameOf(bones.flatMap((q) => q.ring ?? q.line)) };
  });
  const spots = gridSpots(inner, n, made.reduce((s, { box }) => s + (box[3] - box[1]) / (box[2] - box[0]), 0) / n, n > 1 ? 1 - p.airPct / 100 : 1);
  const lit = isLit(p);
  const sun = lightFrom(lit ? p.lightDeg : 315, lit ? p.lightHeightDeg : 40);
  const low = Math.hypot(sun[0], sun[1]);
  const light = low > 0.01 ? [sun[0] / low, sun[1] / low] : [0, -1];
  // Lavt lys gir bredere skygge. «Streker som følger formen» er korte streker fra kanten, som i et kobberstikk.
  const tone = lit && p.shade === 'form' ? Math.min(1.3, (0.78 * low * p.shadePct) / 100) : 0;
  const out = { main: [], sharp: [], hollow: [], shadow: [], fine: [], plume: [], stone: [], cells: [], solids: [] };
  const every = [];
  made.forEach(({ bones, box }, i) => {
    const k = Math.min(spots[i].w / (box[2] - box[0]), spots[i].h / (box[3] - box[1])) * 0.985;
    const place = ([x, y]) => [spots[i].x + (x - (box[0] + box[2]) / 2) * k, spots[i].y + (y - (box[1] + box[3]) / 2) * k];
    const narrow = level === 1 ? Math.max(FINE * 2, Math.min(spots[i].w, spots[i].h) * BOLD) : FINE;
    const tight = level === 1 ? TIGHT * 2 : TIGHT;
    const front = [];
    const rng = createRng(seed + 300 + i);
    const noise = createNoise(seed + 300 + i);
    for (const raw of bones) {
      const crowd = raw.pitch * k < tight;
      if (crowd && !raw.axis && raw.step % Math.ceil(tight / (raw.pitch * k))) continue;
      const q = shift(raw, place);
      const put = (key, lines, shortest = 0.25) => out[key].push(...cutAway(lines, front, shortest));
      if (q.plume) {
        // Et avtrykk er svakt: omriss og skaft er hele, og strålene mangler her og der
        put('plume', plumeLines(q, { spacing: p.plumeMm, level, noise, rng }), 0.5);
        front.push({ ring: q.ring, box: frameOf(q.ring), plume: true });
        continue;
      }
      if (q.line) {
        if (level > 1) put('fine', [q.line]);
        continue;
      }
      if ((crowd && q.axis) || (!q.big && ((level === 1 && q.small) || thickness(q.ring) < narrow))) {
        put(q.sharp ? 'sharp' : 'main', [q.axis ?? midline(q.ring)]);
        if (!q.axis) continue;
        front.push({ ring: q.ring, box: frameOf(q.ring) });
        continue;
      }
      put(q.sharp ? 'sharp' : 'main', [q.ring, ...q.holes]);
      if (level > 1) {
        put('fine', q.lines);
        for (const h of q.holes) put('hollow', hollowShade(h, { light, spacing: p.shadeSpacingMm, pattern: isLoose(p.shade) ? p.shade : undefined, rng, noise }));
      }
      if (tone > 0.02) put('shadow', cutAway(edgeShade(q.ring, { light, spacing: p.shadeSpacingMm * (level === 1 ? 2 : 1), tone, flat: q.big, rng }), q.holes.map((ring) => ({ ring }))));
      if (level > 2 && q.big) {
        // Fine sprekker i de store platene
        const c = frameOf(q.ring);
        for (let j = 0; j < 10; j++) {
          let [x, y] = [rng.range(c[0], c[2]), rng.range(c[1], c[3])];
          let t = rng.range(0, 6.3);
          const crack = [[x, y]];
          for (let m = 0; m < 7; m++) {
            t += rng.range(-0.6, 0.6);
            crack.push([x += Math.cos(t) * (c[2] - c[0]) * 0.02, y += Math.sin(t) * (c[2] - c[0]) * 0.02]);
          }
          if (crack.every((v) => inside(q.ring, v) && !q.holes.some((h) => inside(h, v)))) put('fine', [crack]);
        }
      }
      if (level > 2 && !q.big && !q.sharp) put('fine', grainOf(q.ring), 0.6);
      if (p.boneFill !== 'none') out.cells.push([q.ring, ...front.filter((f) => touches(f.box, frameOf(q.ring))).map((f) => f.ring), ...q.holes]);
      front.push({ ring: q.ring, box: frameOf(q.ring), holes: q.holes, big: q.big });
    }
    const solid = front.filter((f) => !f.plume);
    if (lit && solid.length && (p.shade !== 'form' || p.castShadow)) out.solids.push(boneSolid(solid.map((f) => ({ holes: [], ...f })), { plain: p.shade === 'form' ? sun : null }));
    every.push(...front);
  });
  if (p.stone && every.length) out.stone = stoneAround(b, every, seed + 800, level);
  return out;
}
/** Strekene i avtrykket av én fjær: skaftet, kanten på begge sider og strålene i fanen. */
function plumeLines({ ring, axis }, { spacing, level, noise, rng }) {
  const n = axis.length;
  const sides = [ring.slice(0, n), ring.slice(n, 2 * n).reverse()];
  const out = [axis.slice(0, -1), [...sides[0].slice(1), ...sides[1].slice(1, -1).reverse()]];
  if (level === 1) return out;
  const at = (l, s) => {
    const f = Math.max(0, Math.min(1, s)) * (n - 1);
    const i = Math.min(n - 2, Math.floor(f));
    return [0, 1].map((c) => l[i][c] + (l[i + 1][c] - l[i][c]) * (f - i));
  };
  const total = length(axis);
  sides.forEach((edge, k) => {
    // Strålene skrår fram mot spissen
    const reach = Math.hypot(edge[n >> 1][0] - axis[n >> 1][0], edge[n >> 1][1] - axis[n >> 1][1]) * 1.5;
    for (let d = total * 0.06 + (k * spacing) / 2; d < total - reach * 0.6; d += spacing) {
      const [p, q] = [at(axis, d / total), at(edge, (d + reach) / total)];
      if (noise.simplex2(p[0] * 0.09 + 7, p[1] * 0.09) < -0.58) continue;
      const [a, b] = [rng.range(0, 0.08), rng.range(0.86, 1)];
      out.push([a, b].map((t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]));
    }
  });
  return out;
}
/** Fine streker langs en knokkel, som i beinvevet i skaftet. Svært smale og runde knokler får ingen. */
function grainOf(ring) {
  const wide = thickness(ring);
  if (wide < 0.9) return [];
  const axis = resample(midline(ring), 0.8);
  if (length(axis) < wide * 2.2) return [];
  const rows = wide > 2.4 ? [-0.24, 0, 0.24] : [-0.17, 0.17];
  return rows.map((v, r) => {
    const [from, to] = [[0.16, 0.7], [0.34, 0.86], [0.22, 0.62]][r].map((t) => Math.round(t * (axis.length - 1)));
    return axis.slice(from, to + 1).map(([x, y], i) => {
      const [a, b] = [axis[Math.max(0, from + i - 1)], axis[Math.min(axis.length - 1, from + i + 1)]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [x - ((b[1] - a[1]) / l) * wide * v, y + ((b[0] - a[0]) / l) * wide * v];
    });
  }).filter((pl) => pl.length > 1 && pl.every((q) => inside(ring, q)));
}
const touches = (a, b) => a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3];
function inside(ring, [x, y]) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if ((ring[i][1] > y) !== (ring[j][1] > y) && x < ((ring[j][0] - ring[i][0]) * (y - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) hit = !hit;
  return hit;
}

export const generate = naturePattern({
  parts: [['main', 'Knokler'], ['sharp', 'Tenner, klør og horn', '#7a5a34'], ['hollow', 'Hulrom', '#6f6458'], ['fine', 'Fine detaljer', '#8a7d6c'], ['plume', 'Avtrykk av fjær', '#8a6f52'], ['stone', 'Stein', '#a08a6c']],
  make, kind: 'bones', fillKey: 'boneFill', seedKey: 'skeletonVariation', minCell: 1.5, joined: true, photoRelief: { body: 0.8 },
});
