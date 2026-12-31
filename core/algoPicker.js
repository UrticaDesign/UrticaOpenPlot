// core/algoPicker.js
// Velgeren for algoritmer: område → gruppe → tegning → variant, for eksempel en art (core/variants.js).
// Der det er mye å velge mellom, kommer det egne nivåer imellom: Natur → Planter → Trær → Trekroner → Løvtrær → Eik.
// Der det er lite, faller nivåer bort. Hvert nivå viser bare noen få valg, alle med bilde.
// Selve valget går fortsatt gjennom #generator-select (skjult), så resten av programmet er uendret.
// Områder og grupper står i generators/catalog.js. Nye algoritmer dukker opp av seg selv.

import { variantLists, variantCount, variantGroups } from './variants.js';
import { VARIANT_THUMBS } from './variantThumbs.js';
import { extraWords } from './searchWords.js';
import { nameWords, nearWords, toolCloud } from './toolCloud.js';
import { THEMES, THEME_INFO, GROUPS, DESCRIPTIONS, groupOf } from '../generators/catalog.js';

/** Små bokstaver uten aksenter, så «Moire» finner «Moiré» og «a» finner «å». */
export const fold = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/ß/g, 'ss');

/** Områder med grupper og algoritmer i fast rekkefølge: [{ name, count, groups: [{ name, parent, items: [meta] }] }]. parent er samlegruppen, eller ''. */
export function buildAreas(metas) {
  const order = new Map(GROUPS.flatMap(([, ids]) => ids).map((id, i) => [id, i]));
  const byGroup = new Map();
  for (const m of [...metas].sort((a, b) => (order.get(a.id) ?? 1e4) - (order.get(b.id) ?? 1e4))) {
    const g = groupOf(m);
    if (!byGroup.has(g)) byGroup.set(g, []);
    byGroup.get(g).push(m);
  }
  const areas = THEMES.map(([name, entries]) => ({
    name,
    groups: entries
      .flatMap((e) => (Array.isArray(e) ? e[1].map((g) => [g, e[0]]) : [[e, '']]))
      .filter(([g]) => byGroup.has(g))
      .map(([g, parent]) => ({ name: g, parent, items: byGroup.get(g) })),
  }));
  // En gruppe som er glemt i THEMES, skal likevel kunne nås
  const placed = new Set(THEMES.flatMap(([, g]) => g.flat(2)));
  const rest = [...byGroup].filter(([g]) => !placed.has(g)).map(([name, items]) => ({ name, parent: '', items }));
  if (rest.length) areas.push({ name: 'Annet', groups: rest });
  return areas.filter((a) => a.groups.length).map((a) => ({ ...a, count: a.groups.reduce((n, g) => n + g.items.length, 0) }));
}

/**
 * Alle stedene i velgeren som et tre. En node er { kind, name, up, kids, metas } der kind er
 *   'area' og 'group'  med grupper eller tegninger i kids
 *   'drawing'          med meta, og kids når artene er delt i grupper (VARIANT_GROUPS)
 *   'pick'             en gruppe med arter i en tegning, med variants
 * En gruppe med bare én tegning er unødvendig å åpne, så tegningen står rett i nivået over.
 */
export function buildTree(metas) {
  const node = (up, kind, name, more) => ({ kind, name, up, kids: [], ...more });
  const drawing = (up, meta) => {
    const d = node(up, 'drawing', meta.name, { meta, metas: [meta] });
    const split = variantGroups(meta);
    if (split) d.kids = split.groups.map((g) => node(d, 'pick', g.name, { meta, metas: [meta], variants: g.items }));
    d.variants = split ? split.rest : variantLists(meta).flatMap((l) => l.items);
    return d;
  };
  const fill = (up, g) => {
    if (g.items.length === 1) return drawing(up, g.items[0]);
    const n = node(up, 'group', g.name, { metas: g.items });
    n.kids = g.items.map((m) => drawing(n, m));
    return n;
  };
  return buildAreas(metas).map((a) => {
    const area = node(null, 'area', a.name, { metas: a.groups.flatMap((g) => g.items) });
    for (const parent of new Set(a.groups.map((g) => g.parent || g.name))) {
      const own = a.groups.filter((g) => (g.parent || g.name) === parent);
      if (!own[0].parent) area.kids.push(fill(area, own[0]));
      else {
        const n = node(area, 'group', parent, { metas: own.flatMap((g) => g.items) });
        n.kids = own.map((g) => fill(n, g));
        area.kids.push(n);
      }
    }
    return area;
  });
}

/** Alle nodene i treet, ovenfra og ned. */
export const allNodes = (nodes) => nodes.flatMap((n) => [n, ...allNodes(n.kids)]);

/** Nodene fra området og ned til denne. */
export const nodePath = (n) => (n ? [...nodePath(n.up), n] : []);

/** Stedet i treet der varianten til tegningen velges, eller tegningen selv når ingen variant er oppgitt. */
export function nodeOf(tree, id, variantId = '') {
  const d = allNodes(tree).find((n) => n.kind === 'drawing' && n.meta.id === id);
  return d?.kids.find((k) => k.variants.some((v) => v.id === variantId)) || d || null;
}

/** Hvor en algoritme ligger: [område, gruppenavn], eller null. */
export function placeOf(areas, id) {
  for (const a of areas) for (const g of a.groups) if (g.items.some((m) => m.id === id)) return [a, g.name];
  return null;
}

/** Alt søket leter i for én algoritme, på norsk og på valgt språk. */
export function searchText(meta, tr) {
  const texts = [meta.name, DESCRIPTIONS[meta.id] || '', groupOf(meta)];
  return fold([...texts, ...texts.map(tr), meta.id, extraWords(meta.id)].join(' '));
}

/**
 * Algoritmene som har alle ordene i søket, med treff i navnet først.
 * named: id-er søket peker direkte på (for eksempel et innlimt filnavn). De står aller først.
 */
export function searchAlgos(metas, query, tr, named = new Set()) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const has = (text) => words.every((w) => text.includes(w));
  const hits = metas.filter((m) => !named.has(m.id) && has(searchText(m, tr)));
  const inName = (m) => has(fold(`${m.name} ${tr(m.name)}`));
  return [...metas.filter((m) => named.has(m.id)), ...hits.filter(inName), ...hits.filter((m) => !inName(m))];
}

/**
 * Variantene (nivå fire) som passer til søket: [{ meta, v }]. Minst ett av ordene må stå i navnet på varianten
 * eller gruppen den hører til («dinosaurer»), de andre kan stå i navnet på tegningen («skjelett due»).
 */
export function searchVariants(metas, query, tr) {
  const words = fold(query).split(/\s+/).filter((w) => w.length > 1);
  if (!words.length) return [];
  const hits = [];
  for (const meta of metas) {
    const own = fold(`${meta.name} ${tr(meta.name)}`);
    const kin = new Map((variantGroups(meta)?.groups || []).flatMap((g) => g.items.map((v) => [v, `${g.name} ${tr(g.name)}`])));
    for (const { items } of variantLists(meta))
      for (const v of items) {
        const name = fold(`${v.name} ${tr(v.name)} ${kin.get(v) || ''}`);
        if (words.some((w) => name.includes(w)) && words.every((w) => name.includes(w) || own.includes(w))) hits.push({ meta, v });
      }
  }
  return hits;
}

/** «Harmonograf (pendeltegning)» → ['Harmonograf', 'pendeltegning'], så kortene får korte navn. */
export function splitName(name) {
  const m = /^(.+?)\s*\((.+)\)$/.exec(name);
  return m ? [m[1], m[2]] : [name, ''];
}

/** «Eik (Quercus): bred krone» → ['Eik', 'Quercus', 'bred krone'], så arten står for seg på kortet. */
export function variantName(name) {
  const m = /^([^(:]+?)\s*\(([^)]*)\)(?:[:,]\s+(.+))?$/.exec(name) || /^([^(:]+?)():\s+(.+)$/.exec(name);
  return m ? [m[1], m[2], m[3] || ''] : [name, '', ''];
}

/** «Hubro (Bubo bubo): sittende» → «Hubro (Bubo bubo)»: navnet på språket først, og det latinske i parentes. */
export function speciesName(name) {
  const [own, latin] = variantName(name);
  return latin ? `${own} (${latin})` : own;
}

// Disse trenger egne kartdata og har ikke noe eksempelbilde, bare et enkelt symbol
export const ICONS = {
  streetMap: 'M8 30 92 18M4 66 96 52M10 100 90 88M24 6 34 114M58 4 66 116M84 8 88 112M8 30 58 60 90 100',
  figureGround: 'M12 14h28v22H12zM52 12h18v30H52zM78 16h12v20H78zM12 48h18v26H12zM40 52h30v14H40zM78 48h12v34H78zM12 86h34v20H12zM56 78h14v28H56zM78 92h12v14H78z',
  qgisMap: 'M50 10 92 32 50 54 8 32ZM8 50 50 72 92 50M8 68 50 90 92 68M8 86 50 108 92 86',
  gpxTrack: 'M16 104C34 96 20 74 42 70S74 74 70 52 44 40 58 24 82 22 84 14M11 104a5 5 0 1 0 10 0a5 5 0 1 0-10 0M79 14a5 5 0 1 0 10 0a5 5 0 1 0-10 0',
};
/** «Foto: konturer og skisser» → «Konturer og skisser» inne i området, der forstavelsen er overflødig. */
export function groupLabel(group, tr) {
  const short = tr(group).replace(/^[^:]+:\s*/, '');
  return short.charAt(0).toUpperCase() + short.slice(1);
}

/** Bildet i offline-filen ligger i selve filen (tools/build-offline.mjs), ellers hentes det fra veiledningen. */
const thumbSrc = (id) => (globalThis.__PP_THUMBS__ ? globalThis.__PP_THUMBS__[id] : ICONS[id] ? '' : `docs/guide/thumbs/${id}.jpg`);

const el = (tag, className = '', text = '') => {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text) e.textContent = text;
  return e;
};

/** Eksempelbildet av en algoritme, eller et symbol når det ikke finnes noe bilde. */
export function algoThumb(id) {
  const box = el('span', 'algo-thumb');
  const icon = () => {
    box.classList.add('icon');
const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 100 120');
    svg.setAttribute('aria-hidden', 'true');
    const line = document.createElementNS(ns, 'path');
    line.setAttribute('d', ICONS[id] || 'M12 92C30 20 44 20 50 60S74 100 88 28');
    svg.append(line);
    box.replaceChildren(svg);
  };
  const src = thumbSrc(id);
  if (!src) icon();
  else {
    const img = el('img');
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.addEventListener('error', icon);
    img.src = src;
    box.append(img);
  }
  return box;
}

// Bildene av variantene ligger samlet i ett bilde per tegning (assets/variants), laget av tools/build-guide-images.mjs
const sheets = new Map();
function sheetUrl(id) {
  if (!globalThis.__PP_VARIANTS__) return `assets/variants/${id}.webp`;
  if (!sheets.has(id)) {
    const bytes = Uint8Array.from(atob(globalThis.__PP_VARIANTS__[id]), (c) => c.charCodeAt(0));
    sheets.set(id, URL.createObjectURL(new Blob([bytes], { type: 'image/webp' })));
  }
  return sheets.get(id);
}

/** Bildet av en variant, eller bildet av tegningen når varianten ikke har fått sitt eget ennå. */
export function variantThumb(id, variantId) {
  const sheet = VARIANT_THUMBS[id];
  const i = sheet ? sheet.items.indexOf(variantId) : -1;
  if (i < 0) return algoThumb(id);
  const box = el('span', 'algo-thumb variant-thumb');
  const rows = Math.ceil(sheet.items.length / sheet.cols);
  const at = (n, of) => (of > 1 ? (n / (of - 1)) * 100 : 0);
  box.style.backgroundImage = `url("${sheetUrl(id)}")`;
  box.style.backgroundSize = `${sheet.cols * 100}% ${rows * 100}%`;
  box.style.backgroundPosition = `${at(i % sheet.cols, sheet.cols)}% ${at(Math.floor(i / sheet.cols), rows)}%`;
  return box;
}

/**
 * Kobler velgeren til <dialog id="algo-dialog">.
 * findNamed(tekst) kan gi id-er som søket peker direkte på, se searchAlgos.
 * current(), favorites() og recent() gir id-er, toggleFavorite(id) endrer en favoritt.
 * dropRecent(id-er) tar bort fra «Sist brukt», og undo() henter det tilbake.
 * startCloud() og keepCloud(på) husker om hovedsiden sist ble vist som ordsky.
 * choose(id, variant) bytter algoritme, og variant er valget i nivå fire eller undefined. chosen() gir id-en til varianten som gjelder nå.
 */
export function createAlgoPicker({ metas, tr, current, favorites, recent, toggleFavorite, dropRecent, undo, choose, upload = () => {}, chosen = () => '', findNamed = () => new Set(), image = () => null, pickImage = null, startCloud = () => false, keepCloud = () => {} }) {
  const dialog = document.getElementById('algo-dialog');
  const title = document.getElementById('algo-dialog-title');
  const back = document.getElementById('btn-algo-back');
  const up = document.getElementById('btn-algo-up');
  const search = document.getElementById('generator-search');
  const view = document.getElementById('algo-view');
  const tree = buildTree(metas);
  const byId = new Map(metas.map((m) => [m.id, m]));
  let at = null; // stedet i treet, eller null for oversikten
  let all = false; // alle tegningene i området under hverandre
  const steps = document.getElementById('algo-steps');
  const path = document.getElementById('algo-path');
  let cameFrom = ''; // søket tegningen ble funnet med, så «Tilbake» går dit
  let dropped = ''; // beskjeden etter at noe er tatt bort fra «Sist brukt»
  let restore = null; // henter det tilbake
  let cloud = startCloud(); // hovedsiden som ordsky i stedet for bilder
  let fromCloud = false; // tegningen ble åpnet fra ordskyen, så «Tilbake» går dit
  const views = document.getElementById('algo-views');
  let shown = false; // er innholdet laget?
  let starting = false; // åpnet av seg selv første gang: viser de tre stegene

  function card(meta, showGroup, { note = '', drop = false } = {}) {
    const [name, more] = splitName(tr(meta.name));
    const box = el('div', 'algo-card no-i18n');
    const pick = el('button', 'algo-pick-btn');
    pick.type = 'button';
    pick.dataset.algo = meta.id;
    pick.title = tr(DESCRIPTIONS[meta.id] || '');
    if (meta.id === current()) pick.setAttribute('aria-current', 'true');
    const sub = note || (showGroup ? tr(groupOf(meta)) : more);
    pick.append(algoThumb(meta.id), el('strong', '', name));
    if (sub) pick.append(el('small', '', sub));
    const n = variantCount(meta);
    if (n) pick.append(el('span', 'algo-more', tr(`${n} valg`)));
    pick.addEventListener('click', () => {
      if (!n) return done(meta);
      const q = search.value.trim();
      go(nodeOf(tree, meta.id));
      cameFrom = q;
    });
    const star = el('button', 'algo-star');
    star.type = 'button';
    const paint = () => {
      const on = favorites().includes(meta.id);
      star.textContent = on ? '★' : '☆';
      star.classList.toggle('on', on);
      star.setAttribute('aria-pressed', String(on));
      star.setAttribute('aria-label', `${tr('Favoritt')}: ${name}`);
    };
    paint();
    star.addEventListener('click', () => {
      toggleFavorite(meta.id);
      paint();
    });
    box.append(pick, star);
    if (drop) {
      const x = el('button', 'algo-star algo-drop', '✕');
      x.type = 'button';
      x.dataset.drop = meta.id;
      x.title = tr('Fjern fra «Sist brukt»');
      x.setAttribute('aria-label', `${x.title}: ${name}`);
      x.addEventListener('click', () => forget([meta.id]));
      box.append(x);
    }
    return box;
  }

  function done(meta, v) {
    dialog.close();
    choose(meta.id, v);
  }

  function variantCard(meta, v, showDrawing = false) {
    const b = el('button', 'algo-pick-btn no-i18n');
    b.type = 'button';
    b.dataset.variant = v.id;
    b.dataset.of = meta.id;
    if (meta.id === current() && v.id === chosen()) b.setAttribute('aria-current', 'true');
    const [name, latin, ...more] = variantName(tr(v.name));
    const strong = el('strong', '', name);
    if (latin) strong.append(' ', el('span', 'latin', `(${latin})`));
    b.append(variantThumb(meta.id, v.id), strong);
    for (const text of more) if (text) b.append(el('small', '', text));
    if (showDrawing) b.append(el('small', '', splitName(tr(meta.name))[0]));
    b.addEventListener('click', () => done(meta, v));
    return b;
  }

  function variantSection(name, cards) {
    const s = el('section', 'algo-section');
    const grid = el('div', 'algo-grid');
    grid.append(...cards);
    s.append(el('h3', '', name), grid);
    return s;
  }

  function section(name, list, showGroup = false, noI18n = '', drop = false) {
    const s = el('section', 'algo-section');
    const grid = el('div', 'algo-grid');
    grid.append(...list.map((m) => card(m, showGroup, { drop })));
    s.append(el('h3', noI18n, name), grid);
    return s;
  }

  /** Tar bort fra «Sist brukt», og blir stående der listen er, med Angre rett ved. */
  function forget(ids) {
    const top = view.scrollTop;
    const boxTop = view.parentElement.scrollTop;
    dropRecent(ids);
    dropped = ids.length > 1 ? 'Listen er tømt.' : 'Fjernet fra listen.';
    const stay = () => {
      render();
      view.scrollTop = top;
      view.parentElement.scrollTop = boxTop;
      (view.querySelector('.recent-undo') || view.querySelector('[data-drop]'))?.focus({ preventScroll: true });
    };
    restore = () => {
      dropped = '';
      undo();
      stay();
    };
    stay();
  }

  function recentSection(list) {
    const s = list.length ? section('Sist brukt', list, false, '', true) : el('section', 'algo-section');
    if (!list.length) s.append(el('h3', '', 'Sist brukt'));
    const row = el('div', 'recent-row');
    if (dropped) {
      const said = el('span', 'muted', dropped);
      said.setAttribute('role', 'status');
      const b = el('button', 'recent-undo', 'Angre');
      b.type = 'button';
      b.addEventListener('click', () => restore());
      row.append(said, b);
    }
    if (list.length) {
      const b = el('button', 'recent-clear', 'Fjern alle');
      b.type = 'button';
      b.title = tr('Tømmer «Sist brukt»');
      b.addEventListener('click', () => forget(list.map((m) => m.id)));
      row.append(b);
    }
    s.querySelector('h3').after(row);
    return s;
  }

  /** Navnet på et sted, på valgt språk. */
  const label = (n) => (n.kind === 'group' ? groupLabel(n.name, tr) : splitName(tr(n.name))[0]);
  /** Det som kan velges i et sted, i få ord. */
  const listed = (n) => (n.kids.length ? n.kids.map(label) : (n.variants || []).map((v) => speciesName(tr(v.name)))).join(', ');

  /** Tre små bilder som viser hva stedet inneholder: ett fra hvert sted under det, så lenge det rekker. */
  function pictures(n) {
    if (n.kind === 'pick') return n.variants.slice(0, 3).map((v) => variantThumb(n.meta.id, v.id));
    const rows = n.kids.map((k) => k.metas);
    const picks = [];
    for (let i = 0; picks.length < 3 && rows.some((r) => r[i]); i++) picks.push(...rows.map((r) => r[i]).filter(Boolean));
    return picks.slice(0, 3).map((m) => algoThumb(m.id));
  }

  /** Er det som er valgt nå, et sted her inne? */
  const holdsCurrent = (n) => (n.kind === 'pick' ? n.meta.id === current() && n.variants.some((v) => v.id === chosen()) : n.metas.some((m) => m.id === current()));

  /** En flis med tre små bilder, navn og en kort linje. Brukes for områder, grupper og grupper med arter. */
  function tile(n, info = listed(n)) {
    const b = el('button', 'area-tile');
    b.type = 'button';
    b.dataset[n.kind] = n.name;
    if (holdsCurrent(n)) b.classList.add('current');
    const pics = el('span', 'area-pics');
    const own = pictures(n);
    pics.append(...own);
    pics.dataset.count = own.length;
    const noI18n = n.kind === 'area' ? '' : 'no-i18n';
    b.append(pics, el('strong', noI18n, n.kind === 'area' ? n.name : label(n)), el('small', noI18n, info));
    b.addEventListener('click', () => go(n));
    return b;
  }

  function tiles(nodes) {
    const box = el('div', 'area-grid');
    box.append(...nodes.map((n) => tile(n, n.kind === 'area' ? THEME_INFO[n.name] || '' : undefined)));
    return box;
  }

  /** Går til et sted i treet, eller til oversikten. */
  function go(n = null, showAll = false) {
    at = n;
    all = showAll;
    dropped = '';
    cameFrom = '';
    fromCloud = false;
    search.value = '';
    render();
    title.focus({ preventScroll: true });
  }

  const KIND = { area: 'Område', group: 'Gruppe', drawing: 'Tegning', pick: 'Utvalg' };
  /** Hva som velges i dette nivået. */
  function nextKind() {
    if (!at) return 'Område';
    if (at.kind === 'pick' || (at.kind === 'drawing' && (all || !at.kids.length))) return 'Variant';
    if (at.kind === 'drawing') return 'Utvalg';
    return at.kids.some((k) => k.kind === 'group') && !all ? 'Gruppe' : 'Tegning';
  }

  /** Raden som viser veien hit. Hvert steg kan trykkes for å bytte, og det siste er der du er nå. */
  function showPath() {
    const steps = nodePath(at).map((n) => {
      const step = el('button', 'algo-step');
      step.type = 'button';
      step.dataset.level = n.kind;
      step.append(el('small', '', KIND[n.kind]), el('strong', 'no-i18n', label(n)), el('em', '', 'Bytt'));
      step.addEventListener('click', () => go(n.up));
      return step;
    });
    const now = el('span', 'algo-step now');
    now.setAttribute('aria-current', 'step');
    now.append(el('small', '', nextKind()), el('strong', '', 'Velg her'));
    path.replaceChildren(
      ...[...steps, now].map((step) => {
        const li = el('li');
        li.append(step);
        return li;
      }),
    );
  }

  /**
   * Øverst på hovedsiden (Urtica 28. des.: «laste opp et bilde her og så rote rundt og finne det som passer»):
   * last opp et bilde, og verktøyene som passer bildet best vises med en kort grunn. Bildet blir med
   * fra verktøy til verktøy, så det er bare å prøve seg fram og gå tilbake hit.
   */
  function showImage() {
    if (!pickImage) return;
    const now = image();
    const box = el('section', 'algo-image');
    const upload = el('button', 'algo-image-btn', now ? 'Bytt bilde' : '📷 Last opp et bilde');
    upload.type = 'button';
    upload.dataset.act = 'pick-image';
    upload.addEventListener('click', pickImage);
    if (!now) {
      box.append(el('p', '', 'Har du et bilde? Last det opp her, så vises verktøyene som passer best til det.'), upload);
      view.append(box);
      return;
    }
    const head = el('div', 'algo-image-head');
    const pic = el('img', 'algo-image-thumb');
    pic.src = now.thumb;
    pic.alt = '';
    const text = el('div');
    text.append(el('h3', '', 'Passer best til bildet ditt'), el('p', '', 'Velg et verktøy og se bildet ditt tegnet. Bildet blir med når du går tilbake hit og prøver et annet.'));
    head.append(pic, text, upload);
    const grid = el('div', 'algo-grid');
    grid.append(...now.ranked.filter((r) => byId.has(r.id)).map((r) => card(byId.get(r.id), false, { note: tr(r.why) })));
    box.append(head, grid);
    view.append(box);
  }

  /** Alle verktøyene som ord, område for område. Overskriften går til bildene i området, og ordet rett til verktøyet. */
  function showCloud() {
    view.append(el('p', 'cloud-hint', 'Trykk på et ord for å åpne verktøyet. Store ord har flest varianter å velge mellom.'));
    const box = el('div', 'tool-cloud');
    toolCloud(buildAreas(metas), tr).forEach((area, i) => {
      const part = el('section', `cloud-area cloud-${i % 9}`);
      const h = el('h3');
      const open = el('button', 'cloud-head', area.name);
      open.type = 'button';
      open.dataset.cloudArea = area.name;
      open.addEventListener('click', () => {
        go(tree.find((n) => n.name === area.name));
        fromCloud = true;
      });
      h.append(open);
      const list = el('ul', 'cloud-words no-i18n');
      for (const { meta, word, full, size } of area.words) {
        const b = el('button', `cloud-word size-${size}`, word);
        b.type = 'button';
        b.dataset.word = meta.id;
        b.title = [full, tr(DESCRIPTIONS[meta.id] || '')].filter(Boolean).join(': ');
        if (word !== full) b.setAttribute('aria-label', full);
        if (meta.id === current()) b.setAttribute('aria-current', 'true');
        b.addEventListener('click', () => {
          if (!variantCount(meta)) return done(meta);
          go(nodeOf(tree, meta.id));
          fromCloud = true;
        });
        const li = el('li');
        li.append(b);
        list.append(li);
      }
      part.append(h, list);
      box.append(part);
    });
    view.append(box);
  }

  /** Bytter mellom bilder og ordsky på hovedsiden. */
  function setCloud(on) {
    cloud = on;
    keepCloud(on);
    go();
  }

  function showHome() {
    showImage();
    view.append(tiles(tree));
    const known = (ids) => ids.map((id) => byId.get(id)).filter(Boolean);
    const favs = known(favorites());
    const last = known(recent());
    if (favs.length) view.append(section('★ Favoritter', favs));
    if (last.length || dropped) view.append(recentSection(last));
  }

  function wideButton(text, open, hint = '') {
    const b = el('button', 'algo-all', text);
    b.type = 'button';
    if (hint) b.title = tr(hint);
    b.addEventListener('click', open);
    return b;
  }

  /** Grupper som fliser, og tegninger som kort. Står det begge deler i et nivå, kommer gruppene først. */
  function showKids() {
    const groups = at.kids.filter((k) => k.kind === 'group');
    const single = at.kids.filter((k) => k.kind === 'drawing').map((k) => k.meta);
    if (groups.length) view.append(tiles(groups));
    if (single.length) view.append(section(groups.length ? tr('Tegninger') : label(at), single, false, 'no-i18n'));
    if (groups.length > 1) view.append(wideButton(at.kind === 'area' ? 'Vis alle i området' : 'Vis alle i gruppen', () => go(at, true)));
  }

  /** Alle tegningene under et sted, gruppe for gruppe. */
  function showAllKids() {
    const loose = at.kids.filter((k) => k.kind === 'drawing').map((k) => k.meta);
    for (const n of allNodes(at.kids).filter((k) => k.kind === 'group')) {
      const own = n.kids.filter((k) => k.kind === 'drawing').map((k) => k.meta);
      if (own.length) view.append(section(label(n), own, false, 'no-i18n'));
    }
    if (loose.length) view.append(section(tr('Tegninger'), loose, false, 'no-i18n'));
  }

  function showVariants() {
    const { meta } = at;
    if (meta.usesModel) {
      const own = wideButton('⬆ Last opp din egen 3D-fil (STL eller OBJ)', () => {
        dialog.close();
        upload(meta.id);
      });
      own.dataset.upload = meta.id;
      view.append(own);
    }
    const cards = (list) => list.map((v) => variantCard(meta, v));
    if (at.kind === 'pick') return view.append(variantSection(at.name, cards(at.variants)));
    if (at.kids.length && !all) {
      view.append(tiles(at.kids));
      if (at.variants.length) view.append(variantSection('Flere sammen', cards(at.variants)));
      view.append(wideButton('Vis alle i tegningen', () => go(at, true)));
    } else if (at.kids.length) {
      view.append(...at.kids.map((k) => variantSection(k.name, cards(k.variants))));
      if (at.variants.length) view.append(variantSection('Flere sammen', cards(at.variants)));
    } else view.append(...variantLists(meta).map((l) => variantSection(l.label, cards(l.items))));
    view.append(' ', wideButton('Åpne uten å velge', () => done(meta), 'Åpner tegningen med innstillingene den hadde sist'));
  }

  function showSearch(q) {
    const hits = searchAlgos(metas, q, tr, findNamed(q));
    const variants = searchVariants(metas, q, tr);
    const words = fold(q).split(/\s+/).filter((w) => w.length > 1);
    const places = allNodes(tree).filter((n) => n.kind !== 'drawing' && words.length && words.every((w) => fold(`${n.name} ${tr(n.name)}`).includes(w)));
    const none = !hits.length && !variants.length && !places.length;
    search.classList.toggle('no-match', none);
    if (places.length) {
      const s = el('section', 'algo-section');
      s.append(el('h3', '', 'Grupper'), tiles(places));
      view.append(s);
    }
    if (hits.length) view.append(section('Treff', hits, true));
    if (variants.length) view.append(variantSection('Varianter', variants.map(({ meta, v }) => variantCard(meta, v, true))));
    if (!none) return;
    view.append(el('p', 'muted', 'Ingen treff. Prøv et kortere ord, eller velg et område.'));
    const near = nearWords(q, nameWords(metas, tr), fold);
    if (!near.length) return;
    const row = el('p', 'near-words');
    row.append(el('span', '', 'Mente du:'));
    for (const w of near) {
      const b = el('button', 'no-i18n', w);
      b.type = 'button';
      b.dataset.near = w;
      b.addEventListener('click', () => {
        search.value = w;
        render();
      });
      row.append(b);
    }
    view.append(row);
  }

  function render() {
    shown = true;
    const q = search.value.trim();
    view.innerHTML = '';
    search.classList.remove('no-match');
    back.hidden = !at && !q;
    up.hidden = starting && !at && !q; // aller første gang er det ingen tegning å gå tilbake til
    up.title = tr(at || q ? 'Ett steg tilbake' : 'Tilbake til tegningen');
    steps.hidden = !starting || !!at || !!q;
    title.textContent = q || !at ? 'Hva vil du tegne?' : { Gruppe: 'Velg en gruppe', Tegning: 'Velg en tegning', Utvalg: 'Velg et utvalg', Variant: 'Velg en variant' }[nextKind()];
    path.hidden = !!q || !at; // på hovedsiden står valget mellom bilder og ordsky her
    views.hidden = !!q || !!at;
    for (const b of views.querySelectorAll('[data-view]')) b.setAttribute('aria-pressed', String((b.dataset.view === 'cloud') === cloud));
    showPath();
    if (q) showSearch(q);
    else if (!at && cloud) showCloud();
    else if (!at) showHome();
    else if (at.meta) showVariants();
    else if (all) showAllKids();
    else showKids();
    view.scrollTop = 0;
    view.parentElement.scrollTop = 0;
  }

  back.addEventListener('click', () => go());
  // Ett steg tilbake: fra et søk dit søket startet, ellers ett nivå opp, og fra områdene til tegningen
  up.addEventListener('click', () => {
    const q = cameFrom;
    if (search.value.trim()) go(at, all);
    else if (all) go(at);
    else if (at && fromCloud) go();
    else if (at) {
      go(at.up);
      if (q) {
        search.value = q;
        render();
      }
    } else dialog.close();
  });
  search.addEventListener('input', render);
  views.addEventListener('click', (e) => {
    const b = e.target.closest('[data-view]');
    if (b) setCloud(b.dataset.view === 'cloud');
  });
  document.getElementById('btn-algo-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  // Snarveiene (R, S, 1–3) hører til tegningen og skal ikke virke mens velgeren er åpen
  dialog.addEventListener('keydown', (e) => e.stopPropagation());

  return {
    /** Etter bytte av språk: samme sted i menyen, med ny tekst. */
    relabel() {
      if (!shown) return;
      const tops = [view.scrollTop, view.parentElement.scrollTop];
      render();
      [view.scrollTop, view.parentElement.scrollTop] = tops;
    },
    /** Tegner velgeren på nytt når den er åpen, for eksempel når et bilde er lastet opp. */
    refresh() {
      if (dialog.open) render();
    },
    /** withSearch: rett til søkefeltet. start: første gang programmet brukes. atCurrent: rett til der det valgte ligger. asCloud: hovedsiden som ordsky. */
    open({ withSearch = false, start = false, atCurrent = false, asCloud = null } = {}) {
      starting = start;
      fromCloud = false;
      if (asCloud !== null) {
        cloud = asCloud;
        keepCloud(cloud);
      }
      at = atCurrent ? nodeOf(tree, current(), chosen()) : null;
      if (at && !variantCount(at.meta)) at = at.up; // ingen varianter å vise
      all = false;
      dropped = '';
      cameFrom = '';
      search.value = '';
      render();
      dialog.showModal();
      view.scrollTop = 0;
      if (at) view.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
      // På berøringsskjerm dekker tastaturet bildene, så feltet får fokus bare når søk er valgt
      if (withSearch || (!start && !atCurrent && matchMedia('(pointer: fine)').matches && asCloud === null)) search.focus();
      else title.focus({ preventScroll: true });
    },
  };
}
