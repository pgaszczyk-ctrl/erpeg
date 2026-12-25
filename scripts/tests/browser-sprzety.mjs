// Tombstones, benches, boilers, platform and roadside things as solid bodies at angles (owner, 25 Dec 2026). Real Lublin map.
//   npx vite build && node scripts/tests/browser-sprzety.mjs     (DIST=, MIEJSCE=lipowa,plac,dworzec,park,unicka,kociol,obrot, TELEFON=1 PORT=4196, NOC=1)
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { preview } from 'vite';
import { wejdz, zapamietaj } from './wejscie.mjs';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const tel = process.env.TELEFON === '1', port = +(process.env.PORT ?? 4195), nazwa = tel ? 'telefon' : 'komputer', kat = 'work/sprzety', noc = process.env.NOC === '1';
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
  await page.goto(`http://127.0.0.1:${port}/?lang=pl&pogoda=czysto&pora=lato&wiatr=7&wysokoscSlonca=45&ostrosc=1&nabor=0&scenki=0${/oboz|fort/.test(process.env.MIEJSCE ?? '') ? '' : '&lowiska=0'}`);
  await wejdz(page);
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 90000 });
  const wynik = {};
  for (const [m, ll] of Object.entries({ lipowa: [51.2440, 22.5465], unicka: [51.2608, 22.5745], plac: [51.2496, 22.5715], dworzec: [51.2313, 22.5688], park: [51.2478, 22.5478], kociol: null })) {
    if (process.env.MIEJSCE && !process.env.MIEJSCE.split(',').includes(m)) continue;
    wynik[m] = await page.evaluate(async ({ ll, m }) => {
      const g = window.__game, s = g.scene.getScene('game'), czekaj = ms => new Promise(r => setTimeout(r, ms)), sp = s.mapView.sprzety; s.protectUntil = s.noHurtUntil = Infinity;
      if (ll) { const p = s.city.fromLatLon(...ll); await s.city.ensure(p.x, p.y, 900); s.player.setPosition(p.x, p.y); }
      const gotowe = async () => { for (let i = 0; i < 150; i++) { await czekaj(200); const v = s.cameras.main.worldView; if (Math.hypot(v.centerX - s.player.x, v.centerY - s.player.y) > 40) continue; if (s.firstViewReady() && sp.stan().widoczne && [...sp.klatki.values()].every(k => k)) break; } await czekaj(700); };
      await gotowe();
      const WZOR = { lipowa: /^n_/, unicka: /^n_/, plac: /lawka_try|gablota|donica_m/, dworzec: /wiata/, park: /^lawka$/, kociol: /kociol_parowy/ }[m];
      let cel = sp.lista().filter(q => WZOR.test(q.typ));
      // Boilers stand along long pipelines: look through the chunk orders round the centre, then go there.
      if (m === 'kociol') { const c = s.city.fromLatLon(51.2465, 22.5560); await s.city.ensure(c.x, c.y, 1500); let k; const K = 512;
        for (let r = 0; r < 5 && !k; r++) for (let a = -r; a <= r && !k; a++) for (let b = -r; b <= r && !k; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r) k = (s.mapView.groundOrder((Math.floor(c.x / K) + a) * K, (Math.floor(c.y / K) + b) * K).rury ?? []).flatMap(q => q.kotly ?? [])[0];
        if (k) { s.player.setPosition(k.x / 2, k.y / 2 + 20); await gotowe(); cel = sp.lista().filter(q => WZOR.test(q.typ)); } }
      if (!cel.length) return { brak: [...new Set(sp.lista().map(q => q.typ))] };
      // The densest spot, the hero standing just behind one of the things.
      const ile = q => cel.filter(o => Math.hypot(o.x - q.x, o.y - q.y) < 160).length, naj = cel.slice(0, 500).reduce((a, q) => ile(q) > ile(a) ? q : a);
      s.player.setPosition(naj.x / 2, naj.y / 2 - 4); await gotowe();
      const im = [...sp.uzyte.values()].filter(i => i.visible), uz = [...sp.uzyte.keys()].map(r => r.s);
      const typy = {}; for (const q of uz) typy[q.typ] = (typy[q.typ] ?? 0) + 1;
      const t0 = performance.now(); for (let i = 0; i < 200; i++) { sp.zmiana = true; sp.update(s.cameras.main.worldView, 0, performance.now()); } const ms = (performance.now() - t0) / 200;
      const o = [...sp.uzyte.entries()].find(([r]) => r.s.x === naj.x && r.s.y === naj.y)?.[1];
      return { typy, katy: new Set(uz.map(q => q.kat.toFixed(2))).size, siatka: im.every(i => (i.x * 2 - i.displayOriginX) % 1 === 0 && (i.y * 2 - i.displayOriginY) % 1 === 0 && i.scaleX === .5),
        przed: o ? o.depth > s.player.y : null, stan: sp.stan(), ms: +ms.toFixed(3), kawalek: window.__czasyKawalkow?.slice(-3) };
    }, { ll, m });
    console.log(nazwa, m, JSON.stringify(wynik[m]));
    await page.screenshot({ path: `${kat}/${nazwa}-${m}${noc ? '-noc' : ''}.png` });
    if (wynik[m].brak) { assert(['kociol', 'dworzec'].includes(m), m); continue; }
    assert(wynik[m].siatka, 'whole world pixels'); assert.equal(wynik[m].przed, true, 'the hero behind a thing is covered by it'); assert(wynik[m].ms < 1.5);
    if (m === 'lipowa' || m === 'unicka') assert(wynik[m].katy >= 3 && Object.keys(wynik[m].typy).filter(t => t.startsWith('n_')).length >= 4, 'tombstones of many kinds and angles');
  }
  // Camps and a fort: their props are the same solid bodies (siedliska need the hunting grounds on: MIEJSCE=oboz or fort).
  for (const m of ['oboz', 'fort']) {
    if (!process.env.MIEJSCE?.split(',').includes(m)) continue;
    const w = await page.evaluate(async (m) => {
      const s = window.__game.scene.getScene('game'), czekaj = ms => new Promise(r => setTimeout(r, ms)); s.protectUntil = s.noHurtUntil = Infinity; window.__session.immortal = true;
      const miejsca = m === 'fort' ? [[51.272, 22.31]] : [[51.2075, 22.4890], [51.1950, 22.5550], [51.1830, 22.5100], [51.2150, 22.6050]], lista = () => s.city.siedliska.filter(q => m === 'fort' ? q.typ === 'fort' : q.typ === 'oboz' && q.rekwizyty.length > 1);
      for (const ll of miejsca) { const p = s.city.fromLatLon(...ll); await s.city.ensure(p.x, p.y, 1200); s.player.setPosition(p.x, p.y); for (let i = 0; i < 60 && !lista().length; i++) await czekaj(400); if (lista().length) break; }
      const q = lista()[0]; if (!q) return null;
      const cel = m === 'fort' ? q.fort.maszyna : { x: q.x, y: q.y }, r = s.city.reachableNear?.(cel.x, cel.y + 14) ?? cel; s.player.setPosition(r.x, r.y);
      const bryly = () => s.children.list.filter(o => o.name?.startsWith('sprzet:') && /:(o|f)_/.test(o.name) && o.active);
      for (let i = 0; i < 120; i++) { await czekaj(250); const b = bryly(), v = s.cameras.main.worldView; if (s.firstViewReady() && b.length > 1 && b.every(o => o.alpha === 1) && Math.hypot(v.centerX - s.player.x, v.centerY - s.player.y) < 60) break; }
      await czekaj(900); const b = bryly();
      return { typ: q.typ, rzeczy: b.map(o => o.name.slice(7)).sort().join(' '), gotowe: b.every(o => o.alpha === 1 && o.texture.key.startsWith('sprz:')), siatka: b.every(o => (o.x * 2) % 1 === 0 && (o.y * 2) % 1 === 0) };
    }, m);
    console.log(nazwa, m, JSON.stringify(w)); await page.screenshot({ path: `${kat}/${nazwa}-${m}.png` });
    assert(w && w.gotowe && w.siatka && w.rzeczy.length > 5);
  }
  // A quarter turn redraws everything for the new view.
  if (!process.env.MIEJSCE || process.env.MIEJSCE.includes('obrot')) {
    const obrot = await page.evaluate(async () => {
      const s = window.__game.scene.getScene('game'), sp = s.mapView.sprzety, p = s.city.fromLatLon(51.2440, 22.5465), czekaj = ms => new Promise(r => setTimeout(r, ms));
      s.player.setPosition(p.x, p.y); for (let i = 0; i < 100; i++) { await czekaj(200); if (s.firstViewReady() && sp.stan().widoczne) break; }
      s.kameraTerenu.turn(1); for (let i = 0; i < 100; i++) { await czekaj(200); if (sp.cw !== 0 && sp.stan().widoczne > 10 && [...sp.klatki.values()].every(k => k)) break; }
      await czekaj(500); return { cw: sp.cw, ...sp.stan() };
    });
    console.log(nazwa, 'obrót', JSON.stringify(obrot)); await page.screenshot({ path: `${kat}/${nazwa}-obrot.png` }); assert(obrot.cw !== 0 && obrot.widoczne > 10);
  }
  assert.deepEqual(errors, []); console.log(`OK ${nazwa}`);
} finally { await browser.close(); await new Promise(r => server.httpServer.close(r)); }
