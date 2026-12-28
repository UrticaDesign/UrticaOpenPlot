// core/tracedDrawing.js
// Leser en tegning som er sporet strek for strek fra en gammel original (data laget av tools/trace_plants.py).
// Ingenting regnes ut her: strekene ligger der tegneren satte dem (Urtica 27. des. 2026: «Skal alltid være trofast
// mot originalen og ikke stilisert»). DOM-fri.

// Detaljnivå: hvor lang en gruppe av sammenhengende streker minst må være, i promille av motivets lengste side
const SHORTEST = { 1: 120, 2: 20, 3: 0 };

const lengths = new WeakMap();
/** Lengden av hver strek, lagt sammen for gruppen den hører til (streker som møtes). Regnet én gang per motiv. */
function groupLengths(d) {
  if (!lengths.has(d)) {
    const own = d.lines.map((s) => {
      let sum = 0;
      for (let i = 2; i < s.length; i += 2) sum += Math.hypot(s[i] - s[i - 2], s[i + 1] - s[i - 1]);
      return sum;
    });
    const total = [];
    own.forEach((len, i) => { total[d.groups[i]] = (total[d.groups[i]] || 0) + len; });
    lengths.set(d, own.map((_, i) => total[d.groups[i]]));
  }
  return lengths.get(d);
}

const limits = new WeakMap();
/** Korteste gruppe som er med på hvert nivå. I små tegninger flyttes grensene så hvert nivå tar bort noe. */
function leastLength(d, len) {
  if (!limits.has(d)) {
    const side = Math.max(d.w, d.h), sorted = [...new Set(len)].sort((a, b) => a - b);
    const above = (v) => sorted.find((x) => x > v) ?? v;
    const two = Math.max((SHORTEST[2] / 1000) * side, above(sorted[0]));
    const one = Math.min(Math.max((SHORTEST[1] / 1000) * side, above(two)), sorted[sorted.length - 1]);
    limits.set(d, { 1: one, 2: Math.min(two, one), 3: 0 });
  }
  return limits.get(d);
}

/**
 * Strekene i en sporet tegning `d`, i motivets egne bildepunkter (w × h).
 * detail 1–3: hele grupper av streker som henger sammen tas bort, aldri en enkelt strek som andre møter
 *   (Urtica 27. des.: strekene skal møtes ende mot ende eller ende mot strek).
 * join: 'scan' = som i skannet · 'ink' = hull lukkes der skannet viser blekk · 'near' = sammenhengende linjer: også
 *   løse ender som peker mot en strek innen maxPx, lukkes.
 * Gir { w, h, lines, joins }: lines er strekene som lister av [x, y], joins er forbindelsene (to punkter hver).
 */
export function tracedDrawing(d, { detail = 3, join = 'ink', maxPx = 0 } = {}) {
  const len = groupLengths(d);
  const least = leastLength(d, len)[detail] ?? 0;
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
