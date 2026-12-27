// core/tides.js
// Tidevann som en sum av sykluser fra månen og solen, slik Lord Kelvins tidevannsmaskin regnet (1872). DOM-fri.
// Farten og fasen til hver syklus følger av hvor månen og solen står (Schureman 1958, middelverdier etter Meeus).

const DEG = Math.PI / 180;

/** Middellengder i grader for månen (s), solen (h), månens nærmeste punkt (p) og månens knute (N). */
export function astro(ms) {
  const T = (ms / 86400000 + 2440587.5 - 2451545) / 36525;
  return { s: 218.3164477 + 481267.88123421 * T, h: 280.46646 + 36000.76983 * T, p: 83.3532465 + 4069.0137287 * T, N: 125.04452 - 1934.136261 * T };
}

/** Syklusene: fase i grader for timen t (15° per time fra midnatt UTC) og månens og solens plass. */
export const CONSTITUENTS = {
  M2: { phase: (t, a) => 2 * t + 2 * a.h - 2 * a.s, f: (N) => 1 - 0.037 * Math.cos(N), u: (N) => -2.1 * Math.sin(N) },
  S2: { phase: (t) => 2 * t },
  N2: { phase: (t, a) => 2 * t + 2 * a.h - 3 * a.s + a.p, f: (N) => 1 - 0.037 * Math.cos(N), u: (N) => -2.1 * Math.sin(N) },
  K2: { phase: (t, a) => 2 * t + 2 * a.h, f: (N) => 1.024 + 0.286 * Math.cos(N), u: (N) => -17.7 * Math.sin(N) },
  K1: { phase: (t, a) => t + a.h + 90, f: (N) => 1.006 + 0.115 * Math.cos(N), u: (N) => -8.9 * Math.sin(N) },
  O1: { phase: (t, a) => t - 2 * a.s + a.h + 270, f: (N) => 1.009 + 0.187 * Math.cos(N), u: (N) => 10.8 * Math.sin(N) },
  M4: { phase: (t, a) => 4 * t + 4 * a.h - 4 * a.s, f: (N) => (1 - 0.037 * Math.cos(N)) ** 2, u: (N) => -4.2 * Math.sin(N) },
};

/** Vannstanden ved tidspunktet ms. heights: { M2: høyde, … }, lags: { M2: forsinkelse i grader, … }. */
export function tideHeight(ms, heights, lags = {}) {
  const a = astro(ms);
  const t = ((ms % 86400000) / 3600000) * 15;
  let sum = 0;
  for (const [name, H] of Object.entries(heights)) {
    const c = CONSTITUENTS[name];
    if (!H || !c) continue;
    const N = a.N * DEG;
    sum += H * (c.f ? c.f(N) : 1) * Math.cos((c.phase(t, a) + (c.u ? c.u(N) : 0) - (lags[name] || 0)) * DEG);
  }
  return sum;
}

/** Leser «2026-12-27» eller «27.12.2026». Gir ms (UTC), eller null når det ikke er en dato. */
export function parseDay(text) {
  const s = String(text ?? '').trim();
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
  const nor = /^(\d{1,2})[./](\d{1,2})[./](\d{4})$/.exec(s);
  const [y, m, d] = iso ? iso.slice(1).map(Number) : nor ? [nor[3], nor[2], nor[1]].map(Number) : [];
  if (!y) return null;
  const ms = Date.UTC(y, m - 1, d);
  const back = new Date(ms);
  return back.getUTCMonth() === m - 1 && back.getUTCDate() === d ? ms : null;
}
