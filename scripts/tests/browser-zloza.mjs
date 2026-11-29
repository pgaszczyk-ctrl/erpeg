// Złoża Pierwotne (content/odlamki.ts): hidden by default; with ?zloza=1 on TEST a deposit moved next to the hero on the
// Kraków sample gets a peaceful neighbour dragon; the valve calms it (good way, sample, journal without a count, cabinet);
// fighting it is the wrong way (no loot, imps, crumb marked as taken by force).
// Run: VITE_TEST=1 npm run build && npx vite preview --port 4173 & node scripts/tests/browser-zloza.mjs  (TELEFON=1)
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
const port = process.env.PORT ?? 4173;
const suf = mobile ? '-tel' : '';
async function otworz(zloza) {
  const context = await browser.newContext({ viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 800 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1, locale: 'pl-PL' });
  const save = { coins: 10, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 }, at: { m: `w:${lat.toFixed(4)},${lon.toFixed(4)}`, x: 0, y: 0, s: 1.92 } };
  const zapisy = [];
  await context.route('**/*.supabase.co/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    let body = null;
    if (path.endsWith('/login')) body = { token: 't', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92, save, exp: 200, dead: false, died_at: null, age: 9 } };
    if (path.endsWith('/game_settings')) body = {};
    if (path.endsWith('/game_content') || path.endsWith('/school_quizzes') || path.endsWith('/game_ports')) body = [];
    if (path.endsWith('/server_now')) body = new Date().toISOString();
    if (path.endsWith('/weather')) body = { cell: 'test', at: new Date().toISOString(), h: [] };
    if (path.endsWith('/save_game')) { zapisy.push(JSON.parse(route.request().postData() || '{}')); body = true; }
    if (path.endsWith('/heartbeat')) body = true;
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
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto(`http://127.0.0.1:${port}/?lang=pl&pogoda=czysto&ostrosc=1${zloza ? '&zloza=1' : ''}&world=http://127.0.0.1:${port}/sample.pmtiles#postac=Jam&kod=ANGELIKA`);
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 180000 });
  await page.evaluate(() => {
    document.querySelectorAll('.m-screen, #samouczek-krok').forEach((e) => e.remove());
    const s = window.__game.scene.getScene('game');
    window.__dialogi = [];
    const orig = s.dialog.bind(s);
    s.dialog = (req) => { window.__dialogi.push(req); return orig(req); };
    // Islandia moved ~60 m from the hero (TEST exposes the list).
    const ll = s.city.toLatLon(s.player.x + 62, s.player.y - 58);
    const o = window.__odlamki.lista.find((q) => q.id === 'islandia'); o.lat = ll.lat; o.lon = ll.lon;
  });
  return { context, page, errors, zapisy };
}
const wybierz = (page, tekst) => page.evaluate((t) => {
  const d = window.__dialogi.at(-1); const i = d.buttons.findIndex((b) => b.includes(t));
  if (i < 0) throw new Error('no button ' + t + ' in ' + d.buttons.join('|'));
  window.__game.scene.getScene('ui').closeDialog?.(); d.onChoose(i);
}, tekst);
const cel = (page, id) => page.evaluate((id) => {
  const t = window.__odlamki.zloza.interactionTargets().find((q) => q.id === id);
  if (!t) throw new Error('no target ' + id + ': ' + window.__odlamki.zloza.interactionTargets().map((q) => q.id).join(','));
  t.run();
}, id);

try {
  // 1) Hidden by default: no neighbour dragon, no journal line, no cabinet even with a sample in the save.
  {
    const { context, page, errors } = await otworz(false);
    await page.waitForTimeout(4000);
    assert(await page.evaluate(() => !window.__game.scene.getScene('game').enemies.some((e) => e.getData('odlamek'))), 'hidden: no dragon');
    await page.evaluate(() => { window.__session.flagi['odlamek:islandia'] = 1; });
    await page.keyboard.press('c');
    await page.waitForSelector('#character');
    await page.evaluate(() => [...document.querySelectorAll('#character button, #character [role=tab], #character .c-tab, #character .k-tab')].find((b) => /Księga/.test(b.textContent))?.click());
    await page.waitForTimeout(500);
    assert(!(await page.$('.k-gablota')), 'hidden: no cabinet');
    await page.evaluate(() => [...document.querySelectorAll('#character button, #character [role=tab], #character .c-tab, #character .k-tab')].find((b) => /Dziennik/.test(b.textContent))?.click());
    await page.waitForTimeout(300);
    const dz = await page.evaluate(() => document.querySelector('#character').innerText);
    assert(!/Ciepłe kamienie|komet/i.test(dz), 'hidden: no journal line');
    assert.deepEqual(errors, []);
    await context.close();
  }
  // 2) Switched on (?zloza=1): the good way – valve, steam, the dragon moves aside, sample.
  {
    const { context, page, errors, zapisy } = await otworz(true);
    await page.waitForFunction(() => window.__game.scene.getScene('game').enemies.some((e) => e.getData('odlamek') === 'islandia'), null, { timeout: 30000 });
    const smok = await page.evaluate(() => { const d = window.__game.scene.getScene('game').enemies.find((e) => e.getData('odlamek') === 'islandia'); return { peaceful: d.peaceful, power: d.power }; });
    assert.equal(smok.peaceful, true, 'neighbour is peaceful');
    assert(smok.power < 2, 'no ×2.5 guardian power');
    // walk the hero next to the lair so the valve and dragon are in reach
    await page.evaluate(() => { const s = window.__game.scene.getScene('game'); const d = s.enemies.find((e) => e.getData('odlamek') === 'islandia'); s.player.setPosition(d.x - 20, d.y + 18); });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `work/zloze-smok${suf}.png` });
    await cel(page, 'sasiad:islandia');
    const rozm = await page.evaluate(() => window.__dialogi.at(-1));
    assert(/drży/.test(rozm.text) && !/komet/i.test(rozm.text), 'dragon talk text');
    await wybierz(page, 'Zostaw');
    await cel(page, 'odplyw:islandia');
    await wybierz(page, 'Odkręć');
    await page.waitForTimeout(900);
    await page.screenshot({ path: `work/zloze-para${suf}.png` });
    await page.waitForFunction(() => window.__dialogi.at(-1)?.text?.includes('szarego'), null, { timeout: 8000 });
    await wybierz(page, 'OK');
    await page.waitForTimeout(600);
    await page.screenshot({ path: `work/zloze-bryla${suf}.png` });
    await cel(page, 'bryla:islandia');
    await wybierz(page, 'Odłam');
    assert(await page.evaluate(() => window.__session.flagi['odlamek:islandia'] > 0 && window.__session.flagi['odlamek:islandia:droga'] === 1), 'sample saved, way 1');
    await page.waitForTimeout(800);
    assert(zapisy.some((z) => z.p_save?.flagi?.['odlamek:islandia'] || JSON.stringify(z).includes('odlamek:islandia')), 'saved to server');
    // journal: no count, no next place
    await page.evaluate(() => window.__game.scene.getScene('ui').closeDialog?.());
    await page.keyboard.press('c');
    await page.waitForSelector('#character');
    await page.evaluate(() => [...document.querySelectorAll('#character button, #character [role=tab], #character .c-tab, #character .k-tab')].find((b) => /Dziennik/.test(b.textContent))?.click());
    await page.waitForTimeout(300);
    const dz = await page.evaluate(() => document.querySelector('#character').innerText);
    assert(/Ciepłe kamienie/.test(dz) && !/\d+\s*\/\s*\d+\s*$/m.test(dz.split('Ciepłe kamienie')[1]?.split('\n')[0] ?? '') && !/Najbliższy|komet/i.test(dz), 'journal: ' + dz.slice(0, 400));
    await page.screenshot({ path: `work/zloze-dziennik${suf}.png` });
    await page.evaluate(() => [...document.querySelectorAll('#character button, #character [role=tab], #character .c-tab, #character .k-tab')].find((b) => /Księga/.test(b.textContent))?.click());
    await page.waitForSelector('.k-gablota', { timeout: 5000 });
    const gab = await page.evaluate(() => document.querySelector('#character').innerText);
    assert(!/komet|\/ ?15/i.test(gab), 'cabinet without comet/count');
    await page.screenshot({ path: `work/zloze-gablota${suf}.png` });
    assert.deepEqual(errors, []);
    await context.close();
  }
  // 3) The wrong way: fight – no dragon loot, imps come, a crumb marked „taken by force”.
  {
    const { context, page, errors } = await otworz(true);
    await page.waitForFunction(() => window.__game.scene.getScene('game').enemies.some((e) => e.getData('odlamek') === 'islandia'), null, { timeout: 30000 });
    await page.evaluate(() => { const s = window.__game.scene.getScene('game'); const d = s.enemies.find((e) => e.getData('odlamek') === 'islandia'); s.player.setPosition(d.x - 20, d.y + 18); });
    await page.waitForTimeout(800);
    await cel(page, 'sasiad:islandia');
    await wybierz(page, 'Przegoń');
    await wybierz(page, 'Tak');
    assert.equal(await page.evaluate(() => window.__game.scene.getScene('game').enemies.find((e) => e.getData('odlamek') === 'islandia').peaceful), false);
    const przed = await page.evaluate(() => ({ luski: JSON.stringify(window.__gear.bag).match(/luska/g)?.length ?? 0, imps: window.__game.scene.getScene('game').enemies.filter((e) => e.kindId === 'glut').length }));
    await page.evaluate(() => { const s = window.__game.scene.getScene('game'); const d = s.enemies.find((e) => e.getData('odlamek') === 'islandia'); d.gatunek = d.gatunek ?? 'ognisty'; s.onEnemyKilled(d); });
    await page.waitForTimeout(800);
    const po = await page.evaluate(() => ({ luski: JSON.stringify(window.__gear.bag).match(/luska/g)?.length ?? 0, imps: window.__game.scene.getScene('game').enemies.filter((e) => e.kindId === 'glut').length, droga: window.__session.flagi['odlamek:islandia:droga'], txt: window.__dialogi.at(-1)?.text }));
    assert.equal(po.droga, 3, 'way 3');
    assert.equal(po.luski, przed.luski, 'no scales for the wrong way');
    assert(po.imps >= przed.imps + 4, 'imps came');
    assert(/chochliki/.test(po.txt), 'consequence text');
    await page.screenshot({ path: `work/zloze-walka${suf}.png` });
    assert.deepEqual(errors, []);
    await context.close();
  }
  console.log('OK');
} finally {
  await browser.close();
}
