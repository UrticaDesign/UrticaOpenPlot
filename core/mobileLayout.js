// core/mobileLayout.js
// Visningen på mobil og nettbrett (Urtica 27. des.): én topplinje og en fri tegning. Alle innstillingene
// ligger under hverandre i panelet, som på PC (Urtica: «en grunnleggende standard»), og fanene er snarveier som
// hopper til riktig del og viser hvor i panelet man er. Klassene compact, stacked, side og tablet settes på <body> av skriptet i index.html.
// Knapper flyttes, de lages ikke på nytt, så alt virker likt på alle skjermer og ingenting forsvinner.

/** Hvilken snarvei hver del av panelet hører til, i samme rekkefølge som i panelet. */
export const PANEL_TABS = {
  pick: ['algo-pick'],
  adjust: ['map-section', 'image-section', 'design-section', 'theme-algo'],
  paper: ['theme-paper'],
  form: ['theme-lines', 'theme-hand', 'theme-frame'],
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
  // Språk, nullstilling og tall om plottet står på PC i toppfeltet; her samles de der «Mer» begynner
  $('theme-plot').before($('phone-more'));

  function openSheet(name) {
    body.classList.toggle('sheet-tools', name === 'tools');
    body.classList.toggle('sheet-layers', name === 'layers');
    $('btn-phone-tools').setAttribute('aria-expanded', String(name === 'tools'));
    $('btn-phone-layers').setAttribute('aria-expanded', String(name === 'layers'));
  }

  // ---- snarveiene
  const side = () => body.classList.contains('side');
  /** Første synlige del som hører til snarveien. */
  const partOf = (tab) => PANEL_TABS[tab].map($).find((el) => el.getClientRects().length);
  function mark(tab) {
    for (const b of tabs.children) b.setAttribute('aria-current', String(b.dataset.go === tab));
  }
  let jumping = 0;
  function goTo(tab) {
    openSheet(null);
    const el = partOf(tab);
    if (!el) return;
    mark(tab);
    // Merket skal ikke vandre gjennom delene på veien dit
    clearTimeout(jumping);
    jumping = setTimeout(() => { jumping = 0; }, 900);
    el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }
  /** Merker snarveien til delen som står øverst i panelet nå. */
  function follow() {
    if (!compact() || jumping) return;
    const line = tabs.getBoundingClientRect().bottom + 60;
    const all = Object.keys(PANEL_TABS);
    const box = side() ? panel : document.scrollingElement;
    // Helt nederst er siste del nådd, selv om den er for kort til å komme øverst
    if (box.scrollTop > 0 && box.scrollTop + box.clientHeight >= box.scrollHeight - 4) return mark(all.at(-1));
    mark(all.findLast((tab) => partOf(tab)?.getBoundingClientRect().top <= line) || all[0]);
  }
  let waiting = 0;
  const onScroll = () => { waiting ||= requestAnimationFrame(() => { waiting = 0; follow(); }); };
  window.addEventListener('scroll', onScroll, { passive: true });
  panel.addEventListener('scroll', onScroll, { passive: true });

  // ---- flytting av knapper
  const parked = new Map();
  const names = new Map();
  let on = false;
  function apply() {
    if (compact()) (side() ? panel.prepend(tabs) : stage.append(tabs));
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
    follow();
  }
  window.addEventListener('layoutmode', apply);

  // ---- trykk på snarveier og ark
  tabs.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (!b) return;
    const search = $('settings-search');
    if (search.value) {
      search.value = '';
      search.dispatchEvent(new Event('input', { bubbles: true }));
    }
    goTo(b.dataset.go);
  });
  // Søkefeltet flyttes øverst, så treffene synes under det mens tastaturet er oppe
  $('settings-search').addEventListener('focus', () => compact() && $('theme-algo').scrollIntoView({ block: 'start' }));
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

  mark('pick');
  apply();

  return {
    /** Etter valg av tegning på mobil: videre til innstillingene. Nettbrett har plass til å vise begge deler. */
    nextStep: () => compact() && !body.classList.contains('tablet') && goTo('adjust'),
    /** Antall lag på knappen. Uten flere lag er det ingenting å vise. */
    setLayerCount: (n) => {
      const b = $('btn-phone-layers');
      b.hidden = n < 2;
      b.textContent = `Lag (${n})`;
      if (n < 2 && body.classList.contains('sheet-layers')) openSheet(null);
    },
  };
}
