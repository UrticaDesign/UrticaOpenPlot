// Lager sw.js (tjenestearbeider for den installerbare nett-appen) med liste over alle filene appen trenger.
// Kjør etter endringer i koden: node tools/build-sw.mjs
// Versjonen er en hash av filinnholdet, så en ny versjon av appen gir ny hurtigbuffer og gammel slettes.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { GUIDES } from './build-guide.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const include = ['index.html', 'style.css', 'sketch.js', 'feedback.config.js', 'manifest.webmanifest', 'LICENSE'];
const dirs = ['core', 'generators', 'i18n', 'vendor', 'assets/icon', 'docs/guide/thumbs', 'assets/variants'];
const extra = ['assets/urtica-design-logo.png', 'assets/demo-ammonite.jpg'];
// Veiledningen har sitt eget lager: PDF-ene er store og hentes bare på nytt når de er endret
const guides = Object.values(GUIDES).map((g) => `assets/guide/${g.file}`).filter((f) => fs.existsSync(path.join(root, f)));
const guideHash = crypto.createHash('sha256');
for (const f of guides) guideHash.update(f).update(fs.readFileSync(path.join(root, f)));
// Kartfilene hentes først når et område velges. Hver fil får en kode av innholdet i adressen, så en ny fil aldri
// forveksles med en gammel som nettleseren har lagret
const maps = Object.fromEntries(
  fs.readdirSync(path.join(root, 'assets/maps')).sort().map((f) => [f, crypto.createHash('sha256').update(fs.readFileSync(path.join(root, 'assets/maps', f))).digest('hex').slice(0, 12)])
);
const MAP_FILES_JS = 'core/mapFiles.js';
const mapFilesJs = `// Laget av tools/build-sw.mjs. Ikke rediger for hånd.
// Kode av innholdet i hver fil i assets/maps/. Den står i adressen når filen hentes (core/mapFetcher.js).
export const MAP_FILES = ${JSON.stringify(maps, null, 2).replace(/"/g, "'")};
`;
const checking = process.argv.includes('--check');
if (!checking) fs.writeFileSync(path.join(root, MAP_FILES_JS), mapFilesJs);
// Data for sporede tegninger (core/tracedData.js) hentes først når motivet velges. Hver fil lagres for seg, med en kode av
// innholdet, så en ny utgave av programmet bare henter dem som er nye eller endret
const tracedDirs = ['core/birds', 'core/insects', 'core/jellyfishPlates', 'core/leafPlates', 'core/mammals', 'core/plantPlates', 'core/plates', 'core/seaPlates', 'core/shellPlates', 'core/skeletonPlates', 'core/statues'];
const traced = Object.fromEntries(
  tracedDirs.flatMap((d) => fs.readdirSync(path.join(root, d)).sort().map((f) => `${d}/${f}`)).map((f) => [f, crypto.createHash('sha256').update(fs.readFileSync(path.join(root, f))).digest('hex').slice(0, 12)])
);
const files = [...include];
const walk = (d) => {
  for (const name of fs.readdirSync(path.join(root, d)).sort()) {
    const rel = `${d}/${name}`;
    const st = fs.statSync(path.join(root, rel));
    if (tracedDirs.includes(rel)) continue;
    if (st.isDirectory()) walk(rel);
    else if (/\.(js|mjs|json|png|jpg|webp|ico|txt)$/.test(name)) files.push(rel);
  }
};
for (const d of dirs) walk(d);
for (const f of extra) if (fs.existsSync(path.join(root, f))) files.push(f);
const guideVersion = guideHash.digest('hex').slice(0, 12);
// core/version.js og version.json lages her og holdes utenfor hashen (de inneholder den)
const VERSION_JS = 'core/version.js';
const hash = crypto.createHash('sha256');
for (const f of files) if (f !== VERSION_JS) hash.update(f).update(fs.readFileSync(path.join(root, f)));
hash.update(guideVersion).update(JSON.stringify(traced));
const version = hash.digest('hex').slice(0, 12);
// Datoen for utgaven beholdes så lenge innholdet er det samme, ellers settes den til nå
let built = new Date().toISOString().slice(0, 16) + 'Z';
try {
  const old = fs.readFileSync(path.join(root, VERSION_JS), 'utf8');
  const v = /APP_VERSION = '([0-9a-f]+)'/.exec(old)?.[1];
  const d = /APP_BUILT = '([^']+)'/.exec(old)?.[1];
  if (v === version && d) built = d;
} catch {}
const versionJs = `// Laget av tools/build-sw.mjs. Ikke rediger for hånd.
// Utgaven av UrticaOpenPlot: vises i panelet og brukes til å se etter nye utgaver.
export const APP_VERSION = '${version}';
export const APP_BUILT = '${built}';
`;
const versionJson = JSON.stringify({ version, built }) + '\n';
if (!files.includes(VERSION_JS)) files.push(VERSION_JS);

const sw = `// Laget av tools/build-sw.mjs. Ikke rediger for hånd.
// Tjenestearbeider for UrticaOpenPlot som installert nett-app: lagrer programfilene i nettleseren,
// så appen starter og virker uten nett. Ingenting sendes noe sted; filene hentes bare fra der appen ligger.
const VERSION = '${version}';
const CACHE = 'urtica-openplot-' + VERSION;
const RUNTIME = 'urtica-openplot-data';
// Veiledningen (PDF) ligger i et eget lager og hentes bare på nytt når den er endret
const GUIDE = 'urtica-openplot-guide-${guideVersion}';
const GUIDES = ${JSON.stringify(guides, null, 0).replace(/","/g, '",\n  "')};
const FILES = ${JSON.stringify(['./', ...files], null, 0).replace(/","/g, '",\n  "')};
// Kartfilene med kode av innholdet: de lagres når et område brukes, og bare så lenge innholdet er det samme
const MAPS = ${JSON.stringify(maps, null, 0).replace(/","/g, '",\n  "')};
// Strekene i de sporede tegningene, også med kode av innholdet. De har sitt eget lager, som følger med til neste utgave
const TRACED_CACHE = 'urtica-openplot-traced';
const TRACED = ${JSON.stringify(traced, null, 0).replace(/","/g, '",\n  "')};
const tracedName = (url) => {
  const f = new URL(url).href.slice(self.registration.scope.length).split('?')[0];
  return new URL(url).href.startsWith(self.registration.scope) && Object.hasOwn(TRACED, f) ? f : null;
};
const tracedKey = (f) => f + '?v=' + TRACED[f];
/** Henter en datafil fra nettet og lagrer den når innholdet er det denne utgaven venter. */
async function fetchTraced(f) {
  const res = await fetch(tracedKey(f));
  if (res.ok && (await codeOf(res.clone())) === TRACED[f]) await (await caches.open(TRACED_CACHE)).put(tracedKey(f), res.clone());
  return res;
}
/** Lagrer alle datafilene for bruk uten nett, noen få om gangen, så resten av siden ikke må vente på dem. */
async function storeTraced() {
  const c = await caches.open(TRACED_CACHE);
  const missing = [];
  for (const f of Object.keys(TRACED)) if (!(await c.match(tracedKey(f)))) missing.push(f);
  const next = async () => {
    for (let f = missing.shift(); f; f = missing.shift()) await fetchTraced(f).catch(() => {}); // hentes ellers når den trengs
  };
  await Promise.all([next(), next(), next()]);
}
/** Sletter datafiler som er tatt ut eller endret. */
async function tidyTraced() {
  const c = await caches.open(TRACED_CACHE);
  const keep = new Set(Object.keys(TRACED).map((f) => new URL(tracedKey(f), self.registration.scope).href));
  for (const req of await c.keys()) if (!keep.has(req.url)) await c.delete(req);
}
const mapName = (url) => /\\/assets\\/maps\\/([^/]+)$/.exec(new URL(url).pathname)?.[1];
async function codeOf(res) {
  const sum = await crypto.subtle.digest('SHA-256', await res.arrayBuffer());
  return [...new Uint8Array(sum)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 12);
}

// Rydder i lagrede data etter en oppdatering: kartfiler som er endret siden sist, slettes, og de andre beholdes
async function tidyData() {
  const c = await caches.open(RUNTIME);
  for (const req of await c.keys()) {
    const name = mapName(req.url);
    if (!name) {
      if (new URL(req.url).pathname.includes('/offline/')) await c.delete(req);
      continue;
    }
    const url = new URL('assets/maps/' + name + '?v=' + MAPS[name], self.registration.scope).href;
    if (req.url === url) continue;
    const res = await c.match(req);
    if (MAPS[name] && res && !(await c.match(url)) && (await codeOf(res.clone())) === MAPS[name]) await c.put(url, res);
    await c.delete(req);
  }
}

self.addEventListener('install', (e) => {
  e.waitUntil(
    (async () => {
      const c = await caches.open(CACHE);
      // Hver fil hentes med ?v=versjon og cache: 'reload', så verken nettleseren eller GitHub Pages sitt
      // mellomlager kan gi en eldre fil. Da er alle filene garantert fra samme utgave.
      await Promise.all(
        FILES.map(async (f) => {
          const res = await fetch(new Request(f + (f.includes('?') ? '&' : '?') + 'v=' + VERSION, { cache: 'reload' }));
          if (!res.ok) throw new Error(f + ': ' + res.status);
          await c.put(f, res);
        })
      );
      // Mangler en PDF, installeres appen likevel. Den hentes da fra nettet når den trengs
      const g = await caches.open(GUIDE);
      await Promise.all(
        GUIDES.map(async (f) => {
          try {
            if (await g.match(f)) return;
            const res = await fetch(new Request(f + '?v=${guideVersion}', { cache: 'reload' }));
            if (res.ok) await g.put(f, res);
          } catch {
            /* hentes neste gang */
          }
        })
      );
      await storeTraced();
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (k.startsWith('urtica-openplot-') && k !== CACHE && k !== RUNTIME && k !== GUIDE && k !== TRACED_CACHE) await caches.delete(k);
      await tidyData().catch(() => {});
      await tidyTraced().catch(() => {});
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'version') e.source?.postMessage({ type: 'version', version: VERSION });
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;
  if (!same) return;
  // version.json brukes til å se etter nye utgaver og skal alltid hentes fra nettet
  if (same && url.pathname.endsWith('/version.json')) return;
  e.respondWith(
    (async () => {
      // Programfilene fra denne utgavens lager først, så eventuelle data hentet underveis
      const opts = { ignoreSearch: same && (req.mode === 'navigate' || url.searchParams.has('v')) };
      const data = await caches.open(RUNTIME);
      const map = mapName(req.url);
      const hit = (await (await caches.open(CACHE)).match(req, opts)) || (await (await caches.open(GUIDE)).match(req)) || (map && (await data.match(req)));
      if (hit) return hit;
      const strokes = tracedName(req.url);
      if (strokes) return (await (await caches.open(TRACED_CACHE)).match(tracedKey(strokes))) || fetchTraced(strokes);
      try {
        const res = await fetch(req);
        // Kartdata og andre filer som hentes ved bruk, lagres også, så de virker uten nett neste gang.
        // En kartfil lagres bare når innholdet er det adressen sier. Offline-filene er store og lagres ikke
        if (!res.ok || res.status !== 200) return res;
        if (map) {
          const v = url.searchParams.get('v');
          if (v && v === MAPS[map] && (await codeOf(res.clone())) === v) await data.put(req, res.clone());
        } else if (url.pathname.includes('/assets/guide/')) (await caches.open(GUIDE)).put(req, res.clone());
        else if (!url.pathname.includes('/offline/')) data.put(req, res.clone());
        return res;
      } catch (err) {
        // Uten nett: det som ble lagret sist
        const old = await data.match(req);
        if (old) return old;
        if (req.mode === 'navigate') return (await caches.match('./')) || Response.error();
        throw err;
      }
    })()
  );
});
`;
if (checking) {
  // Brukes av testene: feiler hvis sw.js ikke er laget på nytt etter en endring i koden
  const cur = fs.existsSync(path.join(root, 'sw.js')) ? fs.readFileSync(path.join(root, 'sw.js'), 'utf8') : '';
  const curV = fs.existsSync(path.join(root, VERSION_JS)) ? fs.readFileSync(path.join(root, VERSION_JS), 'utf8') : '';
  const curM = fs.existsSync(path.join(root, MAP_FILES_JS)) ? fs.readFileSync(path.join(root, MAP_FILES_JS), 'utf8') : '';
  if (cur !== sw || curM !== mapFilesJs || !curV.includes(`APP_VERSION = '${version}'`)) {
    console.error('sw.js er utdatert. Kjør: node tools/build-sw.mjs');
    process.exit(1);
  }
  console.log('sw.js er oppdatert (' + version + ')');
  process.exit(0);
}
fs.writeFileSync(path.join(root, 'sw.js'), sw);
fs.writeFileSync(path.join(root, VERSION_JS), versionJs);
fs.writeFileSync(path.join(root, 'version.json'), versionJson);
console.log(`sw.js: ${files.length + 1} filer og ${guides.length} veiledninger, versjon ${version}`);
