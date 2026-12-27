// generators/photoTiles.js
// Foto til ruter og fliser. To stiler:
//   squares: arket deles i firkanter som deles i fire, om og om igjen, der bildet har detaljer (et kvadtre).
//            Hver rute fylles tettere jo mørkere bildet er.
//   truchet: et mønster av buer, skråstreker eller bånd der hver flis er vendt tilfeldig, og linjene bare tegnes
//            der bildet er mørkt nok. Mønsteret henger sammen fra flis til flis.

import { TONE_PARAMS, makeTone } from '../core/toneControls.js';
import { drawInks, printParams } from '../core/printColors.js';
import { clipPolyline } from '../core/clipper.js';

const squares = { style: 'squares' };
const truchet = { style: 'truchet' };

export const meta = {
  id: 'photoTiles',
  name: 'Foto til ruter og fliser',
  category: 'Bilde til plotter',
  usesImage: true,
  // Rutene følger bare bildet. Flisene vendes tilfeldig, og endrer seg med frøet.
  fileVariant: 'style',
  seedless: (p) => p.style !== 'truchet' || p.tileTurn !== 'random',
  params: [
    { key: 'style', label: 'Stil', type: 'select', options: ['squares', 'truchet'], labels: { squares: 'Ruter som deles der bildet har detaljer', truchet: 'Fliser med linjer som henger sammen' }, default: 'squares' },
    { key: 'minCellMm', label: 'Minste rute (mm)', type: 'range', min: 1, max: 20, step: 0.1, default: 2.5, showIf: squares },
    { key: 'maxCellMm', label: 'Største rute (mm)', type: 'range', min: 5, max: 100, step: 1, default: 40, showIf: squares },
    { key: 'splitAt', label: 'Så stor forskjell skal til før en rute deles', type: 'range', min: 0.01, max: 0.4, step: 0.005, default: 0.12, showIf: squares, help: 'Lite gir mange små ruter og flere detaljer. Mye gir store, rolige ruter.' },
    { key: 'cellPattern', label: 'I rutene', type: 'select', options: ['lines', 'diagonal', 'squares', 'spiral', 'circles', 'none'], labels: { lines: 'Parallelle linjer', diagonal: 'Skrå linjer', squares: 'Firkanter inni hverandre', spiral: 'Firkantet spiral', circles: 'Sirkler inni hverandre', none: 'Ingenting' }, default: 'lines', showIf: squares },
    { key: 'lineTurn', label: 'Retningen på linjene', type: 'select', options: ['checker', 'form', 'same'], labels: { checker: 'Skifter fra rute til rute', form: 'Følger formene i bildet', same: 'Lik overalt' }, default: 'checker', showIf: { style: 'squares', cellPattern: ['lines', 'diagonal'] } },
    { key: 'cellOutline', label: 'Tegn kanten av rutene', type: 'checkbox', default: true, showIf: squares },
    { key: 'cellGapMm', label: 'Luft mellom rutene (mm)', type: 'range', min: 0, max: 4, step: 0.05, default: 0.5, showIf: squares },
    { key: 'tileMm', label: 'Størrelse på flisene (mm)', type: 'range', min: 2, max: 60, step: 0.5, default: 9, showIf: truchet },
    { key: 'tileKind', label: 'Mønster på flisene', type: 'select', options: ['arcs', 'diagonals', 'straight'], labels: { arcs: 'Buer (Truchet)', diagonals: 'Skråstreker', straight: 'Rette bånd, som i fletting' }, default: 'arcs', showIf: truchet },
    { key: 'tileTurn', label: 'Flisene vendes', type: 'select', options: ['random', 'form', 'checker'], labels: { random: 'Tilfeldig', form: 'Etter formene i bildet', checker: 'Annenhver' }, default: 'random', showIf: truchet },
    { key: 'lineMm', label: 'Avstand mellom linjene der det er mørkest (mm)', type: 'range', min: 0.3, max: 5, step: 0.05, default: 0.6 },
    { key: 'gridAngleDeg', label: 'Rutenettets vinkel (°)', type: 'range', min: 0, max: 90, step: 1, default: 0 },
    { key: 'toneCurve', label: 'Midttoner (lysere ← → mørkere)', reverse: true, type: 'range', min: 0.1, max: 5, step: 0.01, default: 1 },
    { key: 'whiteThreshold', label: 'Hvitt under (mørkhet)', type: 'range', min: 0, max: 0.5, step: 0.005, default: 0.05 },
    { type: 'heading', label: 'Trykkfarger' },
    ...printParams(),
    ...TONE_PARAMS,
  ],
};

/** Rutenettet: egne koordinater (u, v) som kan være dreid i forhold til arket. */
function makeGrid(b, angleDeg, size) {
  const a = (angleDeg * Math.PI) / 180;
  if (Math.abs(Math.sin(2 * a)) < 1e-9 && Math.abs(Math.sin(a)) < 1e-9) {
    // Rett rutenett: rutene fyller tegneområdet nøyaktig
    const cols = Math.max(1, Math.round(b.w / size)), rows = Math.max(1, Math.round(b.h / size));
    return { cols, rows, cw: b.w / cols, ch: b.h / rows, u0: b.x, v0: b.y, world: (u, v) => [u, v], turned: false };
  }
  const c = Math.cos(a), s = Math.sin(a);
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const cols = Math.ceil((b.w * Math.abs(c) + b.h * Math.abs(s)) / size) + 1;
  const rows = Math.ceil((b.w * Math.abs(s) + b.h * Math.abs(c)) / size) + 1;
  return { cols, rows, cw: size, ch: size, u0: (-cols * size) / 2, v0: (-rows * size) / 2, world: (u, v) => [cx + u * c - v * s, cy + u * s + v * c], turned: true };
}

const inBox = (b, x, y) => x >= b.x - 1e-6 && x <= b.x + b.w + 1e-6 && y >= b.y - 1e-6 && y <= b.y + b.h + 1e-6;

/** Middels mørkhet og ujevnhet (standardavvik) i en rute. Punkter utenfor bildet eller arket telles ikke. */
function measure(img, b, grid, u, v, w, h) {
  const n = 6;
  let sum = 0, sq = 0, k = 0;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const [x, y] = grid.world(u + ((i + 0.5) / n) * w, v + ((j + 0.5) / n) * h);
      if (!inBox(b, x, y) || (img.insideImage && !img.insideImage(x, y))) continue;
      const d = img.sampleDarkness(x, y);
      sum += d;
      sq += d * d;
      k++;
    }
  return { mean: k ? sum / k : 0, spread: k ? Math.sqrt(Math.max(0, sq / k - (sum / k) ** 2)) : 0, share: k / (n * n) };
}

/** Følger linjene i bildet mest vannrett eller loddrett (eller mest den ene eller den andre skråveien) her? */
function followsFirst(img, grid, u, v, diagonal) {
  const [x, y] = grid.world(u, v);
  const { gx = 0, gy = 0 } = img.sampleGradient?.(x, y) || {};
  const [ox, oy] = grid.world(0, 0), [ux, uy] = grid.world(1, 0);
  const c = ux - ox, s = uy - oy;
  const gu = gx * c + gy * s, gv = -gx * s + gy * c; // gradienten i rutenettets egne retninger
  return diagonal ? gu * gv < 0 : Math.abs(gv) >= Math.abs(gu);
}

/** Linjene i én rute med midte (0, 0) og halve sider hw og hh. n: hvor mange linjer det er plass til og behov for. */
function cellLines(kind, hw, hh, n, first) {
  const out = [];
  if (kind === 'lines') {
    for (let i = 0; i < n; i++) {
      const o = -1 + (2 * (i + 0.5)) / n;
      const line = first ? [[-hw, o * hh], [hw, o * hh]] : [[o * hw, -hh], [o * hw, hh]];
      out.push(i % 2 ? line.reverse() : line);
    }
  } else if (kind === 'diagonal') {
    const m = Math.max(1, Math.round(n * 1.4));
    for (let i = 0; i < m; i++) {
      const o = -2 + (4 * (i + 0.5)) / m; // u + v = o, i en rute fra −1 til 1
      const lo = Math.max(-1, o - 1), hi = Math.min(1, o + 1);
      if (hi - lo < 1e-3) continue;
      const line = [[lo * hw, (o - lo) * hh], [hi * hw, (o - hi) * hh]].map(([x, y]) => (first ? [x, y] : [-x, y]));
      out.push(i % 2 ? line.reverse() : line);
    }
  } else if (kind === 'spiral') {
    const turns = Math.max(1, n / 2);
    const pts = [];
    const corner = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    const steps = Math.max(4, Math.round(turns * 4));
    for (let i = 0; i <= steps; i++) {
      const r = 1 - i / (steps + 1);
      pts.push([corner[i % 4][0] * r * hw, corner[i % 4][1] * r * hh]);
    }
    out.push(pts);
  } else if (kind === 'squares' || kind === 'circles') {
    const rings = Math.max(1, Math.round(n / 2));
    for (let i = 0; i < rings; i++) {
      const r = 1 - i / rings;
      const m = kind === 'squares' ? 4 : Math.max(12, Math.ceil(Math.max(hw, hh) * r * 7));
      out.push(Array.from({ length: m + 1 }, (_, k) => {
        const q = k % m;
        if (kind === 'squares') return [(q === 1 || q === 2 ? 1 : -1) * r * hw, (q >= 2 ? 1 : -1) * r * hh];
        return [Math.cos((q / m) * Math.PI * 2) * r * hw, Math.sin((q / m) * Math.PI * 2) * r * hh];
      }));
    }
  }
  return out;
}

function drawSquares({ boundsMm: b, params: p, imageSampler: img, progress }, angleDeg) {
  const grid = makeGrid(b, angleDeg, Math.max(p.minCellMm, p.maxCellMm));
  const tone = makeTone(p);
  const out = [];
  const put = (cu, cv, line) => {
    const pl = line.map(([u, v]) => grid.world(cu + u, cv + v));
    if (grid.turned) for (const part of clipPolyline(pl, b)) out.push(part);
    else out.push(pl);
  };
  const visit = (u, v, w, h, i, j) => {
    const m = measure(img, b, grid, u, v, w, h);
    if (!m.share) return;
    // En rute på kanten av bildet deles også, så kanten blir skarp
    if (Math.min(w, h) / 2 >= p.minCellMm - 1e-6 && (m.spread > p.splitAt || m.share < 0.95)) {
      for (const [a, c] of [[0, 0], [1, 0], [1, 1], [0, 1]]) visit(u + (a * w) / 2, v + (c * h) / 2, w / 2, h / 2, i * 2 + a, j * 2 + c);
      return;
    }
    const d = tone(m.mean) ** p.toneCurve;
    const cu = u + w / 2, cv = v + h / 2;
    const gap = Math.min(p.cellGapMm, Math.min(w, h) * 0.6);
    const hw = (w - gap) / 2, hh = (h - gap) / 2;
    // Med flere farger får bare rutene som har fargen, kant i den
    if (p.cellOutline && ((p.colorMode || 'mono') === 'mono' || d >= p.whiteThreshold)) put(cu, cv, [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh], [-hw, -hh]]);
    if (d < p.whiteThreshold || p.cellPattern === 'none') return;
    const n = Math.round((d * 2 * Math.min(hw, hh)) / p.lineMm);
    if (n < 1) return;
    const first = p.lineTurn === 'form' ? followsFirst(img, grid, cu, cv, p.cellPattern === 'diagonal') : p.lineTurn === 'same' || (i + j) % 2 === 0;
    for (const line of cellLines(p.cellPattern, hw, hh, n, first)) put(cu, cv, line);
  };
  for (let j = 0; j < grid.rows; j++) {
    for (let k = 0; k < grid.cols; k++) {
      const i = j % 2 ? grid.cols - 1 - k : k;
      visit(grid.u0 + i * grid.cw, grid.v0 + j * grid.ch, grid.cw, grid.ch, i, j);
    }
    progress?.((j + 1) / grid.rows);
  }
  return out;
}

/**
 * Hvor mørkt det må være før hver av de n linjene i en flis tegnes. Hver ny linje legges i det største mellomrommet,
 * og alltid sammen med speilbildet sitt, så linjene møtes over kanten også når naboflisen er vendt.
 */
function lineNeeds(n) {
  const half = Math.ceil(n / 2);
  const need = new Array(n);
  const drawn = [];
  for (let k = 0; k < half; k++) {
    let best = -1, far = -Infinity;
    for (let i = 0; i < half; i++) {
      if (need[i] !== undefined) continue;
      const d = drawn.length ? Math.min(...drawn.map((q) => Math.min(Math.abs(q - i), n - Math.abs(q - i)))) : i;
      if (d > far) {
        best = i;
        far = d;
      }
    }
    const pair = best === n - 1 - best ? [best] : [best, n - 1 - best];
    for (const i of pair) need[i] = (drawn.length + pair.length / 2) / n;
    drawn.push(...pair);
  }
  return need;
}

function drawTruchet({ boundsMm: b, params: p, imageSampler: img, rng, progress }, angleDeg) {
  const grid = makeGrid(b, angleDeg, p.tileMm);
  const tone = makeTone(p);
  const n = Math.max(1, Math.round(p.tileMm / p.lineMm));
  const needs = lineNeeds(n);
  const out = [];
  const inked = (x, y, need) => {
    if (!inBox(b, x, y) || (img.insideImage && !img.insideImage(x, y))) return false;
    const d = tone(img.sampleDarkness(x, y)) ** p.toneCurve;
    return d >= p.whiteThreshold && d >= need;
  };
  const { cw, ch } = grid;
  const step = 0.4;
  /** Følger en linje i flisen, og tegner bare der bildet er mørkt nok for den. at: 0..1 langs linjen, i flisens 0..1. */
  const trace = (u, v, need, lengthMm, at) => {
    const m = Math.max(2, Math.ceil(lengthMm / step));
    let cur = null;
    for (let k = 0; k <= m; k++) {
      const [a, c] = at(k / m);
      const [x, y] = grid.world(u + a * cw, v + c * ch);
      if (inked(x, y, need)) (cur ||= []).push([x, y]);
      else {
        if (cur?.length > 1) out.push(cur);
        cur = null;
      }
    }
    if (cur?.length > 1) out.push(cur);
  };
  for (let j = 0; j < grid.rows; j++) {
    for (let i = 0; i < grid.cols; i++) {
      const u = grid.u0 + i * cw, v = grid.v0 + j * ch;
      const dice = rng.random() < 0.5;
      const first = p.tileTurn === 'form' ? followsFirst(img, grid, u + cw / 2, v + ch / 2, p.tileKind !== 'straight') : p.tileTurn === 'checker' ? (i + j) % 2 === 0 : dice;
      const flip = (f) => (t) => {
        const [a, c] = f(t);
        return first ? [a, c] : [1 - a, c];
      };
      for (let k = 0; k < n; k++) {
        const o = (k + 0.5) / n;
        if (p.tileKind === 'straight') {
          trace(u, v, needs[k], first ? cw : ch, first ? (t) => [t, o] : (t) => [o, t]);
        } else if (p.tileKind === 'diagonals') {
          // Linjene møter kanten i de samme punktene som i naboflisen
          trace(u, v, needs[k], o * cw * 1.42, flip((t) => [o * t, o * (1 - t)]));
          trace(u, v, needs[k], (1 - o) * cw * 1.42, flip((t) => [o + (1 - o) * t, 1 - (1 - o) * t]));
        } else {
          // Kvartsirkler rundt to motsatte hjørner. Den andre tar bare det den første ikke dekker.
          const arc = (r, cx, cy, sx, sy) => flip((t) => [cx + sx * r * Math.cos((t * Math.PI) / 2), cy + sy * r * Math.sin((t * Math.PI) / 2)]);
          trace(u, v, needs[k], (o * cw * Math.PI) / 2, arc(o, 0, 0, 1, 1));
          const r = 1 - o;
          const f = arc(r, 1, 1, -1, -1);
          const covered = (q) => Math.hypot(first ? q[0] : 1 - q[0], q[1]) < 1 - 0.25 / n;
          if (r + 1 > Math.SQRT2) {
            // Bare de to endene av buen er synlige
            let t0 = 0;
            while (t0 < 0.5 && !covered(f(t0))) t0 += 0.01;
            if (t0 > 0.01) {
              trace(u, v, needs[k], (t0 * r * cw * Math.PI) / 2, (t) => f(t * t0));
              trace(u, v, needs[k], (t0 * r * cw * Math.PI) / 2, (t) => f(1 - t0 + t * t0));
            }
          } else trace(u, v, needs[k], (r * cw * Math.PI) / 2, f);
        }
      }
    }
    progress?.((j + 1) / grid.rows);
  }
  return out;
}

export function generate(ctx) {
  const { params: p } = ctx;
  const tiles = p.style === 'truchet';
  return drawInks(ctx, tiles ? 'Fliser' : 'Ruter', (one, ink) => (tiles ? drawTruchet : drawSquares)(one, (p.gridAngleDeg || 0) + ink.angleDeg));
}
