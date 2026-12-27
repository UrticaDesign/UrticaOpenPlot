// core/miniseed.js
// Leser miniSEED (versjon 2 og 3), formatet verdens seismografer lagres i. DOM-fri, skrevet fra bunnen av etter
// beskrivelsene hos FDSN: https://www.fdsn.org/publications/ (SEED 2.4) og https://docs.fdsn.org/projects/miniseed3/

const text = (u8, a, n) => String.fromCharCode(...u8.subarray(a, a + n));
const dayMs = (year, day, h, m, s, frac) => Date.UTC(year, 0, 1, h, m, s) + (day - 1) * 86400000 + frac;
const pow2 = (v) => 2 ** v;

/** Hodet til posten som starter i byte i, eller null når det ikke starter en gyldig post der. */
export function readHeader(u8, i) {
  if (i + 64 > u8.length) return null;
  const d = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (u8[i] === 77 && u8[i + 1] === 83 && u8[i + 2] === 3) return header3(u8, d, i);
  return header2(u8, d, i);
}

function header2(u8, d, i) {
  for (let k = 0; k < 6; k++) if (u8[i + k] !== 32 && (u8[i + k] < 48 || u8[i + k] > 57)) return null;
  if (!'DRQM'.includes(String.fromCharCode(u8[i + 6])) || (u8[i + 7] !== 32 && u8[i + 7] !== 0)) return null;
  // Eldre filer kan ha tall med minst betydning først; et gyldig årstall avgjør
  const little = !validDate(d.getUint16(i + 20), d.getUint16(i + 22));
  const u16 = (o) => d.getUint16(i + o, little);
  if (!validDate(u16(20), u16(22)) || u8[i + 24] > 23 || u8[i + 25] > 59 || u8[i + 26] > 60) return null;
  const factor = d.getInt16(i + 32, little);
  const mult = d.getInt16(i + 34, little);
  const h = {
    version: 2,
    station: text(u8, i + 8, 5).trim(),
    location: text(u8, i + 13, 2).trim(),
    channel: text(u8, i + 15, 3).trim(),
    start: dayMs(u16(20), u16(22), u8[i + 24], u8[i + 25], u8[i + 26], u16(28) / 10),
    count: u16(30),
    rate: factor && mult ? (factor > 0 ? factor : -1 / factor) * (mult > 0 ? mult : -1 / mult) : 0,
    dataAt: u16(44),
    length: 0,
    encoding: 0,
    little: false,
  };
  let at = u16(46);
  for (let k = 0; k < 16 && at >= 48 && i + at + 8 <= u8.length; k++) {
    const type = u16(at);
    if (type === 1000) {
      h.encoding = u8[i + at + 4];
      h.little = u8[i + at + 5] === 0;
      h.length = pow2(u8[i + at + 6]);
    } else if (type === 100) {
      const exact = d.getFloat32(i + at + 4, little);
      if (exact > 0) h.rate = exact;
    }
    const next = u16(at + 2);
    if (next <= at) break;
    at = next;
  }
  return h.length >= 128 && h.length <= 1048576 ? h : null;
}

function header3(u8, d, i) {
  const year = d.getUint16(i + 8, true);
  const day = d.getUint16(i + 10, true);
  if (!validDate(year, day)) return null;
  const rate = d.getFloat64(i + 16, true);
  const idLength = u8[i + 33];
  const dataAt = 40 + idLength + d.getUint16(i + 34, true);
  // For eksempel «FDSN:IU_KONO_00_L_H_Z»
  const [, station = '', location = '', ...code] = text(u8, i + 40, Math.min(idLength, u8.length - i - 40)).replace(/^FDSN:/, '').split('_');
  return {
    version: 3,
    station,
    location,
    channel: code.join(''),
    start: dayMs(year, day, u8[i + 12], u8[i + 13], u8[i + 14], d.getUint32(i + 4, true) / 1e6),
    count: d.getUint32(i + 24, true),
    rate: rate < 0 ? -1 / rate : rate,
    dataAt,
    length: dataAt + d.getUint32(i + 36, true),
    encoding: u8[i + 15],
    little: u8[i + 15] !== 10 && u8[i + 15] !== 11, // Steim er alltid lagret med mest betydning først
  };
}

const validDate = (year, day) => year >= 1960 && year <= 2100 && day >= 1 && day <= 366;

/** Finner første post fra og med byte `from`: { at, header } eller null. */
export function findRecord(u8, from = 0) {
  for (let i = from; i + 64 <= u8.length; i++) {
    const c = u8[i + 6];
    if (!(u8[i] === 77 && u8[i + 1] === 83) && c !== 68 && c !== 82 && c !== 81 && c !== 77) continue;
    const header = readHeader(u8, i);
    if (header) return { at: i, header };
  }
  return null;
}

/** Alle hele poster i dataene, i den rekkefølgen de ligger. */
export function listRecords(u8) {
  const out = [];
  let at = 0;
  while (at < u8.length) {
    let header = readHeader(u8, at);
    if (!header) {
      const next = findRecord(u8, at + 1);
      if (!next) break;
      ({ at, header } = next);
    }
    if (at + header.length > u8.length) break;
    out.push({ at, header });
    at += header.length;
  }
  return out;
}

/** Målingene i én post. */
export function readSamples(u8, { at, header: h }) {
  const d = new DataView(u8.buffer, u8.byteOffset + at + h.dataAt, h.length - h.dataAt);
  const n = h.count;
  if (h.encoding === 10 || h.encoding === 11) return steim(d, n, h.encoding === 11);
  const size = { 1: 2, 3: 4, 4: 4, 5: 8 }[h.encoding];
  if (!size) throw new Error('Målingene er lagret på en måte programmet ikke kan lese.');
  if (n * size > d.byteLength) throw new Error('En del av målingene er ødelagt.');
  const get = { 1: 'getInt16', 3: 'getInt32', 4: 'getFloat32', 5: 'getFloat64' }[h.encoding];
  return Float64Array.from({ length: n }, (_, k) => d[get](k * size, h.little));
}

/** Steim 1 og 2: differanser i rammer på 64 byte. Den siste verdien er lagret for seg og brukes som kontroll. */
function steim(d, n, two) {
  const out = new Float64Array(n);
  if (!n) return out;
  let k = 0;
  let value = d.getInt32(4);
  const last = d.getInt32(8);
  const add = (diff) => {
    if (k >= n) return;
    if (k) value += diff; // den første differansen hører til posten før
    out[k++] = value;
  };
  const split = (word, count, bits) => {
    for (let q = count - 1; q >= 0; q--) add((word << (32 - bits * (q + 1))) >> (32 - bits));
  };
  for (let f = 0; f + 64 <= d.byteLength && k < n; f += 64) {
    const control = d.getUint32(f);
    for (let w = f ? 1 : 3; w < 16 && k < n; w++) {
      const code = (control >>> (30 - 2 * w)) & 3;
      if (!code) continue;
      const word = d.getInt32(f + 4 * w);
      if (code === 1) split(word, 4, 8);
      else if (!two) split(word, code === 2 ? 2 : 1, code === 2 ? 16 : 32);
      else {
        const sub = word >>> 30;
        const [count, bits] = (code === 2 ? { 1: [1, 30], 2: [2, 15], 3: [3, 10] } : { 0: [5, 6], 1: [6, 5], 2: [7, 4] })[sub] ?? [];
        if (!count) throw new Error('En del av målingene er ødelagt.');
        split(word, count, bits);
      }
    }
  }
  if (k !== n || value !== last) throw new Error('En del av målingene er ødelagt.');
  return out;
}
