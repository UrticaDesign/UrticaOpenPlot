// Seismografen: lesing av miniSEED, oppslag i store døgnfiler, og tegningene. Bruker ikke nettet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARCHIVE } from '../core/seismicArchive.js';
import { listRecords, readSamples } from '../core/miniseed.js';
import { SeismicError, fetchTrace, findQuakes, newestDay } from '../core/seismicFetch.js';
import { GAP, PEAK, assemble, normalize, packTrace, packValues, parseUtc, traceKey, unpackTrace, unpackValues } from '../core/seismicTrace.js';
import { defaultGlobals as newGlobals } from '../core/settings.js';
import { seriesStep } from '../core/series.js';
import { runPipeline } from '../core/pipeline.js';
import { defaultParams, getGenerator } from '../generators/index.js';

// Testene måler strekene i mønsteret, så de holdes hver for seg i stedet for å bindes til lange linjer
const defaultGlobals = () => ({ ...newGlobals(), penLiftMode: 'ends' });

const gen = getGenerator('seismograph');
const draw = (params, inputs, globals = {}) => runPipeline({ generator: gen, params: { ...defaultParams(gen), ...params }, globals: { ...defaultGlobals(), ...globals }, inputs });

/** En post i miniSEED 2 (512 byte): Steim 1 med fire differanser på 8 bit i hvert ord, eller 32 bits heltall. */
function record({ location = '00', channel = 'LHZ', start, rate = 1, samples, steim = false }) {
  const u8 = new Uint8Array(512);
  const d = new DataView(u8.buffer);
  const put = (at, s) => [...s].forEach((c, i) => (u8[at + i] = c.charCodeAt(0)));
  const t = new Date(start);
  put(0, `000001D KONO ${location.padEnd(2)}${channel}IU`);
  d.setUint16(20, t.getUTCFullYear());
  d.setUint16(22, Math.floor((start - Date.UTC(t.getUTCFullYear(), 0, 1)) / 86400000) + 1);
  u8.set([t.getUTCHours(), t.getUTCMinutes(), t.getUTCSeconds()], 24);
  d.setUint16(28, t.getUTCMilliseconds() * 10);
  d.setUint16(30, samples.length);
  d.setInt16(32, rate);
  d.setInt16(34, 1);
  u8[39] = 1;
  d.setUint16(44, 64);
  d.setUint16(46, 48);
  d.setUint16(48, 1000);
  u8.set([steim ? 10 : 3, 1, 9], 52);
  if (!steim) samples.forEach((v, i) => d.setInt32(64 + 4 * i, v));
  else {
    d.setInt32(68, samples[0]);
    d.setInt32(72, samples.at(-1));
    const diffs = samples.map((v, i) => (i ? v - samples[i - 1] : 0));
    for (let q = 0, frame = 0, word = 3, control = 0; q < diffs.length; q += 4) {
      control |= 1 << (30 - 2 * word);
      diffs.slice(q, q + 4).forEach((v, i) => d.setInt8(64 + frame * 64 + word * 4 + i, v));
      d.setInt32(64 + frame * 64, control);
      if (++word > 15) [frame, word, control] = [frame + 1, 1, 0];
    }
  }
  return u8;
}

test('miniSEED: heltall og Steim 1 gir de samme verdiene', () => {
  const samples = Array.from({ length: 100 }, (_, i) => Math.round(60 * Math.sin(i / 3)));
  const start = Date.UTC(2020, 1, 29, 12, 30, 15, 500);
  for (const steim of [false, true]) {
    const u8 = record({ start, samples, steim });
    const [r] = listRecords(u8);
    assert.deepEqual([r.header.station, r.header.location, r.header.channel, r.header.start, r.header.rate, r.header.length], ['KONO', '00', 'LHZ', start, 1, 512]);
    assert.deepEqual([...readSamples(u8, r)], samples);
  }
  const broken = record({ start, samples, steim: true });
  broken[90] ^= 5;
  assert.throws(() => readSamples(broken, listRecords(broken)[0]), /ødelagt/);
});

test('miniSEED 3: hodet og verdiene leses', () => {
  const id = 'FDSN:IU_KONO_00_L_H_Z';
  const u8 = new Uint8Array(40 + id.length + 40);
  const d = new DataView(u8.buffer);
  u8.set([77, 83, 3], 0);
  d.setUint16(8, 2024, true);
  d.setUint16(10, 366, true);
  u8.set([23, 59, 50, 3], 12);
  d.setFloat64(16, 1, true);
  d.setUint32(24, 10, true);
  u8[33] = id.length;
  d.setUint32(36, 40, true);
  [...id].forEach((c, i) => (u8[40 + i] = c.charCodeAt(0)));
  for (let i = 0; i < 10; i++) d.setInt32(40 + id.length + 4 * i, i * 1000 - 3, true);
  const [r] = listRecords(u8);
  assert.deepEqual([r.header.channel, r.header.start], ['LHZ', Date.UTC(2024, 11, 31, 23, 59, 50)]);
  assert.deepEqual([...readSamples(u8, r)], Array.from({ length: 10 }, (_, i) => i * 1000 - 3));
});

/** Et lager med døgnfiler som svarer slik Amazon gjør, også på Range. */
function store(files) {
  const calls = [];
  const fetchFake = async (url, { headers } = {}) => {
    calls.push(url);
    const u = new URL(url);
    if (u.searchParams.has('prefix')) {
      const key = u.searchParams.get('prefix');
      return new Response(files[key] ? `<Contents><Key>${key}</Key><Size>${files[key].length}</Size></Contents>` : '<ListBucketResult/>');
    }
    const [, a, b] = /bytes=(\d+)-(\d+)/.exec(headers.Range);
    return new Response(files[u.pathname.slice(1)].slice(+a, +b + 1), { status: 206 });
  };
  return { calls, fetchFake };
}
const withFetch = async (fake, run) => {
  const real = globalThis.fetch;
  globalThis.fetch = fake;
  try {
    return await run();
  } finally {
    globalThis.fetch = real;
  }
};
const wave = (channel, sec) => Math.round(1000 * Math.sin(sec / 40) + channel.charCodeAt(2) * 7);
const dayOf = (day, skip = () => false) => {
  const parts = [];
  const t0 = Date.parse(`${day}T00:00:00Z`);
  for (const channel of ['BHZ', 'LH1', 'LH2', 'LHZ', 'VHZ'])
    for (let s = 0; s < 86400; s += 100) if (!skip(s)) parts.push(record({ channel, start: t0 + s * 1000, samples: Array.from({ length: 100 }, (_, i) => wave(channel, s + i)) }));
  const out = new Uint8Array(parts.length * 512);
  parts.forEach((p, i) => out.set(p, i * 512));
  return out;
};

test('henter bare den biten av døgnfilen som trengs, også over midnatt', async () => {
  const files = { 'miniseed/IU/2011/070/KONO.IU.2011.070': dayOf('2011-03-11'), 'miniseed/IU/2011/071/KONO.IU.2011.071': dayOf('2011-03-12', (s) => s >= 1000 && s < 1300) };
  const { calls, fetchFake } = store(files);
  const p = { station: 'KONO', day: '2011-03-11', startTime: '23:00', lengthMin: '120' };
  const trace = await withFetch(fetchFake, () => fetchTrace(p));
  assert.equal(trace.id, traceKey(p));
  assert.equal(trace.z.length, 7200);
  assert.equal(trace.start, Date.UTC(2011, 2, 11, 23));
  // Riktig tid: verdiene følger bølgen fra sekund 82800, og hullet neste døgn står åpent
  const mid = 90 * 7;
  for (const i of [0, 100, 3599]) assert.ok(Math.abs((trace.z[i] / PEAK) * 1000 - (wave('LHZ', 82800 + i) - mid)) < 40, `sekund ${i}`);
  assert.equal(trace.z.filter((v) => v === GAP).length, 300);
  assert.equal(trace.z[3600 + 1100], GAP);
  assert.ok(calls.length < 120);
});

test('feil ved henting gir en tekst brukeren kan lese', async () => {
  const p = { station: 'KONO', day: '2011-03-11', startTime: '05:46', lengthMin: '120' };
  const { fetchFake } = store({});
  await withFetch(fetchFake, async () => {
    await assert.rejects(fetchTrace(p), (e) => e instanceof SeismicError && /ingen målinger/.test(e.message));
    await assert.rejects(fetchTrace({ ...p, day: '2011-02-30' }), /år-måned-dag/);
    await assert.rejects(fetchTrace({ ...p, station: 'constructor' }), SeismicError);
    await assert.rejects(newestDay('KONO'), SeismicError);
  });
  await withFetch(async () => { throw new TypeError('nett'); }, () => assert.rejects(fetchTrace(p), /på nett/));
});

test('nyeste dag og listen over jordskjelv', async () => {
  const now = Date.parse('2026-12-27T10:00:00Z');
  const { fetchFake } = store({ 'miniseed/IU/2026/357/KONO.IU.2026.357': new Uint8Array(5) });
  assert.equal(await withFetch(fetchFake, () => newestDay('KONO', { now })), '2026-12-23');
  const asked = [];
  const fake = async (url) => {
    asked.push(decodeURIComponent(url));
    return Response.json({ features: [{ properties: { mag: 9.1, place: 'Japan', time: 5 }, geometry: { coordinates: [1, 2, 29] } }, { properties: { mag: null, time: 6 } }] });
  };
  assert.deepEqual(await withFetch(fake, () => findQuakes('2011-03-11')), [{ magnitude: 9.1, place: 'Japan', time: 5, depthKm: 29 }]);
  // Verden og Norden hentes for seg, og samme skjelv står bare én gang
  assert.deepEqual([asked.length, asked.filter((u) => u.includes('minlatitude=54')).length], [2, 1]);
  assert.match(asked[0], /starttime=2011-03-11T00:00:00.000Z&endtime=2011-03-12T00:00:00.000Z/);
});

test('verdiene pakkes uten tap, og retningene beholder forholdet mellom seg', () => {
  const v = Int16Array.from([0, 5, -8000, 8000, GAP, GAP, 3, -1]);
  assert.deepEqual(unpackValues(packValues(v)), v);
  const flat = normalize({ z: Float64Array.from([10, 110, 10]), n: Float64Array.from([5, 55, 5]), e: Float64Array.from([0, NaN, 0]) });
  assert.deepEqual([[...flat.z], [...flat.n], [...flat.e]], [[0, PEAK, 0], [0, PEAK / 2, 0], [0, GAP, 0]]);
  assert.deepEqual([...assemble([{ start: 0, rate: 4, samples: [1, 3, 5, 7, 9, 9, 9, 9] }], 0, 3000, 1)].slice(0, 2), [4, 9]);
  assert.equal(parseUtc('2024-02-29', '05:46'), Date.UTC(2024, 1, 29, 5, 46));
  for (const bad of [['2023-02-29'], ['tull'], ['2024-01-01', '25:00'], [null]]) assert.equal(parseUtc(...bad), null);
});

test('de kjente jordskjelvene er hele, og bølgene kommer etter at skjelvet startet', () => {
  const { options } = gen.meta.params.find((d) => d.key === 'quake');
  assert.deepEqual([...options].sort(), Object.keys(ARCHIVE).sort());
  for (const id of options) {
    const t = unpackTrace(ARCHIVE[id]);
    for (const c of ['z', 'n', 'e']) {
      assert.ok(t[c].length >= 7200 && t[c].every((v) => v !== GAP), `${id}.${c}`);
    }
    if (!ARCHIVE[id].time) continue;
    // Største utslag kommer etter starten, men innenfor utsnittet
    const at = t.z.reduce((m, v, i) => (Math.abs(v) > Math.abs(t.z[m]) ? i : m), 0) / t.rate;
    assert.ok(at > 30 && at < t.z.length / t.rate - 30, `${id}: ${at}`);
  }
});

test('høyden følger målingen, og kilden står på arket på alle språk', () => {
  // Uten løft er tegningen en ren skalering: halv høyde gir halve utslag
  const heights = (mm) => draw({ rows: 1, amplitudeMm: mm, labels: 'none', timeMarks: false }).layers[0].polylines.flat().map((q) => q[1]);
  const spread = (ys) => Math.max(...ys) - Math.min(...ys);
  assert.ok(Math.abs(spread(heights(20)) / spread(heights(10)) - 2) < 0.02);
  const none = draw({ labels: 'none', timeMarks: false });
  assert.ok(none.layers.length === 1 || !none.layers[1].polylines.length);
  for (const uiLang of ['nb', 'da', 'en', 'sv', 'de']) assert.ok(draw({ timeMarks: false }, {}, { uiLang }).layers[1].polylines.length > 40, uiLang);
});

test('en serie viser ett jordskjelv i hver rute, eller én tegnemåte av den hentede målingen', () => {
  const step = (params, k) => seriesStep({ series: 'variation' }, [{ generator: gen, params: { ...defaultParams(gen), ...params } }], k, 6);
  assert.deepEqual([0, 1].map((k) => step({}, k).entries[0].params.quake), ['tohoku', 'sumatra']);
  assert.match(step({}, 1).label, /^Sumatra/);
  assert.deepEqual([0, 1].map((k) => step({ source: 'date' }, k).entries[0].params.style), ['drum', 'ridge']);
});

test('egen dato: tomt til målingen er hentet, og hull i målingen blir hull i linjen', () => {
  const p = { source: 'date', station: 'KONO', day: '2011-03-11', startTime: '05:46', lengthMin: '120', labels: 'none', timeMarks: false, rows: 1 };
  assert.equal(draw(p).layers.reduce((n, l) => n + l.polylines.length, 0), 0);
  const trace = { ...unpackTrace(ARCHIVE.tohoku), id: traceKey(p) };
  const input = (t) => ({ seismicData: { id: 'x', traces: { [traceKey(p)]: t } } });
  assert.equal(draw(p, input(trace)).layers[0].polylines.length, draw({ labels: 'none', timeMarks: false, rows: 1 }).layers[0].polylines.length);
  const z = trace.z.slice().fill(GAP, 3000, 3600);
  const lines = draw(p, input({ ...trace, z })).layers[0].polylines;
  assert.equal(lines.length, 2);
  for (const style of ['ridge', 'spiral', 'three', 'motion']) assert.ok(draw({ ...p, style }, input({ ...trace, z })).stats.total.polylines > 0, style);
  assert.ok(packTrace(trace).z.length < 20000);
});

test('en rolig dag: linjene flyter ikke sammen, og langsom drift flytter dem ikke', () => {
  const n = 86400;
  const p = { source: 'date', station: 'KONO', day: '2026-12-20', startTime: '00:00', lengthMin: '1440', labels: 'none', timeMarks: false };
  const make = (f) => ({ seismicData: { id: 'x', traces: { [traceKey(p)]: { station: 'KONO', start: Date.UTC(2026, 11, 20), rate: 1, z: Int16Array.from({ length: n }, (_, i) => f(i)) } } } });
  const height = (params, input) => draw({ ...p, ...params }, input).layers[0].polylines.map((pl) => pl.map((q) => q[1])).map((y) => Math.max(...y) - Math.min(...y));
  const sea = make((i) => 6000 * Math.sin(i) * (1 + 0.3 * Math.sin(i / 500)));
  const calmRows = height({}, sea);
  const wild = height({ keepApart: false }, sea);
  assert.ok(Math.max(...calmRows) < 25 && Math.max(...wild) > 40, `${Math.max(...calmRows)} ${Math.max(...wild)}`);
  const drift = make((i) => 7000 * Math.sin((i / n) * 6) + (Math.abs(i - 40000) < 200 ? 900 * Math.sin(i / 6) : 0));
  const rows = height({ waves: 'long', keepApart: false }, drift).sort((a, b) => a - b);
  assert.ok(rows[12] < rows[23] * 0.1, `${rows[12]} ${rows[23]}`);
});
