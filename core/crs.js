// core/crs.js
// Koordinatsystemer for kartfiler fra QGIS og kartverkene: gjør koordinater om til og fra lengde- og
// breddegrad (WGS84). Dekker UTM, NTM, SWEREF99, DKTM (alle er transversal Mercator) og Web Mercator.
// Transversal Mercator etter Krügers rekke til fjerde orden (under 1 mm feil i Norden). DOM-fri.

const RAD = Math.PI / 180;
const A = 6378137;
const F = 1 / 298.257222101;
const N = F / (2 - F);
const E = Math.sqrt(F * (2 - F));
const R = (A / (1 + N)) * (1 + N ** 2 / 4 + N ** 4 / 64);
const ALPHA = [
  N / 2 - (2 / 3) * N ** 2 + (5 / 16) * N ** 3 + (41 / 180) * N ** 4,
  (13 / 48) * N ** 2 - (3 / 5) * N ** 3 + (557 / 1440) * N ** 4,
  (61 / 240) * N ** 3 - (103 / 140) * N ** 4,
  (49561 / 161280) * N ** 4,
];
const BETA = [
  N / 2 - (2 / 3) * N ** 2 + (37 / 96) * N ** 3 - (1 / 360) * N ** 4,
  (1 / 48) * N ** 2 + (1 / 15) * N ** 3 - (437 / 1440) * N ** 4,
  (17 / 480) * N ** 3 - (37 / 840) * N ** 4,
  (4397 / 161280) * N ** 4,
];

/** Transversal Mercator. p: { lon0, lat0, k, fe, fn } i grader og meter. */
export function transverseMercator({ lon0, lat0 = 0, k = 0.9996, fe = 500000, fn = 0 }) {
  const toXi = (lat, lon) => {
    const s = Math.sin(lat * RAD);
    const t = Math.sinh(Math.atanh(s) - E * Math.atanh(E * s));
    const dl = (lon - lon0) * RAD;
    const xi0 = Math.atan2(t, Math.cos(dl));
    const eta0 = Math.asinh(Math.sin(dl) / Math.hypot(t, Math.cos(dl)));
    let xi = xi0;
    let eta = eta0;
    ALPHA.forEach((a, i) => {
      const j = 2 * (i + 1);
      xi += a * Math.sin(j * xi0) * Math.cosh(j * eta0);
      eta += a * Math.cos(j * xi0) * Math.sinh(j * eta0);
    });
    return [xi, eta];
  };
  const xiOrigin = toXi(lat0, lon0)[0];
  return {
    forward(lon, lat) {
      const [xi, eta] = toXi(lat, lon);
      return [fe + k * R * eta, fn + k * R * (xi - xiOrigin)];
    },
    inverse(x, y) {
      const xi = (y - fn) / (k * R) + xiOrigin;
      const eta = (x - fe) / (k * R);
      let xi0 = xi;
      let eta0 = eta;
      BETA.forEach((b, i) => {
        const j = 2 * (i + 1);
        xi0 -= b * Math.sin(j * xi) * Math.cosh(j * eta);
        eta0 -= b * Math.cos(j * xi) * Math.sinh(j * eta);
      });
      const tauP = Math.sin(xi0) / Math.hypot(Math.sinh(eta0), Math.cos(xi0));
      // Newton fra konform til geodetisk breddegrad
      let tau = tauP;
      for (let i = 0; i < 5; i++) {
        const sg = Math.sinh(E * Math.atanh((E * tau) / Math.hypot(1, tau)));
        const ti = tau * Math.hypot(1, sg) - sg * Math.hypot(1, tau);
        tau += ((tauP - ti) / Math.hypot(1, ti)) * ((1 + (1 - E * E) * tau * tau) / ((1 - E * E) * Math.hypot(1, tau)));
      }
      return [lon0 + Math.atan2(Math.sinh(eta0), Math.cos(xi0)) / RAD, Math.atan(tau) / RAD];
    },
  };
}

const GEOGRAPHIC = { forward: (lon, lat) => [lon, lat], inverse: (x, y) => [x, y], geographic: true };
const WEB_MERCATOR = {
  forward: (lon, lat) => [A * lon * RAD, A * Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2))],
  inverse: (x, y) => [x / A / RAD, (2 * Math.atan(Math.exp(y / A)) - Math.PI / 2) / RAD],
};

const SWEREF_LOCAL = [12, 13.5, 15, 16.5, 18, 14.25, 15.75, 17.25, 18.75, 20.25, 21.75, 23.25]; // EPSG:3007–3018
const DKTM = [[9, 200000, 0.99998], [10, 400000, 0.99998], [11.75, 600000, 0.99998], [15, 800000, 1]]; // EPSG:4093–4096
// Plan og høyde i ett (Kartverket, Lantmäteriet og danske kilder): bare plandelen trengs
const COMPOUND = { 5972: 25832, 5973: 25833, 5975: 25835, 7416: 25832, 5845: 3006, 5942: 4258, 4979: 4326, 4937: 4258 };

/** Koordinatsystemet for en EPSG-kode, eller null når det ikke støttes. */
export function crsFromEpsg(code) {
  const c = COMPOUND[code] || Number(code);
  if (c === 4326 || c === 4258 || c === 4619) return GEOGRAPHIC;
  if (c === 3857 || c === 900913) return WEB_MERCATOR;
  if (c === 3006) return transverseMercator({ lon0: 15 });
  const utm = (c >= 25828 && c <= 25838 && c - 25800) || (c >= 32601 && c <= 32660 && c - 32600) || (c >= 3043 && c <= 3049 && c - 3012);
  if (utm) return transverseMercator({ lon0: utm * 6 - 183 });
  if (c >= 5105 && c <= 5130) return transverseMercator({ lon0: c - 5100 + 0.5, lat0: 58, k: 1, fe: 100000, fn: 1000000 });
  if (c >= 3007 && c <= 3018) return transverseMercator({ lon0: SWEREF_LOCAL[c - 3007], k: 1, fe: 150000 });
  if (c >= 4093 && c <= 4096) {
    const [lon0, fe, k] = DKTM[c - 4093];
    return transverseMercator({ lon0, k, fe, fn: -5000000 });
  }
  return null;
}

/** Koordinatsystemet fra en WKT-tekst (.prj-filen ved siden av en Shapefile, eller fra en GeoPackage). */
export function crsFromWkt(wkt) {
  const s = String(wkt || '');
  if (!s.trim()) return null;
  // Et sammensatt system har plandelen først; koden til plandelen er den siste før høydedelen begynner
  const plan = s.split(/,\s*(?:VERT_CS|VERTCRS|VERTCS)\s*\[/i)[0];
  const projected = /\b(PROJCS|PROJCRS)\s*\[/i.test(plan);
  // Bare datum som ligger innenfor en meter fra WGS84: eldre datum (ED50, NGO1948) ville gitt feil sted
  const sph = /\b(?:SPHEROID|ELLIPSOID)\s*\[\s*"[^"]*"\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i.exec(plan);
  if (sph && (Math.abs(+sph[1] - A) > 1 || Math.abs(+sph[2] - 298.257) > 0.01)) return null;
  if (!projected) return /\b(GEOGCS|GEOGCRS|GEODCRS)\s*\[/i.test(plan) ? GEOGRAPHIC : null;
  if (/Pseudo.?Mercator|Mercator_Auxiliary_Sphere|Popular Visualisation/i.test(plan)) return WEB_MERCATOR;
  if (!/Transverse[_ ]Mercator|UTM zone/i.test(plan)) return null;
  const num = (re, fallback) => {
    const m = new RegExp(`PARAMETER\\s*\\[\\s*"(?:${re})"\\s*,\\s*(-?[\\d.]+(?:e[-+]?\\d+)?)`, 'i').exec(plan);
    return m ? +m[1] : fallback;
  };
  const lon0 = num('central_meridian|Longitude of natural origin', null);
  if (lon0 === null) return null;
  return transverseMercator({
    lon0,
    lat0: num('latitude_of_origin|Latitude of natural origin', 0),
    k: num('scale_factor|Scale factor at natural origin', 1),
    fe: num('false_easting|False easting', 0),
    fn: num('false_northing|False northing', 0),
  });
}

/** UTM-sonen (ETRS89) som passer best for et sted i Norden. */
export const utmEpsgFor = (lon) => (lon < 12 ? 25832 : lon < 24 ? 25833 : 25835);
