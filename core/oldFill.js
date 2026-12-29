// core/oldFill.js
// «Håndtegnet» ble standardfyllet 28. desember 2026 (Urtica: «Håndtegnet fyll må være standard og må kunne endres»).
// Oppsett, lenker og koder fra før den dagen kan mangle fyllet, fordi det var likt standarden. De får den gamle
// standarden, så tegningen ser ut som da den ble laget. DOM-fri.

/** Fyllet verktøyene startet med før. */
export const OLD_FILLS = {
  textImage: { letterFill: 'parallel' },
  truchet: { fillPattern: 'parallel' },
  wood: { woodFill: 'parallel' },
  voronoi: { cellFillPattern: 'parallel' },
  figureGround: { buildingFillPattern: 'parallel' },
  poster: { titleFill: 'parallel' },
  stone: { thinFill: 'parallel' },
  lowPoly: { fillStyle: 'hatch' },
  vectorize: { fillMode: 'hatch', fillPattern: 'wavy' },
};
export const OLD_GLOBAL_FILL = { fillPattern: 'parallel' };

/** Innstillingene i et lagret oppsett, med det gamle fyllet der oppsettet ikke sier noe om det. */
export const withOldFill = (id, params) => (Object.hasOwn(OLD_FILLS, id) ? { ...OLD_FILLS[id], ...params } : params);

/**
 * Det nettleseren husker fra forrige økt: verktøy som ikke er i tegningen nå, får det nye fyllet når brukeren ikke har
 * valgt fyll selv. inUse: verktøyene i tegningen, som blir stående. userSet: { id: [nøkler brukeren har endret] }.
 */
export function renewFills(paramsByGenerator, userSet, inUse, defaultsOf, table = OLD_FILLS) {
  for (const [id, old] of Object.entries(table)) {
    const p = paramsByGenerator[id];
    if (!p || inUse.has(id) || Object.keys(old).some((k) => userSet?.[id]?.includes(k))) continue;
    if (Object.entries(old).every(([k, v]) => (p[k] ?? v) === v)) for (const k of Object.keys(old)) p[k] = defaultsOf(id)[k];
  }
}
