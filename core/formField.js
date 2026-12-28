// core/formField.js
// Retningen på formene i et bilde: hvilken vei et strøk skal gå for å følge motivet.
// Et enkelt punkt i et stikk eller et kornete foto peker hit og dit. Her samles retningen over et område
// (strukturtensor), så korn og små skravurstreker jevner seg ut og bare formen blir igjen.

import { sampleGrid } from './edgeTrace.js';
import { gaussianBlur, sobel } from './imageFilters.js';

/**
 * @param boundsMm  tegneområdet
 * @param dark      mørkhet (x, y) => 0..1
 * @param smoothMm  hvor stort område retningen samles over
 * @returns { tone(x, y), dir(x, y) => { angle, sure } }  sure = hvor tydelig retningen er, 0..1
 */
export function formField(boundsMm, dark, { smoothMm = 1.6, toneMm = 0.35, cellMm = 0.4 } = {}) {
  const grid = sampleGrid(boundsMm, cellMm, dark);
  const { cols: W, rows: H } = grid;
  const N = W * H;
  const soft = (a, mm) => gaussianBlur(a, W, H, Math.max(0.3, mm / cellMm));
  const tone = soft(grid.data, toneMm);
  const cos = new Float32Array(N);
  const sin = new Float32Array(N);
  const sure = new Float32Array(N);
  const weigh = (blur, over, weight, fine) => {
    const { gx, gy } = sobel(soft(grid.data, blur), W, H);
    const xx = new Float32Array(N);
    const yy = new Float32Array(N);
    const xy = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      xx[i] = gx[i] * gx[i];
      yy[i] = gy[i] * gy[i];
      xy[i] = gx[i] * gy[i];
    }
    const [A, B, C] = [xx, yy, xy].map((a) => soft(a, over));
    for (let i = 0; i < N; i++) {
      const sum = A[i] + B[i];
      const u = A[i] - B[i];
      const v = 2 * C[i];
      const l = Math.hypot(u, v);
      if (l < 1e-9) continue;
      const clear = l / (sum + 1e-9); // 1 = alt peker samme vei
      // Små detaljer teller bare der kanten er tydelig, ellers ville korn i bildet styre strøkene
      const w = weight * clear * clear * (fine ? sum / (sum + 0.5) : sum / (sum + 0.002));
      // Dobbel vinkel: retningen har ikke noe fortegn. Strøket går på tvers av lysforskjellen
      cos[i] -= (u / l) * w;
      sin[i] -= (v / l) * w;
      sure[i] = Math.min(1, sure[i] + w * 1.5);
    }
  };
  // Tre størrelser: små former med skarp kant, formen rundt, og retningen lenger unna der resten er utydelig
  weigh(smoothMm * 0.25, smoothMm * 0.35, 2.5, true);
  weigh(smoothMm * 0.6, smoothMm, 1, false);
  weigh(smoothMm * 1.5, smoothMm * 4, 0.25, false);
  const at = (x, y) => {
    const i = Math.max(0, Math.min(W - 1, Math.floor((x - grid.x0) / cellMm)));
    const j = Math.max(0, Math.min(H - 1, Math.floor((y - grid.y0) / cellMm)));
    return j * W + i;
  };
  const smoothAt = (data, x, y) => {
    const fx = Math.max(0, Math.min(W - 1.001, (x - grid.x0) / cellMm - 0.5));
    const fy = Math.max(0, Math.min(H - 1.001, (y - grid.y0) / cellMm - 0.5));
    const i = Math.floor(fx), j = Math.floor(fy);
    const u = fx - i, v = fy - j;
    const k = j * W + i;
    return (data[k] * (1 - u) + data[k + 1] * u) * (1 - v) + (data[k + W] * (1 - u) + data[k + W + 1] * u) * v;
  };
  return {
    grid: { ...grid, data: tone },
    tone: (x, y) => smoothAt(tone, x, y),
    dir: (x, y) => ({ angle: Math.atan2(smoothAt(sin, x, y), smoothAt(cos, x, y)) / 2, sure: sure[at(x, y)] }),
  };
}
