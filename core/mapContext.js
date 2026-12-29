// core/mapContext.js
// Felles kartinnstillinger (globale, for alle kartgeneratorene) og kartkonteksten som
// generatorene får: projeksjon til mm, høydemodell og OSM-veier ferdig projisert. DOM-fri.

import { makeMapView, SCANDINAVIA } from './geoProjection.js';
import { demSampler } from './elevation.js';
import { mergeWays } from './osmData.js';
import { simplify } from './polyline.js';
import { MAP_PRESETS } from './mapPresets.js';
import { landRaster, fixCoast } from './coastFix.js';

export const MAP_SECTION = {
  title: 'Kartområde',
  params: [
    // group: 'place' og 'text' står øverst i kartdelen av panelet, resten under «Målestokk, form og pynt»
    { key: 'mapLocked', group: 'place', label: '🔒 Lås kartet som grunnlag', type: 'checkbox', default: false, help: 'Stedet, størrelsen og dreiningen står fast. Flytting, symmetri, harmonisering og streffekter endrer bare det du legger i kartet, ikke selve kartet. Stedsnavn, farger og fyll kan fortsatt endres.' },
    { key: 'mapPreset', group: 'place', label: 'Område', type: 'select', options: [...MAP_PRESETS.map((p) => p.id), 'custom'], labels: { ...Object.fromEntries(MAP_PRESETS.map((p) => [p.id, p.name])), custom: 'Eget område (koordinater, søk eller fil)' }, default: 'lysefjorden' },
    { key: 'radiusKm', group: 'place', label: 'Radius (km)', type: 'range', min: 0.1, max: 30, step: 0.1, default: 12 },
    { key: 'showTitle', group: 'text', label: 'Overskrift under kartet', type: 'checkbox', default: true },
    { key: 'mapTitleText', group: 'text', label: 'Egen overskrift (tom = stedets navn)', type: 'text', singleLine: true, default: '', showIf: { showTitle: true } },
    { key: 'showCoordinates', group: 'text', label: 'Koordinater eller egen tekst under overskriften', type: 'checkbox', default: true },
    { key: 'mapSubtitleText', group: 'text', label: 'Egen tekst (tom = koordinatene)', type: 'text', singleLine: true, default: '', showIf: { showCoordinates: true } },
    { key: 'mapNames', group: 'text', label: 'Stedsnavn på kartet', type: 'select', options: ['none', 'main', 'more', 'all'], labels: { none: 'Ingen', main: 'De viktigste', more: 'Flere', all: 'Alle' }, default: 'none', help: 'Navnene kommer fra OpenStreetMap. Er det trangt, vises de viktigste først. Zoom inn med mindre radius for å få plass til flere.' },
    { key: 'mapNameScale', group: 'text', label: 'Størrelse på stedsnavnene', type: 'range', min: 0.4, max: 3, step: 0.05, default: 1, showIf: (g) => g.mapNames !== 'none' },
    { key: 'mapNamesClear', group: 'text', label: 'Fri plass bak stedsnavnene', type: 'checkbox', default: true, showIf: (g) => g.mapNames !== 'none' },
    { key: 'mapLabels', label: 'Egne endringer av stedsnavnene', type: 'text', default: '', hidden: true },
    { key: 'mapTextAuto', label: 'Teksten under kartet er slått av fordi verktøyet skriver den selv', type: 'checkbox', default: false, hidden: true },
    { key: 'mapPlaceName', label: 'Navnet på stedet', type: 'text', default: '', hidden: true },
    { key: 'mapLat', label: 'Breddegrad (° N)', type: 'range', min: SCANDINAVIA.south, max: SCANDINAVIA.north, step: 0.0001, default: 59.005 },
    { key: 'mapLon', label: 'Lengdegrad (° Ø)', type: 'range', min: SCANDINAVIA.west, max: SCANDINAVIA.east, step: 0.0001, default: 6.22 },
    { key: 'mapScaleMode', label: 'Størrelse', type: 'select', options: ['radius', 'scale'], labels: { radius: 'Radius (km)', scale: 'Målestokk (1:…)' }, default: 'radius' },
    { key: 'scaleDenominator', label: 'Målestokk 1:', type: 'select', options: [5000, 10000, 25000, 50000, 100000, 250000], default: 50000 },
    { key: 'rotationDeg', label: 'Rotasjon (°)', type: 'range', min: 0, max: 360, step: 1, default: 0 },
    { type: 'heading', label: 'Maske og pynt' },
    { key: 'maskShape', label: 'Form', type: 'select', options: ['rectangle', 'circle', 'hexagon'], labels: { rectangle: 'Rektangel', circle: 'Sirkel', hexagon: 'Sekskant' }, default: 'rectangle' },
    { key: 'maskOutline', label: 'Tegn kanten av formen', type: 'checkbox', default: false },
    { key: 'simplifyToleranceMm', label: 'Forenkling av kartlinjer (mm)', type: 'range', min: 0.02, max: 1, step: 0.01, default: 0.1 },
    { key: 'mergeConnectedWays', label: 'Slå sammen sammenhengende veier', type: 'checkbox', default: true },
    { key: 'showScaleBar', label: 'Målestokklinje', type: 'checkbox', default: true },
    { key: 'showNorthArrow', label: 'Nordpil', type: 'checkbox', default: false },
    { key: 'mapTextScale', label: 'Tekststørrelse (følger kartets størrelse; 1 = automatisk)', type: 'range', min: 0.3, max: 3, step: 0.05, default: 1, help: 'Teksten skaleres automatisk med kartet: større på A3, mindre på A5. Juster her for å gjøre den større eller mindre i tillegg.' },
    { key: 'showMapCredit', label: 'Kildehenvisning for kartdata (kreves av lisensene)', type: 'checkbox', default: true },
  ],
};

/**
 * Kartets «Størrelse» og bildets «Utsnitt» delte lenge nøkkelen scaleMode, så det ene valget nullstilte
 * det andre. Oppsett, koder og lagret arbeid fra den tiden flyttes hit: kartet har sin egen nøkkel.
 * Endrer og returnerer g.
 */
export function splitScaleMode(g) {
  if (g && (g.scaleMode === 'radius' || g.scaleMode === 'scale')) {
    g.mapScaleMode = g.scaleMode;
    g.scaleMode = 'cover'; // det bildet ble tegnet med så lenge kartets valg sto der
  }
  return g;
}

/** Utsnittet fra de globale innstillingene, slik makeMapView vil ha det. */
export const mapViewOptions = (g) => ({ lat: g.mapLat, lon: g.mapLon, radiusKm: g.radiusKm, scaleMode: g.mapScaleMode, scaleDenominator: Number(g.scaleDenominator), rotationDeg: g.rotationDeg });

/** Er tegningen flyttet, dreid eller kopiert etter at kartet ble tegnet, passer den ikke lenger på koordinatene. */
export function georeferenced(entries, globals, copies = 1) {
  if (copies > 1) return false;
  if (globals.mapLocked) return true; // et låst kart ligger alltid på sin plass
  if ((globals.symMode && globals.symMode !== 'none') || (globals.harmony && globals.harmony !== 'none')) return false;
  return !entries.some(({ params: p = {} }) => p.designRotateDeg || p.designOffsetXPct || p.designOffsetYPct || (p.designScalePct ?? 100) !== 100);
}

/**
 * Noen verktøy skriver selv stedsnavnet og koordinatene (meta.writesPlace, som «By i sirkel»). Da slås den samme
 * teksten under kartet av når verktøyet velges, så den ikke står to ganger, og på igjen når et annet kart velges.
 * Har brukeren endret valgene eller skrevet egen tekst, røres de ikke. Gir bare det som skal endres.
 */
export function mapTextFor(meta, g) {
  if (!meta.usesMap) return {};
  if (meta.writesPlace) {
    if (g.mapTextAuto || !g.showTitle || !g.showCoordinates || g.mapTitleText || g.mapSubtitleText) return {};
    return { showTitle: false, showCoordinates: false, mapTextAuto: true };
  }
  if (!g.mapTextAuto) return {};
  return { mapTextAuto: false, ...(g.showTitle || g.showCoordinates ? {} : { showTitle: true, showCoordinates: true }) };
}

/** Overskriften på kartet: brukerens egen, ellers stedets navn. */
export const mapName = (mapData, g) => String(g.mapTitleText || '').trim() || mapData?.name || '';

/** Kildene til en høydemodell, som 'dem:<kilde>' (teksten står i core/mapGeometry.js). */
export const demSources = (dem) => (dem?.sources?.length ? dem.sources : ['tilezen']).map((s) => `dem:${s}`);

/** Alle kildene kartet kan komme til å bruke. Teksten under kartet får plass til dem før kartet er tegnet. */
export function mapSources(mapData, depths = false) {
  const out = new Set(mapData?.fileSources || []);
  if ((mapData?.ways?.length && !mapData.ownWays) || mapData?.land || mapData?.names?.length) out.add('osm');
  if (mapData?.dem && !mapData.demFromFile) [...demSources(mapData.dem), ...(depths ? ['dem:etopo'] : [])].forEach((s) => out.add(s));
  return out;
}

const mergedCache = new WeakMap();
const coastCache = new WeakMap();

/**
 * mapData: { id, name, dem?: { zoom, x0, y0, w, h, data }, ways?: [...], tracks?: [...], names?, trees?, land? }
 */
export function buildMapContext(mapData, g, boundsMm) {
  const view = makeMapView({ ...mapViewOptions(g), boundsMm });
  let ways = mapData?.ways || [];
  if (ways.length && g.mergeConnectedWays !== false) {
    if (!mergedCache.has(mapData)) mergedCache.set(mapData, mergeWays(ways));
    ways = mergedCache.get(mapData);
  }
  const tol = g.simplifyToleranceMm ?? 0.1;
  const b = boundsMm;
  const pad = Math.hypot(b.w, b.h) * 0.1;
  const visible = (pl) => pl.some(([x, y]) => x > b.x - pad && x < b.x + b.w + pad && y > b.y - pad && y < b.y + b.h + pad);
  let elevation = mapData?.dem ? demSampler(mapData.dem) : null;
  if (elevation && mapData.land) {
    if (!coastCache.has(mapData.land)) coastCache.set(mapData.land, landRaster(mapData.land));
    elevation = fixCoast(elevation, coastCache.get(mapData.land));
  }
  return {
    view,
    name: mapName(mapData, g),
    names: mapData?.names || [],
    /** Kysten er kjent fra kartdataene, og høydene er rettet etter den. */
    knownCoast: !!mapData?.land,
    dem: mapData?.dem || null,
    elevation,
    ways,
    tracks: mapData?.tracks || [],
    points: mapData?.points || [],
    layers: mapData?.layers || [], // lagene i en fil fra QGIS, hvert for seg
    // Brukerens egne data skal ikke krediteres de innebygde kildene
    ownWays: !!mapData?.ownWays,
    ownDem: !!mapData?.demFromFile,
    fileSources: mapData?.fileSources || [],
    simplifyMm: tol,
    /** Landflatene og rammen rundt kartdataene i mm, eller null når de ikke er kjent. */
    projectLand() {
      const land = mapData?.land;
      if (!land?.rings?.length) return null;
      const [s, w, n, e] = land.frame;
      const mm = (ring) => ring.map(([lat, lon]) => view.project(lat, lon));
      return { rings: land.rings.map(mm), frame: mm([[s, w], [s, e], [n, e], [n, w]]) };
    },
    /** Punkter (artsfunn o.l.) projisert til mm, bare de synlige. */
    projectPoints() {
      const out = [];
      for (const [lat, lon, name] of mapData?.points || []) {
        const [x, y] = view.project(lat, lon);
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) out.push([x, y, name]);
      }
      return out;
    },
    /** Enkelttrær fra kartdataene, i mm. */
    projectTrees() {
      const t = mapData?.trees || [];
      const out = [];
      for (let i = 0; i + 1 < t.length; i += 2) {
        const [x, y] = view.project(t[i], t[i + 1]);
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) out.push([x, y]);
      }
      return out;
    },
    /** Lukkede naturflater med én naturtype (skog, hei, myr …), i mm. */
    projectCover(cover) {
      return this.project(['nature', 'park'], (w) => w.cover === cover).filter((pl) => pl.closed && pl.length > 3);
    },
    /** Veier av gitte typer, projisert til mm, forenklet og grovt utvalgt til det synlige. */
    project(kinds, filter = null) {
      const set = new Set(kinds);
      const out = [];
      for (const w of ways) {
        if (!set.has(w.kind) || (filter && !filter(w))) continue;
        const pl = w.coords.map(([lat, lon]) => view.project(lat, lon));
        if (!visible(pl)) continue;
        const s = tol > 0 ? simplify(pl, tol) : pl;
        if (s.length >= 2) out.push(Object.assign(s, { kind: w.kind, closed: w.closed }));
      }
      return out;
    },
    projectTrack(t) {
      const pl = t.map(([lat, lon]) => view.project(lat, lon));
      return tol > 0 ? simplify(pl, tol * 0.5) : pl;
    },
  };
}
