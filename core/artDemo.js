// core/artDemo.js
// Testbilder for «Statuer», «Malerier» og «Gitterverk», regnet ut av programmet selv. Hodet i marmor bygger på en av de innebygde statuene (CC0, se generators/credits.js).

import { paint } from './cutDemo.js';
import { valueAt } from './heightField.js';
import { fillMask } from './leafDemo.js';
import { LATTICES } from './lattice.js';
import { darkness, lightFrom } from './light.js';
import { createNoise } from './noise.js';
import { createRng } from './prng.js';
import { rasterScene, SCENES } from './paintScenes.js';
import { formField, formRegions } from './strokeForm.js';
import { realStatue } from './realStatues.js';

export const ART_DEMOS = {
  /** Hode i marmor mot en rolig, mørk bakgrunn: bygd opp igjen fra lys og skygge i en av de innebygde statuene */
  stoneHead(W, H) {
    const s = realStatue('head');
    const k = H * 0.9;
    const [x0, y0] = [(W - k * s.w) / 2, H * 0.05];
    return paint('art-stoneHead', { seed: 4, grain: 5 }, W, H, (p, x, y) => {
      const t = s.tone((x - x0) / k, (y - y0) / k);
      if (t < 0) return [46 + y / 40, 54 + y / 40, 62 + y / 40];
      const l = 1.08 - t * 1.25;
      return [214 * l, 208 * l, 196 * l];
    }, {});
  },
  /** Stilleben i maling, med synlige penselstrøk */
  paintedStill(W, H) {
    const rng = createRng(12);
    const noise = createNoise(12);
    const b = { x: 0, y: 0, w: W, h: H };
    const v = (m, s) => m + s * rng.range(-0.7, 0.7);
    const g = rasterScene(SCENES.still(b, { v, rng, noise }), b, 1, 0.2);
    return paint('art-paintedStill', { seed: 12, grain: 4 }, W, H, (p, x, y) => {
      // Strøkene drar fargen litt sidelengs, og lerretet er ikke helt jevnt
      const [u, w] = [x + 2.5 * noise.simplex2(x / 14, y / 5), y + 2.5 * noise.simplex2(x / 5 + 30, y / 14)].map((q, k) => Math.max(0, Math.min((k ? H : W) - 1, Math.round(q))));
      const o = w * g.W + u;
      const s = 255 * (1 + 0.05 * noise.simplex2(x / 26, y / 3.5) + 0.05 * noise.simplex2(x / 190, y / 190));
      return [g.R[o] * s, g.G[o] * s, g.B[o] * s];
    }, {});
  },
  /** Blyglass med lys gjennom, og mørkt bly mellom rutene */
  leadedWindow(W, H) {
    const noise = createNoise(21);
    const rng = createRng(21);
    const strokes = LATTICES.flower({ x: 30, y: 30, w: W - 60, h: H - 60 }, { r: 6, size: 80, rng, v: (m, s) => m + s * rng.range(-0.5, 0.5) });
    const g = formField(strokes, { cell: 2, reach: 6 });
    const colours = [[196, 62, 48], [62, 112, 168], [226, 178, 74], [92, 148, 96], [232, 226, 204]];
    const glass = new Uint8Array(W * H).fill(4);
    formRegions(g, 0, 20).flatMap(([, ...holes]) => holes).forEach((ring, i) => fillMask(ring, W, H).forEach((v, o) => { if (v) glass[o] = (i * 3 + 1) % 5; }));
    return paint('art-leadedWindow', { seed: 21, grain: 6 }, W, H, (p, x, y) => {
      const lead = x < g.b.x || y < g.b.y || x > g.b.x + g.b.w || y > g.b.y + g.b.h ? 0 : Math.max(0, Math.min(1, valueAt(g, x, y) / 2 + 0.5));
      const lit = 1 + 0.12 * noise.simplex2(x / 60, y / 60) + 0.05 * noise.simplex2(x / 9, y / 9);
      return colours[glass[p]].map((c, k) => c * lit * (1 - lead) + [38, 38, 42][k] * lead);
    }, {});
  },
};

export const artDemo = (kind, width = 840, height = 840) => ART_DEMOS[kind](width, height);
