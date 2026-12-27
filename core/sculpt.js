// core/sculpt.js
// Figurer modellert av myke klumper som smelter sammen, som i leire: hver figur er en liste med enkle former i rommet.
// Figuren sees rett forfra, og blir et rutenett med høyder, så den kan skyggelegges (core/engrave.js). DOM-fri.
//
// x går mot høyre, y nedover og z mot den som ser. En form er { d(x, y, z): avstand, box: [x, y, r], k: hvor mykt den går i ett med resten,
// cut: skjæres bort, part: navn på delen }.

import { gaussianBlur } from './imageFilters.js';
import { stitch } from './marchingSquares.js';
import { chaikin, simplify } from './polyline.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** En kule som kan strekkes og dreies (turn: om z, lean: om x). */
export function blob([cx, cy, cz], r, { turn = 0, lean = 0, yaw = 0, ...o } = {}) {
  const [a, b, c] = typeof r === 'number' ? [r, r, r] : r;
  const [ct, st, cl, sl, cw, sw] = [Math.cos(turn), Math.sin(turn), Math.cos(lean), Math.sin(lean), Math.cos(yaw), Math.sin(yaw)];
  return { k: 0.05, ...o, box: [cx, cy, Math.max(a, b, c)], d(x, y, z) {
    x -= cx;
    y -= cy;
    z -= cz;
    [x, z] = [x * cw - z * sw, x * sw + z * cw];
    [x, y] = [x * ct + y * st, -x * st + y * ct];
    [y, z] = [y * cl + z * sl, -y * sl + z * cl];
    const k0 = Math.sqrt((x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2);
    const k1 = Math.sqrt((x / (a * a)) ** 2 + (y / (b * b)) ** 2 + (z / (c * c)) ** 2);
    return k1 < 1e-9 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / k1;
  } };
}

/** Myk linje gjennom punktene, i så mange tall hvert punkt har. */
export function soft(pts, per = 6) {
  if (pts.length < 3) return pts;
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    for (let k = 0; k < per; k++) {
      const t = k / per;
      out.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
    }
  }
  out.push(pts.at(-1));
  return out;
}

/** Et rør som smalner av, gjennom punktene [x, y, z, r]. flat: flatere i dybden (1 = rundt). */
export function limb(pts, { flat = 1, pairs = false, ...o } = {}) {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y, , r] of pts) [x0, y0, x1, y1] = [Math.min(x0, x - r), Math.min(y0, y - r), Math.max(x1, x + r), Math.max(y1, y + r)];
  /** Bare den delen av et langt rør som er nær et sted på arket. */
  const near = (x, y, m) => {
    const some = [];
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]];
      const r = Math.max(a[3], b[3]) + m + Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
      if (Math.hypot((a[0] + b[0]) / 2 - x, (a[1] + b[1]) / 2 - y) < r) some.push(a, b);
    }
    return some.length ? limb(some, { flat, pairs: true, ...o }) : null;
  };
  // remap: det samme røret med punktene flyttet, så det kan dreies og skaleres uten å miste farten
  const remap = (to, more = {}) => limb(pts.map(to), { flat, pairs, ...o, ...more });
  return { k: 0.05, ...o, ...(pts.length > 6 && { near }), ...(flat === 1 && { remap }), box: [(x0 + x1) / 2, (y0 + y1) / 2, Math.hypot(x1 - x0, y1 - y0) / 2], d(x, y, z) {
    let best = Infinity;
    for (let i = 1; i < pts.length; i += pairs ? 2 : 1) {
      const [a, b] = [pts[i - 1], pts[i]];
      const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const l2 = dx * dx + dy * dy + dz * dz || 1e-9;
      const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / l2, 0, 1);
      const v = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, (z - a[2] - dz * t) / flat) - (a[3] + (b[3] - a[3]) * t);
      if (v < best) best = v;
    }
    return best * Math.min(1, flat);
  } };
}

/** Noe dreid rundt en loddrett akse: profile er [[radius, y], …] ovenfra og ned. wave(vinkel, y): riller eller mønster (del av radien). flat: flatere i dybden. sharp: rette kanter. */
export function turned([cx, cz], line, { wave = null, flat = 1, sharp = false, ...o } = {}) {
  const profile = sharp ? line : soft(line, 4);
  const [top, end] = [profile[0][1], profile.at(-1)[1]];
  const wide = Math.max(...profile.map((q) => q[0]));
  const at = (y) => {
    if (y <= top) return profile[0][0];
    for (let i = 1; i < profile.length; i++) if (y <= profile[i][1]) {
      const [[a, u], [b, v]] = [profile[i - 1], profile[i]];
      return a + ((b - a) * (y - u)) / (v - u || 1e-9);
    }
    return profile.at(-1)[0];
  };
  return { k: 0.02, ...o, box: [cx, (top + end) / 2, Math.hypot(wide, (end - top) / 2)], d(x, y, z) {
    const [u, v] = [x - cx, (z - cz) / flat];
    const r = Math.hypot(u, v);
    const side = (r - at(y) * (1 + (wave ? wave(Math.atan2(u, v), y) : 0))) * 0.55 * Math.min(1, flat);
    return Math.max(side, top - y, y - end);
  } };
}

/** En kloss med runde kanter. size: halve bredden, høyden og dybden. */
export const slab = ([cx, cy, cz], [a, b, c], { round = 0.02, ...o } = {}) => ({ k: 0.02, ...o, box: [cx, cy, Math.hypot(a, b)], d(x, y, z) {
  const [u, v, w] = [Math.abs(x - cx) - a + round, Math.abs(y - cy) - b + round, Math.abs(z - cz) - c + round];
  return Math.hypot(Math.max(u, 0), Math.max(v, 0), Math.max(w, 0)) + Math.min(Math.max(u, v, w), 0) - round;
} });

/** Dreier en gruppe former om en loddrett akse gjennom (cx, cz), og flytter den. */
export const spin = (list, a, [cx, cz] = [0, 0], [mx, my, mz] = [0, 0, 0]) => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return list.map(({ near, remap, ...q }) => {
    // Et rundt rør dreies ved å flytte punktene i det
    if (remap) return remap(([x, y, z, r]) => [cx + (x - cx) * c + (z - cz) * s + mx, y + my, cz - (x - cx) * s + (z - cz) * c + mz, r]);
    return { ...q, box: [cx + (q.box[0] - cx) * c + mx, q.box[1] + my, q.box[2] + (Math.abs(s) + Math.abs(1 - Math.abs(c))) * 0.6], d(x, y, z) {
      const [u, v] = [x - mx - cx, z - mz - cz];
      return q.d(cx + u * c - v * s, y - my, cz + u * s + v * c);
    } };
  });
};

/**
 * Ser på figuren rett forfra.
 * @param {Array} forms  formene, i rekkefølge
 * @param {object} o
 *   box: { x, y, w, h } i figurens mål. cell: rutestørrelsen. depth: [bakerst, forrest]
 *   warp(x, y, z) → [x, y, z]: bøyer rommet. skin(x, y, z, part) → tall: løfter overflaten litt (hår, folder, slitasje)
 * @returns {{cols, rows, cell, x0, y0, z: Float32Array, part: Int16Array, parts: string[]}} NaN der det ikke er noe
 */
export function sculpt(forms, { box, cell, depth = [-1.2, 1.2], warp = null, skin = null, steps = 44 }) {
  const [cols, rows] = [Math.ceil(box.w / cell) + 2, Math.ceil(box.h / cell) + 2];
  const [x0, y0] = [box.x - cell, box.y - cell];
  const z = new Float32Array(cols * rows).fill(NaN);
  const part = new Int16Array(cols * rows).fill(-1);
  // En form kan dele seg i flere deler etter stedet (pick), som rillene i en søyle. Da står navnene i f.parts
  const parts = [...new Set(forms.flatMap((f) => [f.part ?? '', ...(f.parts ?? [])]))];
  const partOf = forms.map((f) => parts.indexOf(f.part ?? ''));
  const TILE = 12;
  const slack = warp ? 0.35 : 0;
  const here = [];
  let own = 0;
  let at = [0, 0, 0];
  const near = (list, x, y, q) => {
    if (warp) [x, y, q] = warp(x, y, q);
    at = [x, y, q];
    let v = 1e3;
    let least = 1e3;
    for (const i of list) {
      const f = here[i];
      // Formen ligger innenfor en sylinder rundt box, så den kan hoppes over når den er for langt unna til å telle
      const [bx, by, br] = forms[i].box;
      const reach = br + (f.cut ? f.k - v : v + f.k);
      if (reach < 0 || (x - bx) ** 2 + (y - by) ** 2 > reach * reach) continue;
      const d = f.d(x, y, q);
      if (f.cut) {
        const h = Math.max(f.k - Math.abs(v + d), 0) / f.k;
        v = Math.max(v, -d) + h * h * f.k * 0.25;
        continue;
      }
      if (d < least) {
        least = d;
        own = i;
      }
      const h = Math.max(f.k - Math.abs(v - d), 0) / f.k;
      v = Math.min(v, d) - h * h * f.k * 0.25;
    }
    return skin ? v - skin(x, y, q, parts[partOf[own]]) : v;
  };
  for (let tj = 0; tj < rows; tj += TILE) for (let ti = 0; ti < cols; ti += TILE) {
    // Bare formene som kan sees i denne ruten, regnes ut
    const [mx, my, mr] = [x0 + (ti + TILE / 2) * cell, y0 + (tj + TILE / 2) * cell, TILE * cell * 0.75 + slack];
    const list = [];
    forms.forEach((f, i) => {
      if (Math.hypot(f.box[0] - mx, f.box[1] - my) >= f.box[2] + mr + f.k + 0.03) return;
      here[i] = f.near ? f.near(mx, my, mr + f.k + 0.03) : f;
      if (here[i]) list.push(i);
    });
    if (!list.some((i) => !forms[i].cut)) continue;
    for (let j = tj; j < Math.min(rows, tj + TILE); j++) for (let i = ti; i < Math.min(cols, ti + TILE); i++) {
      const [x, y] = [x0 + (i + 0.5) * cell, y0 + (j + 0.5) * cell];
      let q = depth[1];
      for (let s = 0; s < steps; s++) {
        const v = near(list, x, y, q);
        if (v < cell * 0.12) {
          z[j * cols + i] = q;
          part[j * cols + i] = forms[own].pick ? parts.indexOf(forms[own].pick(...at)) : partOf[own];
          break;
        }
        q -= Math.max(v * (warp ? 0.6 : 0.9), cell * 0.1);
        if (q < depth[0]) break;
      }
    }
  }
  // Små trinn fra utregningen jevnes ut, men kantene mellom delene beholdes
  for (let round = 0; round < 3; round++) {
    const was = z.slice();
    for (let o = cols + 1; o < z.length - cols - 1; o++) {
      let [sum, n] = [was[o] * 2, 2];
      for (const d of [-1, 1, -cols, cols]) if (Math.abs(was[o + d] - was[o]) < cell * 2.5) {
        sum += was[o + d];
        n++;
      }
      z[o] = sum / n;
    }
  }
  return { cols, rows, cell, x0, y0, z, part, parts };
}

/** Kantene i figuren: omrisset, og der én del ligger foran en annen (hoppet i dybden er større enn jump). marked: delene som alltid får kant rundt seg. I figurens mål. */
export function edges({ cols, rows, cell, x0, y0, z, part, parts }, { jump, marked = [], seams = [], fine = {}, least = 0.04 }) {
  const own = new Set(marked.map((name) => parts.indexOf(name)).filter((i) => i >= 0));
  // seams: par av deler som får en linje der de møtes, som mellom leppene
  const pairs = new Set(seams.flatMap(([a, b]) => [`${parts.indexOf(a)},${parts.indexOf(b)}`, `${parts.indexOf(b)},${parts.indexOf(a)}`]));
  // fine: deler der også små trinn tegnes, som kanten på en fjær. { navn: minste trinn }
  const step = parts.map((name) => fine[name] ?? jump);
  const outer = [];
  const inner = [];
  const put = (a, b, seg) => {
    const [u, v] = [z[a], z[b]];
    const [p, q] = [Number.isNaN(u), Number.isNaN(v)];
    if (p && q) return;
    if (p !== q) outer.push(seg);
    else if (part[a] !== part[b] && (own.has(part[a]) || own.has(part[b]) || pairs.has(`${part[a]},${part[b]}`))) inner.push(seg);
    else if (Math.abs(u - v) > (part[a] === part[b] ? step[part[a]] : jump)) inner.push(seg);
  };
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const o = j * cols + i;
    const [x, y] = [x0 + (i + 1) * cell, y0 + (j + 1) * cell];
    if (i + 1 < cols) put(o, o + 1, [[x, y - cell], [x, y]]);
    if (j + 1 < rows) put(o, o + cols, [[x - cell, y], [x, y]]);
  }
  const tidy = (segs, share) => stitch(segs, cell * 0.01).map((l) => smooth(l)).filter((l) => length(l) > least * share);
  // Trappetrinnene fra rutene jevnes ut
  function smooth(l) {
    const closed = l.length > 3 && Math.hypot(l[0][0] - l.at(-1)[0], l[0][1] - l.at(-1)[1]) < cell * 0.1;
    let pts = l;
    for (let k = 0; k < 4; k++) {
      const n = pts.length;
      pts = pts.map((q, i) => {
        if (!closed && (i === 0 || i === n - 1)) return q;
        const [a, b] = [pts[i ? i - 1 : n - 2], pts[i < n - 1 ? i + 1 : 1]];
        return [(a[0] + 2 * q[0] + b[0]) / 4, (a[1] + 2 * q[1] + b[1]) / 4];
      });
    }
    return simplify(chaikin(pts), cell * 0.08);
  }
  return { outer: tidy(outer, 1), inner: tidy(inner, 2) };
}

const length = (pl) => pl.reduce((m, q, i) => (i ? m + Math.hypot(q[0] - pl[i - 1][0], q[1] - pl[i - 1][1]) : 0), 0);

/** Figuren som et legeme på arket: { box, facing } som i core/shade.js. at: { x, y, k } der k er mm per enhet. */
export function bodyOf(g, { x, y, k }) {
  const { cols, rows, cell, x0, y0, z, part } = g;
  g.deep ??= hollows(g);
  const c = cell * k;
  const [ox, oy] = [x + x0 * k, y + y0 * k];
  const facing = (px, py) => {
    const [i, j] = [Math.floor((px - ox) / c), Math.floor((py - oy) / c)];
    if (i < 1 || j < 1 || i >= cols - 1 || j >= rows - 1) return null;
    const o = j * cols + i;
    if (Number.isNaN(z[o])) return null;
    // Hellingen måles på den siden der flaten henger sammen
    const slope = (d) => {
      const [a, b] = [z[o] - z[o - d], z[o + d] - z[o]];
      const [p, q] = [Number.isNaN(a) ? Infinity : Math.abs(a), Number.isNaN(b) ? Infinity : Math.abs(b)];
      if (p === Infinity && q === Infinity) return 0;
      return (p < q * 0.4 ? a : q < p * 0.4 ? b : (a + b) / 2) / cell;
    };
    const [u, v] = [slope(1), slope(cols)];
    const l = Math.hypot(u, v, 1);
    return { n: [-u / l, -v / l, 1 / l], z: z[o] * k, id: part[o], hollow: false, deep: g.deep[o] };
  };
  return { box: { x: ox, y: oy, w: cols * c, h: rows * c }, facing };
}

/** Hvor dypt hvert punkt ligger i forhold til flaten rundt (figurens mål). Fordypninger får mindre lys. */
function hollows({ cols, rows, cell, z }) {
  const on = Float32Array.from(z, (v) => (Number.isNaN(v) ? 0 : 1));
  const flat = z.map((v) => (Number.isNaN(v) ? 0 : v));
  const out = new Float32Array(z.length);
  for (const size of [0.014, 0.04]) {
    const [a, b] = [gaussianBlur(flat, cols, rows, size / cell), gaussianBlur(on, cols, rows, size / cell)];
    for (let o = 0; o < out.length; o++) if (on[o]) out[o] += Math.max(-0.02, Math.min(0.03, a[o] / b[o] - flat[o])) / (size * 22);
  }
  return out;
}
