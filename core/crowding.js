// core/crowding.js
// Streker som ligger tettere enn pennen er bred. Måler hvor mye det er av dem, og kan ta dem bort.
// Bare streker med samme penn og omtrent samme retning teller: kryss og andre farger er en del av tegningen.
// DOM-fri.

/** Nærmere enn dette (i pennebredder) flyter to streker sammen. */
export const TOUCH = 0.9;
const SAME = 0.15; // så nær er det samme strek, tegnet to ganger
const PARALLEL = Math.cos((37 * Math.PI) / 180);
const OWN_ARC = 4; // så langt langs sin egen strek (i pennebredder) må man før den kan ligge tett på seg selv

export const lengthOf = (pl) => {
  let d = 0;
  for (let i = 1; i < pl.length; i++) d += Math.hypot(pl[i][0] - pl[i - 1][0], pl[i][1] - pl[i - 1][1]);
  return d;
};
const isClosed = (pl) => pl.length > 3 && Math.hypot(pl[0][0] - pl.at(-1)[0], pl[0][1] - pl.at(-1)[1]) < 0.01;

/** Prøvepunkter langs streken, midt i like lange biter: fn(x, y, dx, dy, lengde fra start). */
export function walk(pl, step, fn) {
  const total = lengthOf(pl);
  if (!(total > 0)) return 0;
  const n = Math.max(1, Math.round(total / step));
  const part = total / n;
  let k = 0;
  let at = 0;
  for (let i = 1; i < pl.length && k < n; i++) {
    const [ax, ay] = pl[i - 1];
    const [dx, dy] = [pl[i][0] - ax, pl[i][1] - ay];
    const d = Math.hypot(dx, dy);
    while (k < n && (k + 0.5) * part <= at + d) {
      const t = d ? ((k + 0.5) * part - at) / d : 0;
      fn(ax + dx * t, ay + dy * t, dx / d, dy / d, (k + 0.5) * part);
      k++;
    }
    at += d;
  }
  return part;
}

/** Rutenett over prøvepunkter, med raske oppslag i nabolaget. */
function pointGrid(cell) {
  const heads = new Map();
  const [next, xs, ys, dxs, dys, ids, arcs] = [[], [], [], [], [], [], []];
  const key = (i, j) => (i + 20000) * 65536 + j + 20000;
  return {
    add(x, y, dx, dy, id, arc) {
      const k = key(Math.floor(x / cell), Math.floor(y / cell));
      next.push(heads.get(k) ?? -1);
      heads.set(k, xs.length);
      xs.push(x); ys.push(y); dxs.push(dx); dys.push(dy); ids.push(id); arcs.push(arc);
    },
    /** Avstanden til nærmeste strek i samme retning, innenfor max. */
    nearest(x, y, dx, dy, id, arc, own, loop, max) {
      const [i0, j0] = [Math.floor(x / cell), Math.floor(y / cell)];
      let best = max * max;
      for (let i = i0 - 1; i <= i0 + 1; i++)
        for (let j = j0 - 1; j <= j0 + 1; j++)
          for (let q = heads.get(key(i, j)) ?? -1; q >= 0; q = next[q]) {
            const d = (xs[q] - x) ** 2 + (ys[q] - y) ** 2;
            if (d >= best || Math.abs(dxs[q] * dx + dys[q] * dy) < PARALLEL) continue;
            if (ids[q] === id) {
              const along = Math.abs(arcs[q] - arc);
              if (Math.min(along, loop ? loop - along : Infinity) < own) continue;
            }
            best = d;
          }
      return Math.sqrt(best);
    },
  };
}

/**
 * Hvor stor andel av strekene som ligger tett på en annen (crowd), og som er tegnet oppå en annen (overlap).
 * widthOf(lag) gir pennebredden. spots er steder der det er tett.
 */
export function measureCrowding(layers, widthOf, maxQueries = 12000) {
  const spots = [];
  const seen = new Set();
  let [total, crowd, overlap] = [0, 0, 0];
  const all = layers.reduce((s, l) => s + l.polylines.reduce((d, pl) => d + lengthOf(pl), 0) / Math.max(0.1, widthOf(l) / 2), 0);
  const every = Math.max(1, Math.floor(all / maxQueries));
  for (const l of layers) {
    const w = widthOf(l);
    const reach = w * TOUCH;
    const step = Math.max(0.1, w / 2);
    const grid = pointGrid(Math.max(0.2, reach));
    l.polylines.forEach((pl, id) => walk(pl, step, (x, y, dx, dy, arc) => grid.add(x, y, dx, dy, id, arc)));
    let n = 0;
    l.polylines.forEach((pl, id) => {
      const loop = isClosed(pl) ? lengthOf(pl) : 0;
      walk(pl, step, (x, y, dx, dy, arc) => {
        if (n++ % every) return;
        total++;
        const d = grid.nearest(x, y, dx, dy, id, arc, w * OWN_ARC, loop, reach);
        if (d >= reach) return;
        if (d <= w * SAME) return void overlap++;
        crowd++;
        const k = `${Math.round(x / 4)},${Math.round(y / 4)}`;
        if (spots.length < 400 && !seen.has(k)) {
          seen.add(k);
          spots.push([x, y]);
        }
      });
    });
  }
  return { crowd: total ? crowd / total : 0, overlap: total ? overlap / total : 0, spots };
}

/** Delen av streken mellom to lengder fra start. */
function slice(pl, from, to) {
  const out = [];
  let at = 0;
  for (let i = 1; i < pl.length; i++) {
    const [ax, ay] = pl[i - 1];
    const [dx, dy] = [pl[i][0] - ax, pl[i][1] - ay];
    const d = Math.hypot(dx, dy);
    if (at + d > from && at < to && d > 0) {
      if (!out.length) out.push(at >= from ? pl[i - 1] : [ax + (dx * (from - at)) / d, ay + (dy * (from - at)) / d]);
      out.push(at + d <= to ? pl[i] : [ax + (dx * (to - at)) / d, ay + (dy * (to - at)) / d]);
    }
    at += d;
  }
  return out;
}

/**
 * Går gjennom strekene fra den lengste til den korteste og tar bort det drop() sier ja til. Korte biter får stå,
 * så streken ikke blir hakket opp, og stumper kortere enn minKeep tas bort. Streker kortere enn wholeUnder kan gå helt. Gir { polylines, removedMm }.
 */
function cutStrokes(polylines, step, minDrop, minKeep, visit, wholeUnder = 0) {
  const order = polylines.map((pl, i) => [i, lengthOf(pl)]).sort((a, b) => b[1] - a[1]);
  const out = new Array(polylines.length);
  let removedMm = 0;
  for (const [id, total] of order) {
    const pl = polylines[id];
    const { drop, keep } = visit(id, isClosed(pl) ? total : 0);
    const points = [];
    const part = walk(pl, step, (x, y, dx, dy, arc) => {
      const p = [x, y, dx, dy, arc];
      p.push(drop(...p));
      if (!p[5]) keep(...p);
      points.push(p);
    });
    const runs = [];
    for (const p of points) {
      const last = runs.at(-1);
      if (last && last.off === p[5]) last.n++;
      else runs.push({ off: p[5], n: 1 });
    }
    // Korte hull lukkes igjen, og korte stumper mellom to hull går med
    for (const r of runs) if (r.off && r.n < points.length && r.n * part < minDrop) r.off = false;
    const joined = [];
    for (const r of runs) {
      if (joined.at(-1)?.off === r.off) joined.at(-1).n += r.n;
      else joined.push({ ...r });
    }
    // Ligger det meste av en strek der den skal bort, går hele, så pennen slipper å tegne stumpene
    if (wholeUnder && total < wholeUnder && points.filter((p) => p[5]).length > points.length / 2) {
      out[id] = [];
      removedMm += total;
      continue;
    }
    if (!joined.some((r) => r.off)) {
      out[id] = [pl];
      continue;
    }
    let at = 0;
    out[id] = [];
    for (const r of joined) {
      const to = at + r.n * part;
      if (r.off || r.n * part < minKeep) removedMm += r.n * part;
      else out[id].push(slice(pl, at, to));
      at = to;
    }
  }
  return { polylines: out.flat(), removedMm };
}

/** Tar bort strekene som ligger tettere enn pennen er bred. Den lengste av to streker blir stående. */
export function thinStrokes(polylines, w) {
  const reach = w * TOUCH;
  const grid = pointGrid(Math.max(0.2, reach));
  return cutStrokes(polylines, Math.max(0.1, w / 2), w * 2, w * 2, (id, loop) => ({
    drop: (x, y, dx, dy, arc) => grid.nearest(x, y, dx, dy, id, arc, w * OWN_ARC, loop, reach) < reach,
    keep: (x, y, dx, dy, arc) => grid.add(x, y, dx, dy, id, arc),
  }));
}

/**
 * Tar bort strek der blekket ellers blir liggende i flere enn coats lag. ink er rutenettet alle lagene deler:
 * { cell, cols, rows, coats: Float32Array }.
 */
export function limitCoats(polylines, w, ink, coats) {
  const step = Math.max(0.1, ink.cell / 4);
  const at = (x, y) => {
    const [i, j] = [Math.floor(x / ink.cell), Math.floor(y / ink.cell)];
    return i >= 0 && j >= 0 && i < ink.cols && j < ink.rows ? j * ink.cols + i : -1;
  };
  return cutStrokes(polylines, step, ink.cell / 2, ink.cell * 2, () => ({
    drop: (x, y) => ink.coats[at(x, y)] >= coats,
    keep: (x, y) => {
      const k = at(x, y);
      if (k >= 0) ink.coats[k] += (step * w) / (ink.cell * ink.cell);
    },
  }), 500);
}
