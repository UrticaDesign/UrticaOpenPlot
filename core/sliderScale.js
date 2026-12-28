// core/sliderScale.js
// Retningen på skyverne: fint, detaljert og lave tall til venstre, og grovt, udetaljert og høye tall til høyre.
// Noen innstillinger er lagret motsatt, med et høyt tall for «mer detalj». De får `flip`, og da snus bare det som
// vises. Den lagrede verdien er den samme, så oppsett, lenker og QR-koder gir samme tegning som før.
//   flip: true  → tallet speiles mellom min og maks (skalaer uten enhet, som følsomhet)
//   flip: k     → tallet vises som k / verdi (1 for størrelse av en frekvens, 360 for grader per punkt, 100 for prosent)
//   flip: 'percent' → tallet vises som prosent av spennet, 0 for den høyeste verdien (Detaljnivå, core/gradualDetail.js)
// Antall (linjer, punkter, lag) snus ikke: tallet skal være det antallet som tegnes. DOM-fri.

const isRatio = (def) => typeof def.flip === 'number';
const tidy = (v) => +v.toPrecision(10);

/** Tallet som vises for en lagret verdi. */
export function toShown(def, v) {
  if (!def.flip) return v;
  if (def.flip === 'percent') return tidy((100 * (def.max - v)) / (def.max - def.min));
  return isRatio(def) ? def.flip / v : tidy(def.min + def.max - v);
}

/** Den lagrede verdien for et tall som er skrevet inn. NaN når tallet ikke kan brukes. */
export function fromShown(def, s) {
  if (!def.flip) return s;
  if (def.flip === 'percent') {
    // De hele verdiene ligger sjelden på en hel prosent, så nær dem festes skyveren der
    const v = def.max - ((def.max - def.min) * Math.min(100, Math.max(0, s))) / 100;
    return Math.abs(v - Math.round(v)) < 0.02 ? Math.round(v) : +v.toFixed(2);
  }
  if (!isRatio(def)) return tidy(def.min + def.max - s);
  return s > 0 ? def.flip / s : NaN;
}

/** Skyverens egen skala: spenn, steg og plass. Forhold går i like store hopp i prosent, så hele spennet kan brukes. */
export function sliderScale(def) {
  if (isRatio(def)) {
    const [a, b] = [Math.log(def.flip / def.max), Math.log(def.flip / def.min)];
    const whole = def.step >= 1;
    return {
      min: a, max: b, step: 'any',
      toPos: (v) => Math.log(def.flip / v),
      fromPos: (q) => {
        const v = def.flip / Math.exp(q);
        return whole ? Math.round(v) : +v.toPrecision(4);
      },
    };
  }
  if (def.flip === 'percent') return { min: 0, max: 100, step: 1, toPos: (v) => toShown(def, v), fromPos: (q) => fromShown(def, q) };
  return { min: def.min, max: def.max, step: def.step, toPos: (v) => toShown(def, v), fromPos: (q) => fromShown(def, q) };
}

/** Teksten ved siden av skyveren og i PDF-en med innstillinger. */
export function formatShown(def, v) {
  const s = toShown(def, v);
  if (def.flip === 'percent') return String(Math.round(s));
  if (isRatio(def)) return Number.isFinite(s) ? String(+s.toPrecision(3)) : '–';
  const decimals = def.step && def.step < 1 ? Math.min(3, String(def.step).split('.')[1]?.length || 0) : 0;
  return Number(s).toFixed(decimals);
}
