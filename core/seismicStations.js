// core/seismicStations.js
// Seismografene brukeren kan velge. Alle er i Global Seismographic Network (nettene IU og II), som deler målingene fritt.

/** kode: [nett, navn]. De nordiske og nærmeste står først. */
export const STATIONS = {
  KONO: ['IU', 'Kongsberg, Norge'],
  KBS: ['IU', 'Ny-Ålesund, Svalbard'],
  KEV: ['IU', 'Kevo, Finland'],
  BORG: ['II', 'Borgarfjörður, Island'],
  ESK: ['II', 'Eskdalemuir, Skottland'],
  GRFO: ['IU', 'Gräfenberg, Tyskland'],
  BFO: ['II', 'Schwarzwald, Tyskland'],
  PAB: ['IU', 'San Pablo, Spania'],
  ALE: ['II', 'Alert, Canada (nær Nordpolen)'],
  COLA: ['IU', 'Fairbanks, Alaska'],
  HRV: ['IU', 'Harvard, USA'],
  ANMO: ['IU', 'Albuquerque, USA'],
  POHA: ['IU', 'Hawaii'],
  MAJO: ['IU', 'Matsushiro, Japan'],
  GUMO: ['IU', 'Guam, Stillehavet'],
  NNA: ['II', 'Ñaña, Peru'],
  SUR: ['II', 'Sutherland, Sør-Afrika'],
  CTAO: ['IU', 'Charters Towers, Australia'],
  SNZO: ['IU', 'Wellington, New Zealand'],
  CASY: ['IU', 'Casey, Antarktis'],
};
