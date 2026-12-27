// core/plotCheck.js
// «Kontroll før nedlasting»: ser gjennom den ferdige tegningen og samler det som bør sjekkes på ett sted.
// Ren JS uten DOM. Kontrollen endrer aldri tegningen; den forteller bare hva den fant, og hvor.

import { beyondReach, codesOn } from './plotters.js';

/** Korteste strek som gir mer enn en prikk (mm). */
export const SPECK_MM = 0.3;
const HACK_MM = 0.5; // så korte biter mellom skarpe knekk gjør at pennen hakker på stedet
const HACK_TURN = Math.cos((100 * Math.PI) / 180); // knekk på mer enn 100 grader
const COATS = 3; // så mange lag blekk oppå hverandre kan slite hull i papiret
const MAX_SPOTS = 400;

/** Samler steder i ruter på 4 mm, så tegningen ikke fylles av merker oppå hverandre. */
function spotList() {
  const seen = new Set();
  const list = [];
  return {
    list,
    add(x, y) {
      const k = `${Math.round(x / 4)},${Math.round(y / 4)}`;
      if (list.length >= MAX_SPOTS || seen.has(k)) return;
      seen.add(k);
      list.push([x, y]);
    },
  };
}

/** Måler det kontrollen trenger: linjer utenfor, prikker, hakking og slitasje. */
export function measurePlot(layers, paper, penWidthMm = 0.4) {
  const [W, H] = [paper.widthMm, paper.heightMm];
  const b = paper.boundsMm;
  const w = Math.max(0.05, penWidthMm);
  const cell = Math.max(1, w);
  const cols = Math.ceil(W / cell);
  const ink = new Float32Array(cols * Math.ceil(H / cell));
  const m = { strokes: 0, outside: 0, margin: 0, specks: 0, hacks: 0, wornMm2: 0, spots: { outside: spotList(), margin: spotList(), specks: spotList(), hacks: spotList(), worn: spotList() } };
  for (const layer of layers) {
    if (layer.screenOnly) continue;
    for (const pl of layer.polylines) {
      if (!pl.length) continue;
      m.strokes++;
      let len = 0;
      let out = null;
      let edge = null;
      let sharp = 0;
      for (let i = 0; i < pl.length; i++) {
        const [x, y] = pl[i];
        if (x < -0.01 || y < -0.01 || x > W + 0.01 || y > H + 0.01) out ??= pl[i];
        else if (x < b.x - 0.05 || y < b.y - 0.05 || x > b.x + b.w + 0.05 || y > b.y + b.h + 0.05) edge ??= pl[i];
        if (!i) continue;
        const [px, py] = pl[i - 1];
        const d = Math.hypot(x - px, y - py);
        len += d;
        const n = Math.max(1, Math.ceil(d / (cell / 2)));
        for (let k = 0; k < n; k++) {
          const t = (k + 0.5) / n;
          const [cx, cy] = [Math.floor((px + (x - px) * t) / cell), Math.floor((py + (y - py) * t) / cell)];
          const at = cy * cols + cx;
          if (cx >= 0 && cy >= 0 && cx < cols && at < ink.length) ink[at] += d / n;
        }
        if (i + 1 < pl.length) {
          const [ax, ay, bx, by] = [x - px, y - py, pl[i + 1][0] - x, pl[i + 1][1] - y];
          const e = Math.hypot(bx, by);
          const turns = d > 1e-9 && e > 1e-9 && d < HACK_MM && e < HACK_MM && ax * bx + ay * by < HACK_TURN * d * e;
          sharp = turns ? sharp + 1 : 0;
          if (sharp === 2) {
            m.hacks++;
            m.spots.hacks.add(x, y);
          }
        }
      }
      if (out) {
        m.outside++;
        m.spots.outside.add(Math.min(W, Math.max(0, out[0])), Math.min(H, Math.max(0, out[1])));
      } else if (edge) {
        m.margin++;
        m.spots.margin.add(...edge);
      }
      if (len < SPECK_MM) {
        m.specks++;
        m.spots.specks.add(...pl[0]);
      }
    }
  }
  for (let i = 0; i < ink.length; i++) {
    if (ink[i] * w <= COATS * cell * cell) continue;
    m.wornMm2 += cell * cell;
    m.spots.worn.add(((i % cols) + 0.5) * cell, (Math.floor(i / cols) + 0.5) * cell);
  }
  for (const k of Object.keys(m.spots)) m.spots[k] = m.spots[k].list;
  return m;
}

/**
 * Samler funnene. level: 'warn' (bør ses på), 'ok' (greit å vite) eller 'good'.
 * profile er svaret fra evaluateProfile (penn og papir), når den sjekken er slått på.
 * @returns {{ level, warnings: number, items: Array<{id, level, text, spots?: number[][], fix?: {key, to, label}}> }}
 */
export function checkPlot({ layers, paper, globals: g, stats, profile = null }) {
  const items = [];
  const add = (id, level, text, more = {}) => items.push({ id, level, text, ...more });
  const m = measurePlot(layers, paper, g.penWidthMm ?? 0.4);
  if (!m.strokes) {
    add('empty', 'warn', 'Tegningen er tom. Filen får ingen linjer.');
    return { level: 'warn', warnings: 1, items };
  }
  if (m.outside) add('outside', 'warn', `Linjer som går utenfor arket: ${m.outside}. Plotteren kan kjøre utenfor papiret eller stoppe mot kanten.`, { spots: m.spots.outside });
  if (m.margin) add('margin', 'ok', `Linjer i margen: ${m.margin}. Det er som det skal hvis det er en ramme, en signatur eller merker.`, { spots: m.spots.margin });
  const far = beyondReach(layers, g);
  if (far) add('reach', 'warn', `Tegningen går ${far.need[0]} × ${far.need[1]} mm ut fra hjørnet av arket. Plotteren som er valgt, når ${far.reach[0]} × ${far.reach[1]} mm.`);
  if (!codesOn(g) && layers.some((l) => !l.screenOnly && (l.pauseBefore || l.speedPct))) add('codes', 'ok', 'Pause og fart per lag blir ikke skrevet i filen. Det styres av «Koder i lagnavnene».');
  if (m.hacks > 5) add('hacks', 'warn', `Steder der pennen hakker fram og tilbake på under en halv millimeter: ${m.hacks}. Det kan slite hull i papiret.`, { spots: m.spots.hacks });
  if (m.wornMm2 >= 25) add('worn', m.wornMm2 >= 100 ? 'warn' : 'ok', `Omtrent ${Math.round(m.wornMm2)} mm² får mer enn tre lag blekk oppå hverandre. Papiret kan slites i stykker der.`, { spots: m.spots.worn });
  // Er de fleste strekene prikker, er det tegningens uttrykk og ikke rusk
  if (m.specks > 20 && m.specks < m.strokes / 2)
    add('specks', 'ok', `Streker som er kortere enn en tredels millimeter: ${m.specks}. De blir bare prikker, og pennen løftes for hver av dem.`, { spots: m.spots.specks });
  for (const it of profile?.items || []) if (it.level === 'warn') add('profile', 'warn', it.text);
  const lifts = stats?.penLifts ?? 0;
  const minutes = Math.round((stats?.seconds ?? 0) / 60);
  if (g.checkMaxLifts > 0 && lifts > g.checkMaxLifts)
    add('lifts', 'warn', `Penneløft: ${lifts}. Grensen er satt til ${g.checkMaxLifts}.`, g.penLiftMode === 'ends' && g.enableLineJoining !== false ? { fix: { key: 'penLiftMode', to: 'network', label: 'Tegn i ett strøk der linjene møtes' } } : {});
  if (g.checkMaxMinutes > 0 && minutes > g.checkMaxMinutes)
    add('time', 'warn', `Plottet tar omtrent ${minutes} minutter. Grensen er satt til ${g.checkMaxMinutes}.`, !g.splitPlotMinutes ? { fix: { key: 'splitPlotMinutes', to: 60, label: 'Del opp i filer på høyst 60 minutter' } } : {});
  const warnings = items.filter((i) => i.level === 'warn').length;
  if (!items.length) add('good', 'good', 'Alt ser greit ut. Ingen linjer utenfor arket, ingen hakking, og tid og penneløft er innenfor grensene.');
  return { level: warnings ? 'warn' : items.some((i) => i.level === 'ok') ? 'ok' : 'good', warnings, items };
}
