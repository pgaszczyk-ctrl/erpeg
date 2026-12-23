// Świat bez szwów (właściciel 23.12.2026): marsz i jazda przez linię sektora map świata (50,05° N, Kraków) bez wczytywania.
// Sprawdza: mapa i widok te same, obraz cały czas gotowy, rower i mgła zostają, sklepy po obu stronach, po ponownym
// zalogowaniu za linią (mapa sąsiada) to samo miejsce, ta sama odkryta mgła i te same scenki.
// Uruchom po `npm run build`: node scripts/tests/browser-swiat-bez-szwow.mjs   (TELEFON=1, PORT)
import { createRequire } from 'node:module';
import { readFile, mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const TEL = process.env.TELEFON === '1', port = +(process.env.PORT ?? (TEL ? 4196 : 4195)), base = `http://127.0.0.1:${port}`;
const server = await preview({ preview: { host: '127.0.0.1', port, strictPort: true } });
const sample = await readFile('data/world-sample/krakow.pmtiles');
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const GDZIE = 'work/swiat-bez-szwow', kto = TEL ? 'tel' : 'pc';
await mkdir(GDZIE, { recursive: true });
const o = { lat: 50.1, lon: 20.0 }, st = { lat: 50.05135, lon: 19.963 }, k = Math.PI / 180;
const mLat = 111132.954 - 559.822 * Math.cos(2 * o.lat * k), mLon = 111412.84 * Math.cos(o.lat * k);
let zapis = { coins: 1000, wersjaExp: 2, story: { st: 'start', walked: 0 }, flagi: { samouczek: 1 },
  tu: { m: 'w:50.1000,20.0000', x: (st.lon - o.lon) * mLon * 1.92, y: (o.lat - st.lat) * mLat * 1.92, s: 1.92 } };
// Wypożyczony rower stoi obok (jak u gracza, któremu zniknął na linii).
zapis.wynajem = { mapa: zapis.tu.m, x: zapis.tu.x, y: zapis.tu.y, kat: 0, poziom: 0, skala: 1.92, typ: 'rower', id: 'test-rower', czas: Date.now() };
const ctx = await browser.newContext(TEL ? { viewport: { width: 740, height: 360 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce', locale: 'pl-PL' }
  : { viewport: { width: 960, height: 540 }, reducedMotion: 'reduce', locale: 'pl-PL' });
await ctx.route('**/*.supabase.co/**', (r) => {
  const fn = new URL(r.request().url()).pathname.split('/').pop();
  let j = true;
  if (fn === 'login') j = { token: 'x', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 15000, start_y: 12000, map_scale: 1.92, save: zapis, exp: 0, age: 9, dead: false, immortal: true } };
  else if (/^save_game/.test(fn)) {
    const s = r.request().postDataJSON().p_save;
    if (s) zapis = { ...zapis, ...s, fogs: { ...(zapis.fogs ?? {}), ...(s.fogs ?? {}) } };
  } else if (fn === 'settings') j = { external: { google: false } };
  else if (fn === 'weather') j = { cell: 't', at: new Date().toISOString(), h: [] };
  else if (fn === 'server_now') j = new Date().toISOString();
  else if (fn === 'ma_stan') j = { enabled: false };
  else if (/game_settings|game_stwory/.test(fn)) j = {};
  else if (/game_|quizzes|kurier|answers|my_characters/.test(fn)) j = [];
  return r.fulfill({ json: j });
});
await ctx.route((u) => u.pathname.endsWith('/sample.pmtiles'), (r) => {
  const m = /bytes=(\d+)-(\d+)/.exec(r.request().headers().range ?? '');
  const a = +m[1], e = Math.min(+m[2], sample.length - 1);
  return r.fulfill({ status: 206, body: sample.subarray(a, e + 1), headers: { 'Content-Range': `bytes ${a}-${e}/${sample.length}`, 'Accept-Ranges': 'bytes' } });
});
await ctx.route('**/elevation-tiles-prod/**', (r) => r.abort());
await ctx.addInitScript(() => {
  localStorage.setItem('exp-postac', JSON.stringify({ name: 'Jam', code: 'ANGELIKA' }));
  localStorage.setItem('exp-instalacja-proponowana', '1');
  localStorage.setItem('exp-ostrosc', '1');
});
const bledy = [];
async function wejdz() {
  const p = await ctx.newPage();
  await p.addInitScript(() => sessionStorage.setItem('exp-wynajem:ANGELIKA', 'test-rower'));
  p.on('pageerror', (e) => bledy.push(e.message));
  await p.goto(`${base}/?lang=pl&pogoda=czysto&ostrosc=1&world=${base}/sample.pmtiles`);
  await p.getByRole('button', { name: /Kontynuuj|▶ Jam/ }).click({ timeout: 40000 });
  await p.waitForFunction(() => { const s = window.__game?.scene.getScene('game'), l = document.getElementById('loading-map'); return s?.sys.isActive() && s.firstViewReady() && (!l || l.hidden); }, null, { timeout: 150000 });
  await p.waitForTimeout(3000);
  return p;
}
// Scenki i sklepy w pasie wokół linii, we współrzędnych geograficznych.
const tresc = (p) => p.evaluate(() => {
  const s = window.__game.scene.getScene('game'), c = s.city;
  const pas = (x, y) => { const q = c.toLatLon(x, y); return Math.abs(q.lat - 50.05) < 0.004 && Math.abs(q.lon - 19.963) < 0.009; };
  return { id: c.id, miejsca: c.places.filter((m) => pas(m.door.x, m.door.y)).map((m) => m.id).sort() };
});
try {
  const p = await wejdz();
  assert.equal(await p.evaluate(() => window.__game.scene.getScene('game').city.id), 'w:50.1000,20.0000');
  await p.screenshot({ path: `${GDZIE}/${kto}-1-przed.png` });
  const jedzie = await p.evaluate(async () => {
    const s = window.__game.scene.getScene('game'), u = s.parking;
    if (!u) return 'brak roweru';
    s.player.setPosition(u.x, u.y);
    for (let i = 0; i < 40 && s.pojazd !== 'rower'; i++) { if (s.doWsiadania) s.akcjaPojazdu(); await new Promise((q) => setTimeout(q, 250)); }
    return s.pojazd ?? 'nie wsiadł';
  });
  assert.equal(jedzie, 'rower');
  const w = await p.evaluate(async () => {
    const G = () => window.__game.scene.getScene('game'), s0 = G(), widok = s0.mapView, start = s0.city.toLatLon(s0.player.x, s0.player.y);
    const r = { zmiany: 0, pusto: 0, klatki: 0, najdluzsza: 0, mapa: s0.city.id };
    let lat = start.lat, last = performance.now();
    const t0 = last;
    while (lat > 50.0484 && performance.now() - t0 < 60000) {
      await new Promise((q) => requestAnimationFrame(q));
      const t = performance.now(), dt = t - last; last = t;
      const s = G();
      if (s.pojazd !== 'rower') r.bezRoweru = (r.bezRoweru ?? 0) + 1;
      r.klatki++; r.najdluzsza = Math.max(r.najdluzsza, Math.round(dt));
      if (s.mapView !== widok || s.city.id !== r.mapa) r.zmiany++;
      // Dziura = kawałek ziemi w widoku bez żadnego obrazu; przemalowywanie w tle (stary obraz wisi) liczone osobno.
      const v = s.cameras.main.worldView, m = s.mapView;
      let dziura = !s.sys.isActive() || s.travelling;
      for (let x = Math.floor(v.x / 512); x <= Math.floor(v.right / 512); x++) for (let y = Math.floor(v.y / 512); y <= Math.floor(v.bottom / 512); y++) if (!m.chunks.get(`${x},${y}`)?.img.visible) dziura = true;
      if (dziura) { r.pusto += dt; r.czemu ??= `aktywna ${s.sys.isActive()} pauza ${s.scene.isPaused()} podroz ${s.travelling} kawalkow ${m.chunks.size} okno ${document.querySelector('.m-screen')?.id ?? ''} ${s.scene.get('ui').dialogOpen ?? ''} ${r.klatki}`; }
      if (!m.firstViewReady(s.cameras.main)) r.tlo = (r.tlo ?? 0) + dt;
      if (!m.wysokie.firstViewReady(v)) r.wysokie = (r.wysokie ?? 0) + dt;
      if (!(s.ludzieChibi?.gotowe(v) ?? true)) r.ludzie = (r.ludzie ?? 0) + dt;
      lat -= (Math.min(dt, 100) / 1000) * 16.7 / 111230;
      const q = s.city.fromLatLon(lat, start.lon);
      s.player.setPosition(q.x, q.y);
    }
    const s = G();
    r.lat = lat; r.po = s.city.id; r.widac = !!s.player.active;
    return r;
  });
  console.log(kto, 'przez linię:', JSON.stringify(w));
  await p.screenshot({ path: `${GDZIE}/${kto}-2-w-marszu.png` });
  assert(w.lat < 50.0485, 'doszedł za linię');
  assert.equal(w.zmiany, 0, 'mapa i widok bez zmiany');
  assert(!w.bezRoweru, 'rower pod graczem przez całą drogę');
  assert(w.pusto < 250, `obraz bez dziur (${w.pusto} ms)`);
  // Powrót i jeszcze raz (crossBorder co 500 ms) – stoi kilka kroków za linią, jak Evuz na rowerze.
  await p.evaluate(() => { const s = window.__game.scene.getScene('game'), q = s.city.fromLatLon(50.0499, 19.963), f = s.city.freeNear(q.x, q.y); s.player.setPosition(f.x, f.y); window.__v = s.mapView; });
  await p.waitForTimeout(300);
  await p.evaluate(() => window.__game.scene.getScene('game').akcjaPojazdu()); // zsiada, rower stoi za linią
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `${GDZIE}/${kto}-2-za-linia.png` });
  assert(await p.evaluate(() => window.__game.scene.getScene('game').mapView === window.__v));
  const A = await tresc(p);
  assert(await p.evaluate(() => !!window.__game.scene.getScene('game').parking), 'rower zaparkowany za linią');
  const mgla = await p.evaluate(() => {
    const s = window.__game.scene.getScene('game'), out = [];
    for (let lat = 50.0486; lat < 50.0514; lat += 0.0002) { const q = s.city.fromLatLon(lat, 19.963); if (s.explored.hasCell(Math.floor(q.x / 4), Math.floor(q.y / 4))) out.push(+lat.toFixed(4)); }
    s.save(true);
    return out;
  });
  assert(mgla.length >= 12, `mgła odkryta po obu stronach (${mgla.length})`);
  await p.waitForTimeout(1200);
  assert(zapis.fogs?.['w:50.1000,20.0000'] && zapis.fogs?.['w:50.0000,20.0000'], 'mgła obu sektorów w zapisie');
  await p.close({ runBeforeUnload: false });
  // Nowe logowanie za linią.
  const p2 = await wejdz();
  const B = await tresc(p2);
  console.log(kto, 'po zalogowaniu:', B.id, 'miejsc', A.miejsca.length, B.miejsca.length);
  assert.equal(B.id, 'w:50.0000,20.0000', 'logowanie bierze mapę właściciela');
  assert(A.miejsca.length > 5);
  assert(A.miejsca.filter((m) => B.miejsca.includes(m)).length >= A.miejsca.length * 0.95);
  assert(await p2.evaluate(() => { const s = window.__game.scene.getScene('game'), u = s.parking; return !!u && Math.hypot(u.x - s.player.x, u.y - s.player.y) < 40; }), 'rower czeka po ponownym wejściu na mapie sąsiada');
  const mgla2 = await p2.evaluate((lats) => { const s = window.__game.scene.getScene('game'); return lats.filter((lat) => { const q = s.city.fromLatLon(lat, 19.963); return s.explored.hasCell(Math.floor(q.x / 4), Math.floor(q.y / 4)); }).length; }, mgla);
  assert(mgla2 >= mgla.length - 1, `mgła po zalogowaniu ${mgla2}/${mgla.length}`);
  await p2.screenshot({ path: `${GDZIE}/${kto}-3-po-zalogowaniu.png` });
  assert.deepEqual(bledy, []);
  console.log('OK', kto);
} finally { await browser.close(); await server.httpServer.close(); }
