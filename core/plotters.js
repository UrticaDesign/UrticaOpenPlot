// core/plotters.js
// Plotteren tegningen skal til: hvor langt pennen når, og om filen skal ha koder for pause og fart i lagnavnene.
// Målene er hentet hos forhandlere og produsent: AxiDraw https://shop.pimoroni.com/products/axidraw-v3,
// https://shop.pimoroni.com/products/axidraw-v3-a3 og https://shop.pimoroni.com/products/axidraw-minikit-2, iDraw https://uunatek.com
// og https://penplotterkit.com/best/best-a3-pen-plotters/. Lagkodene: https://wiki.evilmadscientist.com/ALC
// DOM-fritt. Uten valgt plotter er alt som før.

export const PLOTTERS = {
  axidrawA4: { reach: [300, 218], codes: true },
  axidrawA3: { reach: [430, 297], codes: true },
  axidrawMini: { reach: [160, 101], codes: true },
  idrawA4: { reach: [297, 216], codes: false },
  idrawA3: { reach: [420, 300], codes: false },
};

/** Hvor langt pennen når, [lengste side, korteste side] i mm, eller null når ingen plotter er valgt. */
export function reachOf(g) {
  if (g.plotMachine === 'own') return [Math.max(g.plotReachXMm, g.plotReachYMm), Math.min(g.plotReachXMm, g.plotReachYMm)];
  return PLOTTERS[g.plotMachine]?.reach ?? null;
}

/** Skal pause (!) og fart (+S) skrives i lagnavnene? */
export const codesOn = (g) => (g.layerCodes === 'always' ? true : g.layerCodes === 'never' ? false : PLOTTERS[g.plotMachine]?.codes ?? true);

/** Lagene slik de skal stå i filen. */
export const forPlotter = (layers, g) => (codesOn(g) ? layers : layers.map((l) => (l.pauseBefore || l.speedPct ? { ...l, pauseBefore: false, speedPct: 0 } : l)));

/** Hvor langt ut fra hjørnet på arket tegningen går, når den er for stor for plotteren. Ellers null. */
export function beyondReach(layers, g) {
  const reach = reachOf(g);
  if (!reach) return null;
  let [x, y] = [0, 0];
  for (const l of layers) if (!l.screenOnly) for (const pl of l.polylines) for (const q of pl) [x, y] = [Math.max(x, q[0]), Math.max(y, q[1])];
  const [long, short] = [Math.max(x, y), Math.min(x, y)]; // arket kan legges begge veier
  return long > reach[0] + 0.5 || short > reach[1] + 0.5 ? { need: [Math.ceil(long), Math.ceil(short)], reach } : null;
}
