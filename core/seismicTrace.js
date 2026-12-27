// core/seismicTrace.js
// En måling fra en seismograf slik programmet bruker den: tre retninger (z, n, e) med jevn tid mellom verdiene. DOM-fri.
// Verdiene er heltall der største utslag er PEAK, og GAP betyr at seismografen ikke har målt.
//   { station, start (ms, UTC), rate (verdier per sekund), z, n, e: Int16Array }

export const PEAK = 8000;
export const GAP = -32768;
export const COMPONENTS = ['z', 'n', 'e'];

/**
 * Setter sammen poster til én jevn rekke fra t0 til t1 (ms). Er målingene tettere enn `rate`, brukes snittet av dem.
 * pieces: [{ start, rate, samples }]. Gir Float64Array med NaN der det mangler målinger.
 */
export function assemble(pieces, t0, t1, rate) {
  const n = Math.max(1, Math.round(((t1 - t0) / 1000) * rate));
  const sum = new Float64Array(n);
  const hits = new Uint32Array(n);
  for (const p of pieces) {
    const step = 1000 / p.rate;
    for (let i = 0; i < p.samples.length; i++) {
      const k = Math.floor(((p.start + i * step - t0) / 1000) * rate + 1e-6);
      if (k < 0 || k >= n) continue;
      sum[k] += p.samples[i];
      hits[k]++;
    }
  }
  const out = Float64Array.from(sum, (v, i) => (hits[i] ? v / hits[i] : NaN));
  // Ett enkelt hopp i klokka er ikke et hull
  for (let i = 1; i < n - 1; i++) if (!hits[i] && hits[i - 1] && hits[i + 1]) out[i] = (out[i - 1] + out[i + 1]) / 2;
  return out;
}

/** Flytter hvilestillingen til null og skalerer alle retningene likt, så forholdet mellom dem er riktig. */
export function normalize(parts) {
  let top = 0;
  const flat = {};
  for (const c of COMPONENTS) {
    if (!parts[c]) continue;
    const sorted = parts[c].filter((v) => v === v).sort();
    if (!sorted.length) continue;
    const mid = sorted[sorted.length >> 1];
    flat[c] = parts[c].map((v) => v - mid);
    for (const v of flat[c]) if (Math.abs(v) > top) top = Math.abs(v);
  }
  const out = {};
  for (const c of Object.keys(flat)) out[c] = Int16Array.from(flat[c], (v) => (v !== v ? GAP : top ? Math.round((v / top) * PEAK) : 0));
  return out;
}

/** Pakker verdiene som tekst: forskjellen fra forrige verdi, med så få byte som mulig. */
export function packValues(values) {
  const bytes = [];
  let last = 0;
  for (const v of values) {
    let u = ((v - last) << 1) ^ ((v - last) >> 31);
    last = v;
    while (u > 127) {
      bytes.push((u & 127) | 128);
      u >>>= 7;
    }
    bytes.push(u);
  }
  let s = '';
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.slice(i, i + 8192));
  return btoa(s);
}

export function unpackValues(text) {
  const s = atob(text);
  const out = [];
  let last = 0;
  let u = 0;
  let shift = 0;
  for (let i = 0; i < s.length; i++) {
    const b = s.charCodeAt(i);
    u |= (b & 127) << shift;
    shift += 7;
    if (b > 127) continue;
    last += (u >>> 1) ^ -(u & 1);
    out.push(last);
    u = 0;
    shift = 0;
  }
  return Int16Array.from(out);
}

export const packTrace = (t) => ({ ...t, ...Object.fromEntries(COMPONENTS.filter((c) => t[c]).map((c) => [c, packValues(t[c])])) });
export const unpackTrace = (t) => ({ ...t, ...Object.fromEntries(COMPONENTS.filter((c) => t[c]).map((c) => [c, unpackValues(t[c])])) });

/** Dato og klokkeslett (UTC) fra tekst, i millisekunder. null når teksten ikke er en gyldig dato. */
export function parseUtc(day, time = '00:00') {
  const d = /^\s*(\d{4})-(\d{1,2})-(\d{1,2})\s*$/.exec(day ?? '');
  const t = /^\s*(\d{1,2})[:.](\d{2})\s*$/.exec(time || '00:00');
  if (!d || !t || +t[1] > 23 || +t[2] > 59) return null;
  const ms = Date.UTC(+d[1], d[2] - 1, +d[3], +t[1], +t[2]);
  return new Date(ms).getUTCDate() === +d[3] ? ms : null;
}

/** Det målingen er lagret under: stasjon, start og lengde. */
export const traceKey = (p) => `${p.station}|${p.day}|${p.startTime || '00:00'}|${p.lengthMin}`;
