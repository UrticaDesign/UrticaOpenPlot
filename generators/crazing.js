// generators/crazing.js
// Krakelert glasur og batikk: sprekkene i glasuren på et fat, en skål eller en vase, og sprekkene i voksen på batikk.
// Regnes ut etter hvordan sprekkene vokser, eller leses fra et foto.

import { crackField, crackWidth, growCracks, looseEdge, MOTIFS, motifs, ringTest, snowflakes, vessel, VESSELS } from '../core/crazing.js';
import { isLit, lightFields } from '../core/light.js';
import { fillFields, isPhoto, isShaped, naturePattern, photoFields } from '../core/naturePattern.js';
import { createNoise } from '../core/noise.js';
import { surfaceGrows } from '../core/photoSurface.js';
import { resample, simplify } from '../core/polyline.js';
import { createRng } from '../core/prng.js';
import { ribbon } from '../core/woodDetails.js';
import { divide } from '../core/woodFiction.js';

const onCloth = (p) => isShaped(p) && p.kind === 'batik';
const glaze = (p) => isShaped(p) && p.kind !== 'batik';
const figures = (p) => onCloth(p) && p.motif !== 'none';

export const meta = {
  id: 'crazing',
  name: 'Krakelert glasur og batikk',
  category: 'Natur og kultur',
  maxLayers: 7,
  seedless: true, // «Variant av sprekkene» bestemmer i stedet
  usesImage: isPhoto,
  tileMotif: (p) => glaze(p) && !isPhoto(p) && p.object !== 'sheet', // en krukke gjentas, en glasur speiles
  wholeSheet: surfaceGrows,
  readsRawImage: true,
  // «Kom i gang»-knappene (core/starts.js)
  starts: [
    { name: 'Vase med to slags sprekker', params: {} },
    { name: 'Fat med fine sprekker', params: { kind: 'fine', object: 'plate', sizeMm: 9 } },
    { name: 'Skål i raku', params: { kind: 'raku', object: 'bowl', sizeMm: 24 } },
    { name: 'Snøflak i glasuren', params: { kind: 'snow', object: 'sheet', sizeMm: 26 } },
    { name: 'Batikk med blomster', params: { kind: 'batik', motif: 'flowers', sizeMm: 15, dyeFill: 'hand' } },
    { name: 'Krøllet batikk', params: { kind: 'batik', motif: 'none', pullPct: 80, pullDeg: 25 } },
    { name: 'Eget foto av sprekker', params: { source: 'photo' } },
  ],
  params: [
    { key: 'source', label: 'Sprekkene kommer fra', type: 'select', options: ['drawn', 'photo'], labels: { drawn: 'Regnes ut', photo: 'Leses fra et foto' }, default: 'drawn', noRandom: true },
    { key: 'kind', label: 'Slags', type: 'select', options: ['two', 'fine', 'raku', 'snow', 'batik'], labels: { two: 'Glasur med store og små sprekker', fine: 'Glasur med fine, jevne sprekker', raku: 'Raku med grove sprekker', snow: 'Glasur med snøflak, lag på lag', batik: 'Batikk med sprekker i voksen' }, default: 'two', showIf: isShaped, help: 'Glasuren krymper mer enn leiren når den kjølner, og sprekker. I batikk sprekker voksen når stoffet krølles, og fargen siver inn.' },
    { key: 'object', label: 'Glasuren ligger på', type: 'select', options: ['sheet', ...VESSELS], labels: { sheet: 'Hele arket', plate: 'Et fat', bowl: 'En skål', jar: 'En krukke', vase: 'En vase' }, default: 'vase', showIf: (p) => glaze(p) && !isPhoto(p) },
    { key: 'motif', label: 'Figurer på stoffet', type: 'select', options: MOTIFS, labels: { none: 'Ingen', flowers: 'Blomster', leaves: 'Blader', dots: 'Runde flekker', stripes: 'Bølgete striper' }, default: 'flowers', showIf: onCloth, help: 'Figurene er tegnet for programmet. De etterligner ikke mønstre som hører til bestemte steder eller familier.' },
    { key: 'waxOn', label: 'Voksen ligger på', type: 'select', options: ['ground', 'motif'], labels: { ground: 'Bunnen, så figurene blir farget', motif: 'Figurene, så bunnen blir farget' }, default: 'ground', showIf: figures, help: 'Sprekkene kommer bare der det er voks.' },
    { key: 'motifMm', label: 'Størrelse på figurene (mm)', type: 'range', min: 10, max: 120, step: 1, default: 48, showIf: figures },
    { key: 'sizeMm', label: 'Avstand mellom sprekkene (mm)', type: 'range', min: 3, max: 80, step: 0.5, default: 20, showIf: isShaped },
    { key: 'crazeVariation', label: 'Variant av sprekkene', type: 'range', min: 1, max: 99, step: 1, default: 1, showIf: isShaped },
    { key: 'fantasy', label: 'Fra virkelighet til fantasi (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, showIf: isShaped, help: 'Sprekkene bøyer seg i buer.' },

    { type: 'heading', label: 'Form på sprekkene' },
    { key: 'crackMm', label: 'Bredde på sprekkene (mm)', type: 'range', min: 0, max: 5, step: 0.1, default: 1.4, showIf: (p) => isShaped(p) && p.kind !== 'snow', help: 'De eldste sprekkene blir bredest. De smaleste blir én enkel strek.' },
    { key: 'smallPct', label: 'Fine sprekker mellom de store (%)', type: 'range', min: 0, max: 100, step: 1, default: 60, showIf: isShaped },
    { key: 'unevenPct', label: 'Ulik størrelse på rutene (%)', type: 'range', min: 0, max: 100, step: 1, default: 40, showIf: isShaped },
    { key: 'wigglePct', label: 'Uro i sprekkene (%)', type: 'range', min: 0, max: 100, step: 1, default: 30, showIf: isShaped },
    { key: 'pullPct', label: 'Krøllet i én retning (%)', type: 'range', min: 0, max: 100, step: 1, default: 25, showIf: onCloth },
    { key: 'pullDeg', label: 'Retning på krøllene (°)', type: 'range', min: -90, max: 90, step: 1, default: 35, showIf: (p) => onCloth(p) && p.pullPct > 0 },
    { key: 'tiltPct', label: 'Sett ovenfra (%)', type: 'range', min: 0, max: 60, step: 1, default: 20, showIf: (p) => glaze(p) && !isPhoto(p) && ['bowl', 'jar', 'vase'].includes(p.object) },

    ...photoFields({ heading: 'Lese sprekkene i fotoet' }),
    ...lightFields((p) => !isPhoto(p) && p.kind !== 'batik' && p.object !== 'sheet'),
    ...fillFields('dyeFill', { when: (p) => isPhoto(p) || figures(p) }),
  ],
};

// Hver sort: hvor mye av uroen den bruker, bredden på hovedsprekkene, og hvor tette de fine sprekkene er
const KINDS = {
  two: { wiggle: 0.55, wide: 1, small: 0.15, thin: 0.3 },
  fine: { wiggle: 0.35, wide: 0.45, small: 0.3, thin: 0 },
  raku: { wiggle: 1.1, wide: 1.5, small: 0.3, thin: 0 },
  batik: { wiggle: 1.5, wide: 1, small: 0.2, thin: 0.3 },
};

function make(p, b, { size: read }) {
  const seed = Math.round(p.crazeVariation) * 83;
  const [rng, noise] = [createRng(seed), createNoise(seed)];
  const batik = p.kind === 'batik';
  const thing = !batik && !isPhoto(p) && p.object !== 'sheet' ? vessel(p.object, b, p.tiltPct / 100) : null;
  const flat = thing?.flat ?? b;
  const curl = p.fantasy / 100;
  const small = p.smallPct / 100;
  const finer = 1 - small ** 0.8 * (1 - (KINDS[p.kind]?.small ?? 1)); // de fine sprekkene mot de store
  // Ved siden av et foto blir rutene like små som i fotoet når alle sprekkene er med
  const size = Math.max(3, isPhoto(p) && read ? read / finer : p.sizeMm);
  const uneven = p.unevenPct / 100;
  const out = { main: [], small: [], shape: [], cells: [], solids: [] };
  const fig = batik ? motifs(p.motif, b, { size: p.motifMm, rng: createRng(seed + 7), noise }) : { rings: [], lines: [] };
  const onMotif = ringTest(fig.rings);
  const inside = batik && fig.rings.length ? (p.waxOn === 'motif' ? onMotif : (x, y) => !onMotif(x, y)) : thing?.inside ?? (() => true);
  const lay = (list) => (thing ? list.flatMap((pl) => thing.place(resample(pl, 0.7))).map((pl) => simplify(pl, 0.02)) : list);

  if (p.kind === 'snow') {
    const q = snowflakes(flat, { size, uneven, wiggle: p.wigglePct / 100, layers: Math.round(small * 7), curl: curl * 2, inside, rng, noise });
    // På fatet stopper flakene ved kanten
    const cut = (list) => lay(thing && p.object === 'plate' ? divide(list, inside, 0.6).yes : list);
    out.main = cut(q.main);
    out.small = cut(q.small);
  } else {
    const k = KINDS[p.kind];
    // Arket er et utsnitt av noe større, så kanten av det er ikke en kant i glasuren eller stoffet
    const edge = thing && p.object === 'plate' ? { box: flat, inside } : looseEdge(flat, size, noise);
    const waxed = fig.rings.length ? (x, y) => edge.inside(x, y) && inside(x, y) : edge.inside;
    const field = crackField(edge.box, { inside: waxed, pull: batik ? p.pullPct / 100 : 0, angle: (p.pullDeg * Math.PI) / 180 });
    const o = { uneven, wiggle: (p.wigglePct / 100) * k.wiggle, curl, rng, noise };
    const draw = (list, wide) => list.flatMap(({ pts, age }, i) => {
      // Er sprekken smalere enn en vanlig penn, flyter de to kantene sammen. Da blir den én strek
      if (wide * (0.35 + 0.65 * age) < 0.75) return [pts];
      const path = resample(pts, 0.6);
      return path.length > 2 ? [simplify(ribbon(path, (u) => crackWidth(age, wide, u, i, noise)).outline, 0.02)] : [pts];
    });
    out.main = lay(draw(growCracks(field, { ...o, size }), p.crackMm * k.wide));
    if (small > 0) out.small = lay(draw(growCracks(field, { ...o, size: Math.max(1.6, size * finer) }), p.crackMm * k.wide * k.thin));
  }
  if (thing) {
    out.shape = thing.outline;
    if (isLit(p)) out.solids = [thing.solid];
  }
  if (fig.rings.length) {
    out.shape = [...fig.rings, ...(p.waxOn === 'motif' ? fig.lines : [])];
    const sheet = [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h], [b.x, b.y]];
    out.cells = p.waxOn === 'motif' ? [[sheet, ...fig.rings]] : fig.rings.map((r) => [r]);
  }
  return out;
}

export const generate = naturePattern({
  parts: [['main', 'Sprekker'], ['small', 'Fine sprekker', '#b07a2a'], ['shape', 'Form', '#3f4a55']],
  make, kind: 'cracks', fillKey: 'dyeFill', seedKey: 'crazeVariation',
});
