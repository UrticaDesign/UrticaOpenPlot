// tools/build-offline.mjs
// Lager offline-versjonen: én HTML-fil (offline/UrticaOpenPlot.html) som kan lagres på egen
// datamaskin og åpnes med et dobbeltklikk, uten internett og uten server.
// Alt er lagt inn i filen: p5.js (LGPL-2.1), stilene, logoen, appen og Web Workeren.
// Kart og demobildet hentes fra GitHub når maskinen er på nett.
//
// Bruk:  npm install esbuild  (et sted utenfor prosjektet)
//        ESBUILD_MODULE=/sti/til/node_modules/esbuild/lib/main.js node tools/build-offline.mjs
//
// Filen bygges slank: programkoden ligger der én gang (appen og workeren deler den) og er pakket uten tap.
// Den gamle, fulle byggemåten, med all koden åpen i filen, slås på med ett valg:
//        node tools/build-offline.mjs --full
// Programmet er det samme i begge. --out=<mappe> skriver til en annen mappe enn offline/.

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { GUIDES } from './build-guide.mjs';
import { withCsp } from './csp.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FULL = process.argv.includes('--full');
const outDir = path.resolve(root, process.argv.find((a) => a.startsWith('--out='))?.slice(6) || 'offline');
const esbuild = await import(process.env.ESBUILD_MODULE || 'esbuild');
const p5src = fs.readFileSync(path.join(root, 'vendor/p5.min.js'), 'utf8');
if (!p5src.startsWith('/*! p5.js v1.11.13')) throw new Error('Feil p5-versjon: ' + p5src.slice(0, 40));

// Filer som appen henter med relative stier (kart, demobilde), hentes fra GitHub
const BASE = 'https://raw.githubusercontent.com/UrticaDesign/UrticaOpenPlot/main/core/offline.js';
const common = { bundle: true, format: 'iife', write: false, charset: 'utf8', define: { 'import.meta.url': JSON.stringify(BASE) }, logLevel: 'warning', legalComments: 'inline', minifyWhitespace: true, minifySyntax: true };
const bundle = async (entry) => (await esbuild.build({ ...common, ...entry })).outputFiles[0].text;
const safe = (js) => js.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8');
const logo = 'data:image/png;base64,' + fs.readFileSync(path.join(root, 'assets/urtica-design-logo.png')).toString('base64');
// Eksempelbildene i velgeren for algoritmer (core/algoPicker.js)
// Originalbildene til «Gamle naturplansjer» (vises bak tegningen), lagt inn så de virker fra file://
const plateDir = path.join(root, 'assets/plates');
const plates = Object.fromEntries((fs.existsSync(plateDir) ? fs.readdirSync(plateDir) : []).sort().map((f) => ['assets/plates/' + f, 'data:image/jpeg;base64,' + fs.readFileSync(path.join(plateDir, f)).toString('base64')]));
const thumbDir = path.join(root, 'docs/guide/thumbs');
const thumbs = Object.fromEntries(fs.readdirSync(thumbDir).sort().map((f) => [f.replace(/\.jpg$/, ''), 'data:image/jpeg;base64,' + fs.readFileSync(path.join(thumbDir, f)).toString('base64')]));
const sheetDir = path.join(root, 'assets/variants');
const sheets = Object.fromEntries(fs.readdirSync(sheetDir).sort().map((f) => [f.replace(/\.webp$/, ''), fs.readFileSync(path.join(sheetDir, f)).toString('base64')]));
const version = new Date().toISOString().slice(0, 10);

/** Kode pakket uten tap (deflate) som en blokk nettleseren ikke kjører selv; pakkes ut av tools/offline-unpack.js. */
function packedBlock(id, code) {
  const bytes = Buffer.from(code, 'utf8');
  return `<script type="application/x-deflate" id="${id}" data-size="${bytes.length}">${zlib.deflateRawSync(bytes, { level: 9 }).toString('base64')}</script>`;
}

let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const swap = (from, to) => {
  if (!html.includes(from)) throw new Error('Fant ikke: ' + from);
  html = html.split(from).join(to);
};
swap('<link rel="stylesheet" href="style.css" />', `<style>\n${css.replace(/<\/style/gi, '<\\/style')}\n</style>`);
swap('src="assets/urtica-design-logo.png"', `src="${logo}"`);
const P5_TAG = '<script src="vendor/p5.min.js"></script>';
const APP_TAG = '<script type="module" src="sketch.js"></script>';
const p5code = `\n/* p5.js 1.11.13, LGPL-2.1, https://p5js.org */\n${safe(p5src)}\n`;
const extras = `globalThis.__PP_OFFLINE__ = ${JSON.stringify(version)};\nglobalThis.__PP_THUMBS__ = ${JSON.stringify(thumbs)};\nglobalThis.__PP_VARIANTS__ = ${JSON.stringify(sheets)};\nglobalThis.__PP_PLATES__ = ${JSON.stringify(plates)};`;
if (FULL) {
  const app = await bundle({ entryPoints: [path.join(root, 'sketch.js')] });
  const worker = await bundle({ entryPoints: [path.join(root, 'core/worker.js')] });
  swap(P5_TAG, `<script>${p5code}</script>`);
  swap(
    APP_TAG,
    `<script>\n// Web Workeren lagt inn som tekst, så den virker fra file://\n${extras}\nglobalThis.__PP_WORKER_URL__ = URL.createObjectURL(new Blob([${safe(JSON.stringify(worker))}], { type: 'text/javascript' }));\n</script>\n<script>\n${safe(app)}\n</script>`
  );
} else {
  // Appen og workeren i samme skript: det ser selv hvor det kjører, og starter bare den ene
  const both = await bundle({ stdin: { contents: "if (typeof document === 'undefined') require('./core/worker.js');\nelse require('./sketch.js');", resolveDir: root, sourcefile: 'offline-start.js' } });
  const unpack = (await esbuild.build({ ...common, globalName: '__PP_UNPACK__', entryPoints: [path.join(root, 'tools/offline-unpack.js')] })).outputFiles[0].text;
  swap(P5_TAG, `${packedBlock('pp-p5', p5code)}\n<script>\n${safe(unpack)}\n__PP_UNPACK__.runUnpacked(__PP_UNPACK__.unpackBlock('pp-p5'));\n</script>`);
  swap(
    APP_TAG,
    `${packedBlock('pp-app', both)}\n<script>\n${extras}\n(() => {\n  const code = __PP_UNPACK__.unpackBlock('pp-app');\n  // Web Workeren får den samme koden, så den virker fra file://\n  globalThis.__PP_WORKER_URL__ = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));\n  __PP_UNPACK__.runUnpacked(code);\n})();\n</script>`
  );
}
// Manifestet hører til nett-appen; offline-filen installeres med zip-filen i stedet
swap('    <link rel="manifest" href="manifest.webmanifest" />\n', '');
swap('<title>UrticaOpenPlot</title>', `<title>UrticaOpenPlot (offline ${version})</title>`);
const icon = (f) => 'data:image/png;base64,' + fs.readFileSync(path.join(root, 'assets/icon', f)).toString('base64');
swap('href="assets/icon/UrticaOpenPlot-32.png"', `href="${icon('UrticaOpenPlot-32.png')}"`);
swap('href="assets/icon/UrticaOpenPlot-180.png"', `href="${icon('UrticaOpenPlot-180.png')}"`);
// Innholdsregelen må ha hashene til skriptene slik de står i den ferdige filen
html = withCsp(html.replace(/\r\n?/g, '\n'), { offline: true });
fs.mkdirSync(outDir, { recursive: true });
const out = path.join(outDir, 'UrticaOpenPlot.html');
fs.writeFileSync(out, html);
console.log('Skrev', out, (html.length / 1e6).toFixed(2), 'MB');

// Zip med skrivebordsikon: programmet, ikonene og en installasjonsfil for Windows, macOS og Linux
const { buildZip } = await import(path.join(root, 'core/zip.js'));
const inst = path.join(root, 'tools/offline-install');
const dir = 'UrticaOpenPlot/';
const read = (p) => new Uint8Array(fs.readFileSync(p));
const files = [
  { name: dir + 'UrticaOpenPlot.html', data: new TextEncoder().encode(html) },
  { name: dir + 'LES-MEG.txt', data: read(path.join(inst, 'LES-MEG.txt')) },
  { name: dir + 'installer-windows.bat', data: fs.readFileSync(path.join(inst, 'installer-windows.bat'), 'utf8').replace(/\r?\n/g, '\r\n') },
  { name: dir + 'installer-mac.command', data: read(path.join(inst, 'installer-mac.command')), mode: 0o755 },
  { name: dir + 'installer-linux.sh', data: read(path.join(inst, 'installer-linux.sh')), mode: 0o755 },
  // Brukerveiledningen som PDF, én fil per språk
  ...Object.values(GUIDES).map((g) => g.file).filter((f) => fs.existsSync(path.join(root, 'assets/guide', f))).map((f) => ({ name: dir + 'veiledning/' + f, data: read(path.join(root, 'assets/guide', f)) })),
  ...['UrticaOpenPlot.ico', 'UrticaOpenPlot.icns', 'UrticaOpenPlot-256.png', 'UrticaOpenPlot-512.png'].map((f) => ({ name: dir + f, data: read(path.join(root, 'assets/icon', f)) })),
];
const zip = buildZip(files, new Date());
const zipOut = path.join(outDir, 'UrticaOpenPlot-offline.zip');
fs.writeFileSync(zipOut, zip);
console.log('Skrev', zipOut, (zip.length / 1e6).toFixed(2), 'MB');
