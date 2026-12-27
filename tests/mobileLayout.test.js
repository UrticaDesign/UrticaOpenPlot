import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PANEL_TABS } from '../core/mobileLayout.js';

const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const html = read('index.html');
const sketch = read('sketch.js');
const placed = Object.values(PANEL_TABS).flat();

test('mobil: hver del av panelet hører til en fane, så ingenting forsvinner', () => {
  const themes = [...sketch.slice(sketch.indexOf('const PANEL_THEMES'), sketch.indexOf('function arrangeThemes')).matchAll(/\{ id: '(\w+)'/g)].map((m) => `theme-${m[1]}`);
  assert.ok(themes.length >= 6);
  // Seksjoner som flyttes inn i et tema av arrangeThemes, eller står inne i en annen del
  const inTheme = new Set([...sketch.matchAll(/ids: \[([^\]]*)\]/g)].flatMap((m) => [...m[1].matchAll(/'([\w-]+)'/g)].map((x) => x[1])));
  const adjust = html.slice(html.indexOf('id="theme-algo"'), html.indexOf('id="global-params"'));
  const top = [...html.matchAll(/<(?:section|details) class="(?:group|theme)[^"]*" id="([\w-]+)"/g)].map((m) => m[1])
    .filter((id) => !inTheme.has(id) && (id === 'theme-algo' || !adjust.includes(`id="${id}"`)));
  for (const id of [...top, ...themes]) assert.ok(placed.includes(id), `#${id} mangler i PANEL_TABS`);
  assert.equal(new Set(placed).size, placed.length);
});

test('mobil: hver fane har en knapp', () => {
  assert.deepEqual([...html.matchAll(/data-go="(\w+)"/g)].map((m) => m[1]), Object.keys(PANEL_TABS));
});

test('mobil: knappene som er skjult i topplinjen, finnes i menyen «Last ned»', () => {
  for (const k of ['svg', 'pdfSettings', 'png']) assert.match(html, new RegExp(`data-export="${k}"`));
});

test('mobil og nettbrett: ingen del av panelet skjules av fanene, som er snarveier i panelets rekkefølge', () => {
  assert.doesNotMatch(read('style.css'), /data-ptab|\[data-tab/);
  const order = [...sketch.slice(sketch.indexOf('const PANEL_THEMES'), sketch.indexOf('function arrangeThemes')).matchAll(/\{ id: '(\w+)'/g)].map((m) => `theme-${m[1]}`);
  const tabOf = (id) => Object.values(PANEL_TABS).findIndex((ids) => ids.includes(id));
  const seen = order.map(tabOf);
  assert.deepEqual(seen, [...seen].sort((a, b) => a - b));
});
