// tools/build-guide-images.mjs
// Bildene i brukerveiledningen: et eksempel av hver algoritme (docs/guide/thumbs) og skjermbilder på hvert
// språk med nummererte merker (docs/guide/shots). Kjøres når utseendet eller algoritmene endres.
//   node tools/build-guide-images.mjs [thumbs [only=id,id]] [variants [missing] [only=id,id]] [shots] [språk …]
// Krever playwright, og python3 med Pillow for å gjøre eksempelbildene små.

import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { GROUPS } from '../generators/catalog.js';
import { GENERATORS } from '../generators/index.js';
import { VARIANTS, variantLists } from '../core/variants.js';
import { LANGS } from '../core/i18n.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2);
const all = !args.includes('thumbs') && !args.includes('shots') && !args.includes('variants');
const langs = args.filter((a) => LANGS.includes(a));
const types = { js: 'text/javascript', mjs: 'text/javascript', html: 'text/html', css: 'text/css', png: 'image/png', jpg: 'image/jpeg', json: 'application/json' };
const server = http.createServer((q, r) => {
  const p = path.join(root, decodeURI(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!p.startsWith(root) || !fs.existsSync(p)) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] || 'application/octet-stream' }).end(fs.readFileSync(p));
}).listen(0);
const base = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch();

async function open(lang, scale) {
  const ctx = await browser.newContext({ viewport: { width: 1480, height: 900 }, deviceScaleFactor: scale, serviceWorkers: 'block', acceptDownloads: true });
  const page = await ctx.newPage();
  // Startsiden vises første gang og ville dekket skjermbildene
  await page.addInitScript(() => localStorage.setItem('penplotter-generator:start-shown:v1', '1'));
  await page.goto(base);
  await page.waitForFunction(() => document.querySelector('#generator-select option'));
  await page.selectOption('#lang-select', lang);
  return page;
}
/** Venter til tegningen er regnet ut og statistikken står stille. */
async function settled(page) {
  await page.waitForTimeout(400);
  let last = '';
  for (let same = 0; same < 4; ) {
    await page.waitForTimeout(150);
    const v = await page.evaluate(() => [document.querySelector('#busy').hidden, document.querySelector('#stat-lines').textContent, document.querySelector('#stat-ms').textContent].join());
    same = v === last && v.startsWith('true') ? same + 1 : 0;
    last = v;
  }
}

// Disse viser ingenting riktig uten egne kartdata, og får en merknad i stedet for et bilde
const NEEDS_FILE = new Set(['gpxTrack', 'qgisMap']);
// only=streetMap,figureGround lager bare disse eksempelbildene på nytt
const only = args.find((a) => a.startsWith('only='))?.slice(5).split(',');

async function thumbs() {
  const dir = path.join(root, 'docs/guide/thumbs');
  fs.mkdirSync(dir, { recursive: true });
  const ids = GROUPS.flatMap((g) => g[1]).filter((id) => !NEEDS_FILE.has(id) && (!only || only.includes(id)));
  const work = async () => {
    const page = await open('nb', 1);
    const view = await browser.newPage({ viewport: { width: 252, height: 324 } });
    while (ids.length) {
      const id = ids.shift();
      await page.selectOption('#generator-select', id, { force: true });
      await settled(page);
      if (THUMB_PARAMS[id] && VARIANTS[id]) {
        await page.evaluate((more) => {
          Object.assign(penplotter.state.paramsByGenerator[penplotter.state.generatorId], more);
          penplotter.pickVariant(penplotter.variants()[0]);
        }, THUMB_PARAMS[id]);
        await settled(page);
      }
      const [d] = await Promise.all([page.waitForEvent('download'), page.click('#btn-svg')]);
      const svg = fs.readFileSync(await d.path(), 'utf8').replace(/viewBox="[^"]*"/, 'viewBox="18 18 174 261"');
      await view.setContent(`<style>body{margin:0;background:#fff}svg{display:block;width:252px;height:324px}</style>${svg.slice(svg.indexOf('<svg'))}`);
      await view.screenshot({ path: path.join(dir, id + '.png') });
    }
  };
  await Promise.all([work(), work(), work()]);
  const r = spawnSync('python3', ['-c', 'import sys,glob,os\nfrom PIL import Image\nfor f in glob.glob(sys.argv[1]+"/*.png"):\n  Image.open(f).convert("RGB").resize((189,243),Image.LANCZOS).save(f[:-4]+".jpg",quality=58,optimize=True); os.remove(f)', dir], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(r.stderr);
}

// Varianter (nivå fire i velgeren): ett ark med små bilder per tegning, og rekkefølgen i core/variantThumbs.js
const CELL = [112, 140];
const VARIANT_FILE = path.join(root, 'core/variantThumbs.js');

// I et lite bilde blir et stikk med alle strekene svart. Disse innstillingene gjelder bare de små bildene.
const THUMB_PARAMS = { shells: { shellGapMm: 0.35 } };

async function variantSheets() {
  const dir = path.join(root, 'assets/variants');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'varianter-'));
  fs.mkdirSync(dir, { recursive: true });
  const missing = args.includes('missing');
  const sheets = only || missing ? { ...(await import(pathToFileURL(VARIANT_FILE).href)).VARIANT_THUMBS } : {};
  const lacks = ({ meta }) => variantLists(meta).some((l) => l.items.some((v) => !sheets[meta.id]?.items.includes(v.id)));
  const wanted = GENERATORS.filter((g) => VARIANTS[g.meta.id] && (!only || only.includes(g.meta.id)) && (!missing || lacks(g))).map((g) => g.meta.id);
  const queue = [...wanted];
  const work = async () => {
    const page = await open('nb', 1);
    const view = await browser.newPage({ viewport: { width: CELL[0], height: CELL[1] }, deviceScaleFactor: 3 });
    while (queue.length) {
      const id = queue.shift();
      await page.selectOption('#generator-select', id, { force: true });
      await settled(page);
      const items = await page.evaluate(() => penplotter.variants().map((v) => v.id));
      const first = await page.evaluate(() => JSON.stringify(penplotter.state.paramsByGenerator[penplotter.state.generatorId]));
      for (let i = 0; i < items.length; i++) {
        await page.evaluate(([n, start, more]) => {
          // Hver variant tegnes fra standardinnstillingene, ikke fra det varianten før satte
          Object.assign(penplotter.state.paramsByGenerator[penplotter.state.generatorId], JSON.parse(start), more);
          penplotter.pickVariant(penplotter.variants()[n]);
        }, [i, first, THUMB_PARAMS[id] ?? {}]);
        await settled(page);
        const svg = await page.evaluate(() => penplotter.buildSVG());
        await view.setContent(`<style>body{margin:0;background:#fff}svg{display:block;width:100vw;height:100vh}</style>${svg.slice(svg.indexOf('<svg'))}`);
        // Utsnittet følger tegningen, så små motiver blir store nok til å kjennes igjen
        await view.evaluate(() => {
          const svg = document.querySelector('svg');
          const b = [1e9, 1e9, -1e9, -1e9];
          for (const e of svg.querySelectorAll('path,polyline,polygon,line,circle,ellipse')) {
            const r = e.getBBox();
            if (r.width || r.height) (b[0] = Math.min(b[0], r.x)), (b[1] = Math.min(b[1], r.y)), (b[2] = Math.max(b[2], r.x + r.width)), (b[3] = Math.max(b[3], r.y + r.height));
          }
          const w = Math.max(20, b[2] - b[0]) * 1.06;
          const h = Math.max(20, b[3] - b[1]) * 1.06;
          if (b[2] > b[0]) svg.setAttribute('viewBox', [(b[0] + b[2] - w) / 2, (b[1] + b[3] - h) / 2, w, h].join(' '));
          svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        });
        await view.screenshot({ path: path.join(tmp, `${id}-${String(i).padStart(3, '0')}.png`) });
      }
      sheets[id] = { cols: Math.min(6, items.length), items };
      console.log(id, items.length);
    }
  };
  await Promise.all([work(), work(), work(), work()]);
  const r = spawnSync('python3', ['-c', 'import sys,glob,json\nfrom PIL import Image\ntmp,out,w,h=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])\nfor id,cols in json.loads(sys.argv[5]).items():\n  f=sorted(glob.glob(f"{tmp}/{id}-*.png"))\n  s=Image.new("RGB",(cols*w,-(-len(f)//cols)*h),"white")\n  for i,p in enumerate(f): s.paste(Image.open(p).convert("RGB").resize((w,h),Image.LANCZOS).point(lambda v:int(255*(v/255)**1.5)),(i%cols*w,i//cols*h))\n  s.save(f"{out}/{id}.webp",quality=30,method=6)', tmp, dir, ...CELL.map(String), JSON.stringify(Object.fromEntries(wanted.map((id) => [id, sheets[id].cols])))], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(r.stderr);
  fs.rmSync(tmp, { recursive: true });
  const rows = Object.keys(sheets).filter((id) => VARIANTS[id]).sort().map((id) => `  ${id}: ${JSON.stringify(sheets[id])},`);
  fs.writeFileSync(VARIANT_FILE, `// Laget av tools/build-guide-images.mjs variants. Ikke rediger for hånd.\n// Hvor hver variant står i bildet assets/variants/<id>.webp.\nexport const VARIANT_THUMBS = {\n${rows.join('\n')}\n};\n`);
}

/** Setter nummererte merker ved elementene [velger, x-andel, y-andel]. */
const mark = (page, list) =>
  page.evaluate((items) => {
    document.querySelectorAll('.guide-mark').forEach((e) => e.remove());
    items.forEach(([sel, fx, fy], i) => {
      const b = document.querySelector(sel).getBoundingClientRect();
      const m = document.createElement('div');
      m.className = 'guide-mark';
      m.textContent = i + 1;
      m.style.cssText = `position:fixed;z-index:9999;left:${b.left + b.width * fx - 15}px;top:${b.top + b.height * fy - 15}px;width:30px;height:30px;border-radius:50%;background:#c2185b;color:#fff;font:700 17px/30px Inter,sans-serif;text-align:center;box-shadow:0 0 0 2px #fff,0 1px 5px #0006`;
      document.body.append(m);
    });
  }, list);

async function shots(lang) {
  const page = await open(lang, 1.5);
  const shot = (name, sel) => (sel ? page.locator(sel) : page).screenshot({ path: path.join(root, 'docs/guide/shots', `${name}-${lang}.jpg`), type: 'jpeg', quality: 62 });
  await settled(page);
  await mark(page, [['.algo-box', 1, 0.08], ['#theme-algo .theme-head', 0.97, 0.5], ['#canvas-holder', 0.7, 0.3], ['#stage-tools .tool-row', 1, 0], ['#stats', 0.97, 0.5], ['#btn-svg', 0.5, 1.5]]);
  await shot('overview');
  await mark(page, []);
  // Terningen og menyer skal ikke ha fokus på bildene
  await page.selectOption('#generator-select', 'crossHatching', { force: true });
  await settled(page);
  await page.evaluate(() => { document.activeElement?.blur(); document.querySelector('#image-section').scrollIntoView(); });
  await page.waitForTimeout(500);
  await shot('image');
  await page.evaluate(() => document.querySelector('#panel').scrollTo(0, 0));
  await page.selectOption('#generator-select', 'flowField', { force: true });
  await settled(page);
  await page.click('#btn-stage-sim');
  await page.waitForTimeout(4000);
  await shot('sim', '#stage');
  await page.close();
}

if (all || args.includes('thumbs')) await thumbs();
if (all || args.includes('variants')) await variantSheets();
if (all || args.includes('shots')) {
  fs.mkdirSync(path.join(root, 'docs/guide/shots'), { recursive: true });
  for (const l of langs.length ? langs : LANGS) await shots(l);
}
await browser.close();
server.close();
