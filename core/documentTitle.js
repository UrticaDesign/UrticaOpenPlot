// core/documentTitle.js
// Titler på dokumenter som lastes ned (Urtica 31. des.): «dokumenter som nedlastes overalt i dette prosjektet må få
// titlen på seg». Tittelen skal stå i filnavnet, i dokumentets egen tittel (fanen og fil-listen) og på første side.
// DOM-fritt, så det kan brukes både i appen, i byggeverktøyene og i tester.

/**
 * Veiledningen på hvert språk: UrticaOpenPlot-<tittelen i docs/guide/<språk>.md>.pdf i assets/guide.
 * tests/documentTitle.test.js kontrollerer at navnet følger tittelen.
 */
export const GUIDE_FILES = {
  nb: 'UrticaOpenPlot-Brukerveiledning.pdf',
  da: 'UrticaOpenPlot-Brugervejledning.pdf',
  en: 'UrticaOpenPlot-User-guide.pdf',
  sv: 'UrticaOpenPlot-Bruksanvisning.pdf',
  de: 'UrticaOpenPlot-Benutzeranleitung.pdf',
};

/** Tittelen i selve dokumentet: «UrticaOpenPlot – Brukerveiledning». */
export const documentTitle = (title) => `UrticaOpenPlot – ${title}`;

/** Filnavn på en fil ved siden av tegningen: UrticaOpenPlot-<hva det er>-<navn>.<ext>. Navnet beholdes lesbart. */
export function documentFile(what, name, ext) {
  const safe = (s) => String(s ?? '').normalize('NFC').replace(/[^\p{L}\p{N}\-]+/gu, '-').replace(/-{2,}/g, '-').replace(/^-|-$/g, '');
  return `${['UrticaOpenPlot', safe(what), safe(name).slice(0, 60).replace(/-$/, '')].filter(Boolean).join('-')}.${ext}`;
}

/**
 * Tittelen på en tegning: «Fugl i skog – Fugler: Hubro – seed 12».
 * modules: [{ name, variant }] på valgt språk, ett per lag. Like deler nevnes én gang.
 */
export function drawingTitle({ designName = '', modules = [], seed = '' }) {
  const parts = [...new Set(modules.map(({ name, variant }) => (variant && variant !== name ? `${name}: ${variant}` : name)))];
  return [String(designName).trim(), parts.join(' + '), seed === '' ? '' : `seed ${seed}`].filter(Boolean).join(' – ');
}
