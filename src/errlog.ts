import { rpc, RPC } from './api';
import { session } from './quests';
import { note, redactCredentials } from './log';

// Sends errors from players' devices to the server (table client_errors, seen
// in the admin panel under "Błędy"): uncaught errors, failed promises, and a
// frozen game. A worker keeps watch: when the page stops answering, or the
// game stops drawing frames, for 6 s while visible, the worker reports it.

const MAX_REPORTS = 20;
let sent = 0;
const seen = new Set<string>();

function context() {
  const g = (window as unknown as { __game?: Phaser.Game }).__game;
  const s = g?.scene.getScene('game') as unknown as { player?: { x: number; y: number }; scene?: { isActive(): boolean; isPaused(): boolean } } | undefined;
  return {
    map: session.mapId,
    x: Math.round(s?.player?.x ?? 0),
    y: Math.round(s?.player?.y ?? 0),
    frame: g?.loop.frame ?? 0,
    scenes: g ? g.scene.getScenes(true).map((x) => x.sys.settings.key).join(',') : '',
    paused: g ? g.scene.isPaused('game') : false,
    gl: (g?.renderer as { contextLost?: boolean } | undefined)?.contextLost ?? false,
    screen: `${innerWidth}x${innerHeight}`,
    ua: navigator.userAgent.slice(0, 160),
    build: document.querySelector('script[type=module]')?.getAttribute('src')?.slice(-20) ?? '',
  };
}

export function report(kind: string, message: string, stack?: string) {
  message = redactCredentials(message, session.idik, session.token);
  if (stack) stack = redactCredentials(stack, session.idik, session.token);
  note(`błąd ${kind}: ${message}`);
  const key = `${kind}:${message}`;
  if (seen.has(key) || sent >= MAX_REPORTS) return;
  seen.add(key);
  sent++;
  rpc('log_error', { p_player: session.name || null, p_kind: kind, p_message: message.slice(0, 500), p_stack: stack?.slice(0, 3000) ?? null, p_ctx: context() }).catch(() => {});
}

const WATCHDOG = `
let last = Date.now(), frame = -1, frameAt = Date.now(), hidden = false, ctx = null, cfg = null, sent = 0;
onmessage = (e) => {
  const d = e.data;
  if (d.cfg) cfg = d.cfg;
  // Coming back to the page (or into the game): start counting afresh.
  if (d.hidden !== undefined && d.hidden !== hidden) { hidden = d.hidden; last = frameAt = Date.now(); }
  if (d.ctx) {
    last = Date.now();
    ctx = d.ctx;
    if (d.ctx.frame !== frame) { frame = d.ctx.frame; frameAt = Date.now(); }
  }
};
const send = (msg) => {
  if (!cfg || sent >= 3) return;
  sent++;
  fetch(cfg.url + 'log_error', { method: 'POST', headers: cfg.headers, body: JSON.stringify({ p_player: ctx && ctx.player, p_kind: 'freeze', p_message: msg, p_stack: null, p_ctx: ctx }) }).catch(() => {});
};
let reported = false;
setInterval(() => {
  if (hidden) return;
  const now = Date.now();
  if (!reported && now - last > 6000) { reported = true; send('Strona nie odpowiada od ' + Math.round((now - last) / 1000) + ' s'); }
  else if (!reported && now - frameAt > 6000 && now - last < 3000) { reported = true; send('Gra przestała rysować klatki (strona działa)'); }
  if (now - last < 2000 && now - frameAt < 2000) reported = false;
}, 1000);
`;

export function installErrorLog() {
  addEventListener('error', (e) => report('error', e.message || String(e.error), e.error?.stack));
  addEventListener('unhandledrejection', (e) => {
    const r = e.reason as { message?: string; stack?: string } | undefined;
    report('promise', String(r?.message ?? r), r?.stack);
  });
  try {
    const w = new Worker(URL.createObjectURL(new Blob([WATCHDOG], { type: 'text/javascript' })));
    w.postMessage({ cfg: { url: RPC.url, headers: RPC.headers } });
    setInterval(() => {
      // Only while playing (the start screen has no frames to watch).
      const c = context();
      // The world is put to sleep while the map screen or the trunk is open: no frames on purpose.
      const asleep = (window as unknown as { __game?: Phaser.Game }).__game?.loop.running === false;
      if (!c.scenes.includes('game') || asleep) return w.postMessage({ hidden: true });
      w.postMessage({ hidden: document.hidden, ctx: { ...c, player: session.name } });
    }, 1000);
    document.addEventListener('visibilitychange', () => w.postMessage({ hidden: document.hidden }));
  } catch {
    // No workers: errors are still reported.
  }
}

/**
 * Phones can take the graphics away from a page in the background ("WebGL
 * context lost"). The game keeps running but the picture no longer changes,
 * so it looks frozen. Report it, and if the picture doesn't come back soon
 * after the page is visible again, offer to reload straight into the game.
 */
export function watchGraphics(canvas: HTMLCanvasElement, relogin: () => string | null, beforeReload?: () => Promise<unknown>) {
  let lostAt = 0;
  // Back after a loss: Phaser reloads the image files, but everything the game drew itself
  // (the map chunks, texts, hearts) comes back empty – only a fresh load fixes the picture.
  let broken = false;
  let offer: HTMLDivElement | null = null;
  canvas.addEventListener('webglcontextlost', () => {
    lostAt = Date.now();
    report('gl', `Utrata grafiki (WebGL context lost), ${document.hidden ? 'w tle' : 'na ekranie'}`);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    report('gl', `Grafika wróciła po ${Math.round((Date.now() - lostAt) / 1000)} s`);
    lostAt = 0;
    broken = true;
  });
  setInterval(() => {
    if ((!lostAt && !broken) || document.hidden || offer) return;
    if (!broken && Date.now() - lostAt < 4000) return;
    offer = document.createElement('div');
    offer.id = 'gl-reload'; // the leave guard lets this reload through
    offer.className = 'm-screen';
    offer.style.zIndex = '50';
    offer.innerHTML = `<div class="m-box"><h2>${broken ? 'Obraz gry się zepsuł' : 'Obraz gry się zatrzymał'}</h2><p>Telefon zabrał grze grafikę, gdy była w tle. Dotknij, żeby wczytać grę od nowa – wrócisz tam, gdzie byłeś.</p><button class="m-btn m-primary" type="button">Wczytaj ponownie</button></div>`;
    offer.querySelector('button')!.onclick = async () => {
      report('gl', 'Gracz przeładował grę po utracie grafiki');
      // Lost graphics are not the player's fault: close the session properly, so the reload doesn't
      // replay a game "closed without Wyjdź" (stuck among the enemies for 10 s, bug report 30).
      await Promise.race([beforeReload?.().catch(() => {}), new Promise((ok) => setTimeout(ok, 1500))]);
      const link = relogin();
      // Keep the address (?lang, /test/), add the character's code: the page opens straight into the game.
      if (link) location.hash = new URL(link).hash;
      location.reload();
    };
    document.body.append(offer);
  }, 1000);
}
