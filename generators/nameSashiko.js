// generators/nameSashiko.js
// Sashiko av et navn: hitomezashi der bokstavene i et ord bestemmer om hver rad begynner med et sting eller et mellomrom.
// Selve reglene står i core/hitomezashi.js.

import { fields, letters, period, roundCorners, stitches, threads, wordBits } from '../core/hitomezashi.js';
import { fillRings } from '../core/fillEngine.js';
import { fillFields } from '../core/naturePattern.js';
import { ownFiller } from '../core/ownFill.js';
import { textPolylines, textWidth } from '../core/strokeFont.js';

const CODES = {
  vowels: 'Vokaler og konsonanter',
  alphabet: 'Annenhver bokstav i alfabetet',
  five: 'Fem sting for hver bokstav (helt eget mønster)',
};
const joined = (p) => p.airPct === 0 && p.colors !== 'two';

export const meta = {
  id: 'nameSashiko',
  name: 'Sashiko av et navn',
  category: 'Kultur og håndverk',
  seedless: true,
  series: () => ['code', Object.keys(CODES)],
  fileVariant: false, // navnet er brukerens eget
  tileMotif: (p) => !!p.showWord, // ordet kan ikke speiles
  tiles: (p) => !p.mirror && !p.showWord && p.code !== 'five' && letters(p.word).length <= 12 && letters(p.wordDown).length <= 12,
  starts: [
    { name: 'Kryss og ruter', params: {} },
    { name: 'Myke bølger', params: { cellMm: 8, roundPct: 100 } },
    { name: 'Som sydd, i to farger', params: { cellMm: 6, airPct: 28, colors: 'two', frame: false } },
    { name: 'Helt eget mønster, med fyll', params: { cellMm: 8, code: 'five', mirror: true, nameFill: 'hand', nameFillSpacingMm: 1.2 } },
  ],
  params: [
    { key: 'word', label: 'Navn eller ord', type: 'text', default: 'Brennesle', noRandom: true, keepOnStart: true, help: 'Hver linje i rutenettet er en rad med annethvert sting. Bokstavene bestemmer etter tur om raden begynner med et sting eller et mellomrom, og så gjentas ordet.' },
    { key: 'wordDown', label: 'Eget ord på langs', type: 'text', default: '', noRandom: true, keepOnStart: true, help: 'For to navn i samme mønster: Det første styrer de vannrette radene, det andre de loddrette. Er feltet tomt, brukes det samme ordet begge veier.' },
    { key: 'code', label: 'Bokstavene leses som', type: 'select', options: Object.keys(CODES), labels: CODES, default: 'vowels', help: 'Med vokaler og konsonanter får navn med samme rytme, som Kari og Nora, samme mønster. Med fem sting for hver bokstav får to ulike navn aldri det samme.' },
    { key: 'cellMm', label: 'Lengde på stingene (mm)', type: 'range', min: 2, max: 20, step: 0.1, default: 6 },
    { key: 'airPct', label: 'Luft mellom stingene (%)', type: 'range', min: 0, max: 60, step: 1, default: 0, help: 'Uten luft møtes stingene, og pennen tegner lange linjer. Med luft ser det ut som sying.' },
    { key: 'roundPct', label: 'Runde hjørner (%)', type: 'range', min: 0, max: 100, step: 1, default: 0, showIf: joined },
    { key: 'mirror', label: 'Likt på begge sider av midten', type: 'checkbox', default: false },
    { key: 'colors', label: 'Tråder', type: 'select', options: ['one', 'two'], labels: { one: 'Én farge', two: 'Én farge på tvers og én på langs' }, default: 'one' },
    { key: 'frame', label: 'Ramme rundt', type: 'checkbox', default: true },
    { key: 'showWord', label: 'Skriv navnet under', type: 'checkbox', default: true },
    { key: 'textMm', label: 'Høyde på navnet (mm)', type: 'range', min: 2, max: 30, step: 0.5, default: 7, showIf: { showWord: true } },
    ...fillFields('nameFill').filter((d) => d.key !== 'partLayers'),
  ],
};

export function generate(ctx) {
  const { boundsMm: b, params: p, tile, rng, noise } = ctx;
  const first = letters(p.word).length ? p.word : 'sashiko';
  const second = letters(p.wordDown).length ? p.wordDown : first;
  const rowBits = wordBits(first, p.code);
  // Ordet leses baklengs på langs, som i UrticaOpenSashiko, så mønsteret ikke bare speiles i diagonalen
  const colBits = wordBits([...letters(second)].reverse().join(''), p.code);

  // Navnet under, krympet hvis det er bredere enn arket
  const label = letters(p.wordDown).length ? `${p.word.trim()} · ${p.wordDown.trim()}` : p.word.trim();
  const wantsText = p.showWord && !tile && label.length > 0;
  let size = wantsText ? Math.min(p.textMm, b.h * 0.2) : 0;
  if (wantsText) size = Math.min(size, (size * b.w) / Math.max(1e-6, textWidth(label, size, { keepCase: true })));
  const below = wantsText ? size * 2 : 0;

  // Bare hele ruter, midt på arket. I en flis må rutene gå opp med hele gjentakelser av ordet.
  let cols = Math.max(2, Math.floor(b.w / p.cellMm + 1e-6));
  let rows = Math.max(2, Math.floor((b.h - below) / p.cellMm + 1e-6));
  let [cw, ch] = [Math.min(p.cellMm, b.w / cols), Math.min(p.cellMm, (b.h - below) / rows)];
  if (tile) {
    const [pc, pr] = [period(colBits), period(rowBits)];
    cols = Math.max(1, Math.round(b.w / p.cellMm / pc)) * pc;
    rows = Math.max(1, Math.round(b.h / p.cellMm / pr)) * pr;
    [cw, ch] = [b.w / cols, b.h / rows];
  } else if (p.mirror) {
    cols -= 1 - (cols % 2);
    rows -= 1 - (rows % 2);
  }
  const x0 = b.x + (b.w - cols * cw) / 2;
  const y0 = b.y + (b.h - below - rows * ch) / 2;
  const at = ([i, j]) => [x0 + i * cw, y0 + j * ch];
  const grid = { cols, rows };
  const st = stitches({ ...grid, rowBits, colBits, mirror: p.mirror && !tile });
  const edge = ([x, y]) => x < x0 + 1e-6 || y < y0 + 1e-6 || x > x0 + cols * cw - 1e-6 || y > y0 + rows * ch - 1e-6;

  const lines = [];
  const across = [];
  const down = [];
  const radius = joined(p) ? (Math.min(cw, ch) / 2) * (p.roundPct / 100) : 0;
  if (joined(p) && !tile) for (const t of threads(grid, st)) lines.push(roundCorners(t.map(at), radius));
  else {
    const air = p.airPct / 200;
    // I en flis hører den venstre og den øverste kanten med; de motsatte er de samme linjene i nabofliser
    const from = tile ? 0 : 1;
    for (let j = from; j < rows; j++) for (let i = 0; i < cols; i++) if (st.across(i, j)) across.push([at([i + air, j]), at([i + 1 - air, j])]);
    for (let i = from; i < cols; i++) for (let j = 0; j < rows; j++) if (st.down(i, j)) down.push([at([i, j + air]), at([i, j + 1 - air])]);
  }
  const two = p.colors === 'two';
  if (!two) lines.push(...across, ...down);
  const frame = p.frame && !tile ? [[at([0, 0]), at([cols, 0]), at([cols, rows]), at([0, rows]), at([0, 0])]] : [];

  const layers = two
    ? [{ layerIndex: 0, name: 'Sting på tvers', polylines: [...across, ...frame] }, { layerIndex: 1, name: 'Sting på langs', polylines: down }]
    : [{ layerIndex: 0, name: 'Sting', polylines: [...lines, ...frame] }];
  const own = ownFiller(ctx);
  if (p.nameFill !== 'none') {
    const layer = layers.length;
    const [spacing, angle] = [p.nameFillSpacingMm, (p.nameFillAngleDeg * Math.PI) / 180];
    const how = { pattern: p.nameFill, spacingMm: spacing, angleDeg: p.nameFillAngleDeg, waveAmpMm: spacing * 0.45, waveLenMm: spacing * 4, dotSizeMm: p.nameFill === 'circles' ? spacing * 0.6 : Math.min(0.5, spacing * 0.35), tileMm: spacing * 5 };
    const polylines = [];
    for (const field of fields(grid, st)) {
      const rings = field.map((r) => roundCorners(r.map(at), radius, edge));
      own.fill({ to: polylines, layer, name: 'Fyll', rings, pattern: p.nameFill, spacing, angle, draw: () => fillRings(rings, how, rng, noise) });
    }
    layers.push({ layerIndex: layer, name: 'Fyll', polylines });
  }
  if (wantsText) layers.push({ layerIndex: layers.length, name: 'Navn', polylines: textPolylines(label, b.x + b.w / 2, y0 + rows * ch + size * 1.75, size, { align: 'center', keepCase: true }) });
  return [...layers, ...own.guides];
}
