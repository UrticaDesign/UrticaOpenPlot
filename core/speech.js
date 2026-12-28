// core/speech.js
// «🎤 Snakk inn»: tale til tekst i et tekstfelt.
//
// På datamaskin brukes nettleserens talegjenkjenning (Chrome, Edge, Safari). På iPad og iPhone stopper den ofte
// med «aborted» uten å ha hørt noe, både i Safari, i andre nettlesere og når appen ligger på Hjem-skjermen
// (https://bugs.webkit.org/show_bug.cgi?id=321436 og https://bugs.webkit.org/show_bug.cgi?id=225298).
// Der åpner knappen i stedet tastaturet, der mikrofonknappen (diktering) skriver rett i feltet.

export const NOTES = {
  dictate: 'Trykk på mikrofonen på tastaturet og snakk. Teksten kommer i feltet. Mangler mikrofonen, slår du på diktering i Innstillinger på enheten, under Generelt og Tastatur.',
  missing: 'Denne nettleseren har ikke talegjenkjenning. På iPad: trykk i tekstfeltet og bruk mikrofonknappen på tastaturet (diktering). På PC: bruk Chrome eller Edge.',
  denied: 'Mikrofonen er ikke tillatt her. Gi nettleseren lov til å bruke mikrofonen, eller skriv teksten. På iPad: trykk i tekstfeltet og bruk mikrofonknappen på tastaturet (diktering).',
  silent: 'Ingen tale ble oppfattet. Prøv en gang til, eller skriv teksten.',
};

/** iPad, iPhone og iPod. En iPad kaller seg Mac, men har berøringsskjerm. */
export const isAppleTouch = (nav = globalThis.navigator) => /iPad|iPhone|iPod/.test(nav?.userAgent ?? '') || (nav?.platform === 'MacIntel' && nav.maxTouchPoints > 1);

/**
 * Styrer inntalingen til ett tekstfelt. Kall toggle() rett i trykket på knappen, ellers åpnes ikke tastaturet på iPad.
 * input: feltet. lang(): språket som snakkes. onText(tekst): teksten er ferdig. onNote(tekst): beskjed til brukeren.
 * onActive(på): om det lyttes nå.
 */
export function createSpeech({ input, lang, onText, onNote, onActive, Recognition = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition, dictate = isAppleTouch() }) {
  let rec = null;
  const listen = () => {
    const mine = new Recognition();
    const before = input.value.trim();
    const start = input.value;
    let heard = false;
    let stopped = false;
    let failed = false;
    mine.lang = lang();
    mine.interimResults = true;
    mine.continuous = false;
    mine.onresult = (e) => {
      const said = Array.from(e.results, (r) => r[0].transcript).join(' ').trim();
      if (!said) return;
      heard = true;
      input.value = before ? `${before} ${said}` : said;
      if (e.results[e.results.length - 1].isFinal) onText(input.value);
    };
    mine.onerror = (e) => {
      failed = true;
      // «aborted» kommer også når brukeren selv stopper, og etter at teksten er oppfattet
      const quiet = e.error === 'aborted' || e.error === 'no-speech';
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') onNote(NOTES.denied);
      else if (!quiet) onNote(`Talegjenkjenningen stoppet (${e.error}).`);
      else if (!heard && !stopped) onNote(NOTES.silent);
    };
    mine.onend = () => {
      rec = null;
      onActive(false);
      if (input.value !== start) onText(input.value);
      else if (!failed && !stopped) onNote(NOTES.silent);
    };
    rec = { stop: () => { stopped = true; mine.stop(); } };
    onNote('');
    onActive(true);
    try {
      mine.start();
    } catch {
      rec = null;
      onActive(false);
      onNote(NOTES.silent);
    }
  };
  return {
    toggle() {
      if (rec) rec.stop();
      else if (dictate || !Recognition) {
        onNote(dictate ? NOTES.dictate : NOTES.missing);
        input.focus();
        // Diktert tekst legges til etter det som står der
        input.setSelectionRange?.(input.value.length, input.value.length);
      } else listen();
    },
  };
}
