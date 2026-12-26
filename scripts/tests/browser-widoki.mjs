// „Popatrz” przy cudzie świata i Księga wspomnień, na prawdziwej mapie świata (sieć).
// Run: VITE_TEST=1 npx vite build && npx vite preview --port 4173 & node scripts/tests/browser-widoki.mjs  (CUD=petra LL=…, TELEFON=1, JEZYK=en, SPOKOJ=1 = ograniczony ruch)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const cud = process.env.CUD ?? 'petra', [lat, lon] = (process.env.LL ?? '30.3222,35.4517').split(',').map(Number);
const mobile = process.env.TELEFON === '1', port = process.env.PORT ?? 4173, jezyk = process.env.JEZYK ?? 'pl';
const nazwa = `${process.env.NAZWA ?? cud}-${mobile ? 'tel' : 'pc'}${jezyk === 'en' ? '-en' : ''}${process.env.SPOKOJ ? '-spokoj' : ''}`;
mkdirSync('work/widoki', { recursive: true });
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
try {
  const context = await browser.newContext({ viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 800 }, isMobile: mobile, reducedMotion: process.env.SPOKOJ ? 'reduce' : 'no-preference', hasTouch: mobile, locale: 'pl-PL', timezoneId: 'Asia/Amman' });
  const errors = [], zapisy = [];
  const save = { wersjaExp: 2, coins: 10, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1, 'cud:matterhorn': 20800, 'cud:angel': 20810, 'cud:wieliczka': 20811, 'cud:dettifoss': 20812, 'cud:oldfaithful': 20813 }, stats: { m: 5000 }, at: { m: `w:${lat.toFixed(4)},${lon.toFixed(4)}`, x: 0, y: 0, s: 1.92 } };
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
  // Duża budowla: najpierw kamera w świecie odjeżdża z miejsca bohatera (Z_DALEKA=1 = zrzut).
  if (process.env.Z_DALEKA) { await page.waitForFunction(() => !!window.__game.scene.getScene('game').kadrCudu, null, { timeout: 60000, polling: 300 }); await page.waitForTimeout(5200); await page.screenshot({ path: `work/widoki/${nazwa}-z-daleka.png` }); }
  // Pierwsze dojście: widok otwiera się sam.
  const okno = page.locator('#widok');
  await okno.waitFor({ timeout: 45000 });
  await page.waitForTimeout(process.env.SPOKOJ ? 1500 : 15500);
  await page.screenshot({ path: `work/widoki/${nazwa}-widok.png` });
  const barwy = () => page.evaluate(() => { const c = document.querySelector('#widok canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = new Set(); for (let i = 0; i < d.length; i += 4) s.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); return [c.width, c.height, s.size]; });
  console.log(nazwa, await okno.getAttribute('aria-label'), await barwy());
  assert((await barwy())[2] > 40, 'widok nie jest pusty');
  await okno.click(); await okno.waitFor({ state: 'detached' });
  await page.waitForFunction(() => !window.__game.scene.getScene('game').sys.isPaused() && window.__game.loop.running);
  await page.waitForTimeout(3500);
  assert.equal(await okno.count(), 0, 'drugi raz sam się nie otwiera');
  await page.screenshot({ path: `work/widoki/${nazwa}-swiat.png` });
  // Potem na życzenie.
  await page.evaluate(() => { const s = window.__game.scene.getScene('game'), c = s.interactionCandidates().find((t) => t.id.startsWith('widok:')); c.run(); });
  await okno.waitFor({ timeout: 30000 }); await page.waitForTimeout(800); await page.keyboard.press(' '); await okno.waitFor({ state: 'detached' });
  // Księga wspomnień.
  await page.waitForTimeout(600);
  await page.evaluate(() => window.__game.scene.getScene('ui').openCharacter('eq'));
  await page.waitForSelector('#character');
  await page.locator('#character button', { hasText: /Księga osiągnięć|Księga$|Achievements|Book$/ }).first().click();
  const w = page.locator('#k-wspomnienia'); await w.waitFor(); await w.scrollIntoViewIfNeeded();
  assert.equal(await w.locator('.k-wsp-k').count(), 6, 'sześć wspomnień');
  await page.waitForTimeout(6000);
  await page.screenshot({ path: `work/widoki/${nazwa}-ksiega.png` });
  await w.locator('.k-wsp-k').nth(1).click();
  await okno.waitFor({ timeout: 30000 }); console.log('odtworzone:', await okno.getAttribute('aria-label')); await page.waitForTimeout(3000);
  await page.screenshot({ path: `work/widoki/${nazwa}-z-ksiegi.png` });
  await okno.click(); await okno.waitFor({ state: 'detached' });
  assert.equal(await page.locator('#character').count(), 1, 'po wspomnieniu wraca Księga');
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nic nie wystaje');
  assert(zapisy.some((z) => JSON.stringify(z).includes(`cud:${cud}`)), 'zdobycie zapisane');
  assert.deepEqual(errors, []);
  console.log('OK', nazwa);
} finally { await browser.close(); }
