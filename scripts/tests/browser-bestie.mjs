// Atlas bestiariusza, etap 2a – nowe stwory i sztuczki w prawdziwej grze (mapa Lublina, bez danych graczy):
//  - szczur, Szczurzy Król, kopacz, stary kopacz, pająk, tkaczka rysują się kodem (chibi) – plansza w work/bestie,
//  - Sieć: pająk rzuca kłąb, bohater stoi, trzy cięcia uwalniają,
//  - Kradzież: szczur porywa łup z ziemi; zabity oddaje go z premią,
//  - Podział: od Szczurzego Króla odrywają się szczury,
//  - Wynurzenie: kopacz znika pod ziemią i wychodzi (kałuża błota),
//  - Mimikra: stary kopacz stoi jako kopiec, uderzony pierwszy – cios krytyczny,
//  - „Bez pająków”: pająk to Przędziuch (nazwa i rysunek) od razu, bez przeładowania,
//  - Księga stworów w Kufrze: karty, poznane po spotkaniu.
// Uruchom: npm run build && node scripts/tests/browser-bestie.mjs   (TELEFON=1)
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { preview } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const phone = process.env.TELEFON === '1', tag = phone ? 'tel' : 'pc';
const PORT = 4182;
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

  // ---- plansza: wszystkie nowe stwory w rzędzie, chibi ----
  const rodzaje = ['szczur', 'szczurzy_krol', 'kopacz', 'stary_kopacz', 'pajak', 'tkaczka'];
  await game(r => { r.forEach((k, i) => { const e = window.__spawn(k, -60 + i * 24, -16); e.peaceful = true; e.mimikra = false; }); }, rodzaje);
  await czekaj(n => window.__game.scene.getScene('game').enemies.filter(e => String(e.texture.key).startsWith('chibi')).length >= n, rodzaje.length, 40000);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `work/bestie/${tag}-plansza.png` });
  // „Bez pająków”: od razu Przędziuch (nazwa + rysunek innego klucza).
  const przed = await game(() => { const s = window.__game.scene.getScene('game'); const e = s.enemies.find(q => q.kindId === 'pajak'); return { n: e.kind.name, t: e.texture.key }; });
  await game(() => localStorage.setItem('exp-bez-pajakow', '1')); // w locie – bez przeładowania
  await page.waitForTimeout(2500);
  const po = await game(() => { const s = window.__game.scene.getScene('game'); const e = s.enemies.find(q => q.kindId === 'pajak'); return { n: e.kind.name, t: e.texture.key }; });
  console.log('pająk:', przed.n, '→', po.n);
  assert.match(przed.n, /Pająk/); assert.equal(po.n, 'Przędziuch'); assert.notEqual(przed.t, po.t, 'inny rysunek');
  await page.screenshot({ path: `work/bestie/${tag}-przedziuch.png` });
  // Plansza modeli z bliska (te same rysunki co w Księdze, ×4): z pająkami i z Przędziuchami.
  const plansza = async (plik) => {
    for (let i = 0; i < 20; i++) {
      const ok = await game(r => r.every(k => window.__game.scene.getScene('game').obrazStwora(k)), rodzaje);
      if (ok) break;
      await page.waitForTimeout(500);
    }
    await game(r => {
      const s = window.__game.scene.getScene('game'), d = document.createElement('div');
      d.id = 'plansza'; d.style.cssText = 'position:fixed;inset:0;z-index:99;background:#d8c8a0;display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:center;gap:24px;padding:30px';
      for (const k of r) { const f = document.createElement('figure'); f.style.cssText = 'margin:0;text-align:center;font:14px sans-serif'; const im = new Image(); im.src = s.obrazStwora(k) ?? ''; im.style.cssText = 'image-rendering:pixelated;zoom:4'; f.append(im, Object.assign(document.createElement('figcaption'), { textContent: k })); d.append(f); }
      document.body.append(d);
    }, rodzaje);
    await page.waitForTimeout(400);
    await page.screenshot({ path: plik });
    await game(() => document.getElementById('plansza').remove());
  };
  await plansza(`work/bestie/${tag}-modele-bez-pajakow.png`);
  await game(() => localStorage.setItem('exp-bez-pajakow', '0'));
  await plansza(`work/bestie/${tag}-modele.png`);
  await game(() => localStorage.setItem('exp-bez-pajakow', '1'));
  await czysc();

  // ---- Sieć ----
  await game(() => window.__spawn('pajak', 0, -60));
  await czekaj(() => !!window.__game.scene.getScene('game').wSieci, null, 25000);
  await page.screenshot({ path: `work/bestie/${tag}-siec.png` });
  assert.ok(await game(() => window.__toasty.some(t => /włóczk/i.test(t))), 'komunikat o włóczce (Bez pająków)');
  // Na czas sprawdzania cięć sieć trzyma dłużej (normalnie 1,5 s).
  await game(() => { window.__game.scene.getScene('game').wSieci.do = Infinity; });
  let ciec = 0;
  for (let i = 0; i < 6 && await game(() => !!window.__game.scene.getScene('game').wSieci); i++, ciec++) {
    await page.keyboard.down('Space'); await page.waitForTimeout(90); await page.keyboard.up('Space'); await page.waitForTimeout(900);
  }
  assert.equal(await game(() => window.__game.scene.getScene('game').wSieci), null, 'cięcia uwalniają');
  assert.ok(ciec >= 3, `trzy cięcia (${ciec})`);
  console.log('Sieć: OK');
  await czysc();

  // ---- Kradzież ----
  await game(() => {
    const s = window.__game.scene.getScene('game'), w = window.__start;
    s.player.setPosition(w.x + 120, w.y); // z dala – szczur zajmie się łupem
    window.__szczur = window.__spawn('szczur', -30, 0);
    s.dropPickup(w.x - 10, w.y, false, 5);
  });
  await czekaj(() => window.__szczur?.active && window.__game.scene.getScene('game').wilki.get(window.__szczur)?.niesie, null, 20000);
  await page.screenshot({ path: `work/bestie/${tag}-kradziez.png` });
  const monetyPrzed = await game(() => window.__game.scene.getScene('game').pickups.filter(i => i.getData('kind') === 'coin').length);
  await game(() => { const s = window.__game.scene.getScene('game'), e = window.__szczur; if (e.hit({ x: e.x, y: e.y }, s.time.now, 9999, { bohater: true })) s.onEnemyKilled(e); });
  await page.waitForTimeout(800);
  const monetyPo = await game(() => window.__game.scene.getScene('game').pickups.filter(i => i.getData('kind') === 'coin' && !i.getData('ukradziony')).length);
  console.log('Kradzież: monet na ziemi', monetyPrzed, '→', monetyPo);
  assert.ok(monetyPo >= 2, 'łup wrócił z premią');
  await czysc();

  // ---- Podział ----
  await game(() => { window.__krol = window.__spawn('szczurzy_krol', 0, -40); });
  await page.waitForTimeout(600);
  for (let i = 0; i < 2; i++) {
    await game(() => { const s = window.__game.scene.getScene('game'), e = window.__krol; e.hit({ x: e.x, y: e.y + 5 }, s.time.now, e.hp * 0.45, { bohater: true }); });
    await page.waitForTimeout(500);
  }
  const szczury = await game(() => window.__game.scene.getScene('game').enemies.filter(e => e.kindId === 'szczur' && !e.isDead).length);
  console.log('Podział: oderwanych szczurów', szczury);
  assert.ok(szczury >= 1, 'od Króla oderwał się szczur');
  await page.screenshot({ path: `work/bestie/${tag}-podzial.png` });
  await czysc();

  // ---- Wynurzenie + kałuża ----
  await game(() => { window.__kop = window.__spawn('kopacz', 0, -70); });
  await czekaj(() => window.__kop?.podZiemia, null, 25000);
  await czekaj(() => { const s = window.__game.scene.getScene('game'); const ai = s.wilki.get(window.__kop); return ai?.stan === 'zapowiedz' && ai.atak === 'wynurz'; }, null, 15000);
  await page.screenshot({ path: `work/bestie/${tag}-grudki.png` });
  await czekaj(() => !window.__kop.podZiemia && window.__game.scene.getScene('game').wilki.get(window.__kop)?.strefy.length > 0, null, 15000);
  await page.screenshot({ path: `work/bestie/${tag}-kaluza.png` });
  console.log('Wynurzenie: OK');
  await czysc();

  // ---- Mimikra ----
  await game(() => { window.__stary = window.__spawn('stary_kopacz', 0, -50); });
  await page.waitForTimeout(1500);
  assert.ok(await game(() => window.__stary.mimikra), 'stary kopacz udaje kopiec');
  await page.screenshot({ path: `work/bestie/${tag}-kopiec.png` });
  const hp0 = await game(() => window.__stary.hp);
  await game(() => { const s = window.__game.scene.getScene('game'), e = window.__stary; e.hit({ x: e.x, y: e.y + 5 }, s.time.now, 5, { bohater: true }); });
  const hp1 = await game(() => window.__stary.hp);
  assert.equal(hp0 - hp1, 10, 'pierwszy cios w kopiec krytyczny ×2');
  assert.equal(await game(() => window.__stary.mimikra), false);
  console.log('Mimikra: OK');
  await czysc();

  // ---- Księga stworów ----
  const widziane = await game(() => Object.keys(window.__session.stats.widziane ?? {}));
  console.log('widziane:', widziane.join(', '));
  assert.ok(['szczur', 'kopacz', 'pajak'].every(k => widziane.includes(k)), 'nowe stwory w Księdze po spotkaniu');
  await page.keyboard.press('c');
  await page.waitForSelector('#character [data-strona="stwory"]', { timeout: 10000 });
  await page.click('#character [data-strona="stwory"]');
  await page.waitForTimeout(2500);
  const karty = await page.$$eval('#character .ks-card', c => c.length);
  const znane = await page.$$eval('#character .ks-card:not(.ks-nie)', c => c.length);
  console.log('Księga: kart', karty, 'poznanych', znane);
  assert.ok(karty >= 15 && znane >= 5);
  await page.screenshot({ path: `work/bestie/${tag}-ksiega.png` });
  assert.deepEqual(errors, [], 'brak błędów strony');
  console.log('OK', tag);
} finally {
  await browser.close();
  await server.close();
}
