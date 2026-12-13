// Atlas bestiariusza, etap 4 – polskie legendy (Borowy, Baba Wodna, Południca, Licho): plansza postaci, miejsce legendy
// przy łowisku w Lublinie, ślad + podpowiedź, „próba znaków” (dobry znak → spokojna legenda i nagroda raz dziennie,
// zły znak → legenda atakuje), Klątwa z ikoną przy portrecie (udar / pech), mikstura zdejmuje klątwę, Księga.
// Uruchom: npm run build && node scripts/tests/browser-legendy.mjs   (TELEFON=1)
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { preview } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const phone = process.env.TELEFON === '1', tag = phone ? 'tel' : 'pc';
const PORT = 4187;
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



  await game(() => {
    const s = window.__game.scene.getScene('game');
    window.__dialogi = []; const orig = s.dialog.bind(s);
    s.dialog = (req) => { window.__dialogi.push({ title: req.title, text: req.text, buttons: req.buttons }); window.__ostatni = req; return orig(req); };
    Object.defineProperty(window, '__legendy', { configurable: true, get: () => window.__game.scene.getScene('game').legendy });
    window.__legendy.wymus = { upal: true, noc: true };
  });
  const wybierz = async (szukaj) => {
    await czekaj(() => window.__game.scene.getScene('ui').dialogBox && window.__ostatni, null, 15000);
    const d = await game(() => ({ title: window.__ostatni.title, buttons: window.__ostatni.buttons }));
    const i = typeof szukaj === 'number' ? szukaj : d.buttons.findIndex((b) => szukaj.test(b));
    assert.ok(i >= 0, `przycisk ${szukaj} w ${JSON.stringify(d.buttons)}`);
    await page.waitForTimeout(400);
    await game((i) => { const req = window.__ostatni; window.__ostatni = null; window.__game.scene.getScene('ui').closeDialog?.(); window.__game.scene.resume('game'); req.onChoose(i); }, i);
    await page.waitForTimeout(400);
    return d;
  };

  // ---- plansza postaci legend ----
  const rodzaje = ['borowy', 'baba_wodna', 'poludnica', 'licho'];
  await game(r => { r.forEach((k, i) => { const e = window.__spawn(k, -40 + i * 26, -18); e.peaceful = true; }); }, rodzaje);
  await czekaj(n => window.__game.scene.getScene('game').enemies.filter(e => String(e.texture.key).startsWith('chibi')).length >= n, rodzaje.length, 90000);
  for (let i = 0; i < 40; i++) { if (await game(r => r.every(k => window.__game.scene.getScene('game').obrazStwora(k)), rodzaje)) break; await page.waitForTimeout(500); }
  await game(r => {
    const s = window.__game.scene.getScene('game'), d = document.createElement('div');
    d.id = 'plansza'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#d8c8a0;display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:center;gap:30px;padding:30px;font:13px sans-serif';
    for (const k of r) { const u = s.obrazStwora(k); const f = document.createElement('figure'); f.style.cssText = 'margin:0;text-align:center';
      const im = new Image(); im.src = u; im.onload = () => { im.style.width = im.naturalWidth * 3 + 'px'; }; im.style.imageRendering = 'pixelated';
      f.append(im, Object.assign(document.createElement('figcaption'), { textContent: k })); d.append(f); }
    document.body.append(d);
  }, rodzaje);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `work/bestie/${tag}-legendy-modele.png` });
  await game(() => document.getElementById('plansza').remove());
  await czysc();

  // ---- miejsca legend wokół Lublina ----
  const znalezione = await game(async () => {
    const s = window.__game.scene.getScene('game'), c = s.city, L = s.lowiska, G = window.__legendy;
    const K = L.komorkaPx, cx0 = Math.floor(s.player.x / K), cy0 = Math.floor(s.player.y / K);
    const typy = {};
    for (let r = 0; r <= 8; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const x = (cx0 + dx + 0.5) * K, y = (cy0 + dy + 0.5) * K;
      await c.ensure(x, y, K * 1.2);
      L.zaplanuj(cx0 + dx, cy0 + dy);
      for (const l of L.lowiska) { if (l.park) continue; s.player.setPosition(l.x, l.y); G.next = 0; G.update(l.x, l.y, s.time.now + 1e9); }
    }
    for (const m of G.lista) if (m.stan === 'czeka' && !typy[m.legenda]) typy[m.legenda] = { id: m.id, legenda: m.legenda, start: m.start, fork: m.fork, final: m.final, znaki: m.znaki.map(z => ({ p: z.p, dobry: z.dobry, nr: z.nr })) };
    return { ile: G.lista.length, typy };
  });
  console.log('Miejsca legend:', znalezione.ile, Object.keys(znalezione.typy).join(', '));
  assert.ok(znalezione.ile > 0, 'w okolicy są miejsca legend');

  const idz = async (p, dy = 4) => { await game(([p, dy]) => { const s = window.__game.scene.getScene('game'); s.player.setPosition(p.x, p.y + dy); s.cameras.main.centerOn(p.x, p.y); window.__legendy.next = 0; }, [p, dy]); await page.waitForTimeout(700); };
  const cel = (prefix) => game((pre) => { const s = window.__game.scene.getScene('game'); const t = window.__legendy.cele(s.player.x, s.player.y).find(c => c.id.startsWith(pre)); if (t) { t.run(); return t.label; } return null; }, prefix);

  // Pełna próba – dobry znak (spokojna legenda i nagroda), potem drugie miejsce – zły znak (walka, klątwa).
  const kolejnosc = ['borowy', 'baba_wodna', 'poludnica', 'licho'].filter(k => znalezione.typy[k]);
  for (const [i, m] of kolejnosc.map((k, i) => [i, znalezione.typy[k]])) {
    const dobry = i % 2 === 0;
    console.log('== legenda', m.legenda, dobry ? '(dobry znak)' : '(zły znak)');
    await czysc();
    await idz(m.start, 14);
    await czekaj(() => window.__toasty.length && window.__toasty.slice(-3).some(t => /…/.test(t)), null, 15000);
    await page.waitForTimeout(800);
    await page.screenshot({ path: `work/bestie/${tag}-legenda-${m.legenda}-slad.png` });
    await idz(m.start, 2);
    assert.ok(await cel('legenda:' + m.id), 'AKCJA przy śladzie');
    await page.waitForTimeout(1200);
    if (dobry) await page.screenshot({ path: `work/bestie/${tag}-legenda-${m.legenda}-wstep.png` });
    await wybierz(0);
    await idz(m.fork, 10);
    await page.waitForTimeout(800);
    await page.screenshot({ path: `work/bestie/${tag}-legenda-${m.legenda}-znaki.png` });
    const z = m.znaki.find(z => z.dobry === dobry);
    await idz(z.p, 3);
    assert.ok(await cel(`legenda:${m.id}:znak:${z.nr}`), 'AKCJA przy znaku');
    await wybierz(0);
    assert.equal(await game(id => window.__legendy.lista.find(q => q.id === id).stan, m.id), dobry ? 'droga' : 'gniew');
    await idz(m.final, 30);
    await czekaj(id => !!window.__legendy.lista.find(q => q.id === id).aktor, m.id, 15000);
    await game(() => { window.__legendaE = window.__game.scene.getScene('game').enemies.find(e => e.getData('legenda')); });
    await czekaj(() => String(window.__legendaE.texture.key).startsWith('chibi'), null, 30000);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `work/bestie/${tag}-legenda-${m.legenda}-final.png` });
    const spokojna = await game(() => !!window.__legendaE.peaceful);
    assert.equal(spokojna, dobry, 'dobry znak = spokojna legenda, zły = atakuje');
    if (dobry) {
      const exp0 = await game(() => window.__session.exp);
      await game(() => { const s = window.__game.scene.getScene('game'), e = window.__legendaE; s.player.setPosition(e.x, e.y + 14); });
      await page.waitForTimeout(500);
      assert.ok(await cel('legenda:' + m.id + ':rozmowa'), 'rozmowa z legendą');
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `work/bestie/${tag}-legenda-${m.legenda}-rozmowa.png` });
      await wybierz(0);
      if (m.legenda === 'poludnica') {
        const d = await game(() => window.__ostatni?.buttons ?? []);
        const dobre = ['Pokrzywa', 'W samo południe', 'Z mąki ze zboża', 'Odpoczywa w cieniu i pije wodę', 'Słońce'];
        await wybierz(new RegExp('^(' + dobre.join('|') + ')$'));
        console.log('pytanie Południcy', JSON.stringify(d));
      }
      if (m.legenda === 'baba_wodna') await page.waitForTimeout(3600);
      if (m.legenda !== 'licho') await czekaj(() => window.__ostatni && /EXP/.test(window.__ostatni.text), null, 15000);
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `work/bestie/${tag}-legenda-${m.legenda}-nagroda.png` });
      const po = await game(id => ({ exp: window.__session.exp, daily: window.__session.daily['legenda:' + id] }), m.id);
      console.log('nagroda: EXP +', po.exp - exp0, JSON.stringify(po.daily));
      assert.ok(po.daily && (m.legenda === 'licho' || po.exp > exp0));
      if (await game(() => !!window.__ostatni)) await wybierz(0);
    } else {
      // Zła droga: legenda atakuje; trafienie z klątwą – ikona przy portrecie; mikstura ją zdejmuje.
      await game(() => { const s = window.__game.scene.getScene('game'); s.noHurtUntil = 0; s.protectUntil = 0; window.__session.immortal = true; const e = window.__legendaE; s.player.setPosition(e.x + 10, e.y); });
      if (m.legenda === 'licho' || m.legenda === 'poludnica') {
        await czekaj(() => !!document.getElementById('klatwa-ikona'), null, 40000);
        await page.waitForTimeout(400);
        await page.screenshot({ path: `work/bestie/${tag}-klatwa.png` });
        console.log('Klątwa:', await game(() => document.getElementById('klatwa-ikona').title));
        await game(() => { const s = window.__game.scene.getScene('game'); s.zdejmijKlatwe(); });
        assert.ok(!(await game(() => !!document.getElementById('klatwa-ikona'))), 'klątwa zdjęta');
      }
      const exp0 = await game(() => window.__session.exp);
      const zab = await game(() => { const s = window.__game.scene.getScene('game'), e = window.__legendaE; const hp0 = e.hp; let k = false;
        for (let i = 0; i < 6 && !k && !e.isDead; i++) { k = e.hit(new e.home.constructor(e.x - 5, e.y), s.time.now + i * 1000, e.hp + 10, { bohater: true }); if (k) s.onEnemyKilled(e); }
        return { k, hp0, hp: e.hp, dead: e.isDead, akt: window.__legendy.lista.find(q => q.aktor === e)?.id }; });
      console.log('zabicie', JSON.stringify(zab));
      await czekaj(id => window.__legendy.lista.find(q => q.id === id).stan === 'po', m.id, 10000);
      const po = await game(id => ({ exp: window.__session.exp, daily: window.__session.daily['legenda:' + id] }), m.id);
      console.log('pokonana: EXP +', po.exp - exp0, JSON.stringify(po.daily));
      assert.ok(po.daily && po.exp > exp0);
    }
    // Ten sam dzień: ślad już się nie pokazuje.
    await idz(m.start, 2);
    assert.equal(await game(() => { const s = window.__game.scene.getScene('game'); return window.__legendy.cele(s.player.x, s.player.y).length; }), 0, 'dziś bez legendy');
  }

  // ---- Księga ----
  await game(() => { window.__session.stats.widziane = { ...(window.__session.stats.widziane ?? {}), borowy: 1, licho: 1 }; });
  await page.keyboard.press('c');
  await page.waitForSelector('#character [data-strona="stwory"]', { timeout: 10000 });
  await page.click('#character [data-strona="stwory"]');
  await page.waitForTimeout(2500);
  const karty = await page.$$eval('#character .ks-card', c => c.length);
  console.log('Księga: kart', karty);
  assert.ok(karty >= 48);
  await page.evaluate(() => { const c = [...document.querySelectorAll('#character .ks-card')].find(x => /Borowy/.test(x.textContent)); c?.scrollIntoView({ block: 'center' }); });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `work/bestie/${tag}-legendy-ksiega.png` });
  assert.ok(errors.length === 0, errors.join('\n'));
  console.log('OK', tag);
} finally {
  await browser.close(); await server.close();
}
