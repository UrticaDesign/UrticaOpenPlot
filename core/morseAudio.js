// core/morseAudio.js
// Leser en lyd som morse. Ekte morselyder (pip) blir til tekst. Tale, musikk og annen lyd kan ikke leses som ord her,
// så den blir en rytme: korte lyder er prikker, lange er streker, og pausene deler dem opp. DOM-fritt.

import { audioSlice } from './audioSampler.js';

const HOP = 0.004; // sekunder mellom målingene av lydstyrken
// Kodene med nordiske bokstaver går foran de tyske, som er like
const reader = (table) => Object.fromEntries(Object.entries(table).reverse().map(([c, code]) => [code, c]));

/** Lydstyrken hvert 4. millisekund, jevnet ut over `smooth` sekunder. */
function loudness(samples, rate, smooth) {
  const step = Math.max(1, Math.round(HOP * rate));
  const n = Math.floor(samples.length / step);
  const sums = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = i * step; j < (i + 1) * step; j++) s += samples[j] * samples[j];
    sums[i + 1] = sums[i] + s / step;
  }
  const half = Math.round(smooth / HOP / 2);
  return Float32Array.from({ length: n }, (_, i) => {
    const [a, b] = [Math.max(0, i - half), Math.min(n, i + half + 1)];
    return Math.sqrt((sums[b] - sums[a]) / (b - a));
  });
}

/**
 * Bitene med lyd og med stille: { on, len } (sekunder), uten stillheten først og sist.
 * limit (0–1): hvor sterk lyden må være for å telle, mellom bakgrunnen og det sterkeste.
 */
function runs(samples, rate, { limit, smooth, shortest }) {
  const v = loudness(samples, rate, smooth);
  const sorted = Float32Array.from(v).sort();
  const at = (q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] ?? 0;
  const [quiet, loud] = [at(0.05), at(0.97)];
  if (loud < 0.002) return []; // stille
  // Jevn lyd uten pauser har ingen bakgrunn å måle mot
  const floor = quiet > loud * 0.6 ? 0 : quiet;
  const [up, down] = [limit, limit * 0.75].map((f) => floor + (loud - floor) * f);
  const out = [];
  let on = false;
  for (const x of v) {
    on = on ? x > down : x > up;
    if (out.length && out.at(-1).on === on) out.at(-1).len += HOP;
    else out.push({ on, len: HOP });
  }
  // Først tettes hull som er for korte til å være pauser, så fjernes knepp som er for korte til å være lyder
  const tidy = (list, drop) => {
    const r = [];
    for (const x of list) {
      const same = drop(x) ? !x.on : x.on;
      if (r.length && r.at(-1).on === same) r.at(-1).len += x.len;
      else r.push({ on: same, len: x.len });
    }
    return r;
  };
  const clean = tidy(tidy(out, (x) => !x.on && x.len < shortest), (x) => x.on && x.len < shortest);
  while (clean.length && !clean[0].on) clean.shift();
  while (clean.length && !clean.at(-1).on) clean.pop();
  return clean;
}

/** Deler lengder i korte og lange. Gir gjennomsnittet i hver gruppe, og grensen mellom dem. */
function twoKinds(list) {
  const logs = list.map(Math.log);
  let [a, b] = [Math.min(...logs), Math.max(...logs)];
  for (let k = 0; k < 20; k++) {
    const mid = (a + b) / 2;
    const [low, high] = [logs.filter((x) => x <= mid), logs.filter((x) => x > mid)];
    if (!low.length || !high.length) break;
    [a, b] = [low, high].map((l) => l.reduce((s, x) => s + x, 0) / l.length);
  }
  return { short: Math.exp(a), long: Math.exp(b), limit: Math.exp((a + b) / 2) };
}

/** Bitene → ord med tegn. kind(len) sier om en pause er inni et tegn (0), mellom tegn (1) eller mellom ord (2). */
function group(list, dash, kind) {
  const words = [['']];
  for (const { on, len } of list) {
    if (on) words.at(-1)[words.at(-1).length - 1] += len > dash ? '-' : '.';
    else if (kind(len) === 2) words.push(['']);
    else if (kind(len) === 1) words.at(-1).push('');
  }
  return words;
}

/** Leser pip som morse. sure er false når lengdene ikke følger morsens regler: prikk 1, strek 3, pauser 1, 3 og 7. */
function readCode(list, byCode) {
  const [ons, offs] = [true, false].map((k) => list.filter((x) => x.on === k).map((x) => x.len));
  if (!ons.length) return null;
  const k = twoKinds(ons);
  const both = k.long > k.short * 1.7;
  // Klang og målingen gjør hvert pip litt lengre og hver pause like mye kortere. Strek minus prikk er alltid to prikker.
  let unit = both ? (k.long - k.short) / 2 : k.short;
  // Bare prikker eller bare streker: pausen inni et tegn er én prikk lang
  if (!both && offs.length && Math.min(...offs) < k.short * 0.6) unit = k.short / 3;
  const extra = both ? Math.max(-0.5 * unit, Math.min(k.short * 0.8, k.short - unit)) : 0;
  const words = group(list, both ? k.short + unit : unit * 2, (len) => { const u = (len + extra) / unit; return u < 2 ? 0 : u < 5 ? 1 : 2; });
  const letters = words.flat();
  const known = letters.filter((c) => byCode[c]).length / letters.length;
  const part = (l, ok) => (l.length ? l.filter(ok).length / l.length : 1);
  const near = part(ons, (l) => Math.min(Math.abs((l - extra) / unit - 1), Math.abs((l - extra) / unit - 3) / 1.5) < 0.45);
  const paused = part(offs, (l) => { const u = (l + extra) / unit; return Math.min(Math.abs(u - 1), Math.abs(u - 3) / 1.5) < 0.45 || u > 5; });
  const sure = both && Math.abs(k.short / unit - 1) < 0.85 && ons.length >= 3 && known >= 0.8 && near >= 0.85 && paused >= 0.8;
  return { words, sure, text: words.map((w) => w.map((c) => byCode[c] ?? '?').join('')).join(' ') };
}

/** Lyd uten morse: korte lyder er prikker, lange er streker, og pausene deles i tre etter hvor lange de er. */
function readRhythm(list) {
  const [ons, offs] = [true, false].map((k) => list.filter((x) => x.on === k).map((x) => x.len));
  if (!ons.length) return null;
  const k = twoKinds(ons);
  const sorted = [...offs].sort((a, b) => a - b);
  const at = (q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] ?? 0;
  const [letter, word] = [at(0.5), Math.max(at(0.85), 0.25)];
  return { words: group(list, k.long > k.short * 1.4 ? k.limit : Infinity, (len) => (len > word ? 2 : len > letter ? 1 : 0)), sure: true, text: '' };
}

/**
 * Lyden som morse: { words: [[{ letter, code }]], kind: 'code' | 'rhythm' | 'none', text }.
 * how: 'auto' leser pip som morse og alt annet som rytme, 'code' og 'rhythm' bestemmer det selv.
 */
export function soundToMorse(audio, { startTimeSec = 0, durationSec = 120, soundAs = 'auto', soundLimit = 0.3 } = {}, table) {
  const none = { words: [], kind: 'none', text: '' };
  if (!audio?.samples?.length) return none;
  const from = Math.min(startTimeSec, Math.max(0, audio.duration - 0.2));
  const samples = audioSlice(audio, from, durationSec);
  const byCode = reader(table);
  const code = soundAs === 'rhythm' ? null : readCode(runs(samples, audio.sampleRate, { limit: Math.max(0.05, soundLimit), smooth: 0.012, shortest: 0.012 }), byCode);
  const isCode = code && (soundAs === 'code' || code.sure);
  const got = isCode ? code : readRhythm(runs(samples, audio.sampleRate, { limit: Math.max(0.05, soundLimit), smooth: 0.04, shortest: 0.04 }));
  if (!got) return none;
  return { words: got.words.map((w) => w.map((c) => ({ letter: (isCode && byCode[c]) || '', code: c }))), kind: isCode ? 'code' : 'rhythm', text: got.text };
}
