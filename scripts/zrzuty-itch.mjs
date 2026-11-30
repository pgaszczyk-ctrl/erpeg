// Screenshots for the itch.io page: the hero on Giewont (Zakopane sample + local terrain), by the Vistula under
// Wawel (Kraków sample) and at Zamek Lubelski (Lublin map). Server calls are mocked.
// Run: npm run build && npx vite preview --port 4173 & node scripts/zrzuty-itch.mjs  (MIEJSCE=giewont|wisla|zamek, TELEFON=1)
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const PORT = process.env.PORT ?? 4173;
const OUT = process.env.OUT ?? 'work/itch';
await mkdir(OUT, { recursive: true });

const MIEJSCA = {
  giewont: { probka: 'zakopane', ll: [49.2508, 19.9335], teren: true, idz: ['d', 'w'] },
  triglav: { probka: 'triglav', ll: [46.3785, 13.8365], idz: ['d', 'w'] },
  wisla: { probka: 'krakow', ll: [50.0530, 19.9320], idz: ['s', 'd'] },
  zamek: { probka: null, ll: [51.2496, 22.5715], idz: ['a'] },
};
const wybrane = process.env.MIEJSCE ? process.env.MIEJSCE.split(',') : Object.keys(MIEJSCA);
const mobile = process.env.TELEFON === '1';
const dsf = Number(process.env.DSF ?? 2);
const JEZYK = process.env.JEZYK ?? 'pl';

const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] });
try {
  for (const nazwa of wybrane) {
    const m = MIEJSCA[nazwa];
    const [lat, lon] = (process.env.LL ? process.env.LL.split(',').map(Number) : m.ll);
    const sample = m.probka ? await readFile(`data/world-sample/${m.probka}.pmtiles`) : null;
    const context = await browser.newContext({
      viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 720 },
      isMobile: mobile, hasTouch: mobile, deviceScaleFactor: dsf, locale: JEZYK === 'en' ? 'en-GB' : 'pl-PL', timezoneId: 'Europe/Warsaw',
    });
    await context.addInitScript((PRZYBL) => { try { localStorage.setItem('exp-przyblizenie', PRZYBL); if (location.search.includes('gory=0')) localStorage.setItem('exp-efekt-gor', '0'); } catch {} }, process.env.PRZYBL ?? (nazwa === 'zamek' ? '0' : '1'));
    const at = m.probka ? { m: `w:${lat.toFixed(4)},${lon.toFixed(4)}`, x: 0, y: 0, s: 1.92 } : undefined;
    const save = { coins: 1240, diamenty: 2, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1, 'prolog.recruit.v1': 1 }, missions: { 'prolog.recruit.v1': 'done' }, ...(at ? { at } : {}) };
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
    if (sample) {
      await context.route((url) => url.pathname.endsWith('/sample.pmtiles'), async (route) => {
        const range = route.request().headers().range;
        const r = range && /bytes=(\d+)-(\d+)/.exec(range);
        if (!r) return route.fulfill({ status: 200, body: sample, contentType: 'application/octet-stream' });
        const a = Number(r[1]), b = Math.min(Number(r[2]), sample.length - 1);
        return route.fulfill({ status: 206, body: sample.subarray(a, b + 1), headers: { 'Content-Range': `bytes ${a}-${b}/${sample.length}`, 'Content-Type': 'application/octet-stream', 'Accept-Ranges': 'bytes' } });
      });
      await context.route((url) => url.pathname.startsWith('/teren/'), async (route) => {
        const p = new URL(route.request().url()).pathname.replace('/teren/', '');
        try { return route.fulfill({ status: 200, body: await readFile(`data/world-sample/terrarium/${p}`), contentType: 'image/png' }); }
        catch { return route.fulfill({ status: 404, body: '' }); }
      });
    }
    // Nothing of the outside world (R2, elevation server) in this sandbox.
    await context.route(/r2\.dev/, (route) => route.fulfill({ status: 404, body: '' }));
    const page = await context.newPage();
    page.on('pageerror', (e) => console.log('pageerror', e.message));
    page.on('console', (m) => { if (/Ludzik|WebGL|three/i.test(m.text())) console.log('console', m.type(), m.text().slice(0, 300)); });
    page.on('dialog', (d) => d.accept());
    const q = new URLSearchParams({ lang: JEZYK, pogoda: process.env.POGODA ?? 'czysto', miesiac: process.env.MIESIAC ?? '7' });
    if (process.env.BEZ_ZAMKU) q.set('bezZamku', '1');
    if (process.env.SNIEG) q.set('snieg', process.env.SNIEG);
    if (process.env.PORA) q.set('pora', process.env.PORA);
    if (process.env.GORY === '0') q.set('gory', '0');
    if (process.env.DX) q.set('dx', process.env.DX);
    if (process.env.DY) q.set('dy', process.env.DY);
    if (sample) { q.set('world', `http://127.0.0.1:${PORT}/sample.pmtiles`); if (m.teren) q.set('terrain', `http://127.0.0.1:${PORT}/teren`); }
    await page.goto(`http://127.0.0.1:${PORT}/?${q}#postac=Jam&kod=ANGELIKA`);
    await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 240000 });
    if (!sample) {
      await page.evaluate(([la, lo]) => {
        const s = window.__game.scene.getScene('game');
        let p = s.city.fromLatLon(la, lo);
        const b = new URLSearchParams(location.search).has('bezZamku') ? null : s.city.findBuilding('Zamek w Lublinie');
        if (b) { p = { x: (b.x0 + b.x1) / 2 + Number(new URLSearchParams(location.search).get('dx') ?? 0), y: b.y1 + Number(new URLSearchParams(location.search).get('dy') ?? 70) }; }
        p = s.city.freeNear(p.x, p.y) ?? p;
        s.player.setPosition(p.x, p.y);
      }, [lat, lon]);
    }
    if (nazwa === 'giewont' || nazwa === 'triglav') {
      await page.waitForFunction(() => (window.__game.scene.getScene('game').city.peaks ?? []).length > 0, null, { timeout: 120000 });
      await page.evaluate(() => {
        const s = window.__game.scene.getScene('game');
        const pk = [...s.city.peaks].sort((a, b) => Math.hypot(a.x - s.player.x, a.y - s.player.y) - Math.hypot(b.x - s.player.x, b.y - s.player.y))[0];
        const p = s.city.freeNear(pk.x - 25, pk.y + 55) ?? { x: pk.x - 25, y: pk.y + 55 };
        s.player.setPosition(p.x, p.y);
      });
    }
    await page.waitForTimeout(3000);
    await page.waitForFunction(() => window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 240000 });
    await page.waitForTimeout(Number(process.env.CZEKAJ ?? 12000));
    await page.evaluate(() => document.querySelectorAll('.m-screen, #samouczek-krok, .toast, #toast').forEach((e) => e.remove()));
    const info = await page.evaluate(() => { const s = window.__game.scene.getScene('game'); const l = s.ludzik3d; return { l3d: l ? { g: !!l.g, blad: !!l.blad, vis: l.image?.visible, a: l.image?.alpha } : null, map: s.city.id, x: Math.round(s.player.x), y: Math.round(s.player.y), fps: Math.round(window.__game.loop.actualFps) }; });
    console.log(nazwa, JSON.stringify(info));
    if (process.env.KAMIEN) {
      // Milestones (src/kamienie): walk the hero to the nearest one, wait for its towns, read it.
      const k = await page.evaluate(() => { const s = window.__game.scene.getScene('game'), K = window.__kamienie; if (!K) return null;
        const all = [...K.kamienie.values()].sort((a, b) => Math.hypot(a.x - s.player.x, a.y - s.player.y) - Math.hypot(b.x - s.player.x, b.y - s.player.y));
        const k = all[0]; if (!k) return { ile: 0 }; s.player.setPosition(k.x + 6, k.y + 4); return { ile: all.length, x: k.x, y: k.y }; });
      console.log('kamienie', JSON.stringify(k));
      await page.waitForTimeout(8000);
      const cele = await page.evaluate(() => { const K = window.__kamienie, s = window.__game.scene.getScene('game');
        const k = [...K.kamienie.values()].sort((a, b) => Math.hypot(a.x - s.player.x, a.y - s.player.y) - Math.hypot(b.x - s.player.x, b.y - s.player.y))[0];
        return k && { cele: k.cele, wiersze: K.wiersze(k), widac: k.img?.visible }; });
      console.log('cele', JSON.stringify(cele));
      await page.screenshot({ path: `${OUT}/${nazwa}-kamien.png` });
      await page.evaluate(() => { const s = window.__game.scene.getScene('game'), K = window.__kamienie;
        const k = [...K.kamienie.values()].sort((a, b) => Math.hypot(a.x - s.player.x, a.y - s.player.y) - Math.hypot(b.x - s.player.x, b.y - s.player.y))[0]; s.czytajKamien(k); });
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `${OUT}/${nazwa}-kamien-okno.png` });
    }
    if (process.env.MOST) {
      // Bridges (src/gen/mosty.ts): put the hero beside the nearest loaded bridge line (MOST=2: the 2nd nearest…).
      const mo = await page.evaluate(([nr, kind, minM]) => { const s = window.__game.scene.getScene('game'), c = s.city;
        const b = c.query({ x0: s.player.x - 2500, y0: s.player.y - 2500, x1: s.player.x + 2500, y1: s.player.y + 2500 }).lines.filter((l) => l.bridge && !['rail', 'tram'].includes(l.kind) && (!kind || kind.split(',').includes(l.kind)) && (() => { let d = 0; for (let i = 0; i + 3 < l.pts.length; i += 2) d += Math.hypot(l.pts[i + 2] - l.pts[i], l.pts[i + 3] - l.pts[i + 1]); return d / 1.92 >= minM; })());
        const mid = (l) => { const i = Math.floor(l.pts.length / 4) * 2; return [l.pts[i], l.pts[i + 1]]; };
        b.sort((p, q) => { const a = mid(p), d = mid(q); return Math.hypot(a[0] - s.player.x, a[1] - s.player.y) - Math.hypot(d[0] - s.player.x, d[1] - s.player.y); });
        const l = b[Math.max(0, nr - 1)]; if (!l) return { ile: 0 }; const [x, y] = mid(l); s.player.setPosition(x + 30, y + 30);
        return { ile: b.length, kind: l.kind, name: l.name, x, y }; }, [Number(process.env.MOST), process.env.MOST_RODZAJ ?? '', Number(process.env.MOST_MIN ?? 0)]);
      console.log('most', JSON.stringify(mo));
      await page.waitForTimeout(Number(process.env.CZEKAJ_MOST ?? 9000));
      await page.screenshot({ path: `${OUT}/${nazwa}-most${process.env.MOST}.png` });
    }
    // Mid-step and turned, so the 3D hero reads as a model (standing still facing the camera it looks like a sprite).
    const klawisze = process.env.IDZ ? process.env.IDZ.split('') : (m.idz ?? []);
    if (klawisze.length) {
      await page.mouse.click(5, 360).catch(() => {});
      for (const k of klawisze) await page.keyboard.down(k);
      await page.waitForTimeout(Number(process.env.KROK_MS ?? 650));
    }
    await page.screenshot({ path: `${OUT}/${nazwa}${process.env.PORA ? '-' + process.env.PORA : ''}${JEZYK === 'en' ? '-en' : ''}${mobile ? '-tel' : ''}.png` });
    for (const k of klawisze) await page.keyboard.up(k);
    await context.close();
  }
} finally {
  await browser.close();
}
