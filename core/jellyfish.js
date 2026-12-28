// core/jellyfish.js
// Maneter sporet strek for strek fra gamle pennetegninger som er fri for opphavsrett (Urtica 27. des. 2026: dyr skal
// tegnes etter en ekte original og ikke være stilisert). Ingenting regnes ut her: strekene ligger der tegneren satte
// dem. Dataene lages av tools/trace_jellyfish.py og ligger i core/jellyfishPlates/. DOM-fri.

import aurelia from './jellyfishPlates/aurelia.js';
import aureliaUnder from './jellyfishPlates/aureliaUnder.js';
import chrysaora from './jellyfishPlates/chrysaora.js';
import cyanea from './jellyfishPlates/cyanea.js';
import periphylla from './jellyfishPlates/periphylla.js';
import pleurobrachia from './jellyfishPlates/pleurobrachia.js';
import rhizostoma from './jellyfishPlates/rhizostoma.js';

export const JELLY = { aurelia, aureliaUnder, cyanea, chrysaora, rhizostoma, periphylla, pleurobrachia };
export const JELLY_KINDS = Object.keys(JELLY);

// Detaljnivå: hvor lang en gruppe av sammenhengende streker minst må være, i promille av motivets lengste side
const SHORTEST = { 1: 120, 2: 20, 3: 0 };

const lengths = new Map();
/** Lengden av hver strek, lagt sammen for gruppen den hører til (streker som møtes). Regnet én gang per motiv. */
function groupLengths(kind) {
  if (!lengths.has(kind)) {
    const d = JELLY[kind];
    const own = d.lines.map((s) => {
      let sum = 0;
      for (let i = 2; i < s.length; i += 2) sum += Math.hypot(s[i] - s[i - 2], s[i + 1] - s[i - 1]);
      return sum;
    });
    const total = [];
    own.forEach((len, i) => { total[d.groups[i]] = (total[d.groups[i]] || 0) + len; });
    lengths.set(kind, own.map((_, i) => total[d.groups[i]]));
  }
  return lengths.get(kind);
}

/**
 * Strekene til en manet, i motivets egne bildepunkter (w × h).
 * detail 1–3: hele grupper av streker som henger sammen tas bort, aldri en enkelt strek som andre møter
 *   (Urtica 27. des.: strekene skal møtes ende mot ende eller ende mot strek).
 * join: 'scan' = som i skannet · 'ink' = hull lukkes der skannet viser blekk · 'near' = sammenhengende linjer: også
 *   løse ender som peker mot en strek innen maxPx, lukkes.
 * Gir { w, h, lines, joins }: lines er strekene som lister av [x, y], joins er forbindelsene (to punkter hver).
 */
export function jellyfish(kind, { detail = 3, join = 'ink', maxPx = 0 } = {}) {
  const d = JELLY[kind] ?? JELLY.aurelia;
  const len = groupLengths(JELLY[kind] ? kind : 'aurelia');
  const least = ((SHORTEST[detail] ?? SHORTEST[3]) / 1000) * Math.max(d.w, d.h);
  const kept = d.lines.map((_, i) => len[i] >= least);
  const lines = [];
  d.lines.forEach((s, i) => {
    if (!kept[i]) return;
    const pl = new Array(s.length / 2);
    for (let k = 0; k < pl.length; k++) pl[k] = [s[2 * k], s[2 * k + 1]];
    lines.push(pl);
  });
  const both = (j) => kept[j[4]] && kept[j[5]];
  const picked = join === 'scan' ? [] : d.joins.filter(both);
  if (join === 'near') picked.push(...d.near.filter((j) => both(j) && j[6] <= maxPx));
  return { w: d.w, h: d.h, lines, joins: picked.map((j) => [[j[0], j[1]], [j[2], j[3]]]) };
}
