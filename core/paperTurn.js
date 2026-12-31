// core/paperTurn.js
// «Snu papiret etter tegningen»: finner ut om arket bør ligge eller stå, ut fra hvor bred og høy tegningen er.
// Pipelinen måler tegningen før noe klippes (result.fit.designExtents). Mønstre som fyller hele området, har
// samme form som arket og snur det derfor aldri.

/** Tegningen må bli minst så mye større før arket snus, så det ikke hopper fram og tilbake. */
const MIN_GAIN = 1.15;

/** En ellipse eller en strukket form blir bred når arket ligger. En sirkel er like stor begge veier, og da ville et snudd ark bare kuttet mer. */
const shapeFollowsSheet = (g) =>
  (g.shapeType || 'none') === 'none' || ((g.shapeType === 'ellipse' || !!g.shapeStretch) && (g.shapeLayout || 'one') === 'one' && !g.shapeRotationDeg);

/** Oppsett der arkets retning er en del av det brukeren har stilt inn, eller der målene ikke sier hvordan arket blir seende ut. */
function sheetIsArranged(g) {
  const special = ['random', 'circle', 'cascade'].includes(g.multiUpLayout);
  return (g.multiUpCols ?? 1) * (g.multiUpRows ?? 1) > 1 || (special && (g.multiUpCount ?? 6) > 1)
    || (g.exhibitLayout || 'none') !== 'none'
    || ((g.propRule || 'none') !== 'none' && !!g.propShapeArea)
    || (g.symMode || 'none') !== 'none'
    || (g.bendType || 'none') !== 'none'
    || !shapeFollowsSheet(g)
    || !!g.eraseMarks?.length || !!g.lineEdits?.length || !!g.areaFills?.length; // viskede linjer, flyttede noder og felt med eget fyll ligger på faste steder på arket
}

/** Retningen arket bør få: 'portrait' eller 'landscape', eller null når det ligger riktig. */
export function paperTurn(result, globals) {
  const { fit, paper } = result || {};
  const boxes = (fit?.designExtents || []).filter(Boolean);
  if (!paper || !boxes.length || fit.keepsSheet || sheetIsArranged(globals)) return null;
  const w = Math.max(1, Math.max(...boxes.map((e) => e.x1)) - Math.min(...boxes.map((e) => e.x0)));
  const h = Math.max(1, Math.max(...boxes.map((e) => e.y1)) - Math.min(...boxes.map((e) => e.y0)));
  const { w: W, h: H } = fit.bounds;
  const swap = paper.heightMm - paper.widthMm;
  const W2 = W + swap, H2 = H - swap;
  if (W2 < 10 || H2 < 10) return null;
  const gain = Math.min(W2 / w, H2 / h) / Math.min(W / w, H / h);
  if (gain < MIN_GAIN) return null;
  return paper.orientation === 'landscape' ? 'portrait' : 'landscape';
}

/**
 * Hvordan et hentet oppsett (eller en lenke) skal oppføre seg. Eldre oppsett åpnes slik de var. Står arket i dem,
 * er det sjelden valgt med vilje, og da begynner papiret å følge tegningen når en annen algoritme velges.
 */
export function turnSettingsOf(saved = {}) {
  const auto = saved.autoPaper === true;
  return { autoPaper: auto, paperTurnWait: !auto && (saved.paperTurnWait ?? saved.orientation !== 'landscape') };
}
