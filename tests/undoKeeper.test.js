// Angre for bildet, maskene og filene (core/undoKeeper.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addStroke, createKeeper, keptOf, packMask, settingsOf, unpackMask, withKept } from '../core/undoKeeper.js';

const snap = (keeper, settings) => JSON.stringify({ kept: keeper.tokens(), ...settings });

test('innhold som byttes ut, får nytt nummer, og kan hentes tilbake', () => {
  let img = { n: 1 }, sound = null;
  const k = createKeeper({ image: { get: () => [img], put: ([v]) => (img = v), size: () => 10 }, audio: { get: () => [sound], put: ([v]) => (sound = v) } });
  const first = img;
  const a = snap(k, { x: 1 });
  assert.equal(snap(k, { x: 1 }), a); // uendret: samme steg
  img = { n: 2 };
  const b = snap(k, { x: 1 });
  assert.notEqual(a, b);
  assert.equal(settingsOf(a), settingsOf(b));
  assert.equal(k.held(), 10);
  k.put(keptOf(a));
  assert.equal(img, first);
  assert.equal(snap(k, { x: 1 }), a);
  k.prune([]);
  assert.equal(k.held(), 0);
  k.put(keptOf(b)); // glemt: det som er der, blir
  assert.equal(img, first);
  assert.equal(withKept(b, keptOf(a)), a);
});

test('masker pakkes uten tap', () => {
  const m = new Float32Array(50);
  m[7] = 0.25; m[31] = -1;
  const p = packMask(m), out = new Float32Array(50).fill(9);
  assert.equal(p.part.length, 25);
  unpackMask(p, out);
  assert.deepEqual(out, m);
  unpackMask(packMask(new Float32Array(50)), out);
  assert.ok(out.every((v) => v === 0));
});

test('strøkene lenkes, tomme strøk hoppes over, og de eldste slippes', () => {
  const mask = (v) => ({ mask: packMask(Uint8Array.from([0, v, 0])) });
  let last = addStroke(null, mask(0));
  assert.equal(addStroke(last, mask(0)), last);
  for (let i = 1; i <= 30; i++) last = addStroke(last, mask(i), 5);
  let n = 0;
  for (let at = last; at.prev; at = at.prev) n++;
  assert.equal(n, 5);
});
