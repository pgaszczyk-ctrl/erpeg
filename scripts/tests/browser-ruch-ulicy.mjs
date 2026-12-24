// Street traffic in the real game: in every single frame nobody pops up in the picture, vanishes from it or spins on
// the spot; after dark people walk to a door and thin out in the mist. Build with VITE_TEST=1, then `npx vite preview`.
// Playwright, synthetic login, no live RPC. PORT, TELEFON=1 [PION=1], MIASTO=berlin, SEK=40, TYLKO_CZAS=1 (cost only,
// also on an older build), BEZ_NOCY=1. WOZ=1 MIEJSCE=51.24845,22.56602 = follow a wagon and a scooter instead. Pictures: work/ruch-ulicy.
import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { PORT = 4173, MIASTO = 'lublin' } = process.env, TELEFON = process.env.TELEFON === '1', SEK = +(process.env.SEK || 40);
const LL = { lublin: [51.24779, 22.56205], berlin: [52.5180, 13.4000], singapur: [1.2840, 103.8510], krakow: [50.0614, 19.9372] }[MIASTO];
if (process.env.MIEJSCE) LL.splice(0, 2, ...process.env.MIEJSCE.split(',').map(Number));
const sample = await readFile(`data/world-sample/${MIASTO}.pmtiles`);
const nazwa = `${MIASTO}-${TELEFON ? process.env.PION ? 'pion' : 'tel' : 'pc'}`;
await mkdir('work/ruch-ulicy', { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE || undefined, args: ['--no-sandbox', '--disable-webgl'] });
const ctx = await browser.newContext(TELEFON
  ? { viewport: process.env.PION ? { width: 390, height: 844 } : { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'pl-PL' }
  : { viewport: { width: 1280, height: 720 }, locale: 'pl-PL' });
const save = { wersjaExp: 2, coins: 140, bag: [], story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 }, tu: { m: `w:${LL[0].toFixed(4)},${LL[1].toFixed(4)}`, x: 0, y: 0, s: 1.92 } };
await ctx.route('**/*', (r) => new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort());
await ctx.routeWebSocket('**/*', (ws) => ws.close());
await ctx.route('**/*.supabase.co/**', (r) => {
  const n = new URL(r.request().url()).pathname.split('/').pop();
  let body = null;
  if (n === 'login') body = { token: 't', player: { name: 'Jam', idik: 'LOCALXYZ', start_place: 'x', start_x: 7600, start_y: 6400, map_scale: 1.92, save, exp: '450', dead: false, age: 12, konto: true, immortal: false } };
  if (/game_content|school_quizzes|game_ports|kurier_wiesci|my_characters/.test(n)) body = [];
  if (n === 'game_settings') body = {};
  if (n === 'server_now') body = new Date().toISOString();
  if (n === 'weather') body = { cell: 'test', at: new Date().toISOString(), h: [] };
  if (['heartbeat', 'save_game', 'save_game_v2', 'logout', 'log_error'].includes(n)) body = true;
  return r.fulfill({ json: body });
});
await ctx.route((u) => u.pathname.endsWith('/sample.pmtiles'), (route) => {
  const m = /bytes=(\d+)-(\d+)/.exec(route.request().headers().range ?? '');
  if (!m) return route.fulfill({ status: 200, body: sample });
  const a = +m[1], b = Math.min(+m[2], sample.length - 1);
  return route.fulfill({ status: 206, body: sample.subarray(a, b + 1), headers: { 'Content-Range': `bytes ${a}-${b}/${sample.length}`, 'Accept-Ranges': 'bytes' } });
});
const errs = [];
try {
  const p = await ctx.newPage();
  p.on('pageerror', (e) => { console.error(e.message); errs.push(e.message); });
  await p.addInitScript(() => { try { localStorage.setItem('exp-postac', JSON.stringify({ name: 'Jam', code: 'LOCALXYZ' })); localStorage.setItem('exp-instalacja-proponowana', '1'); } catch { /* */ } });
  await p.goto(`http://127.0.0.1:${PORT}/?wysokoscSlonca=40&pora=lato&lang=pl&ostrosc=1&pogoda=czysto&slonce=0&world=http://127.0.0.1:${PORT}/sample.pmtiles`);
  const go = p.locator('#menu .m-device button', { hasText: 'Jam' });
  await go.waitFor({ timeout: 90000 });
  await p.waitForTimeout(1500);
  await p.evaluate(() => document.querySelectorAll('dialog#instalacja').forEach((d) => d.remove()));
  await (TELEFON ? go.tap() : go.click());
  await p.waitForFunction(() => window.__game?.scene.isActive('game') && document.getElementById('loading-map')?.hidden !== false, null, { timeout: 120000 });
  await p.waitForTimeout(2000);
  await p.evaluate((tylkoCzas) => {
    const g = window.g = window.__game.scene.getScene('game');
    for (const e of g.enemies) e.peaceful = true;
    g.player.drain = () => {}; g.player.hurt = () => {};
    // Cost of the people, riders and wagons per frame, in the same places in every build.
    const w = window.wynik = { klatki: 0, czas: {}, bledy: [], ludzi: 0, jadacych: 0, wozow: 0, widziani: [], domy: 0, rozplywa: 0, poz: 0 };
    const mierz = (o, m, n) => { if (!o) return; const f = o[m]; o[m] = function (...a) { const t = performance.now(); try { return f.apply(this, a); } finally { w.czas[n] = (w.czas[n] ?? 0) + performance.now() - t; } }; };
    mierz(g, 'updatePeople', 'ludzie'); mierz(g, 'ulica', 'rowery'); mierz(g.karawany, 'update', 'wozy'); mierz(g.ludzieChibi, 'update', 'obrazy');
    const sz = g.folk.szukajDomu; if (sz) g.folk.szukajDomu = function (...a) { const r = sz.apply(this, a); w.szukalo = (w.szukalo ?? 0) + 1; if (r) w.znalazlo = (w.znalazlo ?? 0) + 1; return r; };
    let dawne = null, ost = g.time.now, qw = '', kam = null;
    w.skokiKadru = [];
    g.events.on('postupdate', () => {
      const v = g.cameras.main.worldView, now = g.time.now, dt = Math.max(1 / 60, (now - ost) / 1000);
      ost = now; w.klatki++;
      const teraz = new Map();
      const dodaj = (id, img, yaw) => { if (img?.active) teraz.set(id, { x: img.x, y: img.y, a: img.visible ? img.alpha : 0, yaw, w: img.x > v.x && img.x < v.right && img.y > v.y && img.y < v.bottom }); };
      for (const f of g.folk.active) { const s = f.sprite && g.ludzieChibi.sloty.get(f.sprite); if (s && !f.away) dodaj('pieszy ' + f.id, s.img, s.yaw); w.rozplywa ||= +!!(f.gone && f.sprite?.alpha > 0 && f.sprite.alpha < 1); }
      for (const r of g.rowerzysci.lista) dodaj('jadacy ' + (r.id ?? r.pas.id), g.obrazy.obiekty.get(r.id ?? r.pas.id)?.img, r.kat);
      for (const c of g.karawany?.active ?? []) { c.nr ??= Math.random(); dodaj('woz ' + c.nr, c.img, c.yaw); }
      w.ludzi += g.folk.active.size; w.jadacych += g.rowerzysci.lista.length; w.wozow += g.karawany?.active.length ?? 0;
      w.domy = Math.max(w.domy, [...g.folk.active].filter((f) => f.wDomu && f.gone).length);
      if (!tylkoCzas && dawne) {
        // The picture itself jumped (a teleport by this test, the hero freed from a wall, another zoom): not their doing.
        const k = { x: v.centerX, y: v.centerY, w: v.width }, przeskok = kam && (Math.hypot(k.x - kam.x, k.y - kam.y) > 30 || Math.abs(k.w - kam.w) > 20);
        if (przeskok) { w.skokiKadru.push([Math.round(k.x - kam.x), Math.round(k.y - kam.y), Math.round(k.w - kam.w), Math.round(g.player.x), Math.round(g.player.y)]); dawne = teraz; }
        kam = k;
        const skok = 0.12 + dt / 0.45, q = [v.width, g.kameraTerenu?.quarter].join();
        for (const [id, t] of teraz) {
          const d = dawne.get(id);
          if (t.w && t.a - (d?.a ?? 0) > skok) w.bledy.push(`${id} wyskakuje ${(d?.a ?? 0).toFixed(2)} → ${t.a.toFixed(2)} dt ${dt.toFixed(3)}`);
          if (d?.w && t.w && d.a - t.a > skok) w.bledy.push(`${id} gaśnie ${d.a.toFixed(2)} → ${t.a.toFixed(2)} dt ${dt.toFixed(3)}`);
          if (d?.w && t.w && t.a > 0.3) {
            const o = Math.abs(Math.atan2(Math.sin(t.yaw - d.yaw), Math.cos(t.yaw - d.yaw)));
            if (o > 7.2 * Math.max(dt, 0.05) + 0.02 && !/uciek/.test(id)) w.bledy.push(`${id} obrót ${o.toFixed(2)} dt ${dt.toFixed(3)}`);
          }
        }
        if (q === qw) for (const [id, d] of dawne) if (d.w && d.a > 0.15 && !teraz.has(id)) w.bledy.push(`${id} znika przy ${d.a.toFixed(2)}`);
        qw = q;
      }
      dawne = teraz;
    });
  }, process.env.TYLKO_CZAS === '1');
  const wynik = () => p.evaluate(() => ({ ...wynik, czas: Object.fromEntries(Object.entries(wynik.czas).map(([k, v]) => [k, +(v / wynik.klatki).toFixed(3)])), ludzi: +(wynik.ludzi / wynik.klatki).toFixed(1), jadacych: +(wynik.jadacych / wynik.klatki).toFixed(2), wozow: +(wynik.wozow / wynik.klatki).toFixed(2) }));
  // Stand, then walk along, there and back.
  await p.waitForTimeout(SEK * 400);
  await p.screenshot({ path: `work/ruch-ulicy/${nazwa}-stoi.png` });
  for (const k of ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp']) { await p.keyboard.down(k); await p.waitForTimeout(SEK * 150); await p.keyboard.up(k); }
  await p.screenshot({ path: `work/ruch-ulicy/${nazwa}-idzie.png` });
  let w = await wynik();
  console.log(nazwa, 'dzień', JSON.stringify({ ...w, bledy: w.bledy.length, skokiKadru: w.skokiKadru?.slice(0, 6) }));
  if (process.env.TYLKO_CZAS === '1') process.exit(0);
  assert.deepEqual(w.bledy.slice(0, 8), []);
  if (process.env.WOZ === '1') {
    await p.waitForFunction(() => g.karawany.active.length && g.karawany.active[0].img, null, { timeout: 60000 });
    const j = await p.evaluate(async () => {
      const c = g.karawany.active[0], t = setInterval(() => { g.player.setPosition(c.x + 24, c.y + 26); }, 16);
      let m = 0, x = c.x, y = c.y;
      const u = setInterval(() => { m += Math.hypot(c.x - x, c.y - y); x = c.x; y = c.y; }, 100);
      await new Promise((d) => setTimeout(d, 25000));
      clearInterval(t); clearInterval(u);
      return { jest: g.karawany.active.includes(c), m: Math.round(m / 1.92), koniec: !!c.route.end, zapas: Math.round(c.route.poses.length - c.s), v: +c.v.toFixed(1) };
    });
    await p.screenshot({ path: `work/ruch-ulicy/${nazwa}-woz.png` });
    console.log(nazwa, 'wóz', JSON.stringify(j));
    assert.ok(j.jest);
    w = await wynik();
    assert.deepEqual(w.bledy.slice(0, 8), []);
    await p.evaluate(() => { g.rowerzysci.numer = 3; g.rowerzysci.lista.length = 0; g.rowerzysci.nastepny = 0; });
    await p.waitForFunction(() => g.rowerzysci.lista.some((r) => r.typ === 'hulajnoga'), null, { timeout: 60000 });
    await p.evaluate(() => { const r = g.rowerzysci.lista.find((r) => r.typ === 'hulajnoga'); setInterval(() => g.player.setPosition(r.x + 14, r.y + 12), 16); });
    await p.waitForTimeout(3500);
    await p.screenshot({ path: `work/ruch-ulicy/${nazwa}-hulajnoga.png` });
    w = await wynik();
    console.log(JSON.stringify(w));
    assert.deepEqual(errs, []);
    console.log('PASS', nazwa, 'wóz i hulajnoga');
    process.exit(0);
  }
  // Follow a rider for a while: it must stay.
  await p.waitForFunction(() => g.rowerzysci.lista.length, null, { timeout: 30000 }).catch(() => {});
  const sledz = await p.evaluate(async () => {
    const r = g.rowerzysci.lista[0];
    if (!r) return null;
    const od = r.droga, t = setInterval(() => { g.player.setPosition(r.x + 10, r.y + 8); }, 16);
    await new Promise((d) => setTimeout(d, 12000));
    const jest = g.rowerzysci.lista.includes(r);
    window.sledzony = r;
    setTimeout(() => clearInterval(t), 1500);
    return { typ: r.typ, jest, m: Math.round((r.droga - od) / 1.92) };
  });
  await p.screenshot({ path: `work/ruch-ulicy/${nazwa}-sledzi.png` });
  console.log(nazwa, 'śledzony', JSON.stringify(sledz));
  if (sledz) assert.ok(sledz.jest);
  w = await wynik();
  assert.deepEqual(w.bledy.filter((b) => !b.startsWith('jadacy')).slice(0, 8), []);
  if (process.env.BEZ_NOCY !== '1') {
    // Among people: where most of them are within sight of one another.
    await p.evaluate(() => {
      const l = [...g.folk.active].filter((f) => f.role !== 'gazeciarz'), blisko = (a) => l.filter((b) => Math.hypot(a.x - b.x, a.y - b.y) < 130).length;
      const f = l.sort((a, b) => blisko(b) - blisko(a))[0], q = f && g.city.reachableNear(f.x, f.y);
      if (q) g.player.setPosition(q.x, q.y - 5);
    });
    await p.waitForTimeout(4000);
    const widac = await p.evaluate(() => [...g.folk.active].filter((f) => f.sprite?.visible).length);
    const bylo = await p.evaluate(() => {
      const u = new URL(location.href); u.searchParams.set('wysokoscSlonca', '-10'); history.replaceState(null, '', u);
      wynik.bledy.length = 0;
      return g.folk.active.size;
    });
    let zdjecie = false;
    for (let i = 0; i < 52; i++) {
      await p.waitForTimeout(1000);
      if (!zdjecie && await p.evaluate(() => { const f = [...g.folk.active].find((f) => f.gone && f.sprite?.visible && f.sprite.alpha > 0.2 && f.sprite.alpha < 0.8); return !!f; })) { zdjecie = true; await p.screenshot({ path: `work/ruch-ulicy/${nazwa}-dom.png` }); }
    }
    w = await wynik();
    const jest = await p.evaluate(() => [...g.folk.active].filter((f) => !f.gone && f.role !== 'gazeciarz').length);
    console.log(nazwa, 'noc', JSON.stringify({ widac, bylo, ...(await p.evaluate(() => ({ szukalo: wynik.szukalo ?? 0, znalazlo: wynik.znalazlo ?? 0 }))), jest, domy: w.domy, rozplywa: w.rozplywa, bledy: w.bledy.length }));
    assert.deepEqual(w.bledy.slice(0, 8), []);
    if (widac > 3) assert.ok(w.domy > 0, 'somebody in sight went into a house');
    assert.ok(jest < bylo / 2, 'the street empties after dark');
    await p.screenshot({ path: `work/ruch-ulicy/${nazwa}-noc.png` });
  }
  assert.deepEqual(errs, []);
  console.log('PASS', nazwa);
} finally { await browser.close(); }
