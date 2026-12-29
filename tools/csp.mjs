// tools/csp.mjs
// Innholdsregelen (Content Security Policy) for nettsiden og offline-filen: nettleseren kjører bare
// programmets egne skript, og programmet kan bare hente data fra tjenestene det bruker (kart og seismografer).
// Innebygde skript må stå med sha256-hashen sin. Endres skriptet i index.html, kjør: node tools/csp.mjs

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** Seismografmålinger (core/seismicFetch.js). */
const SEISMIC = ['https://earthscope-geophysical-data.s3.amazonaws.com', 'https://earthquake.usgs.gov'];
const MAPS = ['https://s3.us-west-2.amazonaws.com', 'https://overturemaps-extras-us-west-2.s3.amazonaws.com', 'https://s3.amazonaws.com', 'https://overpass-api.de', 'https://nominatim.openstreetmap.org'];
/** Offline-filen henter kartutsnitt og demobilde fra GitHub og ser etter ny utgave på nettadressen. */
const OFFLINE = ['https://raw.githubusercontent.com', 'https://urticadesign.github.io'];

/** Hasher for alle innebygde skript i en HTML-fil (nettleseren regner med \n som linjeskift), også de pakkede i
 * offline-filen: der gjelder hashen den utpakkede koden, så bare nøyaktig den koden får kjøre. */
export function inlineHashes(html) {
  const out = [];
  const add = (code) => out.push(`'sha256-${crypto.createHash('sha256').update(code).digest('base64')}'`);
  for (const m of html.replace(/\r\n?/g, '\n').matchAll(/<script>([\s\S]*?)<\/script>/g)) {
    add(m[1]);
  }
  for (const m of html.matchAll(/<script type="application\/x-deflate"[^>]*>([^<]*)<\/script>/g)) add(zlib.inflateRawSync(Buffer.from(m[1], 'base64')));
  return out;
}

export function cspFor(html, { offline = false } = {}) {
  return [
    "default-src 'self'",
    `script-src 'self' ${inlineHashes(html).join(' ')}`,
    "worker-src 'self' blob:",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data: blob:",
    "media-src 'self' data: blob:",
    `connect-src 'self' data: blob: ${[...MAPS, ...SEISMIC, ...(offline ? OFFLINE : [])].join(' ')}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');
}

const TAG = /<meta http-equiv="Content-Security-Policy" content="[^"]*" \/>/;
export function withCsp(html, opts) {
  if (!TAG.test(html)) throw new Error('Fant ikke innholdsregelen (CSP) i HTML-filen');
  return html.replace(TAG, () => `<meta http-equiv="Content-Security-Policy" content="${cspFor(html, opts)}" />`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = path.join(root, 'index.html');
  fs.writeFileSync(file, withCsp(fs.readFileSync(file, 'utf8')));
  console.log('index.html: innholdsregelen er oppdatert');
}
