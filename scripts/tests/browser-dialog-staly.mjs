// Stationary conversation frame, alternating speaker portrait, short/long replies and phone resize.
// Run after a build: npx vite preview --port 4173; node scripts/tests/browser-dialog-staly.mjs
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const server = process.env.BASE_URL ? null : await (await import('vite')).preview({ build: { outDir: process.env.BUILD_DIR || 'dist-test' }, preview: { host: '127.0.0.1', port: 4173, strictPort: true } });
const base = process.env.BASE_URL || 'http://127.0.0.1:4173/';
await mkdir('work/dialog-staly', { recursive: true });
const browser = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
try {
  for (const [name, viewport, touch] of [
    ['pc', { width: 1280, height: 720 }, false],
    ['telefon', { width: 844, height: 390 }, true],
    ['pion', { width: 390, height: 844 }, true],
  ]) {
    const ctx = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, locale: 'pl-PL' });
    await ctx.route('**/*.supabase.co/**', r => {
      const n = new URL(r.request().url()).pathname.split('/').pop();
      let body = null;
      if (n === 'login') body = { token: 't', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92, save: { wersjaExp: 2, coins: 500, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 } }, exp: '450', dead: false, age: 12, konto: true, immortal: true } };
      if (/game_content|school_quizzes|game_ports|kurier_wiesci|my_characters/.test(n)) body = [];
      if (n === 'game_settings' || n === 'game_stwory') body = {};
      if (n === 'server_now') body = new Date().toISOString();
      if (n === 'weather') body = { cell: 'test', at: new Date().toISOString(), h: [] };
      if (['heartbeat', 'save_game', 'save_game_v2', 'logout', 'log_error'].includes(n)) body = true;
      return r.fulfill({ json: body });
    });
    const ring = [0, 0, 5760, 0, 0, 5760, -5760, 0];
    await ctx.route('**/map/lublin.json', r => r.fulfill({ json: { unitsPerM: 1.92, w: 6000, h: 6000, bounds: { minLat: 51.2, maxLat: 51.3, minLon: 22.4, maxLon: 22.5 }, boundary: [ring], areas: [['paved', ring]], lines: [['minor', 0, [0, 3000, 5760, 0], 'Test']], buildings: [], pois: [], towns: [['Lublin', 2880, 2880]] } }));
    await ctx.route('**/map/world.json', r => r.fulfill({ json: { lublin: [], towns: [], edges: [] } }));
    const p = await ctx.newPage(), errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.addInitScript(() => {
      localStorage.setItem('exp-postac', JSON.stringify({ name: 'Jam', code: 'ANGELIKA' }));
      localStorage.setItem('exp-instalacja-proponowana', '1');
    });
    await p.goto(base + '?lang=pl&ostrosc=1&pogoda=czysto');
    const go = p.getByRole('button', { name: /Kontynuuj|▶ Jam/ });
    await go.waitFor({ timeout: 90000 });
    await p.evaluate(() => document.querySelectorAll('dialog#instalacja').forEach(d => d.remove()));
    await go.click();
    await p.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 180000 });
    await p.waitForFunction(() => { const cover = document.querySelector('#loading-map'); return !cover || cover.hidden; }, null, { timeout: 180000 });
    const show = async (right, text, buttons = ['Dalej', 'Zamknij'], typing = false) => {
      await p.evaluate(({ right, text, buttons, typing }) => {
        const ui = window.__game.scene.getScene('ui');
        ui.showDialog({ title: right ? 'Piekarka' : 'Urzędnik', text, buttons, zamknij: buttons.length - 1,
          wypowiedz: { prawa: right, portret: 'gracz', kolejna: true }, natychmiast: !typing,
          onChoose: i => { window.__wybor = i; } });
      }, { right, text, buttons, typing });
      await p.waitForTimeout(100);
      return state();
    };
    const state = () => p.evaluate(() => {
      const ui = window.__game.scene.getScene('ui'), panel = ui.dialogBox.list[0];
      const portrait = ui.dialogBox.list.find(o => o.type === 'Image');
      return { frame: Array.from(panel.commandBuffer), portrait: portrait?.x,
        buttons: ui.dialogButtons.map(b => ({ index: b.index, x: b.rect.x, y: b.rect.y, h: b.rect.height, visible: b.rect.visible })),
        scroll: ui.scrollMax, view: ui.view, typing: !!ui.pisanie };
    });
    const left = await show(false, 'Jak dużego?');
    await p.waitForFunction(() => window.__game.scene.getScene('ui').dialogBox.list.some(o => o.type === 'Image'));
    const readyLeft = await state();
    const right = await show(true, 'Osiem kilo. Przytwierdzony na dwie śruby do ciężkiej podstawki.');
    assert.deepEqual(left.frame, right.frame, name + ': frame stays fixed across speaker/text changes');
    assert.deepEqual(left.buttons, right.buttons, name + ': buttons stay fixed');
    assert(right.portrait > readyLeft.portrait, name + ': portrait changes sides');
    await p.screenshot({ path: `work/dialog-staly/${name}.png`, timeout: 90000 });
    const long = await show(false, 'Dłuższa wypowiedź nadal musi mieścić się w tym samym oknie. '.repeat(30));
    assert.deepEqual(long.frame, left.frame, name + ': long replies preserve frame');
    assert(long.scroll > 0, name + ': long reply scrolls');
    await p.evaluate(() => { const ui = window.__game.scene.getScene('ui'); ui.setDialogScroll(ui.scrollMax); });
    const end = await state();
    assert(end.buttons.every(b => b.visible && b.y + b.h - end.scroll < end.view.height), name + ': long reply buttons reachable');
    const typed = await show(true, 'Osiem kilo. Przytwierdzony na dwie śruby do ciężkiej podstawki.', ['Dalej', 'Zamknij'], true);
    await p.waitForTimeout(700);
    assert.deepEqual(typed.frame, (await state()).frame, name + ': typing preserves frame');
    await p.evaluate(() => window.__game.scene.getScene('ui').dopiszDoKonca());
    if (touch) {
      await p.evaluate(() => document.fullscreenElement && document.exitFullscreen());
      await p.setViewportSize({ width: 844, height: 340 });
      await p.waitForTimeout(500);
      const resized = await show(false, 'Jak dużego?');
      assert(resized.buttons.every(b => b.y >= 0 && b.y + b.h <= resized.view.height), name + ': buttons fit after resize');
    }
    await p.evaluate(() => { const ui = window.__game.scene.getScene('ui'); const b = ui.dialogButtons[0].rect; ui.onDialogTap(b.x + b.width / 2, b.y + b.height / 2); });
    // Let the dialog's anti-double-tap guard expire before the real input check.
    await p.waitForTimeout(300);
    await p.evaluate(() => { const ui = window.__game.scene.getScene('ui'); if (!ui.dialogBox) return; const b = ui.dialogButtons[0].rect; ui.onDialogTap(b.x + b.width / 2, b.y + b.height / 2); });
    assert.equal(await p.evaluate(() => window.__wybor), 0, name + ': button still selects');
    assert.deepEqual(errors, [], name + ': no browser errors');
    console.log('PASS', name, 'stationary frame, portrait sides, typing, scrolling, resize, choice');
    await ctx.close();
  }
} finally { await browser.close(); await server?.httpServer.close(); }
