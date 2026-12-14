// Atlas bestiariusza, etap 6 – forty osadnicze: pilotażowy fort w Miłocinie (prawdziwa mapa Lublina): palisada
// blokuje, przy bramie warta, w środku patrole; wóz w składzie i ciepła maszyna dopiero po pokonaniu ich straży;
// wejście na mur (osobny poziom na tle zdjęcia fortu) i zejście, dom rady (wnętrze jak zajęty dom), wyzwolenie po
// pokonaniu rady – fort wolny do następnego logowania. Plansza krasnoludów.
// Uruchom: VITE_TEST=1 npx vite build --outDir dist-test && PREVIEW_OUTDIR=dist-test node scripts/tests/browser-forty.mjs   (TELEFON=1)
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { preview } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const phone = process.env.TELEFON === '1', tag = phone ? 'tel' : 'pc';
const PORT = 4189;
const server = await preview({ build: { outDir: process.env.PREVIEW_OUTDIR || 'dist-test' }, preview: { host: '127.0.0.1', port: PORT, strictPort: true } });
const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE, args: ['--no-sandbox', '--enable-unsafe-swiftshader'], chromiumSandbox: false });
await mkdir('work/forty', { recursive: true });
const context = await browser.newContext({ viewport: phone ? { width: 844, height: 390 } : { width: 1280, height: 800 }, isMobile: phone, hasTouch: phone, locale: 'pl-PL' });
await context.route('**/*.supabase.co/**', r => {
  const name = new URL(r.request().url()).pathname.split('/').pop(); let body = null;
  if (name === 'login') body = { token: 'fixture', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92,
    exp: 2500, dead: false, age: 12, konto: true, save: { coins: 0, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 }, equip: { bron: 'rycerski' } } } };
  if (['heartbeat', 'logout', 'log_error', 'save_game'].includes(name)) body = true;
  if (['game_content', 'school_quizzes', 'game_ports', 'kurier_wiesci', 'my_characters', 'game_stwory'].includes(name)) body = [];
  if (name === 'game_settings') body = {}; if (name === 'server_now') body = new Date().toISOString(); return r.fulfill({ json: body });
});
const page = await context.newPage(), errors = [];
page.on('pageerror', e => { errors.push(e.message); console.error(e.stack); });
const game = (fn, arg) => page.evaluate(fn, arg);
const czekaj = (fn, arg, ms = 20000) => page.waitForFunction(fn, arg, { timeout: ms });
const S = () => window.__game.scene.getScene('game');
const shot = (n) => page.screenshot({ path: `work/forty/${tag}-${n}.png` });
const [LAT, LON] = [51.272, 22.31];
const przygotuj = () => game(() => {
  const s = window.__game.scene.getScene('game');
  if (!s.__forTest) {
    s.__forTest = true;
    const t = s.toast.bind(s); window.__toasty ??= []; s.toast = (x, ms) => { window.__toasty.push(x); t(x, ms); };
    window.__dialogi = []; const orig = s.dialog.bind(s);
    s.dialog = (req) => { window.__dialogi.push(req.title); window.__ostatni = req; return orig(req); };
  }
  s.noHurtUntil = Infinity; s.protectUntil = Infinity; window.__session.immortal = true; s.fogView?.setVisible?.(false);
});
const wybierz = async (szukaj) => {
  await czekaj(() => window.__ostatni, null, 20000);
  const d = await game(() => ({ title: window.__ostatni.title, buttons: window.__ostatni.buttons }));
  const i = typeof szukaj === 'number' ? szukaj : d.buttons.findIndex((b) => szukaj.test(b));
  assert.ok(i >= 0, `przycisk ${szukaj} w ${JSON.stringify(d.buttons)}`);
  await page.waitForTimeout(300);
  await game((i) => { const req = window.__ostatni; window.__ostatni = null; window.__game.scene.getScene('ui').closeDialog?.(); window.__game.scene.resume('game'); req.onChoose(i); }, i);
  return d;
};
const naPowierzchni = () => czekaj(() => { const s = window.__game.scene.getScene('game'); return s?.player && !s.city.loch && s.scene.isActive() && !s.travelling && document.getElementById('loading-map')?.hidden !== false; }, null, 120000);
// Pokonuje każdego członka warty o danej roli (stoi przy grupie, czeka na spawn, bije).
const pokonaj = async (rola) => {
  await game(([rola]) => {
    const s = window.__game.scene.getScene('game'), f = window.__fort, g = f.fort.grupy.filter((q) => q.rola === rola)[0];
    const w = s.city.isBlocked(g.x, g.y) ? s.city.reachableNear(g.x, g.y) : g;
    s.player.setPosition(w.x, w.y);
  }, [rola]);
  await czekaj(([rola]) => { const s = window.__game.scene.getScene('game'); const g = window.__fort.fort.grupy.find((q) => q.rola === rola); const p = s.lowiska.pakiety.find((q) => q.id === g.id); return p && p.alive.size > 0; }, [rola], 30000);
  await game(([rola]) => {
    const s = window.__game.scene.getScene('game');
    for (const g of window.__fort.fort.grupy.filter((q) => q.rola === rola)) {
      const p = s.lowiska.pakiety.find((q) => q.id === g.id);
      for (const e of [...(p?.members.values() ?? [])]) {
        let k = false;
        for (let i = 0; i < 8 && !k && !e.isDead; i++) { k = e.hit(new e.home.constructor(e.x - 5, e.y), s.time.now + i * 1000, e.hp + 10, { bohater: true }); if (k) s.onEnemyKilled(e); }
      }
    }
  }, [rola]);
  await czekaj(([rola]) => { const s = window.__game.scene.getScene('game'); return window.__fort.fort.grupy.filter((q) => q.rola === rola).every((g) => s.lowiska.pakiety.find((q) => q.id === g.id)?.clearedAtS !== null); }, [rola], 10000);
  await page.waitForTimeout(900);
};
const cel = (nazwa) => game((n) => { const s = window.__game.scene.getScene('game'); const t = s.forty.cele(s.player.x, s.player.y).find((q) => q.id.endsWith(n)); if (!t) return false; t.run(); return true; }, nazwa);
const stan = (fn) => page.evaluate(fn);
try {
  await page.goto(`http://127.0.0.1:${PORT}/?lang=pl&pogoda=czysto&ostrosc=1&live=1&mieszkancy3d=0&stwory3d=0&scenki=0#postac=Jam&kod=ANGELIKA`);
  await naPowierzchni();
  await przygotuj();
  // ---- plansza krasnoludów ----
  await game(() => {
    const s = window.__game.scene.getScene('game');
    { const w = s.city.reachableNear(s.player.x + 260, s.player.y); s.player.setPosition(w.x, w.y); s.cameras.main.centerOn(w.x, w.y); }
    ['krasnolud_wartownik', 'krasnolud_kusznik', 'krasnolud_majster', 'krasnolud_wodz'].forEach((k, i) => { const e = s.spawnEnemy(s.player.x - 36 + i * 24, s.player.y - 16, undefined, k); e.peaceful = true; e.temp = true; });
    s.cameras.main.setZoom(6);
  });
  await czekaj(() => window.__game.scene.getScene('game').enemies.filter((e) => e.kindId?.startsWith('krasnolud') && String(e.texture.key).startsWith('chibi')).length >= 4, null, 90000);
  await page.waitForTimeout(800);
  await shot('krasnoludy');
  await game(() => { const s = window.__game.scene.getScene('game'); for (const e of s.enemies.filter((e) => e.temp)) e.destroy(); s.enemies = s.enemies.filter((e) => e.active); });
  // ---- do Miłocina ----
  await game(([lat, lon]) => {
    const s = window.__game.scene.getScene('game'), p = s.city.fromLatLon(lat, lon);
    s.player.setPosition(p.x, p.y); s.cameras.main.centerOn(p.x, p.y);
  }, [LAT, LON]);
  await czekaj(() => window.__game.scene.getScene('game').forty?.lista.some((f) => f.id.includes('pilot-milocin-1')), null, 90000).catch(async (e) => {
    console.log('diag', JSON.stringify(await game(() => { const s = window.__game.scene.getScene('game'), F = s.forty; return { jest: !!F, obozy: s.lowiska?.obozy, lista: F?.lista.map((f) => f.id), decyzje: F && [...F.decyzje].map(([k, v]) => [k, !!v]), zadane: F && [...F.zadane.keys()], hero: [s.player.x, s.player.y], dom: [window.__session.startX, window.__session.startY] }; })));
    throw e;
  });
  const info = await game(() => {
    const s = window.__game.scene.getScene('game'), f = s.forty.lista.find((f) => f.id.includes('pilot-milocin-1'));
    window.__fort = f;
    const o = f.obrys, k = 0;
    // Punkt na palisadzie (pomiędzy bramami) jest zablokowany; środek placu nie.
    let zablok = 0, n = 0;
    for (let i = 0; i < o.length; i += 6) { n++; if (s.city.isBlocked(o[i], o[i + 1])) zablok++; }
    return { id: f.id, zaloga: f.fort.zaloga, bramy: f.bramy.length, grupy: f.fort.grupy.map((g) => g.rola), zablok, n, siedlisko: s.city.siedliska.includes(f), schody: !!f.fort.schody, k };
  });
  console.log('fort', JSON.stringify(info));
  assert.ok(info.siedlisko, 'fort w rejestrze siedlisk');
  assert.ok(info.zablok / info.n > 0.6, `palisada blokuje (${info.zablok}/${info.n})`);
  assert.ok(info.grupy.includes('brama') && info.grupy.includes('rada'), 'warta i rada');
  // Widok fortu z góry przy bramie.
  await game(() => { const s = window.__game.scene.getScene('game'), b = window.__fort.bramy[0]; const w = s.city.reachableNear(b.x + b.nx * 30, b.y + b.ny * 30); s.player.setPosition(w.x, w.y); s.cameras.main.setZoom(2); });
  await czekaj(() => window.__toasty.some((t) => /Fort:/.test(t)), null, 15000);
  await page.waitForTimeout(7000); // kawałki mapy przemalowują się z klepiskiem w tle
  await shot('brama');
  // Cały fort z góry (jak zrzut właściciela): mniejsze przybliżenie, mgła schowana na chwilę.
  await game(() => {
    const s = window.__game.scene.getScene('game'), f = window.__fort;
    s.cameras.main.stopFollow(); s.cameras.main.setZoom(1.5); s.cameras.main.centerOn(f.x, f.y); s.fogView.setVisible(false);
    s.city.ensure(f.x, f.y, 400);
  });
  await page.waitForTimeout(6000);
  await shot('calosc');
  await game(() => { const s = window.__game.scene.getScene('game'); s.fogView.setVisible(true); s.cameras.main.startFollow(s.player, true, 0.15, 0.15); s.cameras.main.setZoom(2); });
  // ---- warta pokojowa i zamknięta brama (właściciel 14.12.2026) ----
  const M = 1.92;
  // Przed bramą, od zewnątrz: pierwsze miejsce, gdzie i punkt bohatera, i jego stopy (5 px niżej) są wolne.
  await game((M) => {
    const s = window.__game.scene.getScene('game'), b = window.__fort.bramy[0];
    for (let d = 2.5; d < 10; d += 0.25) {
      const x = b.x + b.nx * d * M, y = b.y + b.ny * d * M - 5;
      if ([[0, 0], [0, 5], [-2, 5], [2, 5], [-2, 6.5], [2, 6.5]].every(([dx, dy]) => !s.city.isBlocked(x + dx, y + dy))) { s.player.setPosition(x, y); return; }
    }
  }, M);
  await page.waitForTimeout(2500);
  const przed = await game(() => {
    const s = window.__game.scene.getScene('game'), f = window.__fort, b = f.bramy[0];
    const st = f.fort.grupy.flatMap((g) => [...(s.lowiska.pakiety.find((q) => q.id === g.id)?.members.values() ?? [])]).filter((e) => e.active && !e.isDead);
    return { blok: s.city.isBlocked(b.x, b.y), straz: st.length, spokojni: st.filter((e) => e.peaceful).length, wrogi: s.forty.wrogi(f), cele: s.forty.cele(s.player.x, s.player.y).map((t) => t.id.split(':').pop()) };
  });
  console.log('przed bramą', JSON.stringify(przed));
  assert.ok(przed.blok, 'zamknięte wrota blokują');
  assert.ok(przed.straz > 0 && przed.spokojni === przed.straz, 'warta pokojowa');
  assert.ok(przed.cele.includes('warta') && przed.cele.includes('brama0'), 'rozmowa z wartą i brama');
  await shot('brama-zamknieta');
  // Rozmowa: ich ziemia, wstęp wzbroniony – odchodzę.
  assert.ok(await cel(':warta'), 'cel: warta');
  await czekaj(() => window.__ostatni && /wzbroniony|nie wpuszczamy/i.test(window.__ostatni.text), null, 5000);
  await wybierz(/Odchodzę/);
  await page.waitForTimeout(600);
  // Z pozwoleniem (quest): AKCJA otwiera i zamyka wrota.
  await game(() => { window.__session.flagi['fortWstep:' + window.__fort.id] = 1; });
  assert.ok(await cel(':brama0'), 'cel: brama (otwórz)');
  await page.waitForTimeout(300);
  assert.ok(!(await game(() => window.__game.scene.getScene('game').city.isBlocked(window.__fort.bramy[0].x, window.__fort.bramy[0].y))), 'otwarte wrota przepuszczają');
  await page.waitForTimeout(800);
  await shot('brama-otwarta');
  assert.ok(await cel(':brama0'), 'cel: brama (zamknij)');
  await game(() => { delete window.__session.flagi['fortWstep:' + window.__fort.id]; });
  await page.waitForTimeout(300);
  // Trzy ciosy: wrota w drzazgi, cały fort wrogi.
  // Postać testowa trzyma miecz, którego jeszcze nie udźwignie („Wymaga krzepy”) – na ciosy w bramę zwykły kij.
  const bronTestu = await game(() => { const b = window.__gear.equip.bron; window.__gear.equip.bron = 'kijek'; return b; });
  for (let i = 0; i < 3; i++) {
    await game(() => { const s = window.__game.scene.getScene('game'), b = window.__fort.bramy[0]; s.resolveAttack({ x: b.x, y: b.y }, s.time.now); });
    await page.waitForTimeout(400);
  }
  await game((b) => { window.__gear.equip.bron = b; }, bronTestu);
  console.log('ciosy diag', JSON.stringify(await game(() => { const s = window.__game.scene.getScene('game'), b = window.__fort.bramy[0]; return { hero: [s.player.x, s.player.y], brama: [b.x, b.y, b.nx, b.ny, b.szer], toasty: window.__toasty.slice(-4), bron: window.__gear?.equip?.bron }; })));
  const poCiosach = await game(() => {
    const s = window.__game.scene.getScene('game'), f = window.__fort, b = f.bramy[0];
    const st = f.fort.grupy.flatMap((g) => [...(s.lowiska.pakiety.find((q) => q.id === g.id)?.members.values() ?? [])]).filter((e) => e.active && !e.isDead);
    return { blok: s.city.isBlocked(b.x, b.y), wrogi: s.forty.wrogi(f), spokojni: st.filter((e) => e.peaceful).length };
  });
  console.log('po ciosach', JSON.stringify(poCiosach));
  assert.ok(poCiosach.wrogi && !poCiosach.blok && poCiosach.spokojni === 0, 'brama rozbita, fort wrogi');
  assert.ok(await stan(() => window.__toasty.some((t) => /Alarm/.test(t))), 'alarm w forcie');
  await page.waitForTimeout(1200);
  await shot('brama-rozbita');
  // Wartownicy na murze (z bliska).
  await game(() => {
    const s = window.__game.scene.getScene('game'), f = window.__fort, o = f.obrys;
    s.cameras.main.stopFollow(); s.cameras.main.setZoom(3); s.cameras.main.centerOn(o[0], o[1] - 10); s.fogView.setVisible(false);
  });
  await page.waitForTimeout(2500);
  await shot('mur-z-bliska');
  await game(() => { const s = window.__game.scene.getScene('game'); s.fogView.setVisible(true); s.cameras.main.startFollow(s.player, true, 0.15, 0.15); s.cameras.main.setZoom(2); });
  // Warta przy bramie.
  await pokonaj('brama');
  await game(() => { const s = window.__game.scene.getScene('game'); s.player.setPosition(window.__fort.fort.rada.x, window.__fort.fort.rada.y); s.cameras.main.setZoom(4); });
  await czekaj(() => window.__toasty.some((t) => /za mur/.test(t)), null, 15000);
  // ---- skład: najpierw straż ----
  await game(() => { const s = window.__game.scene.getScene('game'), q = window.__fort.fort.sklad; const w = s.city.isBlocked(q.x, q.y + 6) ? s.city.freeNear(q.x, q.y + 6) : { x: q.x, y: q.y + 6 }; s.player.setPosition(w.x, w.y); });
  await page.waitForTimeout(800);
  assert.ok(await cel(':sklad'), 'cel: skład');
  await czekaj(() => window.__toasty.some((t) => /pilnują/.test(t)), null, 5000);
  await pokonaj('sklad');
  await game(() => { const s = window.__game.scene.getScene('game'), q = window.__fort.fort.sklad; const w = s.city.isBlocked(q.x, q.y + 6) ? s.city.freeNear(q.x, q.y + 6) : { x: q.x, y: q.y + 6 }; s.player.setPosition(w.x, w.y); });
  await page.waitForTimeout(600);
  const z0 = await stan(() => window.__session.coins);
  assert.ok(await cel(':sklad'), 'cel: skład 2');
  await czekaj(() => window.__toasty.some((t) => /Uwalniasz/.test(t)), null, 5000);
  assert.ok((await stan(() => window.__session.coins)) > z0, 'nagroda za skład');
  await shot('sklad');
  // ---- maszyna ----
  await pokonaj('maszyna');
  await game(() => {
    // Stopy bohatera są niżej niż jego punkt: szukamy miejsca, gdzie i punkt, i stopy są wolne (inaczej gra wypycha go na ulicę).
    const s = window.__game.scene.getScene('game'), q = window.__fort.fort.maszyna;
    const wolne = (x, y) => [[0, 0], [0, 6], [-3, 6], [3, 6], [0, 9]].every(([dx, dy]) => !s.city.isBlocked(x + dx, y + dy));
    for (let r = 0; r < 24; r += 2) for (let k = 0; k < 16; k++) {
      const x = q.x + Math.cos((k / 16) * Math.PI * 2) * r, y = q.y + Math.sin((k / 16) * Math.PI * 2) * r;
      if (wolne(x, y)) { s.player.setPosition(x, y); return; }
    }
  });
  await page.waitForTimeout(300);
  console.log('maszyna diag', JSON.stringify(await game(() => { const s = window.__game.scene.getScene('game'), q = window.__fort.fort.maszyna; return { q, hero: [s.player.x, s.player.y], blok: s.city.isBlocked(q.x, q.y), cele: s.forty.cele(s.player.x, s.player.y).map((t) => t.id) }; })));
  assert.ok(await cel(':maszyna'), 'cel: maszyna');
  await czekaj(() => window.__toasty.some((t) => /Zakręcasz|Odzyskujesz/.test(t)), null, 5000);
  await page.waitForTimeout(800);
  await shot('maszyna');
  // ---- mur ----
  if (info.schody) {
    // Patrol może stać przy schodach – w walce gra nie wpuszcza na mur (słusznie), więc najpierw patrol.
    if (info.grupy.includes('patrol')) await pokonaj('patrol');
    // Każdy inny stwór w pobliżu (poza radą) też – i czekamy, aż gra uzna walkę za skończoną.
    await game(() => {
      const s = window.__game.scene.getScene('game'), rada = window.__fort.fort.grupy.find((g) => g.rola === 'rada');
      const p = s.lowiska.pakiety.find((q) => q.id === rada.id), zostaw = new Set(p ? [...p.members.values()] : []);
      for (const e of s.enemies) if (!e.isDead && !zostaw.has(e) && Math.hypot(e.x - s.player.x, e.y - s.player.y) < 600) { e.hit(new e.home.constructor(e.x - 5, e.y), s.time.now, e.hp + 10, { bohater: true }); if (e.isDead) s.onEnemyKilled(e); }
    });
    await game(() => { const s = window.__game.scene.getScene('game'), q = window.__fort.fort.schody; const w = s.city.reachableNear(q.x, q.y + 6); s.player.setPosition(w.x, w.y); });
    await czekaj(() => !window.__game.scene.getScene('game').inCombat(), null, 20000).catch(async (e) => {
      console.log('walka diag', JSON.stringify(await game(() => { const s = window.__game.scene.getScene('game'); return s.enemies.filter((e) => !e.isDead && Math.hypot(e.x - s.player.x, e.y - s.player.y) < 120).map((e) => [e.kindId, Math.round(Math.hypot(e.x - s.player.x, e.y - s.player.y)), !!e.peaceful]); })));
      throw e;
    });
    await game(() => { const s = window.__game.scene.getScene('game'), q = window.__fort.fort.schody; const w = s.city.reachableNear(q.x, q.y + 6); s.player.setPosition(w.x, w.y); });
    await page.waitForTimeout(800);
    assert.ok(await cel(':schody'), 'cel: schody na mur');
    await wybierz(/Wchodzę/).catch(async (e) => { console.log('toasty', JSON.stringify(await stan(() => window.__toasty.slice(-5)))); throw e; });
    await czekaj(() => { const s = window.__game.scene.getScene('game'); return s?.city.loch?.mur && s.scene.isActive() && s.loch; }, null, 120000);
    await przygotuj();
    await page.waitForTimeout(2500);
    await shot('mur');
    const mur = await game(() => { const s = window.__game.scene.getScene('game'); return { wrogow: s.enemies.filter((e) => !e.isDead).map((e) => e.kindId), tlo: !!s.loch && !!window.__game.textures }; });
    console.log('mur', JSON.stringify(mur));
    // Zejście: schody na początku chodnika.
    await game(() => { const s = window.__game.scene.getScene('game'); for (const e of [...s.enemies]) e.destroy(); s.enemies = []; const l = s.loch; s.player.setPosition(l.schody.x, l.schody.y); });
    await page.waitForTimeout(500);
    await game(() => { const s = window.__game.scene.getScene('game'); s.interactionCandidates().find((t) => t.id === 'dungeon:stairs')?.run(); });
    await wybierz(0);
    await naPowierzchni();
    await przygotuj();
    await czekaj(() => window.__game.scene.getScene('game').forty?.lista.some((f) => f.id.includes('pilot-milocin-1')), null, 60000);
    await game(() => { window.__fort = window.__game.scene.getScene('game').forty.lista.find((f) => f.id.includes('pilot-milocin-1')); });
  }
  // ---- dom rady ----
  const rada = await game(() => { const s = window.__game.scene.getScene('game'); const w = s.lochy?.lista.find((q) => q.id === window.__fort.id + ':rada'); return w ? { x: w.x, y: w.y, dom: w.dom.frakcja } : null; });
  assert.ok(rada, 'wejście do domu rady');
  await game((r) => { const s = window.__game.scene.getScene('game'); const w = s.lochy.lista.find((q) => q.id === window.__fort.id + ':rada'); s.zejdzDoLochu(w); }, rada);
  await czekaj(() => { const s = window.__game.scene.getScene('game'); return s?.city.loch?.dom && s.scene.isActive() && s.loch; }, null, 120000);
  await przygotuj();
  await page.waitForTimeout(2500);
  await shot('rada-wnetrze');
  const wn = await game(() => { const s = window.__game.scene.getScene('game'); return s.enemies.filter((e) => !e.isDead).map((e) => e.kindId); });
  console.log('rada wnętrze', JSON.stringify(wn), JSON.stringify(rada), await game(() => window.__game.scene.getScene('game').city.id));
  if (rada.dom === 'krasnoludy') assert.ok(wn.some((k) => k.startsWith('krasnolud')), 'krasnoludy w domu rady');
  await game(() => { const s = window.__game.scene.getScene('game'); s.wyjdzZLochu(); });
  await naPowierzchni();
  await przygotuj();
  await czekaj(() => window.__game.scene.getScene('game').forty?.lista.some((f) => f.id.includes('pilot-milocin-1')), null, 60000);
  await game(() => { window.__fort = window.__game.scene.getScene('game').forty.lista.find((f) => f.id.includes('pilot-milocin-1')); });
  // Pokonane wcześniej warty nie wracają po restarcie sceny.
  const wrocily = await game(() => { const s = window.__game.scene.getScene('game'); return window.__fort.fort.grupy.filter((g) => ['brama', 'sklad'].includes(g.rola)).some((g) => (s.lowiska.pakiety.find((q) => q.id === g.id)?.alive.size ?? 0) > 0); });
  assert.ok(!wrocily, 'pokonana warta nie wraca w tym logowaniu');
  // ---- wyzwolenie ----
  const e0 = await stan(() => window.__session.exp);
  await pokonaj('rada');
  await czekaj(() => window.__toasty.some((t) => /Fort wyzwolony/.test(t)), null, 8000);
  const po = await game(() => { const s = window.__game.scene.getScene('game'); return { wyzw: s.forty.wyzwolony(window.__fort), exp: window.__session.exp, zywi: window.__fort.fort.grupy.reduce((a, g) => a + (s.lowiska.pakiety.find((q) => q.id === g.id)?.alive.size ?? 0), 0) }; });
  assert.ok(po.wyzw && po.exp > e0, 'fort wyzwolony z nagrodą');
  await page.waitForTimeout(1500);
  // Stwory na mapie (members), nie lista „niepokonanych” (alive – ta zostaje, bo grupa jest wyłączona, nie odnawiana).
  assert.equal(await game(() => { const s = window.__game.scene.getScene('game'); return window.__fort.fort.grupy.reduce((a, g) => a + (s.lowiska.pakiety.find((q) => q.id === g.id)?.members.size ?? 0), 0); }), 0, 'wolny fort bez warty');
  await game(() => { const s = window.__game.scene.getScene('game'); s.cameras.main.setZoom(2); });
  await page.waitForTimeout(1500);
  await shot('wyzwolony');
  // Drugi pilot: Bractwo Czarnej Chorągwi – palisada z bali, cały fort z góry.
  await game(([lat, lon]) => { const s = window.__game.scene.getScene('game'), p = s.city.fromLatLon(lat, lon); s.player.setPosition(p.x, p.y); }, [51.288, 22.312]);
  await czekaj(() => window.__game.scene.getScene('game').forty?.lista.some((f) => f.id.includes('pilot-milocin-2')), null, 90000).catch(async (e) => {
    console.log('diag2', JSON.stringify(await game(() => { const s = window.__game.scene.getScene('game'), F = s.forty; return { lista: F?.lista.map((f) => f.id), decyzje: F && [...F.decyzje].map(([k, v]) => [k, !!v]), zadane: F && [...F.zadane.keys()], hero: [s.player.x, s.player.y] }; })));
    throw e;
  });
  await game(() => {
    const s = window.__game.scene.getScene('game'), f = s.forty.lista.find((q) => q.id.includes('pilot-milocin-2'));
    s.cameras.main.stopFollow(); s.cameras.main.setZoom(1.5); s.cameras.main.centerOn(f.x, f.y); s.fogView.setVisible(false);
    s.player.setPosition(f.bramy[0].x + f.bramy[0].nx * 60, f.bramy[0].y + f.bramy[0].ny * 60);
  });
  await page.waitForTimeout(9000);
  await shot('calosc-choragwie');
  assert.deepEqual(errors, []);
  console.log('OK', tag);
} catch (e) {
  await shot('blad').catch(() => {});
  console.error(e);
  process.exitCode = 1;
} finally {
  await browser.close();
  await server.close();
}
