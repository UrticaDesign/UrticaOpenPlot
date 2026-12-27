// core/printColors.js
// Trykkfarger for fotoverktøy: bildet deles i cyan, magenta, gul og sort, og hver farge tegnes med sin egen penn på
// sitt eget lag. Fargene blandes for øyet der linjene krysser hverandre, som i en avis. Et verktøy trenger bare å tegne
// én farge om gangen: det får en bildeleser som viser hvor mye av den fargen det skal være. DOM-fri.

// Sort er #111111: #000000 betyr «ikke valgt», og ville fått fargen til penn nummer to eller fire
export const INK = { c: '#00a3e0', m: '#e6007e', y: '#f2c500', k: '#111111' };
export const INK_NAMES = { c: 'Cyan', m: 'Magenta', y: 'Gul', k: 'Sort' };
/** Klassiske trykkvinkler, regnet fra den sorte (C 15°, M 75°, Y 0°, K 45°). */
const CLASSIC = { c: -30, m: 30, y: -45, k: 0 };

const colored = { colorMode: '!mono' };
/** Feltene brukeren ser. angles: verktøyet har linjer som kan dreies. */
export const printParams = ({ angles = true } = {}) => [
  { key: 'colorMode', label: 'Farger', type: 'select', options: ['mono', 'cmyk', 'cmy', 'k-plus-one'], labels: { mono: 'Én penn (gråtoner)', cmyk: 'CMYK: fire penner (cyan, magenta, gul, sort)', cmy: 'CMY: tre penner (uten sort)', 'k-plus-one': 'Sort + én farge' }, default: 'mono' },
  { key: 'spotChannel', label: 'Fargen ved siden av sort', type: 'select', options: ['c', 'm', 'y'], labels: { c: 'Cyan (blå)', m: 'Magenta (rød)', y: 'Gul' }, default: 'm', showIf: { colorMode: 'k-plus-one' } },
  ...(angles ? [{ key: 'inkAngles', label: 'Retningen til fargene', type: 'select', options: ['classic', 'spread', 'same'], labels: { classic: 'Som i trykk, hver farge sin vinkel', spread: 'Jevnt spredt', same: 'Samme retning (fargene ligger oppå hverandre)' }, default: 'classic', showIf: colored }] : []),
  { key: 'blackStrength', label: 'Sort: styrke', type: 'range', min: 0, max: 1.5, step: 0.01, default: 1, showIf: { colorMode: ['cmyk', 'k-plus-one'] } },
  { key: 'colorStrength', label: 'Farger: styrke', type: 'range', min: 0, max: 1.5, step: 0.01, default: 1, showIf: colored },
  { key: 'channelOffsetMm', label: 'Forskyv fargene litt (mm, «feilregistrering»)', type: 'range', min: 0, max: 3, step: 0.05, default: 0, showIf: colored },
];

/** Bildeleseren sett gjennom én farge: mørkheten er mengden av denne fargen. */
function inkSampler(img, ch, mode, strength, ox, oy) {
  // Uten sort penn tar hver av de tre fargene også sin del av det mørke
  const source = mode === 'cmy' ? { c: 'r', m: 'g', y: 'b' }[ch] : ch;
  const dark = (x, y) => Math.max(0, Math.min(1, (1 - img.sampleChannel(x - ox, y - oy, source)) * strength));
  return {
    ...img,
    sampleDarkness: dark,
    sampleBrightness: (x, y) => 1 - dark(x, y),
    createInkBuffer: (res, src = null) => img.createInkBuffer(res, src || dark),
  };
}

/**
 * Tegner med én eller flere trykkfarger.
 * @param {object} ctx   Konteksten generatoren fikk
 * @param {string} name  Navnet på laget når alt tegnes med én penn
 * @param {(ctx: object, ink: { index: number, count: number, angleDeg: number }) => number[][][]} draw  Tegner én farge
 */
export function drawInks(ctx, name, draw) {
  const { params: p, imageSampler: img, progress } = ctx;
  const mode = p.colorMode || 'mono';
  if (mode === 'mono') return [{ layerIndex: 0, color: '#000000', name, polylines: draw(ctx, { index: 0, count: 1, angleDeg: 0 }) }];
  const chans = mode === 'cmyk' ? ['c', 'm', 'y', 'k'] : mode === 'cmy' ? ['c', 'm', 'y'] : [p.spotChannel || 'm', 'k'];
  return chans
    .map((ch, index) => {
      const off = (p.channelOffsetMm || 0) * index;
      const strength = (ch === 'k' ? p.blackStrength : p.colorStrength) ?? 1;
      const sampler = inkSampler(img, ch, mode, strength, off * Math.cos(index * 2.1), off * Math.sin(index * 2.1));
      const angleDeg = p.inkAngles === 'same' ? 0 : p.inkAngles === 'spread' ? (index * 90) / chans.length : CLASSIC[ch];
      const polylines = draw({ ...ctx, imageSampler: sampler, progress: (t) => progress?.((index + t) / chans.length) }, { index, count: chans.length, angleDeg });
      return { layerIndex: index, color: INK[ch], name: INK_NAMES[ch], polylines };
    })
    .filter((l) => l.polylines.length);
}
