// Dokumenter som lastes ned har tittelen i filnavnet og i dokumentet (core/documentTitle.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GUIDE_FILES, documentFile, drawingTitle } from '../core/documentTitle.js';
import { GUIDES, guideTitle } from '../tools/build-guide.mjs';
import { exportPDF } from '../core/pdfExporter.js';

test('veiledningene heter det samme som tittelen, og de gamle adressene har samme fil', () => {
  for (const [lang, file] of Object.entries(GUIDE_FILES)) {
    assert.equal(file, documentFile(guideTitle(lang), '', 'pdf'), lang);
    const pdf = fs.readFileSync(`assets/guide/${file}`);
    assert.ok(pdf.equals(fs.readFileSync(`assets/guide/${GUIDES[lang].old}`)), `${lang}: node tools/build-guide.mjs --title`);
  }
});

test('filnavn får programmet, hva det er og navnet', () => {
  assert.equal(documentFile('oppsett', 'Fugl i skog / 2', 'json'), 'UrticaOpenPlot-oppsett-Fugl-i-skog-2.json');
  assert.equal(documentFile('Fargenøkkel', '', 'svg'), 'UrticaOpenPlot-Fargenøkkel.svg');
});

test('tittelen på en tegning har designnavn, delmodul og variant', () => {
  assert.equal(drawingTitle({ designName: ' Uglen ', modules: [{ name: 'Fugler', variant: 'Hubro' }], seed: 7 }), 'Uglen – Fugler: Hubro – seed 7');
  assert.equal(drawingTitle({ modules: [{ name: 'A' }, { name: 'A' }, { name: 'B' }] }), 'A + B');
});

test('PDF fra programmet viser tittelen i stedet for filnavnet', () => {
  const bytes = exportPDF({ layers: [], paper: { widthMm: 100, heightMm: 100, boundsMm: { x: 0, y: 0, w: 100, h: 100 } }, title: 'Løv – č', drawingOnly: true });
  const s = Buffer.from(bytes).toString('latin1');
  assert.match(s, /\/DisplayDocTitle true/);
  const hex = /\/Title <FEFF([0-9A-F]+)>/.exec(s)[1];
  assert.equal(Buffer.from(hex, 'hex').swap16().toString('utf16le'), 'Løv – č – UrticaOpenPlot');
});
