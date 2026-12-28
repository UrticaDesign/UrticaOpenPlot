// core/langPick.js
// Språkvalget finnes overalt (Urtica 28. des.): øverst på PC, i linjen under tegningen på mobil og nettbrett, og i hvert vindu.
// Alle er det samme valget: et bytte ett sted sendes som hendelsen «pick-language», og sketch.js bytter språk i hele programmet.

import { LANGS, LANG_NAMES, getLang } from './i18n.js';

const CODES = { nb: 'NO', da: 'DA', en: 'EN', sv: 'SV', de: 'DE' };
const TITLE = 'Språk / Sprog / Language / Språk / Sprache';

function fill(select) {
  select.replaceChildren(...LANGS.map((l) => Object.assign(document.createElement('option'), { value: l, textContent: LANG_NAMES[l] })));
  select.value = getLang();
  select.dataset.langSelect = '';
  select.addEventListener('change', () => window.dispatchEvent(new CustomEvent('pick-language', { detail: select.value })));
}

/** Lite språkvalg: jordklode og språkkode, med nettleserens egen liste over. */
function miniPick() {
  const box = document.createElement('label');
  box.className = 'lang-mini no-i18n';
  box.title = TITLE;
  const code = document.createElement('span');
  code.dataset.langCode = '';
  code.textContent = CODES[getLang()];
  const select = document.createElement('select');
  select.setAttribute('aria-label', TITLE);
  fill(select);
  box.append('🌐', code, select);
  return box;
}

/** Setter språkvalget inn i toppen av alle vinduer under root, ved siden av lukkeknappen. */
export function addLangPicks(root = document) {
  for (const head of root.querySelectorAll('.compare-head, .algo-dialog-head, .check-head')) {
    if (head.querySelector('.lang-mini')) continue;
    const close = [...head.children].filter((e) => e.matches('button')).at(-1);
    if (close) close.before(miniPick());
    else head.append(miniPick());
  }
}

/** Språkvalgene som står fast: øverst og i linjen under tegningen. */
export function bindLangPicks() {
  fill(document.getElementById('lang-select'));
  document.getElementById('phone-lang').append(miniPick());
  addLangPicks();
}

/** Alle språkvalgene viser språket som gjelder. */
export function markLang() {
  for (const s of document.querySelectorAll('[data-lang-select]')) s.value = getLang();
  for (const c of document.querySelectorAll('[data-lang-code]')) c.textContent = CODES[getLang()];
}
