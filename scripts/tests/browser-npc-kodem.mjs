// NPCs drawn by code (owner, 6 Dec 2026; worek-na-pozniej p. 10): horse carts at bus stations as one chibi model
// (wagon + horse on a turning front axle, along the road), the Arena rival in its owner's look and gear, no dragons.
// Lublin map, mocked server. TELEFON=1 = Pixel 7 sideways. Screens in work/npc-kodem/.
// Run: VITE_TEST=1 npm run build && npx vite preview --port 4173 & node scripts/tests/browser-npc-kodem.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const TEL = process.env.TELEFON === '1';
const PORT = process.env.PORT || 4173;
const OUT = 'work/npc-kodem';
fs.mkdirSync(OUT, { recursive: true });
const tag = TEL ? 'tel' : 'pc';
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'], chromiumSandbox: false });
const ctxOpts = TEL ? { ...devices['Pixel 7 landscape'], locale: 'pl-PL' } : { viewport: { width: 1280, height: 760 }, locale: 'pl-PL', deviceScaleFactor: 1 };
const context = await browser.newContext(ctxOpts);
const errors = [];
await context.route('**/*.supabase.co/**', (route) => {
  const path = new URL(route.request().url()).pathname;
  let body = null;
  if (path.endsWith('/login')) body = { token: 't', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92, save: { coins: 100000, story: { st: 'smok', walked: 99, dragon: { m: 'lublin', x: 3100, y: 3100, s: 1.92 } }, flagi: { samouczek: 1 } }, exp: 5000, dead: false, died_at: null, age: 9 } };
  if (path.endsWith('/game_settings')) body = {};
  if (path.endsWith('/game_content') || path.endsWith('/school_quizzes') || path.endsWith('/game_ports')) body = [];
  if (path.endsWith('/server_now')) body = new Date().toISOString();
  if (path.endsWith('/weather')) body = { cell: 'test', at: new Date().toISOString(), h: [] };
  if (path.endsWith('/save_game') || path.endsWith('/heartbeat')) body = true;
  return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
});
const page = await context.newPage();
page.on('pageerror', (e) => errors.push(e.message));
try {
  await page.goto(`http://127.0.0.1:${PORT}/?lang=pl&pogoda=czysto&wysokoscSlonca=40#postac=Jam&kod=ANGELIKA`);
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 180000 });
  // No dragon of the story (st 'smok' in the save) and no wild ones.
  const smoki = await page.evaluate(() => window.__game.scene.getScene('game').enemies.filter((e) => e.kindId === 'smok').length);
  assert.equal(smoki, 0, 'no dragon on the map');

  // Bus stations (no rail at the door): carts drawn by code. Walk the hero to every one so its tiles load.
  const stacje = await page.evaluate(() => window.__game.scene.getScene('game').city.places.filter((q) => q.kind === 'station').map((q) => ({ x: q.door.x, y: q.door.y, name: q.name })));
  console.log('stations', stacje.length);
  let wozy = [];
  for (const st of stacje) {
    await page.evaluate(({ x, y }) => { const s = window.__game.scene.getScene('game'); s.player.setPosition(x + 30, y + 40); s.cameras.main.centerOn(x, y); }, st);
    await page.waitForTimeout(2500);
    wozy = await page.evaluate(() => window.__game.scene.getScene('game').wozy.filter((w) => w.img.active).map((w) => ({ x: w.img.x, y: w.img.y, key: w.img.texture.key, name: w.p.name })));
    if (wozy.filter((w) => w.key.startsWith('chibi:')).length >= 2) break;
  }
  await page.waitForFunction(() => window.__game.scene.getScene('game').wozy.some((w) => w.img.active && w.img.texture.key.startsWith('chibi:')), null, { timeout: 60000 });
  wozy = await page.evaluate(() => window.__game.scene.getScene('game').wozy.filter((w) => w.img.active && w.img.texture.key.startsWith('chibi:')).map((w) => ({ x: w.img.x, y: w.img.y, key: w.img.texture.key, name: w.p.name })));
  console.log('carts drawn by code', wozy.length, wozy.map((w) => w.name).join(' | '));
  assert(wozy.length >= 1, 'a cart drawn by code');
  for (const [i, w] of wozy.slice(0, 2).entries()) {
    await page.evaluate(({ x, y }) => { const s = window.__game.scene.getScene('game'); s.player.setPosition(x + 6, y + 34); }, w);
    await page.waitForTimeout(1500);
    await page.waitForFunction(() => window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 120000 });
    await page.waitForTimeout(4000);
    await page.screenshot({ path: `${OUT}/woz-${i}-${tag}.png` });
  }

  // The horse's life: every behaviour on the nearest cart, frames for a GIF (work/npc-kodem/kon-*.png).
  await page.waitForFunction(() => { const s = window.__game.scene.getScene('game'); return s.wozy.some((w) => w.img.active && w.zachowanie); }, null, { timeout: 30000 });
  await page.waitForTimeout(25000); // the behaviours' poses are computed in the background
  const box = await page.evaluate(() => {
    const s = window.__game.scene.getScene('game'), p = s.player;
    const w = s.wozy.filter((q) => q.img.active).sort((a, b) => Math.hypot(a.img.x - p.x, a.img.y - p.y) - Math.hypot(b.img.x - p.x, b.img.y - p.y))[0];
    const c = s.cameras.main, b = w.img.getBounds();
    window.__woz = w;
    return { x: (b.x - c.worldView.x) * c.zoomX / (window.__game.canvas.width / window.innerWidth), y: (b.y - c.worldView.y) * c.zoomY / (window.__game.canvas.height / window.innerHeight), w: b.width * c.zoomX / (window.__game.canvas.width / window.innerWidth), h: b.height * c.zoomY / (window.__game.canvas.height / window.innerHeight) };
  });
  const clip = { x: Math.max(0, box.x - 30), y: Math.max(0, box.y - 40), width: box.w + 60, height: box.h + 60 };
  let nr = 0;
  for (const z of [0, 1, 2, 3, 4]) {
    await page.evaluate((z) => window.__woz.zachowanie(z), z);
    for (let i = 0; i < 6; i++) { await page.waitForTimeout(z === 0 ? 120 : 260); await page.screenshot({ path: `${OUT}/kon-${tag}-${String(nr++).padStart(2, '0')}.png`, clip }); }
    await page.waitForTimeout(1200);
  }

  // Arena: the rival as a code-drawn chibi in its owner's look.
  await page.evaluate(() => {
    const s = window.__game.scene.getScene('game');
    s.startArena('b', { name: 'Ola Mosiężna', poziom: 4, maxHp: 10, atak: 0.1, trafienie: 0.1, blok: 0, mocny: 1, bron: 'szabla_hartowana', wyg: { f: 'kucyk', w: 3, s: 2 }, plec: 'k', eq: { bron: 'szabla_hartowana', dystans: 'tarcza_okuta', helm: null, zbroja: 'skorzana', buty: null } }, false, 4);
  });
  await page.waitForFunction(() => window.__game.scene.isActive('arena'), null, { timeout: 30000 });
  await page.waitForFunction(() => { const a = window.__game.scene.getScene('arena'); return a.children.list.some((o) => o.constructor?.name !== 'Image' && o.texture?.key?.startsWith('chibi:') && o.kindId === 'wojownik'); }, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/arena-${tag}.png` });
  assert.deepEqual(errors, []);
  console.log('PASS npc drawn by code', tag);
} finally {
  await browser.close();
}
