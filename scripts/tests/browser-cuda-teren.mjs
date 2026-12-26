// Duże cuda w świecie gry (scenes/CudaWTerenie.ts) na prawdziwej mapie: node scripts/tests/browser-cuda-teren.mjs eiffel piramidy …
// (VITE_TEST=1 npx vite build && npx vite preview --port 4173 &; TELEFON=1). Zrzuty work/cuda-teren/<id>.png.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const M = JSON.parse(readFileSync('src/content/cudaWTerenie.json')), port = process.env.PORT ?? 4173, mobile = process.env.TELEFON === '1';
mkdirSync('work/cuda-teren', { recursive: true });
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const jeden = async (id) => {
  const [lat, lon] = M[id].ll, poludnie = Math.round(M[id].r[3] + 16), context = await browser.newContext({ viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 800 }, isMobile: mobile, hasTouch: mobile, locale: 'pl-PL' }), errors = [];
  // Mapa zaczyna się w punkcie, więc bohater staje kilkanaście metrów na południe od podstawy.
  const save = { wersjaExp: 2, coins: 10, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1, ...Object.fromEntries(Object.keys(M).map((k) => [`cud:${k}`, 20800])) }, stats: { m: 5000 }, at: { m: `w:${lat.toFixed(4)},${lon.toFixed(4)}`, x: Math.round((M[id].r[0] + M[id].r[2]) / 2), y: poludnie, s: 1.92 } };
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
  await page.goto(`http://127.0.0.1:${port}/?lang=pl&pogoda=czysto&ostrosc=1&wysokoscSlonca=50`);
  await page.getByRole('button', { name: /▶ Jam/ }).first().click();
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 90000 });
  await page.waitForFunction((i) => window.__cudaWTerenie?.stan().some((s) => s.id === i && s.gotowy), id, { timeout: 60000 });
  const w = await page.evaluate((i) => { const g = window.__game.scene.getScene('game'), s = window.__cudaWTerenie.stan().find((q) => q.id === i);
    const q = g.city.siedliska.find((k) => k.id.startsWith(`cud:${i}:`)).bloki, zle = []; for (let k = 0; k < q.length; k += 4) if (!g.city.isBlocked((q[k] + q[k + 2]) / 2, (q[k + 1] + q[k + 3]) / 2)) zle.push(k);
    return { s, wolnyBohater: !g.city.isBlocked(g.player.x, g.player.y), dziury: zle.length, blokow: q.length / 4 }; }, id);
  await page.waitForTimeout(3500);
  // Gra sama zdejmuje bohatera ze skraju urwiska: sprawdzamy, czy zdążyła.
  w.wolnyBohater = await page.evaluate(() => { const g = window.__game.scene.getScene('game'); return g.city.heroFree(g.player.x, g.player.y + 5, 2, 1.5); });
  const zrzut = (n) => page.screenshot({ path: `work/cuda-teren/${id}${n}${mobile ? '-tel' : ''}.png` });
  await zrzut('');
  // Pod spodem albo tuż przy ścianie: POD=x,y (px mapy od środka) stawia tam bohatera.
  if (process.env.POD) { const [a, b] = process.env.POD.split(',').map(Number); await page.evaluate(([i, a, b]) => { const g = window.__game.scene.getScene('game'), s = window.__cudaWTerenie.stan().find((q) => q.id === i); g.player.x = s.x + a; g.player.y = s.y + b; g.cameras.main.centerOn(g.player.x, g.player.y); }, [id, a, b]); await page.waitForTimeout(6000); await zrzut('-pod'); }
  // Cały z daleka: tylko do oglądania, gracz tak nie widzi.
  await page.evaluate((i) => { const g = window.__game.scene.getScene('game'), s = window.__cudaWTerenie.stan().find((q) => q.id === i), c = g.cameras.main, k = s.kadr; c.stopFollow(); c.removeBounds?.(); g.scene.pause(); const z = Math.min(c.width / (k[2] + 40), c.height / (k[3] + 40)); c.setZoom(z); c.centerOn(k[0] + k[2] / 2, k[1] + k[3] / 2); for (const s2 of []) void s2; for (const o of g.children.list) if (o.texture?.key?.startsWith('cud-teren')) o.setVisible(true); g.fogView?.setVisible?.(false); }, id);
  await page.waitForTimeout(400); await zrzut('-caly');
  console.log(id, JSON.stringify(w)); await context.close();
  assert(w.wolnyBohater, `${id}: bohater stoi w ścianie`); assert.equal(w.dziury, 0, `${id}: podstawa ma dziury`); assert.deepEqual(errors, [], id);
};
let zle = 0; for (const id of process.argv.slice(2)) await jeden(id).catch((e) => { zle++; console.log('ŹLE', id, e.message.slice(0, 200)); });
await browser.close(); process.exit(zle ? 1 : 0);
