// core/coastFix.js
// Retter høydedataene etter den kartlagte kystlinjen. Høydedata er grove og bommer ofte på kysten i flatt
// terreng (Amager og Livø Tap lå for eksempel under havet), så land og hav tas fra landflatene i
// kartdataene når de finnes. DOM-fri.

const SIZE = 2400; // ruter langs hver side av området

export const SEA_UNKNOWN = -0.25; // havhøyde der dataene ikke har dybder

/** Dekning av land (0–255) på et rutenett over området, litt jevnet ut så kysten blir myk. */
export function landRaster({ frame, rings }, size = SIZE) {
  const [south, west, north, east] = frame;
  const raw = new Uint8Array(size * size);
  const kx = size / (east - west), ky = size / (north - south);
  // Kryssinger per rad (partall/oddetall), så innsjøhull og øyer i dem blir riktige
  const rows = Array.from({ length: size }, () => []);
  for (const ring of rings) {
    for (let i = 1; i < ring.length; i++) {
      let y0 = (north - ring[i - 1][0]) * ky, x0 = (ring[i - 1][1] - west) * kx;
      let y1 = (north - ring[i][0]) * ky, x1 = (ring[i][1] - west) * kx;
      if (y0 === y1) continue;
      if (y0 > y1) [x0, y0, x1, y1] = [x1, y1, x0, y0];
      const a = Math.max(0, Math.ceil(y0 - 0.5)), b = Math.min(size - 1, Math.ceil(y1 - 0.5) - 1);
      for (let r = a; r <= b; r++) rows[r].push(x0 + ((x1 - x0) * (r + 0.5 - y0)) / (y1 - y0));
    }
  }
  rows.forEach((xs, r) => {
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const a = Math.max(0, Math.ceil(xs[i] - 0.5)), b = Math.min(size, Math.ceil(xs[i + 1] - 0.5));
      if (b > a) raw.fill(255, r * size + a, r * size + b);
    }
  });
  return { frame, size, data: blur(blur(raw, size, 1), size, size) };
}

/** Glidende snitt over fem ruter i én retning. */
function blur(src, size, step) {
  const out = new Uint8Array(src.length);
  const line = step === 1 ? size : 1;
  for (let l = 0; l < size; l++)
    for (let i = 0; i < size; i++) {
      let s = 0;
      for (let k = -2; k <= 2; k++) s += src[l * line + Math.max(0, Math.min(size - 1, i + k)) * step];
      out[l * line + i * step] = s / 5;
    }
  return out;
}

/** Høydefunksjonen med riktig kyst: minst 1 m på land, under null i havet, jevn overgang i strandkanten.
 * Hav uten dybde i dataene blir −0,25 m (SEA_UNKNOWN), så sjøkartet ikke finner på dybder. */
export function fixCoast(elevation, raster) {
  const { frame: [south, west, north, east], size, data } = raster;
  const kx = size / (east - west), ky = size / (north - south);
  return (lat, lon) => {
    const e = elevation(lat, lon);
    const x = (lon - west) * kx - 0.5, y = (north - lat) * ky - 0.5;
    if (!(x >= 0 && y >= 0 && x < size - 1 && y < size - 1) || Number.isNaN(e)) return e;
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, k = j * size + i;
    const c = ((data[k] * (1 - fx) + data[k + 1] * fx) * (1 - fy) + (data[k + size] * (1 - fx) + data[k + size + 1] * fx) * fy) / 255;
    if (c > 0.995) return Math.max(e, 1);
    if (c < 0.005) return e < -0.3 ? e : SEA_UNKNOWN;
    return (c - 0.5) * (c > 0.5 ? 2 : -2 * SEA_UNKNOWN);
  };
}
