// Run after VITE_TEST=1 npm run build. A local game with mocked account and map.
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const server = process.env.BASE_URL ? null : await (await import('vite')).preview({ build: { outDir: process.env.BUILD_DIR || 'dist' }, preview: { host: '127.0.0.1', port: 4298, strictPort: true } });
const base = process.env.BASE_URL || 'http://127.0.0.1:4298/';
await mkdir('work/shop-portraits', { recursive: true });
const browser = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--no-sandbox', '--disable-webgl'] });
try {
  for (const [name, viewport, touch] of [
    ['pc', { width: 1280, height: 720 }, false],
    ['telefon', { width: 844, height: 390 }, true],
    ['pion', { width: 390, height: 844 }, true],
  ]) {
    const ctx = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, locale: 'pl-PL' });
    await ctx.route("**/*", r => new URL(r.request().url()).hostname === new URL(base).hostname ? r.continue() : r.abort());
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
      localStorage.setItem("exp-wyglad-pokazany:jam", "1");
      Element.prototype.requestFullscreen = () => Promise.reject(new Error("test"));
      localStorage.setItem('exp-postac', JSON.stringify({ name: 'Jam', code: 'ANGELIKA' }));
      localStorage.setItem('exp-instalacja-proponowana', '1');
    });
    await p.goto(base + '?lang=pl&ostrosc=1&pogoda=czysto');
    const go = p.getByRole('button', { name: /Kontynuuj/ });
    await go.waitFor({ timeout: 90000 });
    await p.evaluate(() => document.querySelectorAll('dialog#instalacja').forEach(d => d.remove()));
    await go.click();
    await p.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 180000 });
    await p.waitForFunction(() => { const cover = document.querySelector('#loading-map'); return !cover || cover.hidden; }, null, { timeout: 180000 });
    console.log('Game ready', name);
    p.setDefaultTimeout(7500);
    await p.evaluate(() => {
      const s = window.__game.scene.getScene('game');
      s.noHurtUntil = s.protectUntil = Infinity;
      window.__game.scene.getScene('ui').closeDialog();
      Object.assign(window.__gear, { bag: [{ goods:'drewno', counts:{ drewno:4, chrust:1 } }, { item:'luk' }, { item:'tarcza_drewniana' }],
        wear: { luk:6 }, ammo: { strzaly:143, belty:0, naboje:0 } });
      Object.assign(window.__session, { coins:15, diamenty:0 });
      s.openShop({id:'shop:fixture',kind:'shop',name:'Biedronka',door:{x:s.player.x,y:s.player.y}});
      window.__game.loop.sleep();
    });
    const portrait = p.locator('#shop .s26-portrait');
    const src = await portrait.evaluate(async el => { await el.decode(); return el.src; });
    assert.match(src, /sklepy\/.+\.webp$/);
    assert.equal(await p.locator('#shop select').count(), 0);
    await p.locator('.s26-stock-tab img').evaluateAll(imgs => Promise.all(imgs.map(el => el.decode())));
    await p.screenshot({path:'work/shop-portraits/' + name + '.png'});
    const tab = id => p.locator('.s26-stock-tab[data-focus="category:' + id + '"]').click();
    await tab('ammo');
    assert.equal(await p.locator('.s26-stock [data-entry]').count(), 2);
    await tab('all');
    if (!touch) {
      await p.locator('[data-entry="repair:luk"]').dragTo(p.locator('.s26-player'));
      await p.locator('.s26-cancel').click();
    }
    await p.locator('.s26-player [data-focus="slot:0"]').click();
    await p.locator('.s26-detail .s26-kind').filter({ hasText:/chrust/i }).click();
    await p.locator('.s26-review').click();
    await p.locator('.s26-confirm .s26-kind').filter({ hasText:/drewno/i }).click();
    await p.locator('.s26-confirm .s26-quantity button').last().click();
    await p.waitForTimeout(400);
    await p.locator('.s26-commit').click();
    assert.equal(await p.evaluate(() => window.__session.coins), 39);
    await p.evaluate(() => { window.__session.coins = 90000; });
    await tab('ammo');
    await p.locator('[data-entry="ammo:strzaly:57"]').click();
    await p.locator('.s26-review').click();
    await p.waitForTimeout(400);
    await p.locator('.s26-commit').click();
    assert.equal(await p.evaluate(() => window.__gear.ammo.strzaly), 200);
    assert.equal(await portrait.evaluate(el => el.src), src);
    if (!touch) {
      const shops = JSON.parse(await readFile('public/map/lublin.json', 'utf8')).places.filter(p => p[0] === 'shop');
      const result = await p.evaluate(async shops => {
        const s = window.__game.scene.getScene('game');
        const door = {x:s.player.x,y:s.player.y};
        const open = (id,name,kind = 'shop') => {
          s.openShop({id,kind,name,door});
          return document.querySelector('#shop .s26-portrait').src;
        };
        const cast = new Set(), byName = new Map();
        for (const [,name,id] of shops) {
          const src = open(id,name);
          if (!/\/sklepy\/(kupiec|przekupka)(-[2-5])?\.webp$/.test(src)) throw new Error(src);
          cast.add(src);
          if (!byName.has(name)) byName.set(name,new Set());
          byName.get(name).add(src);
        }
        await Promise.all([...cast].map(url => { const img = new Image(); img.src = url; return img.decode(); }));
        const same = ['Żabka','Groszek','Lidl','REWE','Carrefour','E.Leclerc'].every(name => open('shop:fixture',name) === open('shop:fixture','Biedronka'));
        const sharedCast = ['shop','merchant'].every(kind => open('shop:fixture','Test',kind) === open('shop:fixture','Test'));
        const a = {id:'left',kind:'shop',name:'Corner',door}, b = {id:'right',kind:'shop',name:'Mini',door};
        s.city.places.push(a,b);
        const dialog = s.dialog;
        let venues;
        try {
          s.dialog = data => { venues = data; };
          s.openPlace(a);
        } finally { s.dialog = dialog; }
        venues.onChoose(1);
        return { count:cast.size, same, sharedCast, venues:venues.buttons.slice(0,2),
          choice:document.querySelector('#s26-title').textContent, examples:Object.fromEntries(
            ['Żabka','Biedronka','Stokrotka','Lewiatan','Lidl','Groszek'].map(name=>[name,byName.get(name)?.size])) };
      }, shops);
      console.log(result);
      assert.equal(result.count,10);
      assert.ok(result.same && result.sharedCast);
      assert.deepEqual(result.venues,['Corner','Mini']);
      assert.equal(result.choice,'Mini');
      assert.ok(Object.values(result.examples).every(n=>n>1));
    }
    const specialist = async (kind,gearType,role) => {
      await p.evaluate(({kind,gearType}) => {
        const s = window.__game.scene.getScene('game');
        const place = {id:kind+':example', name:'Test', kind, gearType, door:{x:s.player.x,y:s.player.y}};
        if (kind === 'library') s.openShop(place);
        else s.openPlace(place,true);
      },{kind,gearType});
      const photo = kind === 'alchemist' ? p.locator('#alchemist .herbalist') : portrait;
      const path = await photo.evaluate(async el => { await el.decode(); return el.src; });
      assert.ok(path.includes(role),path);
      if (kind==='alchemist' || !touch) await p.screenshot({path:'work/shop-portraits/' + name + '-' + role + '.png'});
    };
    await specialist('gear','hardware','kowal');
    await specialist('gear','outdoor','mysliwy');
    await specialist('workshop',undefined,'mechanik');
    await specialist('library',undefined,'bohater_14');
    await specialist('alchemist',undefined,'zielarka');
    assert.deepEqual(errors, [], name + ': no browser errors');
    console.log('PASS', name, 'filters, shopping, selling and portraits');
    await ctx.close();
  }
} finally { await browser.close(); await server?.httpServer.close(); }
