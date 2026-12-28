// «🎤 Snakk inn» (core/speech.js): tastaturets diktering på iPad, og ingen feilmelding når teksten er oppfattet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LANGS, t } from '../core/i18n.js';
import { createSpeech, isAppleTouch, NOTES } from '../core/speech.js';

function setup(opts = {}) {
  const log = { notes: [], texts: [], active: [], focused: 0, made: [] };
  class Recognition {
    constructor() { log.made.push(this); }
    start() { this.started = true; if (opts.throws) throw new Error('InvalidStateError'); }
    stop() { this.onerror({ error: 'aborted' }); this.onend(); }
  }
  const input = { value: opts.value ?? '', focus: () => log.focused++, setSelectionRange: (a) => (log.caret = a) };
  const speech = createSpeech({ input, lang: () => 'nb-NO', onText: (t) => log.texts.push(t), onNote: (t) => log.notes.push(t), onActive: (on) => log.active.push(on), Recognition: opts.none ? null : Recognition, dictate: !!opts.dictate });
  return { log, input, speech };
}
const say = (text, isFinal = true) => ({ results: [Object.assign([{ transcript: text }], { isFinal })] });

test('iPad og iPhone kjennes igjen, også når iPad kaller seg Mac', () => {
  assert.ok(isAppleTouch({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X)' }));
  assert.ok(isAppleTouch({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', platform: 'MacIntel', maxTouchPoints: 5 }));
  assert.ok(!isAppleTouch({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', platform: 'MacIntel', maxTouchPoints: 0 }));
  assert.ok(!isAppleTouch({ userAgent: 'Mozilla/5.0 (Windows NT 10.0)', platform: 'Win32', maxTouchPoints: 10 }));
});

test('på iPad åpnes tastaturet med en gang, og talegjenkjenningen som stopper, brukes ikke', () => {
  const { log, speech } = setup({ dictate: true, value: 'Hei verden' });
  speech.toggle();
  assert.equal(log.made.length, 0);
  assert.equal(log.focused, 1);
  assert.equal(log.caret, 10);
  assert.match(log.notes.at(-1), /mikrofonen på tastaturet/);
});

test('teksten legges til det som står, og «aborted» etterpå gir ingen feilmelding', () => {
  const { log, input, speech } = setup({ value: 'Hei' });
  speech.toggle();
  const rec = log.made[0];
  rec.onresult(say('på deg'));
  rec.onerror({ error: 'aborted' });
  rec.onend();
  assert.equal(input.value, 'Hei på deg');
  assert.equal(log.texts.at(-1), 'Hei på deg');
  assert.deepEqual(log.notes, ['']);
  assert.deepEqual(log.active, [true, false]);
});

test('egen stopp er ingen feil, og neste trykk lytter på nytt', () => {
  const { log, speech } = setup();
  speech.toggle();
  speech.toggle();
  assert.deepEqual(log.notes, ['']);
  assert.deepEqual(log.texts, []);
  speech.toggle();
  assert.equal(log.made.length, 2);
});

test('feil gir en beskjed som sier hva som kan gjøres', () => {
  for (const [error, text] of [['aborted', /Ingen tale/], ['no-speech', /Ingen tale/], ['not-allowed', /ikke tillatt/], ['service-not-allowed', /ikke tillatt/], ['network', /network/]]) {
    const { log, speech } = setup();
    speech.toggle();
    log.made[0].onerror({ error });
    log.made[0].onend();
    assert.match(log.notes.at(-1), text, error);
  }
  const broken = setup({ throws: true });
  broken.speech.toggle();
  assert.deepEqual(broken.log.active, [true, false]);
  const none = setup({ none: true });
  none.speech.toggle();
  assert.match(none.log.notes.at(-1), /ikke talegjenkjenning/);
});

test('beskjedene er oversatt til alle språk', () => {
  for (const text of Object.values(NOTES)) for (const l of LANGS.filter((x) => x !== 'nb')) assert.notEqual(t(text, l), text, `${l}: ${text}`);
});
