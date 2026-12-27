// core/fitMargins.js
// «Pass inn i margene»: finner størrelsen og plasseringen som gjør hele designet synlig innenfor margene.
// Pipelinen måler hvor langt hvert lag går før noe klippes (result.fit), og her regnes det om til
// de samme innstillingene brukeren selv har under «Plassering på arket».

/** Rammen rundt alle punktene: { x0, y0, x1, y1 }, eller null når det ikke er noen linjer. */
export function extentOf(layers) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const l of layers) {
    if (l.guide || l.screenOnly) continue;
    for (const pl of l.polylines)
      for (const [x, y] of pl) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  }
  return x1 >= x0 && y1 >= y0 ? { x0, y0, x1, y1 } : null;
}

/** Hvor langt b går utenfor a, på den siden der det er mest (mm, aldri under 0). */
export const growth = (a, b) => (a && b ? Math.max(0, a.x0 - b.x0, a.y0 - b.y0, b.x1 - a.x1, b.y1 - a.y1) : 0);

const union = (list) =>
  list.filter(Boolean).reduce((u, e) => (u ? { x0: Math.min(u.x0, e.x0), y0: Math.min(u.y0, e.y0), x1: Math.max(u.x1, e.x1), y1: Math.max(u.y1, e.y1) } : { ...e }), null);

/**
 * Ny plassering for lagene, eller null når designet alt ligger innenfor og fyller området.
 * fit: { bounds, extents, growMm } fra pipelinen. params: innstillingene til de samme lagene, i samme rekkefølge.
 * Lagene flyttes og skaleres som én gruppe, så de ligger likt i forhold til hverandre.
 */
export function fitPlacement(fit, params) {
  const box = union(fit?.extents || []);
  if (!box) return null;
  const b = fit.bounds;
  const pad = Math.min(fit.growMm || 0, b.w / 4, b.h / 4);
  const w = b.w - pad * 2, h = b.h - pad * 2;
  const bw = Math.max(box.x1 - box.x0, 0.01), bh = Math.max(box.y1 - box.y0, 0.01);
  const over = growth({ x0: b.x + pad, y0: b.y + pad, x1: b.x + b.w - pad, y1: b.y + b.h - pad }, box);
  // Innenfor, og fyller det aller meste av bredden eller høyden: ingenting å gjøre
  if (over < 0.3 && Math.max(bw / w, bh / h) > 0.94) return null;

  const old = params.map((p) => ({ k: p.designScalePct ?? 100, x: p.designOffsetXPct ?? 0, y: p.designOffsetYPct ?? 0 }));
  const K = Math.max(Math.max(...old.map((o) => 10 / o.k)), Math.min(w / bw, h / bh, ...old.map((o) => 300 / o.k)));
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const place = (k) => ({ dx: -((box.x0 + box.x1) / 2 - cx) * k, dy: -((box.y0 + box.y1) / 2 - cy) * k });
  // Står alle lagene likt, holder det med hele prosenter, som glidebryterne viser. Ellers beholdes desimalene,
  // så lagene fortsatt ligger nøyaktig over hverandre.
  const same = old.every((o) => o.k === old[0].k && o.x === old[0].x && o.y === old[0].y);
  const make = (k) => {
    const { dx, dy } = place(k);
    const near = (v) => (same ? Math.round(v) : Math.round(v * 100) / 100) || 0;
    return old.map((o) => ({ designScalePct: same ? Math.round(o.k * k) : Math.round(o.k * k * 100) / 100, designOffsetXPct: near(o.x * k + (dx / b.w) * 100), designOffsetYPct: near(o.y * k + (dy / b.h) * 100) }));
  };
  // Avrundingen kan skyve en kant ut igjen: gå ned til alt er innenfor
  const fits = (n) => {
    const k = n.designScalePct / old[0].k;
    const mx = ((n.designOffsetXPct - old[0].x * k) / 100) * b.w, my = ((n.designOffsetYPct - old[0].y * k) / 100) * b.h;
    const e = { x0: cx + (box.x0 - cx) * k + mx, x1: cx + (box.x1 - cx) * k + mx, y0: cy + (box.y0 - cy) * k + my, y1: cy + (box.y1 - cy) * k + my };
    return growth({ x0: b.x + pad, y0: b.y + pad, x1: b.x + b.w - pad, y1: b.y + b.h - pad }, e) < 0.25;
  };
  let next = make(K);
  for (let i = 1; i <= 4 && !fits(next[0]); i++) next = make(K - i / old[0].k);
  if (next.every((n, i) => n.designScalePct === old[i].k && n.designOffsetXPct === old[i].x && n.designOffsetYPct === old[i].y)) return null;
  // Et design i full størrelse som krympes, skal se likt ut: det skaleres, og regnes ikke ut på nytt
  return next.map((n, i) => (n.designScalePct < 100 && old[i].k >= 100 ? { ...n, designRecompute: false } : n));
}

/**
 * Bildet legges helt innenfor margene igjen når det er forstørret eller flyttet ut av dem.
 * Gir innstillingene som må endres, eller null når bildet alt ligger riktig.
 */
export function fitImage(g) {
  const out = {};
  if ((g.zoom ?? 1) !== 1) out.zoom = 1;
  if (g.offsetXMm) out.offsetXMm = 0;
  if (g.offsetYMm) out.offsetYMm = 0;
  // Uten «Tilpass tegneområdet til bildets format» kutter «Fyll» kantene av bildet
  if (g.fitAreaToImage === false && (g.scaleMode ?? 'cover') === 'cover') out.scaleMode = 'contain';
  return Object.keys(out).length ? out : null;
}

/** Formen («Form») legges innenfor margene: først midt i området, og så mindre hvis den fortsatt er for stor. */
export function fitShape(fit, g) {
  const e = fit?.shapeBox;
  const b = fit?.bounds;
  if (!e || growth({ x0: b.x, y0: b.y, x1: b.x + b.w, y1: b.y + b.h }, e) < 0.3) return null;
  if (g.shapeOffsetXPct || g.shapeOffsetYPct) return { shapeOffsetXPct: 0, shapeOffsetYPct: 0 };
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const k = Math.min(b.w / 2 / Math.max(cx - e.x0, e.x1 - cx), b.h / 2 / Math.max(cy - e.y0, e.y1 - cy));
  const size = Math.max(10, Math.floor((g.shapeSizePct ?? 90) * k));
  return size < (g.shapeSizePct ?? 90) ? { shapeSizePct: size } : null;
}
