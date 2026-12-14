// Odd places on world maps (ruins, towers, mills, forts…): every world tile's `o` must survive merging into a game
// tile, so CityMap.osobliwe is filled and a city board can give a scouting note there.
// Run: npm run build && npx vite preview --port 4173 & node scripts/tests/browser-osobliwe-swiat.mjs  (PROBKA=krakow, LL=…, TELEFON=1)
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const probka = process.env.PROBKA ?? 'krakow';
const [lat, lon] = (process.env.LL ?? '50.0550,19.9350').split(',').map(Number);
const sample = await readFile(`data/world-sample/${probka}.pmtiles`);
const mobile = process.env.TELEFON === '1';
const port = process.env.PORT ?? 4173;
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
try {
  const context = await browser.newContext({ viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 800 }, isMobile: mobile, hasTouch: mobile, locale: 'pl-PL' });
  const errors = [];
  const save = { coins: 10, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 }, at: { m: `w:${lat.toFixed(4)},${lon.toFixed(4)}`, x: 0, y: 0, s: 1.92 } };
  await context.route('**/*.supabase.co/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    let body = null;
    if (path.endsWith('/login')) body = { token: 't', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92, save, exp: 200, dead: false, died_at: null, age: 9 } };
    if (path.endsWith('/game_settings')) body = {};
    if (path.endsWith('/game_content') || path.endsWith('/school_quizzes') || path.endsWith('/game_ports')) body = [];
    if (path.endsWith('/server_now')) body = new Date().toISOString();
    if (path.endsWith('/weather')) body = { cell: 'test', at: new Date().toISOString(), h: [] };
    if (path.endsWith('/save_game') || path.endsWith('/heartbeat')) body = true;
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  await context.route((url) => url.pathname.endsWith('/sample.pmtiles'), async (route) => {
    const range = route.request().headers().range;
    const m = range && /bytes=(\d+)-(\d+)/.exec(range);
    if (!m) return route.fulfill({ status: 200, body: sample, contentType: 'application/octet-stream' });
    const a = Number(m[1]), b = Math.min(Number(m[2]), sample.length - 1);
    return route.fulfill({ status: 206, body: sample.subarray(a, b + 1), headers: { 'Content-Range': `bytes ${a}-${b}/${sample.length}`, 'Content-Type': 'application/octet-stream', 'Accept-Ranges': 'bytes' } });
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto(`http://127.0.0.1:${port}/?lang=pl&pogoda=czysto&ostrosc=1&world=http://127.0.0.1:${port}/sample.pmtiles#postac=Jam&kod=ANGELIKA`);
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 180000 });
  await page.waitForFunction(() => window.__game.scene.getScene('game').city.osobliwe.length > 0, null, { timeout: 60000 }).catch(() => {});
  const info = await page.evaluate(() => {
    const s = window.__game.scene.getScene('game');
    const o = s.city.osobliwe;
    const klucze = o.map((p) => `${Math.round(p.x)},${Math.round(p.y)}`);
    return { mapa: s.city.id ?? s.mapId, ile: o.length, powtorki: klucze.length - new Set(klucze).size, rodzaje: [...new Set(o.map((p) => p.rodzaj))], przyklad: o.slice(0, 5).map((p) => `${p.rodzaj} ${p.nazwa}`) };
  });
  console.log(JSON.stringify(info));
  assert(info.ile > 0, 'odd places on the world map');
  assert.equal(info.powtorki, 0, 'each odd place once');
  // A scouting note from a board put next to the hero.
  const k = await page.evaluate(() => {
    const s = window.__game.scene.getScene('game');
    const t = { x: s.player.x, y: s.player.y };
    for (let d = 0; d < 7; d++) {
      const dzien = new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
      const k = window.__kartki.kartkaTablicy(s.city, t, dzien, 'zwiad');
      if (k) return `${k.misja.tytul} | ${k.misja.opis}`;
    }
    return null;
  });
  console.log('zwiad:', k);
  assert(k, 'a board gives a scouting note on the world map');
  assert.deepEqual(errors, []);
  console.log('OK');
} finally { await browser.close(); }
