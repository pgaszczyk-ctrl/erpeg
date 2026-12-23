// Backpack | Zbiory | Trofea in the Trunk and at the merchant's (owner, 23 Dec 2026). Isolated account and map.
// Run: VITE_TEST=1 npx vite build --outDir dist-test && BUILD_DIR=dist-test node scripts/tests/browser-zasoby.mjs [DEVICE=desktop|landscape|portrait|small]
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { preview } from 'vite';
import { zapamietaj, wejdz } from './wejscie.mjs';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const PORT = Number(process.env.PORT || 4197);
const server = await preview({ build: { outDir: process.env.BUILD_DIR || 'dist' }, preview: { host: '127.0.0.1', port: PORT, strictPort: true } });
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
await mkdir('work/zasoby', { recursive: true });
const ring = [0, 0, 6000, 0, 0, 6000, -6000, 0];
const map = { unitsPerM: 1.92, w: 6000, h: 6000, bounds: { minLat: 51.2, maxLat: 51.3, minLon: 22.4, maxLon: 22.5 },
  boundary: [ring], areas: [['paved', ring]], lines: [['minor', 0, [0, 3000, 6000, 0], 'Test']], buildings: [], pois: [], towns: [['Lublin', 3000, 3000]] };
const noweTrofea = 'skora_weza luska_trzcinowa skorupa_kraba szronowy_krysztal zarzacy_wegielek zarowy_tryb lont luska_naboju parowa_ostroga luska_kajmana zab_kajmana zloty_kiel_kajmana galazka_borowego plotno_baby_wodnej sierp_poludnicy oko_licha'.split(' ');
const trofea = Object.fromEntries('luska kiel szczurzy_zab pazur_kopacza nic_pajecza sadza zebatki sprezyna blona_skrzydla koci_was zywica twarda_kora skora_bagniaka kiel_dzika karapaks kolec rog_kozicy pioro_sepa wegiel ruda_zelaza'.split(' ').concat(noweTrofea).map((k, i) => [k, i + 3]));
try {
  for (const [name, width, height, mobile] of [['desktop', 1366, 768, false], ['landscape', 844, 390, true], ['portrait', 390, 844, true], ['small', 667, 375, true]]) {
    if (process.env.DEVICE && name !== process.env.DEVICE) continue;
    const context = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile, locale: 'pl-PL', reducedMotion: 'reduce' });
    await context.addInitScript(() => { localStorage.setItem('exp-wyglad-pokazany:jam', '1'); Element.prototype.requestFullscreen = () => Promise.reject(new Error('fixture')); });
    await context.route('**/map/lublin.json', r => r.fulfill({ json: map }));
    await context.route('**/map/world.json', r => r.fulfill({ json: { lublin: [], towns: [], edges: [] } }));
    const saves = [];
    await context.route('**/*.supabase.co/**', r => {
      const fn = new URL(r.request().url()).pathname.split('/').pop();
      let body = true;
      if (fn === 'login') body = { token: 'fixture', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000,
        map_scale: 1.92, exp: 400, age: 12, dead: false, konto: true, save: { wersjaExp: 2, coins: 900, diamenty: 9, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 },
          missions: { zmarzniety_smok: 'active' }, namioty: [{ max: 20, left: 20 }], equip: { bron: 'kijek' }, resources: { miedz: 183, ...trofea },
          bag: [{ goods: 'drewno', counts: { drewno: 16, chrust: 180 } }, { goods: 'owoce', counts: { jablko: 120, sliwka: 5 } }, { goods: 'mikstury', counts: { mikstura: 3 } }, { goods: 'kamienie', counts: { kamien: 4 } }, { item: 'zelazny' }, { item: 'zelazny_helm' }] } } };
      if (fn.startsWith('save_game')) saves.push(r.request().postDataJSON().p_save);
      if (fn === 'save_game_v2') body = true;
      if (fn === 'game_settings') body = {};
      if (['game_content', 'school_quizzes', 'game_ports', 'game_stwory', 'kurier_wiesci'].includes(fn)) body = [];
      if (fn === 'server_now') body = new Date().toISOString();
      if (fn === 'ma_stan') body = { enabled: false };
      return r.fulfill({ json: body });
    });
    await zapamietaj(context);
    const page = await context.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const zdjecie = co => page.screenshot({ path: `work/zasoby/${name}-${co}.png` });
    await page.goto(`http://127.0.0.1:${PORT}/?lang=pl&pogoda=czysto&ostrosc=1&live=1&nabor=0&lowiska=0`);
    await wejdz(page);
    await page.waitForFunction(() => window.__game?.scene.isActive('game') && document.getElementById('loading-map')?.hidden !== false, null, { timeout: 60000 });
    await page.evaluate(() => { const s = window.__game.scene.getScene('game'); s.noHurtUntil = s.protectUntil = Infinity; window.__game.scene.getScene('ui').closeDialog(); });
    const klik = async q => { await (typeof q === 'string' ? page.locator(q).first() : q).click(); };
    const zasob = k => page.evaluate(k => window.__gear.resources.counts[k] ?? 0, k);

    const sprawdzIkony = async (selector, paths, size) => {
      const icons = await page.locator(selector).evaluateAll(async imgs => Promise.all(imgs.map(async img => {
        await img.decode();
        return [img.getAttribute('src'), img.naturalWidth, img.naturalHeight, getComputedStyle(img).transform];
      })));
      assert.deepEqual(icons.sort(), paths.map(path => [path, size, size, 'none']).sort(), selector);
    };
    const zakladki = root => sprawdzIkony(`${root} .zp-zakladka img`,
      ['plecak', 'zbiory', 'trofea'].map(id => `ui/zakladki/${id}.png`), 128);
    const zasoby = (root, ids) => sprawdzIkony(ids.map(id => `${root} [data-zasob="${id}:0"] img`).join(','),
      ids.map(id => `items_hd/${id}.png`), 256);

    // ---- the Trunk
    await page.evaluate(() => window.__game.scene.getScene('ui').openCharacter('eq'));
    await page.locator('#character .zp-pasek').waitFor();
    assert.equal(await page.evaluate(() => window.__gear.bag.filter(Boolean).length), 2, 'only items in the backpack');
    assert.match(await page.locator('#character [data-widok=plecak]').innerText(), /2\/20/);
    assert.deepEqual(await page.locator('#character .zp-zakladka').evaluateAll(b => b.map(x => [x.ariaLabel, x.innerText.trim()])), [['Plecak 2/20', '2/20'], ['Zbiory', ''], ['Trofea', '']], 'pictures instead of words');
    await zakladki('#character');
    const siatka = () => page.locator('#character .sl-bag').evaluate(e => { const b = e.closest('.k-body'); return { h: e.offsetHeight, w: e.offsetWidth, scroll: b.scrollHeight - b.clientHeight }; });
    const g0 = await siatka();
    await zdjecie('kufer-plecak');
    await klik('#character [data-widok=zbiory]');
    await zasoby('#character', ['kamien']);
    const g1 = await siatka();
    assert.deepEqual(await page.locator('#character [data-zasob^=jablko]').allInnerTexts(), ['99', '21']);
    assert.deepEqual(await page.locator('#character [data-zasob^=chrust]').allInnerTexts(), ['99', '81']);
    assert.equal(await page.locator('#character [data-zasob^=miedz]').count(), 0);
    await klik('#character [data-zasob="chrust:1"]');
    assert.match(await page.locator('#character .k-card').innerText(), /180/);
    await zdjecie('kufer-zbiory');
    await klik('#character [data-widok=trofea]');
    await page.waitForTimeout(100);
    assert.equal(await page.locator('#character [data-zasob]').count(), Object.keys(trofea).length + 2);
    await zasoby('#character', noweTrofea);
    await zdjecie('kufer-trofea');
    await klik('#character [data-zasob="parowa_ostroga:0"]');
    await sprawdzIkony('#character .k-card .c-card-icon img', ['items_hd/parowa_ostroga.png'], 256);
    await zdjecie('kufer-ostroga');
    console.log(name, 'backpack/tab grid', g0, g1);
    assert(Math.abs(g0.h - g1.h) < 6 && g1.scroll <= g0.scroll + 1, 'the trunk keeps its size between tabs');
    if (name === 'landscape' || name === 'small') assert(g0.scroll <= 1, `the equipment page fits without scrolling (${g0.scroll})`);
    // Dropping one cell keeps the other.
    await klik('#character [data-widok=zbiory]');
    await klik('#character [data-zasob="jablko:1"]');
    await klik('#character [data-akcja=wyrzuc]');
    await klik('#character .k-tak');
    assert.equal(await zasob('jablko'), 99);
    if (name === 'desktop') assert(!/jabłka/i.test(await page.locator('#k-zasoby').innerText()), 'no goods in the purse list');
    await klik('#character .k-valve');
    await page.locator('#character').waitFor({ state: 'detached' });

    // The dropped cell lies on the ground, then the hero (still standing there) picks all of it up again.
    await page.waitForFunction(() => window.__gear.resources.counts.jablko === 120, null, { timeout: 20000 });
    await page.evaluate(() => { window.__gear.resources.counts.jablko = 99; });

    // ---- the merchant
    await page.evaluate(() => { const s = window.__game.scene.getScene('game'); s.openShop({ id: 'shop:fixture', kind: 'shop', name: 'Żabka', door: { x: s.player.x, y: s.player.y } }); });
    await page.locator('#shop .zp-pasek').waitFor();
    await page.waitForTimeout(600);
    const miesciSie = async () => assert(await page.evaluate(() => { const b = document.querySelector('#shop .s26-box'); return b.scrollHeight <= b.clientHeight + 1 && b.scrollWidth <= b.clientWidth + 1; }), 'the shop fits');
    await miesciSie();
    assert(await page.locator('#shop .zp-zakladka').evaluateAll(a => a.every(b => b.scrollWidth <= b.clientWidth)), 'the tabs fit their pictures and the count');
    await zakladki('#shop');
    await zdjecie('sklep-plecak');
    assert(!/limit/i.test(await page.locator('#shop').innerText()), 'no "bez limitu" text');
    await klik('#shop [data-widok=zbiory]');
    await zasoby('#shop', ['kamien']);
    await klik('#shop [data-zasob^=drewno]');
    const pole = page.locator('#shop .s26-quantity input');
    await pole.fill('1');
    assert.equal(await page.locator('#shop .s26-uwaga').innerText(), '', '15 of 16 logs stay for Martin');
    await pole.fill('2');
    assert.match(await page.locator('#shop .s26-uwaga').innerText(), /Potrzebne do zadania.*15/);
    await zdjecie('sklep-zbiory');
    await miesciSie();
    await klik('#shop [data-zasob^=jablko]');
    await klik('#shop .s26-maks');
    assert.equal(await pole.inputValue(), '99');
    const c0 = await page.evaluate(() => window.__session.coins);
    await klik('#shop .s26-review');
    await zdjecie('sklep-potwierdz');
    await klik('#shop .s26-commit');
    await page.waitForFunction(n => window.__session.coins === n, c0 + 198);
    assert.equal(await zasob('jablko'), 0);
    // Several kinds at once: one brushwood cell and the potions, the rest stays.
    await klik('#shop [data-focus=kilka]');
    await klik('#shop [data-zasob="chrust:0"]');
    await klik('#shop [data-zasob="sliwka:0"]');
    await klik('#shop [data-zasob="mikstura:0"]');
    await klik('#shop [data-zasob="mikstura:0"]');
    assert.match(await page.locator('#shop [data-action="sell:many"]').innerText(), /312/);
    await zdjecie('sklep-kilka');
    await miesciSie();
    await klik('#shop [data-action="sell:many"]');
    await page.waitForFunction(n => window.__session.coins === n, c0 + 198 + 312);
    assert.deepEqual([await zasob('chrust'), await zasob('sliwka'), await zasob('mikstura')], [81, 0, 3]);
    await klik('#shop [data-widok=trofea]');
    assert.deepEqual(await page.locator('#shop [data-zasob^=miedz]').allInnerTexts(), ['99', '84']);
    await zasoby('#shop', noweTrofea);
    await zdjecie('sklep-trofea');
    await klik('#shop [data-zasob="parowa_ostroga:0"]');
    await sprawdzIkony('#shop .s26-hero-image img', ['items_hd/parowa_ostroga.png'], 256);
    await zdjecie('sklep-ostroga');
    await page.waitForTimeout(1500);
    const s = saves.at(-1);
    assert(s && s.resources.chrust === 81 && !s.bag.some(x => x && 'goods' in x), 'saved outside the backpack');
    await klik('#shop .s26-close');

    await page.locator('#shop').waitFor({ state: 'detached' });

    // ---- the alchemist: brewing takes from the tab; a failed save gives everything back
    const alchemik = (id, zapis) => page.evaluate(async ([id, zapis]) => {
      const g = window.__game.scene.getScene('game'), dialog = g.dialog, keep = g.keepFog;
      let a; g.dialog = d => { a = d.alchemist; }; g.openAlchemist({ name: 'Test' }); g.dialog = dialog;
      if (!zapis) g.keepFog = () => { throw new Error('fixture'); };
      window.__gear.resources.counts.jablko = 60;
      const p = window.__gear.resources.counts.mikstura;
      const wynik = await a.confirm(id, a.read().revision);
      g.keepFog = keep;
      return [wynik, window.__gear.resources.counts.jablko, window.__gear.resources.counts.mikstura - p];
    }, [id, zapis]);
    assert.deepEqual(await alchemik('mikstura', false), ['error', 60, 0]);
    assert.deepEqual(await alchemik('mikstura', true), ['ok', 10, 1]);
    assert.deepEqual(errors, []);
    console.log('PASS', name);
    await context.close();
  }
} finally { await browser.close(); await server.close?.(); server.httpServer?.close(); }
process.exit(0);
