// core/shadeIdeasDialog.js
// Vinduet «Skygge til dette designet»: tegner forslagene fra core/shadeIdeas.js på det valgte designet, og bruker det som trykkes på.

import { addLangPicks } from './langPick.js';
import { inkOf, judgeIdea, measureDesign, shadeIdeas, withShade } from './shadeIdeas.js';
import { PlotWorkerClient } from './workerClient.js';

const PER_ROUND = 6;

/**
 * request(): oppdraget som laget tegningen, eller null. metaOf(id): meta for algoritmen.
 * draw(layers, paper): forhåndsbildet som canvas. apply(globals): bruker valget.
 */
export function createShadeIdeas({ request, metaOf, draw, apply }) {
  let run = 0; // øker når vinduet lukkes eller fylles på nytt, så gamle svar ikke havner i det
  let clients = [];
  let back = null;
  const el = (tag, props = {}, ...children) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...children);
    return e;
  };
  const close = el('button', { type: 'button', textContent: '✕', title: 'Lukk' });
  const status = el('p', { className: 'muted' });
  status.setAttribute('role', 'status');
  const grid = el('div', { className: 'shade-ideas' });
  const more = el('button', { type: 'button', textContent: 'Vis flere forslag', hidden: true });
  const box = el('div', { className: 'compare-box' }, el('div', { className: 'compare-head' }, el('strong', { id: 'shade-ideas-title', textContent: 'Skygge til dette designet' }), close), status, grid, el('div', { className: 'compare-foot' }, more));
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-labelledby', 'shade-ideas-title');
  const modal = el('div', { id: 'shade-ideas-modal', className: 'compare-modal', hidden: true }, box);
  document.body.append(modal);
  addLangPicks(modal);

  const stop = () => {
    run++;
    for (const c of clients) {
      c.cancel();
      c.killWorker();
    }
    clients = [];
  };
  const hide = () => {
    if (modal.hidden) return;
    stop();
    modal.hidden = true;
    back?.focus?.();
  };
  close.addEventListener('click', hide);
  modal.addEventListener('click', (e) => e.target === modal && hide());
  document.addEventListener('keydown', (e) => e.key === 'Escape' && hide());

  function card(idea, result) {
    const pic = draw(result.layers.filter((l) => !l.screenOnly), result.paper);
    const min = Math.max(1, Math.round((result.stats?.total?.seconds ?? 0) / 60));
    const b = el('button', { type: 'button', className: 'shade-idea' }, pic, el('strong', { textContent: idea.name }), el('span', { className: 'muted', textContent: `Omtrent ${min} min å tegne` }));
    b.addEventListener('click', () => {
      hide();
      apply(idea.globals);
    });
    return b;
  }

  async function open() {
    const req = request();
    if (!req) return;
    stop();
    const mine = run;
    back = document.activeElement;
    grid.replaceChildren();
    more.hidden = true;
    status.textContent = 'Måler flatene i tegningen …';
    modal.hidden = false;
    close.focus();
    clients = [new PlotWorkerClient(), new PlotWorkerClient()];
    let queue = [];
    let m;
    let b;
    let bareInk = 0;
    const alive = () => mine === run;
    const render = (client, globals, bare) => client.run(withShade(req, globals, metaOf, bare));
    try {
      const bare = await render(clients[0], {}, true);
      if (!alive()) return;
      const { margins, widthMm, heightMm } = bare.paper;
      b = { x: margins.left, y: margins.top, w: widthMm - margins.left - margins.right, h: heightMm - margins.top - margins.bottom };
      m = measureDesign(bare.layers, req.globals, b);
      // Fyll og håndstrek er med i forslagene, men ikke i målingen
      bareInk = inkOf((await render(clients[0], { advSource: 'none' })).layers);
      if (!alive()) return;
      queue = shadeIdeas(m, req.globals);
    } catch (err) {
      if (alive()) fail(err);
      return;
    }

    /** Tegner ett forslag, og en gang til med større avstand hvis det ble for tett. */
    async function attempt(client, idea) {
      const first = await render(client, idea.globals);
      const { ok, retry } = judgeIdea(idea, m, inkOf(first.layers) - bareInk, b);
      if (!ok) return null;
      return retry ? [retry, await render(client, retry.globals)] : [idea, first];
    }
    async function round() {
      more.hidden = true;
      status.textContent = 'Tegner forslag som passer til designet …';
      let left = PER_ROUND;
      await Promise.all(clients.map(async (client) => {
        while (alive() && queue.length && left > 0) {
          left--;
          const got = await attempt(client, queue.shift()).catch((err) => {
            if (!err?.cancelled) console.warn('[penplotter] Skyggeforslag feilet:', err);
            return null;
          });
          if (!alive()) return;
          if (got) grid.append(card(...got));
          else left++;
        }
      }));
      if (!alive()) return;
      more.hidden = !queue.length;
      status.textContent = grid.children.length
        ? 'Trykk på den du vil bruke. Lyset, avstanden og strøkene kan justeres etterpå, og Angre tar deg tilbake.'
        : 'Fant ingen skygge som passer. Prøv «Hele tegneområdet» under «Legg skygge på».';
    }
    more.onclick = round;
    await round();
  }
  function fail(err) {
    if (err?.cancelled) return;
    console.error('[penplotter] Skyggeforslag feilet:', err);
    status.textContent = 'Forslagene kunne ikke lages. Prøv igjen.';
  }
  return { open, hide };
}
