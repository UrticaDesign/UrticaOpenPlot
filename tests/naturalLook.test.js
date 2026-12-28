// «Tegnemåte» i «Skjell» og «Fjær»: naturtro er standard, enkel er som før, og gamle oppsett endrer seg ikke.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FEATHER_KINDS } from '../core/feathers.js';
import { runPipeline } from '../core/pipeline.js';
import { defaultGlobals as newGlobals } from '../core/settings.js';
import { SHELL_KINDS } from '../core/shells.js';
import { upgradeParams as oldFeathers } from '../generators/feathers.js';
import { defaultParams, getGenerator } from '../generators/index.js';
import { upgradeParams as oldShells } from '../generators/shells.js';

// Testene måler strekene i mønsteret, så de holdes hver for seg i stedet for å bindes til lange linjer
const defaultGlobals = () => ({ ...newGlobals(), penLiftMode: 'ends' });

const draw = (id, params) => {
  const generator = getGenerator(id);
  return runPipeline({ generator, params: { ...defaultParams(generator), ...params }, globals: defaultGlobals(), inputs: { image: null } }).layers.flatMap((l) => l.polylines);
};

for (const [id, kinds] of [['shells', SHELL_KINDS], ['feathers', FEATHER_KINDS]]) {
  test(`${id}: hver art er naturtro på arket, og ulik den enkle`, () => {
    for (const species of kinds) {
      const natural = draw(id, { species });
      const simple = draw(id, { species, look: 'simple' });
      assert.ok(natural.length > 20, species);
      assert.notDeepEqual(natural, simple, species);
      for (const pl of natural) for (const [x, y] of pl) assert.ok(x > 9.9 && y > 9.9 && x < 200.1 && y < 287.1, `${species}: ${x},${y}`);
      assert.deepEqual(draw(id, { species }), natural, `${species} skal bli likt hver gang`);
    }
  });
}

test('oppsett lagret før «Tegnemåte» kom, tegnes med rene linjer', () => {
  for (const upgrade of [oldShells, oldFeathers]) {
    assert.equal(upgrade({ species: 'x' }).look, 'simple');
    assert.equal(upgrade({ look: 'natural' }).look, 'natural');
  }
});
