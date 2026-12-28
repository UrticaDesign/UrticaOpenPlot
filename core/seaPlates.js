// core/seaPlates.js
// Sjøstjerner, andre havdyr og alger sporet strek for strek fra gamle tresnitt som er fri for opphavsrett
// (Urtica 27. des. 2026: dyr skal tegnes etter en ekte original og ikke være stilisert). Ingenting regnes ut her:
// strekene ligger der blekket ligger i skanningen. Dataene lages av tools/trace_sea_plates.py og ligger i
// core/seaPlates/, pakket som tekst (se unpack). DOM-fri.

import antedonYoung from './seaPlates/antedonYoung.js';
import asterias from './seaPlates/asterias.js';
import astropecten from './seaPlates/astropecten.js';
import bryopsis from './seaPlates/bryopsis.js';
import cladophora from './seaPlates/cladophora.js';
import corallina from './seaPlates/corallina.js';
import crossaster from './seaPlates/crossaster.js';
import deltalsia from './seaPlates/deltalsia.js';
import echinus from './seaPlates/echinus.js';
import gorgonocephalus from './seaPlates/gorgonocephalus.js';
import griffithsia from './seaPlates/griffithsia.js';
import laminaria from './seaPlates/laminaria.js';
import luidia from './seaPlates/luidia.js';
import ophiothrix from './seaPlates/ophiothrix.js';

import serpula from './seaPlates/serpula.js';

import thyone from './seaPlates/thyone.js';
import virgularia from './seaPlates/virgularia.js';

/** Rekkefølgen i menyen: sjøstjerner, slangestjerner og andre pigghuder, andre dyr, så algene. */
export const SEA_PLATES = {
  asterias, crossaster, astropecten, luidia, ophiothrix, gorgonocephalus, antedonYoung, echinus, thyone,
  virgularia, serpula,
  bryopsis, cladophora, corallina, griffithsia, deltalsia, laminaria,
};
export const SEA_KINDS = Object.keys(SEA_PLATES);
export const SEA_ALGAE = ['bryopsis', 'cladophora', 'corallina', 'griffithsia', 'deltalsia', 'laminaria'];

// Alfabetet i de pakkede dataene: tegnene 35–126 uten omvendt skråstrek
const CODE = new Int16Array(128).fill(-1);
{
  let n = 0;
  for (let c = 35; c < 127; c++) if (c !== 92) CODE[c] = n++;
}
const BASE = 91;

/**
 * Pakker ut strekene. En strek er start x og y (to tegn hver), så for hvert neste punkt enten to tegn
 * (dx + 45, dy + 45) eller «!» og fire tegn med hele koordinaten. Mellomrom skiller strekene.
 * Enheten er halve bildepunkter i skanningen. Gir flate lister [x, y, x, y, ...].
 */
export function unpack(s) {
  const lines = [];
  let i = 0;
  const two = () => CODE[s.charCodeAt(i++)] * BASE + CODE[s.charCodeAt(i++)];
  while (i < s.length) {
    let x = two(), y = two();
    const l = [x, y];
    while (i < s.length && s.charCodeAt(i) !== 32) {
      if (s.charCodeAt(i) === 33) {
        i++;
        x = two();
        y = two();
      } else {
        x += CODE[s.charCodeAt(i++)] - 45;
        y += CODE[s.charCodeAt(i++)] - 45;
      }
      l.push(x, y);
    }
    i++;
    lines.push(l);
  }
  return lines;
}

const cache = new Map();
/**
 * Strekene til et motiv, pakket ut én gang, med gruppen hver strek hører til (streker som møtes i et punkt) og
 * hvor mye strek gruppen har i alt.
 */
function plate(kind) {
  if (!cache.has(kind)) {
    const d = SEA_PLATES[kind];
    const lines = unpack(d.s);
    // Streker som deler et endepunkt, hører sammen (sporingen deler strekene i hvert kryss)
    const parent = lines.map((_, i) => i);
    const find = (a) => {
      while (parent[a] !== a) a = parent[a] = parent[parent[a]];
      return a;
    };
    const at = new Map();
    const ends = [];
    lines.forEach((l, i) => {
      for (const e of [0, l.length - 2]) {
        const key = l[e] * 16384 + l[e + 1];
        if (at.has(key)) parent[find(i)] = find(at.get(key));
        else at.set(key, i);
        ends.push([l[e], l[e + 1], i]);
      }
    });
    const own = lines.map((l) => {
      let sum = 0;
      for (let k = 2; k < l.length; k += 2) sum += Math.hypot(l[k] - l[k - 2], l[k + 1] - l[k - 1]);
      return sum;
    });
    const total = new Map();
    own.forEach((len, i) => total.set(find(i), (total.get(find(i)) || 0) + len));
    // Løse ender: endepunkter som ingen annen strek deler
    const count = new Map();
    for (const [x, y] of ends) count.set(x * 16384 + y, (count.get(x * 16384 + y) || 0) + 1);
    cache.set(kind, {
      w: d.w, h: d.h, pen: d.pen, lines,
      group: lines.map((_, i) => find(i)),
      groupLength: lines.map((_, i) => total.get(find(i))),
      loose: ends.filter(([x, y]) => count.get(x * 16384 + y) === 1),
    });
  }
  return cache.get(kind);
}

// Detaljnivå: hvor mye strek en gruppe av sammenhengende streker minst må ha, i promille av motivets lengste side
const SHORTEST = { 1: 60, 2: 8, 3: 0 };

/**
 * Strekene til et sporet havdyr eller en alge, i motivets egne enheter (w × h, halve bildepunkter i skanningen).
 * detail 1–3: hele grupper av streker som henger sammen tas bort, aldri en enkelt strek som andre møter.
 * joinPx > 0: en løs ende får en kort forbindelse til nærmeste andre løse ende innenfor avstanden (Urtica 27. des.:
 *   mulighet for å gjøre linjene sammenhengende). 0 = som i originalen.
 * Gir { w, h, pen, lines, joins }: lines er lister av [x, y], joins er forbindelsene (to punkter hver).
 */
export function seaPlate(kind, { detail = 3, joinPx = 0 } = {}) {
  const d = plate(SEA_PLATES[kind] ? kind : SEA_KINDS[0]);
  const least = ((SHORTEST[detail] ?? 0) / 1000) * Math.max(d.w, d.h);
  const kept = d.groupLength.map((len) => len >= least);
  const lines = [];
  d.lines.forEach((s, i) => {
    if (!kept[i]) return;
    const pl = new Array(s.length / 2);
    for (let k = 0; k < pl.length; k++) pl[k] = [s[2 * k], s[2 * k + 1]];
    lines.push(pl);
  });
  const joins = [];
  if (joinPx > 0) {
    const cell = Math.max(1, joinPx);
    const grid = new Map();
    const ends = d.loose.filter(([, , i]) => kept[i]);
    ends.forEach((e, n) => {
      const key = Math.floor(e[0] / cell) * 16384 + Math.floor(e[1] / cell);
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push(n);
    });
    const done = new Set();
    ends.forEach(([x, y, i], n) => {
      if (done.has(n)) return;
      let best = -1, bestD = joinPx;
      const cx = Math.floor(x / cell), cy = Math.floor(y / cell);
      for (let gx = cx - 1; gx <= cx + 1; gx++) for (let gy = cy - 1; gy <= cy + 1; gy++) {
        for (const m of grid.get(gx * 16384 + gy) ?? []) {
          if (m === n || done.has(m) || d.group[ends[m][2]] === d.group[i]) continue; // samme gruppe henger allerede sammen
          const dist = Math.hypot(ends[m][0] - x, ends[m][1] - y);
          if (dist > 0 && dist <= bestD) [best, bestD] = [m, dist];
        }
      }
      if (best < 0) return;
      done.add(n);
      done.add(best);
      joins.push([[x, y], [ends[best][0], ends[best][1]]]);
    });
  }
  return { w: d.w, h: d.h, pen: d.pen, lines, joins };
}
