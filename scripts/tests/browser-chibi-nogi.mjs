// The hero keeps stepping while he strikes on the move (owner, 29 Nov 2026: „ludzik po uderzeniu nie rusza nogami”).
// Run: npx vite build && npx vite preview --port 4173 & node scripts/tests/browser-chibi-nogi.mjs
// The hero as a code-drawn clay chibi (owner, 24 Nov 2026; src/chibi/): frames come from the worker, the drawn sheet is
// hidden, the figure turns to the walking direction, runs, swings (A/B), the strong blow, the spin and shots, and the
// blade trail is fed to the game's ribbon. Screenshots in work/nogi/.
// Run: npm run build && npx vite preview --port 4173 & node scripts/tests/browser-chibi.mjs  (TELEFON=1 for a phone)
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const TELEFON = process.env.TELEFON === '1';
const sfx = TELEFON ? '-tel' : '';
const URL0 = `http://127.0.0.1:${process.env.PORT || 4173}/`;
fs.mkdirSync('work/nogi', { recursive: true });
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'], chromiumSandbox: false });
const gracz = (o = {}) => ({ name: 'Zbyszko', idik: 'ABCD1234', start_place: 'Plac Zamkowy', start_x: 0, start_y: 0, map_scale: 1.92, save: { coins: 250, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 }, equip: { bron: 'zelazny', helm: 'zelazny_helm', zbroja: 'skorzana_zbroja', dystans: 'tarcza_drewniana' } }, exp: 450, dead: false, died_at: null, age: 6, konto: true, ...o });
try {
  const ctx = await browser.newContext(TELEFON
    ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, locale: 'pl-PL' }
    : { viewport: { width: 1280, height: 720 }, locale: 'pl-PL' });
  let startXY = null;
  await ctx.route('**/*.supabase.co/**', (route) => {
    const name = new URL(route.request().url()).pathname.split('/').pop();
    const req = route.request().postDataJSON?.() ?? {};
    let body = null;
    if (name === 'create_character') { startXY = [req.p_start_x, req.p_start_y]; body = { token: 't', player: gracz({ start_x: req.p_start_x, start_y: req.p_start_y }) }; }
    if (name === 'login') body = { token: 't', player: gracz({ start_x: 3000, start_y: 3000 }) };
    if (/game_content|school_quizzes|game_ports|kurier_wiesci|my_characters/.test(name)) body = [];
    if (name === 'game_settings') body = {};
    if (['heartbeat', 'save_game', 'logout', 'log_error'].includes(name)) body = true;
    if (name === 'server_now') body = new Date().toISOString();
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${URL0}?lang=pl&ostrosc=1&pogoda=czysto#postac=Zbyszko&kod=ABCD1234`);
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 120000 });
  await page.waitForTimeout(25000);
  await page.evaluate(() => { const s = window.__game.scene.getScene('game'); window.__log = [];
    s.events.on('postupdate', () => { const l = s.ludzik3d; window.__log.push([performance.now()|0, l.image?.texture.key, !!l.cios, Math.hypot(s.player.vel.x, s.player.vel.y)|0, +l.faza.toFixed(2)]); }); });
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(1500);
  for (let i=0;i<4;i++){ await page.evaluate(() => window.__game.scene.getScene('game').ludzik3d.atakuj(0)); await page.waitForTimeout(400); }
  for (let i=0;i<6;i++){ if(i%3==0) await page.evaluate(() => window.__game.scene.getScene('game').ludzik3d.atakuj(0)); await page.waitForTimeout(110); const b = await page.evaluate(() => { const g = window.__game.scene.getScene('game'); const c = g.cameras.main, p = g.player, k = g.game.canvas.width / g.game.canvas.clientWidth; return { x: (p.x - c.worldView.x) * c.zoomX / k, y: (p.y - c.worldView.y) * c.zoomY / k }; }); await page.screenshot({ path: `work/nogi/k${i}.png`, clip: { x: b.x - 60, y: b.y - 80, width: 120, height: 110 } }); }
  await page.evaluate(() => { const s = window.__game.scene.getScene('game'); s.resolveAttack(new s.player.vel.constructor(s.player.x + 12, s.player.y), s.time.now, false); window.__r = [s.ludzik3d.constructor.name, s.ludzik3d.disposed, !!s.ludzik3d.cios, s.ludzik3d.atakuj(0), !!s.ludzik3d.cios]; });
  console.log('r', await page.evaluate(() => window.__r)); await page.waitForTimeout(2500);
  await page.keyboard.up('ArrowRight');
  const log = await page.evaluate(() => window.__log);
  let prev=''; for (const r of log) { const s = JSON.stringify(r.slice(1)); if (r[1]!==prev) console.log(r.join(' ')); prev=r[1]; }
  const wCiosie = new Set(log.filter((r) => r[2] && r[3] > 5).map((r) => r[1]));
  console.log('frames during blows while walking', wCiosie.size, 'errors', errors);
  if (wCiosie.size < 4) throw new Error('the legs do not step during a blow');
  if (errors.length) throw new Error(errors.join('\n'));
  console.log('OK');
} finally { await browser.close(); }
