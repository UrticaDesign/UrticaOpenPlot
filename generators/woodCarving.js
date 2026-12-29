// generators/woodCarving.js
// Treskjæring: karveskurd, akantus, ranker, dyr i slyng og flettede bånd. Tegnes snitt for snitt, eller leses fra et foto.

import { CARVING_PLATES, plateLines } from '../core/carvingPlates.js';
import { beastCarving, chipCarving, plaitCarving, scrollCarving } from '../core/carving.js';
import { culturePhotoFields, readCulture } from '../core/culturePhoto.js';
import { isLit, lightFields } from '../core/light.js';
import { longGrain } from '../core/longGrain.js';
import { fillFields, isPhoto, isShaped, naturePattern, photoFields } from '../core/naturePattern.js';
import { createNoise } from '../core/noise.js';
import { surfaceGrows } from '../core/photoSurface.js';
import { resample } from '../core/polyline.js';
import { createRng } from '../core/prng.js';
import { relief } from '../core/relief.js';
import { cutAway } from '../core/woodDetails.js';
import { divide } from '../core/woodFiction.js';

export const CARVINGS = ['chip', ...Object.keys(CARVING_PLATES), 'acanthus', 'vine', 'beast', 'plait'];
export const CARVING_FANTASIES = ['mirror', 'swirl', 'bend'];
const LABELS = { salin607: 'Dyr i slyng fra Gotland, sporet etter Salin (1904)', salin567: 'Seks dyr flettet i hverandre, sporet etter Salin (1904)', meyer26a: 'Akantusranke, sporet etter Meyers ornamentbok (1888)', meyer26b: 'Akantusranke med rosett, sporet etter Meyers ornamentbok (1888)', chip: 'Karveskurd med rosetter og trekanter', acanthus: 'Akantus med bladranker', vine: 'Ranke med spiraler, som på stavkirkeportaler', beast: 'Dyr i slyng, i Urnes-stil', plait: 'Flettede bånd' };
const FORMS = { mirror: 'Speilet som i et kaleidoskop', swirl: 'Mønsteret virvler', bend: 'Treet bølger' };
const is = (...k) => (p) => isShaped(p) && k.includes(p.carving);
const traced = (p) => p.carving in CARVING_PLATES;
const built = (p) => isShaped(p) && !traced(p);

// Bygde mønstre som er tatt ut av valgene fordi verktøyet har sporede. Gamle oppsett og lenker tegner dem fortsatt.
const BUILT_OUT = ['acanthus', 'vine', 'beast'];

export const meta = {
  id: 'woodCarving',
  name: 'Treskjæring',
  category: 'Kultur og håndverk',
  seedless: true, // «Variant av skjæringen» bestemmer i stedet
  usesImage: isPhoto,
  wholeSheet: surfaceGrows,
  readsRawImage: true,
  maxLayers: 12,
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Karveskurd på en fjøl', params: {} },
    { name: 'Rundt lokk med rosett', params: { shape: 'round' } },
    { name: 'Akantusranke, sporet', params: { carving: 'meyer26a' } },
    { name: 'Dyr i slyng, sporet', params: { carving: 'salin607' } },
    { name: 'Relieff med lys fra siden', params: { carving: 'meyer26b', shade: 'form' } },
    { name: 'Fantasi: kaleidoskop', params: { carving: 'meyer26b', fantasy: 100 } },
    { name: 'Eget foto av en utskjæring', params: { source: 'photo' } },
  ],
  params: [
    { key: 'source', label: 'Utskjæringen kommer fra', type: 'select', options: ['drawn', 'photo'], labels: { drawn: 'Regnes ut', photo: 'Leses fra et foto' }, default: 'drawn', noRandom: true, help: 'Ta bildet rett forfra, med mykt lys fra siden. En utskjæring av en kunstner som lever, eller som døde for under 70 år siden, kan være vernet av opphavsrett.' },
    { key: 'carving', label: 'Slags skjæring', type: 'select', options: CARVINGS.filter((c) => !BUILT_OUT.includes(c)), legacy: BUILT_OUT, labels: LABELS, default: 'chip', showIf: isShaped, help: 'De to sporede akantusrankene følger en gammel ornamenttegning strek for strek. De andre mønstrene er tegnet for programmet i hver stil, og er ikke tegnet av etter en bestemt gjenstand.' },
    { key: 'shape', label: 'Form på treet', type: 'select', options: ['panel', 'long', 'round'], labels: { panel: 'Fjøl eller eske', long: 'Langt og smalt, som et mangletre', round: 'Rundt lokk' }, default: 'panel', showIf: is('chip') },
    {
      key: 'detail', label: 'Detaljnivå', type: 'select', options: ['1', '2', '3', '4'],
      labels: { 1: 'Nivå 1: bare omriss', 2: 'Nivå 2: også snittene', 3: 'Nivå 3: også flere snitt og furer', 4: 'Nivå 4: også årene i treet' }, default: '3', noRandom: true,
      help: 'Nivå 1 passer til tykk tusj. Nivå 4 passer til en tynn penn og et stort ark.',
    },
    { key: 'sizeMm', label: 'Størrelse på mønsteret (mm)', type: 'range', min: 15, max: 160, step: 1, default: 48, showIf: built },
    { key: 'carvingVariation', label: 'Variant av skjæringen', type: 'range', min: 1, max: 99, step: 1, default: 1, showIf: built },
    { key: 'fantasy', label: 'Fra virkelighet til fantasi (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, showIf: isShaped },
    { key: 'fantasyForm', label: 'Slags fantasi', type: 'select', options: CARVING_FANTASIES, labels: FORMS, default: 'mirror', showIf: (p) => isShaped(p) && p.fantasy > 0 },

    ...lightFields(),

    { type: 'heading', label: 'Form på skjæringen' },
    { key: 'mirrored', label: 'Speil ranken om midten', type: 'checkbox', default: false, showIf: is('acanthus', 'vine', ...Object.keys(CARVING_PLATES)) },
    { key: 'strands', label: 'Antall bånd i fletningen', type: 'range', min: 2, max: 7, step: 1, default: 3, showIf: is('plait') },
    { key: 'bandPct', label: 'Bredde på de tynne båndene (%)', type: 'range', min: 50, max: 220, step: 5, default: 100, showIf: is('beast') },
    { key: 'naturalPct', label: 'Naturlig variasjon (%)', type: 'range', min: 0, max: 200, step: 5, default: 60, showIf: built, help: 'Hånden er aldri helt lik fra snitt til snitt.' },
    { key: 'wearPct', label: 'Slitasje (%)', type: 'range', min: 0, max: 90, step: 1, default: 0, showIf: isShaped },
    { key: 'frame', label: 'Kant rundt', type: 'checkbox', default: true, showIf: isShaped },

    ...photoFields({ heading: 'Lese utskjæringen i fotoet', area: 'whole', grow: 'Fiktiv del: mønsteret fortsetter utenfor fotoet' }).flatMap((f) => (f.key === 'sensitivity' ? [...culturePhotoFields('side', { form: 'outline', depth: 'raised' }), f] : [f])),
    ...fillFields('carvingFill'),
  ],
};

function make(p, b) {
  const seed = Math.round(p.carvingVariation) * 59;
  const rng = createRng(seed);
  const noise = createNoise(seed);
  const level = Number(p.detail);
  const o = { size: p.sizeMm, level, rng, natural: p.naturalPct / 100, shape: p.shape, mirror: p.mirrored, strands: Math.round(p.strands), fine: p.bandPct / 100, leaf: p.carving };
  const draw = traced(p) ? tracedCarving(CARVING_PLATES[p.carving]) : { chip: chipCarving, acanthus: scrollCarving, vine: scrollCarving, beast: beastCarving, plait: plaitCarving }[p.carving];
  const got = draw(b, o);
  if (!p.frame && p.carving !== 'chip') got.border = [];
  const f = p.fantasy / 100;
  const round = p.carving === 'chip' && p.shape === 'round';
  const mid = [b.x + b.w / 2, b.y + b.h / 2];
  let lists = { main: got.main, inner: got.inner, border: got.border };
  let cells = got.cells;
  let edge = round ? circle(mid, Math.min(b.w, b.h) / 2) : p.carving === 'chip' && p.shape === 'long' ? boxRing({ x: mid[0] - Math.min(b.w, b.h * 0.3) / 2, y: b.y, w: Math.min(b.w, b.h * 0.3), h: b.h }) : boxRing(b);
  if (f > 0 && p.fantasyForm === 'mirror') {
    // Et kakestykke av mønsteret speiles rundt midten
    const n = 2 * Math.round(3 + f * 3);
    const R = Math.min(b.w, b.h) / 2;
    const wedge = Math.PI / (n / 2);
    const pick = mid;
    // Stykket tas der mønsteret er tettest
    const many = 48;
    const heavy = new Array(many).fill(0);
    for (const l of [...lists.main, ...lists.inner]) for (const [x, y] of resample(l, 2)) heavy[Math.floor(((Math.atan2(y - pick[1], x - pick[0]) + Math.PI) / (2 * Math.PI)) * many) % many]++;
    const wide = Math.max(1, Math.round(many / n));
    const sum = (i) => heavy.slice(i, i + wide).reduce((t, v) => t + v, 0);
    let best = 0;
    for (let i = 0; i + wide <= many; i++) if (sum(i) > sum(best)) best = i;
    const start = Math.min((best / many) * 2 * Math.PI, 2 * Math.PI - wedge - 1e-6);
    const inWedge = (x, y) => {
      const [u, v] = [x - pick[0], y - pick[1]];
      const a = Math.atan2(v, u) + Math.PI;
      return Math.hypot(u, v) < R && a > start && a < start + wedge;
    };
    const copy = (l) => Array.from({ length: n }, (_, i) => l.map(([x, y]) => {
      const [d, a] = [Math.hypot(x - pick[0], y - pick[1]), Math.atan2(y - pick[1], x - pick[0]) + Math.PI - start];
      const t = i % 2 ? (i + 1) * wedge - a : i * wedge + a;
      return [mid[0] + Math.cos(t) * d, mid[1] + Math.sin(t) * d];
    }));
    // Kniven i kanten av stykket deler lange, rette linjer på riktig sted når de er tett punkterte
    lists = Object.fromEntries(Object.entries(lists).map(([k, l]) => [k, k === 'border' && p.carving !== 'chip' ? [circle(mid, R), circle(mid, R * 0.985)] : divide(l.map((q) => resample(q, 1)), inWedge, 0.5).yes.flatMap(copy)]));
    cells = cells.filter((set) => set[0].every((q) => inWedge(...q))).flatMap((set) => {
      const all = set.map(copy);
      return Array.from({ length: n }, (_, i) => all.map((q) => q[i]));
    });
    edge = circle(mid, R);
    if (p.carving === 'chip') lists.border.push(edge);
  } else if (f > 0) {
    const R = Math.hypot(b.w, b.h) / 2;
    const warp = p.fantasyForm === 'swirl'
      ? ([x, y]) => {
        const [u, v] = [x - mid[0], y - mid[1]];
        const d = Math.min(1, Math.hypot(u / (b.w / 2), v / (b.h / 2)));
        const a = f * 2.6 * (1 - d) ** 2;
        return [mid[0] + u * Math.cos(a) - v * Math.sin(a), mid[1] + u * Math.sin(a) + v * Math.cos(a)];
      }
      : ([x, y]) => {
        const k = 1 - 0.16 * f;
        const [u, v] = [(x - mid[0]) * k, (y - mid[1]) * k];
        return [mid[0] + u + f * b.w * 0.05 * noise.simplex2((u / R) * 1.3, (v / R) * 1.3), mid[1] + v + f * b.h * 0.05 * noise.simplex2((u / R) * 1.3 + 9, (v / R) * 1.3 + 5)];
      };
    const go = (l) => resample(l, 1).map(warp);
    lists = Object.fromEntries(Object.entries(lists).map(([k, l]) => [k, l.map(go)]));
    cells = cells.map((set) => set.map((r) => {
      const q = go(r);
      return [...q, q[0]];
    }));
    edge = go(edge);
  }
  if (p.wearPct) {
    const worn = (x, y) => noise.simplex2(x * 0.03, y * 0.03 + 20) * 0.65 + noise.simplex2(x * 0.3, y * 0.3) * 0.35 < 0.95 - 1.5 * (p.wearPct / 100);
    lists = Object.fromEntries(Object.entries(lists).map(([k, l]) => [k, divide(l, worn, 0.6).yes]));
  }
  const grain = level > 3 ? cutAway(longGrain([edge], { spacing: 2.2, angle: Math.PI / 2, noise }), cells.map((q) => ({ ring: q[0] })), 1.5) : [];
  // Bladene i en utskjæring ligger over treet rundt, mens snittene i karveskurd er groper
  return { ...lists, grain, cells, solids: isLit(p) ? relief(cells.map((rings) => ({ rings })), { sign: got.sign }) : [] };
}

/** En sporet tegning som utskjæring: alle strekene er omriss, og nivå 1 og 2 tar bare med de lengste. */
const tracedCarving = (plate) => (b, o) => {
  const inner = { x: b.x + b.w * 0.05, y: b.y + b.h * 0.05, w: b.w * 0.9, h: b.h * 0.9 };
  const shortest = [0.03, 0.012, 0, 0][o.level - 1];
  const half = { ...inner, w: inner.w / 2 };
  const main = o.mirror
    ? [...plateLines(plate, half, { shortest }), ...plateLines(plate, { ...half, x: inner.x + inner.w / 2 }, { shortest, mirror: true })]
    : plateLines(plate, inner, { shortest });
  return { main, inner: [], border: [boxRing(b)], cells: [], sign: 1 };
};

const boxRing = (b) => [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h], [b.x, b.y]];
const circle = ([x, y], r) => Array.from({ length: 181 }, (_, i) => [x + Math.cos(((i % 180) / 180) * Math.PI * 2) * r, y + Math.sin(((i % 180) / 180) * Math.PI * 2) * r]);

export const generate = naturePattern({
  parts: [['main', 'Omriss'], ['inner', 'Snitt og furer', '#7a5a38'], ['border', 'Kant og bord', '#4a3520'], ['grain', 'Årer i treet', '#b39b7a']],
  make, read: readCulture, kind: 'woodcut', fillKey: 'carvingFill', seedKey: 'carvingVariation', minCell: 1.5, photoRelief: {},
});
