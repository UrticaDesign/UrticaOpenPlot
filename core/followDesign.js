// core/followDesign.js
// Viskede partier følger motivet når papiret byttes eller snus, og når designet flyttes, dreies eller skaleres
// (Urtica 28. des.: «Visket partier må følge med»). DOM-fritt.
//
// Pipelinen forteller hvor alt ligger, som en liste med rammer (result.fit.frames). En ramme er tre punkter på
// arket: midten, midten av høyre kant og midten av nederste kant. Fra de samme rammene før og etter en endring
// finner man hvor et sted i tegningen har havnet.
//   key    hva rammen hører til (algoritmen i laget, formen, området, og hvilken kopi)
//   place  området motivet er lagt i. Står det stille, er ikke motivet flyttet, selv om det har fått ny form
//   box    selve motivet
//   base   området eller arket: brukes bare for steder utenfor alle motivene
//   shape  formen som klipper mønsteret. Den teller når arket endres, men flyttes formen, står mønsteret stille
//   raw    området før motivet dreies og flyttes, for endringer som algoritmen selv leser (bare for det laget)
//   exact  box er regnet ut av plasseringen (bilde og kart), så en endring der er alltid en flytting

const EDGE = 1.02; // et merke i ytterkanten av motivet hører også til det

/** De tre punktene for et rektangel { x, y, w, h }. */
export const pointsOf = (b) => [[b.x + b.w / 2, b.y + b.h / 2], [b.x + b.w, b.y + b.h / 2], [b.x + b.w / 2, b.y + b.h]];

/** De tre punktene for en utstrekning { x0, y0, x1, y1 }. En rett strek får litt bredde, så den kan regnes med. */
export const pointsOfExtent = (e) => pointsOf({ x: e.x0, y: e.y0, w: Math.max(e.x1 - e.x0, 0.5), h: Math.max(e.y1 - e.y0, 0.5) });

const area = ([c, a, b]) => Math.abs((a[0] - c[0]) * (b[1] - c[1]) - (a[1] - c[1]) * (b[0] - c[0]));
const near = (a, b) => a.every((p, i) => Math.abs(p[0] - b[i][0]) < 0.01 && Math.abs(p[1] - b[i][1]) < 0.01);

/** Stedet i rammen: (0, 0) er midten, og (±1, ±1) er hjørnene. */
function inside([c, a, b], [x, y]) {
  const ax = a[0] - c[0], ay = a[1] - c[1], bx = b[0] - c[0], by = b[1] - c[1];
  const det = ax * by - ay * bx;
  const dx = x - c[0], dy = y - c[1];
  return [(dx * by - dy * bx) / det, (ax * dy - ay * dx) / det];
}
const outside = ([c, a, b], [u, v]) => [c[0] + (a[0] - c[0]) * u + (b[0] - c[0]) * v, c[1] + (a[1] - c[1]) * u + (b[1] - c[1]) * v];

/**
 * Hvor punkter på arket har flyttet seg, eller null når ingenting er flyttet.
 * Gir en funksjon ([x, y]) => { at: [x, y], scale }. Et punkt følger det minste motivet det ligger i.
 * raw: nøkkelen til én algoritme, når punktene er i algoritmens eget område.
 * Med et punkt til følger det første punktet motivet som det andre ligger i.
 */
export function followFrames(before, after, raw = null) {
  if (!Array.isArray(before) || !Array.isArray(after)) return null;
  const now = new Map(after.map((f) => [f.key, f]));
  const pairs = before.filter((f) => now.has(f.key) && (raw ? f.key === raw : !f.raw) && area(f.box) > 1e-6).map((f) => {
    const to = now.get(f.key);
    const moved = !near(f.place, to.place) || (!!f.exact && !near(f.box, to.box));
    // Et kart er mye større enn det som vises av det
    return { from: f, to, moved, seen: f.exact ? f.place : f.box };
  });
  if (!pairs.some((p) => p.moved)) return null;
  const sheetMoved = pairs.some((p) => p.from.base && p.moved);
  const order = pairs.filter((p) => sheetMoved || !p.from.shape).sort((p, q) => !!p.from.base - !!q.from.base || area(p.seen) - area(q.seen));
  return (pt, along = pt) => {
    const has = (p) => inside(p.seen, along).every((v) => Math.abs(v) <= EDGE);
    const p = order.find(has) ?? order.at(-1);
    if (!p.moved) return { at: pt, scale: 1 };
    return { at: outside(p.to.box, inside(p.from.box, pt)), scale: Math.sqrt(area(p.to.box) / area(p.from.box)) };
  };
}

const round = (v) => Math.round(v * 1000) / 1000;

/** Punktet i hvert felt med eget fyll, flyttet dit feltet er nå. */
export const followAreas = (areas, follow) => areas.map((a) => {
  const [x, y] = follow([a.x, a.y]).at;
  return { ...a, x: round(x), y: round(y) };
});

/** Viskemerkene [[x, y, r, hele streker?, lag?], …] flyttet dit motivet er nå. */
export function followMarks(marks, follow) {
  return marks.map(([x, y, r, ...rest]) => {
    const { at, scale } = follow([x, y]);
    // Et klikk som tar hele streker, trenger en treffsone også når motivet blir lite
    let size = rest[0] ? Math.max(r * scale, Math.min(r, 0.75)) : r * scale;
    // Én strek som er tatt bort: punktet lå midt på den, men den nye streken går sjelden helt nøyaktig samme vei
    if (rest.length > 1 && (at[0] !== x || at[1] !== y)) size = Math.max(size, 0.2);
    return [round(at[0]), round(at[1]), round(Math.min(200, Math.max(0.05, size))), ...rest];
  });
}

/** Endringer av noder (core/lineEdits.js) flyttet dit motivet er nå. Alt i en endring følger det motivet noden lå i. */
export function followLineEdits(edits, follow) {
  return edits.map((e) => {
    if (!e.p) return e;
    const to = (p) => follow(p, e.p).at.map(round);
    const { scale } = follow(e.p);
    return { ...e, p: to(e.p), ...(e.q && { q: to(e.q) }), ...(e.by && { by: to(e.by) }), ...(e.R && { r: round(e.r * scale), R: round(e.R * scale) }) };
  });
}
