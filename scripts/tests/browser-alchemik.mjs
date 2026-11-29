// VITE_TEST=1 npm run build && npm run preview -- --port 4173
// BROWSER_EXECUTABLE=/usr/bin/chromium node scripts/tests/browser-alchemik.mjs (TELEFON=1 for mobile)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const phone = process.env.TELEFON === '1';
const language = phone ? 'en' : 'pl';
const price = phone ? 75 : 200;
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_EXECUTABLE,
  args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
});
try {
  const context = await browser.newContext(phone
    ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }
    : { viewport: { width: 1280, height: 720 } });
  const saves = [];
  await context.route('**/*.supabase.co/**', route => {
    let body = true;
    const rpc = new URL(route.request().url()).pathname.split('/').pop();
    if (rpc === 'login') {
      body = {
        token: 't',
        player: {
          name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000,
          map_scale: 1.92, exp: 400, dead: false, age: 12,
          save: { coins: price, fruits: { jablko: 50 }, mikstury: 3, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 } },
        },
      };
    }
    if (rpc === 'game_settings') body = phone ? { alchemik_cena: price } : {};
    if (rpc === 'game_stwory') body = {};
    if (['game_content', 'school_quizzes', 'game_ports'].includes(rpc)) body = [];
    if (rpc === 'server_now') body = new Date().toISOString();
    if (rpc === 'save_game') saves.push(route.request().postDataJSON().p_save);
    return route.fulfill({ json: body });
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:4173/?lang=${language}&live=1&pogoda=czysto#postac=Jam&kod=ANGELIKA`);
  await page.waitForFunction(() => window.__game?.scene.isActive('game')
    && window.__game.scene.getScene('game').firstViewReady?.()
    && document.getElementById('loading-map')?.hidden, null, { timeout: 120000 });

  const open = () => page.evaluate(() => {
    const game = window.__game.scene.getScene('game');
    const ui = window.__game.scene.getScene('ui');
    ui.closeDialog();
    const pharmacy = game.city.places.find(p => p.kind === 'alchemist' && p.name === 'Dbam o Zdrowie');
    if (!pharmacy) throw new Error('The Lublin pharmacy was not loaded as an alchemist');
    game.openPlace(pharmacy);
    return ui.dialogAktualny.buttons;
  });
  async function choose(index) {
    await page.waitForFunction(i => {
      const ui = window.__game.scene.getScene('ui');
      return ui.time.now - ui.dialogOpenedAt >= 250 && ui.dialogButtons.some(b => b.index === i && b.rect.visible);
    }, index);
    await page.evaluate(i => {
      const ui = window.__game.scene.getScene('ui');
      const bounds = ui.dialogButtons.find(b => b.index === i).rect.getBounds();
      ui.onDialogTap(bounds.centerX, bounds.centerY);
    }, index);
  }
  const state = () => page.evaluate(() => {
    const { coins, mikstury, stats } = window.__session;
    const g = window.__game.scene.getScene('game');
    return { coins, potions: g.potions(), legacy: mikstury, spent: stats.spent };
  });
  const stacks = () => page.evaluate(() => window.__gear.bag.filter(s => s.goods === 'mikstury').map(s => s.counts.mikstura));

  // An old save's counter (3) moved into the backpack at login.
  assert.deepEqual(await state(), { coins: price, potions: 3, legacy: 0, spent: 0 });
  assert.deepEqual(await stacks(), [3]);
  const buttons = await open();
  assert.equal(buttons[1], phone ? `🪙 Buy potion – ${price} gold` : `🪙 Kup miksturę – ${price} złota`);
  await chooseAndCheckSave(1, 4, 50);
  assert.deepEqual(await state(), { coins: 0, potions: 4, legacy: 0, spent: price });
  await open();
  await choose(1);
  assert.deepEqual(await state(), { coins: 0, potions: 4, legacy: 0, spent: price });
  await open();
  await chooseAndCheckSave(0, 5, 0);
  assert.equal((await state()).potions, 5);
  // 99 per backpack slot, as many slots as the player wants.
  await page.evaluate(() => { window.__session.coins = 100000; window.__gear.bag = [{ goods: 'mikstury', counts: { mikstura: 99 } }]; });
  await open();
  await choose(1);
  assert.deepEqual(await stacks(), [99, 1]);
  // A backpack full of full stacks: the alchemist refuses, a dropped potion stays on the ground.
  await page.evaluate(() => { window.__gear.bag = Array.from({ length: 20 }, () => ({ goods: 'mikstury', counts: { mikstura: 99 } })); });
  const coins0 = (await state()).coins;
  await open();
  await choose(1);
  assert.equal((await state()).potions, 1980);
  assert.equal((await state()).coins, coins0);
  await page.evaluate(() => { const g = window.__game.scene.getScene('game'); g.upuscRzecz(g.player.x, g.player.y, 'mikstura'); });
  await page.waitForTimeout(2500);
  assert.equal((await state()).potions, 1980);
  await page.evaluate(() => { window.__gear.bag[3].counts.mikstura = 98; });
  await page.waitForTimeout(1500);
  assert.equal((await state()).potions, 1980);
  assert.equal(await page.evaluate(() => window.__game.scene.getScene('game').pickups.filter(p => p.active && p.getData('kind') === 'mikstura').length), 0);
  // Drinking takes one from the backpack.
  await page.evaluate(() => { const g = window.__game.scene.getScene('game'); g.player.hp = 1; g.healButton(); });
  assert.equal((await state()).potions, 1979);
  // An old admin-panel row 'serce' now drops a potion, not a heart.
  await page.evaluate(() => { const g = window.__game.scene.getScene('game'); g.lupZPanelu(g.player.x + 200, g.player.y, [{ co: 'serce', ile: 1 }]); });
  assert.equal(await page.evaluate(() => window.__game.scene.getScene('game').pickups.filter(p => p.active && p.getData('kind') === 'heart').length), 0);
  assert.deepEqual(errors, []);
  console.log(`PASS alchemist (${phone ? 'mobile EN, configured price' : 'desktop PL, default price'})`);

  function potionsIn(save) {
    return (save.bag ?? []).reduce((n, slot) => n + (slot?.counts?.mikstura ?? 0), 0) + (save.mikstury ?? 0);
  }
  async function chooseAndCheckSave(index, potions, apples) {
    await Promise.all([
      page.waitForEvent('response', {
        predicate: r => r.url().endsWith('/save_game') && r.ok()
          && potionsIn(r.request().postDataJSON().p_save) === potions,
      }),
      choose(index),
    ]);
    const save = saves.find(s => potionsIn(s) === potions);
    assert.equal(save?.coins, 0);
    assert.equal(save.bag.reduce((count, slot) => count + (slot.counts?.jablko ?? 0), 0), apples);
  }
} finally {
  await browser.close();
}
