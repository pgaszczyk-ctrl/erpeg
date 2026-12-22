// Ready-made chibi frames (owner, 20 Dec 2026: „rozwiąż raz na zawsze problem niezaładowanych zasobów”).
// 1) Load time: from the tap on „Kontynuuj” to the map shown (loading cover gone, first view ready).
// 2) A busy street: the hero walks, townsfolk walk, creatures chase him – every visible walker shows a walking frame
//    (never a standing one while moving). The check reads the displayed texture's pose from the frame cache, so it
//    works on old builds too (STARY=1 only reports, no asserts).
// Run: npx vite preview --port 4173 & PORT=4173 node scripts/tests/browser-chibi-atlas.mjs
//   TELEFON=1 (phone), MIASTO=krakow (world sample data/world-sample/krakow.pmtiles), POMIN_RUCH=1 (load time only),
//   POWTORZ=1 (a second visit in the same browser profile: device-cached frames).
//   AWARIA=siec|png|limit (isolated atlas failure, recovery, retry cap; use a fresh context for each).
import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const PORT = process.env.PORT || 4173;
const TELEFON = process.env.TELEFON === '1';
const MIASTO = process.env.MIASTO || 'lublin';
const STARY = process.env.STARY === '1';
await mkdir('work/chibi-atlas', { recursive: true });
const sample = MIASTO !== 'lublin' ? await readFile(`data/world-sample/${MIASTO}.pmtiles`) : null;
// Lublin: Krakowskie Przedmieście (pedestrian street); Kraków: the Main Square's edge.
const LL = MIASTO === 'lublin' ? [51.24830, 22.56330] : [50.0590, 19.9372];

const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const AWARIA = process.env.AWARIA || '';
const ctx = await browser.newContext(TELEFON
  ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'pl-PL', serviceWorkers: AWARIA ? 'block' : 'allow' }
  : { viewport: { width: 1280, height: 720 }, locale: 'pl-PL', serviceWorkers: AWARIA ? 'block' : 'allow' });
assert(['', 'siec', 'png', 'limit'].includes(AWARIA));
assert(!AWARIA || (!STARY && process.env.POWTORZ !== '1'), 'fault cases need a fresh, current build');
await ctx.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
await ctx.routeWebSocket('**/*',ws=>ws.close());
let blokada = !!AWARIA;
const zapytania = { json: 0, png: 0 };
if (AWARIA) await ctx.route(u => /\/chibi\/ludzie(?:\.json|[^/]*\.png)$/.test(u.pathname), async r => {
  const json = r.request().url().endsWith('.json');
  zapytania[json ? 'json' : 'png']++;
  if (blokada && AWARIA !== 'png' && json) return r.abort('internetdisconnected');
  if (blokada && AWARIA === 'png' && !json) return r.fulfill({ status: 200, contentType: 'image/png', body: 'corrupt PNG' });
  return r.continue();
});
const save = { wersjaExp: 2, coins: 10, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 }, ...(sample ? { at: { m: `w:${LL[0].toFixed(4)},${LL[1].toFixed(4)}`, x: 0, y: 0, s: 1.92 } } : {}) };
await ctx.route('**/*.supabase.co/**', (r) => {
  const n = new URL(r.request().url()).pathname.split('/').pop();
  let body = null;
  if (n === 'login') body = { token: 't', player: { name: 'Jam', idik: 'LOCALXYZ', start_place: 'x', start_x: 7600, start_y: 6400, map_scale: 1.92, save, exp: '450', dead: false, age: 12, konto: true, immortal: true } };
  if (/game_content|school_quizzes|game_ports|kurier_wiesci|my_characters/.test(n)) body = [];
  if (n === 'game_settings') body = {};
  if (n === 'server_now') body = new Date().toISOString();
  if (n === 'weather') body = { cell: 'test', at: new Date().toISOString(), h: [] };
  if (['heartbeat', 'save_game', 'save_game_v2', 'logout', 'log_error'].includes(n)) body = true;
  return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
});
if (sample) await ctx.route((u) => u.pathname.endsWith('/sample.pmtiles'), (route) => {
  const m = /bytes=(\d+)-(\d+)/.exec(route.request().headers().range ?? '');
  if (!m) return route.fulfill({ status: 200, body: sample });
  const a = +m[1], b = Math.min(+m[2], sample.length - 1);
  return route.fulfill({ status: 206, body: sample.subarray(a, b + 1), headers: { 'Content-Range': `bytes ${a}-${b}/${sample.length}`, 'Accept-Ranges': 'bytes' } });
});
const errs = [];

async function wejdz() {
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('exp-postac', JSON.stringify({ name: 'Jam', code: 'LOCALXYZ' })); localStorage.setItem('exp-instalacja-proponowana', '1'); } catch { /* */ } });
  const world = sample ? `&world=http://127.0.0.1:${PORT}/sample.pmtiles` : '';
  await p.goto(`http://127.0.0.1:${PORT}/?wysokoscSlonca=40&lang=pl&ostrosc=1&pogoda=czysto&slonce=0${world}`);
  const go = p.locator('button', { hasText: 'Kontynuuj' });
  await go.waitFor({ timeout: 90000 });
  await p.waitForTimeout(1500); // the menu's own background loading settles, as for a player reading it
  await p.evaluate(() => document.querySelectorAll('dialog#instalacja').forEach((d) => d.remove()));
  // When the map's first view was painted and when every figure in view had its frame (characters' share of the wait).
  await p.evaluate(() => {
    const t0 = performance.now(), w = window.__czasy = {};
    const krok = () => {
      const g = window.__game?.scene.getScene('game'), cam = g?.cameras?.main;
      if (g?.mapView && cam && window.__game.scene.isActive('game')) {
        if (!w.mapa && g.mapView.firstViewReady(cam)) w.mapa = Math.round(performance.now() - t0);
        const hero = g.ludzik3d?.gotowy !== false, ludzie = g.ludzieChibi?.gotowe(cam.worldView) ?? true;
        if (!w.bohater && hero && g.ludzik3d) w.bohater = Math.round(performance.now() - t0);
        if (!w.postacie && hero && ludzie && g.stworyChibi?.gotowe !== false && g.populated) w.postacie = Math.round(performance.now() - t0);
      }
      if (!w.postacie || !w.mapa) requestAnimationFrame(krok);
    };
    requestAnimationFrame(krok);
  });
  const t0 = Date.now();
  await (TELEFON ? go.tap() : go.click());
  await p.waitForFunction(() => {
    const g = window.__game?.scene.getScene('game');
    const cover = document.querySelector('#loading-map');
    return window.__game?.scene.isActive('game') && g.firstViewReady?.() && (!cover || cover.hidden);
  }, null, { timeout: 180000, polling: 50 });
  return { p, ms: Date.now() - t0, czasy: await p.evaluate(() => window.__czasy) };
}

/** The pose of the texture an image shows (from the frame cache's key), on any build. */
const STAN = () => {
  const g = window.__game.scene.getScene('game');
  const prac = g.ludzieChibi?.p ?? g.stworyChibi?.p;
  if (!window.__pozy || window.__pozyN !== prac.gotowe.size) {
    window.__pozy = new Map([...prac.gotowe].map(([k, kl]) => [kl.klucz, /"(chod|bieg)":1/.test(k)]));
    window.__pozyN = prac.gotowe.size;
  }
  const v = g.cameras.main.worldView, inView = (o) => o.x > v.x && o.x < v.right && o.y > v.y && o.y < v.bottom;
  const r = { ludzie: 0, idacy: 0, sunacy: 0, stwory: 0, stworyIda: 0, stworySuna: 0, bohaterSunie: 0, licznik: 0 };
  for (const [a, s] of g.ludzieChibi?.sloty ?? []) {
    if (!s.img.visible || !inView(a)) continue;
    r.ludzie++;
    const prev = window.__poz?.get(a); const moved = prev && Math.hypot(prev[0] - a.x, prev[1] - a.y) > 0.3;
    if (moved && !a.getData?.('chibiPoza')) { r.idacy++; if (window.__pozy.get(s.img.texture.key) === false) r.sunacy++; }
    r.licznik += s.img.getData('chibiStoiWRuchu') ?? 0;
  }
  window.__poz ??= new Map();
  for (const [a] of g.ludzieChibi?.sloty ?? []) window.__poz.set(a, [a.x, a.y]);
  for (const e of g.enemies ?? []) {
    if (!e.visible || !inView(e) || !e.texture.key.startsWith('chibi:')) continue;
    r.stwory++;
    const atak = e.modelAttack && e.czasModelu(g.time.now) < e.modelAttack.end;
    if (e.vel?.lengthSq() > 1 && !atak && !e.isDead && !e.isDazed?.(g.time.now)) { r.stworyIda++; if (window.__pozy.get(e.texture.key) === false) r.stworySuna++; }
    r.licznik += e.getData('chibiStoiWRuchu') ?? 0;
  }
  const bh = g.ludzik3d?.obrazy?.()[0];
  if (bh) r.licznik += bh.getData('chibiStoiWRuchu') ?? 0;
  r.atlas = window.__atlasChibi ? Object.fromEntries(window.__atlasChibi.atlasy) : null;
  r.atlasKlatek = window.__atlasChibi?.klatek();
  r.kolejka = prac.czeka;
  return r;
};

const { p, ms, czasy } = await wejdz();
console.log(`${MIASTO} ${TELEFON ? 'telefon' : 'komputer'}: ładowanie ${ms} ms`, czasy);
const wynik = { miasto: MIASTO, telefon: TELEFON, ladowanieMs: ms, czasy };
if (AWARIA) {
  const stanAtlasu = () => window.__atlasChibi.atlasy.get('ludzie');
  const siec = async online => p.evaluate(online => {
    // Simulate the OS connectivity signal while keeping the local map/RPC fixtures accessible.
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => online });
    window.dispatchEvent(new Event(online ? 'online' : 'offline'));
  }, online);
  const wieleWywolan = () => p.evaluate(() => {
    const prac = window.__game.scene.getScene('game').ludzieChibi.p;
    for (let i = 0; i < 500; i++) prac.wczytajAtlas('ludzie');
  });
  const czekajNaLiczbe = async (n, timeout = 100000) => {
    const t = Date.now();
    while (zapytania.json < n && Date.now() - t < timeout) await p.waitForTimeout(100);
    assert.equal(zapytania.json, n);
    await p.waitForFunction(() => window.__atlasChibi.atlasy.get('ludzie') === 'brak');
  };
  await p.waitForFunction(() => window.__atlasChibi?.atlasy.get('ludzie') === 'brak');
  assert.equal(await p.evaluate(() => window.__atlasChibi.klucze().filter(k => /^(N|Z)\|/.test(k)).length), 0,
    'failed atlas must not publish incomplete frames');
  if (AWARIA === 'limit') {
    await czekajNaLiczbe(4);
    await wieleWywolan();
    await p.waitForTimeout(1600);
    assert.equal(zapytania.json, 4, 'render loop must not reset the retry budget');
    await siec(false); await siec(true);
    await czekajNaLiczbe(5);
    await siec(false); await siec(true); await wieleWywolan();
    await p.waitForTimeout(1600);
    assert.equal(zapytania.json, 5, 'even repeated connectivity events must have a hard cap');
    assert.deepEqual(errs, []);
    console.log('OK: retry limit', zapytania);
    await browser.close();
    process.exit(0);
  }
  // Hold the outage while a real game scene is running, then verify the visible fallbacks.
  await siec(false);
  await p.waitForTimeout(500); // let already-started routes settle
  const przed = { ...zapytania };
  await wieleWywolan();
  await p.waitForTimeout(1600);
  assert.deepEqual(zapytania, przed, 'no new network requests while offline');
  await p.evaluate(([lat, lon]) => {
    const g = window.__game.scene.getScene('game');
    const t = g.city.fromLatLon(lat, lon), q = g.city.reachableNear?.(t.x, t.y) ?? g.city.freeNear(t.x, t.y);
    g.player.setPosition(q.x, q.y); g.cameras.main.centerOn(q.x, q.y);
  }, LL);
  await p.waitForFunction(() => {
    const g = window.__game.scene.getScene('game'), v = g.cameras.main.worldView;
    return [...(g.ludzieChibi?.sloty ?? [])].some(([a]) => a.active && a.visible && a.alpha > 0 && v.contains(a.x, a.y));
  }, null, { timeout: 30000 });
  wynik.awariaWidocznosc = await p.evaluate(() => {
    const g = window.__game.scene.getScene('game'), v = g.cameras.main.worldView;
    const npc = [...g.ludzieChibi.sloty].filter(([a]) => a.active && a.visible && a.alpha > 0 && v.contains(a.x, a.y));
    return { bohater: !!(g.ludzik3d?.obrazy?.().some(o => o.visible) || g.player.visible),
      npc: npc.length, niewidoczni: npc.filter(([a, s]) => !s.img.visible && a.isCropped).length };
  });
  assert(wynik.awariaWidocznosc.bohater && wynik.awariaWidocznosc.npc > 0);
  assert.equal(wynik.awariaWidocznosc.niewidoczni, 0, 'NPC must retain a visible fallback');
  await p.screenshot({ path: `work/chibi-atlas/awaria-${AWARIA}-${TELEFON ? 'tel' : 'pc'}.png` });
  blokada = false;
  await siec(true);
  await p.waitForFunction(() => window.__atlasChibi.atlasy.get('ludzie') === 'jest', null, { timeout: 60000 });
  assert(await p.evaluate(() => window.__atlasChibi.klucze().some(k => k.startsWith('N|'))));
  if (AWARIA === 'png') {
    assert.equal(zapytania.json, 1, 'a valid manifest is not downloaded again after PNG decode failure');
    assert(zapytania.png >= 2 && zapytania.png <= 5);
  } else assert(zapytania.json >= 2 && zapytania.json <= 5);
  const po = { ...zapytania };
  await wieleWywolan(); await p.waitForTimeout(1500);
  assert.deepEqual(zapytania, po, 'loaded atlas is not requested again');
  wynik.awaria = { typ: AWARIA, zapytania: po, stan: await p.evaluate(stanAtlasu) };
}
// In the browser too: an atlas frame and the same frame drawn by the worker give the same picture.
if (!STARY) wynik.pikseleJakZWorkera = await p.evaluate(async () => {
  const prac = window.__game.scene.getScene('game').ludzieChibi.p, tex = window.__game.textures;
  const klucze = window.__atlasChibi.klucze();
  const dane = (kl) => { const c = tex.get(kl.klucz).getSourceImage(); return c.getContext('2d').getImageData(0, 0, c.width, c.height).data; };
  let zgodnych = 0;
  for (let i = 0; i < 6; i++) {
    const key = klucze[(i * 977) % klucze.length], cz = key.split('|');
    const grupa = cz[0], H = +cz[1], faza = +cz.at(-1), k = +cz.at(-2), o = JSON.parse(cz.slice(2, -2).join('|'));
    const a = prac.ma(o, k, faza, H, grupa);
    let w; for (let t = 0; t < 200 && !(w = prac.klatka(o, k, faza, 99, H, 'T' + grupa)); t++) await new Promise((r) => setTimeout(r, 100));
    if (!a || !w || a.w !== w.w || a.h !== w.h || a.ox !== w.ox || a.oy !== w.oy) return { blad: key.slice(0, 60) };
    const da = dane(a), dw = dane(w);
    for (let j = 0; j < da.length; j++) if (da[j] !== dw[j]) return { blad: 'piksel ' + key.slice(0, 60) };
    zgodnych++;
  }
  return zgodnych;
});
console.log('atlas = worker:', wynik.pikseleJakZWorkera);
if (process.env.POWTORZ === '1') {
  await p.close();
  const drugi = await wejdz();
  wynik.drugieMs = drugi.ms; wynik.drugieCzasy = drugi.czasy;
  console.log(`drugie wejście: ${drugi.ms} ms`);
  await drugi.p.close();
} else if (process.env.POMIN_RUCH !== '1') {
  // To the busy street, then walk along it with creatures chasing.
  await p.evaluate(([lat, lon]) => {
    document.querySelectorAll('.m-screen, #samouczek-krok').forEach((e) => e.remove());
    const g = window.__game.scene.getScene('game');
    const t = g.city.fromLatLon(lat, lon), q = g.city.reachableNear?.(t.x, t.y) ?? g.city.freeNear(t.x, t.y);
    g.player.setPosition(q.x, q.y); g.cameras.main.centerOn(q.x, q.y);
  }, LL);
  await p.waitForTimeout(5000);
  await p.evaluate(() => {
    const g = window.__game.scene.getScene('game'), pl = g.player;
    window.__stwory = ['wilk', 'glut', 'szkielet', 'bandyta', 'warg', 'driada'].map((k, i) => {
      const a = (i / 6) * Math.PI * 2;
      const q = g.city.freeNear(pl.x + Math.cos(a) * 110, pl.y + Math.sin(a) * 80);
      return g.spawnEnemy(q.x, q.y, undefined, k);
    });
  });
  const probki = [];
  const klawisze = ['ArrowLeft', 'ArrowRight', 'ArrowRight', 'ArrowLeft'];
  for (let i = 0; i < 4; i++) {
    await p.keyboard.down(klawisze[i]);
    for (let j = 0; j < 16; j++) { await p.waitForTimeout(220); probki.push(await p.evaluate(STAN)); }
    await p.keyboard.up(klawisze[i]);
    for (let j = 0; j < 4; j++) { await p.waitForTimeout(220); probki.push(await p.evaluate(STAN)); }
  }
  await p.screenshot({ path: `work/chibi-atlas/${MIASTO}-${TELEFON ? 'tel' : 'pc'}${STARY ? '-przed' : ''}.png` });
  const suma = (k) => probki.reduce((s, x) => s + x[k], 0);
  Object.assign(wynik, {
    probek: probki.length, ludziWidac: Math.max(...probki.map((x) => x.ludzie)), ludziIdacych: suma('idacy'), sunacychLudzi: suma('sunacy'),
    stworyIda: suma('stworyIda'), stworySuna: suma('stworySuna'), licznikStoiWRuchu: probki.at(-1).licznik,
    atlas: probki.at(-1).atlas, atlasKlatek: probki.at(-1).atlasKlatek, kolejkaNaKoniec: probki.at(-1).kolejka,
  });
}
console.log(JSON.stringify(wynik));
console.log({ errs });
if (!STARY) {
  assert.deepEqual(errs, []);
  assert.equal(wynik.pikseleJakZWorkera, 6, 'atlas frames look exactly like worker frames');
  if (wynik.probek) {
    assert(wynik.ludziIdacych > 0, 'townsfolk walked in view');
    assert(wynik.stworyIda > 0, 'creatures walked in view');
    assert.equal(wynik.sunacychLudzi, 0, 'a townsperson glided (standing frame while moving)');
    assert.equal(wynik.stworySuna, 0, 'a creature glided');
    assert.equal(wynik.licznikStoiWRuchu, 0, 'the game counted a standing frame in motion');
    assert.equal(wynik.atlas?.ludzie, 'jest', 'the townsfolk atlas is in');
  }
  console.log('OK');
}
await browser.close();
