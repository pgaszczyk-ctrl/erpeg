// Stamina, breath, blow direction, armour weight and robes (22 Dec 2026), plus three fighting bots.
//   VITE_TEST=1 npx vite build && node scripts/tests/browser-zadyszka.mjs
//   DIST=<older build> BOTY=1 = only the bots' report (compare with a build from before the change).
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { wejdz, zapamietaj } from './wejscie.mjs';
import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = 'work/zadyszka'; await mkdir(out, { recursive: true });
const port = Number(process.env.PORT || 4191), stare = !!process.env.BOTY;
const server = await preview({ build: { outDir: process.env.DIST || 'dist' }, preview: { host: '127.0.0.1', port, strictPort: true } });
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const ring = [0, 0, 5760, 0, 0, 5760, -5760, 0];
const map = { unitsPerM: 1.92, w: 3000, h: 3000, bounds: { minLat: 51.2, maxLat: 51.3, minLon: 22.4, maxLon: 22.5 }, boundary: [ring], areas: [['paved', ring]], lines: [], buildings: [], pois: [], towns: [['Lublin', 2880, 2880]] };

async function otworz({ mobile = false, age = 12 } = {}) {
  const context = await browser.newContext({ viewport: mobile ? { width: 740, height: 360 } : { width: 640, height: 420 }, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce', locale: 'pl-PL' });
  await context.route('**/map/lublin.json', r => r.fulfill({ json: map }));
  await context.route('**/map/world.json', r => r.fulfill({ json: { lublin: [], towns: [], edges: [] } }));
  await context.route('**/*.supabase.co/**', r => {
    const fn = new URL(r.request().url()).pathname.split('/').pop(); let json = null;
    if (fn === 'login') json = { token: 'fixture', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 2880, start_y: 2880, map_scale: 1.92, exp: 0, dead: false, age, konto: true, save: { wersjaExp: 2, coins: 0, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 }, equip: { bron: 'kijek' } } } };
    if (['heartbeat', 'logout', 'log_error', 'save_game'].includes(fn)) json = true;
    if (['game_content', 'school_quizzes', 'game_ports', 'kurier_wiesci', 'my_characters', 'game_stwory'].includes(fn)) json = [];
    if (fn === 'game_settings') json = {}; if (fn === 'server_now') json = new Date().toISOString();
    return r.fulfill({ json });
  });
  await zapamietaj(context);
  const page = await context.newPage(), errors = []; page.on('pageerror', e => { errors.push(e.message); console.log('BŁĄD', e.stack.slice(0, 500)); });
  await page.goto(`http://127.0.0.1:${port}/?lang=pl&pogoda=czysto&ostrosc=1&live=1&nabor=0&lowiska=0&wysokoscSlonca=50`);
  await wejdz(page);
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && document.getElementById('loading-map')?.hidden !== false, null, { timeout: 60000 }).catch(async e => { await page.screenshot({ path: `${out}/start.png` }); console.log(errors); throw e; });
  await page.waitForTimeout(2500);
  await page.evaluate(() => {
    const s = window.sc = window.__game.scene.getScene('game'), p = s.player;
    s.streets.update = () => {}; s.clearHomeArea = () => {}; s.home = null; s.unstickHero = () => {}; s.dialog = d => { (window.dialogi ??= []).push(d.title); };
    window.sprzatnij = () => { for (const e of [...s.enemies]) { s.wilki.get(e)?.destroy(); e.destroy(); } s.wilki.clear(); s.enemies = []; };
    window.odnow = () => { sprzatnij(); p.setPosition(2880, 2880); p.hp = 1e9; p.ochronaM = 0; p.poleDo = p.odpornyDo = p.zadyszkaDo = p.zadyszkaStoi = 0; s.noHurtUntil = s.protectUntil = 0; __zasoby.s = 100; __zasoby.m = 60; };
    window.klaw = (code, dol) => window.dispatchEvent(new KeyboardEvent(dol ? 'keydown' : 'keyup', { code, key: code === 'Space' ? ' ' : code, bubbles: true }));
    window.kieruj = (x, y) => { const k = Math.tan(Math.PI / 8); const a = Math.abs(x), b = Math.abs(y);
      klaw('ArrowRight', x > 0 && a > b * k); klaw('ArrowLeft', x < 0 && a > b * k); klaw('ArrowDown', y > 0 && b > a * k); klaw('ArrowUp', y < 0 && b > a * k); };
    window.wrog = (dx, dy, kind = 'bandyta') => { const e = s.spawnEnemy(2880 + dx, 2880 + dy, undefined, kind); e.lowiskoHome = { x: 2880, y: 2880, r: 400 }; return e; };
    // One bot fight: `styl` krag = circles the gang hacking away, wylot = runs through them, uczciwy = one at a time.
    window.bot = (styl, ilu, zycie, maxS) => new Promise(done => {
      odnow(); const zyc = zycie; let rany = 0, oddechy = 0, last = 0, bylo = false; p.hp = zyc;
      const stary = s.onPlayerDeath; let koniec = false; s.onPlayerDeath = () => { koniec = true; };
      for (let i = 0; i < ilu; i++) { const a = i / ilu * 6.28; wrog(26 + Math.cos(a) * 9, Math.sin(a) * 9); }
      const od = s.time.now; let wylotKat = 0, ciosy = 0, klatki = 0, ucieka = false;
      const krok = () => {
        klatki++;
        const zywi = s.enemies.filter(e => e.active && !e.isDead), t = (s.time.now - od) / 1000;
        if (p.zadyszkaDo > s.time.now) { if (!bylo) oddechy++; bylo = true; } else bylo = false;
        if (koniec || p.hp <= 0 || !zywi.length || t > maxS) {
          kieruj(0, 0); s.events.off('postupdate', krok); s.onPlayerDeath = stary; const w = { styl, ilu, zabici: ilu - zywi.length, zycie: Math.max(0, p.hp) + '/' + zyc, s: Math.round(t), oddechy, fps: Math.round(klatki / t) };
          odnow(); return done(w);
        }
        const c = zywi.reduce((a, e) => Math.hypot(e.x - p.x, e.y - p.y) < Math.hypot(a.x - p.x, a.y - p.y) ? e : a);
        let dx = c.x - p.x, dy = c.y - p.y; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
        if (styl === 'krag') { const r = (d - 15) / 8; kieruj(-dy + dx * r, dx + dy * r); }
        else if (styl === 'wylot') { if (d > 34 || !wylotKat) wylotKat = Math.atan2(dy, dx); kieruj(Math.cos(wylotKat), Math.sin(wylotKat)); }
        else {
          const sily = __zasoby.s / 100; if (sily < 0.12) ucieka = true; if (sily > 0.8) ucieka = false;
          const ai = s.wilki.get(c), grozi = zywi.some(e => { const a = s.wilki.get(e); return a?.stan === 'zapowiedz' && a.until - s.time.now < 230 && Math.hypot(e.x - p.x, e.y - p.y) < 22; });
          if (grozi && s.time.now > p.kolejnyUnik && __zasoby.s > 12) { kieruj(-dy, dx); klaw('ShiftLeft', true); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ShiftLeft', key: 'Shift' })); klaw('ShiftLeft', false); }
          else if (ucieka) kieruj(-dx, -dy); else if (d > 14) kieruj(dx, dy); else kieruj(0, 0);
        }
        if (s.time.now - last > 90 && d < 24 && !ucieka) { last = s.time.now; ciosy++; klaw('Space', true); klaw('Space', false); }
      };
      s.events.on('postupdate', krok);
    });
  });
  return { page, errors, context };
}

try {
  const { page, errors, context } = await otworz();
  const boty = {};
  for (const [nazwa, bron, krzepa, styl, ilu, zycie] of [
    ['krag-3', 'kijek', 0, 'krag', 3, 12], ['krag-5', 'kijek', 0, 'krag', 5, 12], ['wylot-3', 'kijek', 0, 'wylot', 3, 12],
    ['uczciwy-1', 'kijek', 0, 'uczciwy', 1, 12], ['uczciwy-3-krzepa5', 'stalowy', 900, 'uczciwy', 3, 24],
  ].slice(0, process.env.BEZ_BOTOW ? 0 : 9)) {
    await page.evaluate(([b, k]) => { __gear.equip.bron = b; __gear.skills.miecz = k; sc.applySkill(); }, [bron, krzepa]);
    boty[nazwa] = [];
    for (let i = 0; i < Number(process.env.RAZY || 2); i++) boty[nazwa].push(await page.evaluate(([s, n, z]) => bot(s, n, z, 90), [styl, ilu, zycie]));
    console.log(nazwa, JSON.stringify(boty[nazwa]));
  }
  if (!stare) {
    // Direction: walking right with an enemy behind – the blow goes right and misses; standing with a click – at it.
    const kier = await page.evaluate(async () => {
      const czekaj = ms => new Promise(r => setTimeout(r, ms)); odnow(); __gear.equip.bron = 'kijek'; __gear.skills.miecz = 0; sc.applySkill();
      const los = Math.random; Math.random = () => los() * 0.5; const e = wrog(-12, 0); e.lowiskoHome = undefined; e.brain = () => e.vel.set(0, 0); const hp = e.hp;
      await czekaj(700); klaw('ArrowRight', true); await czekaj(200); e.setPosition(sc.player.x - 12, sc.player.y); const przed = sc.player.ostatniCios; klaw('Space', true); klaw('Space', false); while (sc.player.ostatniCios === przed) await czekaj(10); await czekaj(20);
      const zaPlecami = e.hp === hp, patrzy = sc.player.facing.x > 0.9, sily = __zasoby.s; klaw('ArrowRight', false); await czekaj(700);
      sc.player.setPosition(2880, 2880); e.setPosition(2868, 2880); sc.player.face(-1, 0); klaw('Space', true); klaw('Space', false); await czekaj(400);
      const trafiony = e.hp < hp; Math.random = los; odnow(); return { zaPlecami, patrzy, sily, trafiony };
    });
    console.log('kierunek', kier);
    assert.ok(kier.zaPlecami && kier.patrzy && kier.trafiony && kier.sily < 93);
    await page.emulateMedia({ reducedMotion: 'no-preference' }); await page.evaluate(() => { window.toasty = []; const t = sc.toast; sc.toast = function (x, ...r) { toasty.push(x); return t.call(this, x, ...r); }; });
    // The breath: stop, then slow steps; no blow and no dodge; about a third of the stamina back.
    const oddech = await page.evaluate(async () => {
      const czekaj = ms => new Promise(r => setTimeout(r, ms)); odnow(); wrog(150, 0).brain = function () {}; sc.enemies[0].brain = () => sc.enemies[0]?.vel.set(0, 0);
      const p = sc.player; await czekaj(600); __zasoby.s = 5; klaw('Space', true); klaw('Space', false); for (let i = 0; i < 60 && !p.zadyszkaDo; i++) await czekaj(15);
      const start = p.zadyszkaDo > sc.time.now, x0 = p.x; klaw('ArrowRight', true); await czekaj(400); const stoi = p.x - x0; const at = p.ostatniCios;
      klaw('Space', true); klaw('Space', false); const u = p.kolejnyUnik; window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ShiftLeft', key: 'Shift' })); await czekaj(100);
      const zablokowane = p.ostatniCios === at && p.kolejnyUnik === u; return { start, stoi, zablokowane };
    });
    await page.screenshot({ path: `${out}/zadyszka.png` });
    // No words on the screen – the stamina tube blinks and trembles while it lasts.
    const rura = () => page.evaluate(() => { const e = document.querySelector('#hud-tel .tel-rura.st'); return { on: e.classList.contains('zadyszka'), anim: getComputedStyle(e).animationName }; });
    const rurka = await rura();
    const barwy = await page.evaluate(async () => { const e = document.querySelector('#hud-tel .tel-rura.st'), b = new Set(); for (let i = 0; i < 30; i++) { b.add(getComputedStyle(e).backgroundColor); await new Promise(r => setTimeout(r, 16)); } return [...b]; });
    assert.ok(barwy.length === 2 && barwy.includes('rgb(216, 69, 44)'), barwy.join());
    const slowa = await page.evaluate(() => JSON.stringify(toasty) + sc.children.list.map(o => o.text ?? '').join(' ') + __game.scene.getScene('ui').children.list.map(o => o.text ?? '').join(' '));
    assert.ok(rurka.on && rurka.anim.includes('zadyszka-drzy')); assert.ok(!/zadyszk|oddech|skupienie/i.test(slowa), slowa);
    await page.screenshot({ path: `${out}/rurka.png`, clip: { x: 0, y: 0, width: 200, height: 110 } });
    const po = await page.evaluate(async () => { while (sc.time.now < sc.player.zadyszkaDo + 60) await new Promise(r => setTimeout(r, 30)); klaw('ArrowRight', false); return __zasoby.s; });
    await page.waitForTimeout(300); assert.equal((await rura()).on, false);
    console.log('oddech', oddech, po, await page.evaluate(() => [sc.scene.isPaused(), __game.loop.running, window.dialogi, sc.player.zadyszkaDo, sc.time.now, sc.enemies.length]));
    assert.ok(oddech.start && oddech.stoi < 3 && oddech.zablokowane && po > 30 && po < 45);
    // A mage: about ten spells, then the focus breaks.
    const mag = await page.evaluate(async () => {
      odnow(); __gear.magic = true; __gear.equip.bron = 'rozdzka'; sc.applySkill(); let n = 0;
      while (sc.player.zadyszkaDo <= sc.time.now && n < 30) { sc.lastShot = -1e9; sc.fireShot({ id: 'rozdzka', rodzaj: 'magia', miejsce: 'bron', moc: 4 }, { x: 1, y: 0 }, false, sc.time.now); n++; }
      return n;
    });
    console.log('czary do zadyszki', mag); assert.equal(mag, 10);
    // Armour: iron needs krzepa 5, the best quality 7; too heavy but worn = leather at most; robes and the dome.
    const stroj = await page.evaluate(async () => {
      const i = __inv, g = __gear; g.skills.miecz = 0; odnow();
      const wym = ['kolczuga', 'zelazny_helm', 'zelazne_buty_jakosc4', 'helm_rogaty', 'skorzana_zbroja', 'plaszcz_iskier'].map(x => i.weaponRequirement(x));
      g.skills.miecz = 813; const po5 = i.weaponRequirement('kolczuga'); g.skills.miecz = 0;
      g.equip.zbroja = 'plaszcz_kopuly'; const p = sc.player; p.hp = 10; sc.kopulaOd = 0; __zasoby.s = 100;
      klaw('ShiftLeft', true); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ShiftLeft', key: 'Shift' }));
      while (!p.poleDo) await new Promise(r => setTimeout(r, 20)); while (sc.time.now < p.unikDo + 200 && p.unikDo) await new Promise(r => setTimeout(r, 20));
      const v = p.getCenter(), n = sc.time.now, a = p.hurt(v, n, 2), hp1 = p.hp, b = p.hurt(v, n + 400, 2); return { wym, po5, pole: [a, hp1, b, p.hp] };
    });
    console.log('stroj', stroj);
    assert.deepEqual(stroj.wym.map(w => w && Number(w.match(/\d+/)[0])), [5, 5, 7, 8, null, null]); assert.equal(stroj.po5, null);
    assert.deepEqual(stroj.pole, [false, 10, true, 8]);
    const uniki = await page.evaluate(async () => {
      const p = sc.player, ile = {};
      for (const z of ['skorzana_zbroja', 'plaszcz_mgly']) {
        odnow(); __gear.equip.zbroja = z; p.kolejnyUnik = p.unikDo = 0; await new Promise(r => setTimeout(r, 900)); p.face(1, 0); const x = p.x;
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ShiftLeft', key: 'Shift' }));
        while (!p.kolejnyUnik) await new Promise(r => setTimeout(r, 10)); const chroni = p.odpornyDo - p.unikStart;
        while (p.unikDo) await new Promise(r => setTimeout(r, 10)); ile[z] = [Math.round((x - p.x) / 1.92 * 10) / 10, Math.round(chroni)];
      }
      return ile;
    });
    console.log('uniki', uniki); assert.deepEqual(uniki, { skorzana_zbroja: [9, 100], plaszcz_mgly: [13, 340] });
    await page.evaluate(async () => { odnow(); sc.home = null; const p = sc.player; p.setPosition(3100, 2880); p.face(1, 0.3); __gear.equip.bron = 'kijek'; sc.applySkill(); wrog(290, 0).brain = () => {}; await new Promise(r => setTimeout(r, 1500)); __zasoby.s = 3; });
    await page.keyboard.press('Space'); await page.waitForTimeout(700);
    await page.screenshot({ path: `${out}/poza.png`, clip: { x: 220, y: 110, width: 200, height: 200 } });
    // The bow: no instant kills; a critical is 2.5 × the arrow, also on a boss.
    const luk = await page.evaluate(async () => {
      const cz = ms => new Promise(r => setTimeout(r, ms)); odnow(); __gear.equip = { ...__gear.equip, bron: 'luk', dystans: null, zbroja: null, helm: null, buty: null }; __gear.skills.luk = 0; __gear.ammo.strzaly = 200; sc.applySkill();
      const p = sc.player, e = wrog(12, 0); e.kindId = 'herszt'; e.odpornosc = {}; e.brain = () => e.vel.set(0, 0); e.hp = e.hpMax = 1e6; const rany = { zwykle: [], krytyczne: [] };
      const hit = e.hit; e.hit = function (f, n, d, fx) { rany[fx.krytyk ? 'krytyczne' : 'zwykle'].push(+d.toFixed(2)); return hit.call(this, f, n, d, fx); };
      const strzal = async (los, naKryt) => { const L = Math.random; const ile = rany.zwykle.length + rany.krytyczne.length; __zasoby.s = 100; __gear.equip.zbroja = naKryt ? 'kaftan_lowcy_jakosc4' : null; Math.random = () => los + L() * 0.001;
        for (let i = 0; i < 40 && rany.zwykle.length + rany.krytyczne.length === ile; i++) { e.setPosition(p.x + 12, p.y); if (i % 12 === 0) { p.face(1, 0); klaw('Space', true); klaw('Space', false); } await cz(60); } Math.random = L; await cz(900); };
      await strzal(0.1, false); await strzal(0.1, true); await strzal(0.1, false); const zyje = !e.isDead; odnow(); __gear.equip.zbroja = null; return { rany, zyje };
    });
    console.log('luk', JSON.stringify(luk)); assert.ok(luk.zyje && luk.rany.zwykle.length >= 2 && luk.rany.krytyczne.length >= 1);
    assert.ok(Math.abs(luk.rany.krytyczne[0] / luk.rany.zwykle[0] - 2.5) < 0.02);
    // Heavy weapons crush: 25 % of the life left (a boss 10 %), never the last blow; bosses have more life with the hero's level.
    const mlot = await page.evaluate(async () => {
      const cz = ms => new Promise(r => setTimeout(r, ms)); odnow(); __gear.equip = { ...__gear.equip, bron: 'mlot_dwureczny', dystans: null, zbroja: null }; __gear.skills.miecz = 60000; sc.applySkill();
      const p = sc.player, wynik = {};
      for (const [nazwa, kind, zycie, los] of [['zwykly', 'bandyta', 10000, 0.05], ['boss', 'koziol', 10000, 0.05], ['bez', 'bandyta', 10000, 0.5], ['slaby', 'bandyta', 60, 0.05]]) {
        sprzatnij(); const e = wrog(12, 0, kind); e.odpornosc = {}; e.brain = () => e.vel.set(0, 0); e.hp = e.hpMax = zycie; e.pancerzDo = 0;
        let cios = 0; const hit = e.hit; e.hit = function (f, n, d, fx) { cios ||= d; const po = hit.call(this, f, n, d, fx); wynik[nazwa] ??= { cios: +d.toFixed(1), zabral: +(zycie - Math.max(0, e.hp)).toFixed(1), zyje: !e.isDead, udzial: fx.miazdzenie }; return po; };
        delete sc.miazdzy; const rzut = sc.miazdzy; sc.miazdzy = q => { const L = Math.random; Math.random = () => los; try { return rzut.call(sc, q); } finally { Math.random = L; } };
        for (let i = 0; i < 60 && !wynik[nazwa]; i++) { __zasoby.s = 100; e.setPosition(p.x + 12, p.y); p.face(1, 0); if (i % 15 === 0) { klaw('Space', true); klaw('Space', false); } await cz(60); }
        delete sc.miazdzy; await cz(1000);
      }
      const hp = k => { const e = wrog(400, 0, k), h = Math.round(e.hp); e.destroy(); sc.enemies = sc.enemies.filter(x => x !== e); return h; };
      const s = window.__session, exp = s.exp; s.exp = 0; const niski = [hp('koziol'), hp('bandyta')]; s.exp = 1e7; const wysoki = [hp('koziol'), hp('bandyta')]; s.exp = exp;
      odnow(); return { wynik, niski, wysoki };
    });
    console.log('mlot', JSON.stringify(mlot));
    const zabrane = (n, u) => { const w = mlot.wynik[n]; assert.ok(Math.abs(w.zabral - (w.cios + (10000 - w.cios) * u)) < 1, n); };
    zabrane('zwykly', 0.25); zabrane('boss', 0.1); zabrane('bez', 0); assert.ok(mlot.wynik.slaby.zyje || mlot.wynik.slaby.cios >= 60);
    assert.equal(mlot.niski[1], mlot.wysoki[1]); assert.equal(mlot.niski[0], 576); assert.equal(mlot.wysoki[0], 1200);
    // The Arena has the same rules with its own breath counter.
    const arena = await page.evaluate(async () => {
      const cz = ms => new Promise(r => setTimeout(r, ms)); odnow(); __gear.equip.bron = 'kijek'; sc.applySkill();
      sc.startArena('fixture', { postac: 0, name: 'Duch', poziom: 1, maxHp: 500, atak: 4, trafienie: 0, pancerz: 0, magicznyAtak: false, blok: 0, mocny: 2, bron: 'kijek' }, false);
      let a; for (let i = 0; i < 400; i++) { a = __game.scene.getScene('arena'); if (a?.zywa || a?.walkaZywa || Object.values(a ?? {}).some(v => v?.sily !== undefined)) break; await cz(50); }
      const w = Object.values(a).find(v => v?.sily !== undefined); await cz(1500); let n = 0; const p = w.h.player;
      while (!p.zadyszkaDo && n < 200) { klaw('Space', true); klaw('Space', false); await cz(60); n++; }
      return { sily: w.sily, zadyszka: Math.round(p.zadyszkaDo - p.zadyszkaOd) };
    }).catch(e => ({ blad: e.message }));
    await page.screenshot({ path: `${out}/arena.png` });
    console.log('arena', arena); assert.equal(arena.zadyszka, 2000);
    // Depth (25 Dec 2026): more EXP and gold per floor, the journal says which reward table it used, one blow underground is capped.
    const glebia = await page.evaluate(async () => {
      const sc = window.sc, pl = sc.player; __game.scene.stop('arena'); odnow(); const wynik = {};
      const los = Math.random; Math.random = () => 0.01; // every loot row falls, extras round down
      for (const p of [1, 4]) {
        const e = wrog(40, 0); e.poziomLochu = p; const exp = __session.exp; let zloto = 0; const stary = sc.lupZPanelu; sc.lupZPanelu = (x, y, l) => { zloto += l.filter(w => w.co === 'zloto').reduce((a, w) => a + w.ile, 0); };
        sc.onEnemyKilled(e); sc.lupZPanelu = stary; wynik[p] = { exp: __session.exp - exp, zloto };
      }
      Math.random = los;
      const ciosy = [], jest = sc.city.loch, hurt = pl.hurt; pl.hurt = (f, t, d) => { ciosy.push(d); return false; }; sc.noHurtUntil = 0; pl.ochronaM = 0;
      const od = { x: pl.x + 5, y: pl.y }, host = sc.wilkHost(); host.hurt(od, 1e6, false); sc.city.loch = {}; host.hurt(od, 1e6, false); sc.city.loch = jest; pl.hurt = hurt;
      return { wynik, ciosy, maks: pl.stats?.maxHp };
    });
    console.log('głębokość', JSON.stringify(glebia));
    assert.ok(glebia.wynik[4].exp > 3 * glebia.wynik[1].exp && glebia.wynik[4].zloto >= 2.5 * glebia.wynik[1].zloto && glebia.wynik[1].zloto > 0, 'floor 4 pays more');
    assert.ok(glebia.ciosy[0] > 1e4 && glebia.ciosy[1] >= 1 && glebia.ciosy[1] <= 20, 'a blow underground is capped');
    if (!process.env.BEZ_BOTOW) {
    for (const r of [...boty['krag-3'], ...boty['krag-5']]) assert.ok(r.zabici < r.ilu, 'circling must not beat a gang');
    assert.ok(boty['uczciwy-1'].some(r => r.zabici === 1), 'a fair duel with one bandit can be won');
    assert.ok(boty['uczciwy-3-krzepa5'].some(r => r.zabici === 3), 'a trained hero beats three');
    }
    await page.evaluate(() => { odnow(); sc.toggleCharacter?.(); });
  }
  assert.deepEqual(errors, []); await context.close();
  if (!stare) for (const age of [6]) {
    const { page: q, context: c } = await otworz({ mobile: true, age });
    const r = await q.evaluate(async () => { const e = wrog(-12, 0); e.lowiskoHome = undefined; e.brain = () => e.vel.set(0, 0); sc.player.face(1, 0); const l = Math.random; Math.random = () => l() * 0.5; const hp = e.hp; klaw('Space', true); klaw('Space', false); await new Promise(r => setTimeout(r, 500)); Math.random = l; const t = e.hp < hp || e.isDead;
      await new Promise(r => setTimeout(r, 600)); wrog(60, 0); __zasoby.s = 5; klaw('Space', true); klaw('Space', false); for (let i = 0; i < 60 && !sc.player.zadyszkaDo; i++) await new Promise(r => setTimeout(r, 15)); return { obraca: t, ms: sc.player.zadyszkaDo - sc.player.zadyszkaOd }; });
    await q.screenshot({ path: `${out}/rodzinny-telefon.png` });
    console.log('rodzinny', r); assert.ok(r.obraca && Math.round(r.ms) === 1000); await c.close();
  }
  console.log('PASS');
} finally { await browser.close(); await server.httpServer.close(); }
