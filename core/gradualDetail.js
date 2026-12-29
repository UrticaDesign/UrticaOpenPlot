// core/gradualDetail.js
// Trinnløst detaljnivå for alle verktøy med faste nivåer (Urtica 28. des.: «slider som kan velge gradvis detaljeringsgrad»,
// og «Alle»). Hele nivåer lagres og tegnes nøyaktig som før ('1', '2' …), så eldre oppsett og lenker gir samme tegning.
// Et mellomtrinn lagres som '2.4'. Da tegnes nivå 2 og nivå 3, og strekene som er nye i nivå 3, legges til litt etter
// litt: hele strøk, de lengste og jevnest fordelte først, og bare der de møter noe som alt er tegnet. DOM-fri.

/** Et felt med nummererte nivåer: options '1', '2', … */
export const hasLevels = (d) => d.key === 'detail' && d.type === 'select' && d.options.length > 1 && d.options.every((o, i) => o === String(i + 1));

/** Nivået slik det lagres: '3' for et helt nivå, '2.4' mellom to. undefined når verdien ikke kan brukes. */
export function storedLevel(def, v) {
  const n = typeof v === 'number' || (typeof v === 'string' && v.trim()) ? Number(v) : NaN;
  return Number.isFinite(n) ? String(+Math.min(def.options.length, Math.max(1, n)).toFixed(2)) : undefined;
}

/** Feltet som glidebryter: 0 % er alle detaljene (til venstre), 100 % bare hovedformen (til høyre). Se sliderScale.js. */
export const levelSlider = (def) => ({ ...def, type: 'range', label: 'Detaljnivå (alle detaljene ← → bare hovedformen, %)', min: 1, max: def.options.length, step: 0.01, flip: 'percent', default: Number(def.default) });

/** Valg som hører til nivået over, vises også på vei dit: '2.4' regnes som nivå 3. */
export const wholeLevel = (params) => (typeof params?.detail === 'string' && /^\d+\.\d+$/.test(params.detail) ? { ...params, detail: String(Math.ceil(Number(params.detail))) } : params);

/**
 * Tegner med generatoren. makeCtx(detail, first) lager alt den trenger på nytt for hver tegning, siden tilfeldige tall
 * brukes opp. first er sann når det bare er en hjelpetegning (nivået under).
 */
export function generateLevels(generator, params, makeCtx) {
  const def = generator.meta.params.find(hasLevels);
  const stored = def && params?.detail !== undefined ? storedLevel(def, params.detail) : undefined;
  if (stored === undefined) return generator.generate(makeCtx(params, false));
  const at = Number(stored);
  const draw = (level, first) => generator.generate(makeCtx({ ...params, detail: String(level) }, first));
  if (Number.isInteger(at)) return draw(at, false);
  const below = Math.floor(at);
  return between(draw(below, true) || [], draw(below + 1, false) || [], at - below);
}

const inkOf = (pl) => {
  let s = 0;
  for (let i = 1; i < pl.length; i++) s += Math.hypot(pl[i][0] - pl[i - 1][0], pl[i][1] - pl[i - 1][1]);
  return s;
};
const total = (list) => list.reduce((s, pl) => s + inkOf(pl), 0);

/**
 * Tegningen mellom to nivåer, share 0–1 av veien. Den får så mye strek som den skal ha på dette trinnet: fra mengden i
 * nivået under til mengden i nivået over. Strøkene tas i en fast rekkefølge, så mer detalj aldri tar bort en strek.
 * Lagene er de samme som i nivået over, og hjelpelinjer røres ikke.
 */
export function between(low, high, share) {
  const layers = high.filter((l) => !l.guide);
  const before = low.filter((l) => !l.guide).flatMap((l) => l.polylines);
  const strokes = strokesOf(layers);
  if (!strokes.length) return high;
  const now = strokes.reduce((s, q) => s + q.ink, 0);
  const from = Math.min(now, total(before));
  let room = from + (now - from) * share;
  const kept = new Map(); // streken → det som tegnes av den
  for (const s of drawOrder(strokes, before)) {
    if (!s.known && room <= 0) break;
    // Et langt strøk, som spiralen i et nett, vokser fram fra den ene enden i stedet for å komme på én gang
    const lines = !s.known && s.ink > room && s.ink > 0.01 * now ? growing(s.lines, room) : s.lines.map((pl) => [pl, pl]);
    for (const [pl, shown] of lines) kept.set(pl, shown);
    room -= s.ink;
  }
  // drawnCount: hvor mange streker generatoren tegnet, til regnskapet over eget fyll i core/pipeline.js
  return high.map((l) => (l.guide ? l : { ...l, polylines: l.polylines.flatMap((pl) => (pl.length < 2 ? [pl] : kept.has(pl) ? [kept.get(pl)] : [])), drawnCount: l.polylines.length }));
}

/** Den første delen av et strøk, `room` mm lang: [[streken, det som tegnes av den]]. */
function growing(lines, room) {
  const left = [...lines];
  const out = [];
  let end = null;
  while (left.length && room > 0) {
    // Neste bit er den som begynner der den forrige sluttet
    const far = (p) => (end ? Math.hypot(p[0] - end[0], p[1] - end[1]) : 0);
    let at = 0;
    left.forEach((pl, i) => { if (Math.min(far(pl[0]), far(pl.at(-1))) < Math.min(far(left[at][0]), far(left[at].at(-1)))) at = i; });
    const [pl] = left.splice(at, 1);
    const pts = far(pl.at(-1)) < far(pl[0]) ? [...pl].reverse() : pl;
    const part = [pts[0]];
    for (let i = 1; i < pts.length && room > 0; i++) {
      const [a, b] = [pts[i - 1], pts[i]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const k = l > room ? room / l : 1;
      part.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
      room -= l;
    }
    out.push([pl, part.length === pl.length && room > 0 ? pl : part]);
    end = pts.at(-1);
  }
  return out;
}

const MEET = 0.12; // mm: så nær må en ende ligge for å møte en annen strek
const STRAIGHT = Math.cos((35 * Math.PI) / 180);

/** Punkter langs en strek, høyst `step` fra hverandre. */
function samples(pl, step) {
  const out = [pl[0]];
  for (let i = 1; i < pl.length; i++) {
    const [a, b] = [pl[i - 1], pl[i]];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 1; k <= n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  return out;
}

/** Retningen ut av en ende, målt over den siste halve millimeteren. */
function outward(pl, atEnd) {
  const pts = atEnd ? pl : [...pl].reverse();
  const e = pts.at(-1);
  let q = pts.at(-2);
  for (let i = pts.length - 2; i >= 0; i--) {
    q = pts[i];
    if (Math.hypot(e[0] - q[0], e[1] - q[1]) > 0.5) break;
  }
  const l = Math.hypot(e[0] - q[0], e[1] - q[1]) || 1;
  return [(e[0] - q[0]) / l, (e[1] - q[1]) / l];
}

/** Strøkene i lagene: biter som ligger ende mot ende og fortsetter i samme retning, regnes som ett strøk. */
function strokesOf(layers) {
  const strokes = [];
  layers.forEach((l, layer) => {
    const list = l.polylines.filter((pl) => pl.length > 1);
    const root = list.map((_, i) => i);
    const find = (i) => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
    const ends = new Map();
    list.forEach((pl, i) => {
      if (Math.hypot(pl[0][0] - pl.at(-1)[0], pl[0][1] - pl.at(-1)[1]) < 0.02) return; // lukket
      for (const last of [false, true]) {
        const p = last ? pl.at(-1) : pl[0];
        const key = `${Math.round(p[0] * 20)},${Math.round(p[1] * 20)}`;
        if (!ends.has(key)) ends.set(key, []);
        ends.get(key).push({ i, dir: outward(pl, last), used: false });
      }
    });
    for (const meet of ends.values()) {
      if (meet.length < 2 || meet.length > 12) continue;
      const pairs = [];
      for (let a = 0; a < meet.length; a++) for (let b = a + 1; b < meet.length; b++) {
        const on = -(meet[a].dir[0] * meet[b].dir[0] + meet[a].dir[1] * meet[b].dir[1]);
        if (on > STRAIGHT) pairs.push([on, meet[a], meet[b]]);
      }
      for (const [, a, b] of pairs.sort((p, q) => q[0] - p[0])) {
        if (a.used || b.used) continue;
        a.used = b.used = true;
        root[find(a.i)] = find(b.i);
      }
    }
    const made = new Map();
    list.forEach((pl, i) => {
      const r = find(i);
      if (!made.has(r)) {
        made.set(r, { layer, lines: [], ink: 0 });
        strokes.push(made.get(r));
      }
      made.get(r).lines.push(pl);
      made.get(r).ink += inkOf(pl);
    });
  });
  return strokes;
}

/** Rutenett over tegningen. size: ønsket rute i mm, større når arket ellers ville gitt for mange ruter. */
function gridOver(box, size) {
  const [w, h] = [box[2] - box[0] + 1e-6, box[3] - box[1] + 1e-6];
  const cell = Math.max(size, Math.sqrt((w * h) / 3e6));
  const [cols, rows] = [Math.ceil(w / cell) + 3, Math.ceil(h / cell) + 3];
  return { cell, cols, rows, at: (x, y) => Math.max(1, Math.min(rows - 2, Math.floor((y - box[1]) / cell) + 1)) * cols + Math.max(1, Math.min(cols - 2, Math.floor((x - box[0]) / cell) + 1)) };
}
const around = (cols) => [0, -1, 1, -cols, cols, -cols - 1, -cols + 1, cols - 1, cols + 1];

/** Strøkene i den rekkefølgen de skal tegnes. De som alt finnes i nivået under (`before`), kommer først (known). */
function drawOrder(strokes, before) {
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  const old = before.filter((pl) => pl.length > 1).flatMap((pl) => samples(pl, 0.2));
  for (const s of strokes) s.pts = s.lines.flatMap((pl) => samples(pl, 0.2));
  for (const list of [old, ...strokes.map((s) => s.pts)]) for (const [x, y] of list) {
    if (x < box[0]) box[0] = x;
    if (y < box[1]) box[1] = y;
    if (x > box[2]) box[2] = x;
    if (y > box[3]) box[3] = y;
  }
  // Hvilke strøk finnes i nivået under? Nesten hele strøket må ligge oppå en strek der
  const fine = gridOver(box, 0.2);
  const near = around(fine.cols);
  const chain = (n) => ({ head: new Int32Array(fine.cols * fine.rows).fill(-1), next: new Int32Array(n) });
  const a = chain(old.length);
  old.forEach(([x, y], i) => { const c = fine.at(x, y); a.next[i] = a.head[c]; a.head[c] = i; });
  const within = (q, x, y, r) => (q[0] - x) ** 2 + (q[1] - y) ** 2 <= r * r;
  const drawnBefore = ([x, y]) => near.some((d) => {
    for (let i = a.head[fine.at(x, y) + d]; i >= 0; i = a.next[i]) if (within(old[i], x, y, 0.15)) return true;
    return false;
  });
  for (const s of strokes) s.known = s.pts.reduce((n, p) => n + drawnBefore(p), 0) >= 0.85 * s.pts.length;
  // Er det meste flyttet fra det ene nivået til det andre, er resten bare tilfeldige treff
  if (total(strokes.filter((s) => s.known).flatMap((s) => s.lines)) < 0.6 * total(before)) for (const s of strokes) s.known = false;

  // Hvilke strøk møter hver ende?
  const all = [];
  const owner = [];
  strokes.forEach((s, k) => s.pts.forEach((p) => { all.push(p); owner.push(k); }));
  const b = chain(all.length);
  all.forEach(([x, y], i) => { const c = fine.at(x, y); b.next[i] = b.head[c]; b.head[c] = i; });
  strokes.forEach((s, k) => {
    s.meets = [];
    for (const pl of s.lines) for (const [x, y] of [pl[0], pl.at(-1)]) {
      const hit = new Set();
      for (const d of near) for (let i = b.head[fine.at(x, y) + d]; i >= 0; i = b.next[i]) if (owner[i] !== k && within(all[i], x, y, MEET)) hit.add(owner[i]);
      if (hit.size) s.meets.push([...hit]);
    }
  });
  const order = [];
  const done = new Uint8Array(strokes.length);
  let marks = null;
  let grid = null;
  const mark = (s) => { for (const [x, y] of s.pts) marks[grid.at(x, y)] = 1; };
  const take = (k) => {
    if (done[k]) return;
    done[k] = 1;
    order.push(strokes[k]);
    if (marks) mark(strokes[k]);
  };
  // En bred nerve er tegnet med to streker tett ved siden av hverandre. Den lengste, som når helt fram, kommer først
  const wide = Array.from({ length: 49 }, (_, i) => ((i % 7) - 3) * fine.cols + Math.floor(i / 7) - 3);
  const twin = (k) => {
    const { pts, ink } = strokes[k];
    const count = new Map();
    for (const f of [0.1, 0.3, 0.5, 0.7, 0.9]) {
      const [x, y] = pts[Math.floor(f * (pts.length - 1))];
      const hit = new Set();
      const c = fine.at(x, y);
      for (const d of wide) for (let i = b.head[c + d] ?? -1; i >= 0; i = b.next[i]) if (strokes[owner[i]].ink > ink && within(all[i], x, y, 0.5)) hit.add(owner[i]);
      for (const o of hit) count.set(o, (count.get(o) ?? 0) + 1);
    }
    return [...count].reduce((best, [o, n]) => (n >= 4 && !done[o] && (best < 0 || strokes[o].ink > strokes[best].ink) ? o : best), -1);
  };
  // Et strøk skal ikke henge løst: strøkene det er festet i, tas med først, korteste vei til noe som alt er tegnet.
  // Er ingenting i nærheten tegnet, begynner delen med sitt lengste strøk.
  const attach = (k) => {
    const long = twin(k);
    if (long >= 0) fasten(long);
    fasten(k);
  };
  const fasten = (k) => {
    const from = new Map([[k, -1]]);
    const queue = [k];
    let goal = k;
    for (let i = 0; i < queue.length && queue.length < 400; i++) {
      const q = queue[i];
      if (strokes[q].meets.some((m) => m.some((n) => done[n]))) { goal = q; break; }
      if (strokes[q].ink > strokes[goal].ink) goal = q;
      for (const n of strokes[q].meets.flat()) if (!from.has(n)) { from.set(n, q); queue.push(n); }
    }
    for (let q = goal; q >= 0; q = from.get(q)) take(q);
  };
  strokes.forEach((s, k) => s.known && take(k));
  // Omtrent like lange strøk kommer i blandet rekkefølge, så skravering tettes likt over hele flaten
  const size = (k) => Math.round(Math.log2(Math.max(1e-3, strokes[k].ink)) * 1.5);
  const lot = (k) => Math.imul(k + 1, 2654435761) >>> 0;
  const waiting = strokes.map((_, k) => k).filter((k) => !done[k]).sort((p, q) => size(q) - size(p) || lot(p) - lot(q));
  // Det første laget er hovedformen (omriss, stammer, store sprekker) og kommer før resten
  for (const main of [true, false]) {
    let left = waiting.filter((k) => (strokes[k].layer === 0) === main);
    // Først strøk langt fra det som er tegnet, så stadig tettere. Slik fylles hele tegningen jevnt, uten bare flekker
    for (let gap = Math.max(box[2] - box[0], box[3] - box[1]) / 8; gap >= 0.35 && left.length; gap /= 1.4) {
      grid = gridOver(box, gap);
      marks = new Uint8Array(grid.cols * grid.rows);
      order.forEach(mark);
      const beside = around(grid.cols);
      const free = (s) => s.pts.reduce((n, [x, y]) => n + beside.some((d) => marks[grid.at(x, y) + d]), 0) <= s.pts.length / 2;
      for (const k of left) if (!done[k] && free(strokes[k])) attach(k);
      left = left.filter((k) => !done[k]);
    }
    marks = null;
    for (const k of left) if (!done[k]) attach(k);
  }
  return order;
}
