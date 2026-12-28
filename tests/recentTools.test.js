// «Sist brukt» i velgeren: ta bort én eller alle, og hente dem tilbake
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RECENT_MAX, dropRecent, swapGone, useRecent } from '../core/recentTools.js';

const list = ['a', 'b', 'c', 'd'];

test('en tas bort, og kommer tilbake på samme plass', () => {
  const [next, gone] = dropRecent(list, [], ['c']);
  assert.deepEqual(next, ['a', 'b', 'd']);
  assert.deepEqual(swapGone(next, gone, []), list);
  assert.deepEqual(swapGone(list, [], gone), next);
});

test('alle tas bort, og kommer tilbake i samme rekkefølge', () => {
  const [next, gone] = dropRecent(list, [], list);
  assert.deepEqual(next, []);
  assert.deepEqual(swapGone(next, gone, []), list);
});

test('to steg angres ett om gangen', () => {
  const [one, g1] = dropRecent(list, [], ['b']);
  const [two, g2] = dropRecent(one, g1, ['a']);
  assert.deepEqual(two, ['c', 'd']);
  assert.deepEqual(swapGone(two, g2, g1), one);
  assert.deepEqual(swapGone(one, g1, []), list);
});

test('en tegning som brukes igjen, står først og er ikke lenger borte', () => {
  const [next, gone] = dropRecent(list, [], ['c']);
  assert.deepEqual(useRecent(next, gone, 'c'), [['c', 'a', 'b', 'd'], []]);
  assert.equal(useRecent(['1', '2', '3', '4', '5', '6'], [], '7')[0].length, RECENT_MAX);
});
