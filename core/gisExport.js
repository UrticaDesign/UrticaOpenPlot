// core/gisExport.js
// Kartet som QGIS-prosjekt: en zip med ett GeoJSON-lag per penn, kartdataene bak tegningen, høydemodellen og en
// prosjektfil (.qgs) som viser alt med riktige farger på riktig sted. Den samme zip-filen, eller lagene etter at de
// er endret i QGIS, kan lastes opp igjen i Urtica OpenPlot og havner på samme sted på arket. DOM-fri.

import { widthOf } from './penInfo.js';
import { makeMapView } from './geoProjection.js';
import { crsFromEpsg, utmEpsgFor } from './crs.js';
import { slugify } from './moduleName.js';

const xml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const DECOR = new Set(['Kartinfo', 'Ramme', 'Signatur', 'Merker', 'Skjæremerker', 'QR-kode med innstillingene', 'Fokuspunkt']);
/** Kartdataene samles i noen få lag etter hva de er. */
const DATA_GROUPS = [
  ['veier', 'Veier og stier', ['motorway', 'primary', 'residential', 'path', 'track'], '#7f7f7f'],
  ['jernbane', 'Jernbane', ['railway'], '#343a40'],
  ['vann', 'Vann og kyst', ['water', 'waterway', 'coastline'], '#4dabf7'],
  ['bygninger', 'Bygninger', ['building'], '#a1887f'],
  ['natur', 'Natur og verneområder', ['park', 'protected', 'nature'], '#69a35c'],
  ['annet', 'Andre kartdata', null, '#b197a5'],
];

const num = (v) => +v.toFixed(7);
const collection = (features) => `{"type":"FeatureCollection","crs":{"type":"name","properties":{"name":"urn:ogc:def:crs:OGC:1.3:CRS84"}},"features":[\n${features.map((f) => JSON.stringify(f)).join(',\n')}\n]}\n`;

/** Høydemodellen i utsnittet som .asc, i Web Mercator (samme ruter som programmet bruker). */
function demToAsc(dem, bbox) {
  const n = 256 * 2 ** dem.zoom;
  const world = 2 * Math.PI * 6378137;
  const cell = world / n;
  const px = (lon) => ((lon + 180) / 360) * n - dem.x0;
  const py = (lat) => (0.5 - Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / (2 * Math.PI)) * n - dem.y0;
  const x0 = Math.max(0, Math.floor(px(bbox[1])) - 1);
  const x1 = Math.min(dem.w, Math.ceil(px(bbox[3])) + 1);
  const y0 = Math.max(0, Math.floor(py(bbox[2])) - 1);
  const y1 = Math.min(dem.h, Math.ceil(py(bbox[0])) + 1);
  if (x1 - x0 < 2 || y1 - y0 < 2) return null;
  const rows = [];
  for (let y = y0; y < y1; y++) {
    const r = [];
    for (let x = x0; x < x1; x++) {
      const z = dem.data[y * dem.w + x];
      r.push(Number.isFinite(z) ? +z.toFixed(1) : -9999);
    }
    rows.push(r.join(' '));
  }
  const west = (dem.x0 + x0) * cell - world / 2;
  const south = world / 2 - (dem.y0 + y1) * cell;
  return `ncols ${x1 - x0}\nnrows ${y1 - y0}\nxllcorner ${west.toFixed(4)}\nyllcorner ${south.toFixed(4)}\ncellsize ${cell.toFixed(8)}\nNODATA_value -9999\n${rows.join('\n')}\n`;
}

const WEB_MERCATOR_WKT = 'PROJCS["WGS_1984_Web_Mercator_Auxiliary_Sphere",GEOGCS["GCS_WGS_1984",DATUM["D_WGS_1984",SPHEROID["WGS_1984",6378137.0,298.257223563]],PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]],PROJECTION["Mercator_Auxiliary_Sphere"],PARAMETER["False_Easting",0.0],PARAMETER["False_Northing",0.0],PARAMETER["Central_Meridian",0.0],PARAMETER["Standard_Parallel_1",0.0],PARAMETER["Auxiliary_Sphere_Type",0.0],UNIT["Meter",1.0]]';

// QGIS slår opp koden bare når srsid er med, men bruker ikke tallet
const srs = (epsg) => `<spatialrefsys nativeFormat="Wkt"><srsid>1</srsid><srid>${epsg}</srid><authid>EPSG:${epsg}</authid></spatialrefsys>`;
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',') + ',255';

function vectorLayerXml(l) {
  const opt = (o) => `<Option type="Map">${Object.entries(o).map(([k, v]) => `<Option type="QString" name="${k}" value="${v}"/>`).join('')}</Option>`;
  const line = { line_color: rgb(l.color), line_width: l.widthMm, line_width_unit: 'MM', line_style: l.dash ? 'dash' : 'solid', capstyle: 'round', joinstyle: 'round' };
  const symbol =
    l.geometry === 'Point'
      ? `<symbol type="marker" name="0"><layer class="SimpleMarker" enabled="1">${opt({ name: 'circle', color: rgb(l.color), outline_color: rgb(l.color), size: 1.6, size_unit: 'MM' })}</layer></symbol>`
      : l.geometry === 'Polygon'
        ? `<symbol type="fill" name="0"><layer class="SimpleFill" enabled="1">${opt({ color: rgb(l.color).replace(/255$/, '90'), outline_color: rgb(l.color), outline_width: l.widthMm, outline_width_unit: 'MM', style: 'solid' })}</layer></symbol>`
        : `<symbol type="line" name="0"><layer class="SimpleLine" enabled="1">${opt(line)}</layer></symbol>`;
  return `<maplayer type="vector" styleCategories="AllStyleCategories" geometry="${l.geometry}"><id>${l.id}</id><datasource>./${l.file}</datasource><layername>${xml(l.title)}</layername><srs>${srs(4326)}</srs><provider encoding="UTF-8">ogr</provider><renderer-v2 type="singleSymbol"><symbols>${symbol}</symbols></renderer-v2></maplayer>`;
}
const rasterLayerXml = (l) =>
  `<maplayer type="raster" styleCategories="AllStyleCategories"><id>${l.id}</id><datasource>./${l.file}</datasource><layername>${xml(l.title)}</layername><srs>${srs(3857)}</srs><provider>gdal</provider></maplayer>`;

function projectXml({ title, epsg, groups, extent }) {
  const all = groups.flatMap((g) => g.layers);
  const node = (l) => `<layer-tree-layer id="${l.id}" name="${xml(l.title)}" checked="Qt::Checked" expanded="0" providerKey="${l.raster ? 'gdal' : 'ogr'}" source="./${l.file}"/>`;
  return `<!DOCTYPE qgis PUBLIC 'http://mrcc.com/qgis.dtd' 'SYSTEM'>
<qgis version="3.22.0" projectname="${xml(title)}">
<title>${xml(title)}</title>
<projectCrs>${srs(epsg)}</projectCrs>
<layer-tree-group>
${groups.filter((g) => g.layers.length).map((g) => `<layer-tree-group name="${xml(g.title)}" checked="${g.on ? 'Qt::Checked' : 'Qt::Unchecked'}" expanded="${g.on ? 1 : 0}">${g.layers.map(node).join('')}</layer-tree-group>`).join('\n')}
</layer-tree-group>
<mapcanvas name="theMapCanvas"><units>meters</units><extent><xmin>${extent[0]}</xmin><ymin>${extent[1]}</ymin><xmax>${extent[2]}</xmax><ymax>${extent[3]}</ymax></extent><rotation>0</rotation><destinationsrs>${srs(epsg)}</destinationsrs></mapcanvas>
<ProjectViewSettings UseProjectScales="0"><Scales/><DefaultViewExtent xmin="${extent[0]}" ymin="${extent[1]}" xmax="${extent[2]}" ymax="${extent[3]}">${srs(epsg)}</DefaultViewExtent></ProjectViewSettings>
<projectlayers>
${all.map((l) => (l.raster ? rasterLayerXml(l) : vectorLayerXml(l))).join('\n')}
</projectlayers>
<layerorder/>
<properties><SpatialRefSys><ProjectionsEnabled type="int">1</ProjectionsEnabled></SpatialRefSys><Paths><Absolute type="bool">false</Absolute></Paths></properties>
</qgis>
`;
}

/** Kildene til høydedata, skrevet ut for filen som følger med til QGIS. */
const DEM_SOURCES = [
  ['dk', 'Danmarks Højdemodel (DHM/Terræn), Klimadatastyrelsen (CC BY 4.0): https://dataforsyningen.dk/data/930. Havdybder: ETOPO1, NOAA'],
  ['no', 'Terrengdata © Kartverket (CC BY 4.0): https://www.kartverket.no/api-og-data/terrengdata. Havdybder: ETOPO1, NOAA'],
  ['se', 'Markhöjdmodell, Lantmäteriet (CC0)'],
  ['tilezen', 'Terrain Tiles (Tilezen, AWS Open Data): Norway terrain data © Kartverket (CC BY 4.0); Europe terrain data produced using Copernicus data and information funded by the European Union – EU-DEM layers; SRTM and GMTED2010 courtesy of the U.S. Geological Survey. https://registry.opendata.aws/terrain-tiles/'],
];

/**
 * mapFrame: { view, boundsMm } fra beregningen (se core/pipeline.js). own: linjene fra brukerens egen fil, som ikke
 * legges ved en gang til. Gir [{ name, data }] til en zip.
 */
export function exportQgis({ layers, mapFrame, mapData = null, penWidthMm = 0.5, baseName = 'urtica-openplot', title = '', tr = (s) => s, own = new Set() }) {
  const view = makeMapView({ ...mapFrame.view, boundsMm: mapFrame.boundsMm });
  const b = mapFrame.boundsMm;
  const lonLat = ([x, y]) => {
    const [lat, lon] = view.unproject(x, y);
    return [num(lon), num(lat)];
  };
  const files = [];
  const used = new Set();
  let n = 0; // QGIS godtar bare id-er på mer enn ti tegn
  const addVector = (o, features) => {
    let file = `lag/${o.file}.geojson`;
    for (let i = 2; used.has(file); i++) file = `lag/${o.file}_${i}.geojson`;
    used.add(file);
    files.push({ name: file, data: collection(features) });
    return { geometry: 'Line', widthMm: penWidthMm, ...o, id: `urtica_openplot_lag_${++n}`, file };
  };

  const drawing = [];
  const decor = [];
  for (const l of layers) {
    const lines = l.polylines.filter((pl) => pl.length >= 2);
    if (!lines.length) continue;
    const base = l.baseName || l.name || '';
    // «Én lang linje» og «Ensfarget design» kan ha samlet kartet og teksten i ett lag: da er det en tegning
    const isDecor = DECOR.has(base) && !(l.mergedFrom?.length > 1);
    const name = l.name || `${tr('Lag')} ${l.layerIndex + 1}`;
    const color = /^#[0-9a-f]{6}$/i.test(l.color || '') ? l.color.toLowerCase() : '#000000';
    const props = { urtica: isDecor ? 'pynt' : 'tegning', penn: l.layerIndex + 1, lag: name, farge: color };
    const features = lines.map((pl) => ({ type: 'Feature', properties: props, geometry: { type: 'LineString', coordinates: pl.map(lonLat) } }));
    const o = { title: name, color, widthMm: widthOf(l, penWidthMm), file: `${String(l.layerIndex + 1).padStart(2, '0')}_${slugify(name, 40) || 'lag'}` };
    (isDecor ? decor : drawing).push(addVector(o, features));
  }

  // Rammen: tegneområdet på arket. Flyttes den i QGIS, flytter kartet seg når den lastes opp igjen
  const corners = [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h], [b.x, b.y]].map(lonLat);
  const frameProps = { urtica: 'kartramme', tittel: title, kilder: (mapFrame.sources || []).join(','), rotasjon: num(view.rotationDeg), malestokk: Math.round(view.scaleDenominator), bredde_mm: num(b.w), hoyde_mm: num(b.h) };
  const frame = addVector({ title: tr('Kartramme (tegneområdet på arket)'), color: '#c9a227', dash: true, file: 'kartramme', widthMm: 0.4 }, [{ type: 'Feature', properties: frameProps, geometry: { type: 'LineString', coordinates: corners } }]);

  const lats = corners.map((c) => c[1]);
  const lons = corners.map((c) => c[0]);
  const bbox = [Math.min(...lats), Math.min(...lons), Math.max(...lats), Math.max(...lons)];
  const inBox = (coords) => {
    let s = 90, w = 180, nn = -90, e = -180;
    for (const [lat, lon] of coords) { s = Math.min(s, lat); nn = Math.max(nn, lat); w = Math.min(w, lon); e = Math.max(e, lon); }
    return nn >= bbox[0] && s <= bbox[2] && e >= bbox[1] && w <= bbox[3];
  };
  const data = [];
  const sources = [];
  if (mapData) {
    const known = new Set(DATA_GROUPS.flatMap((g) => g[2] || []));
    for (const [id, name, kinds, color] of DATA_GROUPS) {
      const ways = (mapData.ways || []).filter((w) => (kinds ? kinds.includes(w.kind) : !known.has(w.kind)) && !own.has(w) && inBox(w.coords));
      if (!ways.length) continue;
      // Et lag i QGIS har én slags geometri: flater bare når alt i laget er lukket
      const areas = ways.every((w) => w.closed && w.coords.length > 3);
      const features = ways.map((w) => {
        const c = w.coords.map(([lat, lon]) => [num(lon), num(lat)]);
        return { type: 'Feature', properties: { urtica: 'kartdata', type: w.kind, name: w.name || null, land: w.land || null, natur: w.cover || null }, geometry: areas ? { type: 'Polygon', coordinates: [c] } : { type: 'LineString', coordinates: c } };
      });
      data.push(addVector({ title: tr(name), color, geometry: areas ? 'Polygon' : 'Line', file: `kartdata_${id}`, widthMm: 0.2 }, features));
    }
    const names = (mapData.names || []).filter((p) => p[2] && inBox([p]));
    if (names.length) data.push(addVector({ title: tr('Stedsnavn'), color: '#495057', geometry: 'Point', file: 'kartdata_stedsnavn' }, names.map(([lat, lon, name, type, rank]) => ({ type: 'Feature', properties: { urtica: 'kartdata', type: type || null, name, viktighet: rank || null }, geometry: { type: 'Point', coordinates: [num(lon), num(lat)] } }))));
    if (data.length) sources.push('© OpenStreetMap contributors, ODbL: https://www.openstreetmap.org/copyright');
  }
  if (mapData?.dem && !mapData.demFromFile) {
    const asc = demToAsc(mapData.dem, bbox);
    if (asc) {
      files.push({ name: 'lag/hoydemodell.asc', data: asc }, { name: 'lag/hoydemodell.prj', data: WEB_MERCATOR_WKT });
      data.push({ raster: true, id: `urtica_openplot_lag_${++n}`, title: tr('Høydemodell (meter over havet)'), file: 'lag/hoydemodell.asc' });
      const from = mapData.dem.sources || ['tilezen'];
      for (const [id, text] of DEM_SOURCES) if (from.includes(id)) sources.push(text);
      if (from.some((id) => id !== 'dk' && id !== 'no' && id !== 'se' && id !== 'tilezen')) sources.push('Mapterhorn: https://mapterhorn.com/attribution');
    }
  }

  const epsg = utmEpsgFor(view.center[1]);
  const utm = crsFromEpsg(epsg);
  const pts = corners.map(([lon, lat]) => utm.forward(lon, lat));
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const pad = (Math.max(...xs) - Math.min(...xs)) * 0.05;
  const extent = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad].map((v) => +v.toFixed(2));
  const groups = [
    { title: tr('Kartramme'), on: true, layers: [frame] },
    { title: tr('Tegning (ett lag per penn)'), on: true, layers: drawing.slice().reverse() },
    { title: tr('Tekst og pynt på arket'), on: false, layers: decor },
    { title: tr('Kartdata bak tegningen'), on: false, layers: data },
  ];
  files.unshift({ name: `${baseName}.qgs`, data: projectXml({ title: title || baseName, epsg, groups, extent }) });
  const readme = [
    'Urtica OpenPlot → QGIS',
    '',
    tr('Pakk ut hele zip-filen, og åpne filen som slutter på .qgs i QGIS 3.'),
    tr('Hver penn er et eget lag. Kartdataene bak tegningen og høydemodellen ligger i en gruppe som er slått av.'),
    tr('Tilbake til Urtica OpenPlot: last opp zip-filen, eller lagene du har endret, under «Kart». Ta med kartramme.geojson, så havner alt på samme sted på arket.'),
    '',
    ...(sources.length ? [tr('Kilder som må krediteres når kartet brukes:'), ...sources] : []),
  ];
  files.push({ name: `${slugify(tr('Les meg'), 30)}.txt`, data: readme.join('\r\n') + '\r\n' });
  return files;
}
