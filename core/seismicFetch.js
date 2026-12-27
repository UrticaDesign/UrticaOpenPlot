// core/seismicFetch.js
// Henter ekte seismografmålinger fra EarthScopes åpne lager hos Amazon (CC BY 4.0), fra 1988 til omtrent tre dager siden:
//   https://docs.earthscope.org/sponsored-open-data
// Det er én fil per stasjon og døgn, ofte 20–100 MB. Postene ligger sortert etter plassering, kanal og tid, så programmet
// slår opp i filen og henter bare den lille biten som trengs. DOM-fri.

import { findRecord, listRecords, readSamples } from './miniseed.js';
import { COMPONENTS, assemble, normalize, parseUtc, traceKey } from './seismicTrace.js';
import { STATIONS } from './seismicStations.js';

const BUCKET = 'https://earthscope-geophysical-data.s3.amazonaws.com';
const DAY = 86400000;
const NEAR = 65536; // så nøyaktig slås det opp (byte)
const PROBE = 12288;
const FAN = 7; // oppslag som gjøres samtidig
const LOCATIONS = ['00', '10', ''];
const MAX_BYTES = 24e6;

export class SeismicError extends Error {}
export const NO_DATA = 'Seismografen har ingen målinger for dette tidsrommet. Velg en annen dag eller stasjon.';
const NO_NET = 'Målingene kunne ikke hentes. Sjekk at maskinen er på nett, og prøv igjen.';
const BAD_DATE = 'Skriv datoen som år-måned-dag, for eksempel 2011-03-11, og klokkeslettet som 05:46.';

async function ask(url, init) {
  let res;
  try {
    res = await fetch(url, init);
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new SeismicError(NO_NET);
  }
  if (!res.ok) throw new SeismicError(res.status === 404 ? NO_DATA : NO_NET);
  return res;
}

const dayName = (ms) => {
  const d = new Date(ms);
  const year = d.getUTCFullYear();
  return { year, day: String(Math.floor((ms - Date.UTC(year, 0, 1)) / DAY) + 1).padStart(3, '0') };
};

/** Døgnfilen for en stasjon: { key, size }, eller null når den ikke finnes. */
async function dayFile(station, ms, signal) {
  const { year, day } = dayName(ms);
  const net = STATIONS[station][0];
  const key = `miniseed/${net}/${year}/${day}/${station}.${net}.${year}.${day}`;
  const xml = await (await ask(`${BUCKET}/?list-type=2&max-keys=1&prefix=${encodeURIComponent(key)}`, { signal })).text();
  const size = +(/<Size>(\d+)<\/Size>/.exec(xml)?.[1] ?? 0);
  return size && xml.includes(`<Key>${key}</Key>`) ? { key, size } : null;
}

// Nettleseren lar ellers forespørsler til samme fil vente på hverandre, og lagrer biter ingen spør om igjen
async function readBytes(file, from, to, signal) {
  const res = await ask(`${BUCKET}/${file.key}`, { signal, cache: 'no-store', headers: { Range: `bytes=${from}-${Math.min(to, file.size) - 1}` } });
  const u8 = new Uint8Array(await res.arrayBuffer());
  // Et mellomledd som ikke forstår Range, svarer med hele filen
  return res.status === 206 ? u8 : u8.subarray(from, to);
}

const order = (a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : a[2] - b[2]);

/** Slår opp i en døgnfil. locate(mål) gir en byte som ligger høyst NEAR foran den første posten fra og med målet. */
function lookup(file, signal) {
  const seen = new Map();
  const keyAt = (at) => {
    if (!seen.has(at)) {
      seen.set(at, readBytes(file, at, at + PROBE, signal).then((u8) => {
        const h = findRecord(u8)?.header;
        return h ? [h.location, h.channel, h.start] : null;
      }));
    }
    return seen.get(at);
  };
  return async (goal) => {
    let lo = 0;
    let hi = file.size;
    while (hi - lo > NEAR) {
      const step = (hi - lo) / (FAN + 1);
      const at = [...new Set(Array.from({ length: FAN }, (_, k) => Math.floor((lo + step * (k + 1)) / 512) * 512))].filter((q) => q > lo && q < hi);
      const keys = await Promise.all(at.map(keyAt));
      let a = lo;
      let b = hi;
      keys.forEach((k, i) => {
        if (k && order(k, goal) < 0) a = Math.max(a, at[i]);
      });
      keys.forEach((k, i) => {
        if (at[i] > a && (!k || order(k, goal) >= 0)) b = Math.min(b, at[i]);
      });
      if (a === lo && b === hi) break;
      lo = a;
      hi = b;
    }
    return { lo, hi };
  };
}

/** Postene for én kanal i tidsrommet, som [{ start, rate, samples }]. */
async function readChannel(file, locate, location, channel, t0, t1, signal) {
  const from = (await locate([location, channel, t0 - 900000])).lo;
  const to = (await locate([location, channel, t1])).hi;
  if (to - from > MAX_BYTES) throw new SeismicError('Tidsrommet gir for mye data. Velg en kortere lengde.');
  const u8 = await readBytes(file, from, to + PROBE, signal);
  const first = findRecord(u8);
  if (!first) return [];
  const out = [];
  for (const r of listRecords(u8.subarray(first.at))) {
    const h = r.header;
    if (h.location !== location || h.channel !== channel || !h.rate || !h.count) continue;
    if (h.start >= t1 || h.start + (h.count / h.rate) * 1000 <= t0) continue;
    try {
      out.push({ start: h.start, rate: h.rate, samples: readSamples(u8.subarray(first.at), r) });
    } catch {
      /* en ødelagt post blir et hull i linjen, ikke gjettede verdier */
    }
  }
  return out;
}

/** Hvor tett målingene trengs: over en time holder det med én verdi i sekundet. */
export const bandFor = (minutes) => (minutes > 60 ? { band: 'LH', rate: 1 } : { band: 'BH', rate: minutes <= 10 ? 20 : minutes <= 30 ? 10 : 5 });

/**
 * Henter en måling. p: { station, day: '2011-03-11', startTime: '05:46', lengthMin }
 * Feil gis som SeismicError med en tekst brukeren kan lese.
 */
export async function fetchTrace(p, { signal, onProgress } = {}) {
  const minutes = Number(p.lengthMin);
  const t0 = parseUtc(p.day, p.startTime);
  if (t0 === null) throw new SeismicError(BAD_DATE);
  const t1 = t0 + minutes * 60000;
  if (!Object.hasOwn(STATIONS, p.station) || !(minutes > 0 && minutes <= 1440)) throw new SeismicError(NO_DATA);
  const { band, rate } = bandFor(minutes);
  const days = [];
  for (let d = Math.floor(t0 / DAY) * DAY; d < t1; d += DAY) days.push(d);
  const files = (await Promise.all(days.map((d) => dayFile(p.station, d, signal)))).filter(Boolean);
  if (!files.length) throw new SeismicError(NO_DATA);
  onProgress?.(0.1);
  const finders = files.map((f) => lookup(f, signal));
  const read = async (location, code) => (await Promise.all(files.map((f, i) => readChannel(f, finders[i], location, band + code, t0, t1, signal)))).flat();
  for (const location of LOCATIONS) {
    const z = await read(location, 'Z');
    if (!z.length) continue;
    onProgress?.(0.5);
    // Vannrett: N og E, eller 1 og 2 når instrumentet ikke står helt nord–sør
    const side = async (codes) => {
      for (const c of codes) {
        const got = await read(location, c);
        if (got.length) return got;
      }
      return null;
    };
    const [n, e] = await Promise.all([side(['1', 'N']), side(['2', 'E'])]);
    onProgress?.(0.9);
    const series = { z, n, e };
    const parts = Object.fromEntries(COMPONENTS.filter((c) => series[c]).map((c) => [c, assemble(series[c], t0, t1, rate)]));
    return { id: traceKey(p), station: p.station, start: t0, rate, ...normalize(parts) };
  }
  throw new SeismicError(NO_DATA);
}

/** Siste døgn stasjonen har levert målinger for, som '2026-12-24'. */
export async function newestDay(station, { now = Date.now(), signal } = {}) {
  const today = Math.floor(now / DAY) * DAY;
  for (let from = 1; from <= 28; from += 7) {
    const list = Array.from({ length: 7 }, (_, k) => today - (from + k) * DAY);
    const found = await Promise.all(list.map((d) => dayFile(station, d, signal)));
    const at = found.findIndex(Boolean);
    if (at >= 0) return new Date(list[at]).toISOString().slice(0, 10);
  }
  throw new SeismicError(NO_DATA);
}

const USGS = 'https://earthquake.usgs.gov/fdsnws/event/1/query';

// Skjelv i Norden er sjelden blant de sterkeste i verden, og hentes derfor for seg, også de svakere
const NORDIC = { minlatitude: 54, maxlatitude: 82, minlongitude: -25, maxlongitude: 35, minmagnitude: 3 };

/** De sterkeste jordskjelvene i verden et døgn (UTC), og de sterkeste i Norden: [{ magnitude, place, time, depthKm }]. */
export async function findQuakes(day, { signal } = {}) {
  const t0 = parseUtc(day);
  if (t0 === null) throw new SeismicError(BAD_DATE);
  const list = async (more) => {
    const q = new URLSearchParams({ format: 'geojson', starttime: new Date(t0).toISOString(), endtime: new Date(t0 + DAY).toISOString(), orderby: 'magnitude', ...more });
    return (await (await ask(`${USGS}?${q}`, { signal })).json()).features ?? [];
  };
  const all = (await Promise.all([list({ minmagnitude: 4, limit: 12 }), list({ ...NORDIC, limit: 6 })])).flat();
  return [...new Map(all.map((f) => [f.properties?.time, f])).values()]
    .filter((f) => Number.isFinite(f.properties?.mag) && Number.isFinite(f.properties?.time))
    .map((f) => ({ magnitude: f.properties.mag, place: String(f.properties.place ?? '').slice(0, 80), time: f.properties.time, depthKm: f.geometry?.coordinates?.[2] ?? null }))
    .sort((a, b) => b.magnitude - a.magnitude);
}
