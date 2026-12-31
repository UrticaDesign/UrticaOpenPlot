// core/toolCloud.js
// Overblikk over alle verktøyene på én gang: ordskyen på hovedsiden (Urtica 31. des.: «en ordsky med verktøy hvor ordene
// er klikkbare»), og ordene som foreslås når et søk ikke gir treff. Uten DOM, så alt kan testes i node.
// Nye verktøy kommer med av seg selv, siden alt leses fra områdene i generators/catalog.js.

import { variantCount, variantGroups, variantLists } from './variants.js';

/** Lange navn kortes ned til det første leddet: «Sjøstjerner, havdyr og alger» → «Sjøstjerner». Korte navn står som de er. */
export function cloudWord(name, max = 20) {
  const short = name.replace(/\s*\(.*$/, '');
  if (short.length <= max) return short;
  return short.split(/[,:]\s|(?<!-) (?:og|och|and|und|&|eller|or|oder) /)[0];
}

/** Størrelsen på et ord, 0–4, etter hvor mange varianter verktøyet har. */
export const cloudSize = (n) => [4, 9, 16, 30].filter((limit) => n >= limit).length;

/** Ordskyen, område for område: [{ name, words: [{ meta, word, full, size }] }]. Samme ord står aldri to ganger i skyen. */
export function toolCloud(areas, tr) {
  const metas = areas.flatMap((a) => a.groups.flatMap((g) => g.items));
  const count = new Map();
  for (const m of metas) count.set(cloudWord(tr(m.name)), (count.get(cloudWord(tr(m.name))) || 0) + 1);
  return areas.map((a) => ({
    name: a.name,
    words: a.groups.flatMap((g) => g.items).map((meta) => {
      const full = tr(meta.name);
      const word = cloudWord(full);
      return { meta, full, word: count.get(word) > 1 ? full.replace(/\s*\(.*$/, '') : word, size: cloudSize(variantCount(meta)) };
    }),
  }));
}

/** Antall bokstaver som må endres, legges til, tas bort eller bytte plass. */
export function editDistance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}

/** Alle ordene i navnene på verktøy, varianter og grupper, slik de skrives på valgt språk. */
export function nameWords(metas, tr) {
  const names = metas.flatMap((m) => [m.name, ...variantLists(m).flatMap((l) => l.items.map((v) => v.name)), ...(variantGroups(m)?.groups || []).map((g) => g.name)]);
  return [...new Set(names.flatMap((n) => tr(n).toLowerCase().match(/\p{L}{4,}/gu) || []))];
}

/** Ordene som ligner mest på det som ble skrevet, for eksempel «harmonigraf» → «harmonograf». */
export function nearWords(query, words, fold, max = 4) {
  const q = fold(query).trim();
  if (q.length < 4 || q.length > 40) return [];
  const allowed = q.length < 7 ? 1 : 2;
  return words
    .map((w) => [w, Math.abs(w.length - q.length) > allowed + 1 ? 99 : editDistance(q, fold(w))])
    .filter(([, d]) => d <= allowed)
    .sort((a, b) => a[1] - b[1])
    .slice(0, max)
    .map(([w]) => w);
}
