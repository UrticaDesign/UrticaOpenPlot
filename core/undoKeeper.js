// core/undoKeeper.js
// Angre for det som er for stort til å skrives som tekst: bildet, viskelæret, penselen, lyd, modeller, filer og skrift.
// Hvert steg i historikken har bare et nummer per slag («kept»). Selve innholdet ligger her, én gang, så lenge et steg viser til det.
// Ren JS, ingen DOM.

const START = '{"kept":';

/** Numrene i et steg. Steget er teksten fra snapState i sketch.js, og «kept» står alltid først. */
export function keptOf(snap) {
  return snap?.startsWith(START) ? JSON.parse(snap.slice(START.length, snap.indexOf('}') + 1)) : {};
}
/** Resten av steget: innstillingene. */
export const settingsOf = (snap) => (snap?.startsWith(START) ? snap.slice(snap.indexOf('}') + 1) : snap);
/** Steget med andre numre. */
export const withKept = (snap, kept) => START + JSON.stringify(kept) + settingsOf(snap);

/**
 * @param {object} kinds  per slag: { get(): liste som endres når innholdet endres, put(liste), size?(liste): byte }
 *   Listen sammenlignes ledd for ledd (===), så innholdet må byttes ut, ikke endres på stedet.
 */
export function createKeeper(kinds) {
  const values = new Map(); // nummer → { kind, value }
  const now = {};
  let next = 1;
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

  function tokens() {
    for (const [kind, k] of Object.entries(kinds)) {
      const value = k.get();
      const cur = values.get(now[kind]);
      if (cur && same(cur.value, value)) continue;
      const old = [...values].find(([, v]) => v.kind === kind && same(v.value, value));
      if (old) now[kind] = old[0];
      else values.set((now[kind] = next++), { kind, value });
    }
    return { ...now };
  }

  return {
    tokens,
    value: (id) => values.get(id)?.value,
    /** Henter fram innholdet numrene viser til. Slag som er like fra før, røres ikke. */
    put(kept) {
      const cur = tokens();
      for (const [kind, id] of Object.entries(kept)) {
        const v = values.get(id);
        if (!v || cur[kind] === id) continue;
        kinds[kind].put(v.value);
        now[kind] = id;
      }
    },
    /** Glemmer innhold ingen steg viser til. */
    prune(snaps) {
      const used = new Set(Object.values(tokens()));
      for (const s of snaps) for (const id of Object.values(keptOf(s))) used.add(id);
      for (const id of [...values.keys()]) if (!used.has(id)) values.delete(id);
    },
    /** Hvor mange byte som holdes bare for historikken (det som er i bruk nå, teller ikke). */
    held() {
      const cur = new Set(Object.values(tokens()));
      let n = 0;
      for (const [id, v] of values) if (!cur.has(id)) n += kinds[v.kind].size?.(v.value) || 0;
      return n;
    },
  };
}

/** En maske uten det tomme foran og bak, så hvert strøk tar liten plass. */
export function packMask(data) {
  let a = 0, b = data.length;
  while (a < b && data[a] === 0) a++;
  while (b > a && data[b - 1] === 0) b--;
  return { from: a, part: data.slice(a, b) };
}
export function unpackMask({ from, part }, data) {
  data.fill(0);
  data.set(part, from);
}

/** Strøk på strøk: hvert ledd peker på det forrige, så «Angre» ved verktøyet og øverst alltid er enige. */
export function addStroke(prev, stroke, max = 20) {
  const [a, b] = [prev?.mask, stroke.mask];
  if (a && a.from === b.from && a.part.length === b.part.length && a.part.every((v, i) => v === b.part[i])) return prev; // ingenting ble endret
  const node = { ...stroke, prev };
  let at = node;
  for (let i = 0; at && i < max; i++) at = at.prev;
  if (at) at.prev = null;
  return node;
}
