// core/algoPicker.js
// Velgeren for algoritmer i fire lag: område → gruppe → tegning → variant (core/variants.js). Hvert lag viser bare noen få valg.
// Selve valget går fortsatt gjennom #generator-select (skjult), så resten av programmet er uendret.
// Områder og grupper står i generators/catalog.js. Nye algoritmer dukker opp av seg selv.

import { variantLists, variantCount } from './variants.js';
import { VARIANT_THUMBS } from './variantThumbs.js';
import { THEMES, THEME_INFO, GROUPS, DESCRIPTIONS, groupOf } from '../generators/catalog.js';

/** Små bokstaver uten aksenter, så «Moire» finner «Moiré» og «a» finner «å». */
export const fold = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/ß/g, 'ss');

/** Områder med grupper og algoritmer i fast rekkefølge: [{ name, count, groups: [{ name, items: [meta] }] }]. */
export function buildAreas(metas) {
  const order = new Map(GROUPS.flatMap(([, ids]) => ids).map((id, i) => [id, i]));
  const byGroup = new Map();
  for (const m of [...metas].sort((a, b) => (order.get(a.id) ?? 1e4) - (order.get(b.id) ?? 1e4))) {
    const g = groupOf(m);
    if (!byGroup.has(g)) byGroup.set(g, []);
    byGroup.get(g).push(m);
  }
  const areas = THEMES.map(([name, groups]) => ({ name, groups: groups.filter((g) => byGroup.has(g)).map((g) => ({ name: g, items: byGroup.get(g) })) }));
  // En gruppe som er glemt i THEMES, skal likevel kunne nås
  const placed = new Set(THEMES.flatMap(([, g]) => g));
  const rest = [...byGroup].filter(([g]) => !placed.has(g)).map(([name, items]) => ({ name, items }));
  if (rest.length) areas.push({ name: 'Annet', groups: rest });
  return areas.filter((a) => a.groups.length).map((a) => ({ ...a, count: a.groups.reduce((n, g) => n + g.items.length, 0) }));
}

/** Hvor en algoritme ligger: [område, gruppenavn], eller null. */
export function placeOf(areas, id) {
  for (const a of areas) for (const g of a.groups) if (g.items.some((m) => m.id === id)) return [a, g.name];
  return null;
}

/** Alt søket leter i for én algoritme, på norsk og på valgt språk. */
export function searchText(meta, tr) {
  const texts = [meta.name, DESCRIPTIONS[meta.id] || '', groupOf(meta)];
  return fold([...texts, ...texts.map(tr), meta.id].join(' '));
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
 * Variantene (nivå fire) som passer til søket: [{ meta, v }]. Minst ett av ordene må stå i navnet på varianten,
 * de andre kan stå i navnet på tegningen («skjelett due»).
 */
export function searchVariants(metas, query, tr) {
  const words = fold(query).split(/\s+/).filter((w) => w.length > 1);
  if (!words.length) return [];
  const hits = [];
  for (const meta of metas) {
    const own = fold(`${meta.name} ${tr(meta.name)}`);
    for (const { items } of variantLists(meta))
      for (const v of items) {
        const name = fold(`${v.name} ${tr(v.name)}`);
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

const ALL = '*'; // alle gruppene i et område under hverandre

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
 * choose(id, variant) bytter algoritme, og variant er valget i nivå fire eller undefined. chosen() gir id-en til varianten som gjelder nå.
 */
export function createAlgoPicker({ metas, tr, current, favorites, recent, toggleFavorite, choose, chosen = () => '', findNamed = () => new Set(), image = () => null, pickImage = null }) {
  const dialog = document.getElementById('algo-dialog');
  const title = document.getElementById('algo-dialog-title');
  const back = document.getElementById('btn-algo-back');
  const up = document.getElementById('btn-algo-up');
  const search = document.getElementById('generator-search');
  const view = document.getElementById('algo-view');
  const areas = buildAreas(metas);
  const byId = new Map(metas.map((m) => [m.id, m]));
  let area = null; // valgt område, eller null for oversikten
  let group = ''; // valgt gruppe i området, ALL for alle, eller '' når gruppen ikke er valgt ennå
  const steps = document.getElementById('algo-steps');
  const path = document.getElementById('algo-path');
  let drawing = null; // valgt tegning når den har varianter, ellers null
  let cameFrom = ''; // søket tegningen ble funnet med, så «Tilbake» går dit
  let starting = false; // åpnet av seg selv første gang: viser de tre stegene

  function card(meta, showGroup, note = '') {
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
      go(...placeOf(areas, meta.id), meta);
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
    const [name, more] = splitName(tr(v.name));
    b.append(variantThumb(meta.id, v.id), el('strong', '', name));
    if (more) b.append(el('small', '', more));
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

  function section(name, list, showGroup = false, noI18n = '') {
    const s = el('section', 'algo-section');
    const grid = el('div', 'algo-grid');
    grid.append(...list.map((m) => card(m, showGroup)));
    s.append(el('h3', noI18n, name), grid);
    return s;
  }

  /** En flis med tre små bilder, navn og en kort linje. Brukes for både områder og grupper. */
  function tile({ name, info, samples, items, noI18n = '' }, open) {
    const b = el('button', 'area-tile');
    b.type = 'button';
    if (items.some((m) => m.id === current())) b.classList.add('current');
    const pics = el('span', 'area-pics');
    pics.append(...samples.slice(0, 3).map((m) => algoThumb(m.id)));
    b.append(pics, el('strong', noI18n, name), el('small', noI18n, info));
    b.addEventListener('click', open);
    return b;
  }

  function areaTile(a) {
    const items = a.groups.flatMap((g) => g.items);
    // Ett bilde fra hver av de første gruppene, fylt opp fra den første hvis området har få grupper
    const samples = [...new Set([...a.groups.map((g) => g.items[0]), ...a.groups[0].items])];
    const b = tile({ name: a.name, info: THEME_INFO[a.name] || '', samples, items }, () => go(a));
    b.dataset.area = a.name;
    return b;
  }

  function groupTile(g) {
    const info = g.items.map((m) => splitName(tr(m.name))[0]).join(', ');
    const b = tile({ name: groupLabel(g.name, tr), info, samples: g.items, items: g.items, noI18n: 'no-i18n' }, () => go(area, g.name));
    b.dataset.group = g.name;
    return b;
  }

  /** Bytter lag: ingen argumenter er områdene, ett er gruppene, to er tegningene i en gruppe, tre er variantene av en tegning. */
  function go(a = null, g = '', d = null) {
    area = a;
    group = g;
    drawing = d;
    cameFrom = '';
    search.value = '';
    render();
    title.focus({ preventScroll: true });
  }

  /** Raden som viser de fire lagene: det som er valgt (kan byttes), der du er nå, og det som gjenstår. */
  function showPath() {
    const level = !area ? 0 : !group ? 1 : !drawing ? 2 : 3;
    const chosen = [area && tr(area.name), group === ALL ? tr('Alle') : group && groupLabel(group, tr), drawing && splitName(tr(drawing.name))[0]];
    const back = [() => go(), () => go(area), () => go(area, group)];
    path.replaceChildren(
      ...['Område', 'Gruppe', 'Tegning', 'Variant'].map((name, i) => {
        const li = el('li');
        const step = el(i < level ? 'button' : 'span', 'algo-step');
        step.append(el('small', '', name));
        if (i < level) {
          step.type = 'button';
          step.dataset.level = i;
          step.append(el('strong', 'no-i18n', chosen[i]), el('em', '', 'Bytt'));
          step.addEventListener('click', back[i]);
        } else if (i === level) {
          step.classList.add('now');
          step.setAttribute('aria-current', 'step');
          step.append(el('strong', '', 'Velg her'));
        }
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
    grid.append(...now.ranked.filter((r) => byId.has(r.id)).map((r) => card(byId.get(r.id), false, tr(r.why))));
    box.append(head, grid);
    view.append(box);
  }

  function showHome() {
    showImage();
    const tiles = el('div', 'area-grid');
    tiles.append(...areas.map(areaTile));
    view.append(tiles);
    const known = (ids) => ids.map((id) => byId.get(id)).filter(Boolean);
    const favs = known(favorites());
    const last = known(recent());
    if (favs.length) view.append(section('★ Favoritter', favs));
    if (last.length) view.append(section('Sist brukt', last));
  }

  function showGroups() {
    const tiles = el('div', 'area-grid');
    tiles.append(...area.groups.map(groupTile));
    view.append(tiles);
    if (area.groups.length < 2) return;
    const all = el('button', 'algo-all', 'Vis alle i området');
    all.type = 'button';
    all.addEventListener('click', () => go(area, ALL));
    view.append(all);
  }

  function showDrawings() {
    for (const g of area.groups) if (group === ALL || g.name === group) view.append(section(groupLabel(g.name, tr), g.items, false, 'no-i18n'));
  }

  function showVariants() {
    const as = el('button', 'algo-all', 'Åpne uten å velge');
    as.type = 'button';
    as.title = tr('Åpner tegningen med innstillingene den hadde sist');
    as.addEventListener('click', () => done(drawing));
    view.append(...variantLists(drawing).map((l) => variantSection(l.label, l.items.map((v) => variantCard(drawing, v)))), as);
  }

  function showSearch(q) {
    const hits = searchAlgos(metas, q, tr, findNamed(q));
    const variants = searchVariants(metas, q, tr);
    search.classList.toggle('no-match', !hits.length && !variants.length);
    if (hits.length) view.append(section('Treff', hits, true));
    if (variants.length) view.append(variantSection('Varianter', variants.map(({ meta, v }) => variantCard(meta, v, true))));
    if (!hits.length && !variants.length) view.append(el('p', 'muted', 'Ingen treff. Prøv et kortere ord, eller velg et område.'));
  }

  function render() {
    const q = search.value.trim();
    view.innerHTML = '';
    search.classList.remove('no-match');
    back.hidden = !area && !q;
    up.hidden = starting && !area && !q; // aller første gang er det ingen tegning å gå tilbake til
    up.title = tr(area || q ? 'Ett steg tilbake' : 'Tilbake til tegningen');
    steps.hidden = !starting || !!area || !!q;
    title.textContent = q || !area ? 'Hva vil du tegne?' : drawing ? 'Velg en variant' : group ? 'Velg en tegning' : 'Velg en gruppe';
    path.hidden = !!q || !steps.hidden;
    showPath();
    if (q) showSearch(q);
    else if (drawing) showVariants();
    else if (area && group) showDrawings();
    else if (area) showGroups();
    else showHome();
    view.scrollTop = 0;
    view.parentElement.scrollTop = 0;
  }

  back.addEventListener('click', () => go());
  // Ett steg tilbake: fra et søk dit søket startet, ellers ett lag opp, og fra områdene til tegningen
  up.addEventListener('click', () => {
    const q = cameFrom;
    if (search.value.trim()) go(area, group, drawing);
    else if (drawing) {
      go(area, group);
      if (q) {
        search.value = q;
        render();
      }
    } else if (group) go(area);
    else if (area) go();
    else dialog.close();
  });
  search.addEventListener('input', render);
  document.getElementById('btn-algo-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  // Snarveiene (R, S, 1–3) hører til tegningen og skal ikke virke mens velgeren er åpen
  dialog.addEventListener('keydown', (e) => e.stopPropagation());

  return {
    /** Tegner velgeren på nytt når den er åpen, for eksempel når et bilde er lastet opp. */
    refresh() {
      if (dialog.open) render();
    },
    /** withSearch: rett til søkefeltet. start: første gang programmet brukes. atCurrent: rett til variantene av den valgte tegningen, eller gruppen den ligger i. */
    open({ withSearch = false, start = false, atCurrent = false } = {}) {
      starting = start;
      [area, group] = (atCurrent && placeOf(areas, current())) || [null, ''];
      const now = byId.get(current());
      drawing = atCurrent && now && variantCount(now) ? now : null;
      cameFrom = '';
      search.value = '';
      render();
      dialog.showModal();
      view.scrollTop = 0;
      if (drawing) view.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
      // På berøringsskjerm dekker tastaturet bildene, så feltet får fokus bare når søk er valgt
      if (withSearch || (!start && !atCurrent && matchMedia('(pointer: fine)').matches)) search.focus();
      else title.focus({ preventScroll: true });
    },
  };
}
