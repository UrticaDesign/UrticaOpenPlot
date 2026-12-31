// core/conformal.js
// Konform bøyning: hele tegningen bøyes gjennom en funksjon av komplekse tall. Vinklene beholdes, så små former
// ligner på seg selv, også der de blir mye større eller mindre. Virker på ferdige streker fra alle verktøy. DOM-fri.

const TAU = Math.PI * 2;

export const BENDS = ['none', 'ring', 'spiral', 'whirl', 'disk', 'fan', 'flow', 'lens', 'inside', 'ellipse'];
export const BEND_LABELS = { none: 'Ingen', ring: 'Ring', spiral: 'Spiral', whirl: 'Dobbel virvel', disk: 'Arket blir en sirkel', fan: 'Vifte', flow: 'Strøm rundt en sirkel', lens: 'Forskjøvet midte', inside: 'Vrengt', ellipse: 'Ellipser og hyperbler' };
/** Bøyninger der tegningen gjentas rundt et punkt. */
export const BEND_REPEATS = ['ring', 'spiral', 'whirl'];
export const bendOn = (g) => !!g?.bendType && g.bendType !== 'none' && BENDS.includes(g.bendType);

const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const div = (a, b) => { const n = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / n, (a[1] * b[0] - a[0] * b[1]) / n]; };
const sqrt = ([x, y]) => { const r = Math.hypot(x, y); const u = Math.sqrt(Math.max(0, (r + x) / 2)); const v = Math.sqrt(Math.max(0, (r - x) / 2)); return [u, y < 0 ? -v : v]; };

/** Jacobis elliptiske funksjoner sn, cn og dn for reelle tall. */
export function jacobi(u, k) {
  const m = k * k;
  if (m < 1e-14) return [Math.sin(u), Math.cos(u), 1];
  if (m > 1 - 1e-14) { const c = 1 / Math.cosh(u); return [Math.tanh(u), c, c]; }
  const a = [1];
  const c = [k];
  let b = Math.sqrt(1 - m);
  let n = 0;
  while (Math.abs(c[n]) > 1e-15 && n < 12) {
    a.push((a[n] + b) / 2);
    c.push((a[n] - b) / 2);
    b = Math.sqrt(a[n] * b);
    n++;
  }
  let phi = 2 ** n * a[n] * u;
  for (; n > 0; n--) phi = (Math.asin(Math.max(-1, Math.min(1, (c[n] / a[n]) * Math.sin(phi)))) + phi) / 2;
  const s = Math.sin(phi);
  return [s, Math.cos(phi), Math.sqrt(1 - m * s * s)];
}

/** Et rektangel (bredde 1, høyde h, midten i 0) til enhetssirkelen. */
function boxToDisk(h) {
  // Modulen k finnes fra forholdet mellom sidene, med theta-rekkene
  const q = Math.exp(-TAU * h);
  let t2 = 0;
  let t3 = 1;
  for (let n = 0; n < 40; n++) { t2 += 2 * q ** ((n + 0.5) ** 2); t3 += 2 * q ** ((n + 1) ** 2); }
  const k = Math.min(1 - 1e-15, (t2 / t3) ** 2);
  const K = (Math.PI / 2) * t3 * t3;
  const kc = Math.sqrt(1 - k * k);
  const mid = 1 / Math.sqrt(k);
  const raw = ([x, y]) => {
    const [s, c, d] = jacobi(x * 2 * K, k);
    const [s1, c1, d1] = jacobi((y + h / 2) * 2 * K, kc);
    const den = mid * (c1 * c1 + k * k * s * s * s1 * s1);
    const top = [s * d1, c * d * s1 * c1];
    return div([top[0], top[1] - den], [top[0], top[1] + den]);
  };
  // Snu sirkelen så opp fortsatt er opp
  const e = raw([1e-4, 0]);
  const r = Math.hypot(...e);
  const back = [e[0] / r, -e[1] / r];
  return (z) => mul(raw(z), back);
}

/**
 * Lager avbildningen fra arket (mm, y ned) til arket. Gir { copies: [punkt → punkt eller null] }: null betyr at punktet
 * faller utenfor. a: feltet tegningen ligger i. b: feltet den skal fylle.
 */
export function bendMaps(g, a, b) {
  const type = g.bendType;
  const size = (g.bendSizePct ?? 100) / 100;
  const hole = Math.max(0.01, (g.bendHolePct ?? 25) / 100);
  const turn = ((g.bendTurnDeg ?? 0) * Math.PI) / 180;
  const spin = [Math.cos(turn), Math.sin(turn)];
  const R = (Math.min(b.w, b.h) / 2) * size;
  const [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2];
  // Regningen skjer med y opp, og snus tilbake her
  const put = (w) => { const q = mul(w, [spin[0], -spin[1]]); return [cx + q[0], cy - q[1]]; };
  const half = Math.min(a.w, a.h) / 2;
  const centred = ([x, y]) => [x - a.x - a.w / 2, a.y + a.h / 2 - y];

  if (BEND_REPEATS.includes(type)) {
    const mirror = g.bendMirror !== false;
    const even = (n) => (mirror ? 2 * Math.ceil(n / 2) : n);
    const n = Math.max(1, even(Math.round(g.bendCopies ?? 4)));
    const s = type === 'ring' ? 0 : even(Math.round(g.bendShift ?? 2));
    // n fliser bortover og s fliser oppover skal gå nøyaktig én gang rundt
    const c = div([0, -TAU], [n * a.w, s * a.h]);
    const deep = Math.log(1 / hole);
    const [lo, hi] = type === 'whirl' ? [-deep, deep] : [-deep, 0];
    const at = (j, k, [x, y]) => {
      let u = x - a.x;
      let v = a.y + a.h - y;
      if (mirror && j % 2) u = a.w - u;
      if (mirror && k % 2) v = a.h - v;
      return mul(c, [u + j * a.w, v + k * a.h]);
    };
    const out = [];
    const corners = [[a.x, a.y], [a.x + a.w, a.y], [a.x, a.y + a.h], [a.x + a.w, a.y + a.h]];
    const e = 1e-9;
    // Ringen begynner med overkanten av tegningen ytterst
    const lift = type === 'ring' ? -1 : 0;
    const perRow = Math.abs(c[1]) > 0 || Math.abs(c[0]) > 0 ? Math.abs(mul(c, [0, a.h])[0]) : 1;
    const rows = Math.min(400, Math.ceil((hi - lo + Math.abs(mul(c, [n * a.w, 0])[0])) / Math.max(1e-6, perRow)) + 2);
    for (let k = -rows; k <= rows; k++) for (let j = 0; j < n; j++) {
      const reach = corners.map((q) => at(j, k + lift, q)[0]);
      if (Math.min(...reach) > hi - 1e-6 || Math.max(...reach) < lo + 1e-6) continue;
      out.push((q) => {
        const L = at(j, k + lift, q);
        if (L[0] > hi + e || L[0] < lo - e) return null;
        const r = Math.exp(Math.min(L[0], hi));
        const w = [r * Math.cos(L[1] + Math.PI / 2), r * Math.sin(L[1] + Math.PI / 2)];
        if (type !== 'whirl') return put([w[0] * R, w[1] * R]);
        // To midtpunkter: det ene i 0 og det andre uendelig langt borte, flyttet inn på arket
        const den = [w[0] + 1, w[1]];
        if (Math.hypot(...den) < 0.02) return null;
        const t = div([w[0] - 1, w[1]], den);
        return put([-t[1] * R * 0.62, t[0] * R * 0.62]);
      });
      if (out.length >= 600) return { copies: out };
    }
    return { copies: out };
  }

  let f;
  let fit = true;
  if (type === 'disk') {
    const h = a.h / a.w;
    const m = boxToDisk(h);
    f = (z) => m([z[0] / a.w, z[1] / a.w]);
    return { copies: [(q) => { const w = f(centred(q)); return put([w[0] * R, w[1] * R]); }] };
  }
  if (type === 'fan') {
    // Midten av underkanten holdes fast, og vinkelen rundt den ganges opp eller ned
    const power = (g.bendFanDeg ?? 300) / 180;
    f = (z) => { const [x, y] = [z[0] / half, (z[1] + a.h / 2) / half]; const r = Math.hypot(x, y); if (r < hole) return null; const t = (Math.atan2(y, x) - Math.PI / 2) * power + Math.PI / 2; const s = r ** power; return [s * Math.cos(t), s * Math.sin(t)]; };
  } else if (type === 'flow') {
    const r = Math.max(0.02, (g.bendHolePct ?? 25) / 100) * half;
    f = (z) => { const u = sqrt([z[0] - 2 * r, z[1]]); const v = sqrt([z[0] + 2 * r, z[1]]); const s = mul(u, v); return [(z[0] + s[0]) / 2, (z[1] + s[1]) / 2]; };
    const edge = half - (r * r) / half;
    const k = (Math.min(b.w, b.h) / 2 / edge) * size;
    return { copies: [(q) => { const w = f(centred(q)); return put([w[0] * k, w[1] * k]); }] };
  } else if (type === 'lens') {
    const D = Math.hypot(a.w, a.h) / 2;
    let c = [(g.bendXPct ?? 40) / 100, (g.bendYPct ?? 0) / 100];
    const n = Math.hypot(...c);
    if (n > 0.92) c = c.map((v) => (v * 0.92) / n);
    f = (z) => { const u = [z[0] / D, z[1] / D]; return div([u[0] + c[0], u[1] + c[1]], [1 + c[0] * u[0] + c[1] * u[1], c[0] * u[1] - c[1] * u[0]]); };
  } else if (type === 'inside') {
    fit = false;
    const k = half * half * 0.42;
    f = (z) => { const r2 = z[0] * z[0] + z[1] * z[1]; return r2 < (half * 0.02) ** 2 ? null : [(z[0] * k) / r2, (-z[1] * k) / r2]; };
    const s = (Math.min(b.w, b.h) / 2 / half) * size;
    return { copies: [(q) => { const w = f(centred(q)); return w && put([w[0] * s, w[1] * s]); }] };
  } else {
    // sin z: vannrette linjer blir ellipser og loddrette blir hyperbler med samme brennpunkter
    const k = Math.PI / a.w;
    f = (z) => { const [x, y] = [z[0] * k, z[1] * k]; return [Math.sin(x) * Math.cosh(y), Math.cos(x) * Math.sinh(y)]; };
  }
  // Fyll arket: mål hvor langt kanten av tegningen når
  let k = 1;
  let mid = [0, 0];
  if (fit) {
    const N = 160;
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < N; i++) for (const q of [[a.x + (a.w * i) / N, a.y], [a.x + a.w, a.y + (a.h * i) / N], [a.x + a.w - (a.w * i) / N, a.y + a.h], [a.x, a.y + a.h - (a.h * i) / N]]) {
      const w = f(centred(q));
      if (!w) continue;
      const t = mul(w, [spin[0], -spin[1]]);
      x0 = Math.min(x0, t[0]); x1 = Math.max(x1, t[0]); y0 = Math.min(y0, t[1]); y1 = Math.max(y1, t[1]);
    }
    k = Math.min(b.w / (x1 - x0), b.h / (y1 - y0)) * size;
    mid = [(x0 + x1) / 2, (y0 + y1) / 2];
  }
  return { copies: [(q) => { const w = f(centred(q)); if (!w) return null; const t = mul(w, [spin[0], -spin[1]]); return [cx + (t[0] - mid[0]) * k, cy - (t[1] - mid[1]) * k]; }] };
}

/** Bøyer én strek. Den deles der den svinger, og brytes der den går utenfor eller hopper. */
export function bendLine(pl, f, { tol = 0.03, longest = 8, window: b = null } = {}) {
  const out = [];
  let run = [];
  const flush = () => { if (run.length > 1) out.push(run); run = []; };
  const add = (w) => { const l = run[run.length - 1]; if (!l || Math.hypot(w[0] - l[0], w[1] - l[1]) > 1e-6) run.push(w); };
  const off = (u, v) => b && ((u[0] < b.x && v[0] < b.x) || (u[0] > b.x + b.w && v[0] > b.x + b.w) || (u[1] < b.y && v[1] < b.y) || (u[1] > b.y + b.h && v[1] > b.y + b.h));
  const half = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const go = (p, fp, q, fq, depth) => {
    if (!fp && !fq) { flush(); return; }
    const m = half(p, q);
    if (!fp || !fq) {
      if (depth > 16) { flush(); if (fq) add(fq); return; }
      const fm = f(m);
      go(p, fp, m, fm, depth + 1);
      go(m, fm, q, fq, depth + 1);
      return;
    }
    const d = Math.hypot(fq[0] - fp[0], fq[1] - fp[1]);
    if (d < 0.05) { add(fq); return; }
    const fm = f(m);
    const bent = !fm || Math.hypot(fm[0] - (fp[0] + fq[0]) / 2, fm[1] - (fp[1] + fq[1]) / 2) > tol;
    if (!bent && (depth > 0 || d < 2)) { add(fq); return; }
    if (depth > 14) { if (d > 0.5) flush(); add(fq); return; }
    // Langt utenfor arket trengs ikke detaljene
    if (depth > 5 && off(fp, fq) && fm && off(fm, fp)) { add(fq); return; }
    go(p, fp, m, fm, depth + 1);
    go(m, fm, q, fq, depth + 1);
  };
  for (let i = 0; i + 1 < pl.length; i++) {
    const [p, q] = [pl[i], pl[i + 1]];
    const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / longest));
    let from = p;
    let ff = f(p);
    if (i === 0 && ff) add(ff);
    for (let k = 1; k <= n; k++) {
      const to = k === n ? q : [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n];
      const ft = f(to);
      go(from, ff, to, ft, 0);
      from = to;
      ff = ft;
    }
  }
  flush();
  return out;
}

/** Så liten at pennen bare setter en prikk. */
const isSpeck = (pl) => { let sum = 0; for (let i = 1; i < pl.length; i++) if ((sum += Math.hypot(pl[i][0] - pl[i - 1][0], pl[i][1] - pl[i - 1][1])) > 0.25) return false; return true; };

/** Mønstre med hele ruter fyller ikke alltid feltet helt ut. Da brukes mønsterets egen kant, så skjøtene møtes. */
function drawnArea(layers, a) {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const l of layers) for (const pl of l.polylines) for (const [x, y] of pl) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const wide = x1 - x0 > a.w * 0.85;
  const tall = y1 - y0 > a.h * 0.85;
  return { x: wide ? x0 : a.x, w: wide ? x1 - x0 : a.w, y: tall ? y0 : a.y, h: tall ? y1 - y0 : a.h };
}

/** Bøyer alle lagene. a: feltet tegningen ligger i (en flis eller hele arket). b: feltet den skal fylle. */
export function applyBend(layers, g, a, b) {
  if (!bendOn(g)) return layers;
  if (g.bendMirror !== false && BEND_REPEATS.includes(g.bendType)) a = drawnArea(layers, a);
  const { copies } = bendMaps(g, a, b);
  const longest = Math.max(a.w, a.h) / 24;
  return layers.map((l) => {
    const polylines = [];
    for (const f of copies) for (const pl of l.polylines) for (const q of bendLine(pl, f, { longest, window: b })) if (!isSpeck(q)) polylines.push(q);
    return { ...l, polylines };
  });
}
