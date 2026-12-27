// core/mapPresets.js
// Ferdige kartområder: bare storbyer og natur i Norge og Danmark (Urtica 26. des.). Høydedata ligger som Terrarium-kodet PNG i assets/maps/
// (hentet på forhånd, fordi testsiden ikke kan hente fra andre nettsteder). Dekker 1,9 × radius.
// Kartdata fra OpenStreetMap (veier, vann, natur, navn) ligger som <id>.osm.json og bygninger som <id>.byg.json,
// laget av tools/prep_map_data.py. Høydefilen lages av tools/prep_dem.py.

export const MAP_PRESETS = [
  { id: 'lysefjorden', name: 'Lysefjorden', lat: 59.005, lon: 6.22, radiusKm: 12, dem: { zoom: 11, x0: 270623, y0: 154523, w: 1159, h: 1168, sources: ['no'] } },
  { id: 'oslo', name: 'Oslo', lat: 59.913, lon: 10.739, radiusKm: 5, dem: { zoom: 12, x0: 555071, y0: 304512, w: 993, h: 999, sources: ['no'] } },
  { id: 'bergen', name: 'Bergen', lat: 60.392, lon: 5.324, radiusKm: 5, dem: { zoom: 12, x0: 539292, y0: 301701, w: 1007, h: 1014, sources: ['no'] } },
  { id: 'lofoten', name: 'Lofoten (Reine)', lat: 67.94, lon: 13.1, radiusKm: 12, dem: { zoom: 10, x0: 140214, y0: 62449, w: 795, h: 801, sources: ['no'] } },
  { id: 'jotunheimen', name: 'Jotunheimen', lat: 61.62, lon: 8.35, radiusKm: 12, dem: { zoom: 11, x0: 273677, y0: 146780, w: 1256, h: 1265, sources: ['no'] } },
  { id: 'kobenhavn', name: 'København', lat: 55.6761, lon: 12.5683, radiusKm: 5, dem: { zoom: 13, x0: 1120908, y0: 655510, w: 1766, h: 1778, sources: ['dk'] } },
  { id: 'livo', name: 'Livø', lat: 56.8933, lon: 9.0861, radiusKm: 2.5, dem: { zoom: 14, x0: 2202102, y0: 1286328, w: 1822, h: 1836, sources: ['dk'] } },
  { id: 'laeso', name: 'Læsø', lat: 57.27, lon: 11.03, radiusKm: 11.5, dem: { zoom: 12, x0: 555356, y0: 318724, w: 2118, h: 2132, sources: ['dk'] } },
  { id: 'anholt', name: 'Anholt', lat: 56.71, lon: 11.565, radiusKm: 6, dem: { zoom: 13, x0: 1114860, y0: 644476, w: 2174, h: 2192, sources: ['dk'] } },
  { id: 'samso', name: 'Samsø', lat: 55.865, lon: 10.6, radiusKm: 11, dem: { zoom: 12, x0: 554188, y0: 326236, w: 1950, h: 1966, sources: ['dk'] } },
];

export const getMapPreset = (id) => MAP_PRESETS.find((p) => p.id === id) || null;
