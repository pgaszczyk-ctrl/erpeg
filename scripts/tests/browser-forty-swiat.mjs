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
  vermont: ['44.2761,-72.5924', 'bale'], zakopane: ['49.3109,20.0348', 'kamien'],
};
const [LAT, LON] = (process.env.LL || FORTY[PROBKA][0]).split(',').map(Number);
const MUR = process.env.MUR || FORTY[PROBKA]?.[1];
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
  await page.goto(`http://127.0.0.1:${PORT}/?lang=pl&pogoda=czysto&ostrosc=1&live=1&ludzik3d=0&stwory3d=0&mieszkancy3d=0&dzwieki=0&scenki=0&slonce=0&world=${encodeURIComponent(`http://127.0.0.1:${PORT}/probka.pmtiles`)}#postac=Jam&kod=ANGELIKA`);
  await czekaj(() => { const s = window.__game?.scene.getScene('game'); return s?.player && s.scene.isActive() && !s.travelling && document.getElementById('loading-map')?.hidden !== false; }, null, 240000);
  await game(() => { const s = window.__game.scene.getScene('game'); s.noHurtUntil = Infinity; s.protectUntil = Infinity; window.__session.immortal = true; });
  console.log('mapa', await game(() => window.__game.scene.getScene('game').city.id));
  await game(([lat, lon]) => { const s = window.__game.scene.getScene('game'), p = s.city.fromLatLon(lat, lon); s.player.setPosition(p.x, p.y); s.cameras.main.centerOn(p.x, p.y); }, [LAT, LON]);
  // Fort w próbce, blisko LL (gra liczy kratki od środka swojej mapy, więc forty bywają gdzie indziej niż w teście Node).
  await czekaj(([lat, lon]) => { const s = window.__game.scene.getScene('game'), p = s.city.fromLatLon(lat, lon); return (s.forty?.lista ?? []).some((f) => Math.hypot(f.x - p.x, f.y - p.y) < 2500 * 1.92); }, [LAT, LON], 120000)
    .catch(async (e) => { console.log('forty', JSON.stringify(await game(() => { const s = window.__game.scene.getScene('game'); return s.forty?.lista.map((f) => { const l = s.city.toLatLon(f.x, f.y); return [f.id, l.lat.toFixed(4), l.lon.toFixed(4)]; }); }))); throw e; });
  const info = await game(([lat, lon]) => {
    const s = window.__game.scene.getScene('game'), p = s.city.fromLatLon(lat, lon);
    const f = s.forty.lista.slice().sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    window.__fort = f;
    let zablok = 0, n = 0;
    for (let i = 0; i < f.obrys.length; i += 6) { n++; if (s.city.isBlocked(f.obrys[i], f.obrys[i + 1])) zablok++; }
    const ll = s.city.toLatLon(f.x, f.y);
    return { id: f.id, ll: `${ll.lat.toFixed(4)},${ll.lon.toFixed(4)}`, odLL: Math.round(Math.hypot(f.x - p.x, f.y - p.y) / 1.92), zaloga: f.fort.zaloga, mur: f.fort.mur, bramy: f.bramy.length, zablok, n, siedlisko: s.city.siedliska.includes(f), schody: !!f.fort.schody };
  }, [LAT, LON]);
  console.log('fort', JSON.stringify(info));
  assert.ok(info.siedlisko, 'fort w rejestrze siedlisk');
  if (MUR) assert.equal(info.mur, MUR, 'mur obszaru');
  assert.ok(info.zablok / info.n > 0.6, `mur blokuje (${info.zablok}/${info.n})`);
  // Przed bramą z zewnątrz.
  await game((phone) => { const s = window.__game.scene.getScene('game'), b = window.__fort.bramy[0]; const w = s.city.reachableNear(b.x + b.nx * 30, b.y + b.ny * 30); s.player.setPosition(w.x, w.y); s.cameras.main.setZoom(phone ? 3 : 4); s.fogView.setVisible(false); }, phone);
  await page.waitForTimeout(9000);
  await shot('brama');
  // Cały fort z góry.
  await game((phone) => { const s = window.__game.scene.getScene('game'), f = window.__fort; s.cameras.main.stopFollow(); s.cameras.main.setZoom(phone ? 1.5 : 2); s.cameras.main.centerOn(f.x, f.y); s.city.ensure(f.x, f.y, 400); }, phone);
  await page.waitForTimeout(8000);
  await shot('calosc');
  await game(() => { const s = window.__game.scene.getScene('game'); s.cameras.main.startFollow(s.player, true, 0.15, 0.15); });
  // Poziom „na murze”: balustrada w kolorach muru.
  if (info.schody) {
    await game(() => { const s = window.__game.scene.getScene('game'), q = window.__fort.fort.schody; const w = s.city.reachableNear(q.x, q.y + 6); s.player.setPosition(w.x, w.y); s.inCombat = () => false; const d = s.dialog.bind(s); s.dialog = (req) => { s.dialog = d; setTimeout(() => req.onChoose(0), 50); }; void s.wejdzNaMur(window.__fort); });
    await czekaj(() => { const s = window.__game.scene.getScene('game'); return s?.city.loch?.mur && s.scene.isActive() && s.loch; }, null, 120000);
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
