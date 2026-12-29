// core/nodeTool.js
// Verktøyet «✥ Flytt noder» i designvinduet (Urtica 27. des.): dra en node med finger, penn eller mus, slett,
// sett inn og del, eller la programmet finne og rette småfeil der linjer møtes. Endringene ligger i
// globals.lineEdits (se core/lineEdits.js), så de følger med i oppsett, filer og lenker.

import { pickNode, pickLine, neighbour, makeEdit, findSpots, MAX_LINE_EDITS } from './lineEdits.js';

const MAX_POINTS = 400000; // flere punkter enn dette letes det ikke etter feil i, det ville tatt for lang tid
const ORANGE = '#e8590c';

/**
 * deps: { result(), layers() (hver strek én gang), globals(), scale(), hidden(layerIndex), active(), view() (synlig del av arket), refresh(), save(), redraw(), flash(text), nodeColors() }
 */
export function createNodeTool(deps) {
  const $ = (id) => document.getElementById(id);
  let sel = null; // { layer (nummer), point, by, line: true når det er et sted på en linje og ikke en node }
  let drag = null; // { from, to, snap, arms: nabonodene, moved }
  let together = true, snapping = true, finding = false;
  let spots = { for: null, list: [] };

  const edits = () => (Array.isArray(deps.globals().lineEdits) ? deps.globals().lineEdits : []);
  const reach = () => Math.min(3, Math.max(0.2, Number(deps.globals().tidyReachMm) || 0.6));
  const layers = deps.layers;
  const skipLayer = (l) => deps.hidden(l.layerIndex);

  /** Nodene som ligger på samme sted i samme lag: [{ line, index }]. */
  function nodesHere(layerIndex, p) {
    const out = [];
    for (const l of layers()) if (l.layerIndex === layerIndex && !l.screenOnly)
      for (const line of l.polylines) line.forEach((q, index) => { if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.02) out.push({ line, index }); });
    return out;
  }
  /** Nodene som flyttes eller slettes nå: alle på stedet, eller bare den valgte linjen. */
  function affected() {
    if (!sel || sel.line) return [];
    const all = nodesHere(sel.layer, sel.point);
    if (together || all.length < 2) return all;
    const mine = all[sel.turn % all.length];
    return all.filter((h) => h.line === mine.line);
  }
  const byOf = () => {
    if (together) return {};
    const h = affected()[0];
    return h ? { by: neighbour(h.line, h.index) } : {};
  };

  function push(edit) {
    if (edits().length >= MAX_LINE_EDITS) {
      deps.flash('Det er ikke plass til flere endringer av noder i denne tegningen.');
      return false;
    }
    deps.globals().lineEdits = [...edits(), edit];
    changed();
    return true;
  }
  function changed() {
    deps.refresh();
    deps.save();
    update();
    deps.redraw();
  }
  const add = (kind, layer, rest) => push(makeEdit(kind, layer, deps.globals().eraseMarks, rest));

  // ---- forslag til rydding
  function findNow() {
    const r = deps.result();
    const key = `${reach()}|${layers().map((l) => (skipLayer(l) ? '-' : '+')).join('')}`;
    if (!finding || !r) return [];
    if (spots.for !== r || spots.key !== key) {
      const big = (r.stats?.total?.points || 0) > MAX_POINTS;
      spots = { for: r, key, big, list: big ? [] : findSpots(layers(), reach(), skipLayer) };
      queueMicrotask(update);
    }
    return spots.list;
  }
  const fixAt = (s) => add('tidy', s.l, { p: s.p, r: reach(), R: reach() });
  function fixAll() {
    const list = findNow();
    if (!list.length) return;
    // Skjulte lag røres ikke: ett steg for hvert lag som har noe å rydde, eller ett for hele tegningen
    const n = list.length;
    const ls = [...new Set(list.map((s) => s.l))];
    const whole = !layers().some((l) => !l.screenOnly && skipLayer(l));
    const r = reach();
    const more = whole ? [makeEdit('tidy', -1, deps.globals().eraseMarks, { r })] : ls.map((l) => makeEdit('tidy', l, deps.globals().eraseMarks, { r }));
    if (edits().length + more.length > MAX_LINE_EDITS) return;
    deps.globals().lineEdits = [...edits(), ...more];
    sel = null;
    changed();
    deps.flash(`Steder rettet: ${n}.`);
  }

  // ---- trykk og drag
  /** Et trykk starter: gir true når det traff en node som kan dras. */
  function down(mm, touch) {
    const s = deps.scale();
    const hit = pickNode(layers(), mm, (touch ? 24 : 11) / s, null, skipLayer);
    if (!hit) return false;
    const p = hit.point;
    const again = sel && !sel.line && sel.layer === hit.layer.layerIndex && Math.hypot(sel.point[0] - p[0], sel.point[1] - p[1]) < 0.02;
    drag = { start: mm, again, moved: false };
    if (!again) sel = { layer: hit.layer.layerIndex, point: [p[0], p[1]], turn: Math.max(0, nodesHere(hit.layer.layerIndex, p).findIndex((h) => h.line === hit.line)) };
    update();
    deps.redraw();
    return true;
  }
  function move(mm) {
    if (!drag) return;
    if (!drag.moved) {
      drag.moved = true;
      const hits = affected();
      drag.lines = new Set(hits.map((h) => h.line));
      drag.arms = hits.flatMap(({ line, index }) => [line[index - 1], line[index + 1]].filter(Boolean));
    }
    // Noden følger bevegelsen, ikke fingeren: da kan den dras uten at fingeren dekker den
    const to = [sel.point[0] + mm[0] - drag.start[0], sel.point[1] + mm[1] - drag.start[1]];
    drag.snap = snapping ? snapTo(to) : null;
    drag.to = drag.snap?.point || to;
    deps.redraw();
  }
  function snapTo(p) {
    const s = deps.scale();
    const old = sel.point;
    const isOld = (q) => Math.hypot(q[0] - old[0], q[1] - old[1]) < 0.02;
    const node = pickNode(layers(), p, 13 / s, (l, line, i) => isOld(line[i]), skipLayer);
    if (node) return { point: node.point };
    const line = pickLine(layers(), p, 9 / s, (l, pl) => drag.lines.has(pl), skipLayer);
    return line ? { point: line.point, to: line.layer.layerIndex } : null;
  }
  function up(cancelled) {
    const d = drag;
    drag = null;
    if (!d || cancelled) return deps.redraw();
    if (!d.moved) {
      // Nytt trykk på samme node: neste linje som møtes der
      if (d.again && !together) sel.turn++;
      update();
      return deps.redraw();
    }
    const from = sel.point, by = byOf();
    sel = { layer: sel.layer, point: [Math.round(d.to[0] * 1000) / 1000, Math.round(d.to[1] * 1000) / 1000], turn: 0 };
    if (!add('move', sel.layer, { p: from, q: d.to, ...by, ...(d.snap?.to >= 0 ? { to: d.snap.to } : {}) })) sel = null;
  }
  /** Et kort trykk som ikke traff en node: rett et forslag, eller velg et sted på en linje. */
  function tap(mm, touch) {
    const s = deps.scale();
    if (finding) {
      let best = null, bd = (touch ? 26 : 16) / s;
      for (const q of findNow()) { const d = Math.hypot(q.p[0] - mm[0], q.p[1] - mm[1]); if (d < bd) { bd = d; best = q; } }
      if (best) { sel = null; return fixAt(best); }
    }
    const line = pickLine(layers(), mm, (touch ? 18 : 9) / s, null, skipLayer);
    sel = line ? { layer: line.layer.layerIndex, point: line.point, line: true } : null;
    update();
    deps.redraw();
  }
  /** Skal trykket gå til et forslag i stedet for noden under? Forslagene ligger alltid oppå noder. */
  const onSpot = (mm, touch) => finding && findNow().some((q) => Math.hypot(q.p[0] - mm[0], q.p[1] - mm[1]) < (touch ? 26 : 16) / deps.scale());

  function remove() {
    if (!sel || sel.line) return;
    const by = byOf(), at = sel;
    const last = affected().length === nodesHere(sel.layer, sel.point).length;
    if (last) sel = null;
    add('del', at.layer, { p: at.point, ...by });
  }
  function cut() {
    if (!sel) return;
    const at = sel;
    sel = { layer: at.layer, point: at.point, turn: 0 };
    together = false; // endene ligger på samme sted: nå kan de dras fra hverandre
    add('cut', at.layer, { p: at.point });
    deps.flash('Linjen er delt. Dra den ene enden bort.');
  }
  function insert() {
    if (!sel?.line) return;
    const at = sel;
    sel = { layer: at.layer, point: at.point, turn: 0 };
    add('add', at.layer, { p: at.point });
  }

  // ---- knappene
  function update() {
    const info = $('node-info');
    if (!info) return;
    const press = (id, on) => { $(id).classList.toggle('on', on); $(id).setAttribute('aria-pressed', String(on)); };
    press('btn-node-together', together);
    press('btn-node-snap', snapping);
    press('btn-node-find', finding);
    $('btn-node-add').disabled = !sel?.line;
    $('btn-node-delete').disabled = !sel || !!sel.line;
    $('btn-node-cut').disabled = !sel || (!sel.line && !affected().some((h) => h.index > 0 && h.index < h.line.length - 1));
    $('btn-node-undo').disabled = $('btn-node-clear').disabled = !edits().length;
    const n = finding ? findNow().length : 0;
    $('btn-node-fix').hidden = $('node-reach-box').hidden = !finding;
    $('btn-node-fix').disabled = !n;
    $('node-reach').value = reach();
    $('node-reach-out').textContent = `${reach()} mm`;
    $('node-reach').style.setProperty('--fill', `${((reach() - 0.2) / 2.8) * 100}%`);
    const waiting = deps.result()?.waitingEdits || 0;
    const text = [];
    if (finding) text.push(spots.big ? 'Tegningen har for mange punkter til å lete i. Forenkle den.' : n ? `Steder å rette: ${n}.` : 'Fant ingen feil med denne rekkevidden.');
    if (finding && n) text.push('Trykk på en ring for å rette den.');
    else if (sel?.line) text.push('Sted på linjen er valgt.');
    else if (sel) {
      const many = nodesHere(sel.layer, sel.point).length;
      text.push(many > 1 ? (together ? `${many} linjeender og noder henger sammen her.` : 'Trykk på noden igjen for å velge en annen linje.') : 'Dra noden dit den skal.');
    } else text.push('Dra i en node, eller trykk på en node eller linje.');
    if (waiting) text.push(`Endringer som venter fordi linjene mangler med disse innstillingene: ${waiting}.`);
    // Hver setning får sin egen tekstnode, så oversettelsen finner dem
    if (info.dataset.said === text.join(' ')) return;
    info.dataset.said = text.join(' ');
    info.replaceChildren(...text.flatMap((x) => { const span = document.createElement('span'); span.textContent = x; return [span, ' ']; }));
  }

  function draw(ctx, s) {
    const r = 4.2 / s;
    const col = deps.nodeColors();
    const seen = deps.view(); // den synlige delen av arket
    const vis = (p) => p[0] > seen.x0 && p[0] < seen.x1 && p[1] > seen.y0 && p[1] < seen.y1;
    const inner = [], ends = [];
    for (const l of layers()) {
      if (l.screenOnly || skipLayer(l)) continue;
      for (const pl of l.polylines)
        for (let i = 0; i < pl.length; i++) if (vis(pl[i])) (i && i < pl.length - 1 ? inner : ends).push(i || pl.length < 2 ? pl[i] : Object.assign([...pl[i]], { first: true }));
    }
    ctx.save();
    const dot = (p, rad) => { ctx.moveTo(p[0] + rad, p[1]); ctx.arc(p[0], p[1], rad, 0, Math.PI * 2); };
    const group = (pts, color, rad) => {
      ctx.beginPath();
      for (const p of pts) dot(p, rad);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 1 / s;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    };
    // Så mange at de dekker hverandre: bare endene vises til man zoomer inn
    if (inner.length < 20000) group(inner, col.node, r * 0.75);
    if (ends.length < 20000) {
      group(ends.filter((p) => !p.first), col.end, r);
      group(ends.filter((p) => p.first), col.start, r);
    }
    for (const q of findNow()) {
      if (!vis(q.p)) continue;
      ctx.beginPath();
      dot(q.p, 13 / s);
      ctx.lineWidth = 5 / s;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.lineWidth = 2.5 / s;
      ctx.strokeStyle = ORANGE;
      ctx.stroke();
    }
    if (sel) {
      ctx.strokeStyle = ORANGE;
      ctx.lineCap = 'round';
      const at = drag?.to || sel.point;
      const arms = drag?.arms || (sel.line ? [] : affected().flatMap(({ line, index }) => [line[index - 1], line[index + 1]].filter(Boolean)));
      ctx.lineWidth = 3 / s;
      ctx.beginPath();
      for (const a of arms) { ctx.moveTo(a[0], a[1]); ctx.lineTo(at[0], at[1]); }
      ctx.stroke();
      ctx.beginPath();
      dot(at, 6 / s);
      ctx.fillStyle = sel.line ? '#ffffff' : ORANGE;
      ctx.fill();
      ctx.lineWidth = 2.5 / s;
      ctx.stroke();
      if (drag?.snap) { // festet: ytre ring
        ctx.beginPath();
        dot(at, 12 / s);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function bind() {
    const on = (id, fn) => $(id).addEventListener('click', fn);
    on('btn-node-together', () => { together = !together; update(); deps.redraw(); });
    on('btn-node-snap', () => { snapping = !snapping; update(); });
    on('btn-node-find', () => { finding = !finding; sel = null; update(); deps.redraw(); });
    on('btn-node-fix', fixAll);
    on('btn-node-add', insert);
    on('btn-node-delete', remove);
    on('btn-node-cut', cut);
    on('btn-node-undo', () => { deps.globals().lineEdits = edits().slice(0, -1); sel = null; changed(); });
    on('btn-node-clear', () => { deps.globals().lineEdits = []; sel = null; changed(); });
    $('node-reach').addEventListener('input', () => {
      deps.globals().tidyReachMm = parseFloat($('node-reach').value);
      update();
      deps.save();
      deps.redraw();
    });
    window.addEventListener('keydown', (e) => {
      if (!deps.active() || !sel || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target instanceof Element ? e.target : null;
      if (el?.matches('textarea, select, input') || el?.isContentEditable || document.querySelector('dialog[open], .compare-modal:not([hidden])')) return;
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove(); }
      else if (e.key === 'Escape') { sel = null; update(); deps.redraw(); }
    });
    update();
  }

  return {
    bind, update, draw, down, move, up, tap, onSpot,
    /** Tegningen er regnet ut på nytt eller verktøyet er byttet: ingen node er valgt. */
    reset() { sel = drag = null; update(); },
  };
}
