// Finds hitches: frames over PROG ms while playing/walking, and which functions ran during them
// (owner, 7 Dec 2026: „co 2-3 sekundy gra się zacina”).
// Run: npx vite preview --port 4173 & X=… Y=… IDZ=ArrowRight,ArrowDown node scripts/tests/browser-zaciecia.mjs
// WOLNIEJ=4 throttles the CPU (phone-like), PROG=34 hitch threshold in ms, DLUGO=20000.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const X = +(process.env.X || 568), Y = +(process.env.Y || 16378);
const PROG = +(process.env.PROG || 34), DLUGO = +(process.env.DLUGO || 20000);
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'], chromiumSandbox: false });
const gracz = () => ({ name: 'Jam', idik: 'ANGELIKA', start_place: 'x', start_x: X, start_y: Y, map_scale: 1.92, save: { coins: 250, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1, nabor: 1 }, tu: { m: 'lublin', x: X, y: Y, s: 1.92 } }, exp: 5940, dead: false, died_at: null, age: 9, konto: true });
try {
  const ctx = await browser.newContext({ viewport: { width: +(process.env.W || 844), height: +(process.env.H || 390) }, deviceScaleFactor: 1, locale: 'pl-PL', timezoneId: process.env.TZ_GRY || 'Europe/Warsaw' });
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
  const cdp = await ctx.newCDPSession(page);
  if (process.env.WOLNIEJ) await cdp.send('Emulation.setCPUThrottlingRate', { rate: +process.env.WOLNIEJ });
  page.on('pageerror', (e) => console.log('ERR', e.message));
  const t0 = Date.now();
  await page.goto(`http://127.0.0.1:4173/?lang=pl&pogoda=czysto&ostrosc=1${process.env.EXTRA || ''}#postac=Jam&kod=ANGELIKA`);
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 300000 });
  console.log('first view after', ((Date.now() - t0) / 1000).toFixed(1), 's');
  await page.waitForTimeout(+(process.env.CZEKAJ || 15000));
  // frame clock in the page (performance.now, same time base as the profiler's timestamps after offset)
  await page.evaluate(() => {
    const w = window; w.__klatki = []; let last = performance.now();
    const f = (t) => { w.__klatki.push([last, t - last]); last = t; w.__raf = requestAnimationFrame(f); };
    w.__raf = requestAnimationFrame(f);
  });
  // Experiments: switch a suspect off (WYLACZ=mgla,korony,ludzie,mapa,hud).
  if (process.env.WYLACZ) await page.evaluate((w) => {
    const g = window.__game.scene.getScene('game');
    for (const k of w.split(',')) {
      if (k === 'mgla') g.fogView.update = () => {};
      if (k === 'korony') g.mapView.updateTrees = () => {};
      if (k === 'mapa') { const u = g.mapView.update.bind(g.mapView); g.mapView.update = (c) => u(c, 0, false); }
      if (k === 'hud') document.getElementById('hud')?.remove();
      if (k === 'ludzie' && g.ludzieChibi) g.ludzieChibi.update = () => {};
    }
  }, process.env.WYLACZ);
  await page.evaluate(() => window.__odcinki?.zeruj());
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 250 });
  await cdp.send('Profiler.start');
  const pStart = await page.evaluate(() => performance.now());
  if (process.env.IDZ) {
    const keys = process.env.IDZ.split(',');
    const per = DLUGO / keys.length;
    for (const k of keys) { await page.keyboard.down(k); await page.waitForTimeout(per); await page.keyboard.up(k); }
  } else await page.waitForTimeout(DLUGO);
  const { profile } = await cdp.send('Profiler.stop');
  const od = await page.evaluate(() => ({ suma: window.__odcinki?.suma(), zac: window.__odcinki?.zaciecia() }));
  console.log('sections total (ms):', JSON.stringify(Object.fromEntries(Object.entries(od.suma || {}).map(([k, v]) => [k, Math.round(v)]))));
  for (const z of od.zac || []) console.log('  hitch', z.ms, 'ms', JSON.stringify(z.s));
  const klatki = await page.evaluate(() => { cancelAnimationFrame(window.__raf); return window.__klatki; });
  const n = klatki.length, srednia = klatki.reduce((s, k) => s + k[1], 0) / n;
  const dlugie = klatki.filter((k) => k[1] > PROG);
  console.log(`frames ${n}, avg ${srednia.toFixed(1)} ms (${(1000 / srednia).toFixed(1)} fps), over ${PROG} ms: ${dlugie.length}`);
  console.log('hitch times (s from start, ms):', dlugie.slice(0, 60).map((k) => `${((k[0] - pStart) / 1000).toFixed(1)}:${k[1].toFixed(0)}`).join(' '));
  // map profile samples to absolute time: profile.startTime is µs in the same monotonic clock as performance.now()+timeOrigin? Use offset: first sample ≈ pStart.
  const byId = new Map(profile.nodes.map((nd) => [nd.id, nd]));
  const parent = new Map(); for (const nd of profile.nodes) for (const c of nd.children || []) parent.set(c, nd.id);
  let t = profile.startTime; const czasy = [];
  for (let i = 0; i < profile.samples.length; i++) { t += profile.timeDeltas[i]; czasy.push(t); }
  const off = pStart - profile.startTime / 1000;
  const wDlugiej = (ms) => dlugie.some((k) => ms >= k[0] && ms <= k[0] + k[1]);
  const self = new Map(), incl = new Map(); let tot = 0;
  for (let i = 0; i < profile.samples.length; i++) {
    const ms = czasy[i] / 1000 + off;
    if (!wDlugiej(ms)) continue;
    const d = (profile.timeDeltas[i + 1] || 250) / 1000; tot += d;
    let id = profile.samples[i]; const nd = byId.get(id); const cf = nd.callFrame;
    const k = `${cf.functionName || '(anon)'} ${cf.url.split('/').pop()}:${cf.lineNumber}`;
    self.set(k, (self.get(k) || 0) + d);
    const seen = new Set();
    while (id) { const c = byId.get(id).callFrame; const kk = `${c.functionName || '(anon)'} ${c.url.split('/').pop()}:${c.lineNumber}`; if (!seen.has(kk)) { incl.set(kk, (incl.get(kk) || 0) + d); seen.add(kk); } id = parent.get(id); }
  }
  console.log(`\n== inside hitches: ${tot.toFixed(0)} ms sampled ==\n-- self --`);
  for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 30)) console.log(v.toFixed(0).padStart(6), k);
  console.log('-- inclusive --');
  for (const [k, v] of [...incl].sort((a, b) => b[1] - a[1]).slice(0, 50)) console.log(v.toFixed(0).padStart(6), k);
  fs.writeFileSync(process.env.OUT || '/tmp/zaciecia.cpuprofile', JSON.stringify(profile));
} finally { await browser.close(); }
