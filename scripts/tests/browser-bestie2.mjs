// Atlas bestiariusza, etap 2b – fala A (kominiarz, rdzawiec, zębatkowy żuk + Nakręcany Taran, gacek, dachowiec, rurowy golem,
// skrzyniak): rysunki, Zasłona, Pancerz, Taran, rdza, dachowiec w Rodzinnym, skrzyniak (mimikra), talizman z trofeów, Księga.
// Uruchom: npm run build && node scripts/tests/browser-bestie2.mjs   (TELEFON=1)
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { preview } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const phone = process.env.TELEFON === '1', tag = phone ? 'tel' : 'pc';
const PORT = 4183;
const server = await preview({ build: { outDir: process.env.PREVIEW_OUTDIR || 'dist' }, preview: { host: '127.0.0.1', port: PORT, strictPort: true } });
const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE, args: ['--no-sandbox', '--enable-unsafe-swiftshader'], chromiumSandbox: false });
await mkdir('work/bestie', { recursive: true });
const context = await browser.newContext({ viewport: phone ? { width: 844, height: 390 } : { width: 1280, height: 800 }, isMobile: phone, hasTouch: phone, locale: 'pl-PL' });
await context.route('**/*.supabase.co/**', r => {
  const name = new URL(r.request().url()).pathname.split('/').pop(); let body = null;
  if (name === 'login') body = { token: 'fixture', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92,
    exp: 400, dead: false, age: 12, konto: true, save: { coins: 0, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 }, equip: { bron: 'kijek' } } } };
  if (['heartbeat', 'logout', 'log_error', 'save_game'].includes(name)) body = true;
  if (['game_content', 'school_quizzes', 'game_ports', 'kurier_wiesci', 'my_characters', 'game_stwory'].includes(name)) body = [];
  if (name === 'game_settings') body = {}; if (name === 'server_now') body = new Date().toISOString(); return r.fulfill({ json: body });
});
await context.addInitScript(() => { if (!sessionStorage.getItem('t')) { sessionStorage.setItem('t', '1'); localStorage.setItem('exp-bez-pajakow', '0'); } });
const page = await context.newPage(), errors = [];
page.on('pageerror', e => { errors.push(e.message); console.error(e.stack); });
const game = (fn, arg) => page.evaluate(fn, arg);
const czekaj = (fn, arg, ms = 15000) => page.waitForFunction(fn, arg, { timeout: ms });
// Otwarta łąka na Czechowie (blisko, ale z dala od budynków).
const [LAT, LON] = [51.2735, 22.5530];
try {
  await page.goto(`http://127.0.0.1:${PORT}/?lang=pl&pogoda=czysto&ostrosc=1&live=1&mieszkancy3d=0&stwory3d=0&scenki=0#postac=Jam&kod=ANGELIKA`);
  await page.waitForFunction(() => window.__game?.scene.getScene('game')?.player && document.getElementById('loading-map')?.hidden !== false, null, { timeout: 180000 });
  await game(([lat, lon]) => {
    const s = window.__game.scene.getScene('game');
    const t = s.toast.bind(s); window.__toasty = []; s.toast = (x, ms) => { window.__toasty.push(x); t(x, ms); };
    s.noHurtUntil = Infinity; s.protectUntil = Infinity; window.__session.immortal = true; s.fogView?.setVisible?.(false);
    // Czyste pole bez innych stworów (łowiska/gangi poza tym testem).
    for (const e of [...s.enemies]) e.destroy(); s.enemies = [];
    const p = s.city.fromLatLon(lat, lon);
    const w = s.city.reachableNear(p.x, p.y) ?? p;
    s.player.setPosition(w.x, w.y); s.cameras.main.centerOn(w.x, w.y); s.cameras.main.setZoom(5);
    window.__start = { x: w.x, y: w.y };
    window.__spawn = (kind, dx, dy) => {
      const e = s.spawnEnemy(w.x + dx, w.y + dy, undefined, kind);
      e.temp = true; e.lowiskoHome = { x: w.x + dx, y: w.y + dy, r: 200 };
      return e;
    };
  }, [LAT, LON]);
  await page.mouse.click(5, 5).catch(() => {});
  const czysc = () => game(() => { const s = window.__game.scene.getScene('game'); for (const e of [...s.enemies]) e.destroy(); s.enemies = []; for (const [e, ai] of s.wilki) { ai.destroy(); s.wilki.delete(e); } s.wSieci = null; s.player.setPosition(window.__start.x, window.__start.y); });


  const S = 'window.__game.scene.getScene("game")';
  // ---- plansza: fala A w rzędzie + modele z bliska ----
  const rodzaje = ['kominiarz', 'rdzawiec', 'zebatkowy_zuk', 'nakrecany_taran', 'gacek', 'dachowiec', 'rurowy_golem', 'skrzyniak'];
  await game(r => { r.forEach((k, i) => { const e = window.__spawn(k, -84 + i * 24, -18); e.peaceful = true; e.mimikra = false; }); }, rodzaje);
  await czekaj(n => window.__game.scene.getScene('game').enemies.filter(e => String(e.texture.key).startsWith('chibi')).length >= n, rodzaje.length, 60000);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `work/bestie/${tag}-fala-plansza.png` });
  for (let i = 0; i < 30; i++) {
    if (await game(r => r.every(k => window.__game.scene.getScene('game').obrazStwora(k)), rodzaje)) break;
    await page.waitForTimeout(500);
  }
  await game(r => {
    const s = window.__game.scene.getScene('game'), d = document.createElement('div');
    d.id = 'plansza'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#d8c8a0;display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:center;gap:24px;padding:30px;font:13px sans-serif';
    for (const k of r) { const u = s.obrazStwora(k); const f = document.createElement('figure'); f.style.cssText = 'margin:0;text-align:center';
      const im = new Image(); im.src = u; im.onload = () => { im.style.width = im.naturalWidth * 4 + 'px'; }; im.style.imageRendering = 'pixelated';
      f.append(im, Object.assign(document.createElement('figcaption'), { textContent: k })); d.append(f); }
    document.body.append(d);
  }, rodzaje);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `work/bestie/${tag}-fala-modele.png` });
  await game(() => document.getElementById('plansza').remove());
  await czysc();

  // ---- Zasłona (kominiarz): chmura sadzy w miejscu bohatera, ekran ciemnieje; wyjście z chmury rozjaśnia ----
  await game(() => { window.__k = window.__spawn('kominiarz', 26, 0); });
  await czekaj(() => { const s = window.__game.scene.getScene('game'); return s.zaslonaDo > s.time.now; }, null, 30000);
  await page.waitForTimeout(700);
  assert.ok(await game(() => window.__game.scene.getScene('game').zaslonaObraz?.alpha > 0.3), 'ekran ciemnieje w chmurze');
  await page.screenshot({ path: `work/bestie/${tag}-zaslona.png` });
  await game(() => { const s = window.__game.scene.getScene('game'); window.__k.destroy(); s.player.setPosition(s.player.x - 90, s.player.y); });
  await page.waitForTimeout(1500);
  assert.ok(await game(() => window.__game.scene.getScene('game').zaslonaObraz.alpha < 0.1), 'poza chmurą jasno');
  console.log('Zasłona: OK');
  await czysc();

  // ---- Pancerz (żuk): od przodu odbite, od tyłu zwykle, lód zbija ----
  await game(() => { window.__z = window.__spawn('zebatkowy_zuk', 10, 0); const s = window.__game.scene.getScene('game'); window.__z.hit({ x: window.__z.x - 5, y: window.__z.y }, s.time.now, 1, { bohater: true, rodzaj: 'ostrze' }); });
  await czekaj(() => { const s = window.__game.scene.getScene('game'); return window.__z.pancerzDo > s.time.now; }, null, 30000);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `work/bestie/${tag}-pancerz.png` });
  const pz = await game(() => {
    const s = window.__game.scene.getScene('game'), e = window.__z, k = e.pancerzKat;
    const przod = { x: e.x + Math.cos(k) * 8, y: e.y + Math.sin(k) * 8 }, tyl = { x: e.x - Math.cos(k) * 8, y: e.y - Math.sin(k) * 8 };
    const h0 = e.hp; e.hit(przod, s.time.now, 3, { bohater: true, rodzaj: 'ostrze' }); const h1 = e.hp;
    e.hit(tyl, s.time.now + 1, 3, { bohater: true, rodzaj: 'ostrze' }); const h2 = e.hp;
    e.hit(przod, s.time.now + 2, 1, { bohater: true, rodzaj: 'ostrze', zywiol: 'mroz' });
    return { odbite: h0 - h1, tyl: h1 - h2, zbity: e.pancerzDo === 0, toast: window.__toasty.some(t => /Odbite/.test(t)) };
  });
  console.log('Pancerz:', JSON.stringify(pz));
  assert.equal(pz.odbite, 0, 'od przodu odbite'); assert.ok(pz.tyl > 0, 'od tyłu rani'); assert.ok(pz.zbity, 'lód zbija pancerz'); assert.ok(pz.toast);
  await czysc();

  // ---- Taran (golem): po zamachu odsłonięty ----
  await game(() => { window.__g = window.__spawn('rurowy_golem', 9, 0); window.__g.lastProvokedAt = window.__game.scene.getScene('game').time.now; });
  await czekaj(() => { const s = window.__game.scene.getScene('game'); return window.__g.odslonietyDo > s.time.now || s.zaslonaDo > s.time.now; }, null, 30000);
  await page.screenshot({ path: `work/bestie/${tag}-golem.png` });
  console.log('Taran/para golema: OK');
  await czysc();

  // ---- Rdza (rdzawiec) ----
  await game(() => { window.__r = window.__spawn('rdzawiec', 12, 0); });
  await czekaj(() => { const s = window.__game.scene.getScene('game'); return s.rdzaDo > s.time.now || [...s.wilki.values()].some(ai => ai.strefy?.some(z => z.rdza)); }, null, 30000);
  await game(() => { const s = window.__game.scene.getScene('game'); const ai = [...s.wilki.values()].find(a => a.strefy?.some(z => z.rdza)); if (ai) { const z = ai.strefy.find(q => q.rdza); s.player.setPosition(z.x, z.y); } });
  await czekaj(() => { const s = window.__game.scene.getScene('game'); return s.rdzaDo > s.time.now; }, null, 5000);
  await page.screenshot({ path: `work/bestie/${tag}-rdza.png` });
  console.log('Rdza: OK');
  await czysc();

  // ---- Dachowiec w trybie Rodzinnym: syczy i ucieka ----
  const wiek = await game(() => { const w = window.__session.level.wiek; window.__session.level.wiek = 6; return w; });
  await game(() => { window.__c = window.__spawn('dachowiec', 14, 0); });
  await czekaj(() => window.__toasty.some(t => /syczy/.test(t)), null, 15000);
  await page.waitForTimeout(800);
  const odl = await game(() => { const s = window.__game.scene.getScene('game'); return Math.hypot(window.__c.x - s.player.x, window.__c.y - s.player.y); });
  console.log('Dachowiec (Rodzinny): odszedł na', Math.round(odl), 'px');
  assert.ok(odl > 14, 'kot ucieka');
  await game(w => { window.__session.level.wiek = w; }, wiek);
  await czysc();

  // ---- Skrzyniak: stoi jako skrzynia, uderzony pierwszy – krytyk ----
  await game(() => { window.__s = window.__spawn('skrzyniak', 0, -50); });
  await page.waitForTimeout(1500);
  assert.ok(await game(() => window.__s.mimikra), 'skrzyniak udaje skrzynię');
  await page.screenshot({ path: `work/bestie/${tag}-skrzyniak.png` });
  const sk = await game(() => { const s = window.__game.scene.getScene('game'), e = window.__s; const h = e.hp; e.hit({ x: e.x, y: e.y + 5 }, s.time.now, 5, { bohater: true }); return h - e.hp; });
  assert.equal(sk, 10, 'krytyk w skrzynię');
  console.log('Skrzyniak: OK');
  await czysc();

  // ---- Talizman z trofeów w warsztacie ----
  const tal = await game(() => {
    const s = window.__game.scene.getScene('game'), I = window.__inv;
    for (let i = 0; i < 4; i++) I.addFruit('blona_skrzydla');
    for (let i = 0; i < 2; i++) I.addFruit('sadza');
    window.__session.coins = 200;
    s.wytworzTalizman({ przedmiot: 'latarenka_blon', skladniki: [{ co: 'blona_skrzydla', ile: 4 }, { co: 'sadza', ile: 2 }], zloto: 80 });
    const wPlecaku = window.__gear.bag.some(x => x.item === 'latarenka_blon');
    window.__gear.bag = window.__gear.bag.filter(x => x.item !== 'latarenka_blon'); window.__gear.equip.talizman = 'latarenka_blon';
    return { wPlecaku, monety: window.__session.coins, blony: I.fruitCount('blona_skrzydla'), lampa: I.lampaBonus() };
  });
  console.log('Talizman:', JSON.stringify(tal));
  assert.ok(tal.wPlecaku); assert.equal(tal.monety, 120); assert.equal(tal.blony, 0); assert.equal(tal.lampa, 0.25);
  const warsztat = await game(() => { const s = window.__game.scene.getScene('game'); const p = s.city.places.find(q => q.kind === 'workshop'); if (!p) return false; s.openWorkshop(p, 2); return true; });
  if (warsztat) { await page.waitForTimeout(1200); await page.screenshot({ path: `work/bestie/${tag}-warsztat.png` }); await page.keyboard.press('Escape'); await page.waitForTimeout(500); }

  // ---- Księga: karty fali A ----
  await page.keyboard.press('c');
  await page.waitForSelector('#character [data-strona="stwory"]', { timeout: 10000 });
  await page.click('#character [data-strona="stwory"]');
  await page.waitForTimeout(2500);
  const karty = await page.$$eval('#character .ks-card', c => c.length);
  const znane = await page.$$eval('#character .ks-card:not(.ks-nie)', c => c.length);
  console.log('Księga: kart', karty, 'poznanych', znane);
  assert.ok(karty >= 24 && znane >= 7);
  await page.evaluate(() => { const c = [...document.querySelectorAll('#character .ks-card')].find(x => /Kominiarz/.test(x.textContent)); c?.scrollIntoView({ block: 'center' }); });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `work/bestie/${tag}-fala-ksiega.png` });
  assert.ok(errors.length === 0, errors.join('\n'));
  console.log('OK', tag);
} finally {
  await browser.close(); await server.close();
}
