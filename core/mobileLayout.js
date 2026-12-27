// core/mobileLayout.js
// Visningen på mobil og nettbrett (Urtica 27. des.): én topplinje, en fri tegning og faner som viser én del av
// innstillingene om gangen. Klassene compact, stacked, side og tablet settes på <body> av skriptet i index.html.
// Knapper flyttes, de lages ikke på nytt, så alt virker likt på alle skjermer og ingenting forsvinner.

/** Hvilken fane hver del av panelet hører til. Deler som ikke står her, vises alltid. */
export const PANEL_TABS = {
  pick: ['algo-pick'],
  adjust: ['map-section', 'image-section', 'design-section', 'theme-algo'],
  form: ['theme-lines', 'theme-frame'],
  paper: ['theme-paper'],
  more: ['phone-more', 'theme-plot', 'theme-save', 'theme-help', 'guide-section'],
};

/** Det som flyttes på mobil: [element, ny plass]. */
const MOVES = [
  ['.stats', 'phone-more'],
  ['.lang-pick', 'phone-more'],
  ['#btn-reset-all', 'phone-more'],
  ['#btn-install-top', 'phone-more'],
  ['#btn-zoom-out', 'phone-zoom'],
  ['#zoom-level', 'phone-zoom'],
  ['#btn-zoom-in', 'phone-zoom'],
];
/** Korte navn på knappene i topplinjen på mobil. */
const SHORT = { 'btn-undo': '↶', 'btn-export-more': '⬇ Last ned' };

export function setupMobileLayout() {
  const $ = (id) => document.getElementById(id);
  const body = document.body;
  const tabs = $('panel-tabs');
  const stage = $('stage');
  const panel = $('panel');
  const tools = $('stage-tools');
  const compact = () => body.classList.contains('compact');

  for (const [tab, ids] of Object.entries(PANEL_TABS)) for (const id of ids) $(id).dataset.tab = tab;

  function openSheet(name) {
    body.classList.toggle('sheet-tools', name === 'tools');
    body.classList.toggle('sheet-layers', name === 'layers');
    $('btn-phone-tools').setAttribute('aria-expanded', String(name === 'tools'));
    $('btn-phone-layers').setAttribute('aria-expanded', String(name === 'layers'));
  }

  function setTab(tab) {
    body.dataset.ptab = tab;
    for (const b of tabs.children) b.setAttribute('aria-current', String(b.dataset.go === tab));
    openSheet(null);
    if (!compact()) return;
    if (body.classList.contains('side')) panel.scrollTop = 0;
    else {
      // Er toppen rullet bort, begynner den nye fanen rett under tegningen
      const top = $('topbar').offsetHeight;
      if (window.scrollY > top) window.scrollTo(0, top);
    }
  }

  // ---- flytting av knapper
  const parked = new Map();
  const names = new Map();
  let on = false;
  function apply() {
    if (compact()) (body.classList.contains('side') ? panel.prepend(tabs) : stage.append(tabs));
    if (compact() !== on) {
      on = compact();
      openSheet(null);
      if (on) {
        for (const [sel, to] of MOVES) {
          const el = document.querySelector(sel);
          const mark = document.createComment(sel);
          el.replaceWith(mark);
          parked.set(el, mark);
          $(to).append(el);
        }
        for (const [id, text] of Object.entries(SHORT)) {
          names.set(id, $(id).textContent);
          $(id).textContent = text;
        }
      } else {
        for (const [el, mark] of parked) mark.replaceWith(el);
        parked.clear();
        for (const [id, text] of names) $(id).textContent = text;
        names.clear();
      }
    }
    window.dispatchEvent(new Event('resize'));
  }
  window.addEventListener('layoutmode', apply);

  // ---- faner og ark
  tabs.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (!b) return;
    const search = $('settings-search');
    if (search.value) {
      search.value = '';
      search.dispatchEvent(new Event('input', { bubbles: true }));
    }
    setTab(b.dataset.go);
  });
  $('btn-phone-tools').addEventListener('click', () => openSheet(body.classList.contains('sheet-tools') ? null : 'tools'));
  $('btn-phone-layers').addEventListener('click', () => openSheet(body.classList.contains('sheet-layers') ? null : 'layers'));
  $('btn-phone-done').addEventListener('click', () => tools.querySelector('.line-done').click());
  // Et valgt verktøy lukker arket, så tegningen og verktøyets egne felt synes
  tools.addEventListener('click', (e) => {
    if (e.target.closest('button')) openSheet(null);
  });
  panel.addEventListener('pointerdown', () => openSheet(null));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') openSheet(null);
  });

  // Tegneflaten endrer høyde når et verktøy viser egne felt; p5 lytter på resize
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(() => compact() && window.dispatchEvent(new Event('resize'))).observe($('canvas-holder'));
  }

  setTab('pick');
  apply();

  return {
    setTab: (tab) => compact() && setTab(tab),
    /** Viser fanen et felt eller en seksjon står i, før siden ruller dit. */
    reveal: (el) => {
      const tab = el?.closest('[data-tab]')?.dataset.tab;
      if (compact() && tab && tab !== body.dataset.ptab) setTab(tab);
    },
    /** Antall lag på knappen. Uten flere lag er det ingenting å vise. */
    setLayerCount: (n) => {
      const b = $('btn-phone-layers');
      b.hidden = n < 2;
      b.textContent = `Lag (${n})`;
      if (n < 2 && body.classList.contains('sheet-layers')) openSheet(null);
    },
  };
}
