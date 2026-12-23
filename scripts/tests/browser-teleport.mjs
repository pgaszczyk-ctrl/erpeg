// The testers' teleport stone (content/kamienTeleportacji.ts) in the real game: given to the backpack, „Użyj”, coordinates
// from Google, landing on another map, no metres walked, and the shops' offer. Real Lublin map + the Kraków world sample.
// Run: npm run build && node scripts/tests/browser-teleport.mjs  [TELEFON=1] [BUILD_DIR=dist]
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { preview } from 'vite';
import { zapamietaj, wejdz } from './wejscie.mjs';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const mobile = process.env.TELEFON === '1', PORT = Number(process.env.PORT || (mobile ? 4212 : 4211)), nazwa = mobile ? 'tel' : 'pc';
const sample = await readFile('data/world-sample/krakow.pmtiles');
const server = await preview({ build: { outDir: process.env.BUILD_DIR || 'dist' }, preview: { host: '127.0.0.1', port: PORT, strictPort: true } });
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
await mkdir('work/teleport', { recursive: true });
const pelny = Array.from({ length: 20 }, () => ({ item: 'zelazny_helm' }));
async function gra(stan, bag) {
  const context = await browser.newContext({ viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 720 }, isMobile: mobile, hasTouch: mobile, locale: 'pl-PL', reducedMotion: 'reduce' });
  await context.addInitScript(() => { localStorage.setItem('exp-wyglad-pokazany:jam', '1'); Element.prototype.requestFullscreen = () => Promise.reject(new Error('fixture')); });
  const saves = [], errors = [];
  await context.route('**/*.supabase.co/**', r => {
    const fn = new URL(r.request().url()).pathname.split('/').pop();
    let body = true;
    if (fn === 'login') body = { token: 'fixture', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92, exp: 400, age: 12, dead: false, konto: true,
      save: { wersjaExp: 2, coins: 900, story: { st: 'koniec', walked: 99 }, stats: { m: 5000 }, flagi: { samouczek: 1 }, equip: { bron: 'kijek' }, bag } } };
    if (fn.startsWith('save_game')) saves.push(r.request().postDataJSON().p_save);
    if (fn === 'kamien_teleportacji') { if (stan === 'brak-funkcji') return r.fulfill({ status: 404, json: { message: 'no function' } }); body = stan; }
    if (fn === 'game_settings') body = {};
    if (['game_content', 'school_quizzes', 'game_ports', 'game_stwory', 'kurier_wiesci'].includes(fn)) body = [];
    if (fn === 'server_now') body = new Date().toISOString();
    if (fn === 'ma_stan') body = { enabled: false };
    return r.fulfill({ json: body });
  });
  await context.route(u => u.pathname.endsWith('/sample.pmtiles'), r => {
    const m = /bytes=(\d+)-(\d+)/.exec(r.request().headers().range ?? '');
    if (!m) return r.fulfill({ body: sample });
    const a = +m[1], b = Math.min(+m[2], sample.length - 1);
    return r.fulfill({ status: 206, body: sample.subarray(a, b + 1), headers: { 'Content-Range': `bytes ${a}-${b}/${sample.length}`, 'Accept-Ranges': 'bytes' } });
  });
  await zapamietaj(context);
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${PORT}/?lang=pl&pogoda=czysto&ostrosc=1&live=1&nabor=0&lowiska=0&world=http://127.0.0.1:${PORT}/sample.pmtiles`);
  await wejdz(page);
  await gotowe(page);
  await page.evaluate(() => { const s = window.__game.scene.getScene('game'); s.noHurtUntil = Infinity; window.__toasty = []; window.__game.events.on('toast', t => window.__toasty.push(t)); window.__game.scene.getScene('ui').closeDialog(); });
  return { context, page, saves, errors };
}
const gotowe = page => page.waitForFunction(() => { const s = window.__game?.scene.getScene('game'); return window.__game?.scene.isActive('game') && document.getElementById('loading-map')?.hidden !== false && s.firstViewReady?.() && !s.travelling; }, null, { timeout: 120000 });
const stanGry = page => page.evaluate(() => { const s = window.__game.scene.getScene('game'), p = s.player; return { mapa: s.city.id, ...s.city.toLatLon(p.x, p.y), wolne: s.city.isFree(p.x, p.y, 3, 3), dom: !!s.city.buildingAt(p.x, p.y), m: window.__session.stats.m, monety: window.__session.coins, at: window.__session.at }; });
const mam = page => page.evaluate(() => window.__gear.bag.filter(s => s?.item === 'kamien_teleportacji').length);
const sklep = async page => {
  await page.evaluate(() => { const s = window.__game.scene.getScene('game'); s.openShop({ id: 'shop:fixture', kind: 'shop', name: 'Żabka', door: { x: s.player.x, y: s.player.y } }); });
  await page.locator('#shop').waitFor(); await page.waitForTimeout(500);
  return page.locator('#shop [aria-label*="Kamień teleportacji"], #shop [title*="Kamień teleportacji"]');
};
const metry = (a, b) => Math.hypot((a.lat - b.lat) * 111130, (a.lon - b.lon) * 111320 * Math.cos(a.lat * Math.PI / 180));
try {
  // ---- the one it is given to
  const { context, page, saves, errors } = await gra('dar', [{ item: 'zelazny' }]);
  await page.waitForFunction(() => window.__gear.bag.some(s => s?.item === 'kamien_teleportacji'), null, { timeout: 15000 });
  assert.equal(await page.evaluate(() => window.__session.flagi.kamien_teleportacji), 1);
  const przed = await stanGry(page);
  assert.equal(przed.mapa, 'lublin');
  const uzyj = async tekst => {
    await page.evaluate(() => window.__game.scene.getScene('ui').openCharacter('eq'));
    const i = await page.evaluate(() => window.__gear.bag.findIndex(s => s?.item === 'kamien_teleportacji'));
    await page.locator(`#character .sl-cell[data-zone=bag][data-key="${i}"]`).click();
    await page.locator('#character .k-uzyj').waitFor();
    assert.equal(await page.locator('#character [data-akcja=nos]').count(), 0, 'cannot be worn');
    await page.waitForTimeout(200); await page.screenshot({ path: `work/teleport/${nazwa}-kufer.png` });
    await page.locator('#character .k-uzyj').click();
    await page.locator('#prompt input').waitFor();
    if (tekst === null) return page.locator('#prompt button[type=button]').click();
    await page.locator('#prompt input').fill(tekst);
    await page.locator('#prompt button[type=submit]').click();
  };
  await uzyj(null);
  await page.locator('#prompt').waitFor({ state: 'detached' });
  assert.equal(await page.evaluate(() => window.__game.scene.isPaused('game')), false, 'cancelled: the game goes on');
  await uzyj('nie wiem');
  assert.match(await page.locator('#prompt p').innerText(), /Nie rozumiem/);
  await page.screenshot({ path: `work/teleport/${nazwa}-okno.png` });
  // Sukiennice: the middle of a building.
  const cel = { lat: 50.0617, lon: 19.9373 };
  await page.locator('#prompt input').fill('50.0617, 19.9373');
  await page.locator('#prompt button[type=submit]').click();
  await page.waitForFunction(() => window.__game.scene.getScene('game').city?.id.startsWith('w:'), null, { timeout: 40000 }).catch(async e => {
    await page.screenshot({ path: `work/teleport/${nazwa}-blad.png` });
    throw Error(e.message + JSON.stringify([errors, await page.evaluate(() => { const s = window.__game.scene.getScene('game'); return { t: s.travelling, pauza: s.scene.isPaused(), petla: window.__game.loop.running, prompt: !!document.getElementById('prompt'), toasty: window.__toasty }; })]));
  });
  await gotowe(page);
  await page.waitForTimeout(1500);
  const po = await stanGry(page);
  console.log(nazwa, JSON.stringify({ przed, po, daleko: Math.round(metry(cel, po)) }));
  assert(metry(cel, po) < 150 && po.wolne && !po.dom, 'by the point, on free ground');
  assert(Math.abs(po.m - przed.m) < 1, 'no metres walked');
  assert.deepEqual(po.at, przed.at, 'the load point stays');
  assert.equal(await mam(page), 1, 'the stone stays in the backpack');
  await page.screenshot({ path: `work/teleport/${nazwa}-krakow.png` });
  const zapis = saves.at(-1);
  assert.equal(zapis.tu.m, po.mapa); assert(Math.abs(zapis.stats.m - 5000) < 1);
  assert(zapis.bag.some(s => s?.item === 'kamien_teleportacji'));
  // It walks on: the hero is not walled in.
  const ruszyl = await page.evaluate(() => { const s = window.__game.scene.getScene('game'); return s.city.reachesFar(s.player.x, s.player.y, 200); });
  assert(ruszyl);
  // In a shop he does not buy another one, and nobody buys his.
  assert.equal(await page.evaluate(() => window.__game.scene.getScene('game').shopStock({ id: 'x', kind: 'shop', name: '' }).some(p => p.id === 'kamien_teleportacji')), false);
  assert.deepEqual(errors, []);
  await context.close();

  // ---- a full backpack: nothing lost, the shop sells it once there is room
  const b = await gra('dar', pelny);
  await b.page.waitForTimeout(1500);
  assert.equal(await mam(b.page), 0);
  assert.equal(await b.page.evaluate(() => window.__session.flagi.kamien_teleportacji), undefined);
  await b.page.evaluate(() => { window.__gear.bag[3] = null; });
  const oferta = await sklep(b.page);
  await b.page.screenshot({ path: `work/teleport/${nazwa}-sklep.png` });
  assert(await oferta.count() > 0, 'on offer');
  const monety = (await stanGry(b.page)).monety;
  await b.page.evaluate(() => { const s = window.__game.scene.getScene('game'); s.buy(s.shopStock({ id: 'x', kind: 'shop', name: '' })[0]); });
  assert.equal(await mam(b.page), 1); assert.equal((await stanGry(b.page)).monety, monety - 1);
  assert.deepEqual(b.errors, []);
  await b.context.close();

  // ---- everybody else, and a server without the function: no stone at all
  for (const stan of [null, 'brak-funkcji']) {
    const c = await gra(stan, [{ item: 'kamien_teleportacji' }]);
    await c.page.waitForTimeout(800);
    await c.page.evaluate(() => window.__game.scene.getScene('game').uzyjKamienia());
    assert.equal(await c.page.locator('#prompt').count(), 0, 'a picked-up stone does nothing');
    await c.page.evaluate(() => { window.__gear.bag[0] = null; });
    assert.equal(await (await sklep(c.page)).count(), 0, 'not on offer');
    assert.deepEqual(c.errors, []);
    await c.context.close();
  }
  console.log('OK', nazwa);
} finally { await browser.close(); await new Promise(ok => server.httpServer.close(ok)); }
