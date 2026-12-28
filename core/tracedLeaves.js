// core/tracedLeaves.js
// Blader fra trær, sporet fra naturselvtrykk av ekte blader (Alois Pokorny: «Österreichs Holzpflanzen», 1864).
// Omrisset er kanten av avtrykket, og hver strek er en nerve i det. Ingenting regnes ut her.
// Dataene lages av tools/trace_leaves.py og ligger i core/leafPlates/. Kildene står i generators/credits.js. DOM-fri.

import birch from './leafPlates/birch.js';
import downyBirch from './leafPlates/downyBirch.js';
import oak from './leafPlates/oak.js';
import beech from './leafPlates/beech.js';
import hazel from './leafPlates/hazel.js';
import alder from './leafPlates/alder.js';
import goatWillow from './leafPlates/goatWillow.js';
import aspen from './leafPlates/aspen.js';
import lime from './leafPlates/lime.js';
import elm from './leafPlates/elm.js';
import maple from './leafPlates/maple.js';
import ash from './leafPlates/ash.js';
import rowan from './leafPlates/rowan.js';
import chestnut from './leafPlates/chestnut.js';

/** Valget i «Art» → det sporede bladet. Navnene begynner med «traced», så de ikke blandes med de utregnede bladene. */
export const TRACED_LEAVES = {
  tracedBirch: birch, tracedDownyBirch: downyBirch, tracedOak: oak, tracedBeech: beech, tracedHazel: hazel, tracedAlder: alder,
  tracedGoatWillow: goatWillow, tracedAspen: aspen, tracedLime: lime, tracedElm: elm, tracedMaple: maple, tracedAsh: ash, tracedRowan: rowan, tracedChestnut: chestnut,
};
export const TRACED_LEAF_KINDS = Object.keys(TRACED_LEAVES);
export const isTracedLeaf = (species) => Object.hasOwn(TRACED_LEAVES, species);

const pairs = (s) => {
  const pl = new Array(s.length / 2);
  for (let k = 0; k < pl.length; k++) pl[k] = [s[2 * k], s[2 * k + 1]];
  return pl;
};

/**
 * Et sporet blad lagt på arket.
 * @param {string} species  valg fra TRACED_LEAVES (ukjent gir bjørkebladet)
 * @param {{x:number,y:number,w:number,h:number}} b  feltet bladet skal ligge i (mm)
 * @param {{coarsePct?:number, sizePct?:number, turnDeg?:number, mirror?:boolean}} o
 *   coarsePct 0–100: 0 gir alle nervene, 100 bare de aller bredeste. Nervene kommer til én og én, fra bredest til
 *   finest, og alltid som hele nerver (se shareShown).
 * @returns {{rims:number[][][], main:number[][][], side:number[][][], fine:number[][][]}} linjer i mm
 */
/** Hvor stor del av nervenes samlede lengde som vises: 100 % helt til venstre, 2 % helt til høyre, jevnt i øyet. */
export const shareShown = (coarsePct) => 0.02 ** (Math.max(0, Math.min(100, coarsePct)) / 100);

const lengths = new WeakMap();
/** Lengden av nervene lagt sammen, fra den bredeste og utover. Regnet én gang per blad. */
function running(d) {
  if (!lengths.has(d)) {
    let sum = 0;
    lengths.set(d, d.lines.map((s) => {
      for (let i = 2; i < s.length; i += 2) sum += Math.hypot(s[i] - s[i - 2], s[i + 1] - s[i - 1]);
      return sum;
    }));
  }
  return lengths.get(d);
}

export function tracedLeaf(species, b, { coarsePct = 30, sizePct = 96, turnDeg = 0, mirror = false } = {}) {
  const d = TRACED_LEAVES[species] ?? TRACED_LEAVES.tracedBirch;
  const turn = (turnDeg * Math.PI) / 180, cos = Math.cos(turn), sin = Math.sin(turn);
  const wide = Math.abs(d.w * cos) + Math.abs(d.h * sin), high = Math.abs(d.w * sin) + Math.abs(d.h * cos);
  const k = Math.min(b.w / wide, b.h / high) * Math.max(0.05, Math.min(1, sizePct / 100)); // mm per bildepunkt
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, flip = mirror ? -1 : 1;
  const place = (s) => pairs(s).map(([x, y]) => {
    const u = (x - d.w / 2) * k * flip, v = (y - d.h / 2) * k;
    return [cx + u * cos - v * sin, cy + u * sin + v * cos];
  });
  const sums = running(d), most = shareShown(coarsePct) * sums[sums.length - 1];
  const byRank = [[], [], [], []];
  // Nervene står fra bredest til finest i dataene. Den bredeste er alltid med.
  for (let i = 0; i < d.lines.length && (i === 0 || sums[i] <= most + 1e-9); i++) byRank[d.rank[i]].push(place(d.lines[i]));
  return { rims: d.rim.map(place), main: byRank[0], side: [...byRank[1], ...byRank[2]], fine: byRank[3] };
}
