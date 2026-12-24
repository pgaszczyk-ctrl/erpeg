// Dżungla w grze, na PRAWDZIWEJ mapie świata (sieć): wioska małpoludów, gniazdo chupacabr, zachowanie stworów i widok spod wodospadu.
// Run: VITE_TEST=1 npm run build && npx vite preview --port 4173 & node scripts/tests/browser-dzungla.mjs  (CO=obozy|wodospad, TELEFON=1, JEZYK=en, CUD=angel)
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const co = process.env.CO ?? 'obozy', cud = process.env.CUD ?? 'angel', [lat, lon] = co === 'obozy' ? [5.9831, -62.5341] : JSON.parse(readFileSync('src/content/wielkieWodospady.json', 'utf8'))[cud];
const mobile = process.env.TELEFON === '1', port = process.env.PORT ?? 4173, jezyk = process.env.JEZYK ?? 'pl';
const nazwa = `${co === 'obozy' ? 'dzungla' : cud}-${mobile ? 'tel' : 'pc'}${jezyk === 'en' ? '-en' : ''}`;
mkdirSync('work/cuda', { recursive: true });
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
try {
  const context = await browser.newContext({ viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 800 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: +(process.env.SKALA ?? 1), locale: 'pl-PL', timezoneId: 'America/Caracas' });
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
  await page.goto(`http://127.0.0.1:${port}/?lang=${jezyk}&pogoda=czysto&ostrosc=1&wysokoscSlonca=50`);
  await page.getByRole('button', { name: /▶ Jam/ }).first().click();
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 90000 });
  
  const gra = (f, a) => page.evaluate(([c, x]) => { const g = window.__game.scene.getScene('game'); return new Function('g', 'p', 'a', c)(g, g.player, x); }, [f, a]);
  const zrzut = (n) => page.screenshot({ path: `work/cuda/${nazwa}-${n}.png` });
  if (co === 'obozy') {
    for (const typ of ['malpoludy', 'chupacabry']) {
      // Komórki łowisk planują się po kolei, gdy wczytają się ich kafelki.
      await page.waitForFunction((t) => window.__game.scene.getScene('game').lowiska.siedliska.some((q) => q.typ === t), typ, { timeout: 40000 }).catch(() => {});
      const s = await gra(`window.__session.immortal = true; const s = g.lowiska.siedliska.find((q) => q.typ === a); if (!s) return null;
        const b = s.bramy[0]; p.setPosition(b ? b.x - b.nx * 14 : s.x + 24, b ? b.y - b.ny * 14 : s.y + 30); return { typ: s.typ, rozmiar: s.rozmiar, ile: s.stwory.czlonkowie.length, szef: s.stwory.szef, rek: s.rekwizyty.map((q) => q.rodzaj) };`, typ);
      assert(s, `w okolicy Salto Ángel jest siedlisko ${typ}`);
      await page.waitForTimeout(5500);
      const w = await gra(`return g.enemies.filter((e) => e.active && Math.hypot(e.x - p.x, e.y - p.y) < 260).map((e) => ({ k: e.kindId, chibi: !!e.model3d, d: Math.round(Math.hypot(e.x - p.x, e.y - p.y)), rola: e.szal ? 1 : 0 }))`);
      console.log(JSON.stringify(s), JSON.stringify(w));
      const swoje = typ === 'malpoludy' ? ['malpolud', 'malpolud_miotacz', 'stary_malpolud'] : ['chupacabra', 'stara_chupacabra'];
      assert(w.some((e) => swoje.includes(e.k)), `mieszkańcy ${typ}`);
      assert(w.filter((e) => e.d < 90 && swoje.includes(e.k)).every((e) => e.chibi), 'narysowani jako stwory');
      await zrzut(typ);
      // Walka: uderzony stwór rusza na bohatera i zadaje cios.
      const przed = await gra(`p.ochronaM = 0; const e = g.enemies.filter((q) => q.active && a.includes(q.kindId)).sort((x, y) => Math.hypot(x.x - p.x, x.y - p.y) - Math.hypot(y.x - p.x, y.y - p.y))[0]; e.setPosition(p.x + 30, p.y); return e.hp;`, swoje);
      await page.waitForTimeout(6000);
      const po = await gra(`const e = g.enemies.filter((q) => q.active && a.includes(q.kindId)).sort((x, y) => Math.hypot(x.x - p.x, x.y - p.y) - Math.hypot(y.x - p.x, y.y - p.y))[0]; return { hp: p.hp, d: Math.round(Math.hypot(e.x - p.x, e.y - p.y)), walczy: g.inCombat() };`, swoje);
      console.log('walka', przed, JSON.stringify(po));
      assert(po.walczy && po.hp > 0, `${typ} walczy`);
      await zrzut(`${typ}-walka`);
      await gra(`for (const e of [...g.enemies]) if (a.includes(e.kindId)) e.setPosition(e.x + 4000, e.y); return 1`, swoje);
    }
  } else {
    await page.waitForFunction((c) => window.__session.flagi[`cud:${c}`], cud, { timeout: 30000 });
    assert.equal(await page.evaluate(() => window.__session.exp), 500, '200 + 300 doświadczenia');
    await gra(`const w = window.__wodospady.stan()[0]; p.setPosition(w.x + 30, w.y + w.przodem + 2); return 1`);
    await page.waitForFunction(() => window.__wodospady.stan()[0]?.gotowy && window.__wodospady.panorama, null, { timeout: 30000 });
    await page.waitForTimeout(2500);
    await zrzut('ziemia');
    // Przy pierwszym dojściu widok otwiera się sam, świat śpi, a dotknięcie albo klawisz wraca do gry.
    await page.waitForSelector('#widok.on', { timeout: 30000 });
    assert.equal(await page.evaluate(() => window.__game.loop.running), false, 'świat śpi pod widokiem');
    for (const n of [1, 2, 3]) { await page.waitForTimeout(2300); await zrzut(`widok${n}`); }
    await page.waitForSelector('#widok.koniec', { timeout: 20000 });
    await page.waitForTimeout(2600);
    await zrzut('widok4');
    if (mobile) await page.touchscreen.tap(400, 200); else await page.keyboard.press('Space');
    await page.waitForSelector('#widok', { state: 'detached', timeout: 5000 });
    assert(await page.evaluate(() => window.__game.loop.running), 'gra wraca');
    assert(await page.evaluate((c) => localStorage.getItem(`exp-widok:${c}`), cud));
    // Ten sam widok z góry bez napisów: krótki krok, żeby kamera wróciła do bohatera.
    await gra('p.setPosition(p.x + 4, p.y + 3); return 1');
    await page.waitForTimeout(1500);
    await zrzut('podstawa');
  }
  assert.deepEqual(errors, []);
  console.log('OK', nazwa);
} finally { await browser.close(); }
