// core/artDemo.js
// Testbilder for «Statuer», «Malerier» og «Gitterverk», regnet ut av programmet selv (ingen foto, ingen kilder å klarere).

import { paint } from './cutDemo.js';
import { darkness, lightFrom } from './light.js';
import { createNoise } from './noise.js';
import { createRng } from './prng.js';
import { rasterScene, SCENES } from './paintScenes.js';
import { bodyOf, sculpt } from './sculpt.js';
import { STATUES, statueSkin } from './statues.js';

export const ART_DEMOS = {
  /** Hestehode i stein, med lys fra venstre og en rolig bakgrunn */
  stoneHorse(W, H) {
    const rng = createRng(4);
    const noise = createNoise(4);
    const v = (m, s) => m + s * rng.range(-0.6, 0.6);
    const k = H * 0.46;
    const g = sculpt(STATUES.horse(v, {}), { box: { x: -0.8, y: -1.03, w: 1.6, h: 2.06 }, cell: 0.006, skin: statueSkin(noise, { natural: 1, age: 0.1 }) });
    const { facing } = bodyOf(g, { x: W / 2, y: H / 2, k });
    const light = lightFrom(300, 38);
    return paint('art-stoneHorse', { seed: 4, grain: 5 }, W, H, (p, x, y) => {
      const q = facing(x, y);
      if (!q) return [46 + y / 40, 54 + y / 40, 62 + y / 40];
      const l = 1.12 - darkness(q.n, light) * 0.86 - q.deep * 6;
      return [206 * l, 200 * l, 188 * l];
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
};

export const artDemo = (kind, width = 840, height = 840) => ART_DEMOS[kind](width, height);
