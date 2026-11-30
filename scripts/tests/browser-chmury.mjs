// Cienie chmur: dwie warstwy przy małym/umiarkowanym zachmurzeniu, znikają przy pełnym, prędkość od wiatru, bez szarpnięć.
// Run: npx vite preview --port 4173 & PORT=4173 node scripts/tests/browser-chmury.mjs   (TELEFON=1)
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
await mkdir('work/chmury', { recursive: true });
const mobile = process.env.TELEFON === '1';
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
let zle = 0;
// A time zone where it is about noon now (night() switches the clouds off).
const STREFA = (() => { const h = new Date().getUTCHours(); const d = ((12 - h + 36) % 24) - 12; return d === 0 ? 'UTC' : `Etc/GMT${d > 0 ? '-' : '+'}${Math.abs(d)}`; })();
const ok = (w, t) => { console.log(w ? 'OK ' : 'ZLE', t); if (!w) zle++; };
// Weather forced by the address (?pogoda=…&wiatr=…); a fixed noon so night() is false.
async function wariant(pogoda, w, nazwa) {
  const context = await browser.newContext({ viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 800 }, isMobile: mobile, hasTouch: mobile, locale: 'pl-PL', timezoneId: STREFA });
  await context.route('**/*.supabase.co/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    let body = null;
    if (path.endsWith('/login')) body = { token: 't', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Rynek 1, Lublin', map_scale: 1.92, save: { coins: 100, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 } }, exp: 200, dead: false, died_at: null, age: 9 } };
    if (path.endsWith('/game_settings')) body = {};
    if (path.endsWith('/game_content') || path.endsWith('/school_quizzes') || path.endsWith('/game_ports')) body = [];
    if (path.endsWith('/server_now')) body = new Date().toISOString();
    if (path.endsWith('/weather')) body = { cell: 'test', at: new Date().toISOString(), h: [] };
    if (path.endsWith('/save_game') || path.endsWith('/heartbeat')) body = true;
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => { zle++; console.log('ERR', e.message); });
  await page.goto(`http://127.0.0.1:${process.env.PORT ?? 4173}/?lang=pl&ostrosc=1&pogoda=${pogoda}&wiatr=${w}#postac=Jam&kod=ANGELIKA`);
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 300000 });
  await page.evaluate(() => document.querySelectorAll('.m-screen, #samouczek-krok').forEach((e) => e.remove()));
  await page.evaluate(() => { const s = window.__game.scene.getScene('game'); const p = s.city.fromLatLon(51.24795, 22.56765); const f = s.city.freeNear ? s.city.freeNear(p.x, p.y) : p; s.player.setPosition(f.x, f.y); s.cameras.main.centerOn(f.x, f.y); });
  await page.waitForFunction(() => window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 300000 }).catch(() => {});
  await page.waitForTimeout(6000);
  const stan = () => page.evaluate(() => { const fx = window.__game.scene.getScene('game').weatherFx; return fx.chmury.map((w) => ({ widac: !!w.sprite?.visible, alfa: w.sprite?.alpha ?? 0, drift: w.drift, gotowe: w.pole.gotowe })); });
  const a = await stan();
  await page.waitForTimeout(4000);
  const b = await stan();
  console.log(nazwa, JSON.stringify(b));
  await page.screenshot({ path: `work/chmury/${nazwa}${mobile ? '-tel' : ''}.png` });
  await context.close();
  return { a, b };
}
{
  const { a, b } = await wariant('czysto', 6, 'male-wiatr');
  ok(b.every((w) => w.widac && w.gotowe === 512 && w.alfa === 1), 'małe zachmurzenie: obie warstwy widać');
  const v0 = (b[0].drift - a[0].drift) / 4, v1 = (b[1].drift - a[1].drift) / 4;
  ok(v0 > 3, `wiatr 6 m/s: warstwa 1 płynie ~${v0.toFixed(1)} px/s (8.4 przy płynnych klatkach)`);
  ok(v1 < v0, 'druga warstwa wolniej');
}
{
  const { a, b } = await wariant('czysto', 0, 'cisza');
  const v0 = (b[0].drift - a[0].drift) / 4;
  ok(b[0].widac && v0 < 0.6, `cisza: plamy prawie stoją (~${v0.toFixed(2)} px/s)`);
}
{
  const { b } = await wariant('pochmurno', 6, 'pochmurno');
  ok(b[0].widac && b[0].alfa > 0.5 && b[0].alfa < 1, `pochmurno (80 %): plamy przygasają (alfa ${b[0].alfa})`);
}
{
  const { b } = await wariant('deszcz', 6, 'deszcz');
  ok(b.every((w) => w.alfa <= 0.3), `deszcz (90 %): prawie bez plam (alfa ${b[0].alfa})`);
}
await browser.close();
console.log(zle ? `BŁĘDY: ${zle}` : 'WSZYSTKO OK');
process.exit(zle ? 1 : 0);
