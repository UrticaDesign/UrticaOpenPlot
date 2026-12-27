// core/tideHarbours.js
// Tidevannet på åtte steder i Norge: høyden i cm og forsinkelsen i grader for hver syklus, regnet for norsk normaltid.
// Kilde: © Kartverket, CC BY 4.0, https://vannstand.kartverket.no/tideapi_no.html (hentet 27. desember 2026).
// station er koden til målestasjonen. Bare de sju største syklusene fra månen og solen er med, og været er ikke med.
// Mot Kartverkets egne tabeller er avviket rundt 5 % av forskjellen mellom flo og fjære, og rundt 15 % i Oslo, der tidevannet er lite.
// Ikke for bruk til sjøs.

const NAMES = ['M2', 'S2', 'N2', 'K2', 'K1', 'O1', 'M4'];

export const HARBOURS = {
  oslo: { name: 'Oslo', station: 'OSL', cm: [[14.82, 157.26], [3.51, 102.82], [3.53, 109.05], [0.88, 96.53], [0.4, 150.85], [2.34, 297.82], [2.41, 31.05]] },
  stavanger: { name: 'Stavanger', station: 'SVG', cm: [[15.77, 302.45], [7.01, 354.49], [2.76, 287.18], [2.02, 351.17], [1.65, 188.68], [1.7, 21.54], [0.83, 296.85]] },
  bergen: { name: 'Bergen', station: 'BGO', cm: [[45.36, 312.52], [16.31, 353.83], [8.85, 290.28], [4.67, 351.69], [3.39, 178.98], [3.09, 25.52], [0.96, 311.29]] },
  trondheim: { name: 'Trondheim', station: 'TRD', cm: [[92.6, 335.41], [32.35, 14.69], [18.59, 311.92], [9.11, 12.19], [6.54, 181.94], [5.2, 50.69], [5.38, 295.64]] },
  lofoten: { name: 'Lofoten', station: 'KAB', cm: [[93.11, 4.31], [32.69, 44.69], [18.98, 339.85], [9.23, 42.36], [10.88, 211.06], [3.6, 59.82], [3.59, 337.65]] },
  tromso: { name: 'Tromsø', station: 'TOS', cm: [[84.25, 29.55], [27.54, 73.32], [17.19, 5.89], [7.74, 70.8], [7.05, 224.02], [3.88, 65.37], [0.73, 276.06]] },
  nordkapp: { name: 'Nordkapp', station: 'HVG', cm: [[87.04, 82.63], [25.1, 123.19], [18.95, 54.96], [7.09, 121.42], [9.1, 245.61], [2.97, 71.56], [0.71, 338.09]] },
  svalbard: { name: 'Svalbard', station: 'NYA', cm: [[45.71, 32.92], [17.06, 79.61], [8.97, 7.29], [4.86, 77.65], [6.28, 264.11], [2.21, 105.23], [0.16, 160.31]] },
};

/** Høydene og forsinkelsene slik tideHeight vil ha dem. */
export function harbourTide(id) {
  const { cm } = HARBOURS[id] || HARBOURS.bergen;
  return { heights: Object.fromEntries(NAMES.map((n, i) => [n, cm[i][0]])), lags: Object.fromEntries(NAMES.map((n, i) => [n, cm[i][1]])) };
}
