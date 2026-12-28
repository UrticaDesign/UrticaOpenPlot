// core/lattice.js
// Gitter, blyglass og steinrammer i vinduer, som brede strøk ({ pts, r }, se core/strokeForm.js) i en ramme. Formene
// følger beskrivelser av teknikkene, og ingen bestemte vinduer eller porter er tegnet av. DOM-fri.

const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const line = (r, ...pts) => ({ r, pts });
/** En rett eller buet linje med mange punkter, så den kan bøyes senere. */
const fine = (r, a, b, step = 3) => {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
  return { r, pts: Array.from({ length: n + 1 }, (_, i) => [mix(a[0], b[0], i / n), mix(a[1], b[1], i / n)]) };
};
const arc = (r, x, y, R, a0, a1, ry = R) => {
  const n = Math.max(5, Math.ceil((Math.abs(a1 - a0) * R) / 2.2));
  return { r, pts: Array.from({ length: n + 1 }, (_, i) => { const a = mix(a0, a1, i / n); return [x + Math.cos(a) * R, y + Math.sin(a) * ry]; }) };
};
const ring = (r, x, y, R) => {
  const s = arc(r, x, y, R, 0, TAU);
  s.pts[s.pts.length - 1] = s.pts[0].slice();
  return s;
};
const rect = (r, x, y, w, h) => [fine(r, [x, y], [x + w, y]), fine(r, [x + w, y], [x + w, y + h]), fine(r, [x + w, y + h], [x, y + h]), fine(r, [x, y + h], [x, y])];
/** En krøll som ruller seg inn: starter i (x, y) i retningen a. way: 1 eller −1. Blir tynnere mot enden. */
function curl(r, x, y, a, size, way, turns = 1.35) {
  const pts = [[x, y]];
  const n = 46;
  const total = turns * TAU;
  // Krumningen øker innover, så det blir en spiral
  const step = (size * 4.4) / n;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    a += (way * total * (0.35 + 1.3 * t)) / n;
    const l = step * (1.25 - 1.05 * t);
    x += Math.cos(a) * l;
    y += Math.sin(a) * l;
    pts.push([x, y]);
  }
  const end = pts.at(-1);
  return [{ r: [r, r * 0.9, r * 0.75], pts }, { r: r * 1.35, pts: [end] }];
}
/** Strekker strøkene til å fylle en ramme. Bredden på stengene endres ikke. */
function fit(list, x, y, w, h) {
  const all = list.flatMap((s) => s.pts);
  const [u0, u1, v0, v1] = [Math.min(...all.map((q) => q[0])), Math.max(...all.map((q) => q[0])), Math.min(...all.map((q) => q[1])), Math.max(...all.map((q) => q[1]))];
  return list.map((s) => ({ ...s, pts: s.pts.map(([u, v]) => [x + ((u - u0) / (u1 - u0) - 0.5) * w, y + ((v - v0) / (v1 - v0) - 0.5) * h]) }));
}
/** En S- eller C-form som står opp, med krøller i begge ender, i en ramme med midten i (x, y). way: hvilken vei den vender. */
function scroll(r, x, y, w, h, kind, way = 1) {
  const list = [...curl(r, 0, 0, -Math.PI / 2, 10, 1, 1.5), ...curl(r, 0, 0, Math.PI / 2, 10, kind === 'C' ? -1 : 1, 1.5)];
  return fit(list, 0, 0, w, h).map((s) => ({ ...s, pts: s.pts.map(([u, v]) => [x + way * u, y + v]) }));
}
const spear = (r, x, y, h) => [line([r * 0.9, r * 1.9, r * 0.25], [x, y], [x, y - h * 0.45], [x, y - h]), line(r * 1.25, [x - r * 1.3, y], [x + r * 1.3, y])];

/** Antall like deler som er nærmest ønsket størrelse. */
const parts = (l, size, least = 1) => Math.max(least, Math.round(l / size));

export const LATTICES = {
  /** Port i smijern: to fløyer med stenger, krøller og spyd */
  gate(b, { r, size, v }) {
    const out = [];
    const top = b.y + b.h * 0.2;
    const n = 2 * Math.max(2, Math.round(b.w / size / 2));
    const s = b.w / n;
    const rise = (x) => top - b.h * 0.12 * Math.sin(((x - b.x) / b.w) * Math.PI);
    const rail = (y) => out.push(fine(r * 1.15, [b.x, y], [b.x + b.w, y]));
    const [low, mid, high] = [b.y + b.h - r * 1.2, b.y + b.h * 0.72, b.y + b.h * 0.4];
    for (const y of [low, mid, high]) rail(y);
    out.push({ r: r * 1.15, pts: Array.from({ length: 41 }, (_, i) => [b.x + (b.w * i) / 40, rise(b.x + (b.w * i) / 40)]) });
    for (let i = 0; i <= n; i++) {
      const x = b.x + i * s;
      const post = i === 0 || i === n || i === n / 2;
      const y = rise(x);
      out.push(fine(post ? r * 1.4 : r * 0.9, [x, low], [x, y]));
      out.push(...spear(post ? r * 1.2 : r, x, y, b.h * (post ? 0.075 : 0.055)));
    }
    for (let i = 0; i < n; i++) {
      const x = b.x + (i + 0.5) * s;
      const way = i % 2 ? 1 : -1;
      const w = s - 4.2 * r;
      // Nederst S-krøller, i midten en ring mellom to C-former, og øverst C-former under buen
      const tall = low - mid - 4 * r;
      const rows = parts(tall, w * 2);
      for (let k = 0; k < rows; k++) out.push(...scroll(r * 0.75, x, mid + 2 * r + ((k + 0.5) * tall) / rows, w, tall / rows - r * 0.6, 'S', k % 2 ? -way : way));
      const c = (high + mid) / 2;
      const R = Math.min(s * 0.5 - r * 0.4, (mid - high) * 0.2);
      out.push(ring(r * 0.8, x, c, R));
      const room = (mid - high) / 2 - R - 2 * r;
      for (const q of [-1, 1]) out.push(...scroll(r * 0.7, x, c + q * (R + r * 0.8 + room / 2), w, room, 'S', way * q));
      const t = Math.max(rise(x - s * 0.4), rise(x + s * 0.4));
      out.push(...scroll(r * 0.75, x, (t + high) / 2 + r * 0.6, w * v(1, 0.03), high - t - 5 * r, 'C', way));
    }
    return out;
  },
  /** Gjerde eller balkong: krøller som speiler hverandre */
  fence(b, { r, size }) {
    const [n, rows] = [parts(b.w, size * 1.5, 2), parts(b.h, size * 1.9)];
    const [w, h] = [b.w / n, b.h / rows];
    const out = rect(r * 1.2, b.x, b.y, b.w, b.h);
    for (let j = 0; j < rows; j++) {
      if (j) out.push(fine(r, [b.x, b.y + j * h], [b.x + b.w, b.y + j * h]));
      for (let i = 0; i < n; i++) {
        const [x, y] = [b.x + (i + 0.5) * w, b.y + (j + 0.5) * h];
        if (i) out.push(fine(r, [x - w / 2, y - h / 2], [x - w / 2, y + h / 2]));
        const R = Math.min(w, h) * 0.13;
        // Fire krøller ut fra midten: et hjerte opp og et ned
        const heart = (q) => fit([-1, 1].flatMap((d) => curl(r * 0.85, 0, 0, -Math.PI / 2 + d * 0.95, 10, d, 1.3)).map((o) => ({ ...o, pts: o.pts.map(([u, t]) => [u, t * q]) })), x, y + q * -1 * (R + (h / 2 - R) / 2), w - 5 * r, h / 2 - R - 2.4 * r);
        out.push(...heart(1), ...heart(-1), ring(r, x, y, R));
        for (const q of [-1, 1]) out.push(fine(r * 0.8, [x + q * R, y], [x + (q * w) / 2, y]));
      }
    }
    return out;
  },
  /** Blyglass med skrå ruter og en bord rundt */
  diamond(b, { r, size }) {
    const out = [...rect(r * 1.5, b.x, b.y, b.w, b.h)];
    const m = Math.min(size * 0.6, b.w * 0.12, b.h * 0.12);
    const c = { x: b.x + m, y: b.y + m, w: b.w - 2 * m, h: b.h - 2 * m };
    out.push(...rect(r, c.x, c.y, c.w, c.h));
    for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) out.push(fine(r, [c.x + x * c.w, b.y + y * (b.h - m)], [c.x + x * c.w, b.y + y * (b.h - m) + m]), fine(r, [b.x + x * (b.w - m), c.y + y * c.h], [b.x + x * (b.w - m) + m, c.y + y * c.h]));
    const [nx, ny] = [parts(c.w, size), parts(c.h, size * 1.35)];
    for (let i = 1; i < nx; i += 1) for (const y of [b.y, b.y + b.h - m]) out.push(fine(r * 0.8, [c.x + (i * c.w) / nx, y], [c.x + (i * c.w) / nx, y + m]));
    for (let j = 1; j < ny; j++) for (const x of [b.x, b.x + b.w - m]) out.push(fine(r * 0.8, [x, c.y + (j * c.h) / ny], [x + m, c.y + (j * c.h) / ny]));
    const [w, h] = [c.w / nx, c.h / ny];
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const [x, y] = [c.x + i * w, c.y + j * h];
      out.push(fine(r, [x + w / 2, y], [x + w, y + h / 2]), fine(r, [x + w, y + h / 2], [x + w / 2, y + h]), fine(r, [x + w / 2, y + h], [x, y + h / 2]), fine(r, [x, y + h / 2], [x + w / 2, y]));
    }
    return out;
  },
  /** Blyglass med blomster på stilker */
  flower(b, { r, size, v }) {
    const out = [...rect(r * 1.5, b.x, b.y, b.w, b.h)];
    const m = Math.min(b.w, b.h) * 0.075;
    const c = { x: b.x + m, y: b.y + m, w: b.w - 2 * m, h: b.h - 2 * m };
    out.push(...rect(r, c.x, c.y, c.w, c.h));
    for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) out.push(fine(r, [b.x + x * b.w, b.y + y * b.h], [c.x + x * c.w, c.y + y * c.h]));
    const n = parts(c.w, size * 3.2);
    const w = c.w / n;
    for (let i = 0; i < n; i++) {
      const x = c.x + (i + 0.5) * w;
      const y = c.y + c.h * (n > 1 && i % 2 ? 0.42 : 0.3) * v(1, 0.05);
      const k = Math.min(w * 0.44, c.h * 0.2);
      const both = (f) => [-1, 1].flatMap(f);
      const P = (s, u, q) => [x + s * u * k, y + q * k];
      const end = c.y + c.h;
      // Kronbladene i en tulipan
      out.push(...both((s) => [
        line(r, P(s, 0, 0.9), P(s, 0.55, 0.62), P(s, 0.78, 0), P(s, 0.62, -0.62), P(s, 0.72, -1.05)),
        line(r, P(s, 0.72, -1.05), P(s, 0.42, -0.72), P(s, 0.2, -0.2), P(s, 0, 0.35)),
        line(r, P(s, 0.33, -0.55), P(s, 0.2, -0.95), P(s, 0, -1.25)),
        // Blyet går videre ut til kanten, for glass kan ikke skjæres med hull i
        line(r, P(s, 0.72, -1.05), [x + s * w * 0.42, y - k * 1.5], [x + s * w * 0.5, y - k * 1.6]),
        line(r, P(s, 0.76, 0.1), [x + s * w * 0.44, y + k * 0.2], [x + s * w * 0.5, y + k * 0.16]),
      ]), fine(r, P(1, 0, 0.35), P(1, 0, 0.9)), fine(r, P(1, 0, -1.25), [x, c.y]));
      const stem = k * 0.07 + r;
      out.push(fine(r, [x - stem, y + k * 0.86], [x - stem, end]), fine(r, [x + stem, y + k * 0.86], [x + stem, end]));
      const h = end - y - k * 0.9;
      out.push(...both((s) => {
        const [t0, t1] = s > 0 ? [0.94, 0.16] : [0.8, 0.02];
        const Q = (u, t) => [x + s * (stem + u * (w * 0.5 - stem)), y + k * 0.9 + h * t];
        return [line(r, Q(0, t0), Q(0.42, mix(t0, t1, 0.4)), Q(0.56, mix(t0, t1, 0.75)), Q(0.82, t1)), line(r, Q(0, t0 - 0.24), Q(0.16, mix(t0, t1, 0.6)), Q(0.38, mix(t0, t1, 0.88)), Q(0.82, t1)), line(r, Q(0.82, t1), Q(1, t1 - 0.03)), fine(r, Q(0.49, mix(t0, t1, 0.55)), Q(1, mix(t0, t1, 0.4)))];
      }));
      if (i) out.push(fine(r, [x - w / 2, c.y], [x - w / 2, end]));
    }
    return out;
  },
  /** Rosevindu i stein */
  rose(b, { r, size, v }) {
    const [x, y, R] = [b.x + b.w / 2, b.y + b.h / 2, Math.min(b.w, b.h) / 2 - r * 1.6];
    const n = Math.max(6, 2 * Math.round((Math.PI * R) / size / 1.6 / 2) + (v(0, 1) > 0.4 ? 2 : 0));
    const out = [ring(r * 1.6, x, y, R), ring(r * 1.1, x, y, R * 0.22)];
    const at = (a, d) => [x + Math.cos(a) * d, y + Math.sin(a) * d];
    const inner = R * 0.61;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU - Math.PI / 2;
      const half = Math.PI / n;
      // Eikene bærer spissbuer, og over hver av dem ligger en sirkel
      out.push(fine(r, at(a - half, R * 0.22), at(a - half, inner)));
      const rr = Math.min(R * 0.36, inner * half * 0.98);
      const top = inner + rr * 0.95;
      for (const s of [-1, 1]) out.push(line(r, at(a + s * half, inner), at(a + s * half * 0.82, inner + rr * 0.42), at(a + s * half * 0.45, inner + rr * 0.76), at(a, top)));
      const room = R - inner;
      const c = Math.min(room * 0.31, R * half * 0.62);
      const [cx, cy] = at(a + half, R - c - r * 0.6);
      out.push(ring(r * 0.9, cx, cy, c));
      if (c > r * 5) for (let k = 0; k < 4; k++) { const q = a + half + (k * TAU) / 4 + Math.PI / 4; out.push(line([r * 0.7, r * 0.35], [cx + Math.cos(q) * c, cy + Math.sin(q) * c], [cx + Math.cos(q) * c * 0.5, cy + Math.sin(q) * c * 0.5])); }
      out.push(fine(r * 0.8, at(a, top), at(a, R)));
      // Trekløver i toppen av hvert felt
      for (const s of [-1, 1]) if (rr > r * 6) out.push(line([r * 0.7, r * 0.35], at(a + s * half, inner * 0.99), at(a + s * half * 0.38, inner * 0.93)));
      const p = R * 0.22;
      out.push(arc(r * 0.6, ...at(a, p * 0.62), p * Math.min(0.34, half * 0.8), 0, TAU));
    }
    return out;
  },
  /** Spissbuet kirkevindu med stein mellom glassene */
  gothic(b, { r, size }) {
    const w = Math.min(b.w, b.h * 0.62) - r * 3;
    const [x0, x1] = [b.x + (b.w - w) / 2, b.x + (b.w + w) / 2];
    const end = b.y + b.h - r * 1.5;
    const out = [];
    /** Spissbue over [l, h]: to sirkelbuer med sentrum i motsatt side. */
    const arch = (q, l, h, y) => {
      const R = h - l;
      const top = (R * Math.sqrt(3)) / 2;
      out.push(arc(q, h, y, R, Math.PI, Math.PI + Math.PI / 3), arc(q, l, y, R, 0, -Math.PI / 3));
      return top;
    };
    const spring = b.y + r * 1.6 + (w * Math.sqrt(3)) / 2;
    const n = Math.max(2, Math.min(4, 2 * Math.round(w / size / 5)));
    out.push(fine(r * 1.6, [x0, end], [x0, spring]), fine(r * 1.6, [x1, end], [x1, spring]), fine(r * 1.6, [x0, end], [x1, end]));
    arch(r * 1.6, x0, x1, spring);
    const foil = (x, y, R, k, q) => {
      out.push(ring(q, x, y, R));
      for (let i = 0; i < k; i++) { const a = (i / k) * TAU - Math.PI / 2 + Math.PI / k; out.push(line([q * 0.9, q * 0.4], [x + Math.cos(a) * R, y + Math.sin(a) * R], [x + Math.cos(a) * R * 0.46, y + Math.sin(a) * R * 0.46])); }
    };
    const half = w / 2;
    foil((x0 + x1) / 2, spring - w * 0.42, w * 0.2, 6, r);
    for (let i = 0; i < 2; i++) {
      const l = x0 + i * half;
      const y = spring + w * 0.06;
      if (i) out.push(fine(r * 1.15, [l, end], [l, y]));
      arch(r * 1.1, l, l + half, y);
      if (n === 4) {
        foil(l + half / 2, y - half * 0.4, half * 0.2, 4, r * 0.8);
        out.push(fine(r * 0.9, [l + half / 2, end], [l + half / 2, y + half * 0.1]));
        for (const k of [0, 1]) arch(r * 0.8, l + (k * half) / 2, l + ((k + 1) * half) / 2, y + half * 0.1);
      }
    }
    // Skrå blyruter nederst i hvert glass
    const lane = w / n;
    const from = spring + w * 0.06 + (n === 4 ? half * 0.1 : 0) + lane * 0.1;
    const rows = parts(end - from, size * 1.1);
    const h = (end - from) / rows;
    const across = parts(lane, size);
    const s = lane / across;
    for (let i = 0; i < n * across; i++) for (let j = 0; j < rows; j++) {
      const [x, y] = [x0 + i * s, from + j * h];
      out.push(fine(r * 0.45, [x, y], [x + s, y + h]), fine(r * 0.45, [x + s, y], [x, y + h]));
      if (!j) out.push(fine(r * 0.6, [x, y], [x + s, y]));
    }
    return out;
  },
  /** Stjernegitter: linjene møtes midt på kantene av kvadrater og danner åttekantede stjerner */
  star(b, { r, size, v }) {
    const [nx, ny] = [parts(b.w, size * 2), parts(b.h, size * 2)];
    const s = Math.min(b.w / nx, b.h / ny);
    const c = { x: b.x + (b.w - nx * s) / 2, y: b.y + (b.h - ny * s) / 2, w: nx * s, h: ny * s };
    const out = rect(r * 1.4, c.x, c.y, c.w, c.h);
    // Hvor dypt innsnittene i stjernen går. Den vanlige stjernen er to kvadrater oppå hverandre.
    const deep = 0.383 * v(1, 0.1);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const [x, y] = [c.x + (i + 0.5) * s, c.y + (j + 0.5) * s];
      const P = (a, d) => [x + Math.cos((a * Math.PI) / 8) * d * s, y + Math.sin((a * Math.PI) / 8) * d * s];
      for (let e = 0; e < 16; e++) out.push(fine(r, P(e, e % 2 ? deep : 0.5), P(e + 1, e % 2 ? 0.5 : deep)));
      // Armene går fra de skrå spissene ut til hjørnet, der fire stjerner møtes
      for (const e of [2, 6, 10, 14]) out.push(fine(r, P(e, 0.5), P(e, Math.SQRT1_2)));
      // En liten stjerne i midten holdes av åtte stenger
      if (s > 26 * r) for (let e = 0; e < 16; e++) {
        out.push(fine(r * 0.7, P(e, e % 2 ? 0.13 : 0.2), P(e + 1, e % 2 ? 0.2 : 0.13)));
        if (e % 2) out.push(fine(r * 0.7, P(e, 0.13), P(e, deep)));
      }
    }
    return out;
  },
  /** Blondeduk: ringer med buer, blader og løkker utover */
  lace(b, { r, size, v }) {
    const [x, y, R] = [b.x + b.w / 2, b.y + b.h / 2, Math.min(b.w, b.h) / 2 - r * 2];
    const at = (a, d) => [x + Math.cos(a) * d, y + Math.sin(a) * d];
    const q = r * 0.75;
    const out = [ring(q, x, y, R * 0.07)];
    const n = Math.max(8, 4 * Math.round((TAU * R) / size / 4 / 1.1));
    const petals = n / 2;
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * TAU;
      const w = Math.PI / petals;
      out.push(line(q, at(a, R * 0.07), at(a - w * 0.85, R * 0.24), at(a, R * 0.36), at(a + w * 0.85, R * 0.24), at(a, R * 0.07)));
      out.push(fine(q * 0.8, at(a, R * 0.36), at(a, R * 0.41)));
    }
    out.push(ring(q, x, y, R * 0.41), ring(q, x, y, R * 0.47));
    for (let i = 0; i < n; i++) out.push(fine(q * 0.8, at((i / n) * TAU, R * 0.41), at((i / n) * TAU, R * 0.47)));
    // Buer oppå hverandre, forskjøvet en halv for hver rad
    const rows = 3;
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
      const [d0, d1] = [R * (0.47 + j * 0.095), R * (0.47 + (j + 1) * 0.095)];
      const a = ((i + (j % 2) / 2) / n) * TAU;
      const w = Math.PI / n;
      out.push(line(q * 0.85, at(a - w, d0), at(a - w * 0.6, mix(d0, d1, 0.8)), at(a, d1), at(a + w * 0.6, mix(d0, d1, 0.8)), at(a + w, d0)));
    }
    const edge = R * 0.755;
    out.push(ring(q, x, y, edge));
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * TAU;
      const w = Math.PI / n;
      const top = R * v(0.985, 0.006);
      out.push(line(q, at(a - w, edge), at(a - w * 0.95, mix(edge, top, 0.6)), at(a, top), at(a + w * 0.95, mix(edge, top, 0.6)), at(a + w, edge)));
      out.push(ring(q * 0.8, ...at(a, mix(edge, top, 0.45)), Math.min((R * w) / 2.6, (top - edge) * 0.24)));
      for (const s of [-0.62, 0, 0.62]) out.push(ring(q * 0.6, ...at(a + s * w, mix(edge, top, 1.02 - Math.abs(s) * 0.28) + r * 1.1), r * 1.3));
    }
    return out;
  },
};
