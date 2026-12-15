// Kopacze słabsze (właściciel, 15 XII 2026): zwykły kopacz sunie pod ziemią prosto do miejsca, gdzie bohater stał
// przy zakopaniu (nie skręca za nim), stary kopacz (przywódca) nadal się naprowadza; na 1. poziomie wroga oba mają
// połowę życia i ciosów.
// Uruchom: npm run build && node scripts/tests/browser-kopacze-slabsze.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { preview } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const PORT = 4183;
const server = await preview({ build: { outDir: process.env.PREVIEW_OUTDIR || 'dist' }, preview: { host: '127.0.0.1', port: PORT, strictPort: true } });
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'], chromiumSandbox: false });
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'pl-PL' });
await context.route('**/*.supabase.co/**', r => {
  const name = new URL(r.request().url()).pathname.split('/').pop(); let body = null;
  if (name === 'login') body = { token: 'fixture', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92,
    exp: 400, dead: false, age: 12, konto: true, save: { coins: 0, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 }, equip: { bron: 'kijek' } } } };
  if (['heartbeat', 'logout', 'log_error', 'save_game'].includes(name)) body = true;
  if (['game_content', 'school_quizzes', 'game_ports', 'kurier_wiesci', 'my_characters', 'game_stwory'].includes(name)) body = [];
  if (name === 'game_settings') body = {}; if (name === 'server_now') body = new Date().toISOString(); return r.fulfill({ json: body });
});
const page = await context.newPage();
page.on('pageerror', e => console.log('BŁĄD STRONY:', e.message));
const game = (fn, arg) => page.evaluate(fn, arg);
const czekaj = (fn, arg, ms) => page.waitForFunction(fn, arg, { timeout: ms, polling: 50 });
const [LAT, LON] = [51.2735, 22.5530];
try {
  await page.goto(`http://127.0.0.1:${PORT}/?lang=pl&pogoda=czysto&ostrosc=1&live=1&mieszkancy3d=0&stwory3d=0&scenki=0#postac=Jam&kod=ANGELIKA`);
  await page.waitForFunction(() => window.__game?.scene.getScene('game')?.player && document.getElementById('loading-map')?.hidden !== false, null, { timeout: 180000 });
  await game(([lat, lon]) => {
    const s = window.__game.scene.getScene('game');
    s.noHurtUntil = Infinity; s.protectUntil = Infinity; window.__session.immortal = true; s.fogView?.setVisible?.(false);
    for (const e of [...s.enemies]) e.destroy(); s.enemies = [];
    const p = s.city.fromLatLon(lat, lon);
    const w = s.city.reachableNear(p.x, p.y) ?? p;
    s.player.setPosition(w.x, w.y); s.cameras.main.centerOn(w.x, w.y);
    window.__start = { x: w.x, y: w.y };
    window.__spawn = (kind, dx, dy, stars) => {
      const e = s.spawnEnemy(w.x + dx, w.y + dy, undefined, kind);
      e.temp = true; e.lowiskoHome = { x: w.x + dx, y: w.y + dy, r: 200 }; e.huntStars = stars;
      return e;
    };
  }, [LAT, LON]);
  const czysc = () => game(() => { const s = window.__game.scene.getScene('game'); for (const e of [...s.enemies]) e.destroy(); s.enemies = []; for (const [e, ai] of s.wilki) { ai.destroy(); s.wilki.delete(e); } s.player.setPosition(window.__start.x, window.__start.y); });

  // Życie: 1 gwiazdka = połowa życia z 2 gwiazdek.
  await game(() => { window.__k1 = window.__spawn('kopacz', -40, -60, 1); window.__k2 = window.__spawn('kopacz', 40, -60, 2); });
  await czekaj(() => { const s = window.__game.scene.getScene('game'); return s.wilki.get(window.__k1) && s.wilki.get(window.__k2); }, null, 20000);
  await page.waitForTimeout(300);
  const hp = await game(() => ({ a: window.__k1.hp, b: window.__k2.hp, o1: window.__game.scene.getScene('game').wilki.get(window.__k1).oslab, o2: window.__game.scene.getScene('game').wilki.get(window.__k2).oslab }));
  console.log('życie', hp);
  assert.ok(Math.abs(hp.a * 2 - hp.b) < 0.01, 'kopacz 1★ ma połowę życia');
  assert.equal(hp.o1, 0.5); assert.equal(hp.o2, 1);
  await czysc();

  // Zwykły kopacz: cel pod ziemią stały; bohater odchodzi w bok – wychodzi tam, gdzie bohater stał.
  await game(() => { window.__kop = window.__spawn('kopacz', 0, -70, 1); });
  await czekaj(() => window.__kop?.podZiemia, null, 25000);
  const cel = await game(() => { const s = window.__game.scene.getScene('game'); const ai = s.wilki.get(window.__kop); const c = ai.celPod; s.player.setPosition(s.player.x + 60, s.player.y + 10); return c; });
  assert.ok(cel, 'zwykły kopacz ma stały cel');
  await czekaj(() => { const ai = window.__game.scene.getScene('game').wilki.get(window.__kop); return ai?.stan === 'zapowiedz' && ai.atak === 'wynurz'; }, null, 15000);
  const wyj = await game(() => { const s = window.__game.scene.getScene('game'); return { x: window.__kop.x, y: window.__kop.y, px: s.player.x, py: s.player.y }; });
  const odCelu = Math.hypot(wyj.x - cel.x, wyj.y - cel.y), odBohatera = Math.hypot(wyj.x - wyj.px, wyj.y - wyj.py);
  console.log('wyjście: od celu', odCelu.toFixed(1), 'od bohatera', odBohatera.toFixed(1));
  assert.ok(odCelu < odBohatera, 'wychodzi przy dawnym miejscu, nie pod bohaterem');
  await czysc();

  // Stary kopacz: naprowadzany (bez stałego celu).
  await game(() => { window.__st = window.__spawn('stary_kopacz', 0, -60, 1); });
  await czekaj(() => window.__game.scene.getScene('game').wilki.get(window.__st), null, 20000);
  await game(() => { const s = window.__game.scene.getScene('game'), e = window.__st; e.hit({ x: e.x, y: e.y + 5 }, s.time.now, 1, { bohater: true }); });
  await czekaj(() => window.__st?.podZiemia, null, 60000);
  assert.equal(await game(() => window.__game.scene.getScene('game').wilki.get(window.__st).celPod), undefined, 'przywódca się naprowadza');
  console.log('Kopacze słabsze: OK');
} finally {
  await browser.close();
  server.httpServer.close();
}
