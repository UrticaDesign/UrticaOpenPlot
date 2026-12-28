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

test('nedlasting: menyen begynner med SVG, PNG og «PDF med innstillinger»', () => {
  const kinds = [...html.matchAll(/data-export="([\w-]+)"/g)].map((m) => m[1]);
  assert.deepEqual(kinds.slice(0, 3), ['svg', 'png', 'pdfSettings']);
});

test('nedlasting: knappene står i topplinjen, og ingenting flytter dem derfra', () => {
  const top = html.slice(html.indexOf('<header id="topbar">'), html.indexOf('</header>'));
  for (const id of ['btn-svg', 'btn-png', 'btn-pdf', 'btn-export-more', 'export-menu', 'btn-share', 'btn-undo']) assert.ok(top.includes(`id="${id}"`), id);
  const moves = read('core/mobileLayout.js').match(/const MOVES = \[[\s\S]*?\n\];/)[0];
  assert.doesNotMatch(moves, /btn-(svg|png|pdf|export|share|undo|redo)|\.actions|history-actions|topbar/);
});

test('mobil og nettbrett: ingen del av panelet skjules av fanene, som er snarveier i panelets rekkefølge', () => {
  assert.doesNotMatch(read('style.css'), /data-ptab|\[data-tab/);
  const order = [...sketch.slice(sketch.indexOf('const PANEL_THEMES'), sketch.indexOf('function arrangeThemes')).matchAll(/\{ id: '(\w+)'/g)].map((m) => `theme-${m[1]}`);
  const tabOf = (id) => Object.values(PANEL_TABS).findIndex((ids) => ids.includes(id));
  const seen = order.map(tabOf);
  assert.deepEqual(seen, [...seen].sort((a, b) => a - b));
});
