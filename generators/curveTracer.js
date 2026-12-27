// generators/curveTracer.js
// To tegneinstrumenter fra 1800-tallet: integrafen (Abdank-Abakanowicz, Coradi) følger en kurve og tegner arealet
// under den som en ny kurve, og cymagrafen (Robert Willis, 1842) tar av profilen til lister og buer i stein.

import { onLayers, TAU } from '../core/machine.js';

const isLine = (p) => p.machine !== 'cymagraph';

export const meta = {
  id: 'curveTracer',
  name: 'Integraf og cymagraf',
  category: 'Tegnemaskiner',
  seedless: (p) => p.machine === 'integraph' ? p.curve !== 'random' : p.profile !== 'random',
  series: (p) => (p.machine === 'integraph' ? ['periods', [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 15, 20]] : ['lines', [8, 14, 20, 28, 36, 44, 52, 60, 72, 90, 120, 160]]),
  fileVariant: ['machine'],
  starts: [
    { name: 'Fra trapper til bølger', params: {} },
    { name: 'Tilfeldig kurve, fem ganger', params: { curve: 'random', times: 5, between: 14 } },
    { name: 'Spissbue i stein', params: { machine: 'cymagraph', layout: 'arch' } },
    { name: 'List i perspektiv', params: { machine: 'cymagraph', layout: 'bar', profile: 'cornice' } },
  ],
  params: [
    { key: 'machine', label: 'Instrument', type: 'select', options: ['integraph', 'cymagraph'], labels: { integraph: 'Integraf (summerer en kurve)', cymagraph: 'Cymagraf (profilen til en list)' }, default: 'integraph' },
    { key: 'curve', label: 'Kurven som følges', type: 'select', options: ['square', 'saw', 'pulse', 'random'], labels: { square: 'Trapper', saw: 'Sagtenner', pulse: 'Korte støt', random: 'Tilfeldig (ny for hver seed)' }, default: 'square', showIf: isLine },
    { key: 'periods', label: 'Antall gjentakelser', type: 'range', min: 1, max: 20, step: 1, default: 3, showIf: isLine },
    { key: 'times', label: 'Hvor mange ganger den summeres', type: 'range', min: 1, max: 8, step: 1, default: 3, showIf: isLine, help: 'Hver gang blir kurven rundere og flytter seg et kvart skritt til siden.' },
    { key: 'between', label: 'Linjer mellom kurvene', type: 'range', min: 0, max: 40, step: 1, default: 18, showIf: isLine },
    { key: 'heightPct', label: 'Høyde på kurvene (%)', type: 'range', min: 5, max: 100, step: 1, default: 45, showIf: isLine },
    { key: 'layout', label: 'Det som tegnes', type: 'select', options: ['arch', 'bar', 'profile'], labels: { arch: 'Spissbue med profilen rundt', bar: 'Rett list', profile: 'Bare profilen' }, default: 'arch', showIf: { machine: 'cymagraph' } },
    { key: 'profile', label: 'Profil', type: 'select', options: ['gothic', 'cornice', 'base', 'random'], labels: { gothic: 'Gotisk bue', cornice: 'Gesims', base: 'Søylefot', random: 'Tilfeldig (ny for hver seed)' }, default: 'gothic', showIf: { machine: 'cymagraph' } },
    { key: 'lines', label: 'Linjer langs listen', type: 'range', min: 4, max: 160, step: 1, default: 44, showIf: (p) => !isLine(p) && p.layout !== 'profile' },
    { key: 'depthPct', label: 'Bredde på profilen (%)', type: 'range', min: 10, max: 80, step: 1, default: 62, showIf: (p) => !isLine(p) && p.layout === 'arch' },
    { key: 'separateLayers', label: 'Kurver og mellomlinjer på hvert sitt lag', type: 'checkbox', default: true, showIf: isLine },
  ],
};

// Listverkets deler: [navn, bredde, høyde]. x går langs veggen, y ut fra den.
const PARTS = {
  fillet: (w, h) => [[0, h], [w, h]],
  round: (w, h) => Array.from({ length: 25 }, (_, i) => [(w / 2) * (1 - Math.cos((i / 24) * Math.PI)), h * Math.sin((i / 24) * Math.PI)]),
  hollow: (w, h) => Array.from({ length: 25 }, (_, i) => [(w / 2) * (1 - Math.cos((i / 24) * Math.PI)), -h * Math.sin((i / 24) * Math.PI)]),
  ogee: (w, h) => Array.from({ length: 25 }, (_, i) => [(w * i) / 24, h * (i / 24 - Math.sin((i / 24) * TAU) / TAU)]),
  slope: (w, h) => [[0, 0], [w, h]],
};
const PROFILES = {
  gothic: [['fillet', 6, 0], ['hollow', 12, 6], ['fillet', 3, 0], ['round', 14, 9], ['fillet', 3, 0], ['hollow', 16, 9], ['fillet', 3, 0], ['round', 8, 5], ['fillet', 2, 0], ['hollow', 9, 5], ['fillet', 3, 0], ['round', 18, 12], ['fillet', 5, 0]],
  cornice: [['fillet', 8, 0], ['ogee', 16, 12], ['fillet', 5, 0], ['round', 7, 4], ['hollow', 14, 6], ['fillet', 4, 3], ['fillet', 18, 9], ['ogee', 14, 9], ['fillet', 6, 0]],
  base: [['fillet', 14, 0], ['round', 20, 12], ['fillet', 4, 0], ['hollow', 16, 7], ['fillet', 4, 0], ['round', 13, 8], ['fillet', 3, 0], ['slope', 6, -6], ['fillet', 12, 0]],
};

/** Setter delene etter hverandre til én linje: [langs veggen, ut fra veggen]. */
function profileLine(list) {
  const out = [];
  let [x, y] = [0, 0];
  for (const [kind, w, h] of list) {
    if (kind === 'fillet' && h) y += h;
    const pts = PARTS[kind](w, kind === 'fillet' ? 0 : h);
    for (const [px, py] of pts) out.push([x + px, y + py]);
    x += w;
    y = out[out.length - 1][1];
  }
  return out.filter((q, i) => !i || q[0] !== out[i - 1][0] || q[1] !== out[i - 1][1]);
}

function cymagraph(b, p, rng) {
  let list = PROFILES[p.profile];
  if (!list) {
    list = [['fillet', 5, 0]];
    for (let k = rng.int(4, 7); k > 0; k--) {
      const kind = rng.pick(['round', 'hollow', 'ogee', 'round', 'hollow']);
      const w = rng.range(7, 20);
      list.push([kind, w, w * rng.range(0.35, 0.65) * (kind === 'ogee' && rng.random() < 0.5 ? -1 : 1)], ['fillet', rng.range(2, 5), 0]);
    }
  }
  const prof = profileLine(list);
  const [w, lo, hi] = [prof[prof.length - 1][0], Math.min(...prof.map((q) => q[1])), Math.max(...prof.map((q) => q[1]))];
  if (p.layout === 'profile') {
    const k = Math.min(b.w / w, (b.h * 0.9) / (hi - lo + 14));
    const [ox, oy] = [b.x + (b.w - w * k) / 2, b.y + b.h / 2 + ((hi - lo) * k) / 2];
    const line = prof.map(([x, y]) => [ox + x * k, oy - (y - lo) * k]);
    // Steinen under profilen skraveres, som på en snittegning
    const hatch = [];
    const base = oy + 10 * k;
    for (let x = ox; x < ox + w * k; x += 2) {
      const px = (x - ox) / k;
      let i = 1;
      while (i < prof.length - 1 && prof[i][0] < px) i++;
      const [a, c] = [prof[i - 1], prof[i]];
      const y = c[0] === a[0] ? c[1] : a[1] + ((c[1] - a[1]) * (px - a[0])) / (c[0] - a[0]);
      hatch.push([[x, oy - (y - lo) * k], [x, base]]);
    }
    return [{ layerIndex: 0, name: 'Profil', polylines: [[[ox, base], ...line, [ox + w * k, base], [ox, base]]] }, { layerIndex: 1, name: 'Skravering', polylines: hatch }];
  }
  // Punkter med lik avstand langs profilen: der den er bratt, kommer linjene tett, og det blir skygge
  const total = prof.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - prof[i - 1][0], q[1] - prof[i - 1][1]) : 0), 0);
  const marks = [];
  const n = Math.round(p.lines);
  let [i, run] = [1, 0];
  for (let k = 0; k <= n; k++) {
    const want = (k / n) * total;
    let step = Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]);
    while (i < prof.length - 1 && run + step < want) {
      run += step;
      i++;
      step = Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]);
    }
    const t = step ? Math.min(1, (want - run) / step) : 0;
    marks.push([prof[i - 1][0] + (prof[i][0] - prof[i - 1][0]) * t, prof[i - 1][1] + (prof[i][1] - prof[i - 1][1]) * t]);
  }
  if (p.layout === 'bar') {
    // Listen ses på skrå, med profilen som endeflate
    const sx = 0.55 * b.h;
    const k = Math.min(b.h * 0.6 / w, b.w * 0.3 / (hi - lo + 1));
    const [ox, oy] = [b.x + b.w * 0.04, b.y + b.h - w * k];
    const end = (f) => f.map(([x, y]) => [ox + (y - lo) * k * 0.95, oy + x * k - (y - lo) * k * 0.2]);
    const go = [Math.min(sx, b.w * 0.92 - (hi - lo) * k), -Math.min(b.h - w * k, b.w * 0.5) * 0.85];
    const face = end(prof);
    return [
      { layerIndex: 0, name: 'Profil', polylines: [face, face.map(([x, y]) => [x + go[0], y + go[1]])] },
      { layerIndex: 1, name: 'Linjer', polylines: end(marks).map(([x, y]) => [[x, y], [x + go[0], y + go[1]]]) },
    ];
  }
  // Spissbue: to sirkelbuer med sentrum i hver sin motsatte fot, og rette sider ned til bakken
  const outer = Math.min(b.w / 2, b.h / 2.35) * 0.98;
  const depth = (outer * p.depthPct) / 100;
  const cx = b.x + b.w / 2;
  const c = (outer - depth) * 0.55; // hvor langt sentrene står til side for midten
  const top = Math.sqrt((outer + c) ** 2 - c * c);
  const legs = Math.min(b.h - top, outer * 1.25);
  const spring = b.y + (b.h - top - legs) / 2 + top;
  const lines = marks.map(([x, y]) => {
    // Høye deler av profilen skyves litt opp mot lyset, så formen synes
    const lift = ((y - lo) / (hi - lo || 1)) * depth * 0.07;
    const r = outer - depth + (x / w) * depth + c;
    const a0 = Math.acos(Math.min(1, c / r));
    const right = Array.from({ length: 61 }, (_, q) => [cx - c + r * Math.cos((a0 * q) / 60), spring - r * Math.sin((a0 * q) / 60) - lift]);
    const left = right.slice(0, -1).reverse().map(([X, Y]) => [2 * cx - X, Y]);
    return [[right[0][0], spring + legs], ...right, ...left, [left[left.length - 1][0], spring + legs]];
  });
  const foot = [];
  for (const s of [1, -1]) foot.push(prof.map(([x, y]) => [cx + s * (outer - depth + (x / w) * depth), Math.min(b.y + b.h, spring + legs) - ((y - lo) / w) * depth]));
  return [{ layerIndex: 0, name: 'Linjer', polylines: lines }, { layerIndex: 1, name: 'Profil', polylines: foot }];
}

export function generate({ boundsMm: b, params: p, rng }) {
  if (p.machine === 'cymagraph') return cymagraph(b, p, rng);
  const N = 1200;
  const per = Math.round(p.periods);
  let f;
  if (p.curve === 'random') {
    const steps = 9 * per;
    const v = Array.from({ length: steps }, () => rng.range(-1, 1));
    f = Array.from({ length: N + 1 }, (_, i) => v[Math.min(steps - 1, Math.floor((i / N) * steps))]);
  } else {
    const shape = { square: (u) => (u < 0.5 ? 1 : -1), saw: (u) => 1 - 2 * u, pulse: (u) => (u < 0.12 ? 1 : u >= 0.5 && u < 0.62 ? -1 : 0) }[p.curve];
    f = Array.from({ length: N + 1 }, (_, i) => shape(((i / N) * per) % 1));
  }
  const level = (a) => {
    const mean = a.reduce((s, v) => s + v, 0) / a.length;
    const c = a.map((v) => v - mean);
    const m = Math.max(1e-9, ...c.map(Math.abs));
    return c.map((v) => v / m);
  };
  const curves = [level(f)];
  for (let k = 0; k < Math.round(p.times); k++) {
    // Integrafens hjul står på skrå etter kurvens høyde, så linjen stiger like mye som arealet vokser
    let sum = 0;
    curves.push(level(curves[k].map((v, i, a) => (sum += i ? (v + a[i - 1]) / 2 : 0))));
  }
  const gaps = curves.length - 1;
  const row = b.h / curves.length;
  const tall = Math.min((b.h / 2) * 0.98, (row * p.heightPct) / 100);
  const [y0, y1] = [b.y + tall + 0.5, b.y + b.h - tall - 0.5];
  const draw = (v, u) => {
    const pl = [];
    v.forEach((q, i) => {
      const pt = [b.x + (b.w * i) / N, y0 + (y1 - y0) * u - q * tall];
      const last = pl[pl.length - 1];
      if (!last || i === N || Math.hypot(pt[0] - last[0], pt[1] - last[1]) > 0.25) pl.push(pt);
    });
    return pl;
  };
  const main = curves.map((v, k) => draw(v, k / gaps));
  const mid = [];
  const m = Math.round(p.between);
  for (let k = 0; k < gaps; k++) for (let j = 1; j <= m; j++) {
    const t = j / (m + 1);
    mid.push(draw(curves[k].map((v, i) => v * (1 - t) + curves[k + 1][i] * t), (k + t) / gaps));
  }
  if (!p.separateLayers) return onLayers([[...main, ...mid]], false, 'Kurver');
  return [{ layerIndex: 0, name: 'Kurver', polylines: main }, { layerIndex: 1, name: 'Mellomlinjer', polylines: mid }].filter((l) => l.polylines.length);
}
