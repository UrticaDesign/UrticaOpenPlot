// core/lineTidy.js
// Finner og retter småfeil der linjer møtes: ender som stopper like ved det de skulle treffe, kryss der
// endene ligger spredt i en liten klynge, små kroker i enden av en linje og korte stumper.
// Linjer som bare går ved siden av hverandre (skravering), røres ikke. DOM-fri.

const SAME = 0.02; // mm: så nær regnes som samme sted
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const unit = (a, b) => { const L = dist(a, b) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
const isRing = (pl) => pl.length > 3 && dist(pl[0], pl[pl.length - 1]) < 1e-6;

function carry(old, pts) {
  const keys = Object.keys(old);
  if (keys.length > old.length) for (const k of keys) if (!/^\d+$/.test(k)) pts[k] = old[k];
  return pts;
}

/** Er linjen kortere enn max? Gir lengden, eller Infinity når den er lengre. */
function shortLength(pl, max) {
  let L = 0;
  for (let i = 1; i < pl.length; i++) if ((L += dist(pl[i - 1], pl[i])) > max) return Infinity;
  return L;
}

/** Fjerner kroker: en linje som snur rett ved enden, eller gjør et lite hopp fram og tilbake underveis. */
function unhook(pl, r, near, spots) {
  let pts = pl;
  if (!isRing(pl)) {
    for (const flip of [false, true]) {
      if (flip) pts = pts.slice().reverse();
      let arc = 0;
      for (let j = 1; j < pts.length - 1; j++) {
        arc += dist(pts[j - 1], pts[j]);
        if (arc > r) break;
        if (!near(pts[0]) || dot(unit(pts[0], pts[j]), unit(pts[j], pts[j + 1])) > -0.17) continue;
        spots.push({ p: pts[j], kind: 'hook' });
        pts = pts.slice(j);
        break;
      }
      if (flip) pts = pts.slice().reverse();
    }
  }
  for (let i = 2; i < pts.length - 2; i++) {
    if (dist(pts[i - 1], pts[i]) > r || dist(pts[i], pts[i + 1]) > r || !near(pts[i])) continue;
    if (dot(unit(pts[i - 1], pts[i]), unit(pts[i], pts[i + 1])) > -0.5) continue; // svinger mindre enn 120 grader
    if (dot(unit(pts[i - 2], pts[i - 1]), unit(pts[i + 1], pts[i + 2])) < 0.5) continue; // en ekte spiss
    spots.push({ p: pts[i], kind: 'hook' });
    pts = pts.filter((_, j) => j !== i);
    i--;
  }
  return pts === pl ? pl : carry(pl, pts);
}

const cellKey = (i, j) => (i + 100000) * 400000 + j;
/** Rutenett over linjestykkene, så naboene til en ende finnes raskt. */
function segmentGrid(lines, cell, near) {
  const g = new Map();
  lines.forEach((pl, m) => {
    for (let k = 1; k < pl.length; k++) {
      const a = pl[k - 1], b = pl[k];
      const n = Math.max(1, Math.ceil((dist(a, b) / cell) * 2));
      let last = null;
      for (let s = 0; s <= n; s++) {
        const p = [a[0] + ((b[0] - a[0]) * s) / n, a[1] + ((b[1] - a[1]) * s) / n];
        const key = cellKey(Math.floor(p[0] / cell), Math.floor(p[1] / cell));
        if (key === last || !near(p)) continue;
        last = key;
        const list = g.get(key);
        if (list) list.push(m, k);
        else g.set(key, [m, k]);
      }
    }
  });
  return g;
}

/** Retningen linjen har ut av enden sin, målt over en liten strekning så en skjev siste bit ikke teller. */
function outward(pl, side, r) {
  const n = pl.length, at = (j) => pl[side ? n - 1 - j : j];
  let j = 1;
  while (j < n - 1 && dist(at(0), at(j)) < r) j++;
  return unit(at(j), at(0));
}

/** Lengden langs linjen fra enden til et sted på linjestykke k, eller Infinity når den er over max. */
function arcFromEnd(pl, side, k, p, max) {
  let L = 0;
  if (!side) {
    for (let j = 1; j < k; j++) if ((L += dist(pl[j - 1], pl[j])) > max) return Infinity;
    return L + dist(pl[k - 1], p);
  }
  for (let j = pl.length - 1; j > k; j--) if ((L += dist(pl[j - 1], pl[j])) > max) return Infinity;
  return L + dist(pl[k], p);
}

/** Ligger p på linjen selv, like ved enden? Da går linjen alt gjennom stedet. */
function passesNear(pl, side, p, max) {
  const n = pl.length;
  for (let j = 1, L = 0; j < n && L <= max; j++) {
    const a = pl[side ? n - j : j - 1], b = pl[side ? n - 1 - j : j];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    if (Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t) < SAME) return true;
    L += Math.hypot(dx, dy);
  }
  return false;
}

/** Det enden E av linje i møter, eller burde møte: { m, k, point, gap } eller null. */
function contactOf(lines, i, side, r, grid, cell) {
  const pl = lines[i];
  const E = pl[side ? pl.length - 1 : 0];
  const u = outward(pl, side, r);
  const far = 2 * r;
  let best = null, score = Infinity;
  const seen = new Set();
  const ci = Math.floor(E[0] / cell), cj = Math.floor(E[1] / cell);
  for (let a = ci - 2; a <= ci + 2; a++)
    for (let b = cj - 2; b <= cj + 2; b++) {
      const list = grid.get(cellKey(a, b));
      if (!list) continue;
      for (let q = 0; q < list.length; q += 2) {
        const m = list[q], k = list[q + 1];
        const id = m * 1e6 + k;
        if (seen.has(id)) continue;
        seen.add(id);
        const o = lines[m];
        const A = o[k - 1], B = o[k];
        const dx = B[0] - A[0], dy = B[1] - A[1], LL = dx * dx + dy * dy;
        if (!LL) continue;
        const t = Math.max(0, Math.min(1, ((E[0] - A[0]) * dx + (E[1] - A[1]) * dy) / LL));
        const T = [A[0] + dx * t, A[1] + dy * t];
        const d = dist(E, T);
        const ownNear = (p, gap) => m === i && arcFromEnd(pl, side, k, p, Math.max(3 * r, 3 * gap)) <= Math.max(3 * r, 3 * gap);
        if (d <= r && d < score && !ownNear(T, d)) {
          let ok = true;
          if (d > SAME) {
            // Linjer som ligger side om side, skal ikke møtes
            const w = unit(E, T);
            const g = unit(A, B);
            const endHere = dist(T, o[0]) < SAME ? 0 : dist(T, o[o.length - 1]) < SAME ? 1 : null;
            const along = endHere === null ? Math.abs(dot(u, g)) : dot(u, outward(o, endHere, r));
            if ((along > 0.9 && Math.abs(dot(w, u)) < 0.5) || passesNear(pl, side, T, 3 * r)) ok = false;
          }
          if (ok) { score = d; best = { m, k, point: T, gap: d }; }
        }
        // Rett fram: enden stopper like før linjen den peker mot
        const den = u[0] * dy - u[1] * dx;
        if (Math.abs(den) < 0.2 * Math.sqrt(LL)) continue;
        const s = ((A[0] - E[0]) * dy - (A[1] - E[1]) * dx) / den;
        const v = ((A[0] - E[0]) * u[1] - (A[1] - E[1]) * u[0]) / den;
        if (s <= SAME || s > far || v < 0 || v > 1 || s * 0.6 >= score) continue;
        const H = [E[0] + u[0] * s, E[1] + u[1] * s];
        if (ownNear(H, s)) continue;
        score = s * 0.6;
        best = { m, k, point: H, gap: s };
      }
    }
  return best;
}

/** Skjæringspunktet til to linjer gitt med punkt og retning, eller null når de er nesten parallelle. */
function meet(p, u, q, v) {
  const den = u[0] * v[1] - u[1] * v[0];
  if (Math.abs(den) < 0.35) return null;
  const s = ((q[0] - p[0]) * v[1] - (q[1] - p[1]) * v[0]) / den;
  return [p[0] + u[0] * s, p[1] + u[1] * s];
}

const mean = (pts) => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];

/** Samler ender som hører sammen i ett punkt. */
function joinEnds(lines, r, near, inside, spots) {
  const cell = 2 * r;
  const grid = segmentGrid(lines, cell, near);
  const items = [];
  const at = new Map(); // linje og side -> nummer i items
  lines.forEach((pl, i) => {
    if (pl.length < 2 || isRing(pl)) return;
    for (const side of [0, 1]) {
      const E = pl[side ? pl.length - 1 : 0];
      if (!near(E)) continue;
      const c = contactOf(lines, i, side, r, grid, cell);
      if (c) at.set(i * 2 + side, items.push({ i, side, E, ...c }) - 1);
    }
  });
  const root = items.map((_, q) => q);
  const find = (q) => { while (root[q] !== q) q = root[q] = root[root[q]]; return q; };
  const union = (a, b) => { root[find(a)] = find(b); };
  /** Enden av linjen it møter, når den møter den ved enden og ikke midt på. */
  const targetEnd = (it) => {
    const o = lines[it.m];
    if (isRing(o)) return null;
    const d0 = dist(it.point, o[0]), d1 = dist(it.point, o[o.length - 1]);
    const side = d0 <= d1 ? 0 : 1;
    return Math.min(d0, d1) <= Math.min(r, it.gap > SAME ? r : SAME) && it.m !== it.i ? side : null;
  };
  const ends = items.map(targetEnd);
  const extra = items.map(() => []); // ender som er mål, men ikke selv har funnet noe
  const byPlace = new Map();
  items.forEach((it, q) => {
    if (ends[q] !== null) {
      const other = at.get(it.m * 2 + ends[q]);
      if (other !== undefined) union(q, other);
      else extra[q].push({ i: it.m, side: ends[q] });
    }
    // Ender som alt ligger på samme sted
    const key = `${Math.round(it.point[0] / SAME)},${Math.round(it.point[1] / SAME)}`;
    if (byPlace.has(key)) union(q, byPlace.get(key));
    else byPlace.set(key, q);
  });
  // To linjer som treffer den samme linjen fra hver sin side, nesten rett overfor hverandre, er ett kryss
  const byLine = new Map();
  items.forEach((it, q) => { if (ends[q] === null) byLine.set(it.m, [...(byLine.get(it.m) || []), q]); });
  for (const list of byLine.values()) {
    list.sort((a, b) => items[a].k - items[b].k || items[a].point[0] - items[b].point[0]);
    for (let a = 0; a < list.length; a++)
      for (let b = a + 1; b < Math.min(list.length, a + 6); b++) {
        const A = items[list[a]], B = items[list[b]];
        if (dist(A.point, B.point) <= r && dot(outward(lines[A.i], A.side, r), outward(lines[B.i], B.side, r)) < -0.7) union(list[a], list[b]);
      }
  }
  // Korte stykker mellom to steder trekkes sammen, men ikke når de binder sammen to hele linjer (som et trinn i en stige)
  const drop = new Set();
  lines.forEach((pl, i) => {
    if (isRing(pl) || !near(pl[0])) return;
    const L = shortLength(pl, r);
    if (L === Infinity) return;
    const a = at.get(i * 2), b = at.get(i * 2 + 1);
    if (a !== undefined && b !== undefined) {
      if (ends[a] !== null || ends[b] !== null || items[a].m === items[b].m) union(a, b);
    } else if ((a !== undefined || b !== undefined) && L <= r / 2) {
      const it = items[a ?? b];
      if (it.gap <= SAME && inside(it.point)) { drop.add(i); spots.push({ p: it.point, kind: 'spur' }); }
    }
  });

  const groups = new Map();
  items.forEach((it, q) => { if (!drop.has(it.i)) groups.set(find(q), [...(groups.get(find(q)) || []), q]); });
  const moveEnd = new Map(); // linje og side -> nytt punkt
  const through = new Map(); // linje -> [{ k, C }]
  const changed = [];
  for (const list of groups.values()) {
    const its = list.map((q) => items[q]);
    const all = [...new Map([...its, ...list.flatMap((q) => extra[q])].map((e) => [e.i * 2 + e.side, e])).values()].filter((e) => !drop.has(e.i));
    const pos = (e) => lines[e.i][e.side ? lines[e.i].length - 1 : 0];
    const pass = list.filter((q) => ends[q] === null && !drop.has(items[q].m)).map((q) => items[q]);
    let C;
    if (pass.length) C = mean(pass.map((it) => it.point));
    else {
      const long = all.filter((e) => shortLength(lines[e.i], r) === Infinity);
      const use = long.length ? long : all;
      C = mean(use.map(pos));
      if (use.length === 2) {
        const x = meet(pos(use[0]), outward(lines[use[0].i], use[0].side, r), pos(use[1]), outward(lines[use[1].i], use[1].side, r));
        if (x && dist(x, C) <= r) C = x;
      }
    }
    if (!inside(C)) continue;
    if (all.every((e) => dist(pos(e), C) <= SAME) && pass.every((it) => dist(it.point, C) <= SAME)) continue;
    for (const e of all) moveEnd.set(e.i * 2 + e.side, C);
    for (const it of pass) through.set(it.m, [...(through.get(it.m) || []), { k: it.k, C, d: dist(lines[it.m][it.k - 1], it.point) }]);
    changed.push(C);
    spots.push({ p: C, kind: all.length === 1 ? 'gap' : 'junction' });
  }
  if (!changed.length && !drop.size) return lines;

  const out = [];
  lines.forEach((pl, i) => {
    if (drop.has(i)) return;
    const a = moveEnd.get(i * 2), b = moveEnd.get(i * 2 + 1), mid = through.get(i);
    if (!a && !b && !mid) return out.push(pl);
    let pts = pl.map((p, j) => ({ p, end: j === 0 || j === pl.length - 1 }));
    if (mid) {
      mid.sort((x, y) => y.k - x.k || y.d - x.d);
      for (const { k, C } of mid) pts.splice(k, 0, { p: C, fixed: true });
      const fixed = mid.map((x) => x.C);
      pts = pts.filter((q) => q.end || q.fixed || !fixed.some((C) => dist(q.p, C) < 0.3 * r));
    }
    let list = pts.map((q) => q.p);
    const pull = (C) => {
      let j = 1;
      while (j < list.length - 1 && dist(list[j], C) < 0.5 * r) j++;
      list = [C, ...list.slice(j)];
    };
    if (a) pull(a);
    if (b) { list.reverse(); pull(b); list.reverse(); }
    list = list.filter((p, j) => !j || dist(p, list[j - 1]) > 1e-6);
    if (list.length > 1) out.push(carry(pl, list));
  });
  return weld(out, changed);
}

/** Der nøyaktig to ender møtes og ingenting annet går gjennom, blir linjene én, så pennen ikke løftes. */
function weld(lines, places) {
  const key = (p) => `${p[0]},${p[1]}`;
  const want = new Map(places.map((p) => [key(p), []]));
  lines.forEach((pl, i) => {
    for (let j = 0; j < pl.length; j++) want.get(key(pl[j]))?.push({ i, inner: j > 0 && j < pl.length - 1 });
  });
  const cur = lines.slice();
  const owner = lines.map((_, i) => i);
  const find = (i) => { while (owner[i] !== i) i = owner[i]; return i; };
  for (const [k, hits] of want) {
    if (hits.length !== 2 || hits.some((h) => h.inner)) continue;
    const a = find(hits[0].i), b = find(hits[1].i);
    if (a === b) continue;
    const A = key(cur[a][0]) === k ? cur[a].slice().reverse() : cur[a].slice();
    const B = key(cur[b][0]) === k ? cur[b] : cur[b].slice().reverse();
    cur[a] = carry(lines[a], [...A, ...B.slice(1)]);
    cur[b] = null;
    owner[b] = a;
  }
  return cur.filter(Boolean);
}

/**
 * Rydder i linjene til ett lag. reachMm: hvor nær noe må ligge for å høre sammen.
 * at og radiusMm: rydd bare her. Gir { lines, spots: [{ p, kind: 'junction' | 'gap' | 'hook' | 'spur' }] }.
 */
export function tidyLines(lines, { reachMm = 0.6, at = null, radiusMm = reachMm } = {}) {
  const r = Math.max(0.05, reachMm);
  const inside = at ? (p) => dist(p, at) <= radiusMm : () => true;
  const near = at ? (p) => Math.abs(p[0] - at[0]) <= radiusMm + 5 * r && Math.abs(p[1] - at[1]) <= radiusMm + 5 * r : () => true;
  const found = [];
  let cur = lines;
  for (let pass = 0; pass < 3; pass++) {
    const spots = [];
    const next = cur.map((pl) => unhook(pl, r, inside, spots));
    cur = joinEnds(spots.length ? next : cur, r, near, inside, spots);
    if (!spots.length) break;
    found.push(...spots);
  }
  const out = [];
  for (const s of found) if (!out.some((q) => dist(q.p, s.p) < r)) out.push(s);
  return { lines: out.length ? cur : lines, spots: out };
}
