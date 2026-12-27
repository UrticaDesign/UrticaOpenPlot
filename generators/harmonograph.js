// generators/harmonograph.js
// Harmonograf (Kategori 13 #1): 2, 3 eller 4 dempede pendler. To sidependler (x og y), en tredje
// pendel som beveger bordet, og valgfritt et roterende bord. Musikalske intervaller med litt
// avstemming gir den langsomme fasevandringen. I den twin-elliptiske går begge pendlene i ellipser, og en liten
// pendel henger under den store.

import { splitIntoLayers, fitToBounds, trimToCrossings, TAU, DEG } from '../core/machine.js';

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

export const meta = {
  id: 'harmonograph',
  name: 'Harmonograf',
  category: 'Tegnemaskiner',
  seedless: true, // samme tegning uansett seed
  presets: INTERVALS,
  params: [
    { key: 'pendulumType', label: 'Pendler', type: 'select', options: ['lateral-2', 'lateral-3', 'rotary-4', 'twin-elliptic'], labels: { 'lateral-2': '2 sidependler', 'lateral-3': '3 pendler (bordet svinger)', 'rotary-4': '4 pendler (roterende bord)', 'twin-elliptic': 'Twin-elliptisk (en pendel under en pendel)' }, default: 'lateral-3' },
    { key: 'intervalPreset', label: 'Intervall', type: 'select', options: ['unison', 'octave', 'fifth', 'fourth', 'third', 'custom'], labels: { unison: 'Unison 1:1', octave: 'Oktav 2:1', fifth: 'Kvint 3:2', fourth: 'Kvart 4:3', third: 'Stor ters 5:4', custom: 'Egne frekvenser' }, default: 'fifth', preset: true, showIf: SIDEWAYS },
    { key: 'freqX1', diceStep: 1, noRandom: true, label: 'Frekvens x, pendel 1', type: 'range', min: 1, max: 8, step: 0.001, default: 3, showIf: SIDEWAYS },
    { key: 'freqY1', diceStep: 1, noRandom: true, label: 'Frekvens y, pendel 1', type: 'range', min: 1, max: 8, step: 0.001, default: 2, showIf: SIDEWAYS },
    { key: 'freqX2', diceStep: 1, noRandom: true, label: 'Frekvens x, pendel 2', type: 'range', min: 1, max: 8, step: 0.001, default: 2, showIf: { pendulumType: THREE } },
    { key: 'freqY2', diceStep: 1, noRandom: true, label: 'Frekvens y, pendel 2', type: 'range', min: 1, max: 8, step: 0.001, default: 3, showIf: { pendulumType: THREE } },
    { key: 'detune', diceMin: 0.002, diceMax: 0.01, label: 'Avstemming', type: 'range', min: 0, max: 0.05, step: 0.0005, default: 0.006 },
    { key: 'ampX1', label: 'Utslag x1', type: 'range', min: 0, max: 1, step: 0.01, default: 1, showIf: SIDEWAYS },
    { key: 'ampY1', label: 'Utslag y1', type: 'range', min: 0, max: 1, step: 0.01, default: 1, showIf: SIDEWAYS },
    { key: 'ampX2', label: 'Utslag x2', type: 'range', min: 0, max: 1, step: 0.01, default: 0.5, showIf: { pendulumType: THREE } },
    { key: 'ampY2', label: 'Utslag y2', type: 'range', min: 0, max: 1, step: 0.01, default: 0.5, showIf: { pendulumType: THREE } },
    { key: 'phaseX1', diceStep: 15, label: 'Fase x1 (°)', type: 'range', min: 0, max: 360, step: 1, default: 0, showIf: { randomPhases: false, pendulumType: '!twin-elliptic' } },
    { key: 'phaseY1', diceStep: 15, label: 'Fase y1 (°)', type: 'range', min: 0, max: 360, step: 1, default: 90, showIf: { randomPhases: false, pendulumType: '!twin-elliptic' } },
    { key: 'phaseX2', diceStep: 15, label: 'Fase x2 (°)', type: 'range', min: 0, max: 360, step: 1, default: 45, showIf: { randomPhases: false, pendulumType: THREE } },
    { key: 'phaseY2', diceStep: 15, label: 'Fase y2 (°)', type: 'range', min: 0, max: 360, step: 1, default: 0, showIf: { randomPhases: false, pendulumType: THREE } },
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
  const pl = new Array(steps + 1);
  for (let i = 0; i <= steps; i++) {
    const t = i * p.dt;
    const e = Math.exp(-d * t);
    let x = p.ampX1 * Math.sin(w(p.freqX1) * t + px1) * e;
    let y = p.ampY1 * Math.sin(w(p.freqY1) * det * t + py1) * e;
    if (three) {
      // Den tredje pendelen beveger bordet i begge retninger (litt avstemt den også)
      const e2 = Math.exp(-d * 1.3 * t);
      x += p.ampX2 * Math.sin(w(p.freqX2) * (2 - det) * t + px2) * e2;
      y += p.ampY2 * Math.sin(w(p.freqY2) * t + py2) * e2;
    }
    if (twin) {
      const [wa, wb, e2] = [w(p.swingsBig) * det * t, w(p.swingsSmall) * t + px2, Math.exp(-d * 1.3 * t)];
      x = Math.sin(wa + px1) * e + p.smallSize * Math.sin(wb) * e2;
      y = p.ellipseBig * Math.cos(wa + px1) * e + p.smallSize * p.ellipseSmall * (p.against === 'same' ? 1 : -1) * Math.cos(wb) * e2;
    }
    if (turns) {
      const a = (TAU * turns * t) / p.durationSec;
      const c = Math.cos(a);
      const s = Math.sin(a);
      [x, y] = [x * c - y * s, x * s + y * c];
    }
    pl[i] = [x, y];
  }
  const [fitted] = fitToBounds([p.endsOnLine === false ? pl : trimToCrossings(pl)], b);
  return splitIntoLayers(fitted, p.splitTimeToLayers, 'Pendelbane');
}
