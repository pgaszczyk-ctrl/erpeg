// Entrances to caves, mines, crypts and catacombs nested in the terrain (owner, 25 Dec 2026). Real Lublin map.
//   npx vite build && node scripts/tests/browser-wejscia.mjs     (DIST=, TELEFON=1 PORT=4194, TYPY=jaskinia,krypta)
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { preview } from 'vite';
import { wejdz, zapamietaj } from './wejscie.mjs';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const tel = process.env.TELEFON === '1', port = +(process.env.PORT ?? 4193), nazwa = tel ? 'telefon' : 'komputer', kat = 'work/wejscia';
const typy = (process.env.TYPY ?? 'kopalnia,krypta,podziemia,jaskinia').split(','), pora = process.env.PORA ?? 'lato', snieg = process.env.SNIEG ?? '';
await mkdir(kat, { recursive: true });
const server = await preview({ ...(process.env.DIST && { build: { outDir: process.env.DIST } }), preview: { host: '127.0.0.1', port, strictPort: true } });
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
/** Lipowa cemetery, the cathedral, the adit in Stary Gaj; a cave is put on a free lawn there. */
const MIEJSCA = { kopalnia: [51.2058, 22.4890], jaskinia: [51.2058, 22.4890], krypta: [51.2450, 22.5480], podziemia: [51.2466, 22.5690] };
try {
  const context = await browser.newContext(tel ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'pl-PL', timezoneId: 'Europe/Warsaw' } : { viewport: { width: 1280, height: 720 }, locale: 'pl-PL', timezoneId: 'Europe/Warsaw' });
  await context.addInitScript(() => { const D = Date, o = D.UTC(2026, 9, 12, 10, 30) - D.now(); window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + o); } static now() { return D.now() + o; } }; });
  await context.route('**/*.supabase.co/**', r => {
    const fn = new URL(r.request().url()).pathname.split('/').pop(); let json = null;
    if (fn === 'login') json = { token: 'fixture', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92, exp: 4000, dead: false, age: 12, konto: true, trudnosc_wybrana: true, save: { wersjaExp: 2, coins: 900, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1, 'prolog.recruit.v1': 1 }, missions: { 'prolog.recruit.v1': 'done' }, equip: { bron: 'rycerski' }, skills: { miecz: 8000 } } } };
    if (['heartbeat', 'logout', 'log_error', 'save_game', 'save_game_v2'].includes(fn)) json = true;
    if (['game_content', 'school_quizzes', 'game_ports', 'kurier_wiesci', 'my_characters', 'game_stwory'].includes(fn)) json = [];
    if (fn === 'game_settings') json = {}; if (fn === 'ma_stan') json = { enabled: false };
    if (fn === 'server_now') json = new Date().toISOString();
    return r.fulfill({ json });
  });
  await context.route(/r2\.dev/, r => r.fulfill({ status: 404, body: '' }));
  await zapamietaj(context);
  const page = await context.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${port}/?lang=pl&pogoda=czysto&pora=${pora}${snieg && '&snieg=' + snieg}&wysokoscSlonca=45&ostrosc=1&nabor=0&scenki=0&lowiska=0`);
  await wejdz(page);
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 90000 });
  for (const typ of typy) {
    const w = await page.evaluate(async ({ typ, ll }) => {
      const s = window.__game.scene.getScene('game'), czekaj = (ms) => new Promise(r => setTimeout(r, ms));
      s.protectUntil = s.noHurtUntil = Infinity;
      const p = s.city.fromLatLon(...ll); await s.city.ensure(p.x, p.y, 700); s.player.setPosition(p.x, p.y);
      let w; for (let i = 0; i < 120 && !w; i++) { await czekaj(250); const l = s.lochy.lista.filter(q => q.rodzaj === typ && (typ !== 'kopalnia' || q.nazwa)); w = l.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
        if (!w && typ === 'jaskinia') { const q = s.lochy.miejsceJaskini(p.x + 420, p.y + 120, 600, true); if (q) { w = { id: 'test:jaskinia', rodzaj: 'jaskinia', x: q.x, y: q.y, seed: 12345 }; s.lochy.dodajMisyjne(w); } } }
      if (!w) return null;
      window.__w = w; const d = 26; s.player.setPosition(w.x + 14, w.y + d); s.player.vel.set(0, 0);
      for (let i = 0; i < 160; i++) { await czekaj(250); if (s.lochy.widoki.get(w.id)?.img.visible && s.firstViewReady()) break; }
      await czekaj(1500);
      const v = s.lochy.widoki.get(w.id), q = v.w, im = v.img, C = s.city;
      // The way in stays free: from the hero's spot straight to the threshold.
      let droga = true; for (let t = 0; t <= 1; t += .05) if (!C.isFree(w.x - Math.sin(q.kat) * 24 * (1 - t), w.y + Math.cos(q.kat) * 24 * (1 - t), 2, 1.5)) droga = false;
      const glab = C.przeszkodaWejsc(w.x + Math.sin(q.kat) * 8, w.y - Math.cos(q.kat) * 8);
      const drzewa = [...s.mapView.korony.wszystkie].filter(k => { const dx = k.t.x / 2 - w.x, dy = k.t.y / 2 - w.y; return Math.abs(dx) < 14 && dy > -20 && dy < 20; }).length;
      return { typ, kat: q.kat, skala: q.skala, widac: im.visible, px: (im.x * 2 - im.displayOriginX) % 1, py: (im.y * 2 - im.displayOriginY) % 1, skalaObrazu: im.scaleX, w: im.width, h: im.height, droga, glab, drzewa, wTerenie: C.wejscia.some(e => e.id === w.id), dotyk: !!s.lochy.przy(w.x, w.y + 6) };
    }, { typ, ll: MIEJSCA[typ] });
    console.log(nazwa, JSON.stringify(w));
    assert(w?.widac && w.wTerenie, `${typ}: stands and is part of the terrain`);
    assert(w.px === 0 && w.py === 0 && w.skalaObrazu === .5, 'on the ground’s own pixel grid');
    assert(w.droga && w.glab && w.dotyk, 'the rock blocks, the way in is free'); assert.equal(w.drzewa, 0, 'no tree on the entrance');
    await page.screenshot({ path: `${kat}/${nazwa}-${typ}${snieg && '-snieg'}${pora === 'lato' ? '' : '-' + pora}.png` });
    // Does it swim? The camera creeps by fractions of a pixel; body and bare ground must shift by exactly the same amount.
    const ruch = await page.evaluate(async () => {
      const g = window.__game, s = g.scene.getScene('game'), cam = s.cameras.main, w = window.__w, v = s.lochy.widoki.get(w.id), im = v.img;
      const lista = s.children.list.filter(o => o !== im && !o.texture?.key?.startsWith('chunk-')), widoczne = lista.map(o => o.visible);
      const migawka = () => new Promise(ok => { g.renderer.snapshot(i => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); ok(x.getImageData(0, 0, c.width, c.height)); }); g.renderer.preRender(); g.scene.scenes.forEach(q => q === s && s.sys.render(g.renderer)); g.renderer.postRender(); });
      g.loop.sleep(); cam.stopFollow(); lista.forEach(o => o.setVisible?.(false));
      const x0 = Math.round(cam.scrollX), y0 = Math.round(cam.scrollY), z = cam.zoomX, wynik = [];
      const wycinek = (d, X, Y, W, H) => { const a = []; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) a.push(d.data[((Y + j) * d.width + X + i) * 4 + 1]); return a; };
      cam.setScroll(x0, y0); const baza = await migawka();
      const ekran = (mx, my) => [Math.round((mx - cam.worldView.x) * z), Math.round((my - cam.worldView.y) * z)];
      const [bx, by] = ekran(im.x - im.displayOriginX / 2 + im.width / 4 - 4, im.y - im.displayOriginY / 2 + im.height / 4 - 3), [gx, gy] = ekran(w.x - 40, w.y + 12);
      const przes = (d, X, Y) => { let best = 1e18, at = null; const wz = wycinek(baza, X, Y, 70, 50); for (let sy = -9; sy <= 1; sy++) for (let sx = -9; sx <= 1; sx++) { const q = wycinek(d, X + sx, Y + sy, 70, 50); let e = 0; for (let i = 0; i < q.length; i++) e += (q[i] - wz[i]) ** 2; if (e < best) { best = e; at = [sx, sy]; } } return at; };
      for (const [dx, dy] of [[.05, 0], [.21, .11], [.42, .3], [.56, .42], [.71, .67], [.92, .83]]) { cam.setScroll(x0 + dx, y0 + dy); const d = await migawka(); wynik.push([przes(d, bx, by), przes(d, gx, gy)]); }
      lista.forEach((o, i) => o.setVisible?.(widoczne[i])); s.cameras.main.startFollow(s.player); g.loop.wake(); return wynik;
    });
    console.log(nazwa, typ, 'przesunięcia bryła|ziemia', JSON.stringify(ruch));
    // One device px (a quarter of a world pixel) may fall either way when an edge lands exactly between two pixels.
    for (const [b, g] of ruch) assert(Math.abs(b[0] - g[0]) <= 1 && Math.abs(b[1] - g[1]) <= 1, 'the entrance moves with the ground');
    assert.deepEqual(ruch.at(-1)[0], ruch.at(-1)[1], 'and never drifts away from it');
  }
  assert.deepEqual(errors, []);
  console.log('PASS', nazwa);
} finally { await browser.close(); await new Promise(r => server.httpServer.close(r)); }
