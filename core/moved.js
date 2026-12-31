// core/moved.js
// Tegningene som er sporet fra gamle bøker, ligger i UrticaOpenDrawing siden 31. desember 2026 (Urtica: «ingen arter som er
// flyttet skal bli igjen»). Lenker, koder, filer og lagrede oppsett fra før kan fortsatt inneholde dem. Her skilles de ut,
// så de kan sendes videre dit, og resten av tegningen åpnes her. DOM-fritt.

import { compactPreset, encodeCode } from './shareCode.js';

export const DRAWING_URL = 'https://urticadesign.github.io/UrticaOpenDrawing/';

/** Verktøy som er flyttet helt. */
const WHOLE = ['birds', 'mammals', 'insects', 'nettles', 'wildPlants', 'seaLife', 'oldPlates', 'jellyfish'];
/** Verktøy der bare noen av motivene er flyttet: [innstillingen, valgene]. */
const PARTS = {
  leafVeins: ['species', /^traced/], ferns: ['species', /^traced/], shells: ['species', /^traced/], seedHeads: ['species', /^sheaf$/], spiderWeb: ['species', /^dome$/],
  wings: ['species', /^dione$/], rockArt: ['figure', /^tegneby$/], woodCarving: ['carving', /^(meyer|salin)/],
  // Skjeletter som var bygd opp knokkel for knokkel (look: 'built'), blir her. Disse artene har bare en plansje
  skeletons: ['species', /^(lynx|capercaillie|cobra|draco|moonfish|barbel|haddock|brontosaurus|iguanodon|compsognathus|scelidosaurus|hypsilophodon)$/],
};
/** Hjelpere som finnes i begge programmene, og derfor kan følge med tegningen. */
const HELPERS = ['poster', 'penTest'];

export function isMoved(e) {
  if (WHOLE.includes(e?.generatorId)) return true;
  const part = Object.hasOwn(PARTS, e?.generatorId ?? '') ? PARTS[e.generatorId] : null;
  if (!part || e.params?.source === 'photo') return false;
  return part[1].test(e.params?.[part[0]]) || (e.generatorId === 'skeletons' && e.params?.look === 'plate');
}

const only = (preset, list) => {
  const { stack, ...base } = preset;
  return { ...base, generatorId: list[0].generatorId, params: list[0].params, ...(list.length > 1 && { stack: list }) };
};

/** Deler et oppsett i det som er flyttet, og det som kan åpnes her: { moved, rest }. Den ene kan være null. */
export function splitMoved(preset) {
  const list = Array.isArray(preset?.stack) && preset.stack.length > 1 ? preset.stack : [{ generatorId: preset?.generatorId, params: preset?.params }];
  const gone = list.filter(isMoved);
  if (!gone.length) return { moved: null, rest: preset };
  const here = list.filter((e) => !isMoved(e));
  if (here.every((e) => HELPERS.includes(e.generatorId))) return { moved: preset, rest: null };
  return { moved: only(preset, gone), rest: only(preset, here) };
}

/** Lenken som åpner tegningen i UrticaOpenDrawing. Alt skrives ut, for standardverdiene kan være andre der. */
export async function drawingLink(preset, globalDefaults) {
  return `${DRAWING_URL}#k=${(await encodeCode(compactPreset(preset, () => ({}), globalDefaults))).slice(5)}`;
}
