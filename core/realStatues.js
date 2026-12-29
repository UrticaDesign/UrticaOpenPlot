// core/realStatues.js
// Statuene i «Statuer»: tegninger av ekte skulpturer, lest ut av frie foto (CC0) med tools/statue-from-photo.mjs.
// Hver statue har omriss, trekk, fine trekk og et lite kart over lys og skygge. Kilde og lisens: generators/credits.js. DOM-fri.

import { gaussianBlur } from './imageFilters.js';
import { tracedData } from './tracedData.js';
import bust from './statueData/bust.js';
import column from './statueData/column.js';
import head from './statueData/head.js';
import horse from './statueData/horse.js';
import kouros from './statueData/kouros.js';
import owl from './statueData/owl.js';

const DATA = { bust, head, kouros, horse, owl, column };
// Kjente statuer. Dataene ligger i core/statues/ og hentes først når statuen velges (core/tracedData.js)
export const FAMOUS_STATUES = ['dancer', 'dancerSide', 'rhino', 'thinker', 'sinnataggen'];
// De kjente står sist her, så «Alle på samme ark» i eldre oppsett begynner med de samme som før
export const REAL_STATUES = [...Object.keys(DATA), ...FAMOUS_STATUES];
const CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
const made = new Map();

/**
 * @returns {{ w, rim, lines, fine, tone(u, v), form(u, v) }} statuen med høyde 1 og bredde w. Linjene er lister av [u, v],
 *   tone(u, v) er hvor mørkt det er (0–1), eller −1 utenfor statuen, og form(u, v) er hvor langt frem flaten ligger (0–1)
 */
export function realStatue(id) {
  if (made.has(id)) return made.get(id);
  const d = DATA[id] ?? (FAMOUS_STATUES.includes(id) ? tracedData('statues', id) : DATA.bust);
  const open = (lists) => lists.map((l) => {
    const out = [];
    let [x, y] = [0, 0];
    for (let i = 0; i < l.length; i += 2) {
      [x, y] = i ? [x + l[i], y + l[i + 1]] : [l[0], l[1]];
      out.push([x / d.h, y / d.h]);
    }
    return out;
  });
  const { tw, th } = d;
  const dark = new Float32Array(tw * th);
  const on = new Float32Array(tw * th);
  for (let i = 0; i < tw * th; i++) {
    const c = CHARS.indexOf(d.tone[i]);
    on[i] = c > 0 ? 1 : 0;
    dark[i] = c > 0 ? (c - 1) / 62 : 0;
  }
  // Formen: lyse flater ligger lengst frem, jevnet ut så strekene buer rolig
  const front = gaussianBlur(Float32Array.from(dark, (v, i) => (on[i] ? 1 - v : 0.3)), tw, th, 4);
  const w = d.w / d.h;
  const at = (g, u, v) => {
    const x = Math.max(0, Math.min(tw - 1.001, (u / w) * tw - 0.5));
    const y = Math.max(0, Math.min(th - 1.001, v * th - 0.5));
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const [s, t] = [x - i, y - j];
    const o = j * tw + i;
    return (g[o] * (1 - s) + g[o + 1] * s) * (1 - t) + (g[o + tw] * (1 - s) + g[o + tw + 1] * s) * t;
  };
  const inside = (u, v) => u > 0 && v > 0 && u < w && v < 1 && at(on, u, v) > 0.5;
  const got = {
    w, rim: open(d.rim), lines: open(d.lines), fine: open(d.fine),
    tone: (u, v) => (inside(u, v) ? at(dark, u, v) / Math.max(0.5, at(on, u, v)) : -1),
    form: (u, v) => at(front, u, v),
  };
  made.set(id, got);
  return got;
}
