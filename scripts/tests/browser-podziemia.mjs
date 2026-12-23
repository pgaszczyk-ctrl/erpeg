// Fala II wychodzi z wejścia, od trzeciej schodzi się na dół – w prawdziwej grze na mapie Lublina, bez danych graczy.
// Dla każdego typu: pierwsza grupa → podejście → wychodzą jeden po drugim, nikt nie atakuje przed ostatnim → zejście.
// Uruchom: VITE_TEST=1 npx vite build --outDir dist-test && node scripts/tests/browser-podziemia.mjs
//   TELEFON=1, TYPY=glut,sad,szczur,kopacz,wilk,bandyta, NAGRAJ=1 (klatki do work/podziemia/<typ>/)
import { createRequire } from 'node:module';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { preview } from 'vite';
import { wejdz, zapamietaj } from './wejscie.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const phone = process.env.TELEFON === '1', tag = phone ? 'tel' : 'pc', nagraj = process.env.NAGRAJ === '1';
const PORT = Number(process.env.PORT || 4197), KAT = 'work/podziemia';
const WSZYSTKIE = { glut: ['ulica'], sad: ['sad', 'zagroda'], szczur: ['studzienka'], kopacz: ['komorki'], wilk: ['nora', 'miedza'], bandyta: ['zaplecze', 'rog'] };
const typy = (process.env.TYPY || Object.keys(WSZYSTKIE).join()).split(',');
const server = await preview({ build: { outDir: process.env.PREVIEW_OUTDIR || 'dist-test' }, preview: { host: '127.0.0.1', port: PORT, strictPort: true } });
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
await mkdir(KAT, { recursive: true });
const W = phone ? 844 : nagraj ? 720 : 1280, H = phone ? 390 : nagraj ? 480 : 800;
const start = Date.now(), log = (...a) => console.log(((Date.now() - start) / 1000).toFixed(0) + 's', ...a);
async function jeden(typ) {
  let page;
  try { await przebieg(typ, p => { page = p; }); }
  catch (e) {
    if (page) {
      await page.screenshot({ path: `${KAT}/${tag}-${typ}-blad.png` }).catch(() => {});
      console.log(typ, 'stan:', JSON.stringify(await page.evaluate(() => { const s = window.__game.scene.getScene('game'), p = s.player;
        return { mapa: s.city?.id, ukryte: document.getElementById('loading-map')?.hidden, travelling: s.travelling, ochrona: p.ochronaM, p: [p.x, p.y], wlazy: s.wlazy.map(w => [w.numer, w.alarm, w.wejscie.typ, Math.round(Math.hypot(w.x - p.x, w.y - p.y))]), wrogow: s.enemies.length, loch: !!s.loch, plan: s.city?.loch?.poziom, aktywna: s.scene.isActive(), pauza: s.scene.isPaused(),
          miejsca: [...(s.posilki?.zywe ?? [])].map(w => [w.m.gatunek, w.wezwana, w.oddech, w.czekaj, w.seria.stan.oczekuje, w.seria.stan.fala, w.seria.stan.pozostaloMs]) }; }).catch(e => e.message)));
    }
    throw e;
  }
}
async function przebieg(typ, daj) {
  const context = await browser.newContext({ viewport: { width: W, height: H }, isMobile: phone, hasTouch: phone, locale: 'pl-PL', timezoneId: process.env.TZ_GRY || 'Europe/Warsaw' });
  await context.route('**/*.supabase.co/**', r => {
    const name = new URL(r.request().url()).pathname.split('/').pop(); let body = null;
    if (name === 'login') body = { token: 'fixture', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92,
      exp: 4000, dead: false, age: 12, konto: true, save: { wersjaExp: 2, coins: 0, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 }, equip: { bron: 'zelazny' } } } };
    if (['heartbeat', 'logout', 'log_error', 'save_game', 'save_game_v2'].includes(name)) body = true;
    if (['game_content', 'school_quizzes', 'game_ports', 'kurier_wiesci', 'my_characters', 'game_stwory'].includes(name)) body = [];
    if (name === 'game_settings') body = {}; if (name === 'server_now') body = new Date().toISOString(); return r.fulfill({ json: body });
  });
  await zapamietaj(context);
  const page = await context.newPage(), errors = [];
  daj(page);
  page.on('pageerror', e => { errors.push(e.message); console.error(typ, e.stack); });
  const game = (fn, arg) => page.evaluate(fn, arg);
  const G = () => page.waitForFunction(() => window.__game?.scene.getScene('game')?.player && document.getElementById('loading-map')?.hidden !== false, null, { timeout: 90000 });
  await page.goto(`http://127.0.0.1:${PORT}/?lang=pl&pogoda=czysto&ostrosc=1&nabor=0&przejete=0&forty=0`);
  await wejdz(page);
  await G();
  await game(() => { const s = window.__game.scene.getScene('game'); s.noHurtUntil = Infinity; s.player.ochronaM = 0; window.__session.immortal = true; });
  // Szukamy wydarzenia tego typu: skaczemy po mapie, dopiero wczytane kratki pokazują scenki i grupy.
  const PUNKTY = [[51.2735, 22.5530], [51.2465, 22.5400], [51.2290, 22.5080], [51.3051, 22.4389], [51.2876, 22.2166], [51.2360, 22.6020], [51.2610, 22.5900], [51.3350, 22.3500], [51.2140, 22.5600], [51.2900, 22.4900], [51.2700, 22.4200], [51.3000, 22.3000]];
  let m = null;
  for (const [lat, lon] of PUNKTY) {
    await game(([lat, lon]) => { const s = window.__game.scene.getScene('game'), p = s.city.freeNear(...Object.values(s.city.fromLatLon(lat, lon))); s.player.setPosition(p.x, p.y); s.cameras.main.centerOn(p.x, p.y); }, [lat, lon]);
    await page.waitForTimeout(5000);
    m = await game(([typ, scenki]) => {
      const s = window.__game.scene.getScene('game'), p = s.player;
      const lista = scenki[0] === 'ulica' ? s.streets.grupy.filter(g => g.grupa?.miejsce.gatunek === typ && !g.wstrzymany).map(g => g.grupa.miejsce)
        : s.scenki.miejsca().filter(m => scenki.includes(s.scenki.lista().find(q => q.id === m.id)?.typ));
      const dobre = lista.map(m => ({ m, w: s.wejscieM(m) })).filter(q => typ !== 'glut' || q.w.typ === 'krata').map(q => ({ ...q, drzew: typ !== 'sad' ? 0 : [...s.mapView.korony.wszystkie].filter(k => Math.hypot(k.t.x / 2 - q.w.x, k.t.y / 2 - q.w.y) < 40).length })).sort((a, b) => a.drzew - b.drzew || (a.w.typ === 'klapa') - (b.w.typ === 'klapa') || Math.hypot(a.m.x - p.x, a.m.y - p.y) - Math.hypot(b.m.x - p.x, b.m.y - p.y));
      return dobre[0] ? { ...dobre[0].m, w: { x: dobre[0].w.x, y: dobre[0].w.y, typ: dobre[0].w.typ, kat: dobre[0].w.kat } } : null;
    }, [typ, WSZYSTKIE[typ]]);
    if (m) break;
  }
  assert.ok(m, typ + ': znaleziono wydarzenie');
  log(typ, m.w.typ, Math.round(m.x), Math.round(m.y));
  // Drużyna (klient, bez serwera): fala II dopiero po podejściu, trzeciej na ulicy nikt nie woła.
  const druzyna = await game(family => {
    const S = window.__game.scene.getScene('game').surface; if (!S) return null;
    const s = Object.create(S.constructor.prototype), current = { groupKey: 'scenka:abc', wave: 1, now: 100, nextAt: 90, enemies: [] }; let blisko = false;
    const g = { replica: { scope: { partyId: 'r', groupKey: 'scenka:abc' }, current }, slots: new Map(), x: 0, y: 0, family, odKiedy: -1e9 };
    Object.assign(s, { room: 'r', groups: new Map([['k', g]]), h: { city: { id: 'lublin', toLatLon: (x, y) => ({ lat: y, lon: x }) }, player: { x: 5, y: 5 }, przyWejsciu: () => blisko, rozstaw: (_, n) => Array.from({ length: n }, (_, i) => ({ x: 10 + i * 6, y: 3 })) } });
    const daleko = s.command(g).op; blisko = true; const c = s.command(g);
    current.wave = 2; g.wezwana = undefined; const potem = new Set(Array.from({ length: 30 }, () => s.command(g).op));
    return { daleko, op: c.op, fala: c.wave, ile: new Set(c.enemies?.map(e => e.lon)).size, krata: !!c.grate, potem: [...potem].join(), wlaz: s.wlazy().map(w => [w.numer, w.zejscie?.klucz]).flat() };
  }, typ === 'sad' ? 'glut' : typ);
  assert.deepEqual(druzyna, { daleko: 'read', op: 'start', fala: 2, ile: 4, krata: typ === 'sad' || typ === 'glut', potem: 'read', wlaz: [3, 'scenka:abc'] }, typ + ': fale w drużynie');
  const kat = m.w.kat ?? Math.PI * .62, odl = 24;
  const stan = () => game(m => {
    const s = window.__game.scene.getScene('game');
    const e = s.enemies.filter(e => e.udzial?.miejsce.id === m.id && !e.isDead);
    return { ile: e.length, wychodzi: e.filter(q => q.wychodzi).length, widac: e.filter(q => q.alpha > .5).length, walczy: e.filter(q => s.wilki.get(q)?.inCombat).length,
      wlaz: s.wlazy.find(w => w.miejsce?.id === m.id)?.numer, mgla: s.streets.blocks(m.w.x, m.w.y), trwa: s.wychodzenie.trwa(), poz: e.map(q => [q.x, q.y]) };
  }, m);
  // Daleko od wejścia (> 14 m), żeby pierwsza grupa podeszła i padła bez budzenia fali II.
  await game(([m, kat]) => { const s = window.__game.scene.getScene('game'), c = s.cameras.main; const p = { x: m.w.x + Math.cos(kat) * 44, y: m.w.y + Math.sin(kat) * 44 };
    const q = s.city.isFree(p.x, p.y, 4, 4) ? p : [...Array(40)].map((_, i) => ({ x: m.w.x + Math.cos(i * .4) * (40 + i), y: m.w.y + Math.sin(i * .4) * (40 + i) })).find(q => s.city.isFree(q.x, q.y, 4, 4));
    s.player.setPosition(q.x, q.y); c.centerOn(q.x, q.y); }, [m, kat]);
  await game(() => { window.__game.scene.getScene('game').player.ochronaM = 0; });
  await page.waitForFunction(m => { const s = window.__game.scene.getScene('game'); return s.enemies.some(e => (e.scenka === m.id || (e.ambient && Math.hypot(e.x - m.x, e.y - m.y) < 160)) && !e.isDead); }, m, { timeout: 60000 }).catch(async e => { await page.screenshot({ path: `${KAT}/${tag}-${typ}-blad.png` }); console.log(typ, await game(m => { const s = window.__game.scene.getScene('game'); return { p: [s.player.x, s.player.y], npc: s.osobaPrzy(m.x, m.y) && 1, sc: s.scenki.lista().find(q => q.id === m.id), g: s.scenki.aktywne?.get(m.id)?.zywi?.size }; }, m)); throw e; });
  await page.waitForTimeout(1500);
  let q = await stan();
  assert.equal(q.wlaz, 0, typ + ': wejście widać przy pierwszej grupie'); assert.ok(q.mgla, typ + ': mgiełka od początku');
  await page.screenshot({ path: `${KAT}/${tag}-${typ}-1-grupa.png` });
  const padnij = () => game(m => { const s = window.__game.scene.getScene('game'); for (const e of [...s.enemies]) if ((e.scenka === m.id || e.udzial?.miejsce.id === m.id || (e.ambient && Math.hypot(e.x - m.x, e.y - m.y) < 160)) && !e.isDead) { const c = e; s.noHurtUntil = Infinity; if (c.hit({ x: c.x, y: c.y }, s.time.now, 9999)) s.onEnemyKilled(c); } }, m);
  for (let i = 0; i < 8 && (q = await stan()).wlaz !== 2; i++) { await padnij(); await page.waitForTimeout(700); }
  assert.equal(q.wlaz, 2, typ + ': czeka fala II'); assert.ok(q.mgla, typ + ': mgiełka zostaje');
  await page.waitForTimeout(3000);
  assert.equal((await stan()).ile, 0, typ + ': bez podejścia nikt nie wychodzi');
  if (nagraj) await game(() => { for (const id of ['hud', 'hud-live']) document.getElementById(id)?.style.setProperty('visibility', 'hidden'); document.querySelectorAll('body > *:not(#game)').forEach(e => { if (!e.contains(document.querySelector('#game canvas'))) e.style.visibility = 'hidden'; }); const u = window.__game.scene.getScene('ui'); u?.scene.setVisible(false); });
  // Podejście.
  const kl = [];
  let cdp;
  await game(([m, kat, odl, nagraj, zoom]) => { const s = window.__game.scene.getScene('game'), c = s.cameras.main;
    const q = [0, .5, -.5, 1, -1, 1.5, -1.5, 2.2, -2.2, 3.1].map(d => ({ x: m.w.x + Math.cos(kat + d) * odl, y: m.w.y + Math.sin(kat + d) * odl })).find(q => s.city.isFree(q.x, q.y, 4, 4));
    s.player.setPosition(q.x, q.y); c.centerOn(q.x, q.y); s.odswiezWlazy = 0;
    if (nagraj) { c.stopFollow(); c.centerOn(m.w.x, m.w.y + 4); s.aktualizujZoom = () => {}; c.setZoom(zoom); s.zostaw = setInterval(() => { for (const e of [...s.enemies]) if (e.udzial?.miejsce.id !== m.id) { e.destroy(); s.enemies = s.enemies.filter(q => q !== e); } }, 30); } }, [m, kat, odl, nagraj, typ === 'szczur' ? 8 : 6]);
  if (nagraj) {
    // Każda klatka gry zapisana osobno: krok czasu gry stały, więc film jest płynny także na wolnej maszynie.
    await page.waitForTimeout(900);
    await rm(`${KAT}/${typ}`, { recursive: true, force: true }); await mkdir(`${KAT}/${typ}`, { recursive: true });
    await game(() => { const g = window.__game; g.loop.sleep(); window.__t = performance.now(); });
    for (let i = 0; i < 215; i++) {
      const url = await page.evaluate(() => new Promise(ok => { const g = window.__game; g.renderer.snapshot(im => ok(im.src)); window.__t += 50; g.loop.step ? null : null; g.step(window.__t, 50); }));
      kl.push(url);
      await page.waitForTimeout(25);
      await writeFile(`${KAT}/${typ}/${String(i).padStart(3, '0')}.png`, Buffer.from(url.split(',')[1], 'base64'));
    }
    await game(() => { clearInterval(window.__game.scene.getScene('game').zostaw); window.__game.loop.wake(); });
    log(typ, 'nagrane', kl.length);
  } else {
    let max = 0, przed = 0, kolejno = new Set();
    for (let i = 0; i < 160; i++) {
      q = await stan(); max = Math.max(max, q.ile); kolejno.add(q.widac);
      if (q.wychodzi) { przed = Math.max(przed, q.walczy); if (q.widac === 2 || q.widac === 3) await page.screenshot({ path: `${KAT}/${tag}-${typ}-2-wychodza.png` }); }
      if (max && !q.wychodzi) break;
      await page.waitForTimeout(60);
    }
    assert.ok(max >= 3 && max <= 6, `${typ}: wychodzi 3–6 (${max})`);
    assert.equal(przed, 0, typ + ': nikt nie walczy, zanim wyjdą wszyscy');
    assert.ok(kolejno.size >= 3, `${typ}: jeden po drugim (${[...kolejno]})`);
    await page.waitForTimeout(1500);
    assert.ok((await stan()).walczy > 0, typ + ': potem atakują');
    await page.screenshot({ path: `${KAT}/${tag}-${typ}-3-walka.png` });
  }
  if (process.env.TYLKO_FILM === '1') { assert.deepEqual(errors, []); await context.close(); return; }
  await page.waitForFunction(() => !window.__game.scene.getScene('game').wychodzenie.trwa(), null, { timeout: 30000 });
  for (let i = 0; i < 10 && (q = await stan()).wlaz !== 3; i++) { await padnij(); await page.waitForTimeout(700); }
  assert.equal(q.wlaz, 3, typ + ': dalej tylko w dół');
  await page.waitForTimeout(2500);
  assert.equal((await stan()).ile, 0, typ + ': trzecia fala nie wychodzi na ulicę');
  await game(m => { const s = window.__game.scene.getScene('game'); for (const e of [...s.enemies]) e.destroy(); s.enemies = []; const w = s.wlazy.find(w => w.miejsce?.id === m.id);
    const q = [...Array(40)].map((_, i) => ({ x: w.x + Math.cos(1.3 + i * .4) * (9 + i * .12), y: w.y + Math.sin(1.3 + i * .4) * (9 + i * .12) })).find(q => s.city.isFree(q.x, q.y, 3, 3)); s.player.setPosition(q.x, q.y); s.cameras.main.centerOn(q.x, q.y); }, m);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${KAT}/${tag}-${typ}-4-wejscie.png` });
  const dlg = await game(m => { const s = window.__game.scene.getScene('game'), w = s.wlazy.find(w => w.miejsce?.id === m.id); let d; const o = s.dialog.bind(s); s.dialog = x => { d = x; }; s.przyWlazie(w); s.dialog = o; if (d) setTimeout(() => d.onChoose(0), 0); return d && { t: d.title, b: d.buttons }; }, m);
  assert.ok(dlg, typ + ': okno zejścia'); assert.equal(dlg.b.length, 2); assert.ok(!/ulic/i.test(dlg.b.join()));
  for (let n = 3; n <= 5; n++) {
    await page.waitForFunction(n => { const s = window.__game.scene.getScene('game'); return s?.city?.loch?.kanal && s.city.loch.poziom === n && s.loch && s.enemies.length > 0 && document.getElementById('loading-map')?.hidden !== false; }, n, { timeout: 45000 });
    await page.waitForTimeout(2500);
    const d = await game(() => { const s = window.__game.scene.getScene('game'); s.noHurtUntil = Infinity; return { nazwa: s.loch.nazwaPoziomu, ile: s.enemies.length, maluj: Math.round(window.__czasLochu) }; });
    log(typ, dlg.t, '→', d.nazwa, d.ile, 'wrogów, rysunek', d.maluj, 'ms');
    await page.screenshot({ path: `${KAT}/${tag}-${typ}-dol-${n}.png` });
    // Cały poziom z góry (do obejrzenia rysunku).
    const url = await game(() => { const s = window.__game.scene.getScene('game'), p = s.loch.plan, k = s.textures.getTextureKeys().find(k => k.startsWith(`loch-${p.kanal}-`) && k.includes(`-${p.poziom}`)); return s.textures.get(k)?.getSourceImage().toDataURL?.('image/png'); });
    if (url) await writeFile(`${KAT}/${typ}-plan-${n}.png`, Buffer.from(url.split(',')[1], 'base64'));
    if (n === 5) break;
    await game(() => { const s = window.__game.scene.getScene('game'); for (const e of [...s.enemies]) if (!e.isDead && e.hit({ x: e.x, y: e.y }, s.time.now, 9999)) s.onEnemyKilled(e); });
    await page.waitForFunction(() => window.__game.scene.getScene('game').posilki.moznaNizej, null, { timeout: 15000 });
    await game(n => window.__game.scene.getScene('game').przejdzPoziom(n), n + 1);
  }
  await game(() => window.__game.scene.getScene('game').wyjdzZLochu());
  await page.waitForFunction(() => { const s = window.__game.scene.getScene('game'); return s?.city && !s.city.loch && s.player && s.posilki; }, null, { timeout: 90000 });
  await page.waitForTimeout(1500);
  assert.deepEqual(errors, [], typ + ': brak błędów strony');
  log(typ, 'OK');
  await context.close();
}
try {
  const wyniki = await Promise.allSettled(typy.map(jeden));
  wyniki.forEach((w, i) => { if (w.status === 'rejected') console.error('BŁĄD', typy[i], w.reason?.message ?? w.reason); });
  if (wyniki.some(w => w.status === 'rejected')) process.exitCode = 1; else console.log('OK', tag);
} finally { await browser.close(); await server.close(); }
