// Zajęte budynki (src/przejete.ts) w prawdziwej grze na mapie Lublina, wersja testowa:
// lista dzisiejszych zajętych, bohater staje przed najbliższym, zrzut; wyłącznik ?przejete=0 nie pokazuje żadnego.
// Uruchom: VITE_TEST=1 npx vite build && npx vite preview --port 4173 & node scripts/tests/browser-przejete.mjs (TELEFON=1)
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const PORT = process.env.PORT ?? 4173, OUT = 'work/przejete', mobile = process.env.TELEFON === '1';
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] });
let zle = 0;
const blad = (...a) => { console.log('BŁĄD', ...a); zle++; };
async function sesja(wylacz) {
  const context = await browser.newContext({ viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 720 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1, locale: 'pl-PL', timezoneId: 'Europe/Warsaw' });
  await context.addInitScript(() => { try { localStorage.setItem('exp-przyblizenie', '0'); } catch {} });
  const save = { coins: 100, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1, 'prolog.recruit.v1': 1 }, missions: { 'prolog.recruit.v1': 'done' } };
  await context.route('**/*.supabase.co/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    let body = null;
    if (path.endsWith('/login')) body = { token: 't', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92, save, exp: 2600, dead: false, died_at: null, age: 9, konto: true, trudnosc_wybrana: true } };
    if (path.endsWith('/game_settings')) body = {};
    if (path.endsWith('/game_content') || path.endsWith('/school_quizzes') || path.endsWith('/game_ports')) body = [];
    if (path.endsWith('/server_now')) body = new Date().toISOString();
    if (path.endsWith('/weather')) body = { cell: 'test', at: new Date().toISOString(), h: [] };
    if (path.endsWith('/save_game') || path.endsWith('/heartbeat')) body = true;
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  await context.route(/r2\.dev/, (route) => route.fulfill({ status: 404, body: '' }));
  const page = await context.newPage();
  page.on('pageerror', (e) => blad('pageerror', e.message));
  page.on('dialog', (d) => d.accept());
  const q = new URLSearchParams({ lang: 'pl', pogoda: 'czysto', przejete: wylacz ? '0' : '1', przejeteDzien: process.env.DZIEN ?? '2026-12-6' });
  await page.goto(`http://127.0.0.1:${PORT}/?${q}#postac=Jam&kod=ANGELIKA`);
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 240000 });
  return { context, page };
}
// 1. Włączone: rozstrzygnij kratki wokół bohatera (wczytane kafelki), stań przed najbliższym zajętym.
{
  const { context, page } = await sesja(false);
  const info = await page.evaluate(async () => {
    const s = window.__game.scene.getScene('game'), P = window.__przejete.mapa();
    if (!P) return { brak: true };
    // Środek Lublina (start postaci testowej jest na przedmieściu).
    const c = s.city.fromLatLon(51.2465, 22.5684);
    s.player.setPosition(c.x, c.y);
    await s.city.ensure(s.player.x, s.player.y, 5200);
    await new Promise((r) => setTimeout(r, 1500));
    const r = 4500 * 1.92;
    const lista = P.policz({ x0: s.player.x - r, y0: s.player.y - r, x1: s.player.x + r, y1: s.player.y + r });
    lista.sort((a, b) => Math.hypot((a.b.x0 + a.b.x1) / 2 - s.player.x, a.b.y1 - s.player.y) - Math.hypot((b.b.x0 + b.b.x1) / 2 - s.player.x, b.b.y1 - s.player.y));
    const z = lista[0];
    if (!z) return { ile: 0 };
    const d = s.city.entranceOf(z.b), p = s.city.freeNear(d.x, d.y + 6) ?? d;
    s.player.setPosition(p.x, p.y);
    return { ile: lista.length, frakcje: lista.map((x) => x.frakcja), adres: z.b.addresses[0] ?? z.b.name, frakcja: z.frakcja, dzien: window.__przejete.dzien() };
  });
  console.log('włączone', JSON.stringify(info));
  if (info.brak || !info.ile) blad('brak zajętych budynków w okolicy');
  await page.waitForTimeout(3000);
  await page.waitForFunction(() => window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 240000 });
  await page.waitForTimeout(6000);
  // Kawałki przemalowane z zajętym budynkiem (decyzja zapadła po pierwszym malowaniu), wysoki budynek przeliczony.
  await page.waitForFunction(() => { const mv = window.__game.scene.getScene('game').mapView; return mv.stale.size === 0 && [...mv.wysokie.wszystkie.values()].every((w) => !w.czeka); }, null, { timeout: 240000 });
  await page.waitForTimeout(3000);
  // Powolny kontener: okładka wczytywania potrafi przekroczyć swoje 60 s (nie ma to związku z zajętymi budynkami).
  const okl = await page.evaluate(() => { const r = document.getElementById('loading-map'); const blad = !!r?.querySelector('.lm-error');
    if (r && !r.hidden) { r.hidden = true; const g = window.__game.scene.getScene('game'); g.scene.setVisible(true); g.scene.setVisible(true, 'ui'); }
    return blad; });
  if (okl) console.log('okładka wczytywania przekroczyła limit (powolny kontener) – odsłonięta ręcznie');
  const czas = await page.evaluate(() => { const s = window.__game.scene.getScene('game'), P = new (window.__przejete.mapa().constructor)(s.city); const t = performance.now(); P.policz({ x0: s.player.x - 3000, y0: s.player.y - 3000, x1: s.player.x + 3000, y1: s.player.y + 3000 }); return Math.round(performance.now() - t); });
  console.log('rozstrzygnięcie kratek w promieniu ~1,5 km od zera:', czas, 'ms');
  await page.evaluate(() => document.querySelectorAll('.m-screen, #samouczek-krok, .toast, #toast').forEach((e) => e.remove()));
  await page.screenshot({ path: `${OUT}/przejety${mobile ? '-tel' : ''}.png` });
  console.log('diag', JSON.stringify(await page.evaluate(() => { const s = window.__game.scene.getScene('game'), P = window.__przejete.mapa(), z = P.lista()[0];
    const mv = s.mapView; return { hero: [Math.round(s.player.x), Math.round(s.player.y)], b: z && [z.b.x0, z.b.y0, z.b.x1, z.b.y1].map(Math.round), z: z && mv['zaniedbanie'](z.b), hl: z && mv.highlight.has(z.b), lv: z && z.b.levels, wys: [...mv.chunks.values()].flatMap((c) => (c.wysokie ?? []).filter((q) => q.id === z.b.id).map((q) => ({ p: q.przejety?.frakcja ?? null, f: q.forma ?? null }))), stale: mv.stale.size, ww: (() => { const w = mv.wysokie.wszystkie.get(z.b.id); return w && { p: w.b.przejety?.frakcja ?? null, czeka: w.czeka, im: !!w.im, vis: w.im?.visible, pos: w.im && [Math.round(w.im.x), Math.round(w.im.y), w.w, w.h] }; })(), wv: (() => { const v = s.cameras.main.worldView; return [v.x, v.y, v.width, v.height].map(Math.round); })() }; })));
  const fps = await page.evaluate(() => Math.round(window.__game.loop.actualFps));
  console.log('fps', fps);
  // 3. Wejście do środka: drzwi zajętego budynku to wejście (LochyWejscia), wnętrze z obrysu ×3.
  if (!process.env.BEZ_WNETRZA) {
    const sfx = mobile ? '-tel' : '';
    await page.waitForFunction(() => window.__game.scene.getScene('game').lochy?.lista.some((w) => w.dom), null, { timeout: 30000 }).catch(() => blad('brak wejścia do zajętego domu'));
    const czekaj = async () => {
      await page.waitForFunction(() => { const g = window.__game.scene.getScene('game'); return g.scene.isActive() && g.loch && !g.travelling; }, null, { timeout: 60000 });
      await page.waitForTimeout(2500);
      await page.evaluate(() => document.querySelectorAll('.m-screen, #samouczek-krok, .toast, #toast').forEach((e) => e.remove()));
    };
    const opis = () => page.evaluate(() => { const g = window.__game.scene.getScene('game'), p = g.loch.plan; return { id: g.city.id, poziom: p.poziom, klasa: p.klasa, w: p.w, h: p.h, pokoi: p.komnaty.length, potworow: g.enemies.filter((e) => e.active).length, nazwa: g.loch.nazwaPoziomu, skrzynia: p.maSkrzynie, hp: g.enemies.filter((e) => e.active).map((e) => e.hp) }; });
    // Dwa piętra: parter → piętro.
    await page.evaluate(() => { const g = window.__game.scene.getScene('game'), w = g.lochy.lista.find((q) => q.dom); w.dom.pieter = 2; w.dom.piwnica = false;
      // Do zrzutów: dom z desek z dużą ilością steampunku.
      while (!(window.__przejete.wyglad(w.seed).sciany === 'deski' && window.__przejete.wyglad(w.seed).steampunk === 2)) w.seed = (w.seed + 1) >>> 0;
      g.zejdzDoLochu(w); });
    await czekaj();
    let o = await opis(); console.log('parter', JSON.stringify(o));
    if (o.poziom !== 1) blad('nie parter', o.poziom);
    await page.screenshot({ path: `${OUT}/wnetrze-parter${sfx}.png` });
    const k1 = o.klasa;
    await page.evaluate(() => window.__game.scene.getScene('game').przejdzPoziom(2));
    await czekaj();
    o = await opis(); console.log('piętro', JSON.stringify(o));
    if (o.poziom !== 2 || o.klasa !== k1 + 2) blad('piętro: zła klasa', o.klasa, k1);
    if (!o.skrzynia) blad('skrzynia nie na najwyższym piętrze');
    await page.screenshot({ path: `${OUT}/wnetrze-pietro${sfx}.png` });
    // Na dół i na ulicę.
    await page.evaluate(() => window.__game.scene.getScene('game').przejdzPoziom(1));
    await czekaj();
    const przySchodach = await page.evaluate(() => { const g = window.__game.scene.getScene('game'), z = g.loch.zejscie; return Math.hypot(z.x - g.player.x, z.y - g.player.y); });
    if (przySchodach > 30) blad('po zejściu z piętra bohater nie przy schodach', przySchodach);
    // Parterowy z piwnicą.
    await page.evaluate(() => window.__game.scene.getScene('game').wyjdzZLochu());
    await page.waitForFunction(() => { const g = window.__game.scene.getScene('game'); return g.scene.isActive() && !g.loch && !g.travelling && g.lochy; }, null, { timeout: 120000 });
    await page.waitForFunction(() => window.__game.scene.getScene('game').lochy?.lista.some((w) => w.dom), null, { timeout: 30000 });
    await page.evaluate(() => { const g = window.__game.scene.getScene('game'), w = g.lochy.lista.find((q) => q.dom); w.dom.pieter = 1; w.dom.piwnica = true;
      // A ten ceglany, bez steampunku (oba wyglądy na zrzutach).
      while (!(window.__przejete.wyglad(w.seed).sciany === 'cegla' && window.__przejete.wyglad(w.seed).steampunk === 0)) w.seed = (w.seed + 1) >>> 0;
      g.zejdzDoLochu(w); });
    await czekaj();
    await page.screenshot({ path: `${OUT}/wnetrze-parter-cegla${sfx}.png` });
    const pw = await page.evaluate(() => !!window.__game.scene.getScene('game').loch.piwnica);
    if (!pw) blad('parter bez zejścia do piwnicy');
    await page.evaluate(() => window.__game.scene.getScene('game').przejdzPoziom(0));
    await czekaj();
    o = await opis(); console.log('piwnica', JSON.stringify(o));
    if (o.poziom !== 0 || o.klasa !== k1 + 1) blad('piwnica: zła klasa', o.klasa);
    await page.screenshot({ path: `${OUT}/wnetrze-piwnica${sfx}.png` });
    await page.evaluate(() => window.__game.scene.getScene('game').przejdzPoziom(1));
    await czekaj();
    const przyPiwnicy = await page.evaluate(() => { const g = window.__game.scene.getScene('game'), z = g.loch.piwnica; return Math.hypot(z.x - g.player.x, z.y - g.player.y); });
    if (przyPiwnicy > 30) blad('po wyjściu z piwnicy bohater nie przy schodach', przyPiwnicy);
  }
  await context.close();
}
// 2. Wyłączone: żadnej listy.
{
  const { context, page } = await sesja(true);
  const p = await page.evaluate(() => window.__przejete.mapa());
  if (p) blad('wyłącznik ?przejete=0 nie działa');
  if (process.env.ZRZUT_WYL) { await page.waitForTimeout(12000); await page.screenshot({ path: `${OUT}/wylaczone${mobile ? '-tel' : ''}.png` }); }
  await context.close();
}
await browser.close();
if (zle) { console.log(`${zle} błędów`); process.exit(1); }
console.log('OK');
