// core/statueTone.js
// Hvor mørkt hvert punkt på en statue i et foto skal tegnes, fra 0 til 1. Tonene strekkes ut innenfor statuen, og det
// som er mørkere enn flaten rundt, som øyne, nesebor og folder, løftes frem. Lys marmor blir da ikke bare hvit. DOM-fri.

import { gaussianBlur } from './imageFilters.js';

const clamp = (v) => Math.max(0, Math.min(1, v));

/**
 * @param grey  gråtoner 0–1, W × H. mask: der statuen er (alt annet enn 0)
 * @param o { k0, k1, k2: grunntone, styrke og løft av fordypninger, eq: hvor mye tonene jevnes ut }
 * @returns {Float32Array} tone 0–1 for hvert punkt (0 utenfor statuen)
 */
export function statueTones(grey, mask, W, H, { k0 = 0.1, k1 = 0.44, k2 = 1.3, eq = 0.4 } = {}) {
  const some = [];
  for (let i = 0; i < W * H; i += 7) if (mask[i]) some.push(grey[i]);
  const out = new Float32Array(W * H);
  if (some.length < 20) return out;
  some.sort((a, b) => a - b);
  const [lo, hi] = [some[Math.floor(some.length * 0.01)], some[Math.floor(some.length * 0.995)]];
  const span = hi - lo || 1;
  const px = H / 1280; // målene gjelder et foto som er 1280 høyt
  const fine = gaussianBlur(grey, W, H, Math.max(0.6, 2.5 * px));
  const wide = gaussianBlur(grey, W, H, Math.max(3, 18 * px));
  const rank = new Float32Array(257);
  let count = 0;
  for (let i = 0; i < W * H; i++) if (mask[i]) {
    rank[Math.floor(clamp(fine[i]) * 255)]++;
    count++;
  }
  for (let i = 0, sum = 0; i < 256; i++) {
    sum += rank[i];
    rank[i] = sum / count;
  }
  for (let i = 0; i < W * H; i++) if (mask[i]) {
    const v = fine[i];
    const even = rank[Math.floor(clamp(v) * 255)];
    const flat = clamp((v - lo) / span);
    // En mørk statue tegnes med de blanke stedene som lys, akkurat som en lys
    const t = 1 - (eq * even + (1 - eq) * flat);
    out[i] = clamp(k0 + t * k1 + ((wide[i] - v) / span) * k2);
  }
  return out;
}
