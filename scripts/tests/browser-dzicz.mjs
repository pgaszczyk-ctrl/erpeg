// Atlas bestiariusza, etap 3a – dzicz i woda: niedźwiedź, dębowiec, starsza driada, bagniak, dzik, piaskowy szczypiec;
// Odrzut, Wezwanie, korzenie, bąble, obóz driad i gawra w planerze, premia za odległość od domów, Księga.
// Uruchom: npm run build && node scripts/tests/browser-dzicz.mjs   (TELEFON=1)
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { preview } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const phone = process.env.TELEFON === '1', tag = phone ? 'tel' : 'pc';
const PORT = 4184;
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



  // ---- plansza modeli ----
  const rodzaje = ['niedzwiedz', 'stary_niedzwiedz', 'debowiec', 'stary_debowiec', 'starsza_driada', 'bagniak', 'szeroki_bagniak', 'dzik', 'piaskowy_szczypiec', 'duzy_szczypiec', 'pniak'];
  await game(r => { r.forEach((k, i) => { const e = window.__spawn(k, -100 + i * 22, -18); e.peaceful = true; }); }, rodzaje);
  await czekaj(n => window.__game.scene.getScene('game').enemies.filter(e => String(e.texture.key).startsWith('chibi')).length >= n, rodzaje.length, 90000);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `work/bestie/${tag}-dzicz-plansza.png` });
  for (let i = 0; i < 40; i++) {
    if (await game(r => r.every(k => window.__game.scene.getScene('game').obrazStwora(k)), rodzaje)) break;
    await page.waitForTimeout(500);
  }
  await game(r => {
    const s = window.__game.scene.getScene('game'), d = document.createElement('div');
    d.id = 'plansza'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#d8c8a0;display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:center;gap:24px;padding:30px;font:13px sans-serif';
    for (const k of r) { const u = s.obrazStwora(k); const f = document.createElement('figure'); f.style.cssText = 'margin:0;text-align:center';
      const im = new Image(); im.src = u; im.onload = () => { im.style.width = im.naturalWidth * 3 + 'px'; }; im.style.imageRendering = 'pixelated';
      f.append(im, Object.assign(document.createElement('figcaption'), { textContent: k })); d.append(f); }
    document.body.append(d);
  }, rodzaje);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `work/bestie/${tag}-dzicz-modele.png` });
  await game(() => document.getElementById('plansza').remove());
  await czysc();

  // ---- Odrzut (niedźwiedź): staje na tylnych łapach, zamach odrzuca bohatera ----
  await game(() => { const s = window.__game.scene.getScene('game'); s.noHurtUntil = 0; window.__n = window.__spawn('niedzwiedz', 9, 0); window.__n.lastProvokedAt = s.time.now; window.__p0 = { x: s.player.x, y: s.player.y };
    window.__maxOdl = 0; s.events.on('postupdate', () => { window.__maxOdl = Math.max(window.__maxOdl, Math.hypot(s.player.x - window.__p0.x, s.player.y - window.__p0.y)); }); });
  await czekaj(() => { const ai = window.__game.scene.getScene('game').wilki.get(window.__n); return ai?.stan === 'zapowiedz' && ai.atak === 'zamach'; }, null, 30000);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `work/bestie/${tag}-niedzwiedz-zamach.png` });
  await czekaj(() => window.__toasty.some(t => /Odrzuciło/.test(t)), null, 15000);
  await page.waitForTimeout(600);
  const odrzut = await game(() => window.__maxOdl / 1.92);
  console.log('Odrzut: bohater przesunięty o', odrzut.toFixed(1), 'm');
  assert.ok(odrzut > 3, 'odrzut przesuwa bohatera');
  await game(() => { const s = window.__game.scene.getScene('game'); s.noHurtUntil = Infinity; });
  await czysc();

  // ---- Wezwanie + korzenie (starsza driada) ----
  await game(() => { const s = window.__game.scene.getScene('game'); window.__d = window.__spawn('starsza_driada', 22, 0); window.__d.lastProvokedAt = s.time.now; });
  await czekaj(() => window.__game.scene.getScene('game').enemies.filter(e => e.kindId === 'driada').length >= 2, null, 40000);
  console.log('Wezwanie: driady przyszły');
  await page.screenshot({ path: `work/bestie/${tag}-wezwanie.png` });
  await game(() => { const s = window.__game.scene.getScene('game'); for (const e of [...s.enemies]) if (e.kindId === 'driada') e.destroy(); s.enemies = s.enemies.filter(e => e.active); });
  await czekaj(() => !!window.__game.scene.getScene('game').wSieci || window.__toasty.some(t => /Korzenie/.test(t)), null, 40000);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `work/bestie/${tag}-korzenie.png` });
  console.log('Korzenie: OK');
  await czysc();

  // ---- Bagniak: bąble przed wyskokiem ----
  await game(() => { const s = window.__game.scene.getScene('game'); window.__b = window.__spawn('bagniak', 18, 0); window.__b.lastProvokedAt = s.time.now; });
  await czekaj(() => { const ai = window.__game.scene.getScene('game').wilki.get(window.__b); return ai?.stan === 'zapowiedz' && ai.atak === 'wynurz'; }, null, 30000);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `work/bestie/${tag}-bable.png` });
  console.log('Bąble: OK');
  await czysc();

  // ---- Dzik: szarża; szczypiec spod piasku ----
  await game(() => { const s = window.__game.scene.getScene('game'); window.__z = window.__spawn('dzik', 22, 0); window.__z.lastProvokedAt = s.time.now; });
  await czekaj(() => { const ai = window.__game.scene.getScene('game').wilki.get(window.__z); return ai?.atak === 'szarza' && ai.stan === 'zapowiedz'; }, null, 30000);
  await page.screenshot({ path: `work/bestie/${tag}-dzik.png` });
  await czysc();
  await game(() => { const s = window.__game.scene.getScene('game'); window.__q = window.__spawn('piaskowy_szczypiec', 18, 0); window.__q.lastProvokedAt = s.time.now; });
  await czekaj(() => { const ai = window.__game.scene.getScene('game').wilki.get(window.__q); return ai?.stan === 'zapowiedz' && ai.atak === 'wynurz'; }, null, 30000);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `work/bestie/${tag}-szczypiec.png` });
  console.log('Dzik i szczypiec: OK');
  await czysc();

  // ---- Planer: obóz driad i gawra na Lublinie, premia za odległość ----
  const plan = await game(() => {
    const s = window.__game.scene.getScene('game'), L = s.lowiska;
    if (!L) return null;
    const driady = L.siedliska.filter(q => q.typ === 'driady');
    const rdzenie = L.pakiety.filter(p => p.warstwa === 'rdzen').length;
    return { siedlisk: L.siedliska.length, driady: driady.length, rdzenie, driadyStwory: driady[0]?.stwory };
  });
  console.log('Planer:', JSON.stringify(plan));
  // Wymuszony test planera obozu driad przy najbliższym lesie (poza rejestrem: sam plan).
  const driadyPlan = await game(() => {
    const s = window.__game.scene.getScene('game'), c = s.city;
    const las = c.query({ x0: s.player.x - 4000, y0: s.player.y - 4000, x1: s.player.x + 4000, y1: s.player.y + 4000 }).areas.filter(a => a.kind === 'forest');
    return las.length;
  });
  console.log('Lasów w okolicy:', driadyPlan);

  // ---- Obóz driad w prawdziwym lesie (Stary Gaj): szukaj w komórkach wokół, pokaż z bliska ----
  const oboz = await game(async () => {
    const s = window.__game.scene.getScene('game'), c = s.city, L = s.lowiska;
    const start = c.fromLatLon(51.2058, 22.4890);
    const K = L.komorkaPx, cx0 = Math.floor(start.x / K), cy0 = Math.floor(start.y / K);
    for (let r = 0; r <= 4; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const x = (cx0 + dx + 0.5) * K, y = (cy0 + dy + 0.5) * K;
      await c.ensure(x, y, K);
      L.zaplanuj(cx0 + dx, cy0 + dy);
      const d = L.siedliska.find(q => q.typ === 'driady');
      if (d) return { x: d.x, y: d.y, rozmiar: d.rozmiar, stwory: d.stwory.czlonkowie.length };
    }
    return null;
  });
  console.log('Obóz driad:', JSON.stringify(oboz));
  if (oboz) {
    await game(o => { const s = window.__game.scene.getScene('game'); s.player.setPosition(o.x, o.y + 40); s.cameras.main.centerOn(o.x, o.y); s.cameras.main.setZoom(3); }, oboz);
    await page.waitForTimeout(9000);
    await page.screenshot({ path: `work/bestie/${tag}-oboz-driad.png` });
  }

  // ---- Księga ----
  await page.keyboard.press('c');
  await page.waitForSelector('#character [data-strona="stwory"]', { timeout: 10000 });
  await page.click('#character [data-strona="stwory"]');
  await page.waitForTimeout(2500);
  const karty = await page.$$eval('#character .ks-card', c => c.length);
  console.log('Księga: kart', karty);
  assert.ok(karty >= 31);
  await page.evaluate(() => { const c = [...document.querySelectorAll('#character .ks-card')].find(x => /Niedźwiedź/.test(x.textContent)); c?.scrollIntoView({ block: 'center' }); });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `work/bestie/${tag}-dzicz-ksiega.png` });
  assert.ok(errors.length === 0, errors.join('\n'));
  console.log('OK', tag);
} finally {
  await browser.close(); await server.close();
}
