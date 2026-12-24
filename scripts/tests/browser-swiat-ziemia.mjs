// Najpierw satelita, potem OSM: jak wygląda ziemia w wybranych miejscach PRAWDZIWEJ mapy świata (sieć). Zrzut work/swiat/<miejsce>-pc.png i spis podłoży.
// Run: VITE_TEST=1 npm run build && npx vite preview --port 4173 & node scripts/tests/browser-swiat-ziemia.mjs landmannalaugar  (lista MIEJSCA; TELEFON=1, PORA=jesien, PRZED=1 = bez flory)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const MIEJSCA = { landmannalaugar: [63.9905, -19.0600], sprengisandur: [64.65, -18.40], reynisfjara: [63.4045, -19.0450], eldhraun: [63.70, -18.20], furnas: [37.7650, -25.3200], tarnica: [49.0745, 22.7265], wetlina: [49.1480, 22.4700],
  serengeti: [-2.3330, 34.8330], sahara: [31.0990, -4.0130], uluru: [-25.3200, 131.0100], olympic: [47.8600, -123.9300], laponia: [68.35, 18.80], tajga: [62.50, 28.50], kioto: [35.0170, 135.6710], toskania: [43.0650, 11.6050],
  sonora: [32.2500, -111.1660], szkocja: [56.6600, -5.0000], patagonia: [-49.3300, -72.9000], mongolia: [47.20, 103.50], borabora: [-16.5300, -151.7650], uyuni: [-20.20, -67.55], tybet: [31.20, 88.70], hawaje: [19.4000, -155.2800], kair: [30.0400, 31.2300], lublin: [51.2500, 22.5700] };
const co = process.argv[2] ?? 'landmannalaugar', [lat, lon] = MIEJSCA[co];
const mobile = process.env.TELEFON === '1', port = process.env.PORT ?? 4173, jezyk = process.env.JEZYK ?? 'pl';
const nazwa = `${co}-${mobile ? 'tel' : 'pc'}${jezyk === 'en' ? '-en' : ''}`;
mkdirSync('work/swiat', { recursive: true });
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
try {
  const context = await browser.newContext({ viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 800 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: +(process.env.SKALA ?? 1), locale: 'pl-PL', timezoneId: `Etc/GMT${-Math.round(lon / 15) >= 0 ? '+' : ''}${-Math.round(lon / 15)}` });
  const errors = [], zapisy = [];
  const save = { wersjaExp: 2, coins: 10, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 }, stats: { m: 5000 }, at: { m: `w:${lat.toFixed(4)},${lon.toFixed(4)}`, x: 0, y: 0, s: 1.92 } };
  await context.route('**/*.supabase.co/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    let body = null;
    if (path.endsWith('/login')) body = { token: 't', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92, save, exp: 200, dead: false, died_at: null, age: 12, trudnosc_wybrana: true, konto: true } };
    if (path.endsWith('/game_settings')) body = {};
    if (path.endsWith('/game_content') || path.endsWith('/school_quizzes') || path.endsWith('/game_ports') || /kurier_wiesci|my_characters/.test(path)) body = [];
    if (path.endsWith('/server_now')) body = new Date().toISOString();
    if (path.endsWith('/weather')) body = { cell: 'test', at: new Date().toISOString(), h: [] };
    if (/save_game(_v2)?$/.test(path)) zapisy.push(route.request().postDataJSON());
    if (/save_game(_v2)?$/.test(path) || path.endsWith('/heartbeat')) body = true;
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  // Prawdziwe kafelki przez Node (przeglądarka w kontenerze nie zna certyfikatu proxy).
  await context.route(/r2\.dev\/|elevation-tiles-prod/, async (route) => {
    const range = route.request().headers().range;
    for (let i = 0; i < 5; i++) {
      const r = await fetch(route.request().url(), range ? { headers: { Range: range } } : {}).catch(() => null);
      if (r?.ok) return route.fulfill({ status: r.status, body: Buffer.from(await r.arrayBuffer()), headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': r.headers.get('content-type') ?? 'application/octet-stream', ...(r.headers.get('content-range') ? { 'Content-Range': r.headers.get('content-range'), 'Access-Control-Expose-Headers': 'Content-Range' } : {}) } });
      await new Promise((ok) => setTimeout(ok, 500 * 2 ** i));
    }
    return route.abort();
  });
  await context.addInitScript(() => { for (const k of ['exp-postac', 'exp-postac-test']) localStorage.setItem(k, JSON.stringify({ name: 'Jam', code: 'ANGELIKA' })); localStorage.setItem('exp-instalacja-proponowana', '1'); localStorage.setItem('exp-wyglad-pokazany:jam', '1'); });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto(`http://127.0.0.1:${port}/?lang=${jezyk}&pogoda=czysto&ostrosc=1&wysokoscSlonca=50${process.env.PORA ? `&pora=${process.env.PORA}` : '&pora=lato'}&live=1`);
  await page.getByRole('button', { name: /▶ Jam/ }).first().click();
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 90000 });
  
  const gra = (f, a) => page.evaluate(([c, x]) => { const g = window.__game.scene.getScene('game'); return new Function('g', 'p', 'a', c)(g, g.player, x); }, [f, a]);
  const zrzut = (n) => page.screenshot({ path: `work/swiat/${nazwa}-${n}.png` });
  // Bez interfejsu: sama ziemia, w szerszym kadrze.
  await page.addStyleTag({ content: '#hud, .hud-live, .tel-portret, #samouczek-krok, [class^=hs-], [class^=tel-] { visibility: hidden !important }' });
  await gra(`window.__session.immortal = true; g.scene.get('ui').cameras.main.setVisible(false); return 1`);
  if (process.env.SZEROKO) await gra(`g.cameras.main.setZoom(g.cameras.main.zoom / 2); return 1`);
  await page.waitForTimeout(+(process.env.CZEKAJ ?? 5000));
  const spis = await gra(`const c = g.city, o = {}, k = {}; for (let i = -20; i <= 20; i++) for (let j = -20; j <= 20; j++) { const x = p.x + i * 12, y = p.y + j * 12, s = c.surfaceAt(x, y); o[s] = (o[s] ?? 0) + 1; for (const q of c.areaKindsAt(x, y)) k[q] = (k[q] ?? 0) + 1; } return { podloze: o, obszary: k, drzew: g.mapView.korony?.all?.length };`);
  await page.screenshot({ path: `work/swiat/${nazwa}.png` });
  console.log(co, JSON.stringify(spis), 'błędy:', errors.length ? errors : 'brak');
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
