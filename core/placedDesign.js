// core/placedDesign.js
// Et ferdig design lagt inn i et felt i en annen tegning (kalenderen og plakaten): streker fra en fil (SVG og andre
// strekfiler), eller et oppsett (JSON) som regnes ut på nytt i feltet. DOM-fri.

import { clipPolyline } from './clipper.js';

/** Designene som er lastet inn: det første, og flere til plakaten (more). */
export const allDesigns = (data) => (data ? [data, ...(data.more || [])] : []);

export function boundsOf(layers) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const l of layers) for (const pl of l.polylines) for (const [x, y] of pl) {
    if (x < x0) x0 = x;
    if (y < y0) y0 = y;
    if (x > x1) x1 = x;
    if (y > y1) y1 = y;
  }
  return Number.isFinite(x0) ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
}

/** Kvarte omdreininger rundt (0, 0). */
const turn = (layers, deg) => {
  const q = (((Math.round(deg / 90) % 4) + 4) % 4);
  const f = [null, ([x, y]) => [-y, x], ([x, y]) => [-x, -y], ([x, y]) => [y, -x]][q];
  return f ? layers.map((l) => ({ ...l, polylines: l.polylines.map((pl) => pl.map(f)) })) : layers;
};

/** Legger lagene i rektangelet r. cover: fyller hele feltet og kutter det som stikker utenfor. */
export function fitInto(layers, r, { cover = false, rotateDeg = 0 } = {}) {
  const src = turn(layers, rotateDeg);
  const b = boundsOf(src);
  if (!b) return [];
  const kx = r.w / Math.max(b.w, 1e-6), ky = r.h / Math.max(b.h, 1e-6);
  const k = cover ? Math.max(kx, ky) : Math.min(kx, ky);
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, X = r.x + r.w / 2, Y = r.y + r.h / 2;
  return src.map((l) => ({ ...l, polylines: l.polylines.flatMap((pl) => clipPolyline(pl.map(([x, y]) => [X + (x - cx) * k, Y + (y - cy) * k]), r)) }));
}

/**
 * Strekene i designet, lagt i feltet r. p: artFit, artRotateDeg og artRecompute (feltene i kalenderen og plakaten).
 * index: hvilket design det er når det er lastet inn flere.
 */
export function designIn(r, p, designData, renderSetup, index = 0) {
  if (!designData || r.w < 2 || r.h < 2) return [];
  const opt = { cover: p.artFit === 'cover', rotateDeg: Number(p.artRotateDeg) || 0 };
  if (designData.kind !== 'setup') return fitInto(designData.layers.filter((l) => !l.travel), r, opt);
  if (!renderSetup) return [];
  if (p.artRecompute === 'saved') return fitInto(renderSetup(0, 0, index), r, opt);
  const q = opt.rotateDeg % 180 !== 0;
  const w = q ? r.h : r.w, h = q ? r.w : r.h;
  // Feltet er allerede arket til designet: flytt det på plass uten å skalere
  const turned = (pt) => { const [x, y] = [pt[0] - w / 2, pt[1] - h / 2]; return { 0: [x, y], 90: [-y, x], 180: [-x, -y], 270: [y, -x] }[opt.rotateDeg]; };
  return renderSetup(w, h, index).map((l) => ({ ...l, polylines: l.polylines.map((pl) => pl.map((pt) => { const [x, y] = turned(pt); return [r.x + r.w / 2 + x, r.y + r.h / 2 + y]; })) }));
}

/** Innstillingene til oppsettet i feltet: eget ark på størrelse med feltet, uten ramme, merker, signatur og dypping. */
export function fieldGlobals(globals, w, h) {
  return {
    ...globals,
    paperFormat: 'custom', orientation: w > h ? 'landscape' : 'portrait', paperCustomWidthMm: w, paperCustomHeightMm: h,
    marginTopMm: 0, marginRightMm: 0, marginBottomMm: 0, marginLeftMm: 0,
    exhibitLayout: 'none', propRule: 'none', multiUpCols: 1, multiUpRows: 1, multiUpLayout: 'grid', multiUpCount: 1, showFrame: false,
    areaFills: undefined, // punktene hører til det gamle arket
    ...PLAIN_GLOBALS,
  };
}
/** Det som hører til arket og plottingen, ikke til selve designet. */
export const PLAIN_GLOBALS = {
  showSignature: false, cutMarks: false, cropMarksOn: false, centerMarksOn: false, cutLineOn: false, foldMarks: 'none', holeMarks: 'none',
  registrationMarks: false, dipEnabled: false, penTestStroke: false, resumePct: 0, propGuides: false, penType: 'none', penStrokeDirection: 'any',
};
