// Morsekode: lukene måles i tegningen, og koden leses tilbake til tekst. Prikk 1, strek 3, luker 1, 3 og 7.
import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultParams, getGenerator } from '../generators/index.js';
import { generate, MORSE } from '../generators/morseCode.js';

const G = getGenerator('morseCode');
const bounds = { x: 10, y: 10, w: 277, h: 190 };
const LETTER = Object.fromEntries(Object.entries(MORSE).reverse().map(([c, code]) => [code, c]));
const long = (pl) => pl.slice(1).reduce((l, q, i) => l + Math.hypot(q[0] - pl[i][0], q[1] - pl[i][1]), 0);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Leser tegnene i den rekkefølgen de står. Ny linje når neste tegn står på en annen rad eller ring. */
function readBack(layout, params, unit) {
  const marks = generate({ boundsMm: bounds, params: { ...defaultParams(G), layout, markStyle: 'lines', autoSize: false, unitMm: unit, ...params } })[0].polylines;
  const mid = [bounds.x + bounds.w / 2, bounds.y + bounds.h / 2];
  const line = (q) => (layout === 'rows' ? q[1] : layout === 'rings' ? dist(q, mid) : 0);
  const gaps = new Set();
  const rows = [''];
  marks.forEach((pl, i) => {
    const units = long(pl) / unit;
    const kind = Math.round(units);
    assert.ok([1, 3].includes(kind) && Math.abs(units - kind) < 0.05, `tegn på ${units} enheter`);
    const prev = marks[i - 1];
    if (prev && Math.abs(line(prev.at(-1)) - line(pl[0])) > unit) rows.push('');
    else if (prev) {
      const gap = dist(prev.at(-1), pl[0]) / unit;
      const near = Math.round(gap);
      assert.ok([1, 3, 7].includes(near) && Math.abs(gap - near) < 0.2, `${layout}: luke på ${gap} enheter`);
      gaps.add(near);
      rows[rows.length - 1] += { 1: '', 3: ' ', 7: ' / ' }[near];
    }
    rows[rows.length - 1] += kind === 3 ? '-' : '.';
  });
  const text = rows.map((r) => r.split(' / ').map((w) => w.split(' ').map((c) => LETTER[c]).join('')).join(' ')).join(' ');
  return { text, gaps: [...gaps].sort(), marks };
}

test('lukene er 1, 3 og 7 enheter, og teksten kan leses tilbake, i rader, ringer og spiral', () => {
  const text = 'dette er en test på æ ø å 2026';
  for (const layout of ['rows', 'rings', 'spiral']) {
    const r = readBack(layout, { text, innerRadiusPct: 40 }, 1.5);
    assert.deepEqual(r.gaps, [1, 3, 7], layout);
    assert.equal(r.text, text.toUpperCase().replace('Æ', LETTER[MORSE.Æ]).replace('Ø', LETTER[MORSE.Ø]), layout);
  }
});

test('gjentatt tekst i ringer: også der ringen møter seg selv, er luken minst 7 enheter', () => {
  const unit = 2;
  const { marks } = readBack('rings', { text: 'dette er en test', repeat: true, innerRadiusPct: 40 }, unit);
  const mid = [bounds.x + bounds.w / 2, bounds.y + bounds.h / 2];
  const rings = new Map();
  for (const pl of marks) {
    const r = dist(pl[0], mid).toFixed(0);
    rings.set(r, [...(rings.get(r) ?? []), pl]);
  }
  assert.ok(rings.size > 5);
  for (const [r, list] of rings) {
    const [a, b] = [list.at(-1).at(-1), list[0][0]].map(([x, y]) => Math.atan2(y - mid[1], x - mid[0]));
    const gap = ((((b - a) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) * Number(r);
    assert.ok(gap > 6.8 * unit, `ring ${r}: ${gap / unit} enheter`);
  }
});

test('hver kode hører til ett tegn, bortsett fra bokstaver som er like på nordisk og tysk', () => {
  const seen = {};
  for (const [c, code] of Object.entries(MORSE)) (seen[code] ??= []).push(c);
  assert.deepEqual(Object.values(seen).filter((l) => l.length > 1), [['Æ', 'Ä'], ['Ø', 'Ö']]);
});
