// Atlas bestiariusza, etap 3c – fala C (wąż pnączowy, trzcinowy łowca, krab brzegowy, szronowy upiór, gorącznik):
// plansza modeli, zapowiedź każdej roli, szadź po stożku szronu (spowalnia, broń ognia topi), Księga.
// Uruchom: npm run build && node scripts/tests/browser-fala-c.mjs   (TELEFON=1)
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { preview } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const phone = process.env.TELEFON === '1', tag = phone ? 'tel' : 'pc';
const PORT = 4186;
const server = await preview({ build: { outDir: process.env.PREVIEW_OUTDIR || 'dist' }, preview: { host: '127.0.0.1', port: PORT, strictPort: true } });
const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE, args: ['--no-sandbox', '--enable-unsafe-swiftshader'], chromiumSandbox: false });
await mkdir('work/bestie', { recursive: true });
const context = await browser.newContext({ viewport: phone ? { width: 844, height: 390 } : { width: 1280, height: 800 }, isMobile: phone, hasTouch: phone, locale: 'pl-PL' });
await context.route('**/*.supabase.co/**', r => {
  const name = new URL(r.request().url()).pathname.split('/').pop(); let body = null;
  if (name === 'login') body = { token: 'fixture', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92,
    exp: 400, dead: false, age: 12, konto: true, save: { coins: 0, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 }, equip: { bron: 'kijek' } } } };
  if (['heartbeat', 'logout', 'log_error', 'save_game'].includes(name)) body = true;
  if (['game_content', 'school_quizzes', 'game_ports', 'kurier_wiesci', 'my_characters', 'game_stwory'].includes(name)) body = [];
  if (name === 'game_settings') body = {}; if (name === 'server_now') body = new Date().toISOString(); return r.fulfill({ json: body });
});
await context.addInitScript(() => { if (!sessionStorage.getItem('t')) { sessionStorage.setItem('t', '1'); localStorage.setItem('exp-bez-pajakow', '0'); } });
const page = await context.newPage(), errors = [];
page.on('pageerror', e => { errors.push(e.message); console.error(e.stack); });
const game = (fn, arg) => page.evaluate(fn, arg);
const czekaj = (fn, arg, ms = 15000) => page.waitForFunction(fn, arg, { timeout: ms });
// Otwarta łąka na Czechowie (blisko, ale z dala od budynków).
const [LAT, LON] = [51.2735, 22.5530];
try {
  await page.goto(`http://127.0.0.1:${PORT}/?lang=pl&pogoda=czysto&ostrosc=1&live=1&mieszkancy3d=0&stwory3d=0&scenki=0#postac=Jam&kod=ANGELIKA`);
  await page.waitForFunction(() => window.__game?.scene.getScene('game')?.player && document.getElementById('loading-map')?.hidden !== false, null, { timeout: 180000 });
  await game(([lat, lon]) => {
    const s = window.__game.scene.getScene('game');
    const t = s.toast.bind(s); window.__toasty = []; s.toast = (x, ms) => { window.__toasty.push(x); t(x, ms); };
    s.noHurtUntil = Infinity; s.protectUntil = Infinity; window.__session.immortal = true; s.fogView?.setVisible?.(false);
    // Czyste pole bez innych stworów (łowiska/gangi poza tym testem).
    for (const e of [...s.enemies]) e.destroy(); s.enemies = [];
    const p = s.city.fromLatLon(lat, lon);
    const w = s.city.reachableNear(p.x, p.y) ?? p;
    s.player.setPosition(w.x, w.y); s.cameras.main.centerOn(w.x, w.y); s.cameras.main.setZoom(5);
    window.__start = { x: w.x, y: w.y };
    window.__spawn = (kind, dx, dy) => {
      const e = s.spawnEnemy(w.x + dx, w.y + dy, undefined, kind);
      e.temp = true; e.lowiskoHome = { x: w.x + dx, y: w.y + dy, r: 200 };
      return e;
    };
  }, [LAT, LON]);
  await page.mouse.click(5, 5).catch(() => {});
  const czysc = () => game(() => { const s = window.__game.scene.getScene('game'); for (const e of [...s.enemies]) e.destroy(); s.enemies = []; for (const [e, ai] of s.wilki) { ai.destroy(); s.wilki.delete(e); } s.wSieci = null; s.player.setPosition(window.__start.x, window.__start.y); });



  // ---- plansza modeli fali C ----
  const rodzaje = ['waz_pnaczowy', 'trzcinowy_lowca', 'krab_brzegowy', 'szronowy_upior', 'goracznik'];
  await game(r => { r.forEach((k, i) => { const e = window.__spawn(k, -50 + i * 25, -18); e.peaceful = true; }); }, rodzaje);
  await czekaj(n => window.__game.scene.getScene('game').enemies.filter(e => String(e.texture.key).startsWith('chibi')).length >= n, rodzaje.length, 90000);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `work/bestie/${tag}-falac-plansza.png` });
  for (let i = 0; i < 40; i++) {
    if (await game(r => r.every(k => window.__game.scene.getScene('game').obrazStwora(k)), rodzaje)) break;
    await page.waitForTimeout(500);
  }
  await game(r => {
    const s = window.__game.scene.getScene('game'), d = document.createElement('div');
    d.id = 'plansza'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#d8c8a0;display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:center;gap:24px;padding:30px;font:13px sans-serif';
    for (const k of r) { const u = s.obrazStwora(k); const f = document.createElement('figure'); f.style.cssText = 'margin:0;text-align:center';
      const im = new Image(); im.src = u; im.onload = () => { im.style.width = im.naturalWidth * 3 + 'px'; }; im.style.imageRendering = 'pixelated';
      f.append(im, Object.assign(document.createElement('figcaption'), { textContent: k })); d.append(f); }
    document.body.append(d);
  }, rodzaje);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `work/bestie/${tag}-falac-modele.png` });
  await game(() => document.getElementById('plansza').remove());
  await czysc();

  // ---- Role fali C: każdy zaczyna swój atak z zapowiedzią ----
  for (const [k, atak] of [['waz_pnaczowy', 'szarza'], ['trzcinowy_lowca', null], ['krab_brzegowy', null], ['szronowy_upior', 'zamach'], ['goracznik', 'rzut']]) {
    await game(k => { const s = window.__game.scene.getScene('game'); window.__x = window.__spawn(k, 14, 0); window.__x.lastProvokedAt = s.time.now; }, k);
    await czekaj(a => { const ai = window.__game.scene.getScene('game').wilki.get(window.__x); return ai?.stan === 'zapowiedz' && (!a || ai.atak === a); }, atak, 30000)
      .catch(async (e) => { console.log('STAN', k, JSON.stringify(await game(() => { const s = window.__game.scene.getScene('game'), ai = s.wilki.get(window.__x), x = window.__x; return { ai: !!ai, stan: ai?.stan, atak: ai?.atak, d: Math.hypot(x.x - s.player.x, x.y - s.player.y) / 1.92 }; }))); throw e; });
    await page.waitForTimeout(300);
    await page.screenshot({ path: `work/bestie/${tag}-${k}-atak.png` });
    console.log(k, 'zapowiedź:', await game(() => window.__game.scene.getScene('game').wilki.get(window.__x).atak));
    if (k === 'szronowy_upior') {
      // Po stożku zostaje szadź przed upiorem; bohater w niej – komunikat i spowolnienie.
      await czekaj(() => (window.__game.scene.getScene('game').wilki.get(window.__x)?.strefy ?? []).some(z => z.szron), null, 15000);
      const z = await game(() => { const s = window.__game.scene.getScene('game'), z = s.wilki.get(window.__x).strefy.find(q => q.szron); s.player.setPosition(z.x, z.y); return { x: z.x, y: z.y }; });
      await czekaj(() => window.__toasty.some(t => /Szadź/.test(t)), null, 8000);
      await page.waitForTimeout(200);
      await page.screenshot({ path: `work/bestie/${tag}-szadz.png` });
      console.log('Szadź: OK', JSON.stringify(z));
    }
    await czysc();
  }

  // ---- Księga ----
  await game(() => { for (const k of ['waz_pnaczowy', 'szronowy_upior']) window.__session.stats.widziane = { ...(window.__session.stats.widziane ?? {}), [k]: 1 }; });
  await page.keyboard.press('c');
  await page.waitForSelector('#character [data-strona="stwory"]', { timeout: 10000 });
  await page.click('#character [data-strona="stwory"]');
  await page.waitForTimeout(2500);
  const karty = await page.$$eval('#character .ks-card', c => c.length);
  console.log('Księga: kart', karty);
  assert.ok(karty >= 44);
  await page.evaluate(() => { const c = [...document.querySelectorAll('#character .ks-card')].find(x => /Szronowy/.test(x.textContent)); c?.scrollIntoView({ block: 'center' }); });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `work/bestie/${tag}-falac-ksiega.png` });
  assert.ok(errors.length === 0, errors.join('\n'));
  console.log('OK', tag);
} finally {
  await browser.close(); await server.close();
}
