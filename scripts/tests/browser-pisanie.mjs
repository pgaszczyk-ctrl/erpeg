// After loading: the hero and the ground are on screen when the cover goes (owner, 7 Dec 2026). Then a dialog is
// written letter by letter: a tap jumps to the end of the paragraph, the buttons only once all text is out.
// Run: npx vite build && node scripts/tests/browser-pisanie.mjs  (TELEFON=1 for a phone sideways, WOLNO=1 slow net)
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { preview } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const TEL = process.env.TELEFON === '1';
const PORT = Number(process.env.PORT || 4182);
const tag = TEL ? 'tel' : 'komputer';
await mkdir('work/pisanie', { recursive: true });
const server = await preview({ preview: { host: '127.0.0.1', port: PORT, strictPort: true } });
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
try {
  const context = await browser.newContext(TEL
    ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'pl-PL' }
    : { viewport: { width: 1280, height: 720 }, locale: 'pl-PL' });
  await context.route('**/*.supabase.co/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    let body = true;
    if (path.endsWith('/login')) body = { token: 't', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 15556, start_y: 9951, map_scale: 1.92, save: { coins: 500, story: { st: 'start', walked: 0 }, flagi: { samouczek: 1 } }, exp: 400, dead: false, died_at: null, age: 12, konto: true, trudnosc_wybrana: true } };
    if (path.endsWith('/game_settings') || path.endsWith('/game_stwory')) body = {};
    if (/game_content|school_quizzes|game_ports|kurier_wiesci|my_characters/.test(path)) body = [];
    if (path.endsWith('/server_now')) body = new Date().toISOString();
    if (path.endsWith('/weather')) body = { cell: 'test', at: new Date().toISOString(), h: [] };
    if (path.endsWith('/settings')) body = { external: { google: false } };
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  if (process.env.WOLNO === '1') {
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
  }
  await page.goto(`http://127.0.0.1:${PORT}/?lang=pl&pogoda=czysto#postac=Jam&kod=ANGELIKA`);
  // The moment the cover goes: the hero's picture and the ground must already be there.
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && !document.querySelector('.lm-on, .lm-cover:not(.lm-off)'), null, { timeout: 300000 }).catch(() => {});
  await page.waitForFunction(() => window.__game?.scene.getScene('game')?.firstViewReady?.(), null, { timeout: 300000 });
  const odslona = await page.evaluate(() => {
    const g = window.__game.scene.getScene('game');
    const b = g.ludzik3d;
    return { bohater: b?.gotowy ?? null, gracz: g.player.visible || !!b?.gotowy, ludzie: g.ludzieChibi?.gotowe(g.cameras.main.worldView) ?? null };
  });
  console.log('po wczytaniu', odslona);
  assert.ok(odslona.gracz, 'the hero is visible after loading');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `work/pisanie/${tag}-po-wczytaniu.png` });
  // Ground: no big flat area of the camera's background colour (#1f4d24) left on screen.
  const tlo = await page.evaluate(() => {
    const c = document.querySelector('#game canvas') ?? document.querySelector('canvas');
    const t = document.createElement('canvas'); t.width = 160; t.height = 90;
    const x = t.getContext('2d'); x.drawImage(c, 0, 0, 160, 90);
    const d = x.getImageData(0, 0, 160, 90).data; let n = 0;
    for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - 0x1f) < 4 && Math.abs(d[i + 1] - 0x4d) < 4 && Math.abs(d[i + 2] - 0x24) < 4) n++;
    return n / (160 * 90);
  });
  console.log('udział pustego tła', tlo.toFixed(3));
  assert.ok(tlo < 0.05, 'the ground covers the screen');

  // A dialog with two paragraphs.
  const tekst = 'Dowódca naboru czeka na ciebie przed posterunkiem, przy samej bramie. Porozmawiaj z nim, zanim zrobi się ciemno!\n\nA potem zanieś zgłoszenie urzędnikowi – złota strzałka pokaże drogę. Zażółć gęślą jaźń 🙂.';
  await page.evaluate((t) => {
    const s = window.__game.scene.getScene('game');
    window.__wybor = [];
    s.dialog({ title: 'Dowódca naboru', text: t, buttons: ['Rozumiem'], kto: { portret: 'nabor_dowodca' }, onChoose: (i) => window.__wybor.push(i) });
  }, tekst);
  const stan = () => page.evaluate(() => {
    const ui = window.__game.scene.getScene('ui');
    const btns = ui.dialogButtons.filter((b) => b.index >= 0);
    const linie = ui.scrollRows.filter((r) => !r.btns).flatMap((r) => r.texts).map((t) => t.text).join('\n');
    return { strona: ui.strony ? [ui.strony.i, ui.strony.strony.length] : null, akapity: ui.pisanie?.akapity, widac: ui.pisanie?.widac, razem: ui.pisanie?.razem, pisze: !!ui.pisanie, przyciski: btns.map((b) => b.rect.visible), linie, box: ui.dialogBox?.getBounds().height };
  });
  await page.waitForTimeout(700);
  let s = await stan();
  console.log('w trakcie', s);
  assert.ok(s.pisze, 'text is written letter by letter');
  assert.ok(s.przyciski.every((v) => !v), 'no buttons while writing');
  assert.ok(s.linie.length > 3 && s.linie.length < 70, `part written (${s.linie.length})`);
  const wys = s.box;
  await page.screenshot({ path: `work/pisanie/${tag}-dialog-pisze.png` });
  const tap = async () => { const c = await page.$('canvas'); const b = await c.boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + 40); await page.waitForTimeout(120); };
  // Restart the dialog so the tap surely comes while the first paragraph is still being written (a screenshot on a
  // slow machine can take longer than the paragraph).
  await page.evaluate((t) => { const ui = window.__game.scene.getScene('ui'); ui.closeDialog(); window.__game.scene.getScene('game').dialog({ title: 'Dowódca naboru', text: t, buttons: ['Rozumiem'], kto: { portret: 'nabor_dowodca' }, onChoose: () => {} }); }, tekst);
  await page.waitForFunction(() => { const p = window.__game.scene.getScene('ui').pisanie; return p && p.widac > 0; });
  await page.waitForTimeout(260);
  await tap();
  s = await stan();
  console.log('po 1. kliknięciu', s);
  assert.ok(s.pisze, 'after the 1st tap the second paragraph is still to come');
  assert.match(s.linie, /ciemno!/, 'first paragraph complete');
  assert.doesNotMatch(s.linie, /strzałka/, 'second paragraph not shown yet');
  assert.ok(s.przyciski.every((v) => !v), 'still no buttons');
  assert.equal(s.box, wys, 'the window keeps its size');
  await page.screenshot({ path: `work/pisanie/${tag}-dialog-akapit.png` });
  await tap();
  s = await stan();
  assert.ok(!s.pisze && s.przyciski.every(Boolean), 'second tap: all text and the button');
  assert.match(s.linie, /🙂/, 'emoji intact');
  await page.screenshot({ path: `work/pisanie/${tag}-dialog-pelny.png` });
  const realErrors = errors.filter((e) => !/Failed to load resource|net::ERR|404|favicon|supabase/i.test(e));
  if (realErrors.length) console.log('błędy konsoli:', realErrors);
  assert.equal(realErrors.length, 0, 'no console errors');
  console.log(`✓ ${tag}`);
} finally {
  await browser.close();
  server.httpServer.close();
}
