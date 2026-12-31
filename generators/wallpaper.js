// generators/wallpaper.js
// Tapetmønstre: ett motiv gjentatt på en av de 17 mulige måtene. Flyttingene står i core/wallpaperGroups.js og de ferdige
// motivene i core/wallpaperMotifs.js. Eget motiv kan være noen bokstaver eller et design som er lastet opp.

import { DEG, spin } from '../core/machine.js';
import { boundsOf, designIn } from '../core/placedDesign.js';
import { simplify } from '../core/polyline.js';
import { textPolylines } from '../core/strokeFont.js';
import { WALLPAPER, applyMove, bestFit, clipToField, latticeVectors, mirrored } from '../core/wallpaperGroups.js';
import { MOTIFS } from '../core/wallpaperMotifs.js';

const GROUP_NAMES = {
  p1: 'Bare flyttet (p1)',
  p2: 'Halve omdreininger (p2)',
  pm: 'Speilet i striper (pm)',
  pg: 'Fotspor (pg)',
  cm: 'Speilet og forskjøvet (cm)',
  pmm: 'Speilet begge veier (pmm)',
  pmg: 'Siksakbord (pmg)',
  pgg: 'Fiskebein (pgg)',
  cmm: 'Murstein (cmm)',
  p4: 'Vindmøller (p4)',
  p4m: 'Baderomsfliser (p4m)',
  p4g: 'Kurvfletting (p4g)',
  p3: 'Tre rundt et punkt (p3)',
  p3m1: 'Trekanter av speil (p3m1)',
  p31m: 'Trekløver (p31m)',
  p6: 'Propell med seks blader (p6)',
  p6m: 'Snøkrystaller (p6m)',
};
const MOTIF_NAMES = { vine: 'Ranke', paisley: 'Dråpe med perler', fan: 'Vifte', waves: 'Bølger', flag: 'Flagg (viser best hva som skjer)', text: 'Egne bokstaver', own: 'Eget design fra en fil' };
const lattice = (p) => WALLPAPER[p.group].lattice;

export const meta = {
  id: 'wallpaper',
  name: 'Tapetmønstre (17 symmetrier)',
  category: 'Mønstre',
  seedless: true,
  series: () => ['group', Object.keys(WALLPAPER)],
  fileVariant: 'group',
  usesDesign: true,
  // Opplastingen vises bare når motivet skal komme fra en fil
  designWhen: (p) => p.motif === 'own',
  tiles: (p) => lattice(p) !== 'free' || p.slantDeg === 90,
  params: [
    { key: 'group', label: 'Slik gjentas motivet', type: 'select', options: Object.keys(WALLPAPER), labels: GROUP_NAMES, default: 'p6m', help: 'Et motiv kan flyttes, dreies, speiles og speiles med et hopp, som fotspor i snø. Settes dette sammen til et mønster uten ende, finnes det nøyaktig sytten måter å gjøre det på. Navnet i parentes er det som brukes i matematikken.' },
    { key: 'motif', label: 'Motiv', type: 'select', options: Object.keys(MOTIF_NAMES), labels: MOTIF_NAMES, default: 'vine', noRandom: true },
    { key: 'letters', label: 'Bokstavene', type: 'text', default: 'R', noRandom: true, showIf: { motif: 'text' } },
    { key: 'cellMm', label: 'Størrelse på gjentakelsen (mm)', type: 'range', min: 12, max: 200, step: 1, default: 56 },
    { key: 'motifPct', label: 'Størrelse på motivet (%)', type: 'range', min: 20, max: 400, step: 1, default: 100, help: 'På hundre prosent fyller motivet feltet sitt akkurat. Større motiver klippes i kanten av feltet, og da møtes strekene i speilene.' },
    { key: 'motifTurnDeg', label: 'Drei motivet (°)', type: 'range', min: -180, max: 180, step: 1, default: 0 },
    { key: 'colors', label: 'Farger', type: 'select', options: ['one', 'mirror', 'turn'], labels: { one: 'Én farge', mirror: 'De speilvendte i en egen farge', turn: 'Én farge for hver retning' }, default: 'one' },
    { key: 'net', label: 'Vis hvordan det er bygget', type: 'select', options: ['none', 'cells', 'fields'], labels: { none: 'Nei', cells: 'Rutene som gjentas', fields: 'Feltet til hvert motiv' }, default: 'none' },

    { type: 'heading', label: 'Finjustering' },
    { key: 'heightPct', label: 'Høyde på ruten i forhold til bredden (%)', type: 'range', min: 40, max: 250, step: 1, default: 100, showIf: (p) => ['rect', 'free'].includes(lattice(p)) },
    { key: 'slantDeg', label: 'Vinkel på ruten (°)', type: 'range', min: 45, max: 135, step: 1, default: 90, showIf: (p) => lattice(p) === 'free' },
    { key: 'shiftXPct', label: 'Flytt motivet sidelengs (%)', type: 'range', min: -100, max: 100, step: 1, default: 0 },
    { key: 'shiftYPct', label: 'Flytt motivet opp og ned (%)', type: 'range', min: -100, max: 100, step: 1, default: 0 },
    { key: 'clip', label: 'Klipp motivet i kanten av feltet', type: 'checkbox', default: true },
    { key: 'wholeOnly', label: 'Bare hele motiver på arket', type: 'checkbox', default: false },
  ],
};

/** Motivet som streker rundt (0, 0), med lengste side lik 2. Mangler filen eller teksten, brukes ranken. */
function readMotif(p, designData, renderSetup) {
  let lines = null;
  if (p.motif === 'text' && String(p.letters).trim()) lines = textPolylines(String(p.letters).trim(), 0, 0, 10, { align: 'center', keepCase: true });
  if (p.motif === 'own') lines = designIn({ x: -50, y: -50, w: 100, h: 100 }, { artRecompute: 'saved' }, designData, renderSetup).flatMap((l) => l.polylines);
  if (!lines?.length) lines = (MOTIFS[p.motif] || MOTIFS.vine)();
  const { x, y, w, h } = boundsOf([{ polylines: lines }]);
  const k = 2 / Math.max(w, h, 1e-6);
  return lines.map((pl) => pl.map(([u, v]) => [(u - x - w / 2) * k, (v - y - h / 2) * k]));
}

/** Ornamentene dreies først slik at de blir størst mulig i feltet. Bokstaver, flagg og egne design står som de er. */
function turnToFit(motif, field, free) {
  let best = null;
  for (let i = 0; i < (free ? 24 : 1); i++) {
    const [c, s] = [Math.cos((i * Math.PI) / 12), Math.sin((i * Math.PI) / 12)];
    const pts = motif.map((pl) => pl.map(([x, y]) => [x * c - y * s, x * s + y * c]));
    const fit = bestFit(field, pts.flat());
    if (!best || fit.scale > best.scale * 1.001) best = { motif: pts, ...fit };
  }
  return best;
}

export function generate({ boundsMm: b, params: p, tile = false, designData = null, renderSetup = null }) {
  const g = WALLPAPER[p.group];
  const [A, B] = latticeVectors(g.lattice, p.cellMm, { ratio: p.heightPct / 100, angleDeg: p.slantDeg });
  // Fra ruter til mm, med midten av en rute midt på arket
  const mm = ([u, v]) => [u * A[0] + v * B[0], u * A[1] + v * B[1]];

  // Motivet legges i grunnfeltet i mm, så det beholder fasongen sin i skrå og høye ruter
  const field = g.field.map(mm);
  const start = turnToFit(readMotif(p, designData, renderSetup), field, p.motif in MOTIFS && p.motif !== 'flag');
  const turn = p.motifTurnDeg * DEG;
  const motif = turn ? start.motif.map((pl) => pl.map((q) => spin(q, turn))) : start.motif;
  const { at, scale } = turn ? bestFit(field, motif.flat()) : start;
  const [wide, high] = [0, 1].map((i) => Math.max(...field.map((q) => q[i])) - Math.min(...field.map((q) => q[i])));
  const k = scale * 0.92 * (p.motifPct / 100);
  const [dx, dy] = [at[0] + (wide * p.shiftXPct) / 100, at[1] + (high * p.shiftYPct) / 100];
  let lines = motif.map((pl) => simplify(pl.map(([x, y]) => [x * k + dx, y * k + dy]), 0.02));
  if (p.clip) lines = lines.flatMap((pl) => clipToField(pl, field)).filter((pl) => pl.length > 1);
  // Tilbake til ruter, der flyttingene er enkle
  const det = A[0] * B[1] - A[1] * B[0];
  const grid = ([x, y]) => [(x * B[1] - y * B[0]) / det, (y * A[0] - x * A[1]) / det];
  const unit = lines.map((pl) => pl.map(grid));

  const cells = [];
  let place;
  if (tile) {
    // Flisen får et helt antall gjentakelser, og målene strekkes litt så det går opp. Et sekskantet gitter gjentar seg
    // rett nedover først etter to rader.
    const down = g.lattice === 'hex' ? 2 * B[1] : B[1];
    const n = Math.max(1, Math.round(b.w / A[0]));
    const m = Math.max(1, Math.round(b.h / down));
    const [sx, sy] = [b.w / (n * A[0]), b.h / (m * down)];
    place = ([x, y]) => [b.x + x * sx, b.y + y * sy];
    for (let j = 0; j < (g.lattice === 'hex' ? 2 * m : m); j++) for (let i = 0; i < n; i++) cells.push([i + (g.lattice === 'hex' ? Math.floor(j / 2) : 0), j]);
  } else {
    const mid = mm([0.5, 0.5]);
    place = ([x, y]) => [b.x + b.w / 2 + x - mid[0], b.y + b.h / 2 + y - mid[1]];
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => grid([mid[0] + (s * b.w) / 2, mid[1] + (t * b.h) / 2]));
    const [us, vs] = [corners.map((q) => q[0]), corners.map((q) => q[1])];
    for (let j = Math.floor(Math.min(...vs)) - 2; j <= Math.max(...vs) + 1; j++) for (let i = Math.floor(Math.min(...us)) - 2; i <= Math.max(...us) + 1; i++) cells.push([i, j]);
  }

  const inside = ([x, y]) => x >= b.x - 1e-6 && y >= b.y - 1e-6 && x <= b.x + b.w + 1e-6 && y <= b.y + b.h + 1e-6;
  const layerOf = (op, i) => (p.colors === 'mirror' ? (mirrored(op) ? 1 : 0) : p.colors === 'turn' ? turnIndex(g.ops, i) : 0);
  const layers = [];
  const nets = new Map();
  // Kantene mellom to felt tegnes bare én gang
  const net = (corners) => corners.forEach((q, i) => {
    const r = corners[(i + 1) % corners.length];
    const id = [q, r].map((v) => v.map((n) => n.toFixed(2)).join()).sort().join('|');
    if (!nets.has(id)) nets.set(id, [q, r]);
  });
  for (const [i, j] of cells) {
    const move = (q) => place(mm([q[0] + i, q[1] + j]));
    if (p.net === 'cells') net([[0, 0], [1, 0], [1, 1], [0, 1]].map(move));
    g.ops.forEach((op, o) => {
      const to = (q) => move(applyMove(op, q));
      if (p.net === 'fields') net(g.field.map(to));
      const copy = unit.map((pl) => pl.map(to));
      if (!tile && (p.wholeOnly ? !copy.every((pl) => pl.every(inside)) : !copy.some((pl) => near(pl, b)))) return;
      const n = layerOf(op, o);
      (layers[n] ||= []).push(...copy);
    });
  }
  const names = p.colors === 'mirror' ? ['Motivet', 'Speilvendt'] : p.colors === 'turn' ? layers.map((_, i) => `Retning ${i + 1}`) : ['Motivet'];
  const out = layers.map((polylines, layerIndex) => ({ layerIndex, name: names[layerIndex], polylines })).filter(Boolean);
  if (nets.size) out.push({ layerIndex: Math.max(-1, ...out.map((l) => l.layerIndex)) + 1, name: 'Rutenett', polylines: [...nets.values()] });
  return out;
}

/** Kan streken nå inn på arket? */
function near(pl, b) {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of pl) [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
  return x1 >= b.x && y1 >= b.y && x0 <= b.x + b.w && y0 <= b.y + b.h;
}

/** Flyttinger som bare skiller seg i hvor motivet står, har samme retning og får samme nummer. */
function turnIndex(ops, i) {
  const same = (a, b) => [0, 1, 2, 3].every((k) => a[k] === b[k]);
  const kinds = ops.filter((op, k) => ops.findIndex((o) => same(o, op)) === k);
  return kinds.findIndex((op) => same(op, ops[i]));
}
