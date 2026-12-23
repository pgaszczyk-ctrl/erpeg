// Scenki przy drodze (atlas łowisk, etap 1) w prawdziwej grze na mapie Lublina, bez danych graczy:
//  - w osiedlu (Czechów), we wsi (Jastków) i w Nałęczowie są scenki z rekwizytem i śladami,
//  - mijając trop dostajemy podpowiedź, podejście budzi grupę (elitka + 2–4), AKCJA przed pokonaniem tylko ostrzega,
//  - po pokonaniu grupy AKCJA daje nagrodę raz (monety, EXP), drugi raz już nie,
//  - ?scenki=0 wyłącza scenki.
// Uruchom: npm run build && node scripts/tests/browser-scenki.mjs   (TELEFON=1)
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { preview } from 'vite';
import { wejdz, zapamietaj } from './wejscie.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const phone = process.env.TELEFON === '1', tag = phone ? 'tel' : 'pc';
const PORT = 4181;
const server = await preview({ build: { outDir: process.env.PREVIEW_OUTDIR || 'dist' }, preview: { host: '127.0.0.1', port: PORT, strictPort: true } });
const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE, args: ['--no-sandbox', '--enable-unsafe-swiftshader'], chromiumSandbox: false });
await mkdir('work/scenki', { recursive: true });
const context = await browser.newContext({ viewport: phone ? { width: 844, height: 390 } : { width: 1280, height: 800 }, isMobile: phone, hasTouch: phone, locale: 'pl-PL' });
await context.route('**/*.supabase.co/**', r => {
  const name = new URL(r.request().url()).pathname.split('/').pop(); let body = null;
  if (name === 'login') body = { token: 'fixture', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92,
    exp: 400, dead: false, age: 12, konto: true, save: { wersjaExp: 2, coins: 0, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 }, equip: { bron: 'zelazny' } } } };
  if (['heartbeat', 'logout', 'log_error', 'save_game', 'save_game_v2'].includes(name)) body = true;
  if (['game_content', 'school_quizzes', 'game_ports', 'kurier_wiesci', 'my_characters', 'game_stwory'].includes(name)) body = [];
  if (name === 'game_settings') body = {}; if (name === 'server_now') body = new Date().toISOString(); return r.fulfill({ json: body });
});
await zapamietaj(context);
const page = await context.newPage(), errors = [], toasty = [];
page.on('pageerror', e => { errors.push(e.message); console.error(e.stack); });
const game = (fn, arg) => page.evaluate(fn, arg);
const W = phone ? 844 : 1280, H = phone ? 390 : 800;
const MIEJSCA = [['czechow', 51.2735, 22.5530], ['jastkow', 51.3051, 22.4389], ['naleczow', 51.2876, 22.2166]];
try {
  await page.goto(`http://127.0.0.1:${PORT}/?lang=pl&pogoda=czysto&ostrosc=1&live=1&mieszkancy3d=0&stwory3d=0&nabor=0`);
  await wejdz(page);
  await page.waitForFunction(() => window.__game?.scene.getScene('game')?.scenki && document.getElementById('loading-map')?.hidden !== false, null, { timeout: 90000 });
  await game(() => { const s = window.__game.scene.getScene('game'); const t = s.toast.bind(s); window.__toasty = []; s.toast = (x, ms) => { window.__toasty.push(x); t(x, ms); }; s.noHurtUntil = Infinity; s.protectUntil = Infinity; s.player.ochronaM = 0; window.__session.immortal = true; s.fogView?.setVisible?.(false); });
  await page.mouse.click(5, 5).catch(() => {});
  let zrobione = 0;
  const typy = new Set();
  for (const [nazwa, lat, lon] of MIEJSCA) {
    await game(([lat, lon]) => { const s = window.__game.scene.getScene('game'), p = s.city.fromLatLon(lat, lon); s.player.setPosition(p.x, p.y); s.cameras.main.centerOn(p.x, p.y); }, [lat, lon]);
    await page.waitForFunction(() => window.__game.scene.getScene('game').scenki.lista().length > 0, null, { timeout: 60000 });
    await page.waitForTimeout(1500);
    const lista = await game(() => { const s = window.__game.scene.getScene('game'); return s.scenki.lista().map(q => ({ id: q.id, typ: q.typ, x: q.x, y: q.y, d: q.droga, n: q.czlonkowie.length + 1 })).sort((a, b) => Math.hypot(a.x - s.player.x, a.y - s.player.y) - Math.hypot(b.x - s.player.x, b.y - s.player.y)); });
    console.log(nazwa, 'scenek w pobliżu:', lista.length, lista.map(q => q.typ).join(', '));
    const sc = lista.find(q => !typy.has(q.typ)) ?? lista[0];
    typy.add(sc.typ);
    // Trop przy drodze → podpowiedź.
    await game(d => { const s = window.__game.scene.getScene('game'); s.player.setPosition(d.x, d.y); s.cameras.main.centerOn(d.x, d.y); s.cameras.main.setZoom(6); }, sc.d);
    await page.waitForTimeout(1500);
    const podp = await game(() => window.__toasty.slice(-3).join(' | '));
    assert.ok(/[👣🐾🕳🚬🌾🍎🐺🩸🐀]/u.test(podp), `${nazwa}: podpowiedź przy tropie (${podp})`);
    await page.screenshot({ path: `work/scenki/${tag}-${nazwa}-trop.png` });
    // Do rekwizytu: grupa się budzi; AKCJA przed pokonaniem tylko ostrzega.
    await game(q => { const s = window.__game.scene.getScene('game'); s.player.setPosition(q.x + 14, q.y + 6); s.cameras.main.centerOn(q.x, q.y); }, sc);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `work/scenki/${tag}-${nazwa}-grupa.png` });
    const grupa = await game(id => window.__game.scene.getScene('game').enemies.filter(e => e.scenka === id && !e.isDead).length, sc.id);
    assert.ok(grupa >= 2, `${nazwa}: grupa obudzona (${grupa})`);
    const monety0 = await game(() => window.__session.coins);
    await game(q => { const s = window.__game.scene.getScene('game'); s.player.setPosition(q.x + 8, q.y + 2); }, sc);
    await page.waitForTimeout(600);
    await page.keyboard.press('e');
    await page.waitForTimeout(600);
    assert.equal(await game(() => window.__session.coins), monety0, `${nazwa}: bez nagrody przed pokonaniem`);
    // Pokonanie grupy.
    // Dowódca jest chroniony, dopóki żyją pozostali – stąd kilka przejść.
    for (let i = 0; i < 5 && !await game(id => window.__game.scene.getScene('game').scenki.czysta(id), sc.id); i++) {
      await game(id => { const s = window.__game.scene.getScene('game'); for (const e of [...s.enemies]) if (e.scenka === id && !e.isDead && e.hit({ x: e.x, y: e.y }, s.time.now, 9999)) s.onEnemyKilled(e); }, sc.id);
      await page.waitForTimeout(900);
    }
    assert.ok(await game(id => window.__game.scene.getScene('game').scenki.czysta(id), sc.id), `${nazwa}: teren czysty`);
    await game(q => { const s = window.__game.scene.getScene('game'); for (const e of [...s.enemies]) { e.destroy(); } s.enemies = []; s.player.setPosition(q.x + 8, q.y + 2); }, sc);
    await page.waitForTimeout(700);
    // EXP od razu, reszta leży przy rekwizycie.
    const exp0 = await game(() => window.__session.exp);
    await page.keyboard.press('e');
    await page.waitForTimeout(900);
    const exp1 = await game(() => window.__session.exp);
    assert.ok(exp1 > exp0, `${nazwa}: nagroda po finale (${exp0} → ${exp1})`);
    await page.screenshot({ path: `work/scenki/${tag}-${nazwa}-final.png` });
    await page.keyboard.press('e');
    await page.waitForTimeout(600);
    assert.equal(await game(() => window.__session.exp), exp1, `${nazwa}: nagroda tylko raz`);
    zrobione++;
  }
  console.log('rodzaje sprawdzone:', [...typy].join(', '));
  assert.equal(zrobione, MIEJSCA.length);
  assert.deepEqual(errors, [], 'brak błędów strony');
  // Wyłącznik.
  const p2 = await context.newPage();
  await p2.goto(`http://127.0.0.1:${PORT}/?lang=pl&ostrosc=1&live=1&scenki=0&mieszkancy3d=0&stwory3d=0&nabor=0`);
  await wejdz(p2);
  await p2.waitForFunction(() => window.__game?.scene.getScene('game')?.player && document.getElementById('loading-map')?.hidden !== false, null, { timeout: 90000 });
  assert.equal(await p2.evaluate(() => window.__game.scene.getScene('game').scenki), undefined, '?scenki=0 wyłącza');
  console.log('OK', tag);
} finally {
  await browser.close();
  await server.close();
}
