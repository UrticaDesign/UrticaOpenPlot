// Den installerbare nett-appen: sw.js må lages på nytt (node tools/build-sw.mjs) når koden endres,
// ellers får installerte apper ikke den nye versjonen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { MAP_FILES } from '../core/mapFiles.js';
import { mapFileUrl } from '../core/mapFetcher.js';
import { MAP_PRESETS } from '../core/mapPresets.js';

test('sw.js er laget fra dagens filer', () => {
  const out = execFileSync(process.execPath, ['tools/build-sw.mjs', '--check'], { encoding: 'utf8' });
  assert.match(out, /oppdatert/);
});

test('manifestet har navn, start og ikoner i 192 og 512 px', () => {
  const m = JSON.parse(fs.readFileSync('manifest.webmanifest', 'utf8'));
  assert.equal(m.name, 'UrticaOpenPlot');
  assert.equal(m.display, 'standalone');
  for (const size of ['192x192', '512x512']) {
    const icon = m.icons.find((i) => i.sizes === size);
    assert.ok(icon, size);
    assert.ok(fs.existsSync(icon.src), icon.src);
  }
});

test('alle filene i sw.js finnes', () => {
  const s = fs.readFileSync('sw.js', 'utf8');
  const files = JSON.parse(s.match(/const FILES = (\[[\s\S]*?\]);/)[1]);
  const guides = JSON.parse(s.match(/const GUIDES = (\[[\s\S]*?\]);/)[1]);
  assert.ok(guides.length >= 3);
  for (const f of [...files, ...guides]) if (f !== './') assert.ok(fs.existsSync(f), f);
});

// ---- kartdata som er lagret i nettleseren fra en tidligere utgave
const codeOf = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0, 12);

test('adressen til hver kartfil følger innholdet', () => {
  const names = fs.readdirSync('assets/maps').sort();
  assert.deepEqual(Object.keys(MAP_FILES).sort(), names);
  for (const n of names) {
    assert.equal(MAP_FILES[n], codeOf(`assets/maps/${n}`), n);
    assert.ok(mapFileUrl(n).href.endsWith(`/assets/maps/${n}?v=${MAP_FILES[n]}`), n);
  }
});

test('høydebildet for hvert område har størrelsen plasseringen er regnet ut for', () => {
  for (const p of MAP_PRESETS) {
    const b = fs.readFileSync(`assets/maps/${p.id}.dem.png`);
    assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [p.dem.w, p.dem.h], p.id);
  }
});

/** Kjører sw.js med et lager i minnet. net(url) svarer for nettet. */
function runSw(net) {
  const base = 'https://eksempel.test/app/';
  const abs = (r) => new URL(typeof r === 'string' ? r : r.url, base).href;
  const stores = new Map();
  const caches = {
    keys: async () => [...stores.keys()],
    delete: async (k) => stores.delete(k),
    open: async (k) => {
      if (!stores.has(k)) stores.set(k, new Map());
      const m = stores.get(k);
      return {
        keys: async () => [...m.keys()].map((url) => ({ url })),
        match: async (r) => m.get(abs(r))?.clone(),
        put: async (r, res) => void m.set(abs(r), res),
        delete: async (r) => m.delete(abs(r)),
      };
    },
  };
  const on = {};
  const self = { addEventListener: (t, f) => (on[t] = f), location: new URL(base + 'sw.js'), registration: { scope: base }, clients: { claim: async () => {} } };
  vm.runInNewContext(fs.readFileSync('sw.js', 'utf8'), { self, caches, URL, Uint8Array, Response, crypto: crypto.webcrypto, fetch: async (r) => net(abs(r)) });
  const wait = (t, e) => new Promise((ok, no) => on[t]({ ...e, waitUntil: (p) => p.then(ok, no), respondWith: (p) => p.then(ok, no) }));
  return {
    data: () => caches.open('urtica-openplot-data'),
    open: caches.open,
    activate: () => wait('activate', {}),
    get: (path) => wait('fetch', { request: { method: 'GET', url: base + path, mode: 'cors' } }),
  };
}
const v = (n) => `assets/maps/${n}?v=${MAP_FILES[n]}`;

test('en oppdatering sletter gamle kartfiler og beholder de som er uendret', async () => {
  const sw = runSw(() => assert.fail('trenger ikke nettet'));
  const d = await sw.data();
  const same = fs.readFileSync('assets/maps/lysefjorden.dem.png');
  await d.put('assets/maps/livo.dem.png', new Response('gammelt bilde'));
  await d.put('assets/maps/lysefjorden.dem.png', new Response(same));
  await d.put('assets/maps/fjernet.dem.png', new Response('område som er tatt ut'));
  await d.put('offline/UrticaOpenPlot-offline.zip', new Response('gammel zip'));
  await sw.activate();
  assert.deepEqual((await d.keys()).map((k) => k.url), [`https://eksempel.test/app/${v('lysefjorden.dem.png')}`]);
  // Området som er lagret fra før, virker fortsatt uten nett
  assert.deepEqual(Buffer.from(await (await sw.get(v('lysefjorden.dem.png'))).arrayBuffer()), same);
});

test('en kartfil lagres bare når innholdet er riktig, og andre filer hentes friske fra nettet', async () => {
  let body = 'gammelt bilde fra et mellomlager';
  const sw = runSw(() => new Response(body));
  const d = await sw.data();
  await sw.get(v('livo.dem.png'));
  assert.equal((await d.keys()).length, 0);
  body = fs.readFileSync('assets/maps/livo.dem.png');
  await sw.get(v('livo.dem.png'));
  assert.equal((await d.keys()).length, 1);
  body = 'første';
  assert.equal(await (await sw.get('docs/annet.txt')).text(), 'første');
  body = 'andre';
  assert.equal(await (await sw.get('docs/annet.txt')).text(), 'andre');
  body = 'zip';
  await sw.get('offline/UrticaOpenPlot-offline.zip');
  assert.ok(!(await d.keys()).some((k) => k.url.includes('/offline/')));
});

test('strekene i de sporede tegningene lagres én gang og blir med til neste utgave', async () => {
  const f = 'core/statues/thinker.js', key = `${f}?v=${codeOf(f)}`;
  let hits = 0, body = 'halv fil';
  const sw = runSw(() => (hits++, new Response(body)));
  const store = await sw.open('urtica-openplot-traced');
  await sw.get(f); // feil innhold: brukes, men lagres ikke
  assert.equal((await store.keys()).length, 0);
  body = fs.readFileSync(f);
  await sw.get(f);
  await sw.get(f);
  assert.equal(hits, 2);
  await store.put('core/statues/fjernet.js?v=1', new Response('statue som er tatt ut'));
  await sw.activate();
  assert.deepEqual((await store.keys()).map((k) => k.url), [`https://eksempel.test/app/${key}`]);
});
