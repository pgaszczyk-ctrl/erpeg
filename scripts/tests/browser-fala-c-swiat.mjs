// Atlas bestiariusza, etap 3c – gdzie żyje fala C na prawdziwej mapie świata (próbka PMTiles): kraby tylko nad morzem
// (woda „ocean”), węże pnączowe i trzcinowi łowcy w ciepłych wilgotnych regionach. PROBKA=singapur|barcelona|szczecin.
// Run: npx vite build && npx vite preview --port 4173 & PROBKA=singapur node scripts/tests/browser-fala-c-swiat.mjs
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
await mkdir('work/bestie', { recursive: true });
const mobile = process.env.TELEFON === '1';
const PROBKA = process.env.PROBKA || 'singapur';
const tag = (PROBKA || 'lublin') + (mobile ? '-tel' : '-pc');
const PORT = process.env.PORT || 4173;
const [LAT, LON] = (process.env.LL || ({ singapur: '1.284,103.858', barcelona: '41.405,2.130', szczecin: '53.43,14.55' }[PROBKA])).split(',').map(Number);

const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE, args: ['--no-sandbox', '--enable-unsafe-swiftshader'], chromiumSandbox: false });
const errors = [];
const context = await browser.newContext({ viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 860 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1, locale: 'pl-PL' });
let pm = null;
if (PROBKA) {
  pm = await readFile(`data/world-sample/${PROBKA}.pmtiles`);
  await context.route((u) => u.pathname.endsWith('/probka.pmtiles'), async (route) => {
    const r = route.request().headers()['range'];
    const m = /bytes=(\d+)-(\d*)/.exec(r || '');
    if (!m) return route.fulfill({ status: 200, body: pm, headers: { 'content-type': 'application/octet-stream', 'access-control-allow-origin': '*' } });
    const a = +m[1], b = m[2] ? Math.min(+m[2], pm.length - 1) : pm.length - 1;
    return route.fulfill({ status: 206, body: pm.subarray(a, b + 1), headers: { 'content-range': `bytes ${a}-${b}/${pm.length}`, 'accept-ranges': 'bytes', 'content-type': 'application/octet-stream', 'access-control-allow-origin': '*' } });
  });
  await context.route((u) => /terrarium|elevation-tiles/.test(u.href), (r) => r.fulfill({ status: 404, body: '' }));
}
await context.route('**/*.supabase.co/**', async (route) => {
  const path = new URL(route.request().url()).pathname;
  let body = null;
  const at = PROBKA ? { m: `w:${LAT.toFixed(4)},${LON.toFixed(4)}`, x: 0, y: 0, s: 1.92 } : null;
  if (path.endsWith('/login')) body = { token: 't', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92, save: { coins: 500, story: { st: 'koniec', walked: 0 }, daily: {}, flagi: { samouczek: 1 }, ...(at ? { at } : {}) }, exp: 4000, dead: false, died_at: null, age: 12, immortal: true } };
  if (path.endsWith('/game_settings') || path.endsWith('/game_stwory')) body = {};
  if (path.endsWith('/game_content') || path.endsWith('/school_quizzes') || path.endsWith('/game_ports') || path.endsWith('/kurier_wiesci')) body = [];
  if (path.endsWith('/server_now')) body = new Date().toISOString();
  if (path.endsWith('/weather')) body = { cell: 'test', at: new Date().toISOString(), h: [] };
  if (path.endsWith('/settings')) body = { external: { google: false } };
  if (path.endsWith('/save_game') || path.endsWith('/heartbeat')) body = true;
  return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
});
const page = await context.newPage();
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|WebGL|GL_|404/.test(m.text()) && errors.push(m.text()));
const g = (fn, arg) => page.evaluate(fn, arg);
try {
  await page.goto(`http://127.0.0.1:${PORT}/?lang=pl&pogoda=czysto&ostrosc=1&live=1&ludzik3d=0&stwory3d=0&mieszkancy3d=0&dzwieki=0${PROBKA ? '&world=' + encodeURIComponent(`http://127.0.0.1:${PORT}/probka.pmtiles`) : ''}#postac=Jam&kod=ANGELIKA`);
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 240000 });
  await page.waitForTimeout(1500);
  const mapa = await g(() => window.__game.scene.getScene('game').city.id);
  console.log('mapa', mapa);
  const wynik = await g(async () => {
    const s = window.__game.scene.getScene('game'), c = s.city, L = s.lowiska;
    const K = L.komorkaPx, cx0 = Math.floor(s.player.x / K), cy0 = Math.floor(s.player.y / K);
    const licz = {}, morze = { tak: 0, nie: 0 }, przyklady = {};
    for (let dx = -4; dx <= 4; dx++) for (let dy = -4; dy <= 4; dy++) {
      const x = (cx0 + dx + 0.5) * K, y = (cy0 + dy + 0.5) * K;
      await c.ensure(x, y, K * 0.9);
      L.zaplanuj(cx0 + dx, cy0 + dy);
    }
    for (const p of L.pakiety) {
      if (!p.spots) L.makeSpots(p);
      const m = c.seaNear(p.x, p.y, 60 * 1.92); morze[m ? 'tak' : 'nie']++;
      for (const q of p.spots ?? []) { licz[q.kind] = (licz[q.kind] ?? 0) + 1; if (!przyklady[q.kind]) przyklady[q.kind] = c.toLatLon(q.x, q.y); }
    }
    return { pakietow: L.pakiety.length, morskichObszarow: c.morze.size, morze, licz, przyklady };
  });
  console.log(PROBKA, JSON.stringify(wynik));
  // Próba na brzegu: sztuczne grupy przy wodzie „ocean” (jeśli mapa ją zna) – kraby albo (w tropikach) trzcinowi łowcy.
  const brzeg = await g(() => {
    const s = window.__game.scene.getScene('game'), c = s.city, L = s.lowiska;
    let pt = null;
    for (const a of c.areas ?? []) if (c.morze.has(a.id)) {
      const r = a.rings[0];
      for (let i = 0; i + 1 < r.length && !pt; i += 2) for (const [dx, dy] of [[0, -40], [0, 40], [-40, 0], [40, 0]]) { const x = r[i] + dx, y = r[i + 1] + dy; if (!pt && !c.areaKindsAt(x, y).includes('water') && c.seaNear(x, y, 60 * 1.92)) pt = { x, y }; }
      if (pt) break;
    }
    if (!pt) return null;
    const licz = {};
    for (let i = 0; i < 12; i++) {
      const p = { id: 'test:brzeg:' + i, x: pt.x, y: pt.y, r: 40 * 1.92, warstwa: 'obrzeze', gen: 0, spots: null, alive: new Set(), members: new Map(), clearedAtS: null };
      L.makeSpots(p);
      for (const q of p.spots) licz[q.kind] = (licz[q.kind] ?? 0) + 1;
      for (const o of p.deko ?? []) o.destroy();
    }
    return { ll: c.toLatLon(pt.x, pt.y), biom: L.biom(pt), licz };
  });
  console.log('brzeg', JSON.stringify(brzeg));
  if (PROBKA === 'singapur') assert(brzeg && (brzeg.licz.krab_brzegowy ?? 0) > 0, 'przy morzu kraby');
  if (brzeg) {
    await g(ll => { const s = window.__game.scene.getScene('game'); const p = s.city.fromLatLon(ll.lat, ll.lon);
      for (const e of [...s.enemies]) e.destroy(); s.enemies = [];
      s.player.setPosition(p.x, p.y + 40); s.noHurtUntil = Infinity; s.protectUntil = Infinity; s.cameras.main.setZoom(5);
      for (const [k, dx, dy] of [['krab_brzegowy', -14, 0], ['krab_brzegowy', 4, -6], ['trzcinowy_lowca', 18, 4]]) { const e = s.spawnEnemy(p.x + dx, p.y + dy, undefined, k); e.peaceful = true; e.temp = true; } }, brzeg.ll);
    await page.waitForFunction(() => window.__game.scene.getScene('game').enemies.filter(e => String(e.texture.key).startsWith('chibi')).length >= 3, null, { timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `work/bestie/${tag}-falac-brzeg.png` });
  }
  if (brzeg?.biom.cieple && brzeg.biom.woda) assert((brzeg.licz.trzcinowy_lowca ?? 0) > 0, 'ciepły brzeg: trzcinowy łowca');
  const L = wynik.licz;
  if (PROBKA === 'singapur') assert(wynik.morskichObszarow > 0, 'mapa zna morze');
  if (wynik.morze.tak) assert((L.krab_brzegowy ?? 0) > 0, 'nad morzem są kraby');
  if (PROBKA !== 'singapur') assert(!L.waz_pnaczowy && !L.trzcinowy_lowca, 'w chłodniejszym regionie bez węży i łowców');
  // Zrzut: bohater przy pierwszym krabie albo wężu.
  const cel = wynik.przyklady.krab_brzegowy ?? wynik.przyklady.waz_pnaczowy ?? wynik.przyklady.trzcinowy_lowca;
  if (cel) {
    await g(cel => { const s = window.__game.scene.getScene('game'); const p = s.city.fromLatLon(cel.lat, cel.lon); s.player.setPosition(p.x, p.y + 30); s.noHurtUntil = Infinity; s.protectUntil = Infinity; }, cel);
    await page.waitForTimeout(9000);
    await page.screenshot({ path: `work/bestie/${tag}-falac-swiat.png` });
  }
  assert.ok(errors.length === 0, errors.join('\n'));
  console.log('OK', tag);
} finally {
  await browser.close();
}
