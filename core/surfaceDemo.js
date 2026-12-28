// core/surfaceDemo.js
// Testbilder av tørr leire, is, krakelert glasur, batikk og brostein, regnet ut av programmet selv (ingen foto, ingen kilder å klarere).
// Fasiten følger med: sprekkene eller steinene.

import { layStones } from './cobbles.js';
import { closed, inset } from './convex.js';
import { frame, iceCracks, roughen, splitCells } from './crackNet.js';
import { crackField, growCracks, looseEdge } from './crazing.js';
import { paint, strokes } from './cutDemo.js';
import { fillMask } from './leafDemo.js';
import { createNoise } from './noise.js';
import { resample } from './polyline.js';
import { createRng } from './prng.js';
import { roundRing } from './shapes.js';

export const SURFACE_DEMOS = {
  mud: { seed: 12, flat: [186, 158, 126], line: [62, 44, 32], grain: 9 },
  ice: { seed: 21, flat: [62, 96, 116], line: [224, 236, 240], grain: 5 },
  glaze: { seed: 7, flat: [206, 212, 198], line: [74, 60, 48], grain: 4, size: 120, uneven: 0.5, wiggle: 0.18, wide: 2.6 },
  wax: { seed: 31, flat: [226, 208, 170], line: [44, 58, 104], grain: 8, size: 170, uneven: 0.8, wiggle: 0.5, wide: 3.4 },
  arches: { seed: 5, laying: 'arches', flat: [70, 62, 54], stone: [150, 148, 144], grain: 10 },
  boulders: { seed: 9, laying: 'boulders', flat: [84, 72, 58], stone: [164, 156, 146], grain: 9 },
};

export function surfaceDemo(kind = 'mud', width = 900, height = 900) {
  const o = SURFACE_DEMOS[kind] || SURFACE_DEMOS.mud;
  const [W, H] = [width, height];
  const k = W / 900;
  const [rng, noise] = [createRng(o.seed), createNoise(o.seed)];
  const b = { x: 0, y: 0, w: W, h: H };
  const cloud = (x, y) => 1 + 0.09 * noise.simplex2(x / 240 / k, y / 240 / k) + 0.05 * noise.simplex2(x / 30 / k, y / 30 / k);
  if (o.laying) {
    const size = 100 * k;
    const tone = new Float32Array(W * H);
    const lines = [];
    for (const { poly } of layStones({ x: -size, y: -size, w: W + size * 2, h: H + size * 2 }, { laying: o.laying, size, band: 11, uneven: 0.6, rng })) {
      const body = inset(poly, 6 * k);
      if (body.length < 3) continue;
      const ring = roundRing(body, size * 0.22, { minTurnDeg: 12 });
      lines.push(closed(ring));
      const own = rng.range(0.86, 1.12);
      const ys = ring.map((q) => q[1]);
      const [lo, hi] = [Math.min(...ys), Math.max(...ys)];
      if (hi < 0 || lo > H) continue;
      // Lys ovenfra: steinen er lysest øverst
      fillMask(ring, W, H).forEach((v, i) => {
        if (v) tone[i] = own * (1.08 - 0.2 * ((Math.floor(i / W) - lo) / (hi - lo)));
      });
    }
    return paint(`surface-${kind}`, o, W, H, (p, x, y) => (tone[p] ? o.stone.map((c) => c * tone[p] * cloud(x, y)) : o.flat), { stones: lines });
  }
  if (o.size) {
    // Samme sprekker som i mønsteret «Krakelert glasur og batikk», regnet ut i en ramme på 225 · 225 mm
    const small = { x: 0, y: 0, w: W / (4 * k), h: H / (4 * k) };
    const edge = looseEdge(small, o.size / 4, noise);
    const cracks = growCracks(crackField(edge.box, { inside: edge.inside }), { size: o.size / 4, uneven: o.uneven, wiggle: o.wiggle, rng, noise });
    const net = cracks.map(({ pts }) => pts.map(([x, y]) => [x * 4 * k, y * 4 * k]));
    const dye = strokes(net, W, H, o.wide * k);
    return paint(`surface-${kind}`, o, W, H, (p, x, y) => o.flat.map((c, i) => (c * (1 - dye[p]) + o.line[i] * dye[p]) * cloud(x, y)), { lines: net });
  }
  const rough = roughen({ noise, seed: 4, amount: 9 * k, size: 120 * k, b });
  const lines = kind === 'ice'
    ? iceCracks({ x: 0, y: 0, w: W / (4 * k), h: H / (4 * k) }, { count: 10, bend: 0.2, rng, noise }).map((pl) => pl.map(([x, y]) => [x * 4 * k, y * 4 * k]))
    : splitCells(frame(b), { size: 170 * k, uneven: 0.5, rng }).cuts.map((c) => resample(c.line, 4).map(rough));
  const ink = strokes(lines, W, H, (kind === 'ice' ? 1.8 : 3.6) * k);
  return paint(`surface-${kind}`, o, W, H, (p, x, y) => o.flat.map((c, i) => (c * (1 - ink[p]) + o.line[i] * ink[p]) * cloud(x, y)), { lines });
}
