// Atlas bestiariusza, etap 3b – fala B (gekon, jeżozwierz, kamiennik, kozica, szpon stepowy, sęp, śnieżny wilk),
// kamiennik udający głaz, trop okazowy przy łowisku (wybór, ślady, okaz, nagroda raz dziennie), Księga.
// Uruchom: npm run build && node scripts/tests/browser-fala-b.mjs   (TELEFON=1)
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { preview } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const phone = process.env.TELEFON === '1', tag = phone ? 'tel' : 'pc';
const PORT = 4185;
const server = await preview({ build: { outDir: process.env.PREVIEW_OUTDIR || 'dist' }, preview: { host: '127.0.0.1', port: PORT, strictPort: true } });
const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE, args: ['--no-sandbox', '--enable-unsafe-swiftshader'], chromiumSandbox: false });
await mkdir('work/bestie', { recursive: true });
const context = await browser.newContext({ viewport: phone ? { width: 844, height: 390 } : { width: 1280, height: 800 }, isMobile: phone, hasTouch: phone, locale: 'pl-PL' });
await context.route('**/*.supabase.co/**', r => {
  const name = new URL(r.request().url()).pathname.split('/').pop(); let body = null;
  if (name === 'login') body = { token: 'fixture', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92,
    exp: 400, dead: false, age: 12, konto: true, save: { coins: 0, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 }, equip: { bron: 'kijek' } } } };
  if (['heartbeat', 'logout', 'log_error', 'save_game'].includes(name)) body = true;
  if (['game_content', 'school_quizzes', 'game_ports', 'kurier_wiesci', 'my_characters', 'game_stwory'].includes(name)) body = [];
  if (name === 'game_settings') body = {}; if (name === 'server_now') body = new Date().toISOString(); return r.fulfill({ json: body });
});
await context.addInitScript(() => { if (!sessionStorage.getItem('t')) { sessionStorage.setItem('t', '1'); localStorage.setItem('exp-bez-pajakow', '0'); } });
const page = await context.newPage(), errors = [];
page.on('pageerror', e => { errors.push(e.message); console.error(e.stack); });
const game = (fn, arg) => page.evaluate(fn, arg);
const czekaj = (fn, arg, ms = 15000) => page.waitForFunction(fn, arg, { timeout: ms });
// Otwarta łąka na Czechowie (blisko, ale z dala od budynków).
const [LAT, LON] = [51.2735, 22.5530];
try {
  await page.goto(`http://127.0.0.1:${PORT}/?lang=pl&pogoda=czysto&ostrosc=1&live=1&mieszkancy3d=0&stwory3d=0&scenki=0#postac=Jam&kod=ANGELIKA`);
  await page.waitForFunction(() => window.__game?.scene.getScene('game')?.player && document.getElementById('loading-map')?.hidden !== false, null, { timeout: 180000 });
  await game(([lat, lon]) => {
    const s = window.__game.scene.getScene('game');
    const t = s.toast.bind(s); window.__toasty = []; s.toast = (x, ms) => { window.__toasty.push(x); t(x, ms); };
    s.noHurtUntil = Infinity; s.protectUntil = Infinity; window.__session.immortal = true; s.fogView?.setVisible?.(false);
    // Czyste pole bez innych stworów (łowiska/gangi poza tym testem).
    for (const e of [...s.enemies]) e.destroy(); s.enemies = [];
    const p = s.city.fromLatLon(lat, lon);
    const w = s.city.reachableNear(p.x, p.y) ?? p;
    s.player.setPosition(w.x, w.y); s.cameras.main.centerOn(w.x, w.y); s.cameras.main.setZoom(5);
    window.__start = { x: w.x, y: w.y };
    window.__spawn = (kind, dx, dy) => {
      const e = s.spawnEnemy(w.x + dx, w.y + dy, undefined, kind);
      e.temp = true; e.lowiskoHome = { x: w.x + dx, y: w.y + dy, r: 200 };
      return e;
    };
  }, [LAT, LON]);
  await page.mouse.click(5, 5).catch(() => {});
  const czysc = () => game(() => { const s = window.__game.scene.getScene('game'); for (const e of [...s.enemies]) e.destroy(); s.enemies = []; for (const [e, ai] of s.wilki) { ai.destroy(); s.wilki.delete(e); } s.wSieci = null; s.player.setPosition(window.__start.x, window.__start.y); });



  // ---- plansza modeli fali B ----
  const rodzaje = ['gekon_cierniowy', 'jezozwierz', 'kamiennik', 'kozica', 'szpon_stepowy', 'sep', 'sniezny_wilk'];
  await game(r => { r.forEach((k, i) => { const e = window.__spawn(k, -70 + i * 22, -18); e.peaceful = true; e.mimikra = false; }); }, rodzaje);
  await czekaj(n => window.__game.scene.getScene('game').enemies.filter(e => String(e.texture.key).startsWith('chibi')).length >= n, rodzaje.length, 90000);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `work/bestie/${tag}-falab-plansza.png` });
  for (let i = 0; i < 40; i++) {
    if (await game(r => r.every(k => window.__game.scene.getScene('game').obrazStwora(k)), rodzaje)) break;
    await page.waitForTimeout(500);
  }
  await game(r => {
    const s = window.__game.scene.getScene('game'), d = document.createElement('div');
    d.id = 'plansza'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#d8c8a0;display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:center;gap:24px;padding:30px;font:13px sans-serif';
    for (const k of r) { const u = s.obrazStwora(k); const f = document.createElement('figure'); f.style.cssText = 'margin:0;text-align:center';
      const im = new Image(); im.src = u; im.onload = () => { im.style.width = im.naturalWidth * 3 + 'px'; }; im.style.imageRendering = 'pixelated';
      f.append(im, Object.assign(document.createElement('figcaption'), { textContent: k })); d.append(f); }
    document.body.append(d);
  }, rodzaje);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `work/bestie/${tag}-falab-modele.png` });
  await game(() => document.getElementById('plansza').remove());
  await czysc();

  // ---- Kamiennik: stoi jak głaz, wstaje, gdy bohater podejdzie ----
  await game(() => { window.__k = window.__spawn('kamiennik', 40, 0); });
  await czekaj(() => window.__k.mimikra && String(window.__k.texture.key).startsWith('chibi'), null, 30000);
  await page.waitForTimeout(600);
  await page.screenshot({ path: `work/bestie/${tag}-glaz.png` });
  await game(() => { const s = window.__game.scene.getScene('game'); s.player.setPosition(window.__k.x - 4, window.__k.y); });
  await czekaj(() => window.__toasty.some(t => /Głaz/.test(t)), null, 20000);
  await czekaj(() => !window.__k.mimikra, null, 5000);
  await page.waitForTimeout(800);
  await page.screenshot({ path: `work/bestie/${tag}-kamiennik.png` });
  console.log('Kamiennik: głaz wstał');
  await czysc();

  // ---- Role fali B: każdy zaczyna swój atak z zapowiedzią na sobie ----
  for (const [k, atak] of [['jezozwierz', 'szarza'], ['kozica', 'szarza'], ['szpon_stepowy', null], ['sep', null], ['gekon_cierniowy', null], ['sniezny_wilk', null]]) {
    await game(k => { const s = window.__game.scene.getScene('game'); window.__x = window.__spawn(k, 16, 0); window.__x.lastProvokedAt = s.time.now; }, k);
    await czekaj(a => { const ai = window.__game.scene.getScene('game').wilki.get(window.__x); return ai?.stan === 'zapowiedz' && (!a || ai.atak === a); }, atak, 30000)
      .catch(async (e) => { console.log('STAN', k, JSON.stringify(await game(() => { const s = window.__game.scene.getScene('game'), ai = s.wilki.get(window.__x), x = window.__x; return { ai: !!ai, stan: ai?.stan, atak: ai?.atak, naFlance: ai?.naFlance, d: Math.hypot(x.x - s.player.x, x.y - s.player.y) / 1.92, act: x.active, vis: x.visible }; }))); throw e; });
    await page.waitForTimeout(250);
    await page.screenshot({ path: `work/bestie/${tag}-${k}-atak.png` });
    console.log(k, 'zapowiedź:', await game(() => window.__game.scene.getScene('game').wilki.get(window.__x).atak));
    await czysc();
  }

  // ---- Trop okazowy: znajdź łowisko z tropem w okolicy ----
  const trop = await game(async () => {
    const s = window.__game.scene.getScene('game'), c = s.city, L = s.lowiska, T = s.tropOkazowy;
    if (!L || !T) return null;
    const K = L.komorkaPx, cx0 = Math.floor(s.player.x / K), cy0 = Math.floor(s.player.y / K);
    for (let r = 0; r <= 5; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const x = (cx0 + dx + 0.5) * K, y = (cy0 + dy + 0.5) * K;
      await c.ensure(x, y, K * 1.2);
      L.zaplanuj(cx0 + dx, cy0 + dy);
      for (const l of L.lowiska) {
        if (l.park) continue;
        s.player.setPosition(l.x, l.y);
        T.next = 0; T.update(l.x, l.y, s.time.now + 1e9);
        const t = T.lista.find(q => q.id === l.id && q.stan === 'czeka');
        if (t) return { id: t.id, kind: t.kind, start: t.start, slady: t.slady, final: t.final, l: { x: l.x, y: l.y, r: l.r } };
      }
    }
    return null;
  });
  console.log('Trop:', JSON.stringify(trop && { id: trop.id, kind: trop.kind, sladow: trop.slady.length }));
  assert.ok(trop, 'jest łowisko z tropem okazowym');
  await game(t => { const s = window.__game.scene.getScene('game'); for (const e of [...s.enemies]) e.destroy(); s.enemies = []; s.player.setPosition(t.start.x, t.start.y + 14); s.cameras.main.centerOn(t.start.x, t.start.y); s.tropOkazowy.next = 0; }, trop);
  await czekaj(() => window.__toasty.some(t => /wielkie ślady/i.test(t)), null, 20000)
    .catch(async (e) => { console.log('TROP', JSON.stringify(await game(id => { const s = window.__game.scene.getScene('game'), t = s.tropOkazowy.lista.find(q => q.id === id); return { stan: t?.stan, pod: t?.podpowiedziany, obr: t?.obrazy.length, d: t && Math.hypot(t.start.x - s.player.x, t.start.y - s.player.y) / 1.92, next: s.tropOkazowy.next, now: s.time.now, paused: !s.sys.isActive(), toasty: window.__toasty.slice(-4) }; }, trop.id))); throw e; });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `work/bestie/${tag}-trop-start.png` });
  const cel = await game(() => { const s = window.__game.scene.getScene('game'); return s.tropOkazowy.cele(s.player.x, s.player.y).map(c => c.label); });
  assert.ok(cel.length === 1, 'AKCJA przy śladach');
  await game(() => { const s = window.__game.scene.getScene('game'); const d = s.dialog.bind(s); s.dialog = (r) => { window.__dlg = r; d(r); }; s.tropOkazowy.cele(s.player.x, s.player.y)[0].run(); });
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `work/bestie/${tag}-trop-wybor.png` });
  // Enter: dopisuje tekst, przewija strony, a na końcu wybiera pierwszy przycisk („Idę tropem okazowym”).
  for (let i = 0; i < 12 && !(await game(() => window.__game.scene.getScene('game').sys.isActive())); i++) { await page.keyboard.press('Enter'); await page.waitForTimeout(700); }
  assert.equal(await game(id => window.__game.scene.getScene('game').tropOkazowy.lista.find(q => q.id === id).stan, trop.id), 'idzie', 'wybrany trop okazowy');
  // Idź po śladach (przeskoki na kolejne znaki).
  for (const p of [...trop.slady, trop.final]) {
    await game(p => { const s = window.__game.scene.getScene('game'); s.player.setPosition(p.x, p.y + 4); s.cameras.main.centerOn(p.x, p.y); s.tropOkazowy.next = 0; }, p);
    await page.waitForTimeout(700);
  }
  await czekaj(() => window.__game.scene.getScene('game').enemies.some(e => e.okaz), null, 20000)
    .catch(async (e) => { console.log('OKAZ?', JSON.stringify(await game(id => { const s = window.__game.scene.getScene('game'), t = s.tropOkazowy.lista.find(q => q.id === id); return { stan: t?.stan, krok: t?.krok, n: t?.slady.length, dFin: t && Math.hypot(t.final.x - s.player.x, t.final.y - s.player.y) / 1.92, aktywna: s.sys.isActive(), toasty: window.__toasty.slice(-5) }; }, trop.id))); throw e; });
  const okaz = await game(() => { const e = window.__game.scene.getScene('game').enemies.find(e => e.okaz); window.__okaz = e; return { kind: e.kindId, hp: e.hp, nazwa: e.nazwaWalki, nagroda: e.getData('nagroda') }; });
  console.log('Okaz:', JSON.stringify(okaz));
  assert.ok(okaz.nagroda === 3 && /Okaz/.test(okaz.nazwa));
  await game(() => { const s = window.__game.scene.getScene('game'); s.player.setPosition(window.__okaz.x - 12, window.__okaz.y); s.cameras.main.centerOn(window.__okaz.x, window.__okaz.y); });
  await czekaj(() => String(window.__okaz.texture.key).startsWith('chibi'), null, 30000);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `work/bestie/${tag}-okaz.png` });
  const exp0 = await game(() => window.__session.exp);
  await game(() => { const s = window.__game.scene.getScene('game'), e = window.__okaz; if (e.hit(new e.home.constructor(e.x - 5, e.y), s.time.now, e.hp + 10, { bohater: true })) s.onEnemyKilled(e); });
  await czekaj(() => window.__toasty.some(t => /Okaz pokonany/.test(t)), null, 15000);
  const po = await game(id => ({ exp: window.__session.exp, daily: window.__session.daily['okaz:' + id] }), trop.id);
  console.log('Po okazie: EXP +', po.exp - exp0, 'zapis', JSON.stringify(po.daily));
  assert.ok(po.daily && po.exp - exp0 > 0);
  await game(t => { const s = window.__game.scene.getScene('game'); s.player.setPosition(t.start.x, t.start.y + 14); s.tropOkazowy.next = 0; s.tropOkazowy.update(s.player.x, s.player.y, s.time.now + 1e9); }, trop);
  assert.equal((await game(() => { const s = window.__game.scene.getScene('game'); return s.tropOkazowy.cele(s.player.x, s.player.y).length; })), 0, 'po okazie dziś bez tropu');
  console.log('Trop okazowy: OK');

  // ---- Księga ----
  await game(() => { const s = window.__game.scene.getScene('game'); for (const k of ['gekon_cierniowy', 'kamiennik', 'sep']) window.__session.stats.widziane = { ...(window.__session.stats.widziane ?? {}), [k]: 1 }; });
  await page.keyboard.press('c');
  await page.waitForSelector('#character [data-strona="stwory"]', { timeout: 10000 });
  await page.click('#character [data-strona="stwory"]');
  await page.waitForTimeout(2500);
  const karty = await page.$$eval('#character .ks-card', c => c.length);
  console.log('Księga: kart', karty);
  assert.ok(karty >= 39);
  await page.evaluate(() => { const c = [...document.querySelectorAll('#character .ks-card')].find(x => /Kamiennik/.test(x.textContent)); c?.scrollIntoView({ block: 'center' }); });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `work/bestie/${tag}-falab-ksiega.png` });
  assert.ok(errors.length === 0, errors.join('\n'));
  console.log('OK', tag);
} finally {
  await browser.close(); await server.close();
}
