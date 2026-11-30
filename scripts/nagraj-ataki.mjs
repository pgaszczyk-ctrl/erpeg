// Records every special attack in the real game for the admin panel (tab „💥 Ataki specjalne”) into
// public/ataki/<id>.webp. Fixture map (an empty paved square), standing bandit dummies, the ordinary hero.
// Usage: npx vite build && node scripts/nagraj-ataki.mjs [id…]      (needs python3 with Pillow; the animations are animated WebP – a GIF at half the size)
import { createRequire } from 'node:module';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { preview } from 'vite';
const require = createRequire(import.meta.url), { chromium } = require('playwright');

// id → equipment, camera zoom, where the dummies stand (offsets in map px), how long to record.
const ATAKI = {
  zamach: { kadr: 0.6, bron: 'zelazny', druga: null, zoom: 5, wrogowie: [[16, 0], [-16, 4], [4, 16], [0, -14]], ms: 1300 },
  tarcza: { kadr: 0.6, bron: 'zelazny', druga: 'tarcza_drewniana', zoom: 5, wrogowie: [[15, 0], [12, 8], [-20, 0]], ms: 1500 },
  przebicie: { bron: 'luk', druga: null, zoom: 4, wrogowie: [[24, 0], [34, 0], [44, 0], [54, 0]], ms: 1800, przesun: 24 },
  krag: { kadr: 0.6, bron: 'rozdzka', druga: null, zoom: 5, wrogowie: [[18, 0], [-18, 4], [4, 18], [0, -16]], ms: 1300 },
  wachlarz: { bron: 'rozdzka', druga: 'kula', zoom: 4, wrogowie: [[40, 0], [47, 7], [47, -7], [54, 0]], ms: 2400, przesun: 24 },
  mocny_czar: { bron: 'rozdzka', druga: 'ksiega', zoom: 4, wrogowie: [[40, 0], [48, 9]], ms: 1700, przesun: 22 },
  blask: { kadr: 0.6, bron: 'excalibur', druga: null, zoom: 5, wrogowie: [[20, 0], [-20, 4], [4, 20], [0, -18]], ms: 1300 },
  mocny: { kadr: 0.6, bron: 'szabla_hartowana', druga: null, zoom: 5, wrogowie: [[15, 0], [11, 9], [11, -9], [-18, 0]], ms: 1300 },
  salwa: { bron: 'luk', druga: 'kolczan_zloty', zoom: 4, wrogowie: [[38, 0], [36, 10], [36, -10], [42, 18], [42, -18]], ms: 1800, przesun: 22 },
  parowy: { kadr: 0.75, bron: 'pistolet_parowy', druga: null, zoom: 5, wrogowie: [[16, 0], [14, 8], [14, -8], [-28, 0]], ms: 1500, przesun: 8 },
  belt: { bron: 'kusza', druga: null, zoom: 4, wrogowie: [[40, 0], [48, 10]], ms: 1900, przesun: 22 },
  lodowa_fala: { kadr: 0.75, bron: 'kostur_krysztalowy', druga: null, zoom: 5, wrogowie: [[20, 0], [17, 10], [17, -10], [-28, 0]], ms: 1500, przesun: 10 },
  ziemia: { kadr: 0.6, bron: 'siekiera', druga: null, zoom: 5, wrogowie: [[17, 0], [-17, 4], [4, 17], [0, -15]], ms: 1500 },
};
const wybrane = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(ATAKI);
const W = 480, H = 360;
// A time zone where it is about noon now (no night darkness on the recording).
const STREFA = (() => { const h = new Date().getUTCHours(); const d = ((12 - h + 36) % 24) - 12; return d === 0 ? 'UTC' : `Etc/GMT${d > 0 ? '-' : '+'}${Math.abs(d)}`; })();

await mkdir('public/ataki', { recursive: true });
const tmp = 'work/ataki';
await rm(tmp, { recursive: true, force: true });
await mkdir(tmp, { recursive: true });
const server = await preview({ preview: { host: '127.0.0.1', port: 4179, strictPort: true } });
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const ring = [0, 0, 5760, 0, 0, 5760, -5760, 0];
const map = { unitsPerM: 1.92, w: 3000, h: 3000, bounds: { minLat: 51.2, maxLat: 51.3, minLon: 22.4, maxLon: 22.5 }, boundary: [ring], areas: [['paved', ring]], lines: [], buildings: [], pois: [], towns: [['Lublin', 2880, 2880]] };
try {
  const context = await browser.newContext({ viewport: { width: W, height: H }, locale: 'pl-PL', timezoneId: STREFA });
  await context.addInitScript(() => { try { localStorage.setItem('exp-ostrosc-2', '1'); } catch {} });
  await context.route('**/map/lublin.json', (r) => r.fulfill({ json: map }));
  await context.route('**/map/world.json', (r) => r.fulfill({ json: { lublin: [], towns: [], edges: [] } }));
  await context.route('**/*.supabase.co/**', (r) => {
    const fn = new URL(r.request().url()).pathname.split('/').pop(); let json = null;
    if (fn === 'login') json = { token: 'fixture', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 2880, start_y: 2880, map_scale: 1.92, exp: 60000, dead: false, age: 12, konto: true, save: { coins: 0, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 }, equip: { bron: 'zelazny' } } } };
    if (['heartbeat', 'logout', 'log_error', 'save_game'].includes(fn)) json = true;
    if (['game_content', 'school_quizzes', 'game_ports', 'kurier_wiesci', 'my_characters', 'game_stwory'].includes(fn)) json = [];
    if (fn === 'weather') json = { cell: 't', at: new Date().toISOString(), h: [] };
    if (fn === 'game_settings') json = {}; if (fn === 'server_now') json = new Date().toISOString();
    return r.fulfill({ json });
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => console.log('ERR', e.message));
  await page.goto('http://127.0.0.1:4179/?lang=pl&pogoda=czysto&wiatr=0&ostrosc=1&live=1#postac=Jam&kod=ANGELIKA');
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && document.getElementById('loading-map')?.hidden !== false, null, { timeout: 180000 });
  await page.addStyleTag({ content: 'body > *:not(#game) { display: none !important; }' });
  await page.evaluate(() => {
    const s = window.__game.scene.getScene('game'), gear = window.__gear;
    const ui = window.__game.scene.getScene('ui'); ui.cameras.main.setVisible(false);
    document.querySelectorAll('.m-screen, #samouczek-krok').forEach((e) => e.remove());
    const lv = (n) => { let p = 0; for (let l = 2; l <= n; l++) p += Math.round(100 * 1.5 ** (Math.min(l, 10) - 2) * 1.25 ** Math.max(0, l - 10)); return p; };
    gear.skills.miecz = lv(13); gear.skills.luk = lv(13); gear.skills.magia = lv(13); gear.magic = true; gear.ammo.strzaly = 1000; gear.ammo.belty = 1000; gear.ammo.naboje = 1000;
    s.protectUntil = 0; s.noHurtUntil = Infinity; s.player.minHp = 1; s.city.buildingAt = () => undefined; window.__session.level.celnosc = 100;
    s.zaplacMocny = () => true;
    s.player.x += 450;
  });
  for (const id of wybrane) {
    const A = ATAKI[id];
    await page.evaluate(({ A }) => {
      const s = window.__game.scene.getScene('game'), gear = window.__gear;
      for (const e of [...s.enemies]) { s.wilki.get(e)?.destroy(); e.destroy(); } s.wilki.clear(); s.enemies = [];
      for (const q of s.shots) q.sprite.destroy(); s.shots = [];
      gear.equip.bron = A.bron; gear.equip.dystans = A.druga; s.refreshLook?.(); s.emitHud?.();
      s.player.face(1, 0); s.player.vel?.set?.(0, 0);
      for (const [dx, dy] of A.wrogowie) {
        const e = s.spawnEnemy(s.player.x + dx, s.player.y + dy, 'fx', 'herszt');
        e.hp = e.maxHp = 1e6; e.setVisible(true);
        s.wilki.get(e)?.destroy(); s.wilki.delete(e); e.tempo = 0;
        e.brain = () => e.vel?.set?.(0, 0); e.updatePasek = () => {};
      }
      const cam = s.cameras.main; cam.stopFollow(); cam.setZoom(A.zoom); cam.centerOn(s.player.x + (A.przesun ?? 0), s.player.y - 4);
    }, { A });
    await page.waitForTimeout(2500); // the hero's / dummies' frames are drawn in workers
    const cdp = await context.newCDPSession(page), klatki = [];
    cdp.on('Page.screencastFrame', async (f) => { klatki.push({ data: f.data, t: f.metadata.timestamp }); await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
    await cdp.send('Page.startScreencast', { format: 'png', maxWidth: W, maxHeight: H, everyNthFrame: 1 });
    await page.waitForTimeout(300);
    const nazwa = await page.evaluate(() => { const s = window.__game.scene.getScene('game'); const u = s.umiejetnosc(); s.specjalny(s.time.now); return u.nazwa + ' [' + u.id + '] hp: ' + s.enemies.map((e) => Math.round(1e6 - e.hp)).join(','); });
    await page.waitForTimeout(A.ms);
    await cdp.send('Page.stopScreencast'); await cdp.detach();
    const dir = `${tmp}/${id}`; await mkdir(dir, { recursive: true });
    const czasy = [];
    for (const [i, k] of klatki.entries()) { await writeFile(`${dir}/${String(i).padStart(3, '0')}.png`, Buffer.from(k.data, 'base64')); czasy.push(k.t); }
    await writeFile(`${dir}/czasy.json`, JSON.stringify(czasy));
    execFileSync('python3', ['-I', 'scripts/klatki-animacja.py', dir, `public/ataki/${id}.webp`, String(A.kadr ?? 1)], { stdio: 'inherit' });
    console.log(id, nazwa, klatki.length, 'klatek');
  }
  await context.close();
} finally { await browser.close(); server.httpServer.close(); }
