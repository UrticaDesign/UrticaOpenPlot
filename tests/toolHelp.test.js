// Alle verktøy skal ha en enkel forklaring som er lukket fra start (Urtica 27. des.). Et nytt verktøy uten forklaring stopper her.
import test from 'node:test';
import assert from 'node:assert/strict';
import { needsAudio } from '../core/audioSampler.js';
import { readFileSync } from 'node:fs';
import { howToUse } from '../core/toolHelp.js';
import { t, LANGS } from '../core/i18n.js';
import { GLOBAL_SECTIONS } from '../core/settings.js';
import { GENERATORS, defaultParams } from '../generators/index.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const foreign = LANGS.filter((l) => l !== 'nb');
const usesImage = (g, p) => (typeof g.meta.usesImage === 'function' ? !!g.meta.usesImage(p) : !!g.meta.usesImage);

test('hver algoritme sier hvordan den brukes, på alle språk', () => {
  for (const g of GENERATORS) {
    const p = { layerCount: 1, ...defaultParams(g) };
    const { source, fields } = howToUse(g, p, usesImage(g, p));
    assert.ok(fields.length >= 2, `${g.meta.id}: bare ${fields.length} felt å begynne med`);
    if (usesImage(g, p) || g.meta.usesMap || needsAudio(g.meta, p) || g.meta.usesVector || g.meta.usesModel) assert.ok(source, `${g.meta.id} sier ikke hva den trenger`);
    if (source) for (const l of foreign) assert.notEqual(t(source, l), source, `${l}: ${source}`);
  }
});

test('hvert panel med innstillinger har en kort forklaring (about)', () => {
  for (const s of GLOBAL_SECTIONS) {
    assert.ok(s.about, `«${s.title}» mangler about`);
    assert.ok(s.about.length <= 180, `«${s.title}»: ${s.about.length} tegn, høyst 180`);
  }
});

test('hver del av panelet i index.html har en lukket forklaring', () => {
  // Deler som selv er en forklaring eller bare tekst
  const own = new Set(['algo-pick', 'guide-section', 'faq-section', 'privacy-section', 'offline-section', 'credits-section']);
  const parts = [...html.matchAll(/<(section|details) class="group[^"]*" id="([\w-]+)"/g)];
  assert.ok(parts.length > 10);
  parts.forEach((m, i) => {
    const id = m[2];
    if (own.has(id)) return;
    const body = html.slice(m.index, parts[i + 1]?.index ?? html.length);
    assert.match(body, /<details class="(explain|seed-help)"><summary>/, `#${id} mangler forklaring`);
  });
});

test('hver knapp på tegningen sier hva den gjør (title), så «?» kan vise det', () => {
  const tools = html.slice(html.indexOf('<div id="stage-tools"'), html.indexOf('<div id="layer-legend"'));
  const buttons = [...tools.matchAll(/<button [^>]*>/g)].map((m) => m[0]);
  assert.ok(buttons.length > 30);
  for (const b of buttons) assert.match(b, / title="[^"]{4,}"/, b);
  assert.match(tools, /id="btn-stage-help"/);
});
