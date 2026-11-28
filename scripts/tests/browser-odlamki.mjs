// Comet shards (content/odlamki.ts): a shard place moved next to the hero on the Kraków sample gets a guardian
// dragon with a lair; beating it gives the shard (code-drawn crystal + dialog), the journal counts it and the
// Kufer's cabinet shows it. Former header: City boards in towns of the world (src/tablice/swiatowe.ts): on a world map (the Kraków sample) the town is found
// from the world map's places, its board plan is worked out from the low-zoom tiles (outline, main roads, water, ways
// out with two names), boards go up where the ground is loaded, and the board window draws it.
// Run: npm run build && npx vite preview --port 4173 & node scripts/tests/browser-tablice-swiat.mjs  (TELEFON=1, PROBKA=krakow, LL=50.06,19.94)
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
await mkdir('work', { recursive: true });
const probka = process.env.PROBKA ?? 'krakow';
const [lat, lon] = (process.env.LL ?? '50.0550,19.9350').split(',').map(Number);
const sample = await readFile(`data/world-sample/${probka}.pmtiles`);
const mobile = process.env.TELEFON === '1';

const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
try {
  const context = await browser.newContext({ viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 800 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1, locale: 'pl-PL' });
  const errors = [];
  const save = { coins: 10, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 }, at: { m: `w:${lat.toFixed(4)},${lon.toFixed(4)}`, x: 0, y: 0, s: 1.92 } };
  await context.route('**/*.supabase.co/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    let body = null;
    if (path.endsWith('/login')) body = { token: 't', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92, save, exp: 200, dead: false, died_at: null, age: 9 } };
    if (path.endsWith('/game_settings')) body = {};
    if (path.endsWith('/game_content') || path.endsWith('/school_quizzes') || path.endsWith('/game_ports')) body = [];
    if (path.endsWith('/server_now')) body = new Date().toISOString();
    if (path.endsWith('/weather')) body = { cell: 'test', at: new Date().toISOString(), h: [] };
    if (path.endsWith('/save_game') || path.endsWith('/heartbeat')) body = true;
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  await context.route((url) => url.pathname.endsWith('/sample.pmtiles'), async (route) => {
    const range = route.request().headers().range;
    const m = range && /bytes=(\d+)-(\d+)/.exec(range);
    if (!m) return route.fulfill({ status: 200, body: sample, contentType: 'application/octet-stream' });
    const a = Number(m[1]), b = Math.min(Number(m[2]), sample.length - 1);
    return route.fulfill({ status: 206, body: sample.subarray(a, b + 1), headers: { 'Content-Range': `bytes ${a}-${b}/${sample.length}`, 'Content-Type': 'application/octet-stream', 'Accept-Ranges': 'bytes' } });
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto(`http://127.0.0.1:${process.env.PORT ?? 4173}/?lang=pl&pogoda=czysto&ostrosc=1&world=http://127.0.0.1:${process.env.PORT ?? 4173}/sample.pmtiles#postac=Jam&kod=ANGELIKA`);
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 180000 });

  await page.evaluate(() => document.querySelectorAll('.m-screen, #samouczek-krok').forEach((e) => e.remove()));
  const suf = mobile ? '-tel' : '';
  // Move the Tatra shard 60 m from the hero (TEST exposes the list).
  await page.evaluate(() => { const s = window.__game.scene.getScene('game'); const ll = s.city.toLatLon(s.player.x + 62, s.player.y - 58); const o = window.__odlamki.find((q) => q.id === 'tatry'); o.lat = ll.lat; o.lon = ll.lon; });
  await page.waitForFunction(() => window.__game.scene.getScene('game').enemies.some((e) => e.getData('odlamek') === 'tatry'), null, { timeout: 30000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `work/odlamek-legowisko${suf}.png` });
  // Beat it: kill through the game's own handler.
  await page.evaluate(() => { const s = window.__game.scene.getScene('game'); const d = s.enemies.find((e) => e.getData('odlamek') === 'tatry'); d.gatunek = d.gatunek ?? 'gorski'; s.onEnemyKilled(d); });
  await page.waitForTimeout(900);
  await page.screenshot({ path: `work/odlamek-krysztal${suf}.png` });
  await page.waitForFunction(() => { const u = window.__game.scene.getScene('ui'); return !!u.dialogBox || window.__session.flagi['odlamek:tatry']; }, null, { timeout: 8000 });
  await page.waitForTimeout(2600);
  await page.screenshot({ path: `work/odlamek-dialog${suf}.png` });
  assert(await page.evaluate(() => !!window.__session.flagi['odlamek:tatry']), 'shard saved');
  // A second one for the comparison, then the Kufer.
  await page.evaluate(() => { window.__session.flagi['odlamek:halong'] = 1; window.__session.flagi['odlamek:islandia'] = 1; });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  await page.keyboard.press('c');
  await page.waitForSelector('#character');
  await page.evaluate(() => [...document.querySelectorAll('#character button, #character [role=tab], #character .c-tab, #character .k-tab')].find((b) => /Księga/.test(b.textContent))?.click());
  await page.waitForSelector('.k-gablota', { timeout: 5000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `work/odlamek-gablota${suf}.png` });
  await page.evaluate(() => [...document.querySelectorAll('#character button, #character [role=tab], #character .c-tab, #character .k-tab')].find((b) => /Dziennik/.test(b.textContent))?.click());
  await page.waitForTimeout(400);
  const dz = await page.evaluate(() => document.querySelector('#character').innerText);
  assert(/Odłamki komety 3\/15/.test(dz), 'journal counts shards: ' + dz.slice(0, 300));
  await page.screenshot({ path: `work/odlamek-dziennik${suf}.png` });
  assert.deepEqual(errors, []);
  console.log('OK');
} finally {
  await browser.close();
}
