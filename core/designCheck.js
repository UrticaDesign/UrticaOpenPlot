// core/designCheck.js
// Siste kontroll av «🎲 Tilfeldig design»: er tegningen nesten tom, en liten klatt eller nesten helt svart?
// Da kaster programmet terningen en gang til i stedet for å vise den. DOM-fri.

const CELL = 3; // mm: rutene strekene telles i
const DENSE = 2.6; // mm strek per mm²: tettere enn omtrent 0,4 mm mellom strekene leses som svart

/** Tall som beskriver tegningen: strek i meter, hvor stor del av arket den dekker, og hvor mye som er helt mørkt. */
export function measureDesign(layers, area) {
  const cols = Math.max(1, Math.ceil(area.w / CELL));
  const rows = Math.max(1, Math.ceil(area.h / CELL));
  const ink = new Float32Array(cols * rows);
  let total = 0;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const layer of layers || []) {
    if (layer.screenOnly) continue;
    // Streker som tegnes flere ganger, ligger oppå hverandre og fyller ikke mer av arket
    const passes = layer.passes > 1 ? layer.passes : 1;
    for (const pl of layer.polylines || []) {
      for (let i = 0; i < pl.length; i++) {
        const [x, y] = pl[i];
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
        if (!i) continue;
        const [px, py] = pl[i - 1];
        const len = Math.hypot(x - px, y - py) / passes;
        total += len;
        const n = Math.max(1, Math.ceil((len * passes) / CELL));
        for (let k = 0; k < n; k++) {
          const t = (k + 0.5) / n;
          const c = Math.floor((px + (x - px) * t - area.x) / CELL);
          const r = Math.floor((py + (y - py) * t - area.y) / CELL);
          if (c >= 0 && r >= 0 && c < cols && r < rows) ink[r * cols + c] += len / n;
        }
      }
    }
  }
  let used = 0;
  let dark = 0;
  for (const v of ink) {
    if (v > 0) used++;
    if (v > DENSE * CELL * CELL) dark++;
  }
  return {
    meters: total / 1000,
    span: total ? Math.max((x1 - x0) / area.w, (y1 - y0) / area.h) : 0,
    used: used / ink.length,
    dark: used ? dark / used : 0,
  };
}

/** Hva som er galt med tegningen: 'empty', 'small', 'dark' eller null når den kan vises. */
export function designProblem(layers, area) {
  const m = measureDesign(layers, area);
  if (m.meters < 0.4 || m.used < 0.03) return 'empty';
  if (m.span < 0.45) return 'small';
  if (m.dark > 0.5) return 'dark';
  return null;
}
