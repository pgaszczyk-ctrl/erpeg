// Cuda świata i dżungla w przeglądarce, na PRAWDZIWEJ mapie świata i wysokościach (sieć): Salto Ángel.
// Run: npm run build && npx vite preview --port 4173 & node scripts/tests/browser-cuda.mjs  (LL=, CUD=, TELEFON=1, JEZYK=en, BEZ_LASU=1 = jak przed poprawką: bez warstwy satelitarnej)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const cud = process.env.CUD ?? (process.env.LL ? '' : 'angel'), [lat, lon] = (process.env.LL ?? '5.9691,-62.5331').split(',').map(Number);
const mobile = process.env.TELEFON === '1', port = process.env.PORT ?? 4173, jezyk = process.env.JEZYK ?? 'pl';
const nazwa = `${process.env.NAZWA ?? cud}-${mobile ? 'tel' : 'pc'}${jezyk === 'en' ? '-en' : ''}${process.env.BEZ_LASU ? '-przed' : ''}`;
mkdirSync('work/cuda', { recursive: true });
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
try {
  const context = await browser.newContext({ viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 800 }, isMobile: mobile, hasTouch: mobile, locale: 'pl-PL', timezoneId: 'America/Caracas' });
  const errors = [], zapisy = [];
  const save = { wersjaExp: 2, coins: 10, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 }, stats: { m: 5000 }, at: { m: `w:${lat.toFixed(4)},${lon.toFixed(4)}`, x: 0, y: 0, s: 1.92 } };
  await context.route('**/*.supabase.co/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    let body = null;
    if (path.endsWith('/login')) body = { token: 't', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92, save, exp: 200, dead: false, died_at: null, age: 12, trudnosc_wybrana: true, konto: true } };
    if (path.endsWith('/game_settings')) body = {};
    if (path.endsWith('/game_content') || path.endsWith('/school_quizzes') || path.endsWith('/game_ports') || /kurier_wiesci|my_characters/.test(path)) body = [];
    if (path.endsWith('/server_now')) body = new Date().toISOString();
    if (path.endsWith('/weather')) body = { cell: 'test', at: new Date().toISOString(), h: [] };
    if (/save_game(_v2)?$/.test(path)) zapisy.push(route.request().postDataJSON());
    if (/save_game(_v2)?$/.test(path) || path.endsWith('/heartbeat')) body = true;
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  // Prawdziwe kafelki przez Node (przeglądarka w kontenerze nie zna certyfikatu proxy).
  await context.route(/r2\.dev\/|elevation-tiles-prod/, async (route) => {
    const range = route.request().headers().range;
    for (let i = 0; i < 5; i++) {
      const r = await fetch(route.request().url(), range ? { headers: { Range: range } } : {}).catch(() => null);
      if (r?.ok) return route.fulfill({ status: r.status, body: Buffer.from(await r.arrayBuffer()), headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': r.headers.get('content-type') ?? 'application/octet-stream', ...(r.headers.get('content-range') ? { 'Content-Range': r.headers.get('content-range'), 'Access-Control-Expose-Headers': 'Content-Range' } : {}) } });
      await new Promise((ok) => setTimeout(ok, 500 * 2 ** i));
    }
    return route.abort();
  });
  await context.addInitScript(() => { for (const k of ['exp-postac', 'exp-postac-test']) localStorage.setItem(k, JSON.stringify({ name: 'Jam', code: 'ANGELIKA' })); localStorage.setItem('exp-instalacja-proponowana', '1'); localStorage.setItem('exp-wyglad-pokazany:jam', '1'); });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto(`http://127.0.0.1:${port}/?lang=${jezyk}&pogoda=czysto&ostrosc=1&wysokoscSlonca=50`);
  await page.getByRole('button', { name: /▶ Jam/ }).first().click();
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 90000 });
  await page.waitForFunction((c) => !c || window.__session.flagi[`cud:${c}`], cud, { timeout: 30000 });
  const podloze = await page.evaluate(() => {
    const s = window.__game.scene.getScene('game'), ile = {};
    for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) { const k = s.city.surfaceAt(s.player.x + i * 40, s.player.y + j * 40); ile[k] = (ile[k] ?? 0) + 1; }
    return { ile, skaly: s.city.areas.filter((a) => a.kind === 'rock').length };
  });
  console.log(nazwa, JSON.stringify(podloze));
  await page.waitForTimeout(6000);
  await page.screenshot({ path: `work/cuda/${nazwa}-swiat.png` });
  if (!cud) process.exit(0);
  await page.evaluate(() => window.__game.scene.getScene('ui').openCharacter('eq'));
  await page.waitForSelector('#character');
  await page.locator('#character button', { hasText: /Księga osiągnięć|Księga$|Achievements|Book$/ }).first().click();
  const album = page.locator('#k-cuda');
  await album.locator('summary').first().click();
  await album.locator('.k-seal').first().waitFor();
  const zdobyte = await album.locator('.k-seal-on').allTextContents();
  console.log(zdobyte, await album.locator('.k-sub').allTextContents());
  assert(zdobyte.length >= 1, 'własna pieczęć zdobytego cudu');
  await album.evaluate((e) => e.scrollIntoView({ block: 'start' }));
  await page.waitForTimeout(300);
  await page.screenshot({ path: `work/cuda/${nazwa}-album.png` });
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nic nie wystaje');
  assert.deepEqual(errors, []);
  console.log('OK', nazwa);
} finally { await browser.close(); }
