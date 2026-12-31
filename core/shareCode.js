// core/shareCode.js
// Kort innstillingskode: bare det som er endret fra standard, pakket (deflate) og skrevet som
// base64url. Brukes i PDF-en, i delingslenker og i QR-koder, og kan limes inn igjen i generatoren.

import { OLD_GLOBAL_FILL, withOldFill } from './oldFill.js';
import { OLD_GAPS } from './closeGaps.js';
import { oldStrokes } from './penTypes.js';
import { oldTiles } from './tiles.js';

const PREFIX = 'PPG1-';
// Store tekstverdier (bilder, opplastede former, håndskrevne signaturer) tas ikke med i koden
const MAX_TEXT = 400;
// En kode er vanligvis noen få kB. En liten, ondsinnet kode kan pakkes ut til mange GB, så det stoppes her
const MAX_CODE_CHARS = 300_000;
export const MAX_UNPACKED_BYTES = 2_000_000;

// Flere lag enn dette finnes ikke i en tegning. Hvert lag koster mye mer å gjøre klart enn det tar i koden
const MAX_CODE_LAYERS = 60;

/**
 * En kode har bare det som er endret fra standard. Skjelettene fikk ny standard (plansjer) 27. desember 2026:
 * nye koder sier alltid tegnemåten og detaljnivået, og koder uten dem er eldre og får den gamle standarden.
 */
// Standardverdier som er endret etter at lenker ble delt. En lenke lagrer bare det som avviker fra standard,
// så en lenke fra før nevner ikke disse feltene og skal få den gamle verdien. Nye lenker nevner dem alltid.
// Endres en standard senere, føres den gamle verdien opp her.
export const OLD_DEFAULTS = {
  ...OLD_GAPS,
  rockArt: { figure: 'farmers', count: 19 },
  seedHeads: { species: 'umbel' },
  ferns: { ...OLD_GAPS.ferns, species: 'maleFern' },
  leafVeins: { ...OLD_GAPS.leafVeins, species: 'tracedBirch' }, // sporet, se core/moved.js
  skeletons: { ...OLD_GAPS.skeletons, source: 'drawn' },
  shells: { ...OLD_GAPS.shells, species: 'scallop' },
  boids: { count: 140, trailSteps: 260 },
  guilloche: { strandCount: 9, waveFrequency: 48, loopSize: 0.6 },
  rhythm: { repeatRows: 1, echo: 1 },
};
const oldDefaults = (id, p) => ({
  ...(id === 'skeletons' ? { ...(!p?.look && { species: 'trex', look: 'built' }), ...(!p?.detail && { detail: '2' }) } : {}),
  ...Object.fromEntries(Object.entries(OLD_DEFAULTS[id] ?? {}).filter(([k]) => p?.[k] === undefined)),
});
const always = (id, p) => ({
  ...(id === 'skeletons' && p?.look ? { look: p.look, detail: p.detail ?? '2' } : {}),
  ...Object.fromEntries(Object.keys(OLD_DEFAULTS[id] ?? {}).filter((k) => p?.[k] !== undefined).map((k) => [k, p[k]])),
});

// Lange linjer ble standard 28. desember 2026: nye koder sier alltid hvor mange ganger strekene tegnes (se oldStrokes)
// og sømløse mønstre sier alltid om de går helt ut til margen (se oldTiles)
const alwaysGlobals = (g) => ({ ...(g?.drawTimes ? { drawTimes: g.drawTimes } : {}), ...(g?.tileMode && g.tileMode !== 'none' ? { tileFill: !!g.tileFill } : {}) });

/** Koder uten dette merket er fra før «Håndtegnet» ble standardfyllet, og får fyllet de hadde. */
const HAND_FILL = 1;

/** left får nøklene til det som er for stort for koden. */
function diff(values, defaults, left = []) {
  const out = {};
  for (const [k, v] of Object.entries(values || {})) {
    if (v === undefined || typeof v === 'function') continue;
    const d = defaults ? defaults[k] : undefined;
    const json = JSON.stringify(v);
    if (json === JSON.stringify(d)) continue;
    if (typeof v === 'string' ? v.length > MAX_TEXT : k !== 'layerFills' && k !== 'areaFills' && v && typeof v === 'object' && json.length > MAX_TEXT * 4) {
      left.push(k);
      continue;
    }
    out[k] = v;
  }
  return out;
}

/**
 * Lager det korte oppsettet som kodes. getDefaults(generatorId) gir standardverdiene for en
 * generator, globalDefaults standardverdiene for de felles innstillingene. left: en liste som får
 * nøklene til innstillingene som er for store til å bli med.
 */
export function compactPreset(preset, getDefaults, globalDefaults, left = []) {
  const out = { f: HAND_FILL, g: preset.generatorId, p: { ...diff(preset.params, getDefaults(preset.generatorId), left), ...always(preset.generatorId, preset.params) }, G: { ...diff(preset.globals, globalDefaults, left), ...alwaysGlobals(preset.globals) } };
  if (preset.stack && preset.stack.length > 1) {
    out.s = preset.stack.map((e) => {
      const o = { g: e.generatorId, p: { ...diff(e.params, getDefaults(e.generatorId), left), ...always(e.generatorId, e.params) } };
      if (e.enabled === false) o.off = 1;
      if (e.shapeArea && e.shapeArea !== 'global') o.a = e.shapeArea;
      if (e.haloMm) o.l = e.haloMm;
      if (e.color) o.c = e.color;
      if (e.hand && e.hand !== 'global') o.h = e.hand;
      return o;
    });
  }
  return out;
}

/** Tilbake til et vanlig oppsett (samme form som presetManager.makePreset). */
export function expandPreset(c, getDefaults, globalDefaults) {
  const filled = (id, p) => (c.f ? p : withOldFill(id, p));
  const preset = {
    app: 'UrticaOpenPlot',
    generatorId: c.g,
    params: { ...getDefaults(c.g), ...oldDefaults(c.g, c.p), ...filled(c.g, c.p || {}) },
    globals: { ...globalDefaults, ...(c.f ? {} : OLD_GLOBAL_FILL), ...oldTiles(oldStrokes({ ...(c.G || {}) }), c.g) },
  };
  if (Array.isArray(c.s) && c.s.length > 1) {
    preset.stack = c.s.map((e) => ({ generatorId: e.g, params: { ...getDefaults(e.g), ...oldDefaults(e.g, e.p), ...filled(e.g, e.p || {}) }, enabled: !e.off, shapeArea: e.a || 'global', color: e.c, hand: e.h, haloMm: e.l || undefined }));
  }
  return preset;
}

function toBase64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(s) {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function pipe(bytes, stream, maxBytes = Infinity) {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader();
  const parts = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > maxBytes) {
      await reader.cancel().catch(() => {});
      throw new Error('Koden er for stor.');
    }
    parts.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

/** Koder et kompakt oppsett til tekst som «PPG1-…». */
export async function encodeCode(compact) {
  const json = new TextEncoder().encode(JSON.stringify(compact));
  let packed = json;
  let tag = 'j';
  if (typeof CompressionStream === 'function') {
    try {
      packed = await pipe(json, new CompressionStream('deflate-raw'));
      tag = 'z';
    } catch {
      packed = json;
    }
  }
  return PREFIX + tag + toBase64Url(packed);
}

/** Leser en kode (mellomrom og linjeskift i koden er lov, f.eks. når den er kopiert fra PDF). */
export async function decodeCode(text) {
  let s = String(text || '').replace(/\s+/g, '');
  // En hel lenke kan også limes inn
  const m = /[#&?]k=([A-Za-z0-9_-]+)/.exec(s);
  if (m) s = m[1];
  if (s.startsWith(PREFIX)) s = s.slice(PREFIX.length);
  else if (s.startsWith('PPG1')) s = s.slice(4);
  if (s.length > MAX_CODE_CHARS) throw new Error('Koden er for stor.');
  const tag = s[0];
  if (tag !== 'z' && tag !== 'j') throw new Error('Dette ser ikke ut som en innstillingskode.');
  let bytes = fromBase64Url(s.slice(1));
  if (tag === 'z') {
    if (typeof DecompressionStream !== 'function') throw new Error('Nettleseren kan ikke pakke ut koden.');
    bytes = await pipe(bytes, new DecompressionStream('deflate-raw'), MAX_UNPACKED_BYTES);
  }
  const obj = JSON.parse(new TextDecoder().decode(bytes));
  if (!obj || typeof obj.g !== 'string') throw new Error('Koden mangler algoritme.');
  if (Array.isArray(obj.s) && obj.s.length > MAX_CODE_LAYERS) throw new Error('Koden er for stor.');
  return obj;
}

/** Deler en lang kode i biter med mellomrom, så den kan brytes over flere linjer i PDF-en. */
export function chunkCode(code, n = 56) {
  const out = [];
  for (let i = 0; i < code.length; i += n) out.push(code.slice(i, i + n));
  return out;
}
