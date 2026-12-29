// core/jellyfish.js
// Maneter sporet strek for strek fra gamle pennetegninger som er fri for opphavsrett (Urtica 27. des. 2026: dyr skal
// tegnes etter en ekte original og ikke være stilisert). Ingenting regnes ut her: strekene ligger der tegneren satte
// dem. Dataene lages av tools/trace_jellyfish.py og ligger i core/jellyfishPlates/. De har formen core/tracedPlate.js
// leser: { w, h, lines, groups, joins, near }. Filen til en manet hentes først når den velges (core/tracedData.js). DOM-fri.

import { tracedData } from './tracedData.js';

export const JELLY_KINDS = ['aurelia', 'aureliaUnder', 'cyanea', 'rhizostoma', 'periphylla', 'pleurobrachia'];

/** Strekene til en manet, i motivets egne bildepunkter. */
export function jellyPlate(kind) {
  return tracedData('jellyfishPlates', JELLY_KINDS.includes(kind) ? kind : 'aurelia');
}
