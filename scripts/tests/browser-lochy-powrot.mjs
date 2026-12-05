// Powrót z lochu (punkt 5 worka, 5 XII 2026): po wyjściu z katakumb widok ma się wypełnić od razu, także przy powiększeniu.
// Wchodzi i wychodzi z lochu kilka razy (zwykły i powiększony zoom), mierzy po powrocie: ile kawałków mapy jest w kolejce,
// ile brakuje w kadrze i po jakim czasie kadr jest cały. Serwer udawany, mapa Lublina.
// Run: VITE_TEST=1 npx vite build && npx vite preview --port 4173 & node scripts/tests/browser-lochy-powrot.mjs   (TELEFON=1, RAZY=3)
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
await mkdir('work/lochy-powrot', { recursive: true });
const mobile = process.env.TELEFON === '1';
const tag = mobile ? 'tel' : 'pc';
const RAZY = Number(process.env.RAZY || 3);
const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE, args: ['--no-sandbox', '--enable-unsafe-swiftshader'], chromiumSandbox: false });
try {
  const context = await browser.newContext({ viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 860 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1, locale: 'pl-PL' });
  const errors = [];
  await context.route('**/*.supabase.co/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    let body = null;
    if (path.endsWith('/login')) body = { token: 't', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92, save: { coins: 500, story: { st: 'start', walked: 0 } } } };
    if (path.endsWith('/game_settings') || path.endsWith('/game_stwory')) body = {};
    if (path.endsWith('/game_content') || path.endsWith('/school_quizzes')) body = [];
    if (path.endsWith('/server_now')) body = new Date().toISOString();
    if (path.endsWith('/weather')) body = { cell: 'test', at: new Date().toISOString(), h: [] };
    if (path.endsWith('/settings')) body = { external: { google: false } };
    if (path.endsWith('/save_game') || path.endsWith('/heartbeat')) body = true;
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://127.0.0.1:4173/?lang=pl&pogoda=czysto&live=1#postac=Jam&kod=ANGELIKA');
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 240000 });
  await page.waitForFunction(() => !document.querySelector('.lm-on'), null, { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(1500);
  const g = (fn, arg) => page.evaluate(fn, arg);
  const stan = () => g(() => {
    const s = window.__game.scene.getScene('game');
    if (!s.mapView || s.city?.loch) return null;
    const d = s.mapView.diagnostics();
    const v = s.cameras.main.worldView;
    // Kadr pokryty: każdy kawałek w widoku ma już obrazek (nawet jeśli w tle liczy się nowszy).
    const C = 512, ch = s.mapView.chunks;
    let pokryty = true;
    for (let x = Math.floor(v.x / C); x <= Math.floor(v.right / C); x++) for (let y = Math.floor(v.y / C); y <= Math.floor(v.bottom / C); y++) { const c = ch.get(x + ',' + y); if (!c || !c.img.visible || c.paintedVer === undefined) pokryty = false; }
    return { zoom: s.cameras.main.zoomX, kawalki: d.chunks, wCzekaniu: d.pendingChunks, max: d.maxChunks, gotowy: !!s.firstViewReady?.(), pokryty, budynki: d.pendingBuildings, tile: !!s.city.ready({ x0: v.x, y0: v.y, x1: v.right, y1: v.bottom }), ladowanie: s.load.isLoading(), widok: Math.round(v.width) + 'x' + Math.round(v.height) };
  });
  const maxMap = async () => {};
  // Kolejka zadań w workerach: zliczamy wysłane i odebrane zlecenia.
  await g(() => {
    const W = window.Worker;
    window.__wys = 0; window.__odb = 0;
    // workery są już utworzone – podpinamy się przez prototyp
    const post = W.prototype.postMessage;
    W.prototype.postMessage = function (m, t) { if (m && m.ids) window.__wys++; if (!this.__nasluch) { this.__nasluch = true; this.addEventListener('message', (e) => { if (e.data && e.data.drzewa) window.__odb++; }); } return post.call(this, m, t); };
  });
  const wyniki = [];
  for (const krok of (process.env.KROKI || 'zwykly,zoom1,zoom2').split(',')) {
    const zoom = () => g(() => window.__game.scene.getScene('game').cameras.main.zoomX);
    const cel = krok === 'zwykly' ? 0 : krok === 'zoom1' ? 1 : 2;
    for (let t = 0; t < 8; t++) {
      const poz = await g(() => localStorage.getItem('exp-przyblizenie') || '0');
      if (Number(poz) === cel) break;
      await page.keyboard.press('KeyZ');
      await page.waitForTimeout(500);
    }
    await page.waitForTimeout(1500);
    for (let i = 0; i < RAZY; i++) {
      // przejdź w okolice Cyruliczej i znajdź zejście (podziemia albo krypta)
      await g(async () => {
        const s = window.__game.scene.getScene('game');
        const p = s.city.fromLatLon(51.2446, 22.5545);
        await s.city.ensure(p.x, p.y, 1200);
        s.player.setPosition(p.x, p.y);
      });
      await page.waitForFunction(() => (window.__game.scene.getScene('game').lochy?.lista ?? []).length > 0, null, { timeout: 60000 });
      await page.waitForTimeout(3000);
      if (process.env.DIAG) console.log('po teleporcie', JSON.stringify(await g(() => [window.__wys, window.__odb])));
      const w = await g(() => {
        const s = window.__game.scene.getScene('game');
        const k = s.lochy.lista.slice().sort((a, b) => Math.hypot(a.x - s.player.x, a.y - s.player.y) - Math.hypot(b.x - s.player.x, b.y - s.player.y))[0];
        s.player.setPosition(k.x, k.y + 10);
        return { x: k.x, y: k.y, rodzaj: k.rodzaj };
      });
      // Gracz dochodzi do klapy pieszo, więc okolica jest już narysowana: czekamy na to przed zejściem.
      await page.waitForFunction(() => window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 90000 }).catch(() => {});
      await page.waitForTimeout(500);
      await g((w) => { const s = window.__game.scene.getScene('game'); s.zejdzDoLochu(s.lochy.lista.find((q) => q.x === w.x && q.y === w.y)); }, w);
      await page.waitForFunction(() => window.__game.scene.getScene('game').city?.loch && window.__game.scene.isActive('game'), null, { timeout: 60000 });
      await page.waitForTimeout(2500);
      const wys0 = await g(() => [window.__wys, window.__odb]);
      if (process.env.DIAG) console.log('w lochu', JSON.stringify(wys0));
      await g(() => window.__game.scene.getScene('game').wyjdzZLochu());
      await page.waitForFunction(() => { const s = window.__game.scene.getScene('game'); return s.city && !s.city.loch && s.scene.isActive('game') && s.mapView; }, null, { timeout: 60000 });
      const t0 = Date.now();
      let pierwszy = null, najwiecejCzeka = 0, kadr = 0, pokrytyMs = null;
      const probki = [];
      while (Date.now() - t0 < 60000) {
        const st = await stan();
        if (st) {
          najwiecejCzeka = Math.max(najwiecejCzeka, st.wCzekaniu);
          if (!pierwszy) pierwszy = st;
          if (pokrytyMs === null && st.pokryty) pokrytyMs = Date.now() - t0;
          probki.push([Date.now() - t0, st.kawalki, st.wCzekaniu, st.budynki, st.tile, st.ladowanie, st.gotowy]);
          if (st.gotowy && st.wCzekaniu === 0) { kadr = Date.now() - t0; break; }
        }
        await page.waitForTimeout(250);
      }
      const wys = await g(() => [window.__wys, window.__odb]);
      const r = { krok, proba: i + 1, pokrytyPoMs: pokrytyMs, kadrCalyPoMs: kadr || null, najwiecejWCzekaniu: najwiecejCzeka, pierwszy, zlecenia: wys[0] - wys0[0], zlec_odebrane: wys[1] - wys0[1] };
      console.log(JSON.stringify(r));
      wyniki.push(r);
      await page.screenshot({ path: `work/lochy-powrot/${tag}-${krok}-${i + 1}.png` });
      if (process.env.DIAG) console.log('PRÓBKI [ms,kawałki,czeka,budynki,tile,load,gotowy]', JSON.stringify(probki.filter((_, j) => j % 12 === 0 || j === probki.length - 1)));
    }
  }
  console.log('błędy strony:', errors.length ? JSON.stringify(errors.slice(0, 3)) : 'brak');
  for (const r of wyniki) assert(r.kadrCalyPoMs !== null, `${r.krok}/${r.proba}: kadr nie wypełnił się w 60 s`);
if (process.env.MAKS_POKRYCIE_MS) for (const r of wyniki) assert(r.pokrytyPoMs !== null && r.pokrytyPoMs <= Number(process.env.MAKS_POKRYCIE_MS), `${r.krok}/${r.proba}: kadr pokryty dopiero po ${r.pokrytyPoMs} ms`);
  console.log('OK');
} finally {
  await browser.close();
}
