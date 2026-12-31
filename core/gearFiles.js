// core/gearFiles.js
// Filene til tannhjulsettet: SVG og PDF i full størrelse til laserkutting, og STL til 3D-print. DOM-fri.

import { ring } from './machine.js';

const APP_NAME = 'UrticaOpenPlot';

const MM = 72 / 25.4; // punkter per mm
const num = (v) => String(Math.round(v * 1000) / 1000 || 0);

const xml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** Tekst til PDF-en i UTF-16, så alle bokstaver blir riktige. */
const hex = (s) => `<FEFF${[...Array(s.length).keys()].map((i) => s.charCodeAt(i).toString(16).toUpperCase().padStart(4, '0')).join('')}>`;

/** Lagene i kutterekkefølge: det som ligger inni noe annet, kuttes først, så delene ikke flytter seg. */
const LAYERS = [
  ['Gravering', '#0000ff'],
  ['Hull', '#ff0000'],
  ['Omriss', '#ff0000'],
];

/** Alt på en plate, flyttet på plass: { marks, circles, outlines }. Hjulene kommer før ringen de kan ligge inni. */
function sheetShapes(sheet) {
  const out = { marks: [], circles: [], outlines: [] };
  const order = [...sheet.parts].sort((a, b) => a.part.r - b.part.r);
  for (const { part, x, y } of order) {
    const move = (pl) => pl.map(([a, b]) => [a + x, b + y]);
    out.marks.push(...part.marks.map(move));
    out.circles.push(...part.circles.map((c) => ({ x: c.x + x, y: c.y + y, r: c.r })));
    if (part.opening) out.outlines.push(move(part.opening));
    out.outlines.push(move(part.outline));
  }
  return out;
}

/** title: dokumentets tittel (vises i fanen). Den tegnes ikke, for alt som tegnes, blir kuttet. */
export function sheetSVG(sheet, w, h, tr = (s) => s, title = APP_NAME) {
  const s = sheetShapes(sheet);
  const path = (pl, close) => `<path d="M${pl.map(([x, y]) => `${num(x)} ${num(y)}`).join('L')}${close ? 'Z' : ''}"/>`;
  const bodies = [s.marks.map((pl) => path(pl, false)), s.circles.map((c) => `<circle cx="${num(c.x)}" cy="${num(c.y)}" r="${num(c.r)}"/>`), s.outlines.map((pl) => path(pl, true))];
  const groups = LAYERS.map(([name, color], i) => (bodies[i].length ? `<g inkscape:groupmode="layer" inkscape:label="${i + 1} ${tr(name)}" id="layer${i + 1}" fill="none" stroke="${color}" stroke-width="0.1">\n${bodies[i].join('\n')}\n</g>` : ''));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<!-- ${APP_NAME} -->\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="${num(w)}mm" height="${num(h)}mm" viewBox="0 0 ${num(w)} ${num(h)}">\n<title>${xml(title)}</title>\n${groups.filter(Boolean).join('\n')}\n</svg>\n`;
}

/** Én side per plate, med ekte linjer i full størrelse. */
export function sheetsPDF(sheets, w, h, title = APP_NAME) {
  const K = 0.5522847498; // sirkel av fire bezierkurver
  const pt = (x, y) => `${num(x * MM)} ${num((h - y) * MM)}`;
  const pages = sheets.map((sheet) => {
    const s = sheetShapes(sheet);
    const line = (pl, end) => `${pt(...pl[0])} m ${pl.slice(1).map((q) => `${pt(...q)} l`).join(' ')} ${end}`;
    const circle = ({ x, y, r }) => {
      const k = K * r;
      return `${pt(x + r, y)} m ${pt(x + r, y + k)} ${pt(x + k, y + r)} ${pt(x, y + r)} c ${pt(x - k, y + r)} ${pt(x - r, y + k)} ${pt(x - r, y)} c ${pt(x - r, y - k)} ${pt(x - k, y - r)} ${pt(x, y - r)} c ${pt(x + k, y - r)} ${pt(x + r, y - k)} ${pt(x + r, y)} c s`;
    };
    return [`${num(0.1 * MM)} w 1 J 1 j`, '0 0 1 RG', ...s.marks.map((pl) => line(pl, 'S')), '1 0 0 RG', ...s.circles.map(circle), ...s.outlines.map((pl) => line(pl, 's'))].join('\n');
  });
  const objects = ['<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None /DisplayDocTitle true >> >>', `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${3 + 2 * i} 0 R`).join(' ')}] >>`];
  pages.forEach((body, i) => {
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${num(w * MM)} ${num(h * MM)}] /Resources << >> /Contents ${4 + 2 * i} 0 R >>`);
    objects.push(`<< /Length ${body.length} >>\nstream\n${body}\nendstream`);
  });
  objects.push(`<< /Title ${hex(title)} /Creator (${APP_NAME}) >>`);
  let pdf = '%PDF-1.4\n';
  const at = objects.map((o, i) => {
    const pos = pdf.length;
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return pos;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${at.map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info ${objects.length} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new TextEncoder().encode(pdf);
}

// ---------------------------------------------------------------- 3D
const area2 = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const signedArea = (pl) => pl.reduce((s, q, i) => { const n = pl[(i + 1) % pl.length]; return s + q[0] * n[1] - n[0] * q[1]; }, 0) / 2;
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const ccw = (pl) => (signedArea(pl) > 0 ? pl : [...pl].reverse());
const inTriangle = (q, a, b, c) => area2(a, b, q) >= 0 && area2(b, c, q) >= 0 && area2(c, a, q) >= 0;

/** Fletter hullene inn i omrisset med en bro til hvert, så flaten blir én sammenhengende mangekant. */
function bridged(outer, holes) {
  let poly = ccw(outer);
  const rest = holes.map((h) => [...ccw(h)].reverse()).sort((a, b) => Math.max(...b.map((q) => q[0])) - Math.max(...a.map((q) => q[0])));
  for (const hole of rest) {
    const start = hole.reduce((best, q, i) => (q[0] > hole[best][0] ? i : best), 0);
    const M = hole[start];
    let hit = Infinity;
    let at = -1;
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length];
      if (!(a[1] <= M[1] && b[1] >= M[1]) || a[1] === b[1]) return;
      const x = a[0] + ((M[1] - a[1]) / (b[1] - a[1])) * (b[0] - a[0]);
      if (x >= M[0] && x < hit) {
        hit = x;
        at = a[0] > b[0] ? i : (i + 1) % poly.length;
      }
    });
    if (at < 0) throw new Error('Delen kunne ikke gjøres om til en 3D-modell.');
    // Ligger et innoverhjørne i veien, går broen dit i stedet
    const I = [hit, M[1]];
    const P = poly[at];
    const tri = signedArea([M, I, P]) > 0 ? [M, I, P] : [M, P, I];
    let best = same(I, P) ? -1 : Math.abs(Math.atan2(P[1] - M[1], P[0] - M[0]));
    let far = Math.hypot(P[0] - M[0], P[1] - M[1]);
    if (best >= 0) {
      poly.forEach((q, i) => {
        const [a, b] = [poly[(i + poly.length - 1) % poly.length], poly[(i + 1) % poly.length]];
        if (same(q, P) || area2(a, q, b) >= 0 || !inTriangle(q, ...tri)) return;
        const angle = Math.abs(Math.atan2(q[1] - M[1], q[0] - M[0]));
        const dist = Math.hypot(q[0] - M[0], q[1] - M[1]);
        if (angle < best || (angle === best && dist < far)) [best, far, at] = [angle, dist, i];
      });
    }
    // Et hjørne der en bro allerede går, står to ganger. Den nye broen må gå fra den siden som vender mot hullet.
    const V = poly[at];
    const faces = (i) => {
      const [a, b] = [poly[(i + poly.length - 1) % poly.length], poly[(i + 1) % poly.length]];
      return area2(a, V, b) > 0 ? area2(a, V, M) > 0 && area2(V, b, M) > 0 : area2(a, V, M) > 0 || area2(V, b, M) > 0;
    };
    at = poly.findIndex((q, i) => same(q, V) && faces(i));
    if (at < 0) throw new Error('Delen kunne ikke gjøres om til en 3D-modell.');
    poly = [...poly.slice(0, at + 1), ...hole.slice(start), ...hole.slice(0, start + 1), ...poly.slice(at)];
  }
  return poly;
}

/** Deler en flate med hull i trekanter (øreklipping). Alle punktene i kanten brukes, så veggene passer nøyaktig. */
export function triangulate(outer, holes = []) {
  const pts = bridged(outer, holes);
  const n = pts.length;
  const next = pts.map((_, i) => (i + 1) % n);
  const prev = pts.map((_, i) => (i + n - 1) % n);
  const bent = (i) => area2(pts[prev[i]], pts[i], pts[next[i]]) <= 0;
  const reflex = new Set(pts.map((_, i) => i).filter(bent));
  const isEar = (i) => {
    if (reflex.has(i)) return false;
    const [a, b, c] = [pts[prev[i]], pts[i], pts[next[i]]];
    for (const j of reflex) {
      const q = pts[j];
      if (j !== prev[i] && j !== next[i] && !same(q, a) && !same(q, b) && !same(q, c) && inTriangle(q, a, b, c)) return false;
    }
    return true;
  };
  const out = [];
  let i = 0;
  let left = n;
  let misses = 0;
  while (left > 3) {
    if (misses > left) throw new Error('Delen kunne ikke gjøres om til en 3D-modell.');
    if (!isEar(i)) {
      i = next[i];
      misses++;
      continue;
    }
    const [a, c] = [prev[i], next[i]];
    out.push([pts[a], pts[i], pts[c]]);
    next[a] = c;
    prev[c] = a;
    reflex.delete(i);
    for (const k of [a, c]) if (reflex.has(k) && !bent(k)) reflex.delete(k);
    left--;
    misses = 0;
    i = next[c];
  }
  out.push([pts[prev[i]], pts[i], pts[next[i]]]);
  return out;
}

// Sifre av sju atskilte striper, som i en lommeregner. De senkes ned i oversiden.
const SEGMENTS = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g' };

/** Tallet på en del som rektangler (mm, y nedover), sentrert i labelAt. */
export function labelBars(part) {
  if (!part.label) return [];
  const h = part.labelSize;
  const w = h * 0.6;
  const t = Math.max(0.7, h * 0.13);
  const gap = 0.12;
  const pitch = w + Math.max(1, h * 0.25);
  const chars = [...part.label];
  const x0 = -(pitch * (chars.length - 1) + w) / 2;
  const [cos, sin] = [Math.cos(part.labelTurn), Math.sin(part.labelTurn)];
  return chars.flatMap((ch, i) => {
    const x = x0 + i * pitch;
    const [top, half, low] = [-h / 2, 0, h / 2];
    const flat = (y) => [x + t + gap, y, x + w - t - gap, y + t];
    const side = (sx, y0, y1) => [sx, y0, sx + t, y1];
    const bars = {
      a: flat(top), g: flat(half - t / 2), d: flat(low - t),
      f: side(x, top, half - gap / 2), b: side(x + w - t, top, half - gap / 2), e: side(x, half + gap / 2, low), c: side(x + w - t, half + gap / 2, low),
    };
    return [...SEGMENTS[ch]].map((s) => bars[s]);
  }).map(([a, b, c, d]) => [[a, b], [c, b], [c, d], [a, d]].map(([x, y]) => [part.labelAt[0] + x * cos - y * sin, part.labelAt[1] + x * sin + y * cos]));
}

/** Trekantene til en del: undersiden på z = 0, oversiden på z = thick, og tallet senket ned i oversiden. */
export function partTriangles(part, thick) {
  const deep = Math.min(0.6, thick * 0.3);
  // Papiret har y nedover og 3D-programmene y oppover: speil, så tallene kan leses ovenfra. Avrundes likt som i filen.
  const up = (pl) => pl.map(([x, y]) => [Math.fround(x), Math.fround(-y)]);
  const outer = ccw(up(part.outline));
  const holes = [
    ...(part.opening ? [up(part.opening)] : []),
    ...part.circles.map((c) => up(ring(c.x, c.y, c.r, Math.max(24, Math.ceil(c.r * 16))).slice(0, -1))),
  ].map(ccw);
  const bars = labelBars(part).map(up).map(ccw);
  const out = [];
  const lift = (tri, z, down) => out.push((down ? [...tri].reverse() : tri).map(([x, y]) => [x, y, z]));
  for (const tri of triangulate(outer, holes)) lift(tri, 0, true);
  for (const tri of triangulate(outer, [...holes, ...bars])) lift(tri, thick, false);
  for (const bar of bars) for (const tri of triangulate(bar)) lift(tri, thick - deep, false);
  const wall = (pl, z0, z1, inward) =>
    pl.forEach((a, i) => {
      const b = pl[(i + 1) % pl.length];
      const [p, q] = inward ? [b, a] : [a, b];
      out.push([[...p, z0], [...q, z0], [...q, z1]], [[...p, z0], [...q, z1], [...p, z1]]);
    });
  wall(outer, 0, thick, false);
  for (const h of holes) wall(h, 0, thick, true);
  for (const b of bars) wall(b, thick - deep, thick, true);
  return out;
}

/** Binær STL i mm. */
export function partSTL(part, thick) {
  const tris = partTriangles(part, thick);
  const view = new DataView(new ArrayBuffer(84 + tris.length * 50));
  [...APP_NAME].forEach((ch, i) => view.setUint8(i, ch.charCodeAt(0)));
  view.setUint32(80, tris.length, true);
  tris.forEach(([a, b, c], i) => {
    const at = 84 + i * 50;
    const [u, v] = [b.map((x, k) => x - a[k]), c.map((x, k) => x - a[k])];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const len = Math.hypot(...n) || 1;
    [...n.map((x) => x / len), ...a, ...b, ...c].forEach((x, k) => view.setFloat32(at + 4 * k, x, true));
  });
  return new Uint8Array(view.buffer);
}
