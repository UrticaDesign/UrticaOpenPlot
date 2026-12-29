// Angre øverst skal virke på alt (Urtica 28. des.: «den må virke på alt»), også det som ikke er innstillinger.
// Prøves i en ekte nettleser. Hoppes over der Playwright ikke er installert.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let chromium = null;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { /* ikke installert */ }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg' };

test('Angre og gjør om virker på bildet, maskene og filene', { skip: chromium ? false : 'Playwright er ikke installert' }, async (t) => {
  const server = http.createServer((req, res) => {
    const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
    if (!file.startsWith(root) || !fs.existsSync(file)) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 1180, height: 820 }, serviceWorkers: 'block' })).newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const open = async (id) => {
      await page.evaluate((g) => {
        document.querySelectorAll('dialog[open]').forEach((d) => d.close());
        const sel = document.getElementById('generator-select');
        sel.value = g;
        sel.dispatchEvent(new Event('change'));
      }, id);
      await settled();
    };
    // Ferdig regnet ut, og endringen er tatt vare på. På en travel maskin kan utregningen starte sent, så det må være rolig hele ventetiden.
    const settled = async () => {
      await page.waitForTimeout(250);
      await page.evaluate(() => { window.quietSince = 0; });
      await page.waitForFunction(() => {
        const quiet = document.getElementById('busy').hidden && window.penplotter.result;
        window.quietSince = quiet ? window.quietSince || performance.now() : 0;
        return quiet && performance.now() - window.quietSince > 900;
      }, null, { timeout: 60000 });
    };
    const press = (id) => page.evaluate((b) => document.getElementById(b).click(), id);
    const lines = () => page.evaluate(() => {
      let h = 0;
      for (const l of window.penplotter.result.layers) for (const p of l.polylines) for (const [x, y] of p) h = (h * 31 + Math.round(x * 100) + Math.round(y * 100) * 7) | 0;
      return h;
    });
    const text = (id) => page.$eval(`#${id}`, (e) => e.textContent);
    /** Gjør noe, angrer og gjør om. look() er det som skal gå tilbake. Ett trykk skal være nok. */
    const roundTrip = async (name, act, look = lines) => {
      await t.test(name, async () => {
        const before = await look();
        await act();
        await settled();
        const after = await look();
        assert.notEqual(after, before, 'handlingen endret ingenting');
        assert.equal(await page.$eval('#btn-undo', (b) => b.disabled), false, 'Angre er grå');
        await press('btn-undo');
        await settled();
        assert.equal(await look(), before, 'Angre');
        assert.equal(await page.$eval('#btn-redo', (b) => b.disabled), false, 'Gjør om er grå');
        await press('btn-redo');
        await settled();
        assert.equal(await look(), after, 'Gjør om');
        await press('btn-undo');
        await settled();
        assert.equal(await look(), before, 'Angre igjen');
      });
    };
    const stroke = async (tool) => {
      await page.evaluate((x) => document.querySelector(`#stage-tools [data-tool="${x}"]`).click(), tool);
      const pts = await page.evaluate(() => {
        const r = document.getElementById('canvas-holder').getBoundingClientRect(), b = window.penplotter.result.paper.boundsMm;
        return [[0.35, 0.5], [0.65, 0.5]].map(([u, v]) => { const [x, y] = window.penplotter.mmToScreen(b.x + b.w * u, b.y + b.h * v); return [x + r.left, y + r.top]; });
      });
      await page.mouse.move(...pts[0]);
      await page.mouse.down();
      await page.mouse.move(...pts[1], { steps: 6 });
      await page.mouse.up();
    };

    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.waitForFunction(() => document.getElementById('stat-lines').textContent !== '–', null, { timeout: 60000 });
    await open('halftone');
    // Rensing av demobildet, slik at «Rens bildet» virkelig endrer noe
    await roundTrip('Rens bildet', async () => {
      await press('btn-photoclean');
      await page.selectOption('#photofix-fields select', 'print');
      await page.waitForTimeout(500);
      await page.click('#btn-photofix-use');
    });
    await t.test('Angre inne i «Rens bildet» gjelder også rensingen, og testbildet', async () => {
      await press('btn-photoclean');
      const kind = () => page.$eval('#photofix-fields select', (e) => e.value);
      const was = await kind();
      const next = was === 'print' ? 'none' : 'print';
      await page.selectOption('#photofix-fields select', next);
      assert.equal(await kind(), next);
      await page.click('#btn-photofix-undo');
      assert.equal(await kind(), was);
      const pic = () => page.$eval('#photofix-src', (c) => c.toDataURL().length);
      await page.waitForTimeout(400);
      const own = await pic();
      await page.click('#btn-photofix-demo');
      await page.waitForTimeout(400);
      assert.notEqual(await pic(), own);
      await page.focus('#photofix-src');
      await page.keyboard.press('Control+z');
      await page.waitForTimeout(400);
      assert.equal(await pic(), own);
      await page.click('#btn-photofix-cancel');
    });
    await roundTrip('Fjern bakgrunn', () => press('btn-cut-background'));
    await t.test('«Behold lyse partier» angres som eget steg, og glidebryteren følger med', async () => {
      const keep = () => page.$eval('#cut-keep', (e) => e.value);
      const slide = (v) => page.$eval('#cut-keep', (e, x) => { e.value = x; e.dispatchEvent(new Event('input')); e.dispatchEvent(new Event('change')); }, v);
      const clean = await lines();
      await press('btn-cut-background');
      await settled();
      const cut = await lines();
      await slide(100);
      await settled();
      const more = await lines();
      assert.notEqual(more, cut);
      await press('btn-undo');
      await settled();
      assert.equal(await lines(), cut);
      assert.equal(await keep(), '50');
      await press('btn-redo');
      await settled();
      assert.equal(await lines(), more);
      assert.equal(await keep(), '100');
      await press('btn-erase-undo');
      await settled();
      assert.equal(await lines(), cut);
      assert.equal(await keep(), '50');
      // Øverst er angringen ved viskelæret et eget steg: først hentes glidebryteren fram igjen
      for (const [look, value] of [[more, '100'], [cut, '50'], [clean, '50']]) {
        await press('btn-undo');
        await settled();
        assert.equal(await lines(), look);
        assert.equal(await keep(), value);
      }
    });
    await roundTrip('Viskelær på bildet', () => stroke('erase'));
    await roundTrip('Forsterk med penselen', () => stroke('tone-up'));
    await roundTrip('Viskelær på linjene', () => stroke('erase-lines'));
    await roundTrip('Flytt noder: slett en node', async () => {
      await page.evaluate(() => document.querySelector('[data-tool=nodes]').click());
      const at = await page.evaluate(() => {
        const p = window.penplotter;
        const r = document.getElementById('canvas-holder').getBoundingClientRect();
        const near = p.result.layers.filter((l) => !l.screenOnly).flatMap((l) => l.polylines).filter((pl) => pl.length > 3).map((pl) => p.mmToScreen(...pl[1]))
          .sort((a, b) => Math.hypot(a[0] - r.width / 2, a[1] - r.height / 2) - Math.hypot(b[0] - r.width / 2, b[1] - r.height / 2))[0];
        return [near[0] + r.left, near[1] + r.top];
      });
      await page.mouse.click(...at);
      await press('btn-node-delete');
    });
    await open('schotter');
    // Velger det som ligger midt i tegningen (core/stageEdits.js)
    const pick = async (scope) => {
      await page.evaluate(() => document.querySelector('#stage-tools [data-tool="view"]').click());
      const at = await page.evaluate(() => {
        const r = document.getElementById('canvas-holder').getBoundingClientRect(), b = window.penplotter.result.paper.boundsMm;
        const pts = window.penplotter.result.layers.flatMap((l) => l.polylines).flat();
        const mid = [b.x + b.w / 2, b.y + b.h / 2];
        const p = pts.sort((q, w) => Math.hypot(q[0] - mid[0], q[1] - mid[1]) - Math.hypot(w[0] - mid[0], w[1] - mid[1]))[0];
        const [x, y] = window.penplotter.mmToScreen(...p);
        return [x + r.left, y + r.top];
      });
      await page.mouse.click(...at);
      if (scope) await page.evaluate((s) => document.querySelector(`#sel-scope [data-scope="${s}"]`).click(), scope);
      await settled();
    };
    const removeAt = async (scope) => { await pick(scope); await press('btn-sel-remove'); };
    await roundTrip('Ta bort en strek', () => removeAt('line'));
    await roundTrip('Ta bort et lag', () => removeAt());
    await page.evaluate(() => { const s = document.querySelector('[data-key="fillShow"] select'); s.value = 'both'; s.dispatchEvent(new Event('change')); });
    await settled();
    await pick('area'); // når felt kan velges, tegnes strekene i en annen rekkefølge, så det gjøres først
    await roundTrip('Ta bort fyllet i ett felt', () => press('btn-sel-remove'));
    await open('halftone');
    await t.test('Viskede linjer følger motivet, og papiret angres med ett trykk', async () => {
      await stroke('erase-lines');
      await settled();
      const was = await lines();
      await page.evaluate(() => { const s = document.querySelector('[data-key="paperFormat"] select'); s.value = 'A3'; s.dispatchEvent(new Event('change')); });
      await settled();
      assert.notEqual(await lines(), was);
      await press('btn-undo');
      await settled();
      assert.equal(await lines(), was);
      await press('btn-undo'); // og så strøket
      await settled();
      assert.notEqual(await lines(), was);
    });
    await t.test('Angre ved viskelæret og øverst er enige', async () => {
      const clean = await lines();
      await stroke('erase');
      await settled();
      await press('btn-erase-undo');
      await settled();
      assert.equal(await lines(), clean);
      await press('btn-undo'); // henter strøket fram igjen: det var det siste som skjedde
      await settled();
      assert.notEqual(await lines(), clean);
      await press('btn-undo');
      await settled();
      assert.equal(await lines(), clean);
    });
    await page.evaluate(() => document.querySelector('#stage-tools [data-tool="view"]').click());
    const png = path.join(root, 'assets/urtica-design-logo.png');
    await roundTrip('Nytt bilde', () => page.setInputFiles('#image-input', png), async () => `${await text('image-name')} ${await lines()}`);
    await roundTrip('Fjern bildet', () => press('btn-image-remove'), () => text('image-name'));
    await roundTrip('Lås på en innstilling', () => page.evaluate(() => document.querySelector('#gen-params .lock-btn').click()), () => page.$eval('#gen-params .lock-btn', (b) => b.textContent));

    const recent = () => page.evaluate(() => localStorage.getItem('penplotter-generator:recent-generators:v1'));
    await open('truchet');
    await open('halftone');
    await roundTrip('Fjern én fra «Sist brukt»', async () => {
      await page.click('#btn-home');
      await page.click('[data-drop="truchet"]');
      await page.click('#btn-algo-close');
    }, recent);
    await roundTrip('Fjern alle i «Sist brukt»', async () => {
      await page.click('#btn-home');
      await page.click('.recent-clear');
      await page.click('#btn-algo-close');
    }, recent);
    await t.test('Angre rett ved listen', async () => {
      const before = await recent();
      await page.click('#btn-home');
      await page.click('.recent-clear');
      assert.equal(await recent(), '[]');
      await page.click('.recent-undo');
      assert.equal(await recent(), before);
      assert.ok(await page.$('[data-drop="truchet"]'), 'listen er tegnet på nytt');
      await page.click('#btn-algo-close');
      await settled();
    });

    await open('vectorImport');
    const svg = { name: 'a.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100mm" height="100mm"><path d="M10 10L90 20L50 90Z" fill="none" stroke="#000"/></svg>') };
    await roundTrip('Tegning fra fil', () => page.setInputFiles('#vector-input', svg), async () => `${await text('vector-name')} ${await lines()}`);
    await open('meshModel');
    const obj = { name: 'a.obj', mimeType: 'text/plain', buffer: Buffer.from('v 0 0 0\nv 10 0 0\nv 0 10 0\nv 0 0 10\nf 1 2 3\nf 1 2 4\nf 1 3 4\nf 2 3 4\n') };
    await roundTrip('3D-modell fra fil', () => page.setInputFiles('#model-input', obj), async () => `${await text('model-name')} ${await lines()}`);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    server.close();
  }
});
