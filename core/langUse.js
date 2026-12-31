// core/langUse.js
// Tegninger med tekst som følger språket (måneder, himmelretninger, bildetekster) må regnes ut på nytt når språket byttes.

/** Algoritmene som får språket (uiLang) og skriver med det. Kartene kommer i tillegg, se drawingUsesLang. */
export const LANG_GENERATORS = new Set(['calendar', 'circleMap', 'penTest', 'planetLoops', 'seismograph', 'starMap', 'textFrame', 'wood', 'stone']);

/** Står det tekst i tegningen som følger språket? metas: algoritmene i bruk. */
export const drawingUsesLang = (globals, metas) =>
  !!globals.showSignature || (!!globals.series && globals.series !== 'none') || metas.some((m) => LANG_GENERATORS.has(m.id) || m.usesMap || m.usesDesign);
