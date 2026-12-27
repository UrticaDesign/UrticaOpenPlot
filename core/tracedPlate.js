// core/tracedPlate.js
// Felles for tegninger som er sporet fra en original med tools/build_plates.py («Gamle naturplansjer», skjeletter,
// statuer): valg av hele strekgrupper, forbindelser over hull og de svake skyggene. Dataene har formen
// { w, h, outline, lines, groups, joins, near, tone }. Standardvalgene holder seg til originalen (Urtica 27. des.).

const lengths = new Map();
/** Lengden av hver strek, lagt sammen for gruppen den hører til (streker som møtes). Regnet én gang per motiv. */
export function groupLengths(motif, d) {
  if (!lengths.has(motif)) {
    const own = d.lines.map((s) => {
      let sum = 0;
      for (let i = 2; i < s.length; i += 2) sum += Math.hypot(s[i] - s[i - 2], s[i + 1] - s[i - 1]);
      return sum;
    });
    const total = [];
    own.forEach((len, i) => { total[d.groups[i]] = (total[d.groups[i]] || 0) + len; });
    lengths.set(motif, own.map((_, i) => total[d.groups[i]]));
  }
  return lengths.get(motif);
}

/** Tonen i motivet (0–1) i et punkt gitt i motivets bildepunkter, jevnet ut mellom rutene. */
export function toneAt(d, x, y) {
  const t = d.tone;
  const u = (x / d.w) * t.w - 0.5, v = (y / d.h) * t.h - 0.5;
  const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
  const at = (a, b) => (a < 0 || b < 0 || a >= t.w || b >= t.h ? 0 : t.levels.charCodeAt(b * t.w + a) - 48);
  return ((at(i, j) * (1 - fu) + at(i + 1, j) * fu) * (1 - fv) + (at(i, j + 1) * (1 - fu) + at(i + 1, j + 1) * fu) * fv) / 9;
}

// Skyggene: tre sett rette streker. Det første dekker alt som har tone, det andre ligger mellom dem i mørkere
// partier, og det tredje krysser i de mørkeste. Tonen kommer fra skannet (d.tone), ingenting er funnet på.
const SHADES = [{ deg: 45, shift: 0, over: 0.29 }, { deg: 45, shift: 0.5, over: 0.56 }, { deg: -45, shift: 0, over: 0.8 }];

export function shadeLines(d, k, x0, y0, gapMm) {
  const out = [];
  const w = d.w * k, h = d.h * k, step = 0.25, gap = Math.max(0.2, gapMm);
  for (const { deg, shift, over } of SHADES) {
    const a = (deg * Math.PI) / 180, dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
    const reach = Math.abs(w * nx) + Math.abs(h * ny), long = Math.hypot(w, h);
    for (let c = -reach / 2 + shift * gap; c <= reach / 2; c += gap) {
      let run = null;
      for (let t = -long / 2; t <= long / 2 + step; t += step) {
        const x = w / 2 + nx * c + dx * t, y = h / 2 + ny * c + dy * t;
        const dark = x >= 0 && y >= 0 && x <= w && y <= h && toneAt(d, x / k, y / k) > over;
        if (dark) {
          if (!run) run = [[x0 + x, y0 + y], null];
          run[1] = [x0 + x, y0 + y];
        } else if (run) {
          if (Math.hypot(run[1][0] - run[0][0], run[1][1] - run[0][1]) >= 0.6) out.push(run);
          run = null;
        }
      }
      if (run && Math.hypot(run[1][0] - run[0][0], run[1][1] - run[0][1]) >= 0.6) out.push(run);
    }
  }
  return out;
}

/** Forbindelsene over hull, som streker med to punkter i motivets bildepunkter.
 * mode: 'scan' = ingen · 'ink' = der skannet viser blekk · 'near' = også løse ender som peker mot en strek innen maxPx.
 * `kept[i]` sier om strek i er med: en forbindelse tegnes bare når begge strekene den binder sammen, er med. */
export function pickJoins(d, mode, kept, maxPx) {
  if (mode === 'scan') return [];
  const both = (j) => kept[j[4]] && kept[j[5]];
  const out = d.joins.filter(both);
  if (mode === 'near') out.push(...d.near.filter((j) => both(j) && j[6] <= maxPx));
  return out;
}
