// core/searchWords.js
// Hverdagsord som ikke står i navnet eller beskrivelsen, så søket i velgeren likevel finner verktøyet.
// Hver rad: ordene på norsk, dansk, engelsk, svensk og tysk, og verktøyene de passer til.

const ROWS = [
  ['mandala mandalas', 'spirograph roseEngine geometricChuck hootNanny modularCircle eidophone chladni'],
  ['spirograf spirograph', 'spirograph cycloidMachine hootNanny'],
  ['ansikt ansigt face ansikte gesicht portrett portræt portrait porträtt porträt selfie', 'photoSketch preciseLines crossHatching spiralPortrait squiggleCam stringArt tspArt halftone scribbleSketch'],
  ['kjæledyr kæledyr pet husdjur haustier hund dog katt kat cat katze', 'photoSketch preciseLines shortStrokes'],
  ['musikk musik music sang song lied', 'audioWave eidophone harmonicSynth morseCode'],
  ['blomst blomster blomma blommor flower flowers blume blumen', 'wildPlants nettles seedHeads phyllotaxis'],
  ['by byer stad city stadt gate gade gata street straße', 'streetMap circleMap skyline cityMap figureGround metroMap'],
  ['skrift bokstaver bogstaver letters lettering bokstäver buchstaben schrift navn namn name', 'textFrame wordPattern poster textImage'],
  ['stoff tekstil textile textil fabric tyg broderi embroidery stickerei quilt sashiko', 'crossStitch shibori mapFill celticKnot'],
  ['uro abstrakt abstract', 'flowField attractors moire opArt substrate'],
  ['illusjon illusion', 'opArt moire'],
  ['kaleidoskop kaleidoscope', 'tessellation spirograph'],
  ['dinosaur dinosaurer dinosaurier dinosaurs', 'skeletons'],
  ['himmel sky himlen verdensrom rymd space weltraum', 'starMap'],
  ['fødselsdag birthday födelsedag geburtstag kort card karte gave gift geschenk', 'poster textFrame calendar circleMap starMap jigsaw'],
];

const words = new Map();
for (const [text, ids] of ROWS) for (const id of ids.split(' ')) words.set(id, `${words.get(id) || ''} ${text}`);

/** Hverdagsordene for et verktøy, eller ''. */
export const extraWords = (id) => words.get(id) || '';
/** Alle id-ene i tabellen, for testen. */
export const extraWordIds = () => [...words.keys()];
