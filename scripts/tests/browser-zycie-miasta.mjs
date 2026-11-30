// „Życie miasta – wdrożenie” (właściciel, 30.11.2026): (1) bohater 60 km/h, odległości jako czas (bez km/m),
// (2) jabłka i drzewa pod przyciskiem Akcja, atak tylko do walki, trafienie przerywa ścinanie.
// Prawdziwy Lublin, serwer podstawiony. Zrzuty w work/zycie-miasta/<pc|tel>-*.png.
// Run: npx vite preview --port 4173 & node scripts/tests/browser-zycie-miasta.mjs   (TELEFON=1 = Pixel 7)
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
await mkdir('work/zycie-miasta', { recursive: true });
const tel = process.env.TELEFON === '1';
const tag = tel ? 'tel' : 'pc';
const PORT = process.env.PORT || 4173;
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'], chromiumSandbox: false });
const context = await browser.newContext(tel ? { ...devices['Pixel 7'], locale: 'pl-PL' } : { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, locale: 'pl-PL' });
await context.route('**/*.supabase.co/**', async (route) => {
  const path = new URL(route.request().url()).pathname;
  let body = null;
  if (path.endsWith('/login')) body = { token: 't', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92,
    save: { coins: 500, story: { st: 'koniec', walked: 0 }, daily: {}, flagi: { samouczek: 1 }, missions: { 'prolog.recruit.v1': 'skipped' } }, exp: 0, dead: false, died_at: null, age: 12, trudnosc_wybrana: true } };
  if (path.endsWith('/game_settings') || path.endsWith('/game_stwory')) body = {};
  if (path.endsWith('/game_content') || path.endsWith('/school_quizzes') || path.endsWith('/game_ports') || path.endsWith('/kurier_wiesci')) body = [];
  if (path.endsWith('/server_now')) body = new Date().toISOString();
  if (path.endsWith('/weather')) body = { cell: 'test', at: new Date().toISOString(), h: [] };
  if (path.endsWith('/settings')) body = { external: { google: false } };
  if (path.endsWith('/save_game') || path.endsWith('/heartbeat')) body = true;
  return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
});
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const g = (fn, arg) => page.evaluate(fn, arg);
const shot = (n) => page.screenshot({ path: `work/zycie-miasta/${tag}-${n}.png` });
const czekaj = (ms) => page.waitForTimeout(ms);
const rozmowy = () => g(() => { const ui = window.__game.scene.getScene('ui'); ui.closeDialog?.(); const s = window.__game.scene.getScene('game'); if (s.scene.isPaused()) s.scene.resume(); });
try {
  await page.goto(`http://127.0.0.1:${PORT}/?lang=pl&pogoda=czysto&live=1&pora=lato&miesiac=8&stwory3d=0&mieszkancy3d=0&dzwieki=0#postac=Jam&kod=ANGELIKA`);
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 240000 });
  await page.waitForFunction(() => document.getElementById('loading-map')?.hidden !== false, null, { timeout: 60000 }).catch(() => {});
  await czekaj(2500);
  await rozmowy();
  await g(() => { const s = window.__game.scene.getScene('game'); s.witam = false; s.lingerUntil = 0; s.talkReadyAt = 0; s.streets.update = () => {}; s.lowiska && (s.lowiska.update = () => {}); });

  // ---------- 1a. prędkość: 60 km/h = ok. 32 px/s, 1 km w ok. 60 s
  const v = await g(() => { const s = window.__game.scene.getScene('game'); return { player: s.player.speed, base: 60 / 3.6 * 1.92 }; });
  console.log('prędkość px/s', v);
  assert.ok(Math.abs(v.player - 32) < 0.05, `prędkość bohatera ${v.player} px/s (oczekiwane 32)`);
  // Pomiar ruchu: bohater idzie po prostej ulicy (Krakowskie Przedmieście) przez 3 s klawiszem w prawo.
  if (!tel) {
    await g(() => { const s = window.__game.scene.getScene('game'); const p = s.city.fromLatLon(51.24800, 22.55400); const f = s.city.freeNear?.(p.x, p.y) ?? p; s.player.setPosition(f.x, f.y); });
    await czekaj(1500);
    const a = await g(() => { const s = window.__game.scene.getScene('game'); return { x: s.player.x, y: s.player.y }; });
    await page.keyboard.down('ArrowRight');
    const t0 = Date.now();
    await czekaj(3000);
    await page.keyboard.up('ArrowRight');
    const dt = (Date.now() - t0) / 1000;
    const b = await g(() => { const s = window.__game.scene.getScene('game'); return { x: s.player.x, y: s.player.y, fps: window.__game.loop.actualFps }; });
    const pxs = Math.hypot(b.x - a.x, b.y - a.y) / dt;
    console.log(`pomiar: ${pxs.toFixed(1)} px/s → 1 km w ${(1920 / pxs).toFixed(0)} s (fps ${b.fps.toFixed(0)})`);
  }

  // ---------- 1b. mapa: skala i podpowiedź jako czas
  await g(() => { const s = window.__game.scene.getScene('game'); const p = s.city.fromLatLon(51.24800, 22.55400); s.player.setPosition(p.x, p.y); });
  await czekaj(800);
  await g(() => localStorage.removeItem('exp-czas-wyjasniony'));
  await page.keyboard.press('m');
  await page.waitForSelector('#minimap', { timeout: 10000 });
  await czekaj(1500);
  const mapaTekst = await g(() => document.getElementById('minimap').innerText);
  await shot('mapa');
  assert.ok(!/\d\s?(km|m)\b/.test(mapaTekst), `mapa bez km/m: ${mapaTekst}`);
  assert.ok(/kilkanaście razy dłużej/.test(mapaTekst), 'zdanie samouczka przy mapie');
  await page.keyboard.press('Escape');
  await czekaj(500);
  await g(() => document.getElementById('minimap')?.remove());

  // ---------- 1b. lista kolei (dworzec Lublin Główny)
  const kolej = await g(() => {
    const s = window.__game.scene.getScene('game');
    const st = s.city.places.filter((p) => p.kind === 'station').sort((a, b) => /Główn/.test(b.name) - /Główn/.test(a.name))[0];
    if (!st) return null;
    s.player.setPosition(st.door.x, st.door.y + 6);
    s.openCoach(st);
    return st.name;
  });
  await czekaj(900);
  const kolejTekst = await g(() => { const ui = window.__game.scene.getScene('ui'); return ui.children.list.filter((o) => o.type === 'Text').map((o) => o.text).join('\n'); });
  console.log('dworzec', kolej, '\n', kolejTekst.split('\n').filter((l) => l.startsWith('•')).join('\n'));
  await shot('kolej');
  assert.ok(kolejTekst.includes('•'), 'lista połączeń');
  assert.ok(!/•[^\n]*\d\s?km\b/.test(kolejTekst), 'lista bez km');
  await rozmowy();

  // ---------- 1b. dziennik: zadanie z czasem drogi (przewodnik po mapie podróżnika)
  await g(() => { const s = window.__game.scene.getScene('game'); const c = s.city.toLatLon(s.player.x, s.player.y); s.prowadzDo({ nazwa: 'Test: dworzec', lat: c.lat + 0.03, lon: c.lon + 0.02, rodzaj: 'kolej', km: 3 }); });
  await czekaj(600);
  const linia = await g(() => window.__game.scene.getScene('game').activeQuests().find((q) => q.id === 'droga')?.text);
  console.log('linia zadania:', linia);
  assert.ok(/min|h\b/.test(linia ?? '') && !/\d\s?(km|m)\b/.test(linia ?? ''), `linia zadania jako czas: ${linia}`);
  await page.keyboard.press('c');
  await czekaj(800);
  await g(() => { const b = [...document.querySelectorAll('#character button, #character [role=tab]')].find((e) => /Dziennik/.test(e.textContent)); b?.click(); });
  await czekaj(800);
  await shot('dziennik');
  const dziennik = await g(() => document.getElementById('character')?.innerText ?? '');
  assert.ok(!/\d\s?km\b/.test(dziennik), 'dziennik bez km');
  await page.keyboard.press('Escape');
  await czekaj(500);
  await g(() => { document.getElementById('character')?.remove(); window.__game.loop.wake?.(); const s = window.__game.scene.getScene('game'); if (s.scene.isPaused()) s.scene.resume(); });

  // ---------- 1b. drogowskaz (opis odległości) – etykieta nad znakiem
  const znak = await g(async () => {
    const d = window.__drogowskazy; if (!d) return null;
    const s = window.__game.scene.getScene('game');
    for (let i = 0; i < 40; i++) {
      const z = [...d.znaki.values()].find((q) => q.cel && q.img);
      if (z) { s.player.setPosition(z.x + 10, z.y + 14); return true; }
      const n = [...d.znaki.values()].find((q) => !q.gotowy);
      if (n) s.player.setPosition(n.x + 10, n.y + 10);
      await new Promise((r) => setTimeout(r, 1000));
    }
    return false;
  });
  if (znak) {
    await czekaj(1500);
    const napis = await g(() => window.__game.scene.getScene('game').children.list.filter((o) => o.type === 'Text' && o.visible && /⚠/.test(o.text)).map((o) => o.text)[0]);
    console.log('drogowskaz:', napis);
    await shot('drogowskaz');
    if (napis) assert.ok(!/\d\s?(km|m)\b/.test(napis) && /min/.test(napis), `drogowskaz jako czas: ${napis}`);
  } else console.log('drogowskaz: brak znaku z celem w czasie testu (pominięte)');

  // ---------- 2. Akcja przy drzewach
  // Szuka drzewa: owocowe (działki) i do ścięcia (las Stary Gaj).
  const znajdz = async (rodzaj, miejsca) => {
    for (const [lat, lon] of miejsca) {
      await g(([lat, lon]) => { const s = window.__game.scene.getScene('game'); const p = s.city.fromLatLon(lat, lon); s.player.setPosition(p.x, p.y); s.cameras.main.centerOn(p.x, p.y); }, [lat, lon]);
      for (let i = 0; i < 25; i++) {
        await czekaj(1000);
        const t = await g((rodzaj) => {
          const s = window.__game.scene.getScene('game'), k = s.mapView.korony;
          let best = null, bd = 1e9;
          for (const zb of k.siatka.values()) for (const q of zb) {
            if (q.pada) continue;
            const ok = rodzaj === 'sad' ? q.t.o === 'sad' && k.owoce(q.t) > 0 : !!q.t.c;
            if (!ok) continue;
            const x = q.t.x / 2, y = q.t.y / 2, d = Math.hypot(x - s.player.x, y - s.player.y);
            if (d < bd) { bd = d; best = { x, y, id: `drzewo:${q.t.x},${q.t.y}` }; }
          }
          return best;
        }, rodzaj);
        if (t) return t;
      }
    }
    return null;
  };
  const podejdz = (t) => g((t) => { const s = window.__game.scene.getScene('game'); const f = s.city.freeNear?.(t.x, t.y + 9) ?? { x: t.x, y: t.y + 9 }; s.player.setPosition(f.x, f.y); s.player.face(t.x - f.x, t.y - f.y); s.cameras.main.centerOn(f.x, f.y); s.interactionSelection.clear(); }, t);
  const wybrany = () => g(() => { const s = window.__game.scene.getScene('game'); return { id: s.interactionSelection.id, label: s.interactionLabel?.visible ? s.interactionLabel.text : null, przycisk: document.querySelector('#hud-ster .hs-anapis:not([hidden])')?.textContent ?? null, czynnosc: s.czynnosc?.id ?? null }; });

  const sad = await znajdz('sad', [[51.2440, 22.5250], [51.2290, 22.5150], [51.2600, 22.5500], [51.2210, 22.5800]]);
  console.log('drzewo owocowe', sad);
  if (sad) {
    await podejdz(sad);
    await czekaj(700);
    let w = await wybrany();
    console.log('przy owocowym', w);
    assert.equal(w.id, sad.id, 'wybrane drzewo owocowe');
    assert.match(w.label ?? '', /Zbierz (jabłka|owoce)/);
    assert.match(w.przycisk ?? '', /Zbierz (jabłka|owoce)/, 'napis na przycisku Akcja');
    await shot('owocowe');
    const przed = await g((id) => { const s = window.__game.scene.getScene('game'); const [x, y] = id.slice(7).split(',').map(Number); const k = s.mapView.korony.hitAt(x / 2, y / 2 - 7, 4); return s.mapView.korony.owoce(k.t); }, sad.id);
    // Atak nie zbiera.
    await g((t) => { const s = window.__game.scene.getScene('game'); for (let i = 0; i < 3; i++) s.resolveAttack(new s.player.facing.constructor(t.x, t.y - 6), s.time.now + i * 1000); }, sad);
    await czekaj(400);
    const poAtaku = await g((id) => { const s = window.__game.scene.getScene('game'); const [x, y] = id.slice(7).split(',').map(Number); const k = s.mapView.korony.hitAt(x / 2, y / 2 - 7, 4); return s.mapView.korony.owoce(k.t); }, sad.id);
    assert.equal(poAtaku, przed, 'atak nie strąca owoców');
    // Akcja zbiera wszystkie.
    if (tel) await page.locator('#hud-ster .hs-akcja').tap(); else await page.keyboard.press('e');
    await czekaj(300);
    assert.ok((await wybrany()).czynnosc, 'czynność zbierania trwa');
    await shot('owocowe-zbieranie');
    await czekaj(2200);
    const poAkcji = await g((id) => { const s = window.__game.scene.getScene('game'); const [x, y] = id.slice(7).split(',').map(Number); const k = s.mapView.korony.hitAt(x / 2, y / 2 - 7, 4); return s.mapView.korony.owoce(k.t); }, sad.id);
    console.log('owoce przed/po akcji', przed, poAkcji);
    assert.equal(poAkcji, 0, 'Akcja strąciła owoce');
  } else console.log('brak drzewa owocowego w okolicy (pominięte)');

  const las = await znajdz('las', [[51.2058, 22.4890], [51.2100, 22.4960], [51.2650, 22.6100]]);
  console.log('drzewo do ścięcia', las);
  assert.ok(las, 'znalezione drzewo do ścięcia');
  await podejdz(las);
  await czekaj(700);
  let w = await wybrany();
  console.log('przy drzewie', w);
  assert.equal(w.id, las.id, 'wybrane drzewo');
  assert.equal(w.label, 'Ścinaj');
  assert.equal(w.przycisk, 'Ścinaj', 'napis na przycisku Akcja');
  await shot('drzewo');
  const stoi = (id) => g((id) => { const s = window.__game.scene.getScene('game'); const [x, y] = id.slice(7).split(',').map(Number); return !!s.mapView.korony.hitAt(x / 2, y / 2 - 7, 3); }, id);
  // Atak nie ścina.
  await g((t) => { const s = window.__game.scene.getScene('game'); for (let i = 0; i < 6; i++) s.resolveAttack(new s.player.facing.constructor(t.x, t.y - 7), s.time.now + i * 1000); }, las);
  await czekaj(400);
  assert.ok(await stoi(las.id), 'atak nie ściął drzewa');
  assert.equal((await wybrany()).czynnosc, null, 'atak nie zaczął ścinania');
  // Trafienie przerywa ścinanie.
  if (tel) await page.locator('#hud-ster .hs-akcja').tap(); else await page.keyboard.press('e');
  await czekaj(500);
  assert.equal((await wybrany()).czynnosc, las.id, 'ścinanie trwa');
  await shot('scinanie');
  await g(() => { const s = window.__game.scene.getScene('game'); s.player.hp = Math.max(1, s.player.hp - 1); s.player.extra = 0; });
  await czekaj(300);
  assert.equal((await wybrany()).czynnosc, null, 'trafienie przerwało ścinanie');
  assert.ok(await stoi(las.id), 'drzewo stoi po przerwaniu');
  await shot('przerwane');
  // Pełne ścięcie.
  await czekaj(1600);
  if (tel) await page.locator('#hud-ster .hs-akcja').tap(); else await page.keyboard.press('e');
  await czekaj(3000);
  assert.ok(!(await stoi(las.id)), 'Akcja ścięła drzewo');

  // ---------- 2. wybór celu: drzwi, rozmówca i drzewo obok siebie – podświetlenie zgadza się z wykonaniem
  const wybor = await g(() => {
    const s = window.__game.scene.getScene('game');
    const c = s.interactionCandidates();
    s.updateInteractionTarget();
    return { kandydaci: c.map((t) => t.id).slice(0, 8), wybrany: s.interactionSelection.id };
  });
  console.log('kandydaci obok', wybor);
  assert.ok(errors.length === 0, 'błędy strony: ' + errors.join(' | '));
  console.log(`OK (${tag})`);
} catch (e) {
  await shot('blad').catch(() => {});
  console.error(e);
  console.error('błędy strony:', errors);
  process.exitCode = 1;
} finally {
  await browser.close();
}
