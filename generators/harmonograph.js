// generators/harmonograph.js
// Harmonograf (Kategori 13 #1): 2, 3 eller 4 dempede pendler. To sidependler (x og y), en tredje
// pendel som beveger bordet, og valgfritt et roterende bord. Musikalske intervaller med litt
// avstemming gir den langsomme fasevandringen. I den twin-elliptiske går begge pendlene i ellipser, og en liten
// pendel henger under den store.
// «Flere bevegelser»: bølgende utslag, skrå svingning og glidende frekvens kommer fra UrticaOpenHarmonograph. I tillegg kan
// svingeplanet dreie, to pendler bytte på å svinge, arket gli og svingningen bremses av tørr friksjon. Alle er av som standard.

import { splitIntoLayers, fitToBounds, trimToCrossings, spin, TAU, DEG } from '../core/machine.js';

const INTERVALS = {
  unison: { freqX1: 2, freqY1: 2, freqX2: 2, freqY2: 2 },
  octave: { freqX1: 2, freqY1: 1, freqX2: 1, freqY2: 2 },
  fifth: { freqX1: 3, freqY1: 2, freqX2: 2, freqY2: 3 },
  fourth: { freqX1: 4, freqY1: 3, freqX2: 3, freqY2: 4 },
  third: { freqX1: 5, freqY1: 4, freqX2: 4, freqY2: 5 },
};

const SIDEWAYS = { pendulumType: '!twin-elliptic' };
const THREE = ['lateral-3', 'rotary-4'];
const TWIN = { pendulumType: 'twin-elliptic' };

const STARTS = [
  { name: 'Klassisk kvint', params: {} },
  { name: 'Blomst med blader', params: { pendulumType: 'lateral-2', intervalPreset: 'unison', waveDepthPct: 60, waveRate: 5.03, detune: 0, durationSec: 200 } },
  { name: 'Skrå oktav', params: { pendulumType: 'lateral-2', intervalPreset: 'octave', skewDeg: 50, phaseX1: 30 } },
  { name: 'Sirkel som glir over', params: { pendulumType: 'lateral-2', intervalPreset: 'unison', glide: 1.5, detune: 0 } },
  { name: 'Svingeplan som dreier', params: { pendulumType: 'lateral-2', intervalPreset: 'unison', planeTurns: 0.5, ampY1: 0.3, detune: 0 } },
  { name: 'Pendler som bytter på', params: { pendulumType: 'lateral-2', intervalPreset: 'unison', swaps: 1, detune: 0 } },
  { name: 'Langt bånd', params: { pendulumType: 'lateral-2', intervalPreset: 'unison', slidePct: 150, detune: 0.004 } },
  { name: 'Jevne ringer', params: { pendulumType: 'lateral-2', intervalPreset: 'unison', brake: 'friction', damping: 0.015, detune: 0.001 } },
];

export const meta = {
  id: 'harmonograph',
  name: 'Harmonograf',
  category: 'Tegnemaskiner',
  seedless: true, // samme tegning uansett seed
  presets: INTERVALS,
  series: () => ['glide', [-3, -2.5, -2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 2.5, 3]],
  starts: STARTS,
  params: [
    { key: 'pendulumType', label: 'Pendler', type: 'select', options: ['lateral-2', 'lateral-3', 'rotary-4', 'twin-elliptic'], labels: { 'lateral-2': '2 sidependler', 'lateral-3': '3 pendler (bordet svinger)', 'rotary-4': '4 pendler (roterende bord)', 'twin-elliptic': 'Twin-elliptisk (en pendel under en pendel)' }, default: 'lateral-3' },
    { key: 'intervalPreset', label: 'Intervall', type: 'select', options: ['unison', 'octave', 'fifth', 'fourth', 'third', 'custom'], labels: { unison: 'Unison 1:1', octave: 'Oktav 2:1', fifth: 'Kvint 3:2', fourth: 'Kvart 4:3', third: 'Stor ters 5:4', custom: 'Egne frekvenser' }, default: 'fifth', preset: true, showIf: SIDEWAYS },
    { key: 'detune', diceMin: 0.002, diceMax: 0.01, label: 'Avstemming', type: 'range', min: 0, max: 0.05, step: 0.0005, default: 0.006 },
    { key: 'randomPhases', label: 'Tilfeldige faser (fra seed)', type: 'checkbox', default: false },
    { key: 'swingsBig', diceStep: 1, label: 'Svingninger, den store pendelen', type: 'range', min: 1, max: 9, step: 0.01, default: 2, showIf: TWIN },
    { key: 'swingsSmall', diceStep: 1, label: 'Svingninger, den lille pendelen', type: 'range', min: 1, max: 12, step: 0.01, default: 5, showIf: TWIN },
    { key: 'smallSize', label: 'Utslag på den lille pendelen', type: 'range', min: 0, max: 1.5, step: 0.01, default: 0.55, showIf: TWIN },
    { key: 'ellipseBig', label: 'Hvor rund den store ellipsen er', type: 'range', min: 0, max: 1, step: 0.01, default: 0.85, showIf: TWIN },
    { key: 'ellipseSmall', label: 'Hvor rund den lille ellipsen er', type: 'range', min: 0, max: 1, step: 0.01, default: 0.9, showIf: TWIN },
    { key: 'against', label: 'Pendlene går', type: 'select', options: ['opposite', 'same'], labels: { opposite: 'Motsatt vei (løkkene kommer ytterst)', same: 'Samme vei (løkkene kommer innerst)' }, default: 'opposite', showIf: TWIN, help: 'Motsatt vei gir like mange løkker som summen av svingningene. Samme vei gir forskjellen.' },
    { key: 'rotaryTableSpeed', label: 'Bordets rotasjon (runder)', type: 'range', min: 0, max: 2, step: 0.01, default: 0.3, showIf: { pendulumType: 'rotary-4' } },
    { key: 'damping', diceMin: 0.0025, diceMax: 0.007, label: 'Demping', type: 'range', min: 0.0005, max: 0.02, step: 0.0005, default: 0.004 },
    { key: 'durationSec', diceMin: 130, diceMax: 240, label: 'Varighet (sekunder)', type: 'range', min: 30, max: 300, step: 1, default: 160 },
    { type: 'heading', fold: true, label: 'Flere bevegelser' },
    { key: 'waveDepthPct', label: 'Bølgende utslag (0 = av; %)', type: 'range', min: 0, max: 90, step: 1, default: 0, help: 'Utslaget vokser og krymper hele tiden, så kanten får blader eller tegningen får ringer.' },
    { key: 'waveRate', label: 'Bølger per svingning', type: 'range', min: 0.02, max: 12, step: 0.01, default: 3, showIf: { waveDepthPct: '!0' }, help: 'Hele tall gir blader. Litt over eller under et helt tall får bladene til å vri seg. Godt under 1 gir ringer.' },
    { key: 'skewDeg', label: 'Skrå svingning: vinkelen mellom retningene (90 = rett; °)', type: 'range', min: 30, max: 150, step: 1, default: 90, help: 'Pendlene svinger vanligvis i rett vinkel på hverandre. En annen vinkel gir en skjev figur.' },
    { key: 'glide', label: 'Glidende frekvens (0 = av; svingninger)', type: 'range', min: -5, max: 5, step: 0.05, default: 0, help: 'Hvor mange svingninger den ene pendelen vinner eller taper underveis. Figuren glir over i nye former, og fortere mot slutten.' },
    { key: 'planeTurns', label: 'Svingeplanet dreier (0 = av; runder)', type: 'range', min: -2, max: 2, step: 0.01, default: 0, help: 'Som i en fri pendel: retningen dreier fort mens utslaget er stort, og saktere når pendelen roer seg.' },
    { key: 'swaps', label: 'Pendlene bytter på (0 = av; ganger)', type: 'range', min: 0, max: 12, step: 0.5, default: 0, help: 'To pendler som henger sammen, gir svingningen til hverandre: når den ene står nesten stille, svinger den andre mest.' },
    { key: 'slidePct', label: 'Arket glir under pennen (0 = av; % av figuren)', type: 'range', min: 0, max: 300, step: 1, default: 0, help: 'Arket flyttes jevnt mens pendelen svinger, så figuren trekkes ut til et langt bånd.' },
    { key: 'slideDeg', label: 'Retningen arket glir (°)', type: 'range', min: 0, max: 360, step: 1, default: 90, showIf: { slidePct: '!0' }, help: '0 er bortover og 90 er nedover.' },
    { key: 'brake', label: 'Pendelen bremses av', type: 'select', options: ['air', 'friction'], labels: { air: 'Luft (linjene blir tettere innover)', friction: 'Tørr friksjon (jevn avstand mellom linjene)' }, default: 'air' },
    { type: 'heading', fold: true, label: 'Frekvenser, utslag og faser', showIf: SIDEWAYS },
    { key: 'freqX1', diceStep: 1, noRandom: true, label: 'Frekvens x, pendel 1', type: 'range', min: 1, max: 8, step: 0.001, default: 3, showIf: SIDEWAYS },
    { key: 'freqY1', diceStep: 1, noRandom: true, label: 'Frekvens y, pendel 1', type: 'range', min: 1, max: 8, step: 0.001, default: 2, showIf: SIDEWAYS },
    { key: 'freqX2', diceStep: 1, noRandom: true, label: 'Frekvens x, pendel 2', type: 'range', min: 1, max: 8, step: 0.001, default: 2, showIf: { pendulumType: THREE } },
    { key: 'freqY2', diceStep: 1, noRandom: true, label: 'Frekvens y, pendel 2', type: 'range', min: 1, max: 8, step: 0.001, default: 3, showIf: { pendulumType: THREE } },
    { key: 'ampX1', label: 'Utslag x1', type: 'range', min: 0, max: 1, step: 0.01, default: 1, showIf: SIDEWAYS },
    { key: 'ampY1', label: 'Utslag y1', type: 'range', min: 0, max: 1, step: 0.01, default: 1, showIf: SIDEWAYS },
    { key: 'ampX2', label: 'Utslag x2', type: 'range', min: 0, max: 1, step: 0.01, default: 0.5, showIf: { pendulumType: THREE } },
    { key: 'ampY2', label: 'Utslag y2', type: 'range', min: 0, max: 1, step: 0.01, default: 0.5, showIf: { pendulumType: THREE } },
    { key: 'phaseX1', diceStep: 15, label: 'Fase x1 (°)', type: 'range', min: 0, max: 360, step: 1, default: 0, showIf: { randomPhases: false, pendulumType: '!twin-elliptic' } },
    { key: 'phaseY1', diceStep: 15, label: 'Fase y1 (°)', type: 'range', min: 0, max: 360, step: 1, default: 90, showIf: { randomPhases: false, pendulumType: '!twin-elliptic' } },
    { key: 'phaseX2', diceStep: 15, label: 'Fase x2 (°)', type: 'range', min: 0, max: 360, step: 1, default: 45, showIf: { randomPhases: false, pendulumType: THREE } },
    { key: 'phaseY2', diceStep: 15, label: 'Fase y2 (°)', type: 'range', min: 0, max: 360, step: 1, default: 0, showIf: { randomPhases: false, pendulumType: THREE } },
    { type: 'heading', fold: true, label: 'Streken' },
    { key: 'dt', noRandom: true, label: 'Tidssteg', type: 'range', min: 0.005, max: 0.05, step: 0.001, default: 0.01 },
    { key: 'endsOnLine', label: 'Endene stopper på en linje de krysser', type: 'checkbox', default: true, help: 'Starten og slutten klippes der banen krysser seg selv, så ingen ender henger løst ute i luften.' },
    { key: 'splitTimeToLayers', label: 'Del i pennelag over tid', type: 'range', min: 1, max: 4, step: 1, default: 1 },
  ],
};

export function generate({ boundsMm: b, params: p, rng }) {
  const twin = p.pendulumType === 'twin-elliptic';
  const three = THREE.includes(p.pendulumType);
  const rotary = p.pendulumType === 'rotary-4';
  const ph = (deg) => (p.randomPhases ? rng.range(0, TAU) : deg * DEG);
  const [px1, py1, px2, py2] = [ph(p.phaseX1), ph(p.phaseY1), ph(p.phaseX2), ph(p.phaseY2)];
  const d = p.damping;
  const det = 1 + p.detune;
  // Frekvensene er i svingninger per 10 sekunder, slik at varigheten gir passe mange runder
  const w = (f) => (TAU * f) / 10;
  const steps = Math.min(60000, Math.ceil(p.durationSec / p.dt));
  const turns = rotary ? p.rotaryTableSpeed : 0;
  const T = p.durationSec;
  // Luft bremser mest når farten er stor. Tørr friksjon tar like mye for hver svingning, og ender med det samme utslaget.
  const fade = (k, t) => (p.brake === 'friction' ? 1 - (1 - Math.exp(-k * T)) * (t / T) : Math.exp(-k * t));
  const wave = (p.waveDepthPct ?? 0) / 100;
  const skew = (p.skewDeg ?? 90) * DEG;
  const [kx, ky] = p.skewDeg === 90 ? [0, 1] : [Math.cos(skew), Math.sin(skew)];
  const turned = (t) => (d > 0 ? (1 - Math.exp(-2 * d * t)) / (1 - Math.exp(-2 * d * T)) : t / T);
  const pl = new Array(steps + 1);
  for (let i = 0; i <= steps; i++) {
    const t = i * p.dt;
    // Bølgende utslag: bølgene telles per svingning, så hele tall gir faste blader
    const g = wave ? 1 - wave * (0.5 - 0.5 * Math.cos(w(p.waveRate * (twin ? p.swingsBig : p.freqX1)) * t)) : 1;
    const e = fade(d, t) * g;
    const e2 = fade(d * 1.3, t) * g;
    // Glidende frekvens: endres jevnt, så fasen vokser med kvadratet av tiden
    const glide = p.glide ? TAU * p.glide * (t / T) ** 2 : 0;
    // Pendler som henger sammen: den ene har mest når den andre har minst
    const [mine, yours] = p.swaps ? [Math.cos((Math.PI * p.swaps * t) / T), Math.sin((Math.PI * p.swaps * t) / T)] : [1, 1];
    let x;
    let y;
    if (twin) {
      const wa = w(p.swingsBig) * det * t + px1;
      x = Math.sin(wa) * e * mine;
      y = p.ellipseBig * Math.cos(wa) * e * mine;
    } else {
      x = p.ampX1 * Math.sin(w(p.freqX1) * t + px1) * e * mine;
      y = p.ampY1 * Math.sin(w(p.freqY1) * det * t + py1 + glide) * e * (three ? mine : yours);
    }
    if (ky !== 1) [x, y] = [x + y * kx, y * ky];
    if (three) {
      // Den tredje pendelen beveger bordet i begge retninger (litt avstemt den også)
      x += p.ampX2 * Math.sin(w(p.freqX2) * (2 - det) * t + px2) * e2 * yours;
      y += p.ampY2 * Math.sin(w(p.freqY2) * t + py2) * e2 * yours;
    }
    if (twin) {
      const wb = w(p.swingsSmall) * t + px2 + glide;
      x += p.smallSize * Math.sin(wb) * e2 * yours;
      y += p.smallSize * p.ellipseSmall * (p.against === 'same' ? 1 : -1) * Math.cos(wb) * e2 * yours;
    }
    const a = (turns ? (TAU * turns * t) / T : 0) + (p.planeTurns ? TAU * p.planeTurns * turned(t) : 0);
    pl[i] = a ? spin([x, y], a) : [x, y];
  }
  if (p.slidePct) {
    // Arket glir jevnt: avstanden måles mot bredden på figuren
    const reach = 2 * Math.max(...[0, 1].map((k) => pl.reduce((m, q) => Math.max(m, Math.abs(q[k])), 0)));
    const far = (reach * p.slidePct) / 100;
    pl.forEach((q, i) => {
      q[0] += (far * Math.cos(p.slideDeg * DEG) * i) / steps;
      q[1] += (far * Math.sin(p.slideDeg * DEG) * i) / steps;
    });
  }
  const [fitted] = fitToBounds([p.endsOnLine === false ? pl : trimToCrossings(pl)], b);
  return splitIntoLayers(fitted, p.splitTimeToLayers, 'Pendelbane');
}
