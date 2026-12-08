// A finger dragged over a scrollable dialog's buttons scrolls it and picks nothing; a short tap picks (owner, 8 Dec 2026).
// Also: „Wyjdź z gry” works in a fight. Run: npx vite preview --port 4173 & node scripts/tests/browser-menu-przewijanie.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
try {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, locale: 'pl-PL' });
  await context.route('**/*.supabase.co/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    let body = true;
    if (path.endsWith('/login')) body = { token: 't', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92, save: { coins: 500, story: { st: 'start', walked: 0 }, flagi: { samouczek: 1 } }, exp: 400, dead: false, died_at: null, age: 12 } };
    if (path.endsWith('/game_settings') || path.endsWith('/game_stwory')) body = {};
    if (path.endsWith('/game_content') || path.endsWith('/school_quizzes')) body = [];
    if (path.endsWith('/server_now')) body = new Date().toISOString();
    if (path.endsWith('/weather')) body = { cell: 'test', at: new Date().toISOString(), h: [] };
    if (path.endsWith('/settings')) body = { external: { google: false } };
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:4173/?lang=pl&pogoda=czysto&ostrosc=1#postac=Jam&kod=ANGELIKA');
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 240000 });
  await page.waitForFunction(() => !document.querySelector('.lm-on'), null, { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(4000);
  const cdp = await context.newCDPSession(page);
  const touch = async (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  // A long dialog that scrolls.
  await page.evaluate(() => {
    window.__wybor = [];
    window.__game.scene.getScene('game').dialog({ title: 'Lista', text: 'Wybierz', natychmiast: true, buttons: Array.from({ length: 10 }, (_, i) => 'Guzik ' + i), onChoose: (i) => window.__wybor.push(i) });
  });
  await page.waitForTimeout(600);
  const st = () => page.evaluate(() => { const ui = window.__game.scene.getScene('ui'); return { otwarte: ui.hasDialog, scrollY: ui.scrollY, scrollMax: ui.scrollMax, wybor: window.__wybor }; });
  const btnXY = (i) => page.evaluate((i) => { const ui = window.__game.scene.getScene('ui'); const r = ui.dialogButtons.find((b) => b.index === i).rect.getBounds(); const c = document.querySelector('canvas').getBoundingClientRect(); const k = c.width / ui.view.width; return [c.left + r.centerX * k, c.top + r.centerY * k]; }, i);
  let s = await st();
  assert(s.scrollMax > 0, 'dialog scrolls');
  const [x, y] = await btnXY(2);
  await page.evaluate(() => { window.__ev = []; for (const t of ['touchstart','touchmove','touchend']) window.addEventListener(t, (e) => window.__ev.push(t + ':' + e.touches.length), true); const ui = window.__game.scene.getScene('ui'); const o = ui.setDialogScroll.bind(ui); ui.setDialogScroll = (y) => { window.__ev.push('scroll ' + y); o(y); }; });
  await touch('touchStart', x, y);
  for (let k = 1; k <= 8; k++) { await touch('touchMove', x, y - k * 15); await page.waitForTimeout(30); }
  await touch('touchEnd');
  await page.waitForTimeout(300);
  s = await st();
  console.log('po przeciągnięciu', s, await page.evaluate(([x,y]) => document.elementFromPoint(x,y)?.outerHTML.slice(0,120), [x,y]));
  assert(s.otwarte && s.wybor.length === 0, 'dragging picks nothing');
  console.log(await page.evaluate(() => window.__ev.join(' ')));
  assert(s.scrollY > 50, 'dragging scrolled');
  const [x2, y2] = await btnXY(6);
  await touch('touchStart', x2, y2);
  await page.waitForTimeout(80);
  s = await st();
  assert(s.otwarte, 'press alone does not pick');
  await touch('touchEnd');
  await page.waitForTimeout(300);
  s = await st();
  console.log('po stuknięciu', s);
  assert.deepEqual(s.wybor, [6], 'short tap picks the button under the finger');
  // Quit in a fight: an enemy next to the hero, then „Wyjdź z gry” from the menu.
  const fight = await page.evaluate(() => { const g = window.__game.scene.getScene('game'); const e = g.spawnEnemy?.(g.player.x + 30, g.player.y, undefined, 'glut'); return { walka: g.inCombat(), e: !!e }; });
  console.log('walka', fight);
  await page.evaluate(() => { window.__game.scene.getScene('ui').openGameMenu(); });
  await page.waitForTimeout(500);
  await page.evaluate(() => { const ui = window.__game.scene.getScene('ui'); const c = ui.dialogChoose; ui.closeDialog(); c(4); });
  await page.waitForTimeout(3000);
  const wyszedl = await page.evaluate(() => !window.__game.scene.isActive('game') || !!document.getElementById('menu'));
  console.log('wyszedł z gry', wyszedl);
  assert(wyszedl, 'quit works in a fight');
  console.log('OK');
} finally { await browser.close(); }
