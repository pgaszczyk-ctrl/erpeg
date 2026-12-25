// Wypożyczalnia w grze: wiata, słup z zegarem i znakiem, obsługa za ladą, rower i hulajnoga pod dachem, dym z kominka.
// Sprawdza: bryła zatrzymuje bohatera, E otwiera rozmowę z obsługą (z portretem), wynajem roweru działa, obrót kamery.
// Prawdziwy Lublin albo próbka świata: PROBKA=barcelona LL=41.39,2.16. TELEFON=1, SNIEG=1. Zrzuty: work/wypozyczalnie.
// Run: npx vite build && npx vite preview --port 4173 & node scripts/tests/browser-wypozyczalnie.mjs
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
await mkdir('work/wypozyczalnie', { recursive: true });
const mobile = process.env.TELEFON === '1', PROBKA = process.env.PROBKA || '', PORT = process.env.PORT || 4173;
const tag = (PROBKA || 'lublin') + (mobile ? '-tel' : '-pc') + (process.env.SNIEG ? '-snieg' : '') + (process.env.NOC ? '-noc' : '') + (process.env.TAG ? '-' + process.env.TAG : '');
const [LAT, LON] = (process.env.LL || '51.2370,22.5300').split(',').map(Number);
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'], chromiumSandbox: false });
const errors = [];
const context = await browser.newContext({ viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: process.env.TYLKO_ZDJECIE ? 1040 : 800 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1, locale: 'pl-PL', timezoneId: process.env.TZ_GRY || 'Europe/Warsaw' });
if (PROBKA) {
  const pm = await readFile(`data/world-sample/${PROBKA}.pmtiles`);
  await context.route((u) => u.pathname.endsWith('/probka.pmtiles'), async (route) => {
    const m = /bytes=(\d+)-(\d*)/.exec(route.request().headers()['range'] || ''), h = { 'content-type': 'application/octet-stream', 'access-control-allow-origin': '*' };
    if (!m) return route.fulfill({ status: 200, body: pm, headers: h });
    const a = +m[1], b = m[2] ? Math.min(+m[2], pm.length - 1) : pm.length - 1;
    return route.fulfill({ status: 206, body: pm.subarray(a, b + 1), headers: { ...h, 'content-range': `bytes ${a}-${b}/${pm.length}`, 'accept-ranges': 'bytes' } });
  });
}
await context.addInitScript(() => { localStorage.setItem('exp-postac', JSON.stringify({ name: 'Jam', code: 'ANGELIKA' })); localStorage.setItem('exp-instalacja-proponowana', '1'); });
await context.route((u) => /terrarium|elevation-tiles/.test(u.href), (r) => r.fulfill({ status: 404, body: '' }));
await context.route('**/*.supabase.co/**', async (route) => {
  const path = new URL(route.request().url()).pathname, k = (n) => path.endsWith('/' + n);
  let body = true;
  const o = [Math.round(LAT * 10) / 10, Math.round(LON * 10) / 10];
  const at = PROBKA ? { m: `w:${o[0].toFixed(4)},${o[1].toFixed(4)}`, x: (LON - o[1]) * 111412.84 * Math.cos((o[0] * Math.PI) / 180) * 1.92, y: (o[0] - LAT) * 111200 * 1.92, s: 1.92 } : null;
  if (k('login')) body = { token: 't', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92, save: { wersjaExp: 2, coins: 500, story: { st: 'koniec', walked: 0 }, daily: {}, flagi: { samouczek: 1 }, ...(at ? { at } : {}) }, exp: 4000, dead: false, died_at: null, age: 12, immortal: true, konto: true } };
  if (k('game_settings') || k('game_stwory')) body = {};
  if (k('game_content') || k('school_quizzes') || k('game_ports') || k('kurier_wiesci') || k('my_characters')) body = [];
  if (k('server_now')) body = new Date().toISOString();
  if (k('weather')) body = { cell: 'test', at: new Date().toISOString(), h: [] };
  if (k('settings')) body = { external: { google: false } };
  if (k('save_game') || k('heartbeat')) body = true;
  return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
});
const page = await context.newPage();
// Dzień w tym miejscu (NOC=1 zostawia północ): zegar strony na lokalne południe słoneczne.
await page.clock.setSystemTime(new Date(Date.UTC(2026, 11, 25, 0, 0) + ((process.env.NOC ? 24 : 12) - LON / 15) * 3600e3));
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|WebGL|GL_|404/.test(m.text()) && errors.push(m.text()));
const g = (fn, arg) => page.evaluate(fn, arg);
const zrzut = (n) => page.screenshot({ path: `work/wypozyczalnie/gra-${tag}${n}.png` });
try {
  await page.goto(`http://127.0.0.1:${PORT}/?lang=pl&pogoda=czysto&ostrosc=1&dzwieki=0&nabor=0${process.env.SNIEG ? '&snieg=15&pora=zima' : ''}${PROBKA ? '&world=' + encodeURIComponent(`http://127.0.0.1:${PORT}/probka.pmtiles`) : ''}`);
  await page.getByRole('button', { name: /Kontynuuj|▶ Jam/ }).click({ timeout: 40000 });
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 80000 });
  await g(([lat, lon]) => { const s = window.g = window.__game.scene.getScene('game'), p = s.city.fromLatLon(lat, lon), f = s.city.freeNear(p.x, p.y); s.player.setPosition(f.x, f.y); s.spawnEnemy = ((o) => function (...a) { const e = o.apply(this, a); e.peaceful = true; return e; })(s.spawnEnemy); }, [LAT, LON]);
  await page.waitForFunction(() => window.g.stacje.lista.some((s) => Math.hypot(s.x - window.g.player.x, s.y - window.g.player.y) < 1900), null, { timeout: 60000 });
  const s = await g(() => {
    const p = g.player, s = window.s = [...g.stacje.lista].sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    const v = { x: -Math.sin(s.os), y: Math.cos(s.os) };
    for (const e of g.enemies) e.destroy(); g.enemies = [];
    p.setPosition(s.x + v.x * 24, s.y + v.y * 24 - 5);
    return { id: s.id, wariant: s.wariant.id, miasto: s.miasto, ile: g.stacje.lista.length, ll: g.city.toLatLon(s.x, s.y) };
  });
  console.log('stacja', JSON.stringify(s));
  await page.waitForFunction(() => window.g.firstViewReady() && window.g.widokStacji.widoki.get(window.s.id)?.klucz, null, { timeout: 60000 });
  await page.waitForTimeout(6000);
  await zrzut('');
  const w = await g(() => { const w = g.widokStacji.widoki.get(s.id); return { tyl: w.tyl.visible, slup: w.slup.visible, dym: w.dym.filter((d) => d.visible).length, glebie: [w.tyl.depth, w.obsluga.depth, w.przod.depth].map((d) => +(d - s.y).toFixed(1)), pojazdy: [...g.obrazy.obiekty.keys()].filter((k) => k.startsWith(s.id)).length }; });
  console.log('widok', JSON.stringify(w));
  assert.ok(w.tyl && w.slup && w.pojazdy === 2 && w.glebie[0] < w.glebie[1] && w.glebie[1] < w.glebie[2]);
  // Bryła: w stronę wiaty nie da się wejść na podłogę.
  const ruch = await g(() => { const p = g.player, v = { x: -Math.sin(s.os), y: Math.cos(s.os) }; const wolno = (d) => g.freeFeet(s.x + v.x * d, s.y + v.y * d, true); return [wolno(24), wolno(11), wolno(5), wolno(0), wolno(-5)]; });
  assert.deepEqual(ruch, [true, true, false, false, false], 'wiata zatrzymuje');
  if (!process.env.TYLKO_ZDJECIE) {
    await g(() => { const p = g.player, o = g.widokStacji.obsluga(s), v = { x: -Math.sin(s.os), y: Math.cos(s.os) }; p.setPosition(o.x + v.x * 12, o.y + v.y * 12); p.facing.set(-v.x, -v.y); });
    await page.waitForFunction(() => window.g.interactionSelection.id === window.s.id, null, { timeout: 10000 });
    await page.waitForTimeout(1800); await zrzut('-podejscie');
    await page.keyboard.press('e');
    await page.waitForFunction(() => window.g.scene.isPaused(), null, { timeout: 8000 });
    await page.waitForTimeout(2500); await zrzut('-rozmowa');
    const d = await g(() => { const ui = window.__game.scene.getScene('ui'); const t = (o) => (o.list ? o.list.flatMap(t) : o.text ? [o.text] : []); return ui.children.list.filter((o) => o.visible).flatMap(t); });
    console.log('rozmowa', JSON.stringify(d));
    assert.ok(d.some((t) => /wypożyczalnia/i.test(t)));
    // Pierwszy przycisk = rower (jak stuknięcie: okno się zamyka, potem wybór).
    await g(() => { const ui = window.__game.scene.getScene('ui'), f = ui.dialogChoose; ui.closeDialog(); f(0); });
    await page.waitForFunction(() => window.g.ludzik3d.p01.typ === 'rower', null, { timeout: 8000 });
    const typ = await g(() => window.g.ludzik3d.p01.typ);
    assert.equal(typ, 'rower');
    console.log('jadę:', typ);
    await zrzut('-jazda');
    if (!mobile) { for (let q = 1; q < 4; q++) { await g(() => g.kameraTerenu.turn()); await page.waitForTimeout(3500); await zrzut(`-obrot${q}`); } }
  }
  // Serwer map świata bywa zablokowany w piaskownicy – to nie błąd gry.
  assert.deepEqual(errors.filter((e) => !/r2\.dev/.test(e)), []);
  console.log('OK');
} catch (e) { await zrzut('-blad').catch(() => {}); console.log('errors', errors); throw e; } finally { await browser.close(); }
