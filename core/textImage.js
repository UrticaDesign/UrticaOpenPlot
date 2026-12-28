// core/textImage.js
// Leser tekst i et bilde som figurer, uten å kjenne igjen bokstavene: jevner ut lyset, skiller blekk fra papir, retter opp
// skjeve linjer, finner spalter, linjer og ord, og legger ordene på nytt i buer, ringer, spiraler og linjer.
// DOM-fri. Bildet blir i minnet og sendes ingen steder.

import { otsu } from './centerline.js';
import { gaussianBlur } from './imageFilters.js';
import { rankFilter } from './lineInk.js';

const TAU = Math.PI * 2;
const median = (list) => (list.length ? [...list].sort((a, b) => a - b)[list.length >> 1] : 0);

/** Bildet gjort mindre med et jevnt filter, høyst maxPx på den lengste siden. */
function reduce(lum, W, H, maxPx, softPx) {
  const k = Math.max(1, Math.max(W, H) / maxPx);
  const [w, h] = [Math.max(2, Math.round(W / k)), Math.max(2, Math.round(H / k))];
  const soft = gaussianBlur(lum, W, H, Math.max(0.35, k * 0.45, softPx));
  if (k === 1) return { k, w, h, tone: Float32Array.from(soft) };
  const tone = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) tone[j * w + i] = soft[Math.min(H - 1, Math.floor((j + 0.5) * k)) * W + Math.min(W - 1, Math.floor((i + 0.5) * k))];
  return { k, w, h, tone };
}

/** Papiret bak blekket: det lyseste i nærheten av hvert sted, jevnet ut. */
function paperOf(tone, w, h) {
  const r = Math.max(4, Math.round(Math.max(w, h) / 28));
  const calm = gaussianBlur(tone, w, h, 1.2);
  const closed = rankFilter(rankFilter(calm, w, h, r, true), w, h, r, false);
  return gaussianBlur(closed, w, h, r * 0.6);
}

/** Er teksten lysere enn bakgrunnen? Blekk er de få rutene som skiller seg mest ut fra det som ligger rundt. */
function lightText(tone, w, h) {
  const around = gaussianBlur(tone, w, h, Math.max(w, h) / 45);
  let sum = 0;
  for (let p = 0; p < tone.length; p += 3) sum += ((tone[p] - around[p]) / Math.max(0.08, around[p])) ** 3 * around[p] ** 2;
  return sum > 0;
}

/**
 * Blekket i bildet: et tall for hver rute, over 0 der det er blekk.
 * even: hvor mye lyset på papiret jevnes ut. local: svake streker måles mot det mørkeste i nærheten i stedet for i hele bildet.
 */
export function readInk(lum, W, H, { ink = 'auto', threshold = 0.5, even = 1, local = 0.5, softPx = 0 } = {}) {
  const { k, w, h, tone } = reduce(lum, W, H, 1600, softPx);
  const light = ink === 'light' || (ink === 'auto' && lightText(tone, w, h));
  if (light) for (let p = 0; p < tone.length; p++) tone[p] = 1 - tone[p];
  const paper = paperOf(tone, w, h);
  const flat = tone.map((v, p) => v * (1 - even) + even * Math.min(1, v / Math.max(0.06, paper[p])));
  const cut = otsu(flat);
  const mean = [[0, 0], [0, 0]];
  flat.forEach((v) => (mean[+(v < cut)][0] += v, mean[+(v < cut)][1]++));
  const [bright, dark] = mean.map(([s, n]) => (n ? s / n : 0));
  const wide = Math.max(1e-6, bright - dark);
  const v = new Float32Array(w * h);
  if (wide < 0.03 || !mean[1][1]) return { w, h, k, ink: v.fill(-1), clarity: 0, light };
  for (let p = 0; p < v.length; p++) v[p] = (bright - flat[p]) / wide;
  const limit = 0.15 + 0.7 * threshold;
  const r = Math.max(3, Math.round(Math.max(w, h) / 110));
  const top = local > 0 ? gaussianBlur(rankFilter(v, w, h, r, true), w, h, r) : null;
  for (let p = 0; p < v.length; p++) v[p] -= limit * (top ? 1 - local + local * Math.max(0.45, Math.min(1, top[p])) : 1);
  return { w, h, k, ink: v, clarity: Math.max(0, Math.min(1, wide * 1.4)), light };
}

/** Sammenhengende flekker av blekk, med rammen rundt hver. */
export function blobsOf(v, w, h) {
  const label = new Int32Array(w * h).fill(-1);
  const blobs = [];
  for (let s = 0; s < v.length; s++) {
    if (label[s] >= 0 || v[s] <= 0) continue;
    const q = [s];
    const o = { id: blobs.length, n: 0, x0: w, x1: 0, y0: h, y1: 0 };
    label[s] = o.id;
    while (q.length) {
      const p = q.pop(), x = p % w, y = (p / w) | 0;
      o.n++;
      if (x < o.x0) o.x0 = x;
      if (x > o.x1) o.x1 = x;
      if (y < o.y0) o.y0 = y;
      if (y > o.y1) o.y1 = y;
      for (let j = Math.max(0, y - 1); j <= Math.min(h - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(w - 1, x + 1); i++) {
        const k = j * w + i;
        if (label[k] < 0 && v[k] > 0) label[k] = o.id, q.push(k);
      }
    }
    blobs.push(o);
  }
  return { label, blobs };
}

/** Fjerner støv, og kanter, streker og skygger som går helt ut i bildekanten. */
export function tidy(read, { dustPx = 6, edges = true } = {}) {
  const { w, h, ink } = read;
  const { label, blobs } = blobsOf(ink, w, h);
  const gone = blobs.map((o) => {
    const touch = (o.x0 <= 1) + (o.y0 <= 1) + (o.x1 >= w - 2) + (o.y1 >= h - 2);
    const [bw, bh] = [o.x1 - o.x0 + 1, o.y1 - o.y0 + 1];
    if (o.n < dustPx) return true;
    // En rygg eller kant går langs hele siden. En bokstav som er kuttet av bildet, er liten.
    return edges && ((touch > 0 && (bw > w * 0.3 || bh > h * 0.3)) || bh > h * 0.75 || touch > 1);
  });
  let removed = 0;
  for (let p = 0; p < ink.length; p++) if (label[p] >= 0 && gone[label[p]]) ink[p] = -0.2, removed++;
  return { kept: blobs.filter((o) => !gone[o.id]), label, removed };
}

/** Vinkelen linjene heller med (radianer): den som gir de tydeligste linjene når blekket telles rad for rad. */
export function skewOf(kept, w, h) {
  if (kept.length < 6) return 0;
  const tall = median(kept.map((o) => o.y1 - o.y0 + 1));
  const pts = kept.filter((o) => o.y1 - o.y0 < tall * 3).map((o) => [(o.x0 + o.x1) / 2, o.y1, Math.min(o.x1 - o.x0 + 1, tall * 3)]);
  const bin = Math.max(1, tall * 0.22);
  const score = (a) => {
    const rows = new Float64Array(Math.ceil((h + w) / bin) + 4);
    for (const [x, y, n] of pts) {
      const t = (y - (x - w / 2) * Math.tan(a) + w / 2) / bin;
      const i = Math.max(0, Math.min(rows.length - 2, Math.floor(t)));
      rows[i] += n * (1 - t + i), rows[i + 1] += n * (t - i);
    }
    return rows.reduce((s, r) => s + r * r, 0);
  };
  let best = 0;
  for (const [span, step] of [[0.21, 0.007], [0.007, 0.001]]) {
    const mid = best;
    let top = -1;
    for (let a = mid - span; a <= mid + span + 1e-9; a += step) {
      const s = score(a) * (1 - 0.15 * Math.abs(a));
      if (s > top) top = s, best = a;
    }
  }
  return Math.abs(best) < 0.0015 ? 0 : best;
}

/** Dreier bildet av blekket, så linjene blir vannrette. */
export function turnInk(ink, w, h, a) {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const out = new Float32Array(w * h).fill(-0.5);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [dx, dy] = [x - w / 2, y - h / 2];
    const [u, v] = [w / 2 + dx * c - dy * s, h / 2 + dx * s + dy * c];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    if (i < 0 || j < 0 || i >= w - 1 || j >= h - 1) continue;
    const [f, g, p] = [u - i, v - j, j * w + i];
    out[y * w + x] = (ink[p] * (1 - f) + ink[p + 1] * f) * (1 - g) + (ink[p + w] * (1 - f) + ink[p + w + 1] * f) * g;
  }
  return out;
}

/** Spaltene fra venstre til høyre: [x0, x1]. En renne er et bredt felt nesten uten blekk, med mye tekst på begge sider. */
export function findColumns(blobs, w, tall) {
  if (blobs.length < 12) return [[0, w]];
  const [left, right] = [Math.min(...blobs.map((o) => o.x0)), Math.max(...blobs.map((o) => o.x1))];
  const cover = new Float64Array(w);
  for (const o of blobs) for (let x = o.x0; x <= o.x1; x++) cover[x] += Math.min(o.y1 - o.y0 + 1, tall * 2);
  const usual = median([...cover.slice(left, right + 1)].filter((q) => q > 0));
  const cuts = [];
  for (let x = left; x <= right; x++) {
    if (cover[x] > usual * 0.1) continue;
    const from = x;
    while (x <= right && cover[x] <= usual * 0.1) x++;
    if (x - from > tall * 1.5) cuts.push((from + x) / 2);
  }
  const edges = [0, ...cuts, w];
  const out = [];
  for (let i = 1; i < edges.length; i++) {
    const [a, c] = [edges[i - 1], edges[i]];
    // Smale biter (en vignett, et sidetall) hører til spalten ved siden av
    if (out.length && (c - a < (right - left) * 0.18 || out.at(-1)[1] - out.at(-1)[0] < (right - left) * 0.18)) out.at(-1)[1] = c;
    else out.push([a, c]);
  }
  return out;
}

/** Linjene i en spalte, øverst først: { blobs, top, base, tall }. */
export function findLines(blobs, tall) {
  if (!blobs.length) return [];
  // De som er store nok til å være bokstaver, lager linjene. Prikker og komma legges til den nærmeste etterpå.
  const big = blobs.filter((o) => o.y1 - o.y0 + 1 > tall * 0.5).sort((a, b) => a.x0 - b.x0);
  const lines = [];
  for (const o of big.length ? big : blobs) {
    const [mid, high] = [(o.y0 + o.y1) / 2, o.y1 - o.y0 + 1];
    let best = null;
    for (const l of lines) {
      // Linjen følges fra bokstav til bokstav, så den kan bøye seg litt
      const last = l.blobs.slice(-6);
      const [t, u] = [median(last.map((q) => q.y0)), median(last.map((q) => q.y1))];
      const share = (Math.min(o.y1, u) - Math.max(o.y0, t) + 1) / Math.min(high, u - t + 1);
      const off = Math.abs(mid - (t + u) / 2);
      if (share > 0.45 && (!best || off < best.off)) best = { l, off };
    }
    if (best) best.l.blobs.push(o);
    else lines.push({ blobs: [o] });
  }
  const size = (l) => {
    l.top = median(l.blobs.map((o) => o.y0));
    l.base = median(l.blobs.map((o) => o.y1));
    l.tall = Math.max(2, l.base - l.top + 1);
    l.x0 = Math.min(...l.blobs.map((o) => o.x0)), l.x1 = Math.max(...l.blobs.map((o) => o.x1));
  };
  lines.forEach(size);
  const placed = new Set(big.length ? big : blobs);
  for (const o of blobs) {
    if (placed.has(o)) continue;
    const [x, y] = [(o.x0 + o.x1) / 2, (o.y0 + o.y1) / 2];
    const far = (l) => {
      const near = l.blobs.reduce((a, q) => (Math.abs((q.x0 + q.x1) / 2 - x) < Math.abs((a.x0 + a.x1) / 2 - x) ? q : a));
      return Math.max(0, near.y0 - y, y - near.y1) + 0.3 * Math.max(0, near.x0 - x, x - near.x1);
    };
    const l = lines.reduce((a, q) => (far(q) < far(a) ? q : a));
    if (far(l) < l.tall * 1.6) l.blobs.push(o), placed.add(o);
  }
  lines.forEach(size);
  return lines.sort((a, b) => a.top - b.top);
}

/** Ordene i en linje: { ids, x0, x1, y0, y1, base }. gap: luften som skiller to ord, som andel av høyden på linjen. */
export function findWords(line, gap = 0.45) {
  const list = [...line.blobs].sort((a, b) => a.x0 - b.x0);
  const out = [];
  let end = -Infinity;
  for (const o of list) {
    if (o.x0 - end > line.tall * gap) out.push({ ids: [], x0: o.x0, x1: o.x1, y0: o.y0, y1: o.y1, base: line.base });
    const q = out.at(-1);
    q.ids.push(o.id);
    q.x0 = Math.min(q.x0, o.x0), q.x1 = Math.max(q.x1, o.x1), q.y0 = Math.min(q.y0, o.y0), q.y1 = Math.max(q.y1, o.y1);
    end = Math.max(end, o.x1);
  }
  // Grunnlinjen der ordet står: foten på bokstavene i nærheten. Den kan ligge høyere eller lavere der siden bøyer seg.
  const feet = list.filter((o) => o.y1 - o.y0 + 1 > line.tall * 0.6).map((o) => [(o.x0 + o.x1) / 2, o.y1]);
  for (const q of out) {
    const mid = (q.x0 + q.x1) / 2;
    if (feet.length > 2) q.base = median([...feet].sort((a, b) => Math.abs(a[0] - mid) - Math.abs(b[0] - mid)).slice(0, 9).map((o) => o[1]));
  }
  return out;
}

/** Hele lesingen. Gir blekket (rettet opp), ordene i leserekkefølge og hva som ble funnet. */
export function readText(lum, W, H, o = {}) {
  const got = readInk(lum, W, H, o);
  const { w, h } = got;
  const dustPx = Math.max(3, o.dustPx ?? 8);
  let { kept, label } = tidy(got, { dustPx, edges: o.edges !== false });
  const angle = o.level === false ? 0 : skewOf(kept, w, h);
  if (angle) {
    got.ink = turnInk(got.ink, w, h, angle);
    const again = blobsOf(got.ink, w, h);
    kept = again.blobs.filter((q) => q.n >= dustPx);
    label = again.label;
  }
  const heights = kept.map((q) => q.y1 - q.y0 + 1).filter((q) => q > 3);
  const tall = median(heights) || 8;
  const columns = findColumns(kept, w, tall);
  const pick = Math.round(o.column ?? 0);
  const words = [];
  let lines = 0;
  columns.forEach(([a, c], k) => {
    if (pick > 0 && k !== Math.min(pick, columns.length) - 1) return;
    const mine = kept.filter((q) => (q.x0 + q.x1) / 2 >= a && (q.x0 + q.x1) / 2 < c);
    for (const line of findLines(mine, tall)) {
      lines++;
      for (const word of findWords(line, o.wordGap ?? 0.45)) words.push({ ...word, line: lines, column: k, tall: line.tall });
    }
  });
  const wordOf = new Int32Array(kept.length ? Math.max(...kept.map((q) => q.id)) + 1 : 0).fill(-1);
  words.forEach((q, i) => q.ids.forEach((id) => (wordOf[id] = i)));
  return { ...got, label, angle, tall, columns: columns.length, lines, words, wordOf };
}

// ---------------------------------------------------------------- ordene lagt på nytt

/**
 * Plasser til ordene langs baner. words: [{ w, … }] med bredden i mm. Gir for hvert ord en funksjon (u, v) → [x, y] der u går
 * langs grunnlinjen fra venstre kant av ordet, og v går nedover. null når ordene ikke får plass.
 */
export function flowWords(words, { b, layout, lead, gap, repeat = false }) {
  const [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2];
  const reach = Math.min(b.w, b.h) / 2;
  const out = [];
  const size = lead / 1.5;
  let n = 0;
  const more = () => n < words.length || (repeat && words.length > 0 && n < 4000);
  const next = () => words[n % words.length];
  if (layout === 'lines') {
    for (let y = b.y + size; y <= b.y + b.h - size * 0.3 && more(); y += lead) {
      const row = [];
      let used = 0;
      while (more() && used + next().w + (row.length ? gap : 0) <= b.w) used += next().w + (row.length ? gap : 0), row.push(n++);
      if (!row.length) return null;
      const air = more() && row.length > 1 ? Math.min(gap * 2.2, gap + (b.w - used) / (row.length - 1)) : gap;
      let x = b.x;
      for (const i of row) {
        const [x0, y0] = [x, y];
        out.push({ i: i % words.length, at: (u, v) => [x0 + u, y0 + v] });
        x += words[i % words.length].w + air;
      }
    }
  } else if (layout === 'rings') {
    // Utenfra og innover, som teksten på en tallerken
    for (let r = reach - size; r > size * 1.6 && more(); r -= lead) {
      const row = [];
      let used = 0;
      while (more() && used + next().w + gap <= r * TAU) used += next().w + gap, row.push(n++);
      if (!row.length) return repeat ? out : null;
      const full = more();
      const air = full ? gap + (r * TAU - used) / row.length : gap;
      let s = full ? 0 : -used / 2 + gap / 2;
      for (const i of row) {
        const from = s;
        out.push({ i: i % words.length, at: (u, v) => {
          const a = (from + u) / r;
          return [cx + (r - v) * Math.sin(a), cy - (r - v) * Math.cos(a)];
        } });
        s += words[i % words.length].w + air;
      }
    }
  } else {
    // Spiral innenfra og ut: r = r0 + lead · omdreininger
    const r0 = size * 1.2;
    const k = lead / TAU;
    const turnAt = (s) => (-r0 + Math.sqrt(r0 * r0 + 2 * k * s)) / k;
    const last = turnAt(0) + (reach - size - r0) / k;
    let s = 0;
    while (more()) {
      const word = next();
      if (turnAt(s + word.w) > last) break;
      const from = s;
      out.push({ i: n++ % words.length, at: (u, v) => {
        const a = turnAt(Math.max(0, from + u));
        const r = r0 + k * a - v;
        return [cx + r * Math.sin(a), cy - r * Math.cos(a)];
      } });
      s += word.w + gap;
    }
  }
  return n < words.length && !repeat ? null : out;
}

// ---------------------------------------------------------------- felt av blekk på arket

/** Rutenett der 1 er inne i ringene og 0 er utenfor. Hull regnes som utenfor. */
export function maskOf(rings, b, cell) {
  const [cols, rows] = [Math.ceil(b.w / cell), Math.ceil(b.h / cell)];
  const data = new Float32Array(cols * rows);
  const cross = Array.from({ length: rows }, () => []);
  for (const r of rings) for (let i = 0; i < r.length; i++) {
    const [a, c] = [r[i], r[(i + 1) % r.length]];
    const row = (y) => Math.ceil((y - b.y) / cell - 0.5 + 1e-4);
    for (let j = Math.max(0, row(Math.min(a[1], c[1]))); j < Math.min(rows, row(Math.max(a[1], c[1]))); j++) {
      const y = b.y + (j + 0.4999) * cell;
      cross[j].push(a[0] + ((c[0] - a[0]) * (y - a[1])) / (c[1] - a[1]));
    }
  }
  cross.forEach((xs, j) => {
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.max(0, Math.ceil((xs[k] - b.x) / cell - 0.5)); i < cols && b.x + (i + 0.5) * cell <= xs[k + 1]; i++) data[j * cols + i] = 1;
  });
  return { cols, rows, data, cellMm: cell, x0: b.x, y0: b.y, b };
}

/** Skyggen bokstavene kaster: parallelle streker i retningen a, d mm lange, som begynner der blekket slutter. */
export function castShadow(mask, { d, a, spacing }) {
  const { b, cellMm, cols, rows, data } = mask;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2];
  const half = Math.hypot(b.w, b.h) / 2;
  const step = cellMm * 0.6;
  const at = (x, y) => {
    const [i, j] = [Math.floor((x - b.x) / cellMm), Math.floor((y - b.y) / cellMm)];
    return i < 0 || j < 0 || i >= cols || j >= rows ? -1 : data[j * cols + i];
  };
  const out = [];
  for (let o = -half + spacing / 2; o < half; o += spacing) {
    let since = Infinity, from = null, last = null;
    const end = () => {
      if (from && Math.hypot(last[0] - from[0], last[1] - from[1]) > Math.min(0.5, d * 0.4)) out.push([from, last]);
      from = null;
    };
    for (let t = -half; t < half; t += step) {
      const q = [cx + c * t - s * o, cy + s * t + c * o];
      const v = at(...q);
      since = v === 1 ? 0 : since + step;
      if (v === 0 && since <= d) from ??= q, (last = q);
      else end();
    }
    end();
  }
  return out;
}
