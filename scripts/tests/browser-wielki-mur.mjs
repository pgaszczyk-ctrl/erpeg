// Wielki Mur na mapie gry: stoi na prawdziwej linii z OSM, cały da się przejść górą przez wieże i wejść schodami, a ściany nie wpuszczają.
// (VITE_TEST=1 npx vite build && npx vite preview --port 4173 &) node scripts/tests/browser-wielki-mur.mjs  (TELEFON=1). Zrzuty work/cuda-teren/mur-*.png.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const M = JSON.parse(readFileSync('src/content/cudaWTerenie.json')), port = process.env.PORT ?? 4173, mobile = process.env.TELEFON === '1', kaw = process.env.KAWALEK ?? 'wielkimur6';
mkdirSync('work/cuda-teren', { recursive: true });
const [lat, lon] = M.wielkimur.ll, L = M[kaw].linia, i0 = Math.floor(L.length / 4) * 2, zdobyty = process.env.PIERWSZY ? {} : { 'cud:wielkimur': 20800 };
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const context = await browser.newContext({ viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 800 }, isMobile: mobile, hasTouch: mobile, locale: 'pl-PL' }), errors = [];
const save = { wersjaExp: 2, coins: 10, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1, ...zdobyty }, stats: { m: 5000 }, at: { m: `w:${lat.toFixed(4)},${lon.toFixed(4)}`, x: L[i0], y: L[i0 + 1], s: 1.92 } };
await context.route('**/*.supabase.co/**', (route) => {
  const path = new URL(route.request().url()).pathname; let body = null;
  if (path.endsWith('/login')) body = { token: 't', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92, save, exp: 200, dead: false, died_at: null, age: 12, trudnosc_wybrana: true, konto: true } };
  if (path.endsWith('/game_settings')) body = {};
  if (path.endsWith('/game_content') || path.endsWith('/school_quizzes') || path.endsWith('/game_ports') || /kurier_wiesci|my_characters/.test(path)) body = [];
  if (path.endsWith('/server_now')) body = new Date().toISOString();
  if (path.endsWith('/weather')) body = { cell: 'test', at: new Date().toISOString(), h: [] };
  if (/save_game(_v2)?$/.test(path) || path.endsWith('/heartbeat')) body = true;
  return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
});
await context.route(/r2\.dev\/|elevation-tiles-prod/, async (route) => {
  const range = route.request().headers().range;
  for (let i = 0; i < 5; i++) {
    const r = await fetch(route.request().url(), range ? { headers: { Range: range } } : {}).catch(() => null);
    if (r?.ok) return route.fulfill({ status: r.status, body: Buffer.from(await r.arrayBuffer()), headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': r.headers.get('content-type') ?? 'application/octet-stream', ...(r.headers.get('content-range') ? { 'Content-Range': r.headers.get('content-range'), 'Access-Control-Expose-Headers': 'Content-Range' } : {}) } });
    await new Promise((ok) => setTimeout(ok, 500 * 2 ** i));
  }
  return route.abort();
});
await context.addInitScript(() => { for (const k of ['exp-postac', 'exp-postac-test']) localStorage.setItem(k, JSON.stringify({ name: 'Jam', code: 'ANGELIKA' })); localStorage.setItem('exp-instalacja-proponowana', '1'); localStorage.setItem('exp-wyglad-pokazany:Jam', '1'); localStorage.setItem('exp-kod-pokazany:Jam', '1'); });
const page = await context.newPage(); page.on('pageerror', (e) => errors.push(e.message)); page.on('dialog', (d) => d.accept());
await page.goto(`http://127.0.0.1:${port}/?lang=pl&pogoda=czysto&ostrosc=1&wysokoscSlonca=50${process.env.PORA ? `&pora=${process.env.PORA}` : ''}`);
await page.getByRole('button', { name: /▶ Jam/ }).first().click();
await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 90000 });
await page.waitForFunction((i) => window.__cudaWTerenie?.stan().some((s) => s.id === i && s.gotowy), kaw, { timeout: 60000 });
const zrzut = (n) => page.screenshot({ path: `work/cuda-teren/mur-${n}${mobile ? '-tel' : ''}.png` });
// Kto zapisał grę na murze, budzi się na murze.
const [bx, by] = await page.evaluate(() => { const g = window.__game.scene.getScene('game'), s = window.__cudaWTerenie.stan()[0]; return [g.player.x - s.x, g.player.y - s.y]; }); console.log('start', L[i0], L[i0 + 1], '→', Math.round(bx), Math.round(by)); assert(Math.hypot(bx - L[i0], by - L[i0 + 1]) < 14, 'bohater budzi się poza murem');
if (process.env.PIERWSZY) { for (let i = 0; i < 4; i++) { await page.waitForTimeout(2500); await zrzut(`dojscie-${i}`); } await page.waitForSelector('#widok-cudu, .widok-cudu, canvas.widok', { timeout: 20000 }).catch(() => {}); await page.waitForTimeout(6000); await zrzut('dojscie-widok'); await browser.close(); process.exit(errors.length ? 1 : 0); }
await page.waitForTimeout(3500); await zrzut('stoi');
// Każdy wczytany kawałek: chodnik wolny na całej długości, schody też, ściana nie wpuszcza.
const w = await page.evaluate(() => {
  const g = window.__game.scene.getScene('game'), c = g.city, wyn = [];
  for (const s of c.siedliska) if (s.id.startsWith('cud:wielkimur')) for (const [n, k] of s.kladki.entries()) {
    let zle = 0, ile = 0; const gdzie = [];
    for (let i = 1; i + 3 < k.length; i += 2) { const d = Math.hypot(k[i + 2] - k[i], k[i + 3] - k[i + 1]); for (let t = 0; t < d; t += 2) { const x = k[i] + (k[i + 2] - k[i]) * t / d, y = k[i + 1] + (k[i + 3] - k[i + 1]) * t / d; ile++; if (!c.heroFree(x, y, 2, 1.5)) { zle++; if (gdzie.length < 3) gdzie.push([Math.round(x - s.x), Math.round(y - s.y)]); } } }
    wyn.push({ id: s.id.split(':')[1], co: n ? 'schody' : 'chodnik', ile, zle, gdzie });
  }
  return wyn;
});
for (const q of w) console.log(JSON.stringify(q));
const staw = (x, y) => page.evaluate(([x, y]) => { const g = window.__game.scene.getScene('game'), s = window.__cudaWTerenie.stan()[0]; g.player.x = s.x + x; g.player.y = s.y + y; g.cameras.main.centerOn(g.player.x, g.player.y); }, [x, y]);
if (process.env.POD) for (const [n, q] of process.env.POD.split(';').entries()) { await staw(...q.split(',').map(Number)); await page.waitForTimeout(5000); await zrzut(`pod-${n}`); }
if (process.env.KTO) console.log(await page.evaluate(() => { const g = window.__game.scene.getScene('game'), c = g.cameras.main; return JSON.stringify(g.children.list.filter((o) => o.visible && o.texture && Math.abs(o.x - g.player.x) < 190 && Math.abs(o.y - g.player.y) < 150 && !/^(drz|cud|map|pod|cien)/.test(o.texture.key)).map((o) => [o.texture.key, Math.round(o.x - g.player.x), Math.round(o.y - g.player.y)])); }));
await page.evaluate(() => { const g = window.__game.scene.getScene('game'), L = window.__cudaWTerenie.stan(), c = g.cameras.main; g.scene.pause(); c.stopFollow(); c.removeBounds?.(); const k = L.map((s) => s.kadr), x0 = Math.min(...k.map((q) => q[0])), y0 = Math.min(...k.map((q) => q[1])), x1 = Math.max(...k.map((q) => q[0] + q[2])), y1 = Math.max(...k.map((q) => q[1] + q[3])); c.setZoom(Math.min(c.width / (x1 - x0), c.height / (y1 - y0))); c.centerOn((x0 + x1) / 2, (y0 + y1) / 2); for (const o of g.children.list) if (o.texture?.key?.startsWith('cud-teren')) o.setVisible(true); g.fogView?.setVisible?.(false); });
await page.waitForTimeout(500); await zrzut('caly');
await browser.close();
assert(w.length > 2); assert.deepEqual(w.filter((q) => q.zle), [], 'mur ma dziury w przejściu'); assert.deepEqual(errors, []); console.log('OK');
