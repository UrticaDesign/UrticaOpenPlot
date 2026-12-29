// Offline-filen er slank (tools/build-offline.mjs): programkoden er pakket uten tap og pakkes ut når filen åpnes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { withCsp } from '../tools/csp.mjs';
import { inflateRaw } from '../tools/offline-unpack.js';
import { offlineFile as file, noOffline } from './offlineFile.js';

let chromium = null;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { /* ikke installert */ }

test('utpakkingen gir tilbake nøyaktig det samme, for alle slags blokker', () => {
  let a = 1;
  const noise = Uint8Array.from({ length: 200000 }, () => (a = (a * 48271) % 2147483647) & 255);
  const text = Buffer.from('Sjøpiggsvin æøå «Blåmeis» 12.5,13.75 '.repeat(9000));
  const mixed = Buffer.concat([text, noise, Buffer.alloc(70000), text]);
  for (const [name, data] of Object.entries({ tom: Buffer.alloc(0), kort: Buffer.from('a'), noise, text, mixed })) {
    for (const opts of [{ level: 9 }, { level: 1 }, { level: 0 }, { strategy: zlib.constants.Z_FIXED }, { strategy: zlib.constants.Z_HUFFMAN_ONLY }]) {
      const back = inflateRaw(zlib.deflateRawSync(data, opts), data.length);
      assert.ok(Buffer.from(data).equals(Buffer.from(back)), `${name} ${JSON.stringify(opts)}`);
    }
  }
});

test('en skadet fil gir en feil og ikke halv kode', () => {
  const data = Buffer.from('urtica '.repeat(500) + 'openplot');
  const packed = zlib.deflateRawSync(data);
  assert.throws(() => inflateRaw(packed, data.length + 1), /Skadet fil/);
  assert.throws(() => inflateRaw(packed.subarray(0, packed.length >> 1), data.length));
});

test('størrelsen som står på nedlastingsknappen, stemmer', { skip: noOffline }, () => {
  const mb = fs.statSync(file).size / 1e6;
  const said = +/offline-versjonen \(omtrent (\d+) MB\)/.exec(fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8'))[1];
  assert.ok(Math.abs(mb - said) <= said * 0.1, `filen er ${mb.toFixed(1)} MB, men index.html sier ${said} MB`);
});

test('blokkene i offline-filen pakkes ut til hele programmet', { skip: noOffline }, () => {
  const blocks = [...fs.readFileSync(file, 'utf8').matchAll(/<script type="application\/x-deflate" id="([^"]+)" data-size="(\d+)">([^<]*)</g)];
  assert.deepEqual(blocks.map((b) => b[1]), ['pp-p5', 'pp-app']);
  for (const [, id, size, text] of blocks) {
    const src = Buffer.from(text, 'base64');
    assert.ok(zlib.inflateRawSync(src).equals(Buffer.from(inflateRaw(src, +size))), id);
  }
});

test('innholdsregelen i offline-filen passer til skriptene', { skip: noOffline }, () => {
  const off = fs.readFileSync(file, 'utf8');
  assert.ok(off === withCsp(off, { offline: true }));
});

test('offline-filen starter uten nett og tegner', { skip: noOffline || (chromium ? false : 'Playwright er ikke installert') }, async () => {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ offline: true });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('file://' + file);
    await page.waitForFunction(() => document.getElementById('busy').hidden && window.penplotter?.result?.layers.some((l) => l.polylines.length), null, { timeout: 60000 });
    assert.equal(await page.$$eval('script[type="application/x-deflate"]', (s) => s.length), 0);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});
