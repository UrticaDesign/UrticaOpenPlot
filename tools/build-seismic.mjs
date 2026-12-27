// tools/build-seismic.mjs
// Lager core/seismicArchive.js: kjente jordskjelv som ligger i programmet, så de kan tegnes uten nett.
// Målingene er hentet fra EarthScope og bare gjort mindre (se core/seismicTrace.js). Krever nett:
//   node tools/build-seismic.mjs        (bak en mellomtjener: NODE_USE_ENV_PROXY=1 node …)

import fs from 'node:fs';
import { fetchTrace } from '../core/seismicFetch.js';
import { packTrace } from '../core/seismicTrace.js';

// time: når jordskjelvet startet (UTC) og styrken, fra USGS' jordskjelvkatalog. from og lengthMin: tidsrommet som tegnes.
const LIST = [
  ['kobe', '1995-01-16', '20:46:52', 6.9, 'KONO', '20:45', 120],
  ['sumatra', '2004-12-26', '00:58:53', 9.1, 'KONO', '00:58', 120],
  ['svalbard', '2008-02-21', '02:46:17', 6.1, 'KBS', '02:46', 20],
  ['skaane', '2008-12-16', '05:20:01', 4.3, 'KONO', '05:20', 10],
  ['haiti', '2010-01-12', '21:53:10', 7, 'KONO', '21:53', 120],
  ['chile', '2010-02-27', '06:34:11', 8.8, 'KONO', '06:34', 120],
  ['tohoku', '2011-03-11', '05:46:24', 9.1, 'KONO', '05:46', 120],
  ['dagmar', '2011-12-26', '', null, 'KONO', '00:00', 120],
  ['janmayen', '2012-08-30', '13:43:25', 6.8, 'KONO', '13:43', 60],
  ['nepal', '2015-04-25', '06:11:25', 7.8, 'KONO', '06:11', 120],
  ['tyrkia', '2023-02-06', '01:17:34', 7.8, 'KONO', '01:17', 120],
  ['myanmar', '2025-03-28', '06:20:52', 7.7, 'KONO', '06:20', 120],
  ['kamtsjatka', '2025-07-29', '23:24:52', 8.8, 'KONO', '23:24', 120],
];

const rows = [];
for (const [id, day, time, magnitude, station, startTime, lengthMin] of LIST) {
  const trace = await fetchTrace({ station, day, startTime, lengthMin });
  const { z, n, e, rate, start } = packTrace(trace);
  if (!n || !e) throw new Error(`${id}: mangler en retning`);
  rows.push(`  ${id}: ${JSON.stringify({ station, day, time, magnitude, start, rate, z, n, e })},`);
  console.log(id, trace.z.length);
}
fs.writeFileSync(
  new URL('../core/seismicArchive.js', import.meta.url),
  `// Laget av tools/build-seismic.mjs. Ikke rediger for hånd.
// Ekte målinger fra Global Seismographic Network (nettet IU, https://doi.org/10.7914/SN/IU), hentet fra EarthScope
// (https://docs.earthscope.org/sponsored-open-data). Lisens CC BY 4.0: https://creativecommons.org/licenses/by/4.0/
// Endret: utsnitt, færre verdier i sekundet og skalert til heltall. Tid og styrke: USGS' jordskjelvkatalog.
export const ARCHIVE = {
${rows.join('\n')}
};
`,
);
