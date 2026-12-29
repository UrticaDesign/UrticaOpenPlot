// core/stageEdits.js
// Alt som vises i designvinduet, kan tas bort og endres (Urtica 27. des.: «Alt som er representert i
// designvinduet må kunne tas bort og endres»). DOM-fri.
//
// Tre slags valg ligger her:
// - params.removedLayers: lag i et mønster som er tatt bort, med nummeret inne i mønsteret (som layerFills).
// - globals.removedPens: penner som er tatt bort når «Lagfordeling» har delt linjene på nytt.
// - globals.areaFills: felt med sitt eget fyll, eller uten. Feltet finnes igjen med et punkt inni det (mm på
//   arket), så valget holder når tegningen regnes ut på nytt.
// Resten (ramme, signatur, merker, papirfarge …) er innstillinger fra før. STAGE_ITEMS sier hva som slår dem av.

import { FILL_PATTERNS, insideRings } from './fillEngine.js';

const MAX_AREAS = 500;

/** Numrene på lagene som er tatt bort i et mønster. Oppsett kan komme fra en lenke, så ukjente verdier tas bort. */
export function removedLayersOf(params) {
  const list = Array.isArray(params?.removedLayers) ? params.removedLayers : [];
  return [...new Set(list.map(String).filter((s) => /^\d{1,2}$/.test(s)))];
}

/** Tar bort (on) eller henter tilbake ett lag. Returnerer den nye verdien av params.removedLayers. */
export function withRemovedLayer(params, sub, on) {
  const list = removedLayersOf(params).filter((s) => s !== String(sub));
  if (on) list.push(String(sub));
  return list.length ? list : undefined;
}

export const removedPensOf = (g) => (Array.isArray(g?.removedPens) ? [...new Set(g.removedPens.filter((n) => Number.isInteger(n) && n >= 0 && n < 12))] : []);

/** Tømmer lagene som er tatt bort. Nummeret deres står, så pennene til resten av tegningen ikke bytter plass. */
export function dropRemovedLayers(layers, entries) {
  const gone = new Set(entries.flatMap((e, k) => removedLayersOf(e.params).map((sub) => `${k}:${sub}`)));
  if (!gone.size) return layers;
  const whole = new Set(); // mønstre der alle lagene er borte: hjelpelinjene til fyllet går også
  for (const k of new Set(layers.filter((l) => !l.guide).map((l) => l.stackIndex))) if (layers.every((l) => l.guide || l.stackIndex !== k || gone.has(l.fillKey))) whole.add(k);
  return layers
    .filter((l) => !(l.guide === 'own' ? gone.has(l.target.fillKey) : l.guide && whole.has(l.group)))
    .map((l) => (!l.guide && gone.has(l.fillKey) ? { ...l, polylines: [], removed: true } : l));
}

const num = (v, lo, hi) => (Number.isFinite(v) && v >= lo && v <= hi ? v : undefined);

/** Feltene med eget fyll: { key, x, y, off } eller { key, x, y, fillPattern, fillSpacingMm, fillAngleDeg }. */
export function areaFillsOf(g) {
  if (!Array.isArray(g?.areaFills)) return [];
  const out = [];
  for (const a of g.areaFills.slice(0, MAX_AREAS)) {
    if (!a || !Number.isFinite(a.x) || !Number.isFinite(a.y) || !(a.key === 'all' || /^\d{1,2}:(\d{1,2}|band|holes)$/.test(a.key))) continue;
    if (a.off === true) { out.push({ key: a.key, x: a.x, y: a.y, off: true }); continue; }
    const o = { fillPattern: FILL_PATTERNS.includes(a.fillPattern) ? a.fillPattern : undefined, fillSpacingMm: num(a.fillSpacingMm, 0.2, 15), fillAngleDeg: num(a.fillAngleDeg, -360, 360) };
    if (Object.values(o).some((v) => v !== undefined)) out.push({ key: a.key, x: a.x, y: a.y, ...Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) });
  }
  return out;
}

/** Hvilket valg som gjelder for hvert felt. Ligger flere felt oppå hverandre, gjelder valget det minste av dem. */
export function matchAreas(regions, edits, key) {
  const out = new Map();
  for (const e of edits) {
    if (e.key !== key) continue;
    const r = smallestAt(regions, e.x, e.y);
    if (r) out.set(r, e);
  }
  return out;
}

/** Det minste feltet som inneholder punktet. */
export function smallestAt(regions, x, y) {
  let best = null;
  for (const r of regions) if ((!best || r.area < best.area) && insideRings(r.rings, x, y)) best = r;
  return best;
}

/** Endrer (eller fjerner, med null) valget for feltet som inneholder punktet. Returnerer den nye listen. */
export function withAreaFill(g, region, key, at, change) {
  const list = areaFillsOf(g).filter((a) => a.key !== key || !insideRings(region.rings, a.x, a.y));
  if (change) list.push({ key, x: Math.round(at[0] * 100) / 100, y: Math.round(at[1] * 100) / 100, ...change });
  return list.slice(-MAX_AREAS);
}

const on = (key) => (g) => !!g[key];
const chosen = (key, none = 'none') => (g) => !!g[key] && g[key] !== none;
const off = (...keys) => () => Object.fromEntries(keys.map((k) => [k, false]));

/**
 * Det som er lagt til gjennom innstillinger. on: vises det nå? off: det som slår det av. open: feltet der det endres.
 * layer: navnet på laget det tegnes i (når det har sitt eget). screen: vises bare på skjermen.
 */
export const STAGE_ITEMS = [
  { id: 'fill', name: 'Fyll', layer: ['Fyll', 'Fyll i båndet', 'Fyll mellom båndene'], on: chosen('fillShow', 'design'), off: () => ({ fillShow: 'design' }), open: 'fillShow' },
  { id: 'advShade', name: 'Skygge', layer: ['Lys og skygge', 'Skygge: lys tone', 'Skygge: mellomtone', 'Skygge: mørk tone'], on: chosen('advSource'), off: () => ({ advSource: 'none' }), open: 'advSource' },
  { id: 'fxNodes', name: 'Noder på strekene', layer: ['Noder'], on: chosen('fxNodeType'), off: () => ({ fxNodeType: 'none' }), open: 'fxNodeType' },
  { id: 'shapeOutline', name: 'Kant rundt formen', layer: ['Kant rundt formen'], on: (g) => chosen('shapeType')(g) && chosen('shapeOutline')(g), off: () => ({ shapeOutline: 'none' }), open: 'shapeOutline' },
  { id: 'shapeOutside', name: 'Bakgrunn (utenfor formen)', layer: ['Bakgrunn (utenfor formen)'], on: (g) => chosen('shapeType')(g) && g.shapeMode === 'both', off: () => ({ shapeMode: 'inside' }), open: 'shapeMode' },
  { id: 'panelOutline', name: 'Kant rundt hvert panel', on: (g) => ['panels', 'stagger', 'panel-grid'].includes(g.exhibitLayout) && !!g.exhibitPanelOutline, off: off('exhibitPanelOutline'), open: 'exhibitPanelOutline' },
  { id: 'frame', name: 'Ramme', layer: ['Ramme', 'Ramme (bare på skjermen)'], on: on('showFrame'), off: off('showFrame'), open: 'showFrame' },
  { id: 'signature', name: 'Signatur', layer: ['Signatur'], on: on('showSignature'), off: off('showSignature'), open: 'showSignature' },
  { id: 'seriesLabels', name: 'Etiketter', layer: ['Etiketter'], on: null, off: off('seriesLabels'), open: 'seriesLabels' },
  { id: 'handGuides', name: 'Hjelpestreker', layer: ['Hjelpestreker'], on: null, off: () => ({ handGuides: false, handGuidesOff: true }), open: 'handGuides' },
  { id: 'cutMarks', name: 'Skjæremerker', layer: ['Skjæremerker'], on: null, off: off('cutMarks'), open: 'cutMarks' },
  { id: 'registration', name: 'Registreringsmerker', on: on('registrationMarks'), off: off('registrationMarks'), open: 'registrationMarks' },
  { id: 'cropMarks', name: 'Beskjæringsmerker', layer: ['Merker'], on: on('cropMarksOn'), off: off('cropMarksOn'), open: 'cropMarksOn' },
  { id: 'centerMarks', name: 'Midtmerker', layer: ['Merker'], on: on('centerMarksOn'), off: off('centerMarksOn'), open: 'centerMarksOn' },
  { id: 'foldMarks', name: 'Brettemerker', layer: ['Merker'], on: chosen('foldMarks'), off: () => ({ foldMarks: 'none' }), open: 'foldMarks' },
  { id: 'holeMarks', name: 'Hull for ringperm', layer: ['Merker'], on: chosen('holeMarks'), off: () => ({ holeMarks: 'none' }), open: 'holeMarks' },
  { id: 'cutLine', name: 'Kuttlinje rundt motivet', layer: ['Merker'], on: on('cutLineOn'), off: off('cutLineOn'), open: 'cutLineOn' },
  { id: 'penTest', name: 'Prøvestrek i margen', on: on('penTestStroke'), off: off('penTestStroke'), open: 'penTestStroke' },
  { id: 'qr', name: 'QR-kode med innstillingene', layer: ['QR-kode med innstillingene'], on: on('qrOnSheet'), off: off('qrOnSheet'), open: 'qrOnSheet' },
  { id: 'mapNames', name: 'Stedsnavn', layer: ['Stedsnavn'], map: true, on: chosen('mapNames'), off: () => ({ mapNames: 'none' }), open: 'mapNames' },
  { id: 'mapTitle', name: 'Overskrift under kartet', layer: ['Kartinfo'], map: true, on: on('showTitle'), off: off('showTitle'), open: 'showTitle' },
  { id: 'mapSubtitle', name: 'Koordinater eller tekst under kartet', layer: ['Kartinfo'], map: true, on: on('showCoordinates'), off: off('showCoordinates'), open: 'showCoordinates' },
  { id: 'mapScale', name: 'Målestokklinje', layer: ['Kartinfo'], map: true, on: on('showScaleBar'), off: off('showScaleBar'), open: 'showScaleBar' },
  { id: 'mapNorth', name: 'Nordpil', layer: ['Kartinfo'], map: true, on: on('showNorthArrow'), off: off('showNorthArrow'), open: 'showNorthArrow' },
  { id: 'mapEdge', name: 'Kanten av kartet', layer: ['Kartinfo'], map: true, on: on('maskOutline'), off: off('maskOutline'), open: 'maskOutline' },
  { id: 'mapCredit', name: 'Kildehenvisning for kartdata', layer: ['Kartinfo'], map: true, on: (g) => g.showMapCredit !== false, off: off('showMapCredit'), open: 'showMapCredit' },
  { id: 'paper', name: 'Papirfarge', screen: true, on: chosen('paperBackground', 'white'), off: () => ({ invert: false, paperBackground: 'white' }), open: 'paperBackground' },
  { id: 'margin', name: 'Marg-guide', screen: true, on: on('showMarginGuide'), off: off('showMarginGuide'), open: 'showMarginGuide' },
  { id: 'travel', name: 'Luftbevegelser', screen: true, on: on('showPenUpTravel'), off: off('showPenUpTravel'), open: 'showPenUpTravel' },
  { id: 'nodes', name: 'Noder (punktene linjene består av)', screen: true, on: on('showNodes'), off: off('showNodes'), open: 'showNodes' },
  { id: 'dipGuide', name: 'Plasseringen av karene', layer: ['Plassering av kar (tegn først med blyant)'], on: (g) => !!g.dipEnabled && !!g.dipGuideLayer, off: off('dipGuideLayer'), open: 'dipGuideLayer' },
  { id: 'wells', name: 'Dyppekar', screen: true, on: on('dipEnabled'), off: off('dipEnabled'), open: 'dipEnabled' },
  { id: 'propGuides', name: 'Hjelpelinjer', layer: ['Hjelpelinjer (bare på skjermen)'], screen: true, on: (g) => chosen('propRule')(g) && !!g.propGuides, off: off('propGuides'), open: 'propGuides' },
  { id: 'tileEdges', name: 'Kanten på flisene', layer: ['Kanten på flisene (bare på skjermen)'], screen: true, on: null, off: off('tileEdges'), open: 'tileEdges' },
  { id: 'raw', name: 'Den rå tegningen bak', layer: ['Rå tegning (bare på skjermen)'], screen: true, on: null, off: off('harmonyShowRaw'), open: 'harmonyShowRaw' },
];

/** Delene et lag består av når det kommer fra innstillinger og ikke fra et mønster. Tom liste: laget er fra et mønster. */
export function itemsOfLayer(layer, g) {
  if (/^\d+:\d+$/.test(layer.fillKey || '')) return [];
  const own = STAGE_ITEMS.filter((it) => it.layer?.includes(layer.name));
  return own.filter((it) => !it.on || it.on(g));
}

/** Alt som er lagt til nå. layers: lagene i tegningen. usesMap: er det et kart i den? */
export function stageItemsNow(g, layers, usesMap = false) {
  const names = new Set((layers || []).flatMap((l) => (l.mergedFrom || [l]).map((q) => q.name)));
  return STAGE_ITEMS.filter((it) => (it.map && !usesMap ? false : it.on ? it.on(g) : it.layer.some((n) => names.has(n))));
}
