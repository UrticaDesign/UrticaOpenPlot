// core/tracedData.js
// Data for sporede tegninger (fugler, gamle plansjer …) som hentes først når de velges. DOM-fri.
// Hvert motiv er en egen fil på noen hundre kB. Ble alle lastet ved start, måtte et første besøk vente på alle sammen.
//
// Slik får et verktøy dette:
//   1. legg filene i core/<mappe>/<motiv>.js med `export default { … }`, og mappen i FOLDERS under
//   2. sett meta.traced = { folder: '<mappe>', key: '<innstillingen som velger motivet>' }
//      Heter filene noe annet enn valgene: files: { valg: 'fil' }. Trengs de bare noen ganger: when: (p) => …
//      Bruker ett valg flere motiver samtidig: more: (p) => [valg, …], så de hentes sammen
//   3. les dataene i generate() med tracedData('<mappe>', motiv), eller fra en samling laget med tracedSet()
//   4. legg mappen i `tracedDirs` i tools/build-sw.mjs, så filene lagres for bruk uten nett
// Alt annet (navn, etiketter, om et felt skal vises) må ligge i verktøyet selv, ikke i dataene.
//
// Pipelinen er synkron. Mangler et motiv, kaster tracedData() en MissingTraced; withTraced() henter det og kjører på
// nytt. Da virker det også der motivet er gjemt i en plakat, en kalender, et lag eller en serie.

import { seriesOn } from './series.js';

/** Beskjeden når strekene ikke lot seg hente. Vises over arket. */
export const TRACED_FAILED = 'Tegningen kunne ikke hentes. Sjekk nettforbindelsen. Den hentes igjen når nettet er tilbake, eller når noe velges på nytt.';

const FOLDERS = {
  birds: (id) => import(`./birds/${id}.js`),
  jellyfishPlates: (id) => import(`./jellyfishPlates/${id}.js`),
  insects: (id) => import(`./insects/${id}.js`),
  mammals: (id) => import(`./mammals/${id}.js`),
  leafPlates: (id) => import(`./leafPlates/${id}.js`),
  plantPlates: (id) => import(`./plantPlates/${id}.js`),
  shellPlates: (id) => import(`./shellPlates/${id}.js`),
  plates: (id) => import(`./plates/${id}.js`),
  seaPlates: (id) => import(`./seaPlates/${id}.js`),
  skeletonPlates: (id) => import(`./skeletonPlates/${id}.js`),
  statues: (id) => import(`./statues/${id}.js`),
};

const ready = new Map(); // 'birds/tufted' -> dataene
const loading = new Map(); // det samme -> promise

export class MissingTraced extends Error {
  constructor(folder, id) {
    super(`Dataene til ${folder}/${id} er ikke hentet. Kjør pipelinen gjennom withTraced(), eller kall loadTraced() først.`);
    this.name = 'MissingTraced';
    this.traced = [folder, id];
  }
}

/** Dataene til et motiv. Kaster MissingTraced når de ikke er hentet ennå. */
export function tracedData(folder, id) {
  const data = ready.get(`${folder}/${id}`);
  if (!data) throw new MissingTraced(folder, id);
  return data;
}

/** En samling { valg: data } der dataene slås opp først når et valg leses. Navnene kan leses uten at noe er hentet.
 * `files` er en liste med navn, eller { valg: 'fil' } når filene heter noe annet enn valgene. */
export function tracedSet(folder, files) {
  const pairs = Array.isArray(files) ? files.map((id) => [id, id]) : Object.entries(files);
  return Object.freeze(Object.defineProperties({}, Object.fromEntries(pairs.map(([id, file]) => [id, { enumerable: true, get: () => tracedData(folder, file) }]))));
}

/** Henter dataene til et motiv. Navnet kan komme fra en fil eller en lenke, så bare enkle navn slipper gjennom. */
export function loadTraced(folder, id) {
  const name = `${folder}/${id}`;
  if (ready.has(name)) return Promise.resolve(ready.get(name));
  if (!Object.hasOwn(FOLDERS, folder) || !/^[a-zA-Z0-9]+$/.test(id)) return Promise.reject(new Error(TRACED_FAILED));
  if (!loading.has(name)) {
    const job = FOLDERS[folder](id)
      // Noen nettlesere husker at en modul ikke lot seg hente. En ny adresse gir et nytt forsøk
      .catch(() => import(new URL(`./${name}.js?retry=${Date.now()}`, import.meta.url).href))
      .then((m) => (ready.set(name, m.default), m.default))
      .catch(() => Promise.reject(new Error(TRACED_FAILED)))
      .finally(() => loading.delete(name));
    loading.set(name, job);
  }
  return loading.get(name);
}

/** Filen til et valg (meta.traced), eller undefined når valget ikke er sporet. */
export const tracedFile = (t, id) => (t.files ? (Object.hasOwn(t.files, id) ? t.files[id] : undefined) : id);

/** Motivene lagene kommer til å bruke, så de hentes samtidig i stedet for ett om gangen. */
function expected(entries, globals) {
  const out = [];
  for (const { generator, params } of entries) {
    const t = generator?.meta.traced;
    if (!t || (t.when && !t.when(params ?? {}))) continue;
    const { options } = generator.meta.params.find((d) => d.key === t.key);
    // En serie viser et nytt motiv i hver rute, vanligvis høyst tolv
    const ids = seriesOn(globals) ? [params?.[t.key], ...options.slice(0, 12)] : [params?.[t.key]];
    if (t.more) ids.push(...t.more(params ?? {}));
    for (const id of new Set(ids)) {
      const file = options.includes(id) && tracedFile(t, id);
      if (file) out.push([t.folder, file]);
    }
  }
  return out;
}

/** Kjører run() (synkron) og henter dataene den trenger. `entries` er lagene: [{ generator, params }]. */
export async function withTraced(entries, globals, run) {
  const first = expected(entries, globals);
  if (first.length) await Promise.all(first.map(([folder, id]) => loadTraced(folder, id)));
  for (;;) {
    try {
      return run();
    } catch (err) {
      if (!(err instanceof MissingTraced)) throw err;
      await loadTraced(...err.traced);
    }
  }
}
