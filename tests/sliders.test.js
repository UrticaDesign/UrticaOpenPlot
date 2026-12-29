// Skyverne: samme retning overalt, og lagrede verdier som ikke endres av visningen. Detaljnivåene: hvert nivå har en virkning.
import test from 'node:test';
import assert from 'node:assert/strict';
import './tracedAll.js'; // strekene i de sporede tegningene
import { GENERATORS, defaultParams, getGenerator } from '../generators/index.js';
import { GLOBAL_PARAMS, defaultGlobals } from '../core/settings.js';
import { runPipeline } from '../core/pipeline.js';
import { formatShown, fromShown, sliderScale, toShown } from '../core/sliderScale.js';

const ranges = [...GENERATORS.flatMap((g) => g.meta.params.map((d) => [g.meta.id, d])), ...GLOBAL_PARAMS.map((d) => ['globalt', d])].filter(([, d]) => d.type === 'range');

test('alle skyvere har fint og lave tall til venstre, grovt og høye tall til høyre', () => {
  for (const [id, d] of ranges) {
    assert.ok(!('reverse' in d), `${id}.${d.key}: bruk flip (core/sliderScale.js) i stedet for reverse`);
    assert.doesNotMatch(d.label, /(grov|få|færre|store?)\S* ← → (fin|mange|flere|små)/i, `${id}.${d.key}`);
    const s = sliderScale(d);
    assert.ok(s.min < s.max, `${id}.${d.key}`);
    const [left, right] = [s.min, s.max].map((q) => toShown(d, s.fromPos(q)));
    assert.ok(left < right, `${id}.${d.key}: ${left} til venstre, ${right} til høyre`);
  }
});

test('innstillinger der et høyt tall betyr mer detalj, vises snudd', () => {
  // Nye skyvere med disse nøklene må ha flip, ellers står det detaljerte til høyre
  const more = /^(sensitivity|edgeSensitivity|lineSensitivity|photoSensitivity|detailBoost|edgeDetail|fineLines|contourDetail|noiseScale[XY]?|meshDetail|samplesPerLine|stepsPerRotation)$/;
  for (const [id, d] of ranges) if (more.test(d.key) && id !== 'audioWave') assert.ok(d.flip, `${id}.${d.key}`);
});

test('visningen endrer ikke den lagrede verdien', () => {
  for (const [id, d] of ranges.filter(([, e]) => e.flip)) {
    const s = sliderScale(d);
    for (const v of [d.min, d.default, d.max]) {
      assert.ok(Math.abs(s.fromPos(s.toPos(v)) - v) <= 1e-3 * Math.abs(v), `${id}.${d.key} ${v}`);
      assert.ok(Math.abs(fromShown(d, toShown(d, v)) - v) < 1e-9, `${id}.${d.key} ${v}`);
      assert.match(formatShown(d, v), /^\d/);
    }
  }
  assert.ok(Number.isNaN(fromShown({ flip: 360 }, 0)));
});

const levels = (id, extra) => {
  const g = getGenerator(id);
  return g.meta.params.find((d) => d.key === 'detail').options.map((detail) => JSON.stringify(runPipeline({ generator: g, params: { ...defaultParams(g), ...extra, detail }, globals: { ...defaultGlobals(), seed: 5 } }).layers.map((l) => l.polylines)));
};

for (const [id, key, kinds] of [
  ['cones', 'species', ['spruce', 'cedar']],
  ['leafVeins', 'species', ['birch', 'rowan', 'ash', 'maple', 'lily', 'ginkgo', 'chestnut', 'monstera', 'waterlily']],
  ['bark', 'species', ['oak', 'plane', 'cherry', 'beech']],
  ['succulents', 'species', ['echeveria', 'agave', 'barrel', 'pear']],
  ['gills', 'species', ['field', 'bolete', 'hedgehog', 'chanterelle']],
  ['ferns', 'species', ['bracken', 'maleFern', 'ostrichFern', 'hartsTongue']],
  ['wildPlants', 'species', ['nigrumFuchs', 'nigrumFitch', 'dulcamaraFitch', 'tussilagoFuchs', 'thapsusFuchs', 'verbascumNigrumFuchs', 'sambucusFuchs', 'taraxacumFuchs', 'plantagoMajorFuchs', 'plantagoLanceolataFuchs', 'bellisFuchs', 'callunaFuchs', 'fragariaFuchs', 'papaverFuchs', 'cyanusFuchs', 'rubusChamaemorusFD', 'cornusSuecicaFD', 'vacciniumVitisIdaeaFD', 'geraniumSylvaticumFD', 'parisQuadrifoliaFD', 'vacciniumUliginosumFD', 'epilobiumFD', 'maianthemumFD', 'callaFD', 'veronicaChamaedrysFD', 'irisPseudacorusFD', 'anemoneNemorosaFD', 'rosaCaninaFD', 'lychnisFD', 'leucanthemumLindman', 'vacciniumMyrtillusLindman', 'calthaLindman', 'anemoneNemorosaLindman', 'jacobaeaLindman', 'solidagoLindman', 'viburnumLindman', 'primulaVerisLindman', 'ranunculusAcrisLindman', 'hepaticaLindman', 'trolliusLindman', 'aquilegiaLindman', 'oxalisLindman', 'lotusLindman', 'trifoliumPratenseLindman', 'rubusIdaeusLindman', 'rubusSaxatilisLindman', 'lythrumLindman', 'convallariaLindman', 'nartheciumLindman', 'cypripediumLindman']],
  ['nettles', 'species', ['dioicaFuchs', 'urensFuchs', 'urensFitch', 'urensLemaout', 'flowerMale', 'flowerFemale', 'raceme', 'fruit', 'hairs', 'hairTip']],
  ['shells', 'species', ['wentletrap', 'pelican', 'snail', 'nautilus']],
  ['seaUrchins', 'species', ['echinocorys', 'asterias', 'crossaster', 'ophiothrix', 'medusa', 'antedon', 'encrinus', 'pentacrinites']],
  ['skeletons', 'part', ['whole', 'chest', 'fore', 'tail']],
  ['bulbCut', 'kind', ['cabbage', 'onion', 'leek']],
  ['stone', 'kind', ['granite']],
  ['seedHeads', 'species', ['poppy']],
  ['wings', 'species', ['bluehawker', 'banded', 'nettle', 'emperor']],
  ['coats', 'species', ['plains', 'tiger', 'reticulated', 'leopard', 'cheetah']],
  ['scales', 'species', ['adder', 'viviparous', 'chameleon', 'carp', 'salmon']],
  ['turtleShell', 'species', ['hermann', 'radiated', 'slider', 'green', 'loggerhead', 'leatherback']],
  ['combs', 'kind', ['bee', 'waspcomb', 'waspnest', 'waspcut', 'bumble']],
  ['corals', 'kind', ['brain', 'star', 'mushroom', 'staghorn', 'seafan', 'lophelia']],
])
  test(`${id}: hvert detaljnivå gir en egen tegning`, () => {
    for (const kind of kinds) {
      const made = levels(id, { [key]: kind });
      assert.equal(new Set(made).size, made.length, kind);
    }
  });
