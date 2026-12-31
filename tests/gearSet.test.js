// Tannhjulsettet: delene må passe i hverandre, tegne den linjen programmet viser, og kunne lages i full størrelse
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getGenerator, defaultParams } from '../generators/index.js';
import { MIN_DIFFERENCE, buildParts, chosenWheel, describeParts, figureOf, gearCurve, packParts, parseWheels, wheelPose } from '../core/gearSet.js';
import { partSTL, partTriangles, sheetSVG, sheetsPDF } from '../core/gearFiles.js';

const gen = getGenerator('gearSet');
const P = (more = {}) => ({ ...defaultParams(gen), ...more });
const TAU = Math.PI * 2;

/** Er punktet inni mangekanten? */
const inside = ([x, y], pl) => {
  let c = false;
  for (let i = 0, j = pl.length - 1; i < pl.length; j = i++) if (pl[i][1] > y !== pl[j][1] > y && x < ((pl[j][0] - pl[i][0]) * (y - pl[i][1])) / (pl[j][1] - pl[i][1]) + pl[i][0]) c = !c;
  return c;
};
const moved = (pl, { x, y, turn }) => pl.map(([a, b]) => [x + a * Math.cos(turn) - b * Math.sin(turn), y + a * Math.sin(turn) + b * Math.cos(turn)]);
const area = (pl) => Math.abs(pl.reduce((s, q, i) => { const n = pl[(i + 1) % pl.length]; return s + q[0] * n[1] - n[0] * q[1]; }, 0) / 2);

/** Antall punkter der hjulet og ringen ligger oppå hverandre når hjulet ruller. */
function clashes(p, z) {
  const [ring, ...wheels] = buildParts(p);
  const wheel = wheels.find((w) => w.teeth === z);
  const outside = p.side === 'outside';
  const w = { z, outside, ring: outside ? ring.outerTeeth : ring.teeth, m: p.toothMm };
  let n = 0;
  for (let i = 0; i < 24; i++) {
    const pose = wheelPose(w, (TAU * i) / (24 * w.ring) + (TAU * i) / 7);
    const own = moved(wheel.outline, pose);
    if (outside) n += own.filter((q) => inside(q, ring.outline)).length + ring.outline.filter((q) => inside(q, own)).length;
    else n += own.filter((q) => !inside(q, ring.opening)).length + ring.opening.filter((q) => inside(q, own)).length;
  }
  return n;
}

test('tennene går fri av hverandre hele veien rundt, også når hjulet er nesten like stort som ringen', () => {
  for (const [ringIn, ringOut] of [[60, 84], [96, 120], [144, 168]]) {
    for (const z of [12, 18, 24, 45, ringIn - MIN_DIFFERENCE]) {
      const p = P({ ringIn, ringOut, wheelTeeth: String(z), playMm: 0.1 });
      assert.equal(clashes(p, z), 0, `inni ${ringIn}/${z}`);
      assert.equal(clashes({ ...p, side: 'outside' }, z), 0, `utenpå ${ringOut}/${z}`);
    }
  }
});

test('testen over merker det når tennene er for store', () => {
  assert.ok(clashes(P({ ringIn: 96, wheelTeeth: '95', playMm: 0 }), 95) > 0);
  assert.ok(clashes(P({ playMm: -1 }), 63) > 0);
});

test('linjen er én lukket strek med så mange spisser som tannhjulene gir', () => {
  assert.deepEqual(figureOf(96, 63), { points: 32, turns: 21 });
  assert.deepEqual(figureOf(96, 36), { points: 8, turns: 3 });
  for (const side of ['inside', 'outside']) {
    const w = chosenWheel(P({ side, wheelNo: 3, wheelTeeth: '24, 30, 36' }));
    const pl = gearCurve(w, 1);
    assert.deepEqual(pl[0], pl.at(-1));
    const rs = pl.map((q) => Math.hypot(...q));
    const tops = rs.filter((r, i) => i && r > rs[i - 1] && r >= rs[(i + 1) % (rs.length - 1)]).length;
    assert.ok(Math.abs(tops - figureOf(w.ring, w.z).points) <= 1, `${side}: ${tops}`);
  }
  const drawn = gen.generate({ boundsMm: { x: 10, y: 10, w: 190, h: 277 }, params: P() });
  assert.equal(drawn.length, 1);
  assert.equal(drawn[0].polylines.length, 1);
});

test('hullet på delen følger linjen i tegningen', () => {
  const p = P({ holeNo: 4 });
  const w = chosenWheel(p);
  const part = buildParts(p).find((q) => q.teeth === w.z && q.kind === 'wheel');
  const pl = gearCurve(w, 4);
  const { turns } = figureOf(w.ring, w.z);
  for (const i of [0, 100, 1000]) {
    const [q] = moved([[part.circles[3].x, part.circles[3].y]], wheelPose(w, (TAU * turns * i) / (pl.length - 1)));
    assert.ok(Math.hypot(q[0] - pl[i][0], q[1] - pl[i][1]) < 1e-9);
  }
});

test('hullene har gods rundt seg, og går klar av tallet og tennene', () => {
  for (const p of [P(), P({ penHoleMm: 5, holeStepMm: 1, toothMm: 1 }), P({ toothMm: 3, holeStepMm: 1.5 }), P({ wheelTeeth: '12 13 14' })]) {
    for (const part of buildParts(p)) {
      part.circles.forEach((a, i) => {
        for (const b of part.circles.slice(0, i)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r > 1.5);
        if (part.kind === 'wheel' && part.circles.length > 1) assert.ok(Math.hypot(a.x, a.y) + a.r < (part.teeth * p.toothMm) / 2 - p.toothMm - 1.5);
      });
      assert.ok(part.circles.length >= 1);
    }
  }
});

test('laserstrålen legges til utenfor delen og trekkes fra i hullene', () => {
  const [a, b] = [buildParts(P()), buildParts(P(), { kerfMm: 0.2 })];
  a.forEach((part, i) => {
    assert.ok(area(b[i].outline) > area(part.outline));
    if (part.opening) assert.ok(area(b[i].opening) < area(part.opening));
    part.circles.forEach((c, k) => assert.ok(Math.abs(c.r - b[i].circles[k].r - 0.1) < 1e-9));
  });
});

test('delene ligger på platen uten å dekke hverandre, og ingen del mangler', () => {
  for (const [w, h] of [[210, 297], [600, 400], [100, 100]]) {
    const parts = buildParts(P());
    const sheets = packParts(parts, w, h, 3);
    assert.equal(sheets.flatMap((s) => s.parts).length, parts.length);
    for (const s of sheets) {
      if (s.tooBig) continue;
      s.parts.forEach((a, i) => {
        assert.ok(a.x - a.part.r >= 0 && a.y - a.part.r >= 0 && a.x + a.part.r <= w && a.y + a.part.r <= h);
        for (const b of s.parts.slice(0, i)) {
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          assert.ok(d >= a.part.r + b.part.r + 2.9 || d + Math.min(a.part.r, b.part.r) + 2.9 <= Math.max(a.part.open, b.part.open));
        }
      });
    }
    assert.equal(sheets.some((s) => s.tooBig), w === 100);
  }
});

test('SVG og PDF har platens størrelse i mm, og ringen er like stor i filen som i listen', () => {
  const p = P();
  const sheets = packParts(buildParts(p), 210, 297);
  const svg = sheetSVG(sheets[0], 210, 297);
  assert.match(svg, /width="210mm" height="297mm" viewBox="0 0 210 297"/);
  assert.ok(!/NaN|undefined/.test(svg));
  const spans = [...svg.matchAll(/ d="M([^"]+)Z"/g)].map((m) => m[1].split('L').map((s) => Number(s.split(' ')[0]))).map((xs) => Math.max(...xs) - Math.min(...xs));
  assert.ok(Math.abs(Math.max(...spans) - describeParts(p).ring.mm) < 0.3, String(Math.max(...spans)));
  const pdf = new TextDecoder().decode(sheetsPDF(sheets, 210, 297));
  assert.equal(pdf.match(/\/Type \/Page /g).length, sheets.length);
  assert.match(pdf, /MediaBox \[0 0 595\.276 841\.89\]/);
  // Tittelen står i dokumentet, men tegnes ikke
  assert.match(sheetSVG(sheets[0], 210, 297, undefined, 'Ring & hjul'), /<title>Ring &amp; hjul<\/title>/);
  const titled = new TextDecoder().decode(sheetsPDF(sheets, 210, 297, 'Løv'));
  assert.match(titled, /DisplayDocTitle true/);
  assert.match(titled, /\/Title <FEFF004C00F80076>/);
  // Tabellen bakerst peker på hvert objekt
  [...pdf.matchAll(/^(\d{10}) 00000 n /gm)].forEach((m, i) => assert.ok(pdf.slice(Number(m[1])).startsWith(`${i + 1} 0 obj`)));
});

test('3D-modellene er tette, vender riktig vei og har riktig volum', () => {
  for (const p of [P(), P({ ringEdge: 'plain', toothMm: 2.5, ringIn: 60, wheelTeeth: '12, 45', pins: 3 }), P({ numbers: false, wheelTeeth: '99', ringIn: 144, ringOut: 170, pins: 0 })]) {
    for (const part of buildParts(p)) {
      const tris = partTriangles(part, 3);
      const edges = new Map();
      let volume = 0;
      for (const t of tris) {
        t.forEach((a, i) => {
          const k = `${a}|${t[(i + 1) % 3]}`;
          edges.set(k, (edges.get(k) || 0) + 1);
        });
        const [a, b, c] = t;
        volume += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
      }
      for (const [k, n] of edges) {
        const [a, b] = k.split('|');
        assert.equal(n, edges.get(`${b}|${a}`), `åpen kant i ${part.kind} ${part.teeth}`);
      }
      const solid = 3 * (area(part.outline) - (part.opening ? area(part.opening) : 0) - part.circles.reduce((s, c) => s + Math.PI * c.r ** 2, 0));
      assert.ok(volume > solid * 0.97 && volume < solid * 1.01, `${part.kind} ${part.teeth}: ${volume} mot ${solid}`);
      const stl = partSTL(part, 3);
      assert.equal(stl.length, 84 + 50 * new DataView(stl.buffer).getUint32(80, true));
    }
  }
});

test('hjulene leses fra teksten, og rart innhold gir det vanlige settet', () => {
  assert.deepEqual(parseWheels('36, 24;24 / 9 / 999 og 50'), [24, 36, 50]);
  assert.equal(parseWheels('').length, 8);
  assert.equal(parseWheels(undefined).length, 8);
});

test('et hjul som er for stort for ringen, brukes ikke inni den', () => {
  assert.equal(chosenWheel(P({ wheelTeeth: '24, 90', wheelNo: 2 })).z, 24);
  assert.equal(chosenWheel(P({ wheelTeeth: '95' })).outside, true);
  assert.equal(chosenWheel(P({ wheelTeeth: '95', ringEdge: 'plain' })), null);
});
