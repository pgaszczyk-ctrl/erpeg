// Miejsca pamięci (content/miejscaPamieci.ts): na Lublinie przy Majdanku gra nie stawia krypty, gangów ani łowisk,
// a przy zwykłym cmentarzu (ul. Lipowa) krypta jest. Run: VITE_TEST=1 vite build && vite preview --port 4173 & node scripts/tests/browser-miejsca-pamieci.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const port = process.env.PORT ?? 4173;
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'pl-PL' });
  const save = { coins: 10, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 } };
  await context.route('**/*.supabase.co/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    let body = null;
    if (path.endsWith('/login')) body = { token: 't', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92, save, exp: 2000, dead: false, died_at: null, age: 12 } };
    if (path.endsWith('/game_settings')) body = {};
    if (path.endsWith('/game_content') || path.endsWith('/school_quizzes') || path.endsWith('/game_ports')) body = [];
    if (path.endsWith('/server_now')) body = new Date().toISOString();
    if (path.endsWith('/weather')) body = { cell: 'test', at: new Date().toISOString(), h: [] };
    if (path.endsWith('/save_game') || path.endsWith('/heartbeat')) body = true;
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${port}/?lang=pl&pogoda=czysto&ostrosc=1#postac=Jam&kod=ANGELIKA`);
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 180000 });
  const sprawdz = async (lat, lon) => {
    await page.evaluate(([lat, lon]) => { const s = window.__game.scene.getScene('game'); const p = s.city.fromLatLon(lat, lon); s.player.setPosition(p.x, p.y); s.city.ensure(p.x, p.y, 1200); }, [lat, lon]);
    await page.waitForTimeout(12000);
    return page.evaluate(([lat, lon]) => {
      const s = window.__game.scene.getScene('game'); const p = s.city.fromLatLon(lat, lon); const M = 1.92;
      const krypty = (s.lochy?.lista ?? []).filter((w) => w.rodzaj === 'krypta' && Math.hypot(w.x - p.x, w.y - p.y) < 1400 * M).length;
      const wrogowie = s.enemies.filter((e) => !e.isDead && Math.hypot(e.x - p.x, e.y - p.y) < 1000 * M).length;
      return { krypty, wrogowie };
    }, [lat, lon]);
  };
  const majdanek = await sprawdz(51.2200, 22.6020);
  console.log('Majdanek', majdanek);
  assert.equal(majdanek.krypty, 0, 'no crypt at Majdanek');
  assert.equal(majdanek.wrogowie, 0, 'no monsters at Majdanek');
  const lipowa = await sprawdz(51.2440, 22.5490);
  console.log('Lipowa', lipowa);
  assert(lipowa.krypty >= 1, 'ordinary cemetery keeps its crypt');
  assert.deepEqual(errors, []);
  console.log('OK');
} finally { await browser.close(); }
