// «Last ned» skal alltid synes øverst, på alle enheter (Urtica 28. des.: «må ikke flyttes bort igjen»).
// Prøves i en ekte nettleser, for feilen den vokter mot, var at topplinjen rullet bort på mobil.
// Hoppes over der Playwright ikke er installert.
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

const SCREENS = [
  { name: 'liten mobil', width: 360, height: 640, touch: true },
  { name: 'mobil', width: 402, height: 780, touch: true },
  { name: 'liggende mobil', width: 780, height: 360, touch: true },
  { name: 'iPad stående', width: 820, height: 1106, touch: true },
  { name: 'iPad liggende', width: 1180, height: 820, touch: true },
  { name: 'smalt vindu på PC', width: 800, height: 800, touch: false },
  { name: 'PC', width: 1440, height: 900, touch: false },
];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg' };

/** Er hele knappen inne på skjermen, og er det den man treffer når man trykker på den? */
const reachable = (id) => {
  const el = document.getElementById(id);
  const r = el.getBoundingClientRect();
  if (!r.width || r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) return false;
  return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
};

test('«Last ned», «Del» og angre er alltid synlige øverst', { skip: chromium ? false : 'Playwright er ikke installert' }, async () => {
  const server = http.createServer((req, res) => {
    const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
    if (!file.startsWith(root) || !fs.existsSync(file)) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch();
  try {
    for (const s of SCREENS) {
      const ctx = await browser.newContext({ viewport: { width: s.width, height: s.height }, hasTouch: s.touch, isMobile: s.touch, serviceWorkers: 'block' });
      const page = await ctx.newPage();
      await page.goto(`http://127.0.0.1:${server.address().port}/`);
      await page.waitForFunction(() => document.getElementById('stat-lines').textContent !== '–', null, { timeout: 60000 });
      // Velgeren åpner seg selv ved første besøk
      await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
      for (const lang of ['nb', 'da', 'en', 'sv', 'de']) {
        await page.selectOption('#lang-select', lang);
        for (const part of [0, 0.5, 1]) {
          const where = `${s.name}, ${lang}, rullet ${part * 100} %`;
          await page.evaluate((p) => {
            const panel = document.getElementById('panel');
            const box = panel.scrollHeight > panel.clientHeight + 4 ? panel : document.scrollingElement;
            box.scrollTo({ top: (box.scrollHeight - box.clientHeight) * p, behavior: 'instant' });
          }, part);
          await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
          const ids = ['btn-export-more', 'btn-share', 'btn-undo'];
          if (!s.touch) ids.push('btn-svg', 'btn-png', 'btn-pdf');
          for (const id of ids) assert.ok(await page.evaluate(reachable, id), `${where}: #${id} synes ikke`);
        }
      }
      // Menyen åpnes der man er i panelet, og de tre viktigste står øverst og kan trykkes
      await page.click('#btn-export-more');
      const first = await page.$$eval('#export-menu [data-export]', (els) => els.slice(0, 3).map((el) => {
        const r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)) && el.dataset.export;
      }));
      assert.deepEqual(first, ['svg', 'png', 'pdfSettings'], s.name);
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
});
