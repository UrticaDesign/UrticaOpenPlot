// core/closeGaps.js
// Færre penneløft (Urtica 29. des.: «At strekene ikke henger sammen, det betyr hopp og slitasje på en penplotter»).
// En strek som stopper like før en strek den peker mot, føres helt fram. Streker som ligger side om side, prikker og
// streker som står alene, røres ikke. DOM-fri.
//
// Hvor store glipper som lukkes, bestemmes av verktøyet: meta.closeGaps(params) når det alt har en innstilling for det
// («Sammenheng» i sporede tegninger), ellers feltet closeGapsMm, som alle andre verktøy får (generators/index.js).

export const GAP_MM = 0.6;

/** Verktøy der små glipper er feil og ikke en del av mønsteret. De lukkes fra start. */
export const GAP_TOOLS = ['fantasyMap', 'landscape', 'vectorize', 'corals', 'scales', 'feathers', 'figureGround', 'ferns', 'leafVeins', 'skeletons', 'seaUrchins'];

// Oppsett, lenker og koder fra før 29. desember 2026 skal tegnes som da de ble laget
const JOIN = { traceJoin: 20 };
export const OLD_GAPS = {
  ...Object.fromEntries(GAP_TOOLS.map((id) => [id, { closeGapsMm: 0 }])),
  birds: JOIN, oldPlates: JOIN, seaLife: JOIN, jellyfish: JOIN, shells: JOIN,
  nettles: { nettleJoin: 'ink', nettleJoinMm: 1 },
  wildPlants: { wildJoin: 'ink', wildJoinMm: 1 },
};
export const withOldGaps = (id, params) => (params && Object.hasOwn(OLD_GAPS, id) ? { ...OLD_GAPS[id], ...params } : params);

export const CLOSE_GAPS_PARAM = {
  key: 'closeGapsMm', label: 'Lukk små glipper (mm, av ← → store glipper)', type: 'range', min: 0, max: 2, step: 0.1, default: 0, noRandom: true, advanced: true,
  help: 'En strek som stopper like før en strek den peker mot, føres helt fram. Da løfter pennen sjeldnere, og plotteren slites mindre. Tallet er den største glippen som lukkes. Helt til venstre gjøres ingenting. Streker som ligger side om side, bindes ikke sammen.',
};

/** Største glippe som lukkes i verktøyet (mm). */
export function gapOf(meta, params = {}) {
  const mm = Number(meta.closeGaps ? meta.closeGaps(params) : params.closeGapsMm);
  return Number.isFinite(mm) ? Math.max(0, Math.min(6, mm)) : 0;
}

const TOUCH = 0.05; // nærmere enn dette møtes strekene alt (mm)
const AHEAD = Math.cos((40 * Math.PI) / 180); // så langt fra strekens egen retning kan den andre streken ligge
const far = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

/** Strekene i ett lag, der glipper på høyst reachMm er lukket. Streker som ikke endres, er de samme objektene. */
export function closeGaps(polylines, reachMm) {
  if (!(reachMm > TOUCH) || polylines.length < 2) return polylines;
  const cell = reachMm;
  const grid = new Map();
  const key = (i, j) => i * 1000003 + j;
  polylines.forEach((l, n) => {
    for (let i = 1; i < l.length; i++) {
      const [ax, ay] = l[i - 1], [bx, by] = l[i];
      const steps = Math.max(1, Math.ceil(far(ax, ay, bx, by) / (cell * 0.5)));
      let last = null;
      for (let s = 0; s <= steps; s++) {
        const k = key(Math.floor((ax + ((bx - ax) * s) / steps) / cell), Math.floor((ay + ((by - ay) * s) / steps) / cell));
        if (k === last) continue;
        last = k;
        const list = grid.get(k);
        if (list) list.push(n, i);
        else grid.set(k, [n, i]);
      }
    }
  });
  const met = new Set(); // ender som en annen ende alt er ført fram til
  const add = new Map(); // strek → [punkt foran, punkt bak]
  polylines.forEach((l, n) => {
    const z = l.length - 1;
    if (z < 1 || far(...l[0], ...l[z]) <= TOUCH) return;
    let len = 0;
    for (let i = 1; i <= z && len < 0.5; i++) len += far(...l[i - 1], ...l[i]);
    if (len < 0.5) return; // en prikk peker ingen vei
    for (const end of [0, 1]) {
      if (met.has(n * 2 + end)) continue;
      const [px, py] = end ? l[z] : l[0];
      let back = l[end ? 0 : z];
      for (let i = 1; i <= z; i++) {
        const q = l[end ? z - i : i];
        if (far(...q, px, py) >= 0.4) { back = q; break; }
      }
      const run = far(...back, px, py) || 1;
      const dx = (px - back[0]) / run, dy = (py - back[1]) / run;
      const ci = Math.floor(px / cell), cj = Math.floor(py / cell);
      let best = null, touching = false;
      for (let i = ci - 1; i <= ci + 1 && !touching; i++) for (let j = cj - 1; j <= cj + 1 && !touching; j++) {
        const list = grid.get(key(i, j));
        if (!list) continue;
        for (let q = 0; q < list.length; q += 2) {
          if (list[q] === n) continue;
          const o = polylines[list[q]], at = list[q + 1];
          const [ax, ay] = o[at - 1], ux = o[at][0] - ax, uy = o[at][1] - ay;
          const t = Math.max(0, Math.min(1, ((px - ax) * ux + (py - ay) * uy) / (ux * ux + uy * uy || 1e-12)));
          const x = ax + ux * t, y = ay + uy * t, d = far(px, py, x, y);
          if (d <= TOUCH) { touching = true; break; }
          if (d <= reachMm && (!best || d < best.d) && ((x - px) * dx + (y - py) * dy) / d >= AHEAD) best = { d, x, y, n: list[q], o };
        }
      }
      if (touching || !best) continue;
      if (!add.has(n)) add.set(n, [null, null]);
      add.get(n)[end] = [best.x, best.y];
      if (far(best.x, best.y, ...best.o[0]) <= TOUCH) met.add(best.n * 2);
      if (far(best.x, best.y, ...best.o[best.o.length - 1]) <= TOUCH) met.add(best.n * 2 + 1);
    }
  });
  if (!add.size) return polylines;
  return polylines.map((l, n) => {
    const more = add.get(n);
    if (!more) return l;
    const out = [...(more[0] ? [more[0]] : []), ...l, ...(more[1] ? [more[1]] : [])];
    if (l.mapFixed) out.mapFixed = true;
    return out;
  });
}

/** Glippene lukkes innenfor hvert lag, siden hvert lag har sin egen penn. reachOf(lag) er største glippe i laget (mm). */
export function closeLayerGaps(layers, reachOf) {
  return layers.map((l) => {
    if (l.guide || l.screenOnly || l.keepRetrace) return l;
    const polylines = closeGaps(l.polylines, reachOf(l));
    return polylines === l.polylines ? l : { ...l, polylines };
  });
}
