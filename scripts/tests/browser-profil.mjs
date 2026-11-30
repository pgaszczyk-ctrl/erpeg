// CPU profile of the game loop at a given spot (owner, 29 Nov 2026: Luna's iPhone at 5 fps by the SW Lublin cemetery).
// Run: npx vite preview --port 4173 & X=568 Y=16378 TZ_GRY=Asia/Tokyo node scripts/tests/browser-profil.mjs
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const X = +(process.env.X || 568), Y = +(process.env.Y || 16378);
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'], chromiumSandbox: false });
const gracz = () => ({ name: 'Jam', idik: 'ANGELIKA', start_place: 'x', start_x: X, start_y: Y, map_scale: 1.92, save: { coins: 250, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 }, tu: { m: 'lublin', x: X, y: Y, s: 1.92 } }, exp: 5940, dead: false, died_at: null, age: 9, konto: true });
try {
  const ctx = await browser.newContext({ viewport: { width: 706, height: 326 }, deviceScaleFactor: 1, locale: 'pl-PL', timezoneId: process.env.TZ_GRY || 'Europe/Warsaw' });
  await ctx.route('**/*.supabase.co/**', (route) => {
    const name = new URL(route.request().url()).pathname.split('/').pop();
    let body = null;
    if (name === 'login') body = { token: 't', player: gracz() };
    if (/game_content|school_quizzes|game_ports|kurier_wiesci|my_characters|stwory_lup/.test(name)) body = [];
    if (name === 'game_settings') body = {};
    if (['heartbeat', 'save_game', 'logout', 'log_error'].includes(name)) body = true;
    if (name === 'server_now') body = new Date().toISOString();
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  const page = await ctx.newPage();
  if (process.env.WOLNIEJ) { const c0 = await ctx.newCDPSession(page); await c0.send('Emulation.setCPUThrottlingRate', { rate: +process.env.WOLNIEJ }); }
  page.on('pageerror', (e) => console.log('ERR', e.message));
  await page.goto(`http://127.0.0.1:4173/?lang=pl&pogoda=czysto&ostrosc=1${process.env.EXTRA || ''}#postac=Jam&kod=ANGELIKA`);
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 240000 });
  await page.waitForTimeout(+(process.env.CZEKAJ || 25000));
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
  const f0 = await page.evaluate(() => window.__game.loop.frame);
  await cdp.send('Profiler.start');
  if (process.env.IDZ) {
    const keys = (process.env.IDZ).split(',');
    for (let i = 0; i < 4; i++) { const k = keys[i % keys.length]; await page.keyboard.down(k); await page.waitForTimeout(2000); await page.keyboard.up(k); }
  } else await page.waitForTimeout(+(process.env.DLUGO || 8000));
  const { profile } = await cdp.send('Profiler.stop');
  const f1 = await page.evaluate(() => window.__game.loop.frame);
  const info = await page.evaluate(() => { const g = window.__game.scene.getScene('game'); return { obj: g.children.list.length, vis: g.children.list.filter((o) => o.visible).length, hero: [g.player.x, g.player.y] }; });
  console.log('frames/s', ((f1 - f0) / (+(process.env.DLUGO || 8000) / 1000)).toFixed(1), JSON.stringify(info));
  const self = new Map(), byId = new Map(profile.nodes.map((n) => [n.id, n]));
  const dt = new Map();
  for (let i = 0; i < profile.samples.length; i++) dt.set(profile.samples[i], (dt.get(profile.samples[i]) || 0) + (profile.timeDeltas[i] || 0));
  let tot = 0;
  for (const n of profile.nodes) {
    const t = (dt.get(n.id) || 0) / 1000; tot += t;
    const cf = n.callFrame; const k = `${cf.functionName || '(anon)'} ${cf.url.split('/').pop()}:${cf.lineNumber}`;
    self.set(k, (self.get(k) || 0) + t);
  }
  const top = [...self].sort((a, b) => b[1] - a[1]).slice(0, 40);
  for (const [k, t] of top) console.log(t.toFixed(0).padStart(6), (100 * t / tot).toFixed(1).padStart(5) + '%', k);
  fs.writeFileSync(process.env.OUT || '/tmp/profil.cpuprofile', JSON.stringify(profile));
} finally { await browser.close(); }
