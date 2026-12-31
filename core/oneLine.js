// core/oneLine.js
// Én lang linje (Urtica 27. des.): alt som berører hverandre i et lag, tegnes i ett strøk.
//
// Linjene gjøres om til et nett der endene, T-møtene, kryssene og nesten-berøringene er knutepunkter.
// Et nett kan tegnes uten løft når høyst to knutepunkter har et oddetall linjer (Euler). Der det ikke
// stemmer, går pennen tilbake over linjer som allerede er tegnet, langs en kort vei (postbudproblemet:
// Kwan Mei-Ko 1962, https://en.wikipedia.org/wiki/Chinese_postman_problem). Veiene velges i et
// spenntre mellom de odde knutepunktene, så det blir raskt også for store tegninger.
// Tegningen ser lik ut; bare rekkefølgen, retningen og de dobbelte strekene er nye.

import { hierholzer, closestOnSegment, intersect } from './penRoute.js';
import { SpatialHash } from './spatialHash.js';

const EPS = 0.01; // punkter nærmere enn dette (mm) er samme knutepunkt
const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Pennen må kunne snu linjer for å tegne alt i ett strøk. */
export const oneLineOn = (g) => g.penLiftMode === 'one-line' && g.enableLineJoining !== false;

/** Skal alle strekene tegnes like mange ganger, med færrest løft? Også «Én lang linje» når den tegnes to, fire … ganger. */
export const evenOn = (g) => g.enableLineJoining !== false && !g.redwork && (g.penLiftMode === 'even' || (oneLineOn(g) && Number(g.drawTimes) % 2 === 0));

/** Skal lag med samme farge samles til ett lag? */
export function mergesColors(g, allowReverse = true) {
  if (g.singleColor || g.mergeSameColor === 'on') return true;
  return (g.mergeSameColor ?? 'auto') === 'auto' && oneLineOn(g) && allowReverse;
}

/**
 * Samler lag med samme farge i det første av dem. Pennefargene brukeren har valgt (penColors) går foran
 * fargene fra algoritmen, og penner med ulik bredde (penWidths) holdes fra hverandre. Med «Ensfarget design» samles alt i ett lag. Lag som bare vises på skjermen, røres ikke.
 */
export function mergeLayersByColor(layers, g) {
  const pens = Array.isArray(g.penColors) ? g.penColors : [];
  const widths = Array.isArray(g.penWidths) ? g.penWidths : [];
  const byColor = new Map();
  const out = [];
  // Hvilke lag linjene kom fra, så panelet fortsatt kan vise penn og farge for hvert av dem
  const source = (l) => ({ layerIndex: l.layerIndex, stackIndex: l.stackIndex, name: l.name, fillKey: l.fillKey, color: l.color, removed: l.removed });
  for (const l of layers) {
    if (l.screenOnly || !l.polylines.length) {
      if (!g.singleColor || l.screenOnly) out.push(l);
      continue;
    }
    const key = g.singleColor ? 'one' : `${String(pens[l.layerIndex] || l.color || '').toLowerCase()}|${widths[l.layerIndex] || g.penWidthMm || ''}`;
    const to = byColor.get(key);
    if (!to) {
      const first = { ...l, mergedFrom: [source(l)] };
      if (g.singleColor) Object.assign(first, { layerIndex: 0, name: 'Ensfarget design', color: g.singleColorHex || '#111111' });
      byColor.set(key, first);
      out.push(first);
      continue;
    }
    to.polylines = to.polylines.concat(l.polylines);
    to.mergedFrom.push(source(l));
    if (l.keepRetrace) to.keepRetrace = true;
    if (l.exactLines) to.exactLines = true;
    for (const k of ['threads', 'patches', 'droppedPatches']) if (l[k]) to[k] = (to[k] || []).concat(l[k]);
  }
  return out;
}

/**
 * Tegner alt som berører hverandre i ett strøk. Gir én linje for hver sammenhengende del.
 * even: gir bare nettet, til evenRouter().
 * @returns {{ polylines: Array, retraceMm: number }} retraceMm: hvor mye som tegnes to ganger
 */
export function routeOneLine(polylines, { toleranceMm = 0.15, maxCrossings = 300000, even = false } = {}) {
  const lines = polylines.filter((pl) => pl && pl.length >= 2);
  if (!even && lines.length < 2) return { polylines: lines, retraceMm: 0 };
  const tol = Math.max(EPS, toleranceMm);

  // 1. Hvor linjene berører hverandre. union: hvilke linjer som henger sammen så langt
  const group = lines.map((_, i) => i);
  const find = (i) => {
    while (group[i] !== i) i = group[i] = group[group[i]];
    return i;
  };
  let groups = lines.length;
  const union = (i, j) => {
    const a = find(i), b = find(j);
    if (a === b) return false;
    group[a] = b;
    groups--;
    return true;
  };
  const cuts = lines.map(() => []); // [segment, t, punkt]
  const links = []; // [punkt, punkt] som skal henge sammen
  /** Knutepunkt på linje l ved segment k, andel t. Gir punktet, som er et hjørne når t er 0 eller 1. */
  const cutAt = (l, k, t, x, y) => {
    const pl = lines[l];
    const len = D(pl[k], pl[k + 1]);
    if ((1 - t) * len < 1e-6) { k++; t = 0; }
    if (t * len < 1e-6) {
      const p = pl[k];
      if (k > 0 && k < pl.length - 1) cuts[l].push([k, 0, p]);
      return p;
    }
    const p = [x, y];
    cuts[l].push([k, t, p]);
    return p;
  };

  const segLine = [], segK = [];
  lines.forEach((pl, li) => {
    for (let k = 0; k < pl.length - 1; k++) { segLine.push(li); segK.push(k); }
  });
  const grid = segmentGrid(lines, segLine, segK, tol);

  // Kryss. Er det svært mange, deles linjene bare der krysset binder noe nytt sammen.
  const stamp = new Int32Array(segLine.length).fill(-1);
  let crossings = 0;
  for (let si = 0; si < segLine.length; si++) {
    const li = segLine[si], k = segK[si];
    const a = lines[li][k], b = lines[li][k + 1];
    for (const cell of grid.cellsOf(si)) {
      for (const sj of cell) {
        if (sj <= si || stamp[sj] === si) continue;
        stamp[sj] = si;
        const lj = segLine[sj], m = segK[sj];
        if (lj === li && m - k <= 1) continue;
        if (even && find(li) === find(lj)) continue; // henger alt sammen: da trengs ikke krysset
        const x = intersect(a, b, lines[lj][m], lines[lj][m + 1]);
        if (!x) continue;
        const fresh = lj !== li && union(li, lj);
        if (!fresh && crossings >= maxCrossings) continue;
        crossings++;
        links.push([cutAt(li, k, x.t, x.x, x.y), cutAt(lj, m, x.u, x.x, x.y)]);
      }
    }
  }

  // Ender som treffer en annen linje (eller linjen selv et annet sted)
  const nearest = (p, skip) => {
    const best = new Map(); // linje -> nærmeste treff
    for (const s of grid.at(p)) {
      const lj = segLine[s], k = segK[s];
      const hit = closestOnSegment(p, lines[lj][k], lines[lj][k + 1]);
      if (hit.d > tol || (best.has(lj) && best.get(lj).d <= hit.d) || skip(lj, k, hit)) continue;
      best.set(lj, { ...hit, k });
    }
    return best;
  };
  lines.forEach((pl, li) => {
    const cum = [0];
    for (let i = 1; i < pl.length; i++) cum.push(cum[i - 1] + D(pl[i - 1], pl[i]));
    const total = cum[pl.length - 1];
    for (const [p, at] of [[pl[0], 0], [pl[pl.length - 1], total]]) {
      // På samme linje: ikke biten som enden selv ligger på
      const own = (lj, k, hit) => lj === li && Math.abs(cum[k] + hit.t * (cum[k + 1] - cum[k]) - at) <= tol * 3;
      for (const [lj, h] of nearest(p, own)) {
        const last = lines[lj].length - 2;
        const ends = (h.k === 0 && h.t === 0) || (h.k === last && h.t === 1);
        if (!union(li, lj) && even && !ends) continue;
        links.push([p, cutAt(lj, h.k, h.t, h.x, h.y)]);
      }
    }
  });

  // Hjørner og kurver som så vidt berører en linje de ellers ikke henger sammen med
  for (let li = 0; li < lines.length && groups > 1; li++) {
    const pl = lines[li];
    for (let k = 1; k < pl.length - 1; k++) {
      for (const [lj, h] of nearest(pl[k], (o) => find(o) === find(li))) {
        if (!union(li, lj)) continue;
        links.push([cutAt(li, k, 0, 0, 0), cutAt(lj, h.k, h.t, h.x, h.y)]);
      }
    }
  }

  // 2. Nettet: biter mellom knutepunktene, og korte bindestreker (høyst toleransen) der det er et lite mellomrom
  const nodes = [];
  const nodeAt = nodeIndex(nodes);
  const edges = [];
  const addEdge = (pts) => {
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += D(pts[i - 1], pts[i]);
    edges.push({ pts, len, a: nodeAt(pts[0]), b: nodeAt(pts[pts.length - 1]), virtual: false });
  };
  lines.forEach((pl, li) => {
    const cs = cuts[li].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    let cur = [pl[0]];
    let c = 0;
    for (let k = 0; k < pl.length; k++) {
      if (k > 0) cur.push(pl[k]);
      for (; c < cs.length && cs[c][0] === k; c++) {
        const p = cs[c][2];
        if (p !== pl[k]) {
          if (D(p, cur[cur.length - 1]) < 1e-9 && cur.length === 1) continue;
          cur.push(p);
        }
        if (cur.length < 2) continue; // samme hjørne en gang til
        addEdge(cur);
        cur = [p];
      }
    }
    if (cur.length >= 2) addEdge(cur);
  });
  if (even) {
    // Endene legges nøyaktig i knutepunktet (høyst EPS unna), så hver runde over streken blir helt lik
    for (const e of edges) e.pts = [nodes[e.a], ...e.pts.slice(1, -1), nodes[e.b]];
    return { nodes, edges, gaps: joints(nodes, links, nodeAt) };
  }
  const linked = new Set();
  for (const [p, q] of links) {
    const a = nodeAt(p), b = nodeAt(q);
    const key = a < b ? `${a},${b}` : `${b},${a}`;
    if (a === b || linked.has(key)) continue;
    linked.add(key);
    edges.push({ pts: [p, q], len: D(p, q), a, b, virtual: false });
  }

  // 3. Linjene som må tegnes to ganger, og så én rute for hver sammenhengende del
  const adj = nodes.map(() => []);
  const attach = (i) => { adj[edges[i].a].push(i); adj[edges[i].b].push(i); };
  edges.forEach((_, i) => attach(i));
  let retraceMm = 0;
  for (const i of retraced(edges, adj)) {
    retraceMm += edges[i].len;
    edges.push(edges[i]);
    attach(edges.length - 1);
  }
  const used = new Uint8Array(edges.length);
  const out = [];
  for (const members of components(edges, adj)) {
    const start = members.find((v) => adj[v].length % 2 === 1) ?? members[0];
    const [line] = strokes(hierholzer(start, edges, adj, used, nodes, true), edges);
    if (line) out.push(line);
  }
  return { polylines: out, retraceMm };
}

/** Knutepunktene i hver sammenhengende del av nettet. */
function components(edges, adj) {
  const seen = new Uint8Array(adj.length);
  const out = [];
  for (let s = 0; s < adj.length; s++) {
    if (seen[s] || !adj[s].length) continue;
    seen[s] = 1;
    const members = [s];
    for (let i = 0; i < members.length; i++)
      for (const e of adj[members[i]])
        for (const w of [edges[e].a, edges[e].b]) if (!seen[w]) { seen[w] = 1; members.push(w); }
    out.push(members);
  }
  return out;
}

/** Stegene i en rute som linjer. En usynlig kant er et penneløft. */
function strokes(route, edges) {
  const out = [];
  let line = [];
  const lift = () => {
    if (line.length >= 2) out.push(line);
    line = [];
  };
  for (const step of route) {
    const { pts, virtual } = edges[step.e];
    if (virtual) { lift(); continue; }
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const p = pts[step.forward ? i : n - 1 - i];
      if (i === 0 && line.length && D(line[line.length - 1], p) <= EPS) continue;
      line.push(p);
    }
  }
  lift();
  return out;
}

/**
 * Færrest løft når alle strekene skal tegnes like mange ganger. Strekene er de samme; bare rekkefølgen og
 * retningen er nye. Nettet regnes ut én gang, og funksjonen som kommer tilbake, gir linjene for et antall ganger.
 * Et kryss brukes bare når det binder sammen noe som ellers henger løst, så linjene brytes opp minst mulig.
 */
export function evenRouter(polylines, { toleranceMm = 0.15 } = {}) {
  const lines = polylines.filter((pl) => pl && pl.length >= 2);
  if (!lines.length) return () => [];
  const { nodes, edges, gaps } = routeOneLine(lines, { toleranceMm, even: true });
  return (passes) => evenRoutes(nodes, edges, gaps, Math.max(1, Math.round(passes)));
}

/** Små mellomrom (høyst toleransen) mellom to knutepunkter, de korteste først. */
function joints(nodes, links, nodeAt) {
  const seen = new Set();
  const out = [];
  for (const [p, q] of links) {
    const a = nodeAt(p), b = nodeAt(q);
    const key = a < b ? `${a},${b}` : `${b},${a}`;
    if (a === b || seen.has(key)) continue;
    seen.add(key);
    out.push({ pts: [nodes[a], nodes[b]], len: D(nodes[a], nodes[b]), a, b, virtual: false });
  }
  return out.sort((x, y) => x.len - y.len);
}

/**
 * Hver strek tegnes nøyaktig så mange ganger som passes sier, med færrest mulig løft.
 * Går alt to ganger, har alle knutepunkter et partall linjer, og hver del av nettet er én lukket rute uten løft
 * (Euler). Ved et oddetall må pennen løftes i én av rundene: et knutepunkt med et oddetall linjer er alltid
 * enden på et strøk, så to og to av dem bindes sammen med et løft, de nærmeste først.
 */
function evenRoutes(nodes, edges, gaps, passes) {
  const twice = Math.floor(passes / 2);
  const odd = passes % 2 === 1;
  const n = nodes.length;

  // Endene som møtes over et lite mellomrom, når pennen skal gjennom et oddetall ganger
  const degree = new Uint32Array(n);
  for (const e of edges) { degree[e.a]++; degree[e.b]++; }
  const meet = new Set();
  if (odd) {
    for (const g of gaps) {
      if (degree[g.a] % 2 === 0 || degree[g.b] % 2 === 0) continue;
      meet.add(g);
      degree[g.a]++;
      degree[g.b]++;
    }
  }
  // Mellomrommene som trengs for at det som berører hverandre, blir én del. Med én runde sparer de bare et løft
  // når den ene delen er lukket, for ellers må pennen løftes i de løse endene uansett
  const root = Int32Array.from({ length: n }, (_, i) => i);
  const find = (i) => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
  for (const e of edges) root[find(e.a)] = find(e.b);
  if (passes === 1) for (const g of meet) root[find(g.a)] = find(g.b);
  const loose = new Uint32Array(n);
  for (let v = 0; v < n; v++) loose[find(v)] += degree[v] % 2;
  const needed = new Set();
  for (const g of gaps) {
    const a = find(g.a), b = find(g.b);
    if (a === b || (passes === 1 && loose[a] && loose[b])) continue;
    root[a] = b;
    loose[b] += loose[a];
    needed.add(g);
  }
  const net = (list) => {
    const adj = nodes.map(() => []);
    list.forEach((e, i) => { adj[e.a].push(i); adj[e.b].push(i); });
    return { edges: list, adj };
  };

  let once = null;
  if (odd) {
    const list = edges.concat([...meet]);
    for (const g of needed) if (!meet.has(g)) list.push(g, g);
    if (passes === 1) return smoothRoutes(nodes, list);
    once = net(list);
    const plain = once.adj.map((l) => l.length % 2 === 1);
    for (const members of components(once.edges, once.adj)) {
      for (const [a, b] of nearestPairs(members.filter((v) => plain[v]), nodes)) {
        const i = once.edges.push({ pts: null, len: 0, a, b, virtual: true }) - 1;
        once.adj[a].push(i);
        once.adj[b].push(i);
      }
    }
    once.used = new Uint8Array(once.edges.length);
  }
  let both = null;
  if (twice) {
    const list = edges.concat([...needed]);
    both = net(list.concat(list));
    both.used = new Uint8Array(both.edges.length);
  }
  const { edges: any, adj: near } = once || both;
  const parts = components(any, near);

  const out = [];
  for (const members of parts) {
    let start = members[0];
    let lines = [];
    if (odd) {
      // Ruten er lukket. Den begynner like etter et løft når det finnes
      let route = hierholzer(start, once.edges, once.adj, once.used, nodes, true);
      const cut = route.findIndex((s) => once.edges[s.e].virtual);
      if (cut >= 0) route = route.slice(cut + 1).concat(route.slice(0, cut + 1));
      const first = once.edges[route[0].e];
      start = route[0].forward ? first.a : first.b;
      lines = strokes(route, once.edges);
    }
    if (twice) {
      const [ring] = strokes(hierholzer(start, both.edges, both.adj, both.used, nodes, true), both.edges);
      if (ring) {
        // Hele delen tegnes ferdig før neste runde, så blekket får litt tid på seg
        const line = ring.slice();
        for (let k = 1; k < twice; k++) for (let i = 1; i < ring.length; i++) line.push(ring[i]);
        if (lines.length) {
          for (let i = 1; i < lines[0].length; i++) line.push(lines[0][i]);
          lines[0] = line;
        } else lines = [line];
      }
    }
    for (const l of lines) out.push(l);
  }
  return out;
}

/**
 * Hver strek én gang, med færrest mulig løft og så rett fram som mulig. I hvert knutepunkt fortsetter pennen i den
 * linjen som svinger minst, så et omriss tegnes helt selv om skraveringen møter det. Det blir igjen én løs ende der
 * antallet er odde, og det er færrest mulig. Lukkede ringer flettes inn i en linje de berører, for da spares et løft.
 */
function smoothRoutes(nodes, edges) {
  // Hver kant har to ender: 2i i knutepunktet a og 2i + 1 i b
  const at = nodes.map(() => []);
  edges.forEach((e, i) => { at[e.a].push(2 * i); at[e.b].push(2 * i + 1); });
  const nodeOf = (h) => (h % 2 ? edges[h >> 1].b : edges[h >> 1].a);
  const heading = (h) => {
    const { pts } = edges[h >> 1];
    const n = pts.length;
    const p = pts[h % 2 ? n - 1 : 0];
    let q = p;
    for (let i = 1; i < n && D(p, q) < 0.05; i++) q = pts[h % 2 ? n - 1 - i : i];
    const L = D(p, q) || 1;
    return [(q[0] - p[0]) / L, (q[1] - p[1]) / L];
  };
  const mate = new Int32Array(edges.length * 2).fill(-1);
  for (const ends of at) {
    if (ends.length < 2) continue;
    if (ends.length === 2) { mate[ends[0]] = ends[1]; mate[ends[1]] = ends[0]; continue; }
    const dirs = ends.map(heading);
    if (ends.length > 200) {
      // Stråler fra ett punkt: hver av dem fortsetter i den som ligger rett overfor
      const round = ends.map((h, i) => [Math.atan2(dirs[i][1], dirs[i][0]), h]).sort((p, q) => p[0] - q[0]);
      const half = round.length >> 1;
      for (let i = 0; i < half; i++) { const p = round[i][1], q = round[i + half][1]; mate[p] = q; mate[q] = p; }
      continue;
    }
    const pairs = [];
    for (let i = 0; i < ends.length; i++)
      for (let j = i + 1; j < ends.length; j++) pairs.push([dirs[i][0] * dirs[j][0] + dirs[i][1] * dirs[j][1], ends[i], ends[j]]);
    pairs.sort((p, q) => p[0] - q[0]);
    for (const [, p, q] of pairs) if (mate[p] < 0 && mate[q] < 0) { mate[p] = q; mate[q] = p; }
  }

  // Linjene som blir av det: først de åpne, fra en løs ende, og så ringene
  const used = new Uint8Array(edges.length);
  const follow = (h) => {
    const steps = [];
    while (h >= 0 && !used[h >> 1]) {
      used[h >> 1] = 1;
      steps.push({ e: h >> 1, forward: h % 2 === 0 });
      h = mate[h ^ 1];
    }
    return steps;
  };
  const open = [], rings = [];
  for (let h = 0; h < mate.length; h++) if (mate[h] < 0 && !used[h >> 1]) open.push(follow(h));
  for (let h = 0; h < mate.length; h += 2) if (!used[h >> 1]) rings.push(follow(h));

  const from = (step) => nodeOf(step.forward ? 2 * step.e : 2 * step.e + 1);
  const to = (step) => nodeOf(step.forward ? 2 * step.e + 1 : 2 * step.e);
  const ringsAt = new Map();
  rings.forEach((steps, r) => steps.forEach((step, i) => {
    const v = from(step);
    if (!ringsAt.has(v)) ringsAt.set(v, []);
    ringsAt.get(v).push([r, i]);
  }));
  const taken = new Uint8Array(rings.length);
  const weave = (steps) => {
    const route = [];
    const stack = [{ steps, i: 0 }];
    let v = from(steps[0]);
    while (stack.length) {
      const near = ringsAt.get(v);
      while (near?.length && taken[near[near.length - 1][0]]) near.pop();
      if (near?.length) {
        const [r, i] = near.pop();
        taken[r] = 1;
        stack.push({ steps: rings[r].slice(i).concat(rings[r].slice(0, i)), i: 0 });
        continue;
      }
      const top = stack[stack.length - 1];
      if (top.i >= top.steps.length) { stack.pop(); continue; }
      const step = top.steps[top.i++];
      route.push(step);
      v = to(step);
    }
    return route;
  };
  const out = [];
  for (const steps of open) out.push(...strokes(weave(steps), edges));
  rings.forEach((steps, r) => {
    if (taken[r]) return;
    taken[r] = 1;
    out.push(...strokes(weave(steps), edges));
  });
  return out;
}

/** Deler punktene i par, der hvert punkt får det nærmeste som er ledig. */
function nearestPairs(ids, nodes) {
  if (ids.length <= 2) return ids.length === 2 ? [ids] : [];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const v of ids) { const [x, y] = nodes[v]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const hash = new SpatialHash(Math.max(0.5, Math.max(x1 - x0, y1 - y0) / Math.sqrt(ids.length)));
  const entry = new Map(ids.map((v) => [v, hash.insert(nodes[v][0], nodes[v][1], v)]));
  const pairs = [];
  for (const v of ids) {
    if (!entry.has(v)) continue;
    hash.remove(entry.get(v));
    entry.delete(v);
    const hit = hash.nearest(nodes[v][0], nodes[v][1], Infinity);
    if (!hit) break;
    hash.remove(entry.get(hit.item));
    entry.delete(hit.item);
    pairs.push([v, hit.item]);
  }
  return pairs;
}

/**
 * Hvilke kanter som må gås to ganger for at hver del skal ha høyst to odde knutepunkter.
 * Korteste vei fra alle odde knutepunkter samtidig (Dijkstra) deler nettet i områder; de korteste
 * overgangene mellom områdene (Kruskal) gir et spenntre, og i et tre finnes det bare én løsning.
 * Den lengste veien slippes, for en åpen linje kan begynne og slutte i hvert sitt odde punkt.
 */
function retraced(edges, adj) {
  const n = adj.length;
  const odd = adj.map((l) => l.length % 2 === 1);
  const dist = new Float64Array(n).fill(Infinity);
  const from = new Int32Array(n).fill(-1);
  const src = new Int32Array(n).fill(-1);
  const heap = new Heap();
  for (let v = 0; v < n; v++) if (odd[v]) { dist[v] = 0; src[v] = v; heap.push(0, v); }
  const other = (e, v) => (edges[e].a === v ? edges[e].b : edges[e].a);
  while (heap.size) {
    const [d, v] = heap.pop();
    if (d > dist[v]) continue;
    for (const e of adj[v]) {
      const w = other(e, v), nd = d + edges[e].len;
      if (nd < dist[w]) { dist[w] = nd; src[w] = src[v]; from[w] = e; heap.push(nd, w); }
    }
  }
  const bridges = [];
  edges.forEach((e, i) => { if (src[e.a] !== src[e.b]) bridges.push([dist[e.a] + e.len + dist[e.b], i]); });
  bridges.sort((p, q) => p[0] - q[0]);
  const root = Int32Array.from({ length: n }, (_, i) => i);
  const find = (i) => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
  const tree = Array.from({ length: n }, () => []);
  const join = (e) => { tree[edges[e].a].push(e); tree[edges[e].b].push(e); };
  for (let v = 0; v < n; v++) if (from[v] >= 0) join(from[v]);
  for (const [, e] of bridges) {
    const a = find(src[edges[e].a]), b = find(src[edges[e].b]);
    if (a !== b) { root[a] = b; join(e); }
  }

  /** Nodene i treet fra v, foreldre først. */
  const walk = (v, links) => {
    const order = [[v, -1, 0]];
    for (let i = 0; i < order.length; i++) {
      const [u, up, d] = order[i];
      for (const e of links[u]) if (e !== up) order.push([other(e, u), e, d + edges[e].len]);
    }
    return order;
  };
  const chosen = new Set();
  const picked = Array.from({ length: n }, () => []);
  const done = new Uint8Array(n);
  for (let s = 0; s < n; s++) {
    if (done[s] || !odd[s]) continue;
    const order = walk(s, tree);
    const parity = new Map();
    const mine = [];
    for (let i = order.length - 1; i >= 0; i--) {
      const [v, up] = order[i];
      done[v] = 1;
      const odds = (parity.get(v) || 0) + (odd[v] ? 1 : 0);
      if (up < 0) continue;
      const w = other(up, v);
      if (odds % 2) { mine.push(up); picked[v].push(up); picked[w].push(up); }
      parity.set(w, (parity.get(w) || 0) + odds);
    }
    for (const e of mine) chosen.add(e);
    // Lengste vei i det som er valgt: finn punktet lengst unna, og så punktet lengst unna det
    let best = null;
    const visited = new Set();
    for (const [v] of order) {
      if (visited.has(v) || !picked[v].length) continue;
      const first = walk(v, picked);
      for (const [u] of first) visited.add(u);
      const far = first.reduce((p, q) => (q[2] > p[2] ? q : p));
      const second = walk(far[0], picked);
      const end = second.reduce((p, q) => (q[2] > p[2] ? q : p));
      if (!best || end[2] > best.end[2]) best = { end, second };
    }
    if (best) {
      const up = new Map(best.second.map(([v, e]) => [v, e]));
      for (let v = best.end[0]; up.get(v) >= 0; ) {
        const e = up.get(v);
        chosen.delete(e);
        v = other(e, v);
      }
    }
  }
  return chosen;
}

/** Knutepunktet for et punkt; punkter innenfor EPS er det samme. Samme koordinater gir alltid samme svar. */
function nodeIndex(nodes) {
  const cells = new Map();
  const exact = new Map();
  const size = EPS * 2;
  return (p) => {
    const same = `${p[0]},${p[1]}`;
    if (exact.has(same)) return exact.get(same);
    const gx = Math.floor(p[0] / size), gy = Math.floor(p[1] / size);
    let id = -1;
    for (let i = gx - 1; i <= gx + 1 && id < 0; i++)
      for (let j = gy - 1; j <= gy + 1 && id < 0; j++) for (const c of cells.get(`${i},${j}`) || []) if (D(nodes[c], p) <= EPS) { id = c; break; }
    if (id < 0) {
      id = nodes.push([p[0], p[1]]) - 1;
      const key = `${gx},${gy}`;
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(id);
    }
    exact.set(same, id);
    return id;
  };
}

/** Rutenett over linjebitene. Hver bit ligger i rutene den går gjennom, med tol til hver side. */
function segmentGrid(lines, segLine, segK, tol) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const pl of lines) for (const [x, y] of pl) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  x0 -= tol; y0 -= tol; x1 += tol; y1 += tol;
  const side = Math.max(1, Math.min(1024, Math.ceil(Math.sqrt(segLine.length))));
  const size = Math.max(tol * 2, 0.25, Math.max(x1 - x0, y1 - y0) / side);
  const W = Math.floor((x1 - x0) / size) + 1, H = Math.floor((y1 - y0) / size) + 1;
  const cells = new Array(W * H);
  const none = [];
  const col = (x) => Math.max(0, Math.min(W - 1, Math.floor((x - x0) / size)));
  const row = (y) => Math.max(0, Math.min(H - 1, Math.floor((y - y0) / size)));
  const visit = (s, fn) => {
    let a = lines[segLine[s]][segK[s]], b = lines[segLine[s]][segK[s] + 1];
    if (a[0] > b[0]) [a, b] = [b, a];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    for (let i = col(a[0] - tol), i1 = col(b[0] + tol); i <= i1; i++) {
      // Delen av biten som ligger i denne kolonnen
      const l = x0 + i * size - tol, r = l + size + 2 * tol;
      const t0 = dx > 1e-9 ? Math.max(0, Math.min(1, (l - a[0]) / dx)) : 0;
      const t1 = dx > 1e-9 ? Math.max(0, Math.min(1, (r - a[0]) / dx)) : 1;
      const ya = a[1] + dy * t0, yb = a[1] + dy * t1;
      for (let j = row(Math.min(ya, yb) - tol), j1 = row(Math.max(ya, yb) + tol); j <= j1; j++) fn(i * H + j);
    }
  };
  for (let s = 0; s < segLine.length; s++) visit(s, (c) => (cells[c] ||= []).push(s));
  return {
    at: ([x, y]) => cells[col(x) * H + row(y)] || none,
    cellsOf(s) {
      const out = [];
      visit(s, (c) => out.push(cells[c]));
      return out;
    },
  };
}

/** Liten prioritetskø: [vekt, verdi], minste vekt først. */
class Heap {
  constructor() { this.a = []; }
  get size() { return this.a.length; }
  push(w, v) {
    const a = this.a;
    let i = a.push([w, v]) - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p][0] <= a[i][0]) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop() {
    const a = this.a, top = a[0], last = a.pop();
    if (a.length) {
      a[0] = last;
      for (let i = 0; ; ) {
        let c = 2 * i + 1;
        if (c >= a.length) break;
        if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++;
        if (a[i][0] <= a[c][0]) break;
        [a[c], a[i]] = [a[i], a[c]];
        i = c;
      }
    }
    return top;
  }
}
