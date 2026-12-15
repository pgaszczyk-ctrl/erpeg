// Forty na mapie świata w grze (próbka PMTiles): fort przy LL powstaje, ma mur swojego obszaru (content/forty.ts
// stylMuru – Kerala lateryt, Rwanda glina, Yangshuo bambus, Vermont bale, Zakopane kamień), mur blokuje, bramę widać, poziom „na murze” ma
// balustradę w kolorach muru. Zrzuty: work/forty/swiat-<próbka>-<pc|tel>-{brama,calosc,mur}.png
// Uruchom: VITE_TEST=1 npx vite build --outDir dist-test && PROBKA=kerala node scripts/tests/browser-forty-swiat.mjs   (TELEFON=1)
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { preview } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const phone = process.env.TELEFON === '1';
const PROBKA = process.env.PROBKA || 'kerala';
const tag = `swiat-${PROBKA}-${phone ? 'tel' : 'pc'}`;
// Środki fortów z `node scripts/tests/forty-swiat.mjs` i oczekiwany mur.
const FORTY = {
  kerala: ['10.5476,76.1220', 'laterit'], rwanda: ['-1.5302,29.5901', 'glina'], yangshuo: ['24.7608,110.4452', 'bambus'],
  vermont: ['44.2761,-72.5924', 'bale'], gaucha: ['-29.3578,-50.9324', 'palmy'], zakopane: ['49.3109,20.0348', 'kamien'],
};
const [LAT, LON] = (process.env.LL || FORTY[PROBKA][0]).split(',').map(Number);
const MUR = process.env.MUR || FORTY[PROBKA]?.[1];
// Próbki za małe na zwykły fort (otoczenie 2 km wychodzi poza próbkę): testowy pilot `?fortPilot` w punkcie LL.
const PILOT = process.env.PILOT ? process.env.PILOT === '1' : PROBKA === 'gaucha';
const PORT = 4190;
const plik = [`data/world-sample/wsie/${PROBKA}.pmtiles`, `data/world-sample/${PROBKA}.pmtiles`].find(existsSync);
const pm = await readFile(plik);
const server = await preview({ build: { outDir: process.env.PREVIEW_OUTDIR || 'dist-test' }, preview: { host: '127.0.0.1', port: PORT, strictPort: true } });
const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE, args: ['--no-sandbox', '--enable-unsafe-swiftshader'], chromiumSandbox: false });
await mkdir('work/forty', { recursive: true });
const context = await browser.newContext({ viewport: phone ? { width: 844, height: 390 } : { width: 1280, height: 800 }, isMobile: phone, hasTouch: phone, locale: 'pl-PL' });
await context.route((u) => u.pathname.endsWith('/probka.pmtiles'), async (route) => {
  const m = /bytes=(\d+)-(\d*)/.exec(route.request().headers()['range'] || '');
  if (!m) return route.fulfill({ status: 200, body: pm, headers: { 'content-type': 'application/octet-stream', 'access-control-allow-origin': '*' } });
  const a = +m[1], b = m[2] ? Math.min(+m[2], pm.length - 1) : pm.length - 1;
  return route.fulfill({ status: 206, body: pm.subarray(a, b + 1), headers: { 'content-range': `bytes ${a}-${b}/${pm.length}`, 'accept-ranges': 'bytes', 'content-type': 'application/octet-stream', 'access-control-allow-origin': '*' } });
});
await context.route((u) => /terrarium|elevation-tiles/.test(u.href), (r) => r.fulfill({ status: 404, body: '' }));
await context.route('**/*.supabase.co/**', (r) => {
  const name = new URL(r.request().url()).pathname.split('/').pop(); let body = null;
  const at = { m: `w:${LAT.toFixed(4)},${LON.toFixed(4)}`, x: 0, y: 0, s: 1.92 };
  if (name === 'login') body = { token: 'fixture', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92,
    exp: 2500, dead: false, age: 12, konto: true, immortal: true, save: { coins: 0, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 }, equip: { bron: 'rycerski' }, at } } };
  if (['heartbeat', 'logout', 'log_error', 'save_game'].includes(name)) body = true;
  if (['game_content', 'school_quizzes', 'game_ports', 'kurier_wiesci', 'my_characters', 'game_stwory'].includes(name)) body = [];
  if (name === 'weather') body = { cell: 'test', at: new Date().toISOString(), h: [] };
  if (name === 'game_settings') body = {}; if (name === 'server_now') body = new Date().toISOString(); return r.fulfill({ json: body });
});
// Dzień w miejscu próbki (słońce liczone z prawdziwego zegara): zegar strony przesunięty tak, by tam było południe.
const przesuniecie = (() => { const n = new Date(), lok = n.getUTCHours() + n.getUTCMinutes() / 60 + LON / 15; return (((12 - lok) % 24) + 24) % 24 * 3600e3; })();
await context.addInitScript((d) => {
  const D = Date;
  class P extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + d); } static now() { return D.now() + d; } }
  globalThis.Date = P;
}, przesuniecie);
const page = await context.newPage(), errors = [];
page.on('pageerror', (e) => { errors.push(e.message); console.error(e.stack); });
const game = (fn, arg) => page.evaluate(fn, arg);
const czekaj = (fn, arg, ms = 20000) => page.waitForFunction(fn, arg, { timeout: ms });
const shot = (n) => page.screenshot({ path: `work/forty/${tag}-${n}.png` });
try {
  await page.goto(`http://127.0.0.1:${PORT}/?lang=pl&pogoda=czysto&ostrosc=1&live=1&ludzik3d=0&stwory3d=0&mieszkancy3d=0&dzwieki=0&scenki=0&slonce=0${PILOT ? `&fortPilot=${LAT},${LON}` : ''}&world=${encodeURIComponent(`http://127.0.0.1:${PORT}/probka.pmtiles`)}#postac=Jam&kod=ANGELIKA`);
  await czekaj(() => { const s = window.__game?.scene.getScene('game'); return s?.player && s.scene.isActive() && !s.travelling && document.getElementById('loading-map')?.hidden !== false; }, null, 240000);
  await game(() => { const s = window.__game.scene.getScene('game'); s.noHurtUntil = Infinity; s.protectUntil = Infinity; window.__session.immortal = true; });
  console.log('mapa', await game(() => window.__game.scene.getScene('game').city.id));
  await game(([lat, lon]) => { const s = window.__game.scene.getScene('game'), p = s.city.fromLatLon(lat, lon); s.player.setPosition(p.x, p.y); s.cameras.main.centerOn(p.x, p.y); }, [LAT, LON]);
  // Fort w próbce, blisko LL (gra liczy kratki od środka swojej mapy, więc forty bywają gdzie indziej niż w teście Node).
  await czekaj(([lat, lon, pilot]) => { const s = window.__game.scene.getScene('game'), p = s.city.fromLatLon(lat, lon); return (s.forty?.lista ?? []).some((f) => (!pilot || f.id.includes(':pilot-')) && Math.hypot(f.x - p.x, f.y - p.y) < 2500 * 1.92); }, [LAT, LON, PILOT], 180000)
    .catch(async (e) => { console.log('forty', JSON.stringify(await game(() => { const s = window.__game.scene.getScene('game'); return s.forty?.lista.map((f) => { const l = s.city.toLatLon(f.x, f.y); return [f.id, l.lat.toFixed(4), l.lon.toFixed(4)]; }); }))); throw e; });
  const info = await game(([lat, lon, pilot]) => {
    const s = window.__game.scene.getScene('game'), p = s.city.fromLatLon(lat, lon);
    const f = s.forty.lista.filter((q) => !pilot || q.id.includes(':pilot-')).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    window.__fort = f;
    let zablok = 0, n = 0;
    for (let i = 0; i < f.obrys.length; i += 6) { n++; if (s.city.isBlocked(f.obrys[i], f.obrys[i + 1])) zablok++; }
    const ll = s.city.toLatLon(f.x, f.y);
    return { id: f.id, ll: `${ll.lat.toFixed(4)},${ll.lon.toFixed(4)}`, odLL: Math.round(Math.hypot(f.x - p.x, f.y - p.y) / 1.92), zaloga: f.fort.zaloga, mur: f.fort.mur, bramy: f.bramy.length, zablok, n, siedlisko: s.city.siedliska.includes(f), schody: !!f.fort.schody };
  }, [LAT, LON, PILOT]);
  console.log('fort', JSON.stringify(info));
  assert.ok(info.siedlisko, 'fort w rejestrze siedlisk');
  if (MUR) assert.equal(info.mur, MUR, 'mur obszaru');
  assert.ok(info.zablok / info.n > 0.6, `mur blokuje (${info.zablok}/${info.n})`);
  // Przed bramą z zewnątrz.
  await game((phone) => { const s = window.__game.scene.getScene('game'), b = window.__fort.bramy[0]; const w = s.city.reachableNear(b.x + b.nx * 30, b.y + b.ny * 30); s.player.setPosition(w.x, w.y); s.cameras.main.setZoom(phone ? 3 : 4); s.fogView.setVisible(false); }, phone);
  await page.waitForTimeout(9000);
  await shot('brama');
  // Parowi Rabusie (Ameryka Pn.): plansza modeli, drezyna z bliska, dynamit z płomieniami.
  const POKAZ = {
    rabusie: { rodzaje: ['rabus_zabijaka', 'rabus_rewolwerowiec', 'rabus_dynamitard', 'rabus_herszt'], skarb: 'fort-drezyna0', zrzut: 'drezyna' },
    kajmany: { rodzaje: ['kajman_straznik', 'kajman_harpunnik', 'kajman_mulowy', 'kajman_stary'], skarb: 'fort-szopa', zrzut: 'szopa' },
  }[info.zaloga];
  if (POKAZ) {
    const rodzaje = POKAZ.rodzaje;
    for (let i = 0; i < 60; i++) { if (await game((r) => r.every((k) => window.__game.scene.getScene('game').obrazStwora(k)), rodzaje)) break; await page.waitForTimeout(500); }
    await game((r) => {
      const s = window.__game.scene.getScene('game'), d = document.createElement('div');
      d.id = 'plansza'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#d8c8a0;display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:center;gap:28px;padding:30px;font:13px sans-serif';
      for (const k of r) { const u = s.obrazStwora(k); const f = document.createElement('figure'); f.style.cssText = 'margin:0;text-align:center';
        const im = new Image(); im.src = u; im.onload = () => { im.style.width = im.naturalWidth * 3 + 'px'; }; im.style.imageRendering = 'pixelated';
        f.append(im, Object.assign(document.createElement('figcaption'), { textContent: k })); d.append(f); }
      document.body.append(d);
    }, rodzaje);
    await page.waitForTimeout(600);
    await shot(info.zaloga);
    await game(() => document.getElementById('plansza').remove());
    // Drezyna parowa przed największym domem (pracuje: dźwignia się kołysze, z komina dym).
    await game((phone) => { const s = window.__game.scene.getScene('game'), m = window.__fort.fort.maszyna; s.cameras.main.stopFollow(); s.cameras.main.setZoom(phone ? 4 : 6); s.cameras.main.centerOn(m.x, m.y - 8); s.city.ensure(m.x, m.y, 200); }, phone);
    await czekaj((k) => window.__game.scene.getScene('game').textures.exists(k), POKAZ.skarb, 30000);
    await page.waitForTimeout(5000);
    await shot(POKAZ.zrzut);
  }
  if (info.zaloga === 'rabusie') {
    // Dynamitard bez fortu obok (wrogi): zapowiedź na nim, laska leci, wybuch zostawia płomienie.
    await game(() => {
      const s = window.__game.scene.getScene('game'), b = window.__fort.bramy[0];
      const w = s.city.reachableNear(b.x + b.nx * 90, b.y + b.ny * 90); s.player.setPosition(w.x, w.y); s.cameras.main.startFollow(s.player, true, 0.15, 0.15); s.cameras.main.setZoom(4);
      const t = s.toast.bind(s); window.__toasty = window.__toasty ?? []; s.toast = (x, ms) => { window.__toasty.push(x); t(x, ms); };
      const e = s.spawnEnemy(w.x + 18, w.y, undefined, 'rabus_dynamitard'); e.temp = true; e.lowiskoHome = { x: w.x + 18, y: w.y, r: 200 }; e.lastProvokedAt = s.time.now; window.__x = e;
    });
    await czekaj(() => { const ai = window.__game.scene.getScene('game').wilki.get(window.__x); return ai?.stan === 'zapowiedz' && ai.atak === 'rzut'; }, null, 40000);
    await page.waitForTimeout(400);
    await shot('dynamit-zapowiedz');
    await czekaj(() => (window.__game.scene.getScene('game').wilki.get(window.__x)?.strefy ?? []).some((z) => z.ogien), null, 20000);
    await game(() => { const s = window.__game.scene.getScene('game'), z = s.wilki.get(window.__x).strefy.find((q) => q.ogien); s.player.setPosition(z.x + z.r * 0.75, z.y + 1); s.cameras.main.setZoom(6); });
    await czekaj(() => window.__toasty.some((t) => /dynamicie/.test(t)), null, 8000);
    await page.waitForTimeout(300);
    await shot('dynamit-ogien');
    await game(() => { const s = window.__game.scene.getScene('game'); s.wilki.get(window.__x)?.destroy(); s.wilki.delete(window.__x); window.__x.destroy(); s.enemies = s.enemies.filter((e) => e.active); });
    console.log('Rabusie: plansza, drezyna, dynamit OK');
  }
  if (info.zaloga === 'kajmany') {
    // Mułowy kajman: nurkuje (bąble), wynurza się pod bohaterem i zostawia muł.
    await game(() => {
      const s = window.__game.scene.getScene('game'), b = window.__fort.bramy[0];
      const w = s.city.reachableNear(b.x + b.nx * 90, b.y + b.ny * 90); s.player.setPosition(w.x, w.y); s.cameras.main.startFollow(s.player, true, 0.15, 0.15); s.cameras.main.setZoom(5);
      const e = s.spawnEnemy(w.x + 20, w.y, undefined, 'kajman_mulowy'); e.temp = true; e.lowiskoHome = { x: w.x + 20, y: w.y, r: 200 }; e.lastProvokedAt = s.time.now; window.__x = e;
    });
    // Stany AI zbierane co 40 ms (gra headless chodzi wolno, pojedynczy odczyt mógłby przeoczyć nurkowanie).
    await game(() => { window.__stany = new Set(); window.__stanyT = setInterval(() => { const ai = window.__game.scene.getScene('game').wilki.get(window.__x); if (ai) window.__stany.add(ai.stan); }, 40); });
    await czekaj(() => window.__stany.has('podziemia'), null, 60000)
      .catch(async (e) => { console.log('stany', JSON.stringify(await game(() => [...window.__stany]))); throw e; });
    await page.waitForTimeout(500);
    await shot('mul-pod-ziemia');
    await czekaj(() => (window.__game.scene.getScene('game').wilki.get(window.__x)?.strefy ?? []).some((z) => z.typ === 'kaluza'), null, 20000);
    await page.waitForTimeout(300);
    await shot('mul');
    await game(() => clearInterval(window.__stanyT));
    await game(() => { const s = window.__game.scene.getScene('game'); s.wilki.get(window.__x)?.destroy(); s.wilki.delete(window.__x); window.__x.destroy(); s.enemies = s.enemies.filter((e) => e.active); });
    console.log('Kajmany: plansza, szopa, mułowy kajman OK');
  }
  // Cały fort z góry.
  await game((phone) => { const s = window.__game.scene.getScene('game'), f = window.__fort; s.cameras.main.stopFollow(); s.cameras.main.setZoom(phone ? 1.5 : 2); s.cameras.main.centerOn(f.x, f.y); s.city.ensure(f.x, f.y, 400); }, phone);
  await page.waitForTimeout(8000);
  await shot('calosc');
  await game(() => { const s = window.__game.scene.getScene('game'); s.cameras.main.startFollow(s.player, true, 0.15, 0.15); });
  // Poziom „na murze”: balustrada w kolorach muru.
  if (info.schody) {
    await game(() => { const s = window.__game.scene.getScene('game'), q = window.__fort.fort.schody; const w = s.city.reachableNear(q.x, q.y + 6); s.player.setPosition(w.x, w.y); s.inCombat = () => false; const d = s.dialog.bind(s); s.dialog = (req) => { s.dialog = d; setTimeout(() => req.onChoose(0), 50); }; void s.wejdzNaMur(window.__fort); });
    await czekaj(() => { const s = window.__game.scene.getScene('game'); return s?.city.loch?.mur && s.scene.isActive() && s.loch; }, null, 120000);
    const naMurze = await game(() => { const s = window.__game.scene.getScene('game'); return { id: s.city.id, kinds: [...new Set(s.enemies.map((e) => e.kindId))] }; });
    console.log('na murze', JSON.stringify(naMurze));
    if (info.zaloga === 'rabusie') { assert.match(naMurze.id, /:h3r/, 'mur rabusiów – frakcja rabusie'); assert.ok(naMurze.kinds.every((k) => k.startsWith('rabus_')), 'na murze tylko rabusie'); }
    if (info.zaloga === 'kajmany') { assert.match(naMurze.id, /:h3a/, 'mur kajmanów – frakcja kajmany'); assert.ok(naMurze.kinds.every((k) => k.startsWith('kajman_')), 'na murze tylko kajmany'); }
    await game(() => { const s = window.__game.scene.getScene('game'); for (const e of [...s.enemies]) e.destroy(); s.enemies = []; s.fogView?.setVisible?.(false); });
    await page.waitForTimeout(2500);
    await shot('mur');
  }
  assert.deepEqual(errors, [], 'bez błędów strony');
  console.log('OK', tag);
} finally {
  await browser.close();
  await server.close?.();
  server.httpServer?.close();
}
