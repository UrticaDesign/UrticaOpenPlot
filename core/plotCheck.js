// core/plotCheck.js
// «Kontroll før nedlasting»: ser gjennom den ferdige tegningen og samler det brukeren kan ha nytte av å vite.
// Hvert funn sier hva det er (text), hva som skjer på papiret hvis ingenting gjøres (effect), og har knapper
// som retter det (fixes). Rødt ('warn') er bare for det som kan skade papiret, plotteren eller tegningen.
// Ren JS uten DOM. Kontrollen endrer aldri tegningen selv; rettelsene er innstillinger (core/plotFix.js).

import { beyondReach, codesOn } from './plotters.js';
import { PAPER_FORMATS } from './paper.js';
import { widthOf } from './penInfo.js';
import { CROWDED, analyzeDrawing, evaluateProfile } from './penProfile.js';
import { oneLineOn } from './oneLine.js';
import { COATS, FIX_OFF, SPECK_MM, fixesOn, isHack, isSpeck } from './plotFix.js';

export { SPECK_MM };
const SCRUB = 8; // så mange skarpe knekk på rad kan gni hull i papiret
const HEAVY_COATS = 6; // så mange lag blekk kan slite papiret i stykker, også med tørr penn
const WET_PENS = new Set(['brush', 'brushpen', 'marker', 'fountain', 'dip']);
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
  const cell = Math.max(1, penWidthMm);
  const cols = Math.ceil(W / cell);
  const ink = new Float32Array(cols * Math.ceil(H / cell)); // mm² blekk i hver rute
  const m = { strokes: 0, outside: 0, margin: 0, specks: 0, hacks: 0, scrubs: 0, wornMm2: 0, heavyMm2: 0, spots: { outside: spotList(), margin: spotList(), specks: spotList(), hacks: spotList(), worn: spotList() } };
  for (const layer of layers) {
    if (layer.screenOnly) continue;
    const w = Math.max(0.05, widthOf(layer, penWidthMm));
    for (const pl of layer.polylines) {
      if (!pl.length) continue;
      m.strokes++;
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
        const n = Math.max(1, Math.ceil(d / (cell / 2)));
        for (let k = 0; k < n; k++) {
          const t = (k + 0.5) / n;
          const [cx, cy] = [Math.floor((px + (x - px) * t) / cell), Math.floor((py + (y - py) * t) / cell)];
          const at = cy * cols + cx;
          if (cx >= 0 && cy >= 0 && cx < cols && at < ink.length) ink[at] += (d / n) * w;
        }
        if (i + 1 < pl.length) {
          sharp = isHack(pl, i) ? sharp + 1 : 0;
          if (sharp === 2) {
            m.hacks++;
            m.spots.hacks.add(x, y);
          }
          if (sharp === SCRUB) m.scrubs++;
        }
      }
      if (out) {
        m.outside++;
        m.spots.outside.add(Math.min(W, Math.max(0, out[0])), Math.min(H, Math.max(0, out[1])));
      } else if (edge) {
        m.margin++;
        m.spots.margin.add(...edge);
      }
      if (isSpeck(pl)) {
        m.specks++;
        m.spots.specks.add(...pl[0]);
      }
    }
  }
  const mm2 = cell * cell;
  for (let i = 0; i < ink.length; i++) {
    if (ink[i] <= COATS * mm2) continue;
    m.wornMm2 += mm2;
    if (ink[i] > HEAVY_COATS * mm2) m.heavyMm2 += mm2;
    m.spots.worn.add(((i % cols) + 0.5) * cell, (Math.floor(i / cols) + 0.5) * cell);
  }
  for (const k of Object.keys(m.spots)) m.spots[k] = m.spots[k].list;
  return m;
}

const LARGER = { A6: 'A5', A5: 'A4', A4: 'A3', A3: 'A2' };
const PEN_STEPS = [1, 0.8, 0.7, 0.5, 0.4, 0.35, 0.3, 0.25, 0.2, 0.1, 0.05];
const text = (n) => String(n).replace('.', ',');

/** Bredeste vanlige penn der det ikke lenger blir for tett eller for mørkt, eller null. */
function thinnerPen(layers, paper, g) {
  if (g.penWidths?.some(Boolean)) return null; // pennene har hver sin bredde
  const fits = (w) => {
    const a = analyzeDrawing(layers.map((l) => ({ ...l, penWidthMm: w })), paper, w, 3000);
    return a.crowdShare <= CROWDED && !evaluateProfile(a, { ...g, penWidthMm: w }).items.some((i) => i.id === 'dense');
  };
  const steps = PEN_STEPS.filter((w) => w < g.penWidthMm - 0.001 && w >= g.penWidthMm / 4);
  return steps.length && fits(steps.at(-1)) ? steps.find(fits) : null;
}

/** Forslag om neste A-format, når det finnes og plotteren når så langt. */
function largerSheet(g) {
  const id = LARGER[g.paperFormat];
  if (!id) return [];
  const f = PAPER_FORMATS[id];
  const corner = [f.widthMm - f.defaultMarginMm, f.heightMm - f.defaultMarginMm];
  return beyondReach([{ polylines: [[corner]] }], g) ? [] : [{ label: `Prøv et større ark: ${id}`, set: { paperFormat: id }, whole: true }];
}

/** Et ark der tegningen havner innenfor det plotteren når: største A-format som passer, ellers plotterens eget mål. */
function sheetFor(reach, paper) {
  const [long, short] = [Math.max(paper.widthMm, paper.heightMm), Math.min(paper.widthMm, paper.heightMm)];
  for (const id of ['A3', 'A4', 'A5', 'A6']) {
    const f = PAPER_FORMATS[id];
    if (f.heightMm < long && f.widthMm < short && f.heightMm - f.defaultMarginMm <= reach[0] && f.widthMm - f.defaultMarginMm <= reach[1]) return { paperFormat: id };
  }
  return { paperFormat: 'custom', paperCustomWidthMm: Math.floor(reach[1]), paperCustomHeightMm: Math.floor(reach[0]) };
}

/** Tar brukeren selv i bruk margen, er linjer der med vilje. */
const usesMargin = (g) => g.showFrame || g.showSignature || g.registrationMarks || (g.cutMarks && (g.multiUpCols > 1 || g.multiUpRows > 1)) || g.cropMarksOn || g.centerMarksOn || g.cutLineOn || g.qrOnSheet || g.dipEnabled || g.penTestStroke || (g.foldMarks && g.foldMarks !== 'none') || (g.holeMarks && g.holeMarks !== 'none');

const UNDO = [
  ['fixSpecks', (n) => `Rettet: ${Math.round(n)} svært korte streker er fjernet.`],
  ['fixHacks', () => 'Rettet: steder der pennen gikk fram og tilbake, er rettet ut.'],
  ['fixThin', (n) => `Rettet: ${meters(n)} m strek som lå for tett, er fjernet.`],
  ['fixWorn', (n) => `Rettet: ${meters(n)} m strek som ga for mye blekk, er fjernet.`],
  ['fixClip', () => 'Rettet: strekene er klippet ved kanten.'],
];
const meters = (mm) => text((mm / 1000).toFixed(1));

/**
 * Samler funnene. level: 'warn' (bør rettes), 'ok' (trenger ikke gjøre noe) eller 'good'.
 * profile er svaret fra evaluateProfile (penn og papir), når den sjekken er slått på.
 * fixes: [{ label, set: globale innstillinger, params?: algoritmens innstillinger, whole?: vis hele arket, undo?: angre siste endring }]
 * pens: prøv også hvilken tynnere penn som passer. Det tar litt tid, så det gjøres først når kontrollen åpnes.
 * ask: funnet gjelder en grense brukeren selv har satt, og skal være med når programmet spør før nedlasting.
 * @returns {{ level, warnings: number, ask: boolean, items: Array<{id, level, text, effect?, spots?: number[][], fixes: object[]}> }}
 */
export function checkPlot({ layers, paper, globals: g, stats, profile = null, pens = true }) {
  const items = [];
  const add = (id, level, text, effect, more = {}) => items.push({ id, level, text, effect, fixes: [], ...more });
  const m = measurePlot(layers, paper, g.penWidthMm ?? 0.4);
  if (!m.strokes) {
    add('empty', 'warn', 'Tegningen er tom.', 'Filen får ingen linjer.', { fixes: [{ label: 'Angre siste endring', undo: true }] });
    return { level: 'warn', warnings: 1, ask: true, items };
  }
  if (m.outside) add('outside', 'warn', `Linjer som går utenfor arket: ${m.outside}.`, 'Pennen kan tegne på bordet eller stoppe mot kanten.', { spots: m.spots.outside, fixes: [{ label: 'Klipp strekene ved kanten av arket', set: { fixClip: 'sheet' }, whole: true }] });
  const far = beyondReach(layers, g);
  if (far) add('reach', 'warn', `Tegningen går ${far.need[0]} × ${far.need[1]} mm ut fra hjørnet av arket. Plotteren som er valgt, når ${far.reach[0]} × ${far.reach[1]} mm.`, 'Det som er for langt ute, blir ikke tegnet riktig.', { fixes: [{ label: 'Bruk et ark som passer plotteren', set: sheetFor(far.reach, paper), whole: true }] });
  if (m.hacks > 5)
    add('hacks', m.scrubs ? 'warn' : 'ok', `Steder der pennen går fram og tilbake på under en halv millimeter: ${m.hacks}.`, m.scrubs ? 'Spissen kan gni hull i papiret.' : 'Det blir små, mørke prikker. Papiret tåler det.', { spots: m.spots.hacks, fixes: [{ label: 'Rett ut stedene', set: { fixHacks: true } }] });
  const found = Object.fromEntries((profile?.items || []).filter((i) => i.id).map((i) => [i.id, i]));
  const wet = WET_PENS.has(g.penType);
  if (m.wornMm2 >= 25) {
    const heavy = (wet ? m.wornMm2 : m.heavyMm2) >= 25;
    add('worn', heavy ? 'warn' : 'ok', `Omtrent ${Math.round(m.wornMm2)} mm² får mer enn tre lag blekk oppå hverandre.`, heavy ? 'Papiret kan slites i stykker der.' : 'Det blir ekstra mørkt der. Papiret tåler det.', { spots: m.spots.worn, fixes: [...(layers.some((l) => l.passes > 1) ? [{ label: 'Tegn hver strek én gang', set: { drawTimes: '1' }, whole: true }] : []), { label: 'Fjern strekene som blir for mye', set: { fixWorn: true } }] });
  }
  if (found.dense || found.crowded) {
    const { crowdSpots: spots } = profile;
    const drawn = layers.filter((l) => !l.screenOnly);
    const single = oneLineOn(g) || drawn.every((l) => l.keepRetrace);
    const fixes = [];
    if (found.crowded && !single && !g.fixThin) fixes.push({ label: 'Fjern strekene som ligger for tett', set: { fixThin: true } });
    if (profile.suggestions?.some((s) => /Spacing|minDotDistance/.test(s.key))) {
      const of = (scope) => Object.fromEntries(profile.suggestions.filter((s) => s.scope === scope && /Spacing|minDotDistance/.test(s.key)).map((s) => [s.key, s.to]));
      fixes.push({ label: 'Øk avstanden mellom strekene', set: of('global'), params: of('gen'), whole: true });
    }
    const pen = pens ? thinnerPen(drawn, paper, g) : null;
    if (pen) fixes.push({ label: `Bruk en tynnere penn: ${text(pen)} mm`, set: { penWidthMm: pen } });
    fixes.push(...largerSheet(g));
    const it = found.dense || found.crowded;
    add(it.id, it.level, it.text, it.effect, { spots, fixes });
  }
  if (found.darkPaper) add('darkPaper', 'warn', found.darkPaper.text, 'Med en vanlig penn blir strekene nesten usynlige.', { fixes: [{ label: 'Bytt til gelpenn', set: { penType: 'gel', penWidthMm: 0.5, penTypeAffects: true }, whole: true }, { label: 'Bytt til hvitt papir', set: { paperBackground: 'white', ...(g.paperType === 'black' && { paperType: 'drawing' }) }, whole: true }] });
  if (found.paperWet?.level === 'warn') add('paperWet', 'warn', 'Papiret som er valgt, tåler lite vann.', 'Med pensel bølger det seg.', { fixes: [{ label: 'Bytt til akvarellpapir', set: { paperType: 'watercolorCold' }, whole: true }] });
  // Er de fleste strekene prikker, er det tegningens uttrykk og ikke rusk
  if (m.specks > 20 && m.specks < m.strokes / 2)
    add('specks', 'ok', `Streker som er kortere enn en tredels millimeter: ${m.specks}.`, 'De blir små prikker, og plottingen tar litt lengre tid.', { spots: m.spots.specks, fixes: [{ label: 'Fjern de korte strekene', set: { fixSpecks: true } }, ...largerSheet(g)] });
  if (m.margin && !usesMargin(g)) add('margin', 'ok', `Linjer i margen: ${m.margin}.`, 'Det gjør ingenting når teip eller klemmer ikke ligger i veien.', { spots: m.spots.margin, fixes: [{ label: 'Klipp strekene ved margen', set: { fixClip: 'margin' }, whole: true }] });
  if (!codesOn(g) && layers.some((l) => !l.screenOnly && (l.pauseBefore || l.speedPct))) add('codes', 'ok', 'Pause og fart per lag blir ikke skrevet i filen.', 'Plotteren stopper ikke av seg selv mellom lagene, så pausen må du ta selv.', { fixes: [{ label: 'Skriv kodene i filen', set: { layerCodes: 'always' } }] });
  const lifts = stats?.penLifts ?? 0;
  const minutes = Math.round((stats?.seconds ?? 0) / 60);
  if (g.checkMaxLifts > 0 && lifts > g.checkMaxLifts) {
    const fixes = [{ label: 'Ikke si fra om penneløft', set: { checkMaxLifts: 0 }, quiet: true }];
    if (g.penLiftMode === 'ends' && g.enableLineJoining !== false && !oneLineOn(g)) fixes.unshift({ label: 'Tegn i ett strøk der linjene møtes', set: { penLiftMode: 'even' }, whole: true });
    add('lifts', 'ok', `Penneløft: ${lifts}. Grensen er satt til ${g.checkMaxLifts}.`, 'Det skader ikke, men plottingen tar lengre tid.', { ask: true, fixes });
  }
  if (g.checkMaxMinutes > 0 && minutes > g.checkMaxMinutes) {
    const fixes = [{ label: 'Ikke si fra om tiden', set: { checkMaxMinutes: 0 }, quiet: true }];
    if (!g.splitPlotMinutes) fixes.unshift({ label: 'Del opp i filer på høyst 60 minutter', set: { splitPlotMinutes: 60 }, quiet: true });
    add('time', 'ok', `Plottet tar omtrent ${minutes} minutter. Grensen er satt til ${g.checkMaxMinutes}.`, 'Det skader ikke. Sjekk at pennen har nok blekk.', { ask: true, fixes });
  }
  items.sort((a, b) => (b.level === 'warn') - (a.level === 'warn'));
  const on = fixesOn(g);
  for (const [key, say] of UNDO) if (on.includes(key)) add(key, 'done', say(stats?.fixed?.[key] ?? 0), '', { fixes: [{ label: 'Ta tilbake', set: { [key]: FIX_OFF[key] } }] });
  const open = items.filter((i) => i.level !== 'done');
  const warnings = open.filter((i) => i.level === 'warn').length;
  if (!open.length) items.unshift({ id: 'good', level: 'good', text: 'Alt ser greit ut.', effect: 'Tegningen kan lastes ned og plottes som den er.', fixes: [] });
  return { level: warnings ? 'warn' : open.length ? 'ok' : 'good', warnings, ask: warnings > 0 || items.some((i) => i.ask), items };
}
