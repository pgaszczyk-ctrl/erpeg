// The item card of a weapon with several added elements: Kufer and shop, desktop and phone. Isolated map and account.
// Needs a build (npx vite build). EKRAN=desktop|phone|upright, PORT. Screens in work/dodatki.
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { preview } from 'vite';
import { wejdz, zapamietaj } from './wejscie.mjs';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
await mkdir('work/dodatki', { recursive: true });
const PORT = Number(process.env.PORT || 4187);
const server = await preview({ preview: { host: '127.0.0.1', port: PORT, strictPort: true } });
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const ring = [0, 0, 5760, 0, 0, 5760, -5760, 0];
const map = { unitsPerM: 1.92, w: 3000, h: 3000, bounds: { minLat: 51.2, maxLat: 51.3, minLon: 22.4, maxLon: 22.5 }, boundary: [ring], areas: [['paved', ring]], lines: [['minor', 0, [0, 2880, 5760, 0], 'Test road']], buildings: [], pois: [], towns: [['Lublin', 2880, 2880]] };
try {
  for (const [name, width, height, mobile] of [['desktop', 1280, 800, false], ['phone', 844, 390, true], ['upright', 390, 844, true]].filter(([n]) => !process.env.EKRAN || process.env.EKRAN === n)) {
    const context = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 2, locale: 'pl-PL', reducedMotion: 'reduce' });
    const errors = [];
    await context.route('**/map/lublin.json', (r) => r.fulfill({ json: map }));
    await context.route('**/map/world.json', (r) => r.fulfill({ json: { lublin: [], towns: [], edges: [] } }));
    await context.route('**/*.supabase.co/**', (r) => {
      const fn = new URL(r.request().url()).pathname.split('/').pop(); let body = null;
      if (fn === 'login') body = { token: 'fixture', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 2880, start_y: 2880, map_scale: 1.92, exp: 4500, dead: false, age: 12, konto: true, save: { wersjaExp: 2, coins: 90000, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 }, equip: { bron: 'gromowladny' }, bag: [{ item: 'stalowy' }], skills: { miecz: 2000, luk: 0, magia: 0 } } } };
      if (['save_game', 'heartbeat', 'logout', 'log_error'].includes(fn)) body = true;
      if (['game_content', 'school_quizzes', 'game_ports', 'kurier_wiesci', 'my_characters', 'game_stwory'].includes(fn)) body = [];
      if (fn === 'game_settings') body = {}; if (fn === 'server_now') body = new Date().toISOString();
      return r.fulfill({ json: body });
    });
    await zapamietaj(context);
    const page = await context.newPage(); page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`http://127.0.0.1:${PORT}/?lang=pl&pogoda=czysto&ostrosc=1&live=1`);
    await wejdz(page);
    await page.waitForFunction(() => window.__game?.scene.isActive('game') && document.getElementById('loading-map')?.hidden !== false, null, { timeout: 100000 });
    // The planned sword with several elements lives only in this test: the steel one in the backpack gets them.
    await page.evaluate(() => { const s = window.__game.scene.getScene('game'); s.noHurtUntil = Infinity; for (const e of s.enemies) e.destroy(); s.enemies = [];
      Object.assign(window.__inv.item('stalowy'), { dodatki: { mroz: [1, 2], ogien: [2, 4], piorun: [1, 3], magia: [1, 2] } });
      window.__game.scene.getScene('ui').openCharacter('eq'); });
    await page.locator('#character .weapon-card').waitFor();
    const wiersze = () => page.locator('.weapon-card .c-stat').evaluateAll((l) => l.map((e) => [...e.children].map((c) => c.textContent).concat(getComputedStyle(e.lastElementChild).color)));
    const grom = await wiersze();
    assert.equal(grom[0][0], 'Obrażenia'); assert(grom.some((r) => r[0] === 'Piorun' && r[1] === '+1–9' && r[2] === 'rgb(125, 95, 0)'), JSON.stringify(grom));
    await page.screenshot({ path: `work/dodatki/${name}-gromowladny.png` });
    const slot = page.locator('.sl-cell[data-zone="bag"][data-key="0"]');
    const wybierz = async () => {
      await slot.dispatchEvent('pointerdown', { pointerId: 1, clientX: 1, clientY: 1 });
      await slot.dispatchEvent('pointerup', { pointerId: 1, clientX: 1, clientY: 1, bubbles: true });
    };
    await wybierz();
    const kilka = (await wiersze()).filter((r) => r[1].startsWith('+'));
    assert.deepEqual(kilka, [['Mróz', '+1–2', 'rgb(43, 100, 133)'], ['Ogień', '+2–4', 'rgb(163, 74, 24)'], ['Piorun', '+1–3', 'rgb(125, 95, 0)'], ['Magia', '+1–2', 'rgb(107, 75, 144)']]);
    // No comparison, no „physical”, no element icons (owner, 25 Dec 2026).
    assert.doesNotMatch(await page.locator('.weapon-card').innerText(), /Obecna|Masz założone|izyczn|Żywioł ciosów|[❄🔥⚡☀✦]/u);
    await page.screenshot({ path: `work/dodatki/${name}-kilka.png` });
    // How a pair suffix will look (names and ranges: content/afiksy.ts PARY_ZYWIOLOW; such ids don't drop yet).
    await page.evaluate(() => { const p = window.__inv.item('stalowy'); window.__kopia = { nazwa: p.nazwa, dodatki: p.dodatki }; p.nazwa = 'Stalowy miecz islandzki'; p.dodatki = { mroz: [1, 2], ogien: [1, 2] }; });
    await wybierz(); if (!(await page.locator('.c-card-name').innerText()).includes('islandzki')) await wybierz();
    assert.equal(await page.locator('.c-card-name').innerText(), 'Stalowy miecz islandzki');
    await page.screenshot({ path: `work/dodatki/${name}-islandzki.png` });
    await page.evaluate(() => Object.assign(window.__inv.item('stalowy'), window.__kopia));
    // A real blow in the running game: every element reaches the enemy.
    const cios = await page.evaluate(() => { const ui = document.querySelector('#character .k-close, #character [aria-label="Zamknij"]'); ui?.click();
      const s = window.__game.scene.getScene('game'); window.__game.scene.resume('game'); window.__gear.equip.bron = 'stalowy';
      const e = s.spawnEnemy(s.player.x + 12, s.player.y, 'fx', 'herszt'); e.hp = 10000; e.brain = () => {}; e.setVisible(true);
      const efekty = []; s.events.on('efekt-zywiolu', (x) => efekty.push(x.zywiol)); const los = Math.random; Math.random = () => 0;
      try { s.resolveAttack(new s.player.facing.constructor(s.player.x + 12, s.player.y + 2), s.time.now); } finally { Math.random = los; }
      return { ile: 10000 - e.hp, efekty }; });
    assert(cios.ile > 5, JSON.stringify(cios)); assert.deepEqual(cios.efekty, ['mroz', 'ogien', 'piorun']);
    // The same rows, in the same colours, in a shop window (selling the sword).
    await page.evaluate(() => { const s = window.__game.scene.getScene('game'); window.__gear.equip.bron = 'gromowladny'; window.__gear.bag = [{ item: 'stalowy' }]; for (const e of s.enemies) e.destroy(); s.enemies = [];
      s.openShop({ id: 'merchant:fixture', kind: 'merchant', name: 'Targ', door: { x: s.player.x, y: s.player.y } }, 1); });
    await page.locator('#shop').waitFor();
    const zakladka = page.locator('#shop [role="tab"]', { hasText: 'Sprzedaj' }); if (await zakladka.count()) await zakladka.first().click();
    await page.locator('#shop [data-entry="sell:bag:0"]').click();
    const sklep = await page.locator('#shop dd[class*="zyw-"]').evaluateAll((l) => l.map((e) => [e.previousElementSibling.textContent, e.textContent, getComputedStyle(e).color]));
    assert.deepEqual(sklep, kilka);
    await page.screenshot({ path: `work/dodatki/${name}-sklep.png` });
    assert.deepEqual(errors, []);
    console.log(`PASS ${name}`, JSON.stringify(kilka.map((r) => r.slice(0, 2).join(' '))), JSON.stringify(cios));
    await context.close();
  }
} finally { await browser.close(); await server.close(); }
