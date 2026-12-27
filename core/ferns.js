// core/ferns.js
// Bregner, regnet ut etter hvordan arten er delt opp. Hvert blad er en midtstreng med
// finner, og hver finne kan være delt på samme måte igjen. Egne mål: bladplaten har lengde 1, stilken ender i origo.
// Tallene for hver art er anslag etter beskrivelser. DOM-fri.

import { length } from './polyline.js';
import { cutAway } from './woodDetails.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };

/** Lengden på finnene fra grunnen (0) til spissen (1), med lengst finne ved peak. low og high: hvor lange de er i endene. */
const spread = (peak, low, high, round = 1) => (t) => (t < peak ? mix(low, 1, Math.sin((Math.PI / 2) * (t / peak))) : mix(1, high, ((t - peak) / (1 - peak)) ** (1.25 * round)));

/** Formen på det minste leddet: halv bredde (0–1) fra festet til spissen. */
const TIPS = {
  blunt: (t) => Math.min(1, 0.8 + t) * (1 - clamp((t - 0.55) / 0.45, 0, 1) ** 2.6),
  point: (t) => Math.min(1, 0.75 + t * 1.5) * (1 - t ** 1.7),
  round: (t) => Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)),
  leaflet: (t) => Math.min(1, 0.35 + t * 3.2) * (1 - clamp((t - 0.3) / 0.7, 0, 1) ** 2),
};

/**
 * width: halv bredde. cuts: hvordan bladet er delt, nivå for nivå { pairs, lean, shape, fat }. tip: formen på det
 * minste leddet. joined: finnene henger sammen ved midtstrengen. web: hvor mye småfinnene henger sammen. droop: bøyen på
 * finnene. first: det nederste paret når det er mye større enn resten. sori: hvordan sporehopene ligger på undersiden.
 */
export const FERNS = {
  bracken: { width: 0.52, stalk: 0.5, cuts: [{ pairs: 11, lean: 1.22, shape: spread(0.001, 1, 0.04, 0.72), fat: 0.47 }, { pairs: 17, lean: 1.3, shape: spread(0.06, 0.95, 0.12, 0.9) }, { pairs: 8, lean: 1.2, shape: spread(0.1, 0.9, 0.35) }], tip: 'blunt', web: 0.05, droop: -0.2, sori: 'edge' },
  maleFern: { width: 0.18, stalk: 0.2, cuts: [{ pairs: 25, lean: 1.32, shape: spread(0.42, 0.5, 0.04), fat: 0.5 }, { pairs: 17, lean: 1.32, shape: spread(0.05, 0.95, 0.1, 0.9) }], tip: 'blunt', teeth: 5, web: 0.12, sori: 'kidney' },
  ladyFern: { width: 0.2, stalk: 0.28, cuts: [{ pairs: 23, lean: 1.28, shape: spread(0.4, 0.42, 0.03), fat: 0.52 }, { pairs: 15, lean: 1.12, shape: spread(0.06, 0.95, 0.08, 0.9) }, { pairs: 7, lean: 0.8, shape: spread(0.15, 0.85, 0.25) }], tip: 'point', web: 0.08, droop: 0.1, sori: 'comma' },
  ostrichFern: { width: 0.17, stalk: 0.1, cuts: [{ pairs: 32, lean: 1.22, shape: spread(0.7, 0.06, 0.05), fat: 0.48 }, { pairs: 18, lean: 1.25, shape: spread(0.06, 0.95, 0.15) }], tip: 'blunt', web: 0.22, droop: -0.22, sori: 'feather' },
  oakFern: { width: 0.36, stalk: 0.8, first: { long: 1.45, half: 0.36, gap: 0.27 }, cuts: [{ pairs: 9, lean: 1.2, shape: spread(0.001, 1, 0.05, 0.75), fat: 0.46 }, { pairs: 10, lean: 1.2, shape: spread(0.05, 0.95, 0.08, 0.85) }, { pairs: 7, lean: 1.2, shape: spread(0.1, 0.9, 0.3) }], tip: 'blunt', web: 0.08, sori: 'round' },
  polypody: { width: 0.18, stalk: 0.42, cuts: [{ pairs: 16, lean: 1.32, shape: spread(0.3, 0.75, 0.12), fat: 0.45 }], tip: 'blunt', teeth: 7, joined: 0.02, veins: 9, droop: -0.3, sori: 'round' },
  hardFern: { width: 0.085, stalk: 0.14, cuts: [{ pairs: 38, lean: 1.35, shape: spread(0.55, 0.14, 0.07), fat: 0.4 }], tip: 'blunt', joined: 0.004, veins: 6, droop: -0.4, sori: 'strips' },
  spleenwort: { width: 0.05, stalk: 0.22, cuts: [{ pairs: 25, lean: 1.4, shape: spread(0.45, 0.6, 0.25), fat: 0.4 }], tip: 'round', teeth: 6, veins: 4, gap: 0.003, sori: 'comma' },
  hartsTongue: { width: 0.085, stalk: 0.3, cuts: [], sori: 'stripes' },
};

export const isFern = (id) => !!FERNS[id];
export const FERN_KINDS = Object.keys(FERNS);
/** Hvor stor plass bladet trenger når spissen er rullet inn: høyde over festet. */
export const fernHeight = (unfold) => (unfold >= 1 ? 1 : unfold + 0.32 * (1 - unfold));

/** En midtstreng som er rett (med litt bøy) fram til open, og ruller seg inn som en spiral derfra. */
function makeAxis([x, y], dir, len, { bend = 0, wave = 0, open = 1, side = 1, steps = 24 }) {
  const n = open < 1 ? steps + 70 : steps;
  const pts = [[x, y]];
  const dirs = [];
  const rolled = len * (1 - open);
  const r0 = rolled * 0.2;
  let a = dir;
  const ts = [0];
  for (let i = 1; i <= n; i++) {
    const t0 = ts[i - 1];
    const t = i <= steps ? (i / steps) * open : open + ((i - steps) / 70) * (1 - open);
    const mid = (t + t0) / 2;
    const room = mid > open ? Math.max(0.17, 1 - ((mid - open) / (1 - open)) * 0.85) * r0 : 0;
    a += room ? (side * (t - t0) * len) / room : (bend + wave * Math.cos(mid * 11)) * (t - t0);
    dirs.push(a);
    x += Math.sin(a) * (t - t0) * len;
    y += Math.cos(a) * (t - t0) * len;
    pts.push([x, y]);
    ts.push(t);
  }
  dirs.push(a);
  return {
    pts,
    /** Punktet, retningen og plassen til finner ved t */
    at(t) {
      let i = 1;
      while (i < n && ts[i] < t) i++;
      const u = clamp((t - ts[i - 1]) / (ts[i] - ts[i - 1] || 1), 0, 1);
      const [p, q] = [pts[i - 1], pts[i]];
      return { q: [mix(p[0], q[0], u), mix(p[1], q[1], u)], a: dirs[Math.min(i - 1, dirs.length - 1)], room: t > open ? Math.max(0.17, 1 - ((t - open) / (1 - open)) * 0.85) * r0 * 0.3 : Infinity };
    },
  };
}

/**
 * Ett sammensatt blad i egne mål.
 * @param {object} o species, level 1–4, mm (bladets lengde på arket), sides og teeth (faktorer), natural 0–1,
 *   damage 0–1, unfold 0–1, fantasy 0–1, form (curl, spikes, frill, lobes), sori, rng, noise
 */
export function makeFern({ species, level = 3, mm = 200, sides = 1, teeth = 1, natural = 0, damage = 0, unfold = 1, fantasy = 0, form = 'curl', sori = false, rng, noise }) {
  const o = FERNS[species];
  const seed = rng.range(0, 900);
  const n1 = (a, b) => noise.simplex2(seed + a, b);
  const feather = sori && o.sori === 'feather'; // strutseving: egne, smale blader med sporer
  const cuts = [...o.cuts];
  if (fantasy > 0.25 && form === 'lobes' && cuts.length) cuts.push({ pairs: 5 + Math.round(fantasy * 3), lean: 1, shape: spread(0.2, 0.8, 0.3), fat: 0.42 });
  const depth = Math.min(cuts.length, level === 1 ? 1 : level === 2 ? 2 : 9);
  const tipShape = TIPS[fantasy > 0.3 && form === 'spikes' ? 'point' : o.tip ?? 'blunt'];
  const [side, fine, net, spores, parts] = [[], [], [], [], []];
  const pairsAt = (l) => cuts[l].pairs * (l === 0 ? sides : Math.sqrt(sides));
  const wavy = form === 'frill' ? fantasy : 0;

  let turnSide = 1;
  /**
   * Et ledd i egne mål: a er langs midtstrengen fra festet, b er på tvers. Det som sitter på leddet, legges skrått ut i
   * hver sin rute langs midtstrengen, så småfinnene ligger tett uten å krysse hverandre, og smelter sammen mot spissen.
   * Gir kanten fra b < 0 rundt spissen til b > 0, og strekene i leddet [side, fine, net, spores].
   */
  const part = (l, len, half, rel, key) => {
    const cut = cuts[l];
    const long = len * mm;
    const marks = [[], [], [], []];
    const n = cut ? clamp(Math.round(pairsAt(l) * clamp(rel, 0.12, 1.2) ** 0.6), 2, 60) : 0;
    if (!cut || l >= depth || long / n < (l > 1 ? 1.25 : 0.95) || n < 3) return lobe(l, len, half, key, marks);
    if (level > 1) marks[l === 1 ? 0 : 1].push(Array.from({ length: 17 }, (_, i) => [(i / 16) * len * 0.985, 0]));
    const run = (s) => {
      const out = [];
      // Rutene blir smalere mot spissen
      const at = (k) => len * 0.965 * (1 - (1 - clamp(k, 0, n) / n) ** 1.35) + len * 0.012;
      for (let k = 0; k < n; k++) {
        const off = s > 0 ? 0.3 : 0;
        const [s0, s1] = [at(k + off), at(k + 1 + off)];
        if (s1 - s0 < 1e-6) continue;
        const [t, step] = [(s0 + s1) / 2 / len, s1 - s0];
        const vary = (c, by) => 1 + natural * by * n1(key * 1.7 + c + s * 5, k * 0.9 + key);
        let h = half * cut.shape(t) * vary(3, 0.17);
        // Den innerste småfinnen på siden mot bladspissen er ofte litt større
        if (k === 0 && s === turnSide) h *= 1.08;
        if (o.first && l === 1 && rel > 1.1 && s !== turnSide) h *= 1.3; // fugletelg: størst på siden mot stilken
        const lean = clamp(cut.lean * (1.04 - 0.34 * t) * vary(9, 0.1), 0.5, 1.5);
        const web = Math.min(h * 0.8, mix(half * (o.web ?? 0.1), Math.min(step * 0.7, half * 0.5), clamp((t - 0.45) / 0.5, 0, 1) ** 2));
        const child = part(l + 1, h, (step / 2) * (o.full ?? 0.93), cut.shape(t), key + k * 0.37 + s * 13 + 1);
        const [c, d] = [Math.cos(lean), Math.sin(lean)];
        const map = ([a, b]) => [(s0 + s1) / 2 + b + a * c + (a * a * 0.16) / (h || 1), s * a * d];
        out.push(...child.edge.filter((q) => q[0] >= web).map(map));
        child.marks.forEach((list, i) => marks[i].push(...list.map((pl) => pl.map(map))));
      }
      return out;
    };
    const [low, up] = [run(-1), run(1)];
    return { edge: [[0, -half * 0.05], ...low, [len, 0], ...up.reverse(), [0, half * 0.05]], marks };
  };

  /** Det minste leddet: en liten bladflate med tenner, midtnerve og nerver som deler seg i to. */
  const lobe = (l, len, half, key, marks) => {
    const long = len * mm;
    // Et ledd som er for lite til å deles, får bukter i kanten i stedet
    const split = !!cuts[l] && l < depth;
    const count = level > 1 && (o.teeth || split) && long > (split ? 2.2 : 3) ? Math.max(3, Math.round((split ? Math.min(cuts[l].pairs, long / 0.95) : o.teeth * clamp(long / 9, 0.6, 1.6)) * Math.sqrt(sides))) : 0;
    const deep = split ? 0.34 : 0.16;
    const steps = Math.max(count * 5, long < 3 ? 7 : 20);
    const w = (t, s) => {
      let r = half * tipShape(t);
      if (natural) r *= 1 + natural * 0.1 * n1(key * 3 + s, t * 2.5);
      if (count) r *= 1 - deep * Math.min(1.6, teeth) * (1 - Math.abs(Math.sin(Math.PI * count * t))) ** 2 * Math.min(1, t * 5);
      if (wavy) r *= 1 + 0.35 * wavy * Math.sin(t * 22 + s);
      return Math.max(0, Math.min(r, half * 1.04));
    };
    const rim = (s) => Array.from({ length: steps + 1 }, (_, i) => [(i / steps) * len, s * w(i / steps, s)]);
    if ((level > 2 && long > 2) || (level > 1 && l === 1)) marks[l === 1 ? 0 : 1].push([[0, 0], [len * 0.5, 0], [len * 0.93, 0]]);
    if ((level > 3 || (level === 3 && l === 1 && !split)) && long > 3) {
      const pairs = o.veins ?? Math.round(clamp(long / 1.3, 2, 6));
      for (const s of [-1, 1]) for (let k = 0; k < pairs; k++) {
        const t = 0.06 + (0.76 * (k + (s > 0 ? 0.35 : 0))) / pairs;
        const to = Math.min(0.97, t + 0.13);
        const far = Math.min(0.97, to + 0.07);
        const [r0, r1] = [w(to, s) * 0.88, w(far, s) * 0.88];
        const fork = [mix(t, to, 0.45) * len, s * r0 * 0.5];
        marks[l === 1 ? 1 : 2].push([[t * len, 0], fork, [to * len, s * r0]]);
        // Nervene til bregner deler seg i to
        if (level > 3 && r0 * mm > 1.2) marks[2].push([fork, [far * len, s * r1]]);
      }
    }
    if (sori) dots(len, w, half, marks[3]);
    return { edge: [...rim(-1), ...rim(1).reverse().slice(1)], marks };
  };

  /** Sporehoper på undersiden av ett ledd. */
  const dots = (len, w, half, to) => {
    const long = len * mm;
    const kind = o.sori;
    const line = (s, share, a, b) => Array.from({ length: 12 }, (_, i) => { const t = mix(a, b, i / 11); return [t * len, s * w(t, s) * share]; });
    if (long < 1.6) return;
    if (kind === 'strips' || kind === 'feather') { for (const s of [-1, 1]) to.push(line(s, 0.45, 0.06, 0.9)); return; }
    if (kind === 'edge') { for (const s of [-1, 1]) to.push(line(s, 0.78, 0.05, 0.85)); return; }
    const count = Math.max(1, Math.round(Math.min(o.joined ? 9 : 4, long / 1.7)));
    const r = Math.min(half * 0.24, (len * 0.3) / count, 1.1 / mm);
    if (r * mm < 0.18) return;
    for (const s of [-1, 1]) for (let k = 0; k < count; k++) {
      const t = 0.14 + (0.62 * (k + 0.5)) / count;
      const [x, y] = [t * len, s * w(t, s) * 0.5];
      if (kind === 'comma') to.push(Array.from({ length: 7 }, (_, i) => { const u = i / 6 - 0.5; return [x + u * r * 2.6 - s * u * u * r, y + s * u * r * 1.9]; }));
      // Rund, eller nyreformet med et hakk mot midtstrengen
      else to.push(Array.from({ length: 15 }, (_, i) => { const c = (i / 14) * TAU; const d = r * (kind === 'kidney' ? 1 - 0.55 * Math.max(0, Math.cos(c)) ** 6 : 1); return [x + Math.sin(c) * d, y - s * Math.cos(c) * d]; }));
    }
  };

  /** Legger en finne på en midtstreng som bøyer eller ruller seg. */
  const pin = ({ at, dir, len, half, rel, key, bend, open, turn }) => {
    turnSide = turn;
    const { edge, marks } = part(1, len, half, rel, key);
    const axis = makeAxis(at, dir, len, { bend, wave: wavy * 4, open, side: turn });
    const put = ([a, b]) => {
      const { q, a: d, room } = axis.at(clamp(a / len, 0, 1));
      const w = Math.sign(b) * Math.min(Math.abs(b), room);
      const over = Math.max(0, a - len);
      return [q[0] + Math.cos(d) * w + Math.sin(d) * over, q[1] - Math.sin(d) * w + Math.cos(d) * over];
    };
    return { ring: edge.map(put), marks: marks.map((l) => l.map((pl) => pl.map(put))) };
  };

  // Hele bladet
  const sway = natural * 0.9 * n1(3, 0) + 0.06;
  const rachis = makeAxis([0, 0], 0, 1, { bend: sway, wave: 0.12 * natural + wavy * 1.6, open: unfold, side: n1(4, 0) > 0 ? 1 : -1, steps: 48 });
  if (!cuts.length) tongue();
  else {
    const cut = cuts[0];
    const n = Math.max(3, Math.round(pairsAt(0)));
    const end = cut.end ?? 0.985;
    const thin = feather ? 0.42 : 1;
    const wideAll = o.width * (1 + natural * 0.22 * n1(6, 0));
    const pinnae = [];
    for (let k = 0; k < n; k++) for (const s of [-1, 1]) {
      const off = (s > 0 ? 0.25 : 0) + natural * 0.35 * n1(70 + s, k * 0.6);
      // Det nederste paret kan sitte for seg selv, som hos fugletelg
      const place = (u) => (o.first ? (u < 1 ? u * 0.02 : o.first.gap + (1 - o.first.gap) * (1 - Math.max(0, 1 - (u - 1) / (n - 1)) ** 1.3) * end) : (1 - Math.max(0, 1 - u / n) ** 1.4) * end);
      const t = clamp(place(k + 0.15 + off), 0.002, 0.985);
      const { q, a, room } = rachis.at(t);
      const young = unfold < 1 ? mix(0.22, 1, ease((unfold - t) / 0.4)) : 1;
      let len = wideAll * cut.shape(t) * young * thin * (1 + natural * 0.2 * n1(20 + s * 3, t * 5)) * (s > 0 ? 1 + natural * 0.1 * n1(8, 0) : 1);
      if (form === 'curl') len *= 1 + 1.1 * fantasy; // plass til rullene
      len = Math.min(len, room);
      const lost = damage > 0 ? n1(300 + s * 31, k * 1.7) : 0;
      if (damage > 0 && lost > 1 - damage * 1.1) continue;
      if (damage > 0 && lost < -1 + damage * 1.1) len *= 0.45;
      const lean = cut.lean * (1.05 - 0.38 * t) * (1 + natural * 0.13 * n1(30 + s * 3, t * 3.2));
      const next = place(k + 1.15 + off) - t;
      let half = cuts.length > 1 ? Math.min(next * (cut.fat ?? 0.45) * 1.08, len * 0.36) : Math.min(next * (cut.fat ?? 0.45) * (feather || (sori && o.sori === 'strips') ? 0.5 : 1), len * 0.6);
      if (o.first && k === 0) {
        len = wideAll * o.first.long * (1 + 0.12 * natural * n1(33, s)) * young;
        half = len * o.first.half;
      }
      if (len * mm < 0.5) continue;
      const curl = fantasy > 0 && form === 'curl' ? 1 - 0.72 * fantasy : 1;
      pinnae.push({ s, k, t, q, a, len, half, lean, curl, room });
    }
    for (const f of pinnae) {
      const gap = Math.min(o.gap ?? 0.002, f.len * 0.2);
      const at = [f.q[0] + Math.cos(f.a) * f.s * gap, f.q[1] - Math.sin(f.a) * f.s * gap];
      const droop = f.s * ((o.droop ?? -0.12) + natural * 0.3 * n1(50 + f.s, f.t * 2.5));
      const { ring, marks: own } = pin({ at, dir: f.a + f.s * f.lean, len: f.len, half: f.half, rel: cut.shape(f.t) * (f.k || !o.first ? 1 : 1.3), key: f.k * 1.31 + f.s * 71, bend: -droop, open: f.curl, turn: -f.s });
      ring.push(ring[0]);
      parts.push({ ring, own, side: f.s, k: f.k });
    }
    // Finner som ligger over hverandre: den nærmest spissen ligger øverst
    const covers = (i) => parts.filter((q, j) => j !== i && q.side === parts[i].side && q.k > parts[i].k && q.k - parts[i].k < 3).map((q) => ({ ring: q.ring }));
    parts.forEach((q, i) => {
      const over = covers(i);
      const seen = (list) => (over.length && list.length ? cutAway(list, over, 0.25 / mm) : list);
      q.lines = seen([q.ring]);
      const [a, b, c, d] = q.own.map(seen);
      q.veins = [...a];
      side.push(...a);
      fine.push(...b);
      net.push(...c);
      spores.push(...d);
    });
  }

  function tongue() {
    // Hjortetunge: hel bladplate med hjerteformet grunn og nerver som går nesten rett ut
    const wide = o.width * (1 + natural * 0.25 * n1(6, 0));
    const at = (t, s, share) => {
      const { q, a, room } = rachis.at(clamp(t, 0, 1));
      const w = Math.min(wide * Math.min(1, 0.62 + t * 1.6) * (1 - clamp((t - 0.6) / 0.4, 0, 1) ** 2.2) * (1 + natural * 0.18 * n1(80 + s, t * 4) + (0.02 + wavy * 0.3) * Math.sin(t * (30 + wavy * 40) + s)), room);
      return [q[0] + Math.cos(a) * s * w * share, q[1] - Math.sin(a) * s * w * share];
    };
    const half = (s) => {
      const pts = [];
      // Grunnen buer ned bak stilken
      for (let i = 0; i <= 10; i++) { const c = (i / 10) * Math.PI; const e = at(0, s, 1); pts.push([e[0] * (0.5 - 0.5 * Math.cos(c)), -0.035 * Math.sin(c)]); }
      for (let i = 1; i <= 160; i++) {
        const t = i / 160;
        const b = fantasy > 0 && form !== 'frill' ? 1 + fantasy * (form === 'spikes' ? 0.7 : 0.35) * (((t * 26) % 1) - 0.4) * Math.min(1, (1 - t) * 6) : 1;
        pts.push(at(t, s, b));
      }
      return pts;
    };
    const ring = [...half(1), ...half(-1).reverse().slice(1)];
    if (level > 1) {
      const n = Math.max(8, Math.round((level > 3 ? 62 : level > 2 ? 40 : 22) * sides));
      for (const s of [-1, 1]) for (let k = 0; k < n; k++) {
        const t = 0.02 + (0.94 * (k + (s > 0 ? 0.5 : 0))) / n;
        const vein = (lift, from) => Array.from({ length: 8 }, (_, i) => { const u = mix(from, 0.93, i / 7); return at(t + lift * u, s, u); });
        (level > 2 ? fine : side).push(vein(0.02, 0));
        if (level > 3) net.push(vein(0.02 + (0.4 * 0.94) / n, 0.35));
        // Sporehopene ligger som lange striper, to og to
        if (sori && k % (level > 3 ? 3 : level > 2 ? 2 : 1) === 0 && t < 0.9) for (const d of [0.0022, -0.0022]) spores.push(Array.from({ length: 6 }, (_, i) => { const u = mix(0.3, 0.8, i / 5); return at(t + 0.02 * u + d, s, u); }));
      }
    }
    parts.push({ ring, lines: [ring], side: 0, k: 0, veins: [] });
  }

  const stalk = Array.from({ length: 13 }, (_, i) => {
    const t = i / 12;
    return [0.1 * o.stalk * Math.sin(t * 2) * n1(5, 0), -t * o.stalk];
  }).reverse();
  // Sammenhengende blad: en smal kant langs midtstrengen binder finnene sammen
  if (o.joined && unfold >= 1) {
    const w = o.joined;
    const wing = (s) => rachis.pts.map((q, i) => [q[0] + s * w * 0.4 * (1 - i / rachis.pts.length), q[1]]);
    const cover = parts.map((q) => ({ ring: q.ring }));
    for (const s of [-1, 1]) side.push(...cutAway([wing(s)], cover, 0.3 / mm));
  }
  const rims = parts.map((q) => q.ring);
  return { rims, rimLines: parts.flatMap((q) => q.lines), parts, stalk, main: [rachis.pts], side, fine, net, spores, fields: parts.map((q) => ({ side: q.side, k: q.k, m: 0, ring: q.ring })), size: length(rachis.pts) };
}
