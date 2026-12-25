// Terrain decorations, world sounds and the thin crossbow bolt (owner, 25 Dec 2026). Real Lublin map.
//   npx vite build && node scripts/tests/browser-dekoracje-odglosy.mjs     (DIST=, CZESC=belt, TELEFON=1 PORT=4196)
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { preview } from 'vite';
import { wejdz, zapamietaj } from './wejscie.mjs';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const tel = process.env.TELEFON === '1', port = +(process.env.PORT ?? 4195), nazwa = tel ? 'telefon' : 'komputer', kat = 'work/dekoracje', noc = process.env.NOC === '1';
await mkdir(kat, { recursive: true });
const server = await preview({ ...(process.env.DIST && { build: { outDir: process.env.DIST } }), preview: { host: '127.0.0.1', port, strictPort: true } });
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
try {
  const context = await browser.newContext(tel ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'pl-PL', timezoneId: 'Europe/Warsaw' } : { viewport: { width: 1280, height: 720 }, locale: 'pl-PL', timezoneId: 'Europe/Warsaw' });
  await context.addInitScript((noc) => { const D = Date, o = D.UTC(2026, 5, 12, noc ? 21 : 9, 30) - D.now(); window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + o); } static now() { return D.now() + o; } }; }, noc);
  await context.route('**/*.supabase.co/**', r => {
    const fn = new URL(r.request().url()).pathname.split('/').pop(); let json = null;
    if (fn === 'login') json = { token: 'fixture', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92, exp: 4000, dead: false, age: 12, konto: true, trudnosc_wybrana: true, save: { wersjaExp: 2, coins: 900, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 }, missions: { 'prolog.recruit.v1': 'done' }, equip: { bron: 'rope_dart' }, skills: { miecz: 8000 } } } };
    if (['heartbeat', 'logout', 'log_error', 'save_game', 'save_game_v2'].includes(fn)) json = true;
    if (['game_content', 'school_quizzes', 'game_ports', 'kurier_wiesci', 'my_characters', 'game_stwory'].includes(fn)) json = [];
    if (fn === 'game_settings') json = {}; if (fn === 'ma_stan') json = { enabled: false };
    if (fn === 'server_now') json = new Date().toISOString();
    return r.fulfill({ json });
  });
  await context.route(/r2\.dev/, r => r.fulfill({ status: 404, body: '' }));
  await zapamietaj(context);
  const page = await context.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${port}/?lang=pl&pogoda=czysto&pora=lato&wiatr=7&wysokoscSlonca=45&ostrosc=1&nabor=0&scenki=0&lowiska=0`);
  await wejdz(page);
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 90000 });
  // The forest in Stary Gaj, fields by Jastków, the Zemborzyce lake shore, allotments, the old town.
  const wynik = {};
  // CZESC=belt runs only the bolt.
  const tylkoBelt = process.env.CZESC === 'belt';
  for (const [m, ll] of tylkoBelt ? [] : Object.entries({ las: [51.2030, 22.4900], pola: [51.3040, 22.4480], park: [51.2485, 22.5470], zalew: [51.1870, 22.5250], rynek: [51.2477, 22.5684] })) {
    wynik[m] = await page.evaluate(async ({ ll, m }) => {
      const s = window.__game.scene.getScene('game'), czekaj = ms => new Promise(r => setTimeout(r, ms)); s.protectUntil = s.noHurtUntil = Infinity;
      let p = s.city.fromLatLon(...ll); await s.city.ensure(p.x, p.y, 900); s.player.setPosition(p.x, p.y); await czekaj(900);
      // Stand by the nearest place with the most decorations in view.
      if (m !== 'rynek') { let naj = null; for (let i = 0; i < (m === 'zalew' ? 900 : 260); i++) { const a = i * 2.4, r = 30 * Math.sqrt(i), x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; if (!s.city.isFree(x, y, 5, 4) || (m === 'zalew' && !s.city.areaNear(x, y, 34, 'water'))) continue; s.dekoracje.nastepne = 0; s.cameras.main.centerOn(x, y); s.cameras.main.preRender(); s.dekoracje.update(x, y, 1e9 + i); const n = [...s.dekoracje.widoki.values()].filter(q => Math.abs(q.w.x / 2 - x) < 70 && Math.abs(q.w.y / 2 - y) < 34).reduce((a, q) => a + (/^(kloda|pniak|glazy|stog|strach|drwa|ule|studnia|lodka|karmnik)$/.test(q.w.typ) ? 1 : 4), 0); if (!naj || n > naj.n) naj = { n, x, y }; }
        s.dekoracje.nastepne = 0; s.player.setPosition(naj.x, naj.y); }
      for (let i = 0; i < 140; i++) { await czekaj(250); if (s.firstViewReady() && [...s.dekoracje.widoki.values()].every(q => q.img.visible)) break; }
      await czekaj(2500);
      const w = [...s.dekoracje.widoki.values()], c = s.city;
      return { typy: w.map(q => q.w.typ), siatka: w.every(q => (q.img.x * 2 - q.img.displayOriginX) % 1 === 0 && (q.img.y * 2 - q.img.displayOriginY) % 1 === 0),
        blokuja: w.filter(q => { for (let i = -8; i <= 8; i++) for (let j = -7; j <= 7; j++) if (c.isBlocked(q.w.x / 2 + i, q.w.y / 2 + j)) return true; return false; }).length, drogi: w.filter(q => c.roadAt(q.w.x / 2, q.w.y / 2) || c.buildingAt(q.w.x / 2, q.w.y / 2)).length, slychac: { ...s.otoczenie.stats }, okolica: s.okolica() };
    }, { ll, m });
    console.log(nazwa, m, JSON.stringify(wynik[m]));
    await page.screenshot({ path: `${kat}/${nazwa}-${m}${noc ? '-noc' : ''}.png` });
    assert(wynik[m].siatka); assert.equal(wynik[m].drogi, 0); assert.equal(wynik[m].blokuja, wynik[m].typy.length); // an arch or a ring is open only in its middle
  }
  if (!tylkoBelt) {
  assert(wynik.las.typy.length >= 3 && wynik.pola.typy.length >= 1, 'decorations in the forest and on the fields');
  if (noc) assert(wynik.las.slychac.swierszcz > 0, 'crickets at night');
  assert(wynik.las.slychac.wiatr > 0 && wynik.las.slychac.liscie > .02, 'wind and leaves in the forest');
  assert(wynik.zalew.slychac.woda > .02, 'water by the lake'); assert(wynik.rynek.slychac.liscie < wynik.las.slychac.liscie);
  // Dens of the later waves are bodies on the same grid.
  const nory = await page.evaluate(async () => {
    const s = window.__game.scene.getScene('game'), c = s.city, q = c.fromLatLon(51.3040, 22.4480), czekaj = ms => new Promise(r => setTimeout(r, ms));
    let x = q.x, y = q.y; s.player.setPosition(x, y + 22); for (let i = 0; i < 120; i++) { await czekaj(250); if (s.firstViewReady()) break; }
    s.odswiezWlazy = Infinity; ({ x, y } = s.player);
    s.wejscia.pokaz(['jama', 'norka', 'tunel'].map((typ, i) => ({ id: typ, x: x - 38 + i * 38, y: y - 20, numer: i === 1 ? 3 : 1, alarm: false, wejscie: { typ, x: x - 38 + i * 38, y: y - 20 } })));
    for (let i = 0; i < 60; i++) { await czekaj(200); if ([...s.wejscia.obrazy.values()].every(o => o.img.visible && o.img.texture.key.startsWith('bryla-'))) break; }
    await czekaj(600);
    return [...s.wejscia.obrazy.values()].map(o => [o.w.typ, o.img.visible && o.img.texture.key.startsWith('bryla-'), o.img.x * 2 % 1]);
  });
  console.log(nazwa, 'nory', JSON.stringify(nory)); await page.screenshot({ path: `${kat}/${nazwa}-nory.png` });
  assert(nory.length === 3 && nory.every(n => n[1] && n[2] === 0));
  }
  // The bolt: one world pixel thick at every angle; the weapon has a Polish name.
  const belt = await page.evaluate(async () => {
    const g = window.__game, s = g.scene.getScene('game'), p = s.player; const e = s.spawnEnemy(p.x + 60, p.y - 8, 't', 'krasnolud_kusznik'); e.lowiskoHome = { x: e.x, y: e.y, r: 200 };
    p.ochronaM = 0; s.protectUntil = s.noHurtUntil = 0; p.minHp = 1; let ai; for (let i = 0; i < 60 && !ai; i++) { p.ochronaM = 0; await new Promise(r => setTimeout(r, 200)); ai = s.wilki.get(e); }
    if (!ai) return { pociskow: 0, akt: e.active, lista: s.enemies.includes?.(e) ?? null, paused: s.scene.isPaused(), x: [e.x - p.x, e.y - p.y], dead: p.isDead };
    g.loop.sleep(); ai.pociski = [0, .4, .8, 1.2, 1.57, 2.2, 3, 4].map((a, i) => ({ x: p.x - 38 + i * 11, y: p.y + 24, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, zostalo: 999, obrazenie: 0, r: 0 }));
    ai.lotPociskow(0); g.renderer.preRender(); g.scene.scenes.forEach(q => q.sys.isVisible?.() !== false && q === s && q.sys.render(g.renderer)); g.renderer.postRender();
    return { pociskow: ai.pociski.length };
  });
  console.log(nazwa, 'bełt', JSON.stringify(belt));
  assert(belt.pociskow >= 4); // walls and the hero may take some of the eight
  await page.screenshot({ path: `${kat}/${nazwa}-belt.png` });
  assert.deepEqual(errors, []);
  console.log('PASS', nazwa);
} finally { await browser.close(); await new Promise(r => server.httpServer.close(r)); }
