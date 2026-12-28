// core/recentTools.js
// «Sist brukt» i velgeren: listen med id-er, og det som er tatt bort fra den og kan hentes tilbake med Angre. DOM-fritt.
// gone er det som er tatt bort, i rekkefølge: [{ id, at }], der at er plassen den hadde. Listen endres aldri på stedet.

export const RECENT_MAX = 6;

/** Tar bort noen id-er: [ny liste, nytt gone]. */
export function dropRecent(list, gone, ids) {
  const next = [...list];
  const more = [...gone];
  for (const id of ids) {
    const at = next.indexOf(id);
    if (at < 0) continue;
    next.splice(at, 1);
    more.push({ id, at });
  }
  return [next, more];
}

/** Går fra ett gone til et annet (Angre og Gjør om): det som ikke lenger er borte, kommer tilbake på plassen sin. */
export function swapGone(list, from, to) {
  const next = [...list];
  for (const { id, at } of [...from].reverse()) if (!to.some((g) => g.id === id) && !next.includes(id)) next.splice(at, 0, id);
  return next.filter((id) => !to.some((g) => g.id === id)).slice(0, RECENT_MAX);
}

/** En tegning tas i bruk: først i listen, og ikke lenger borte. */
export function useRecent(list, gone, id) {
  return [[id, ...list.filter((x) => x !== id)].slice(0, RECENT_MAX), gone.some((g) => g.id === id) ? gone.filter((g) => g.id !== id) : gone];
}
