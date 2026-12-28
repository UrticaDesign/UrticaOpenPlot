import test from 'node:test';
import assert from 'node:assert/strict';
import { findBackground } from '../core/backgroundCut.js';

/** Bilde med ensfarget bakgrunn; draw(x, y) gir [r, g, b] eller null for bakgrunn. */
function picture(W, H, bg, draw) {
  const data = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const c = draw(x, y) || bg;
      // litt ujevnt lys og korn, som i et foto av papir
      const light = 1 - 0.06 * (x / W) + (((x * 7 + y * 13) % 5) - 2) / 255;
      const i = (y * W + x) * 4;
      data[i] = c[0] * light;
      data[i + 1] = c[1] * light;
      data[i + 2] = c[2] * light;
      data[i + 3] = 255;
    }
  return { data, width: W, height: H };
}
const inDisc = (x, y, cx, cy, r) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
const at = (m, W, x, y) => m[y * W + x];

test('motivet beholdes, og papir, ramme og tekst rundt viskes bort', () => {
  const [W, H] = [600, 400];
  const img = picture(W, H, [244, 240, 228], (x, y) => {
    if (inDisc(x, y, 300, 200, 90)) return inDisc(x, y, 300, 200, 60) ? [238, 236, 226] : [60, 90, 120]; // mørk ring, lyst indre
    const frame = (x >= 20 && x <= 580 && y >= 20 && y <= 380) && !(x >= 23 && x <= 577 && y >= 23 && y <= 377);
    if (frame) return [30, 30, 30]; // lukket ramme
    if (y >= 40 && y <= 44 && x >= 430 && x <= 550 && x % 9 < 5) return [40, 40, 40]; // «tekst»
    if (y >= 196 && y <= 199 && x >= 150 && x <= 215) return [120, 120, 110]; // tynn stråle som henger på motivet
    return null;
  });
  const r = findBackground(img);
  assert.equal(r.ok, true);
  assert.equal(at(r.data, W, 300, 120), 0, 'ringen er motiv');
  assert.equal(at(r.data, W, 300, 200), 0, 'det lyse inne i motivet beholdes');
  assert.equal(at(r.data, W, 170, 198), 0, 'tynn del som henger på motivet beholdes');
  assert.equal(at(r.data, W, 100, 100), 1, 'papiret innenfor rammen viskes');
  assert.equal(at(r.data, W, 5, 5), 1, 'papiret utenfor rammen viskes');
  assert.equal(at(r.data, W, 21, 200), 1, 'rammen viskes');
  assert.equal(at(r.data, W, 432, 42), 1, 'teksten viskes');
  assert.ok(r.removedShare > 0.7 && r.removedShare < 0.9);
});

test('mørk bakgrunn virker også', () => {
  const [W, H] = [300, 300];
  const r = findBackground(picture(W, H, [25, 28, 40], (x, y) => (inDisc(x, y, 150, 150, 70) ? [220, 200, 90] : null)));
  assert.equal(r.ok, true);
  assert.equal(at(r.data, W, 150, 150), 0);
  assert.equal(at(r.data, W, 20, 20), 1);
});

test('en ren strektegning beholder strekene', () => {
  const [W, H] = [400, 300];
  const r = findBackground(picture(W, H, [250, 250, 250], (x, y) => (Math.abs(y - 150 - 40 * Math.sin(x / 30)) < 1.5 && x > 30 && x < 370 ? [0, 0, 0] : null)));
  assert.equal(r.ok, true);
  assert.equal(at(r.data, W, 200, Math.round(150 + 40 * Math.sin(200 / 30))), 0);
  assert.equal(at(r.data, W, 200, 30), 1);
});

test('urolig bakgrunn og tomt ark gir beskjed i stedet for en maske', () => {
  const busy = picture(200, 200, [0, 0, 0], (x, y) => [(x * 37) % 256, (y * 53) % 256, ((x + y) * 29) % 256]);
  assert.deepEqual(findBackground(busy), { ok: false, reason: 'busy' });
  const blank = findBackground(picture(200, 200, [240, 240, 240], () => null));
  assert.equal(blank.ok, false);
});
