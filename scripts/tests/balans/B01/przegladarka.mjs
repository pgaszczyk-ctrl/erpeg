// Wspólny start izolowanej gry. Potrzebny działający lokalny vite preview.
import { createRequire } from 'node:module';
import { archiveFixture } from '../../browser-f2.mjs';
import assert from 'node:assert/strict';

export const urzadzenia = [
  { nazwa: 'PC', width: 1280, height: 800, lang: 'pl', m: 'lublin', x: 13293, y: 4925 },
  { nazwa: 'telefon', width: 390, height: 844, lang: 'en', m: 'w:52.5000,13.4000', x: 175, y: -6330 },
];
export function uruchom() {
  const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
  return chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE, args: ['--disable-webgl'] });
}

export async function wejdz(browser, urzadzenie, {
  port = Number(process.env.PORT ?? 4251), exp = 1500, age = 12, save = {}, query = {},
  rpc = () => undefined,
} = {}) {
  const { width, height, lang, m, x, y } = urzadzenie;
  const host = 'http://127.0.0.1:' + port, archive = host + '/local.pmtiles';
  const mobile = urzadzenie.nazwa !== 'PC';
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: mobile, isMobile: mobile,
    locale: lang === 'en' ? 'en-US' : 'pl-PL', serviceWorkers: 'block' });
  await ctx.addInitScript(() => {
    localStorage.setItem('exp-instalacja-proponowana','1');
    if (location.protocol === 'http:') localStorage.setItem('exp-wyglad-pokazany:jam', '1');
  });
  const konto = { token: 'fixture', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin',
    start_x: 9476, start_y: 12185, map_scale: 1.92, exp, age, dead: false, konto: true,
    save: { wersjaExp: 2, tu: { m, x, y, s: 1.92 }, coins: 20, story: { st: 'koniec', walked: 99 },
      flagi: { samouczek: 1, nabor: 1 }, equip: { bron: 'zelazny', zbroja: 'skorzana_zbroja' }, ...save } } };
  await ctx.route('**/*', async r => {
    const url = new URL(r.request().url()), fn = url.pathname.split('/').pop();
    if (url.origin === host) return r.continue();
    if (!url.hostname.endsWith('.supabase.co')) return r.abort();
    let json = await rpc(fn, r.request(), konto);
    if (json === undefined) {
      json = null;
      if (fn === 'login') json = konto;
      if (['game_content','school_quizzes','game_ports','kurier_wiesci','my_characters','game_stwory'].includes(fn)) json = [];
      if (fn === 'game_settings') json = {};
      if (fn === 'server_now') json = new Date().toISOString();
      if (['heartbeat','logout','log_error','save_game_v2'].includes(fn)) json = true;
    }
    return r.fulfill({ json });
  });
  if (m.startsWith('w:')) await archiveFixture(ctx, archive);
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
  const params = new URLSearchParams({ lang, wysokoscSlonca: '40', pora: 'lato', pogoda: 'czysto',
    ostrosc: '1', live: '1', lowiska: '0', ...query });
  if (m.startsWith('w:')) params.set('world', archive);
  await page.goto(host + '/?' + params + '#postac=Jam&kod=ANGELIKA');
  await page.waitForFunction(() => window.__game?.scene.isActive('game') &&
    document.querySelector('#loading-map')?.hidden, null, { timeout: 180000 });
  const mapa = await page.evaluate(() => {
    const s = __game.scene.getScene('game');
    __game.scene.getScene('ui').closeDialog();
    s.scene.resume(); s.witam = false; s.lingerUntil = s.talkReadyAt = 0;
    s.game.sound.mute = true;
    return s.city.id;
  });
  assert.equal(mapa, m);
  return { ctx, page, errors, konto };
}
