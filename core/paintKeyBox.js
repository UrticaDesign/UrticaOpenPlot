// core/paintKeyBox.js
// Boksen «Fargenøkkel og blandingsråd» i panelet: små bilder av hver nøkkel, egne farger, malingene man har,
// listen med tall og blandingsråd, og forklaringen med malernes fargesirkel.

import { KEY_PALETTES, KEY_IDS, MAIN_KEYS, MAX_OWN, canTurn, buildKey, keyColors, parseColors, parseNumbers, formatNumbers, parsePaints, formatPaints, orderBreak, explainKey, wheelSvg } from './paintKeys.js';
import { PIGMENTS } from './paintSegment.js';
import { hexToRgb } from './colorHelp.js';
import { t as tr } from './i18n.js';
import { documentTitle } from './documentTitle.js';

/** Blandingsrådet på valgt språk: «2 deler Ultramarin + 1 del Titanhvit». */
export function translateMix(text) {
  return String(text)
    .split(' + ')
    .map((part) => {
      const m = part.match(/^(\d+) (del|deler) (.+)$/);
      if (!m) return tr(part);
      return `${m[1]} ${tr(m[2])} ${tr(m[3])}`;
    })
    .join(' + ');
}

/** Forklaringen på valgt språk, med navnene på kulørene til slutt. */
function whyText(items, params) {
  const { text, names } = explainKey(items, params);
  return [...text.map((s) => tr(s)), names.length ? `${tr('Farger på sirkelen:')} ${names.map((n) => tr(n)).join(', ')}.` : ''].filter(Boolean).join(' ');
}

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
const button = (text, onClick, cls) => {
  const b = el('button', cls, text);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
};
const colorInput = (value, title, onChange) => {
  const i = el('input', 'swatch-input');
  i.type = 'color';
  i.value = value;
  i.title = title;
  i.setAttribute('aria-label', title);
  i.addEventListener('change', () => onChange(i.value.toLowerCase()));
  return i;
};

/** Maler flatene i lav oppløsning med fargene i nøkkelen. */
function paintCanvas(canvas, preview, colors) {
  const { w, h, cells, paper } = preview;
  canvas.width = w;
  canvas.height = h;
  const rgb = colors.map((c, i) => (paper && i === 0 ? [255, 255, 255] : hexToRgb(c.hex)));
  const img = new ImageData(w, h);
  for (let i = 0; i < cells.length; i++) {
    const c = rgb[cells[i]] || [255, 255, 255];
    img.data[i * 4] = c[0]; img.data[i * 4 + 1] = c[1]; img.data[i * 4 + 2] = c[2]; img.data[i * 4 + 3] = 255;
  }
  canvas.getContext('2d').putImageData(img, 0, 0);
}

// Hva som er åpnet i boksen, så det står likt når den tegnes på nytt
const open = { more: false, paints: false, why: false };
const foldable = (key, title, ...content) => {
  const d = el('details', 'explain');
  d.open = open[key];
  d.append(el('summary', '', title), ...content);
  // toggle kommer også når boksen bygges; da er verdien den samme
  d.addEventListener('toggle', () => { if (d.isConnected) open[key] = d.open; });
  return d;
};

/**
 * @param {object} o
 * @param {{w,h,cells,base,paper}|null} o.preview  null: nøkkelen vises, men kan ikke endres her
 * @param {{n,hex,mix,far?}[]} o.items  nøkkelen fra tegningen, brukt når preview mangler
 * @param {object} o.params  innstillingene til tegningen
 * @param {(change: object) => void} o.onChange
 * @param {(items: object[], info: object|null) => void} o.onDownload
 */
export function renderPaintKey(box, { preview, items, params, onChange, onDownload }) {
  const focus = box.contains(document.activeElement) ? document.activeElement.dataset.keep : '';
  const parts = [el('div', 'param-heading', 'Fargenøkkel og blandingsråd')];
  const id = KEY_PALETTES[params.keyPalette] ? params.keyPalette : 'photo';
  if (preview) {
    items = buildKey(preview.base, params);
    const big = el('canvas', 'key-preview');
    big.setAttribute('role', 'img');
    big.setAttribute('aria-label', tr('Slik blir bildet med fargene i nøkkelen'));
    paintCanvas(big, preview, items);
    const card = (k) => {
      const b = button('', () => onChange({ keyPalette: k, keyNumbers: '' }), 'key-card');
      b.dataset.keep = k;
      b.setAttribute('aria-pressed', String(k === id));
      const c = el('canvas');
      paintCanvas(c, preview, keyColors(preview.base, { ...params, keyPalette: k, keyNumbers: '' }));
      b.append(c, el('span', '', KEY_PALETTES[k].label));
      return b;
    };
    const grid = (ids) => {
      const g = el('div', 'key-cards');
      g.append(...ids.map(card));
      return g;
    };
    const rest = KEY_IDS.filter((k) => !MAIN_KEYS.includes(k));
    if (rest.includes(id)) open.more = true;
    parts.push(big, grid(MAIN_KEYS), foldable('more', 'Flere fargenøkler', grid(rest)));

    if (canTurn(id)) {
      const row = el('label', 'key-turn');
      const r = el('input');
      r.type = 'range';
      r.min = -180; r.max = 180; r.step = 5;
      r.value = Number(params.keyTurnDeg) || 0;
      r.dataset.keep = 'turn';
      const out = el('output', 'no-i18n', `${r.value}°`);
      // Mens man drar, males bare forhåndsvisningen; tegningen følger når man slipper
      r.addEventListener('input', () => {
        out.textContent = `${r.value}°`;
        paintCanvas(big, preview, keyColors(preview.base, { ...params, keyTurnDeg: +r.value }));
      });
      r.addEventListener('change', () => onChange({ keyTurnDeg: +r.value }));
      row.append(el('span', '', 'Drei fargene rundt sirkelen'), out, r);
      parts.push(row);
    }
    if (id === 'own') {
      const colors = parseColors(params.keyColors);
      const save = (list) => onChange({ keyPalette: 'own', keyColors: list.join(',') });
      const row = el('div', 'key-own');
      colors.forEach((c, i) => {
        const cell = el('span', 'key-own-cell');
        cell.append(colorInput(c, tr('Velg farge'), (v) => save(colors.map((x, j) => (j === i ? v : x)))));
        if (colors.length > 1) {
          const x = button('✕', () => save(colors.filter((_, j) => j !== i)), 'link');
          x.title = 'Ta bort fargen';
          cell.append(x);
        }
        row.append(cell);
      });
      if (colors.length < MAX_OWN) row.append(button('＋ Farge', () => save([...colors, '#5f7f4f'])));
      parts.push(row, el('p', 'hint', 'Velg fargene du vil bruke. Programmet lager lysere og mørkere utgaver av dem, så motivet kan leses.'));
    }
  }

  const own = parseNumbers(params.keyNumbers);
  const ul = el('ul');
  for (const it of items) {
    const li = el('li');
    if (preview) {
      li.append(colorInput(it.hex, `${tr('Velg farge')} ${it.n}`, (v) => onChange({ keyNumbers: formatNumbers(new Map(own).set(it.n, v)) })));
    } else {
      const sw = el('i', 'swatch');
      sw.style.background = it.hex;
      li.append(sw);
    }
    li.append(el('b', 'no-i18n', ` ${it.n} `), el('span', 'no-i18n', translateMix(it.mix)));
    if (preview && it.own) {
      const back = button('↺', () => {
        const next = new Map(own);
        next.delete(it.n);
        onChange({ keyNumbers: formatNumbers(next) });
      }, 'link');
      back.title = 'Tilbake til fargen fra nøkkelen';
      li.append(back);
    }
    ul.append(li);
  }
  parts.push(ul);

  if (preview) {
    parts.push(el('p', 'hint', 'Trykk på en farge i listen for å velge din egen.'));
    const wrong = orderBreak(items);
    if (wrong) parts.push(el('p', 'hint key-note', `Tall ${wrong[1]} er lysere enn tall ${wrong[0]}. Da kan motivet bli vanskeligere å kjenne igjen.`));
    const far = items.filter((it) => it.far).map((it) => it.n);
    if (far.length) parts.push(el('p', 'hint key-note no-i18n', `${tr('Kan ikke blandes helt likt av malingene:')} ${far.join(', ')}`));

    // Fargesirkelen
    const wheel = wheelSvg(items);
    const pic = el('div', 'key-wheel');
    const doc = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${wheel.width} ${wheel.height}" role="img">${wheel.svg}</svg>`, 'image/svg+xml');
    pic.append(document.importNode(doc.documentElement, true));
    pic.firstChild.setAttribute('aria-label', tr('Fargesirkel med tallene i nøkkelen'));
    parts.push(foldable('why', 'Hvorfor passer fargene sammen?', pic, el('p', 'no-i18n', whyText(items, params)), el('p', '', 'Dette er malernes fargesirkel, der rødt står mot grønt, gult mot fiolett og blått mot oransje. Lyse farger står ytterst og mørke innerst. Hvitt, grått og sort står under.')));

    // Malingene
    const have = parsePaints(params.keyPaints);
    const savePaints = (p) => onChange({ keyPaints: formatPaints(p) });
    const list = el('div', 'key-paints');
    PIGMENTS.forEach(([name, hex], i) => {
      const l = el('label', 'checkbox');
      const c = el('input');
      c.type = 'checkbox';
      c.checked = have.std.has(i);
      c.dataset.keep = `paint${i}`;
      c.addEventListener('change', () => {
        const std = new Set(have.std);
        if (c.checked) std.add(i);
        else std.delete(i);
        // Minst én maling må være igjen
        if (!std.size && !have.extra.length) c.checked = true;
        else savePaints({ std, extra: have.extra });
      });
      const sw = el('i', 'swatch');
      sw.style.background = hex;
      l.append(c, sw, el('span', '', name));
      list.append(l);
    });
    const extra = el('div', 'key-own');
    have.extra.forEach((c, i) => {
      const cell = el('span', 'key-own-cell');
      const x = button('✕', () => savePaints({ std: have.std, extra: have.extra.filter((_, j) => j !== i) }), 'link');
      x.title = 'Ta bort malingen';
      cell.append(el('b', 'no-i18n', String(i + 1)), colorInput(c, `${tr('Egen maling')} ${i + 1}`, (v) => savePaints({ std: have.std, extra: have.extra.map((q, j) => (j === i ? v : q)) })), x);
      extra.append(cell);
    });
    if (have.extra.length < 24) extra.append(button('＋ Egen maling', () => savePaints({ std: have.std, extra: [...have.extra, '#3f8f8a'] })));
    parts.push(foldable('paints', 'Malingene mine', el('p', 'hint', 'Kryss av for malingene du har. Blandingsrådene bruker bare dem, og nøkkelen «Malingene mine» viser hva de kan bli til.'), list, extra));
  }

  const note = el('p', 'hint', 'Blandingsrådene bygger på en enkel modell og vanlige kunstnerfarger. Bland litt, prøv på et restpapir og juster.');
  const about = el('details', 'explain');
  about.append(el('summary', '', 'Forklaring'), note);
  const info = preview ? { label: KEY_PALETTES[id].label, why: whyText(items, params) } : null;
  parts.push(about, button('Last ned fargenøkkel (SVG til utskrift)', () => onDownload(items, info)));
  box.replaceChildren(...parts);
  if (focus) box.querySelector(`[data-keep="${focus}"]`)?.focus({ preventScroll: true });
}

/** Fargenøkkelen som et ark til utskrift: prøver, blandingsråd, og fargesirkelen med forklaring. */
export function paintKeySheet(items, info) {
  const rowH = 16, w = 190, top = 20;
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const rows = items
    .map((it, i) => {
      const y = top + 14 + i * rowH;
      return `<circle cx="18" cy="${y}" r="6" fill="${it.hex}" stroke="#333" stroke-width="0.3"/><text x="18" y="${y + 1.6}" font-size="5" text-anchor="middle" font-family="sans-serif" fill="#000" stroke="#fff" stroke-width="0.6" paint-order="stroke">${it.n}</text><text x="30" y="${y + 1.8}" font-size="4.2" font-family="sans-serif">${esc(translateMix(it.mix))}</text>`;
    })
    .join('');
  let h = top + 20 + items.length * rowH;
  let wheel = '';
  if (info) {
    const pic = wheelSvg(items);
    const lines = [];
    for (const word of info.why.split(' ')) {
      if (lines.length && (lines[lines.length - 1] + ' ' + word).length <= 48) lines[lines.length - 1] += ' ' + word;
      else lines.push(word);
    }
    const text = lines.map((l, i) => `<text x="92" y="${h + 8 + i * 5.6}" font-size="4" font-family="sans-serif">${esc(l)}</text>`).join('');
    wheel = `<svg x="12" y="${h}" width="72" height="${(72 * pic.height) / pic.width}" viewBox="0 0 ${pic.width} ${pic.height}">${pic.svg}</svg>${text}`;
    h += Math.max((72 * pic.height) / pic.width, lines.length * 5.6 + 8) + 10;
  }
  const title = info ? `${tr('Fargenøkkel')}: ${tr(info.label)}` : tr('Fargenøkkel');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h.toFixed(1)}mm" viewBox="0 0 ${w} ${h.toFixed(1)}"><title>${esc(documentTitle(title))}</title><rect width="${w}" height="${h.toFixed(1)}" fill="#fff"/><text x="12" y="${top}" font-size="7" font-family="sans-serif" font-weight="bold">${esc(title)}</text>${rows}${wheel}</svg>`;
}
