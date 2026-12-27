// core/penInfo.js
// Pennebredder og blekkforbruk. DOM-fri.
//
// Hovedbredden (penWidthMm) gjelder alle pennene. En penn kan ha sin egen bredde i penWidths, der
// plassen i listen er lagets nummer. Laget får den som layer.penWidthMm, og alt som tegner eller
// eksporterer bruker widthOf(). Bredden kan være 0,001–100 mm med tre desimaler (Urtica 27. des.).

export const PEN_WIDTH_MIN = 0.001;
export const PEN_WIDTH_MAX = 100;

/** Leser et tall skrevet med komma eller punktum («0,35», «0.35», «0,35 mm»). Gir NaN når det ikke er et tall. */
export function readNumber(v) {
  if (typeof v === 'number') return v;
  const s = String(v ?? '').trim().replace(/\s*mm$/i, '').replace(',', '.');
  return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN;
}

/** Holder tallet innenfor grensene og runder til antall desimaler. */
export function clampNumber(v, min, max, decimals = 3) {
  const k = 10 ** decimals;
  return Math.min(max, Math.max(min, Math.round(v * k) / k));
}

/** En gyldig pennebredde i mm, eller fallback når verdien ikke er et tall over null. */
export function cleanWidth(v, fallback = null) {
  const n = readNumber(v);
  return Number.isFinite(n) && n > 0 ? clampNumber(n, PEN_WIDTH_MIN, PEN_WIDTH_MAX) : fallback;
}

/** Bredden laget tegnes med: pennens egen, ellers hovedbredden. */
export const widthOf = (layer, penWidthMm) => layer?.penWidthMm ?? penWidthMm;

/** Største bredde blant lagene. */
export const widestOf = (layers, penWidthMm) => (layers.length ? Math.max(...layers.map((l) => widthOf(l, penWidthMm))) : penWidthMm);

/** Tall slik det skrives på språket, uten unødvendige nuller. */
export const numberText = (v, comma = true) => (comma ? String(v).replace('.', ',') : String(v));

/**
 * Hvor mye hver penn tegner. inkMeters: hvor langt en ny penn rekker (0 = ikke oppgitt).
 * Gir [{ idx, meters, share, pens }] der share er andelen av én penn, og pens er hvor mange som trengs.
 */
export function penUsage(layers, inkMeters = 0) {
  const byPen = new Map();
  for (const l of layers) {
    if (l.screenOnly || l.isGuide) continue;
    let mm = 0;
    for (const pl of l.polylines) for (let i = 1; i < pl.length; i++) mm += Math.hypot(pl[i][0] - pl[i - 1][0], pl[i][1] - pl[i - 1][1]);
    if (mm > 0) byPen.set(l.layerIndex, (byPen.get(l.layerIndex) || 0) + mm / 1000);
  }
  return [...byPen].sort((a, b) => a[0] - b[0]).map(([idx, meters]) => ({
    idx,
    meters,
    share: inkMeters > 0 ? meters / inkMeters : null,
    pens: inkMeters > 0 ? Math.ceil(meters / inkMeters) : null,
  }));
}
