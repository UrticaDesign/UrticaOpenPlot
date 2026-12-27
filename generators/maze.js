// generators/maze.js
// Labyrint: rektangulær, rund (sirkulær), eller med sekskantede eller trekantede ruter, laget med «recursive backtracker»
// (dybde-først). Løsningen kan tegnes på eget lag.

export const meta = {
  id: 'maze',
  name: 'Labyrint',
  category: 'Matematikk',
  // Ruter i sekskant og trekant legges bare der de får plass inne i formen, så veggene kuttes ikke
  shapeAware: true,
  fitsShape: (p) => p.shape === 'hex' || p.shape === 'triangle',
  params: [
    { key: 'shape', label: 'Form', type: 'select', options: ['rect', 'circle', 'hex', 'triangle'], labels: { rect: 'Rektangulær', circle: 'Rund', hex: 'Sekskantede ruter', triangle: 'Trekantede ruter' }, default: 'rect' },
    { key: 'cellMm', label: 'Gangbredde (mm)', type: 'range', min: 2, max: 30, step: 0.5, default: 7 },
    { key: 'straightness', label: 'Rette ganger (0 = kronglete)', type: 'range', min: 0, max: 0.95, step: 0.01, default: 0.3 },
    { key: 'showSolution', label: 'Tegn løsningen på eget lag', type: 'checkbox', default: false },
    { key: 'wallStyle', label: 'Vegger', type: 'select', options: ['line', 'double'], labels: { line: 'Enkel strek', double: 'Dobbel strek' }, default: 'line' },
  ],
};

export function generate({ boundsMm: b, params: p, rng, shapeWall }) {
  if (p.shape === 'hex' || p.shape === 'triangle') return polygonal(b, p, rng, shapeWall);
  return p.shape === 'circle' ? circular(b, p, rng) : rectangular(b, p, rng);
}

// Dybde-først med tilbakesporing; «rette ganger» foretrekker samme retning som sist
function carve(count, neighbors, start, rng, straight, onward = (d, last) => d === last) {
  const visited = new Uint8Array(count);
  const parent = new Int32Array(count).fill(-1);
  const links = Array.from({ length: count }, () => new Set());
  const stack = [start];
  visited[start] = 1;
  let lastDir = -1, before = -1;
  while (stack.length) {
    const c = stack[stack.length - 1];
    const opts = neighbors(c).filter(([n]) => !visited[n]);
    if (!opts.length) {
      stack.pop();
      lastDir = before = -1;
      continue;
    }
    let pick = opts[Math.floor(rng.random() * opts.length)];
    const same = opts.find(([, d]) => onward(d, lastDir, before));
    if (same && rng.random() < straight) pick = same;
    const [n, d] = pick;
    links[c].add(n);
    links[n].add(c);
    visited[n] = 1;
    parent[n] = c;
    before = lastDir;
    lastDir = d;
    stack.push(n);
  }
  return { links, parent };
}

function rectangular(b, p, rng) {
  const s = Math.max(2, p.cellMm ?? 7);
  const cols = Math.max(2, Math.floor(b.w / s)), rows = Math.max(2, Math.floor(b.h / s));
  const x0 = b.x + (b.w - cols * s) / 2, y0 = b.y + (b.h - rows * s) / 2;
  const id = (i, j) => j * cols + i;
  const nb = (c) => {
    const i = c % cols, j = Math.floor(c / cols), out = [];
    if (i > 0) out.push([id(i - 1, j), 0]);
    if (i < cols - 1) out.push([id(i + 1, j), 1]);
    if (j > 0) out.push([id(i, j - 1), 2]);
    if (j < rows - 1) out.push([id(i, j + 1), 3]);
    return out;
  };
  const { links, parent } = carve(cols * rows, nb, 0, rng, p.straightness ?? 0.3);
  const walls = [];
  // Ytterkant med inngang øverst til venstre og utgang nederst til høyre
  walls.push([[x0 + s, y0], [x0 + cols * s, y0], [x0 + cols * s, y0 + rows * s - s]]);
  walls.push([[x0 + cols * s - s, y0 + rows * s], [x0, y0 + rows * s], [x0, y0]]);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const c = id(i, j);
      if (i < cols - 1 && !links[c].has(id(i + 1, j))) walls.push([[x0 + (i + 1) * s, y0 + j * s], [x0 + (i + 1) * s, y0 + (j + 1) * s]]);
      if (j < rows - 1 && !links[c].has(id(i, j + 1))) walls.push([[x0 + i * s, y0 + (j + 1) * s], [x0 + (i + 1) * s, y0 + (j + 1) * s]]);
    }
  const layers = [{ layerIndex: 0, name: 'Vegger', polylines: p.wallStyle === 'double' ? doubled(walls, s * 0.12) : walls }];
  if (p.showSolution) {
    const path = [];
    for (let c = cols * rows - 1; c !== -1; c = parent[c]) path.push([x0 + (c % cols + 0.5) * s, y0 + (Math.floor(c / cols) + 0.5) * s]);
    layers.push({ layerIndex: 1, name: 'Løsning', polylines: [path] });
  }
  return layers;
}

function circular(b, p, rng) {
  const s = Math.max(2, p.cellMm ?? 7);
  const R = Math.min(b.w, b.h) / 2;
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const rings = Math.max(2, Math.floor(R / s));
  // Antall celler per ring dobles når cellene blir for brede
  const counts = [1, 6];
  for (let r = 2; r < rings; r++) {
    const prev = counts[r - 1];
    // Dobles når cellene i ringen ville blitt mer enn dobbelt så brede som gangen
    counts.push((2 * Math.PI * r) / prev > 2 ? prev * 2 : prev);
  }
  const offs = [0];
  for (let r = 1; r < rings; r++) offs.push(offs[r - 1] + counts[r - 1]);
  const total = offs[rings - 1] + counts[rings - 1];
  const ringOf = (c) => {
    let r = 0;
    while (r + 1 < rings && offs[r + 1] <= c) r++;
    return r;
  };
  const nb = (c) => {
    const r = ringOf(c), k = c - offs[r], n = counts[r], out = [];
    if (r > 0) {
      out.push([offs[r] + ((k + 1) % n), 0], [offs[r] + ((k - 1 + n) % n), 1]);
      const pn = counts[r - 1];
      out.push([offs[r - 1] + Math.floor((k * pn) / n), 2]);
    }
    if (r + 1 < rings) {
      const nn = counts[r + 1], f = nn / n;
      for (let q = 0; q < f; q++) out.push([offs[r + 1] + k * f + q, 3]);
    }
    if (r === 0) for (let q = 0; q < counts[1]; q++) out.push([offs[1] + q, 3]);
    return out.filter(([x]) => x !== c);
  };
  const { links, parent } = carve(total, nb, 0, rng, p.straightness ?? 0.3);
  const walls = [];
  const arc = (r, a0, a1) => {
    const n = Math.max(2, Math.ceil(((a1 - a0) * r * s) / 1.5));
    return Array.from({ length: n + 1 }, (_, i) => {
      const a = a0 + ((a1 - a0) * i) / n;
      return [cx + Math.cos(a) * r * s, cy + Math.sin(a) * r * s];
    });
  };
  for (let r = 1; r < rings; r++) {
    const n = counts[r];
    for (let k = 0; k < n; k++) {
      const c = offs[r] + k;
      const a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2;
      // Indre vegg (mot ringen innenfor)
      const inner = r === 1 ? 0 : offs[r - 1] + Math.floor((k * counts[r - 1]) / n);
      if (!links[c].has(inner)) walls.push(arc(r, a0, a1));
      // Sidevegg mot neste celle i samme ring
      const next = offs[r] + ((k + 1) % n);
      if (!links[c].has(next)) walls.push([[cx + Math.cos(a1) * r * s, cy + Math.sin(a1) * r * s], [cx + Math.cos(a1) * (r + 1) * s, cy + Math.sin(a1) * (r + 1) * s]]);
    }
  }
  // Ytterring med en åpning
  walls.push(arc(rings, 0.15, Math.PI * 2));
  const layers = [{ layerIndex: 0, name: 'Vegger', polylines: p.wallStyle === 'double' ? doubled(walls, s * 0.12) : walls }];
  if (p.showSolution) {
    // Fra åpningen i ytterringen og inn til midten. Langs en ring følger streken buen.
    const place = (c) => {
      const r = ringOf(c);
      return r ? { r: r + 0.5, a: ((c - offs[r] + 0.5) / counts[r]) * Math.PI * 2 } : { r: 0, a: 0 };
    };
    const at = (r, a) => [cx + Math.cos(a) * r * s, cy + Math.sin(a) * r * s];
    const door = Math.min(0.075, Math.PI / counts[rings - 1]);
    const path = [at(rings, door)];
    let from = { r: rings, a: door };
    for (let c = offs[rings - 1]; c !== -1; c = parent[c]) {
      const to = place(c);
      if (to.r === 0) {
        path.push(at(0, 0));
        break;
      }
      // Veien svinger alltid i den innerste av de to ringene, der ruten er bredest
      const r = Math.min(to.r, from.r);
      const da = ((to.a - from.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      const n = Math.max(1, Math.ceil((Math.abs(da) * r * s) / 1.5));
      for (let i = 0; i <= n; i++) path.push(at(r, from.a + (da * i) / n));
      if (to.r > r) path.push(at(to.r, to.a));
      from = to;
    }
    layers.push({ layerIndex: 1, name: 'Løsning', polylines: [path] });
  }
  return layers;
}

/** Rutene som ligger tett i tett: hver er en liste med hjørner. Side nummer k går fra hjørne k til k + 1. */
function polygons(b, s, kind) {
  const cells = [];
  if (kind === 'hex') {
    const a = s / Math.sqrt(3); // siden i sekskanten, når gangen er s bred
    const cols = Math.max(1, Math.floor(b.w / s - 0.5 + 1e-9)), rows = Math.max(1, Math.floor((b.h - 2 * a) / (1.5 * a) + 1e-9) + 1);
    const x0 = b.x + (b.w - (cols + (rows > 1 ? 0.5 : 0)) * s) / 2 + s / 2, y0 = b.y + (b.h - (1.5 * rows + 0.5) * a) / 2 + a;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const cx = x0 + (i + (j % 2) / 2) * s, cy = y0 + j * 1.5 * a;
        cells.push(Array.from({ length: 6 }, (_, k) => [cx + a * Math.sin((k * Math.PI) / 3), cy - a * Math.cos((k * Math.PI) / 3)]));
      }
    return cells;
  }
  const h = 1.5 * s, side = s * Math.sqrt(3); // gangen er så bred som sirkelen inne i trekanten
  const cols = Math.max(1, Math.floor((2 * b.w) / side - 1 + 1e-9)), rows = Math.max(1, Math.floor(b.h / h + 1e-9));
  const x0 = b.x + (b.w - ((cols + 1) * side) / 2) / 2, y0 = b.y + (b.h - rows * h) / 2;
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const x = x0 + (i * side) / 2, top = y0 + j * h, bottom = top + h;
      // Side 0 er alltid den vannrette, 1 og 2 er de skrå
      cells.push((i + j) % 2 ? [[x, top], [x + side, top], [x + side / 2, bottom]] : [[x + side, bottom], [x, bottom], [x + side / 2, top]]);
    }
  return cells;
}

const middle = (pts) => [pts.reduce((a, q) => a + q[0], 0) / pts.length, pts.reduce((a, q) => a + q[1], 0) / pts.length];

/** Labyrint av sekskanter eller trekanter, i hele tegneområdet eller inne i formen som er valgt. */
function polygonal(b, p, rng, wall) {
  const hexagon = p.shape === 'hex';
  let s = Math.max(2, p.cellMm ?? 7), cells = [];
  // Er formen så smal at nesten ingen ruter får plass, gjøres gangene smalere
  for (let k = 0; k < 8 && cells.length < 4; k++, s *= k ? 0.7 : 1) {
    cells = polygons(b, s, p.shape);
    if (wall) cells = largestPart(cells.filter((c) => [...c, middle(c)].every(([x, y]) => wall.inside(x, y) === (wall.mode !== 'outside'))));
  }
  if (cells.length < 2) return [];
  const { edges, sides } = edgesOf(cells);
  // Inngangen er øverst til venstre og utgangen nederst til høyre
  const mids = cells.map(middle);
  const open = [...edges.values()].filter((e) => e.cells.length === 1);
  const corner = (e, sign) => {
    const [x, y] = middle(e.line);
    return sign * ((x - b.x) / b.w + (y - b.y) / b.h);
  };
  const entry = open.reduce((a, e) => (corner(e, 1) < corner(a, 1) ? e : a));
  const exit = open.filter((e) => e !== entry).reduce((a, e) => (corner(e, -1) < corner(a, -1) ? e : a));
  const nb = (c) => sides[c].flatMap((e, k) => e.cells.filter((n) => n !== c).map((n) => [n, k]));
  // I trekanter går veien rett fram når den krysser de samme to sidene annenhver gang
  const onward = hexagon ? undefined : (d, last, before) => d === before && last >= 0;
  const start = entry.cells[0];
  const { links, parent } = carve(cells.length, nb, start, rng, p.straightness ?? 0.3, onward);
  const walls = chains([...edges.values()].filter((e) => e !== entry && e !== exit && !(e.cells.length === 2 && links[e.cells[0]].has(e.cells[1]))).map((e) => e.line));
  const layers = [{ layerIndex: 0, name: 'Vegger', polylines: p.wallStyle === 'double' ? walls.flatMap((l) => [parallel(l, s * 0.12), parallel(l, -s * 0.12)]) : walls }];
  if (p.showSolution) {
    const path = [middle(exit.line)];
    for (let c = exit.cells[0]; c !== -1; c = parent[c]) {
      path.push(mids[c]);
      // Gjennom midten av døren, så streken ikke kommer borti veggene
      const door = parent[c] === -1 ? entry : sides[c].find((e) => e.cells.includes(parent[c]));
      path.push(middle(door.line));
    }
    layers.push({ layerIndex: 1, name: 'Løsning', polylines: [path] });
  }
  return layers;
}

/** Sidene i rutene. To naboruter deler den samme siden. */
function edgesOf(cells) {
  const edges = new Map();
  const key = ([x, y]) => `${Math.round(x * 100)},${Math.round(y * 100)}`;
  const sides = cells.map((c, i) => c.map((q, k) => {
    const r = c[(k + 1) % c.length];
    const id = [key(q), key(r)].sort().join('|');
    if (!edges.has(id)) edges.set(id, { line: [q, r], cells: [] });
    edges.get(id).cells.push(i);
    return edges.get(id);
  }));
  return { edges, sides };
}

/** Den største gruppen av ruter som henger sammen (en smal midje kan dele formen i to). */
function largestPart(cells) {
  const { sides } = edgesOf(cells);
  const seen = new Set();
  let best = [];
  for (let i = 0; i < cells.length; i++) {
    if (seen.has(i)) continue;
    const part = [i];
    seen.add(i);
    for (let k = 0; k < part.length; k++) for (const e of sides[part[k]]) for (const n of e.cells) if (!seen.has(n)) part.push((seen.add(n), n));
    if (part.length > best.length) best = part;
  }
  return best.map((i) => cells[i]);
}

/** En strek med samme avstand d til linjen hele veien, også rundt hjørnene. */
function parallel(line, d) {
  const n = line.length;
  const dir = (i) => {
    const [a, c] = [line[i], line[i + 1]], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
    return [(c[0] - a[0]) / L, (c[1] - a[1]) / L];
  };
  const loop = Math.hypot(line[0][0] - line[n - 1][0], line[0][1] - line[n - 1][1]) < 0.01;
  return line.map(([x, y], i) => {
    const u = dir(i ? i - 1 : loop ? n - 2 : 0), v = dir(i < n - 1 ? i : loop ? 0 : n - 2);
    const k = d / Math.max(0.3, 1 + u[0] * v[0] + u[1] * v[1]);
    return [x - (u[1] + v[1]) * k, y + (u[0] + v[0]) * k];
  });
}

/** Setter korte veggstykker sammen til lange streker. */
function chains(lines) {
  const key = ([x, y]) => `${Math.round(x * 100)},${Math.round(y * 100)}`;
  const at = new Map();
  lines.forEach((l, i) => l.forEach((q) => at.set(key(q), [...(at.get(key(q)) || []), i])));
  const used = new Set();
  const grow = (pl) => {
    for (;;) {
      const end = pl[pl.length - 1];
      const i = at.get(key(end)).find((k) => !used.has(k));
      if (i === undefined) return pl;
      used.add(i);
      const [q, r] = lines[i];
      pl.push(key(q) === key(end) ? r : q);
    }
  };
  const out = [];
  lines.forEach((l, i) => {
    if (used.has(i)) return;
    used.add(i);
    out.push(grow(grow([...l]).reverse()));
  });
  return out;
}

function doubled(lines, d) {
  const out = [];
  for (const pl of lines) {
    for (const sg of [-1, 1]) {
      out.push(pl.map((pt, i) => {
        const a = pl[Math.max(0, i - 1)], c = pl[Math.min(pl.length - 1, i + 1)];
        const dx = c[0] - a[0], dy = c[1] - a[1];
        const L = Math.hypot(dx, dy) || 1;
        return [pt[0] - (dy / L) * d * sg, pt[1] + (dx / L) * d * sg];
      }));
    }
  }
  return out;
}
