// „Nabór do straży” (start tutorial v2) in the real game on the real Lublin map; RPCs are mocked.
// VITE_TEST=1 npm run build, then: node scripts/tests/browser-nabor.mjs (TELEFON=1 = phone, JEZYK=en,
// LL=lat,lon = another start spot, ZASTEPCZE=1 = an empty fixture map: every point must be a stand-in).
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { preview } from 'vite';
const port = Number(process.env.PORT || 4175);
const server = await preview({ build: { outDir: process.env.BUILD_DIR || 'dist' }, preview: { host: '127.0.0.1', port, strictPort: true } });
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const mobile = process.env.TELEFON === '1', lang = process.env.JEZYK || 'pl', fix = process.env.ZASTEPCZE === '1';
const tag = `${fix ? 'zast' : 'lublin'}-${mobile ? 'tel' : 'pc'}-${lang}`;
const [LAT, LON] = (process.env.LL || '51.2465,22.5590').split(',').map(Number);
const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] }).catch(async (e) => { await new Promise((r) => server.httpServer.close(r)); throw e; });
await mkdir('work/nabor', { recursive: true });
const ring = [0, 0, 5760, 0, 0, 5760, -5760, 0];
const map = { unitsPerM: 1.92, w: 3000, h: 3000, bounds: { minLat: 51.2, maxLat: 51.3, minLon: 22.4, maxLon: 22.5 }, boundary: [ring], areas: [['grass', ring]], lines: [['minor', 0, [0, 2880, 5760, 0], 'Test road']], buildings: [], pois: [], towns: [['Lublin', 2880, 2880]] };
let saved = { coins: 0, story: { st: 'start', walked: 0 }, flagi: {}, bag: [], equip: { bron: 'kijek', zbroja: 'skorzana_zbroja_jakosc0' }, language: lang }, exp = 0;
const errors = [];
const context = await browser.newContext({ viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 800 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1, locale: lang === 'pl' ? 'pl-PL' : 'en-US' });
if (fix) await context.route('**/map/world.json', r => r.fulfill({ json: { lublin: [], towns: [], edges: [] } }));
if (fix) await context.route('**/map/lublin.json', (r) => r.fulfill({ json: map }));
await context.route('**/*.supabase.co/**', (route) => {
  const name = new URL(route.request().url()).pathname.split('/').pop(), req = route.request().postDataJSON() ?? {};
  let body = null;
  if (name === 'login') body = { token: 'fixture', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 2880, start_y: 2880, map_scale: 1.92, save: saved, exp, dead: false, died_at: null, age: 6, konto: true } };
  if (name === 'save_game') { saved = structuredClone(req.p_save); exp = req.p_exp; body = true; }
  if (['heartbeat', 'logout', 'log_error'].includes(name)) body = true;
  if (['game_content', 'school_quizzes', 'game_ports', 'kurier_wiesci', 'my_characters', 'game_stwory'].includes(name)) body = [];
  if (['game_settings', 'settings'].includes(name)) body = {};
  if (name === 'server_now') body = new Date().toISOString();
  if (name === 'weather') body = null;
  return route.fulfill({ json: body });
});
const page = await context.newPage();
page.on('pageerror', (e) => errors.push(e.message));
await page.addInitScript(() => { window.__dialogi = []; window.addEventListener('load', () => { const poll = setInterval(() => { const g = window.__game; if (!g) return; g.events.on('dialog', (d) => window.__dialogi.push(d)); clearInterval(poll); }, 5); }); });
const ev = (fn, arg) => page.evaluate(fn, arg);
const go = async () => {
  await page.goto('about:blank');
  await page.goto(`http://127.0.0.1:${port}/?lang=${lang}&pogoda=czysto&ostrosc=1&live=1&nabor=1#postac=Jam&kod=ANGELIKA`);
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 180000 });
  await page.waitForFunction(() => document.getElementById('loading-map')?.hidden !== false, null, { timeout: 60000 });
};
const N = () => ev(() => { const s = window.__game.scene.getScene('game'); return { ...s.nabor.s, zajety: s.nabor.zajety }; });
const czekajEtap = (etap) => page.waitForFunction((e) => { const n = window.__game.scene.getScene('game').nabor; return n.s?.etap === e && !n.zajety; }, etap, { timeout: 30000 });
const choose = (i) => ev((i) => { const d = window.__dialogi.at(-1); window.__game.scene.getScene('ui').closeDialog(); d.onChoose(i); }, i);
const ostatni = () => ev(() => { const d = window.__dialogi.at(-1); return d && { title: d.title, text: d.text, buttons: d.buttons }; });
const czekajDialog = async (re) => { await page.waitForFunction((src) => new RegExp(src).test(window.__dialogi.at(-1)?.title + ' ' + window.__dialogi.at(-1)?.text), re.source, { timeout: 20000 }); return ostatni(); };
/** Stands next to one of ours and presses E (the real interaction path: selection → the highlighted target). */
const pogadaj = async (kto) => {
  const ok = await ev((kto) => {
    const s = window.__game.scene.getScene('game'), t = s.nabor.interactionTargets().find((q) => q.id === `nabor:${kto}`);
    if (!t) return false;
    s.player.setPosition(t.x + 6, t.y + 4); s.player.vel.set(0, 0); s.talkReadyAt = 0;
    return true;
  }, kto);
  assert(ok, `no target ${kto}`);
  await page.waitForTimeout(500);
  const before = await ev(() => window.__dialogi.length);
  await page.keyboard.press('e');
  await page.waitForFunction((b) => window.__dialogi.length > b, before, { timeout: 8000 }).catch(async () => {
    // A phone has no E: the ACT button does the same.
    await ev(() => window.__game.scene.getScene('game').interactChain(window.__game.scene.getScene('game').player.hitPoint(), false, false));
    await page.waitForFunction((b) => window.__dialogi.length > b, before, { timeout: 8000 });
  });
  return ostatni();
};
const traf = (cel, rodzaj, ile = 1) => ev(([cel, rodzaj, ile]) => {
  const s = window.__game.scene.getScene('game'), nb = s.nabor;
  const list = cel === 'kukla' ? [nb.kukla] : nb.partnerzy.map((p) => p.s);
  for (const e of list) for (let i = 0; i < ile; i++) if (e?.active) e.hit(s.player.getCenter(), s.time.now, Math.max(1, e.hp / 8), { rodzaj, bohater: true });
}, [cel, rodzaj, ile]);
const zrzut = (n) => page.screenshot({ path: `work/nabor/${tag}-${n}.png` });
try {
  await go();
  // Start spot: a reachable point near the asked lat/lon, then a fresh character with the offer.
  const start = fix ? { x: 2880, y: 2880 } : await ev(([lat, lon]) => { const s = window.__game.scene.getScene('game'), p = s.city.fromLatLon(lat, lon), q = s.city.reachableNear(p.x, p.y); return { x: q.x, y: q.y }; }, [LAT, LON]);
  saved.story = { st: 'start', walked: 0, nabor: { wersja: 2, status: 'oferta', etap: 'oferta', mapa: '', miasto: '', miejsca: {}, kuklaMiecz: 0, kuklaLuk: 0, tarcza: 0, tarczaExtra: 0, podejscia: 0, nagrody: [], oczekujace: [], pozyczone: [], papiery: [], galezie: [] } };
  saved.tu = { m: 'lublin', x: start.x, y: start.y, s: 1.92 };
  const t0 = Date.now();
  await go();
  await page.waitForFunction(() => { const n = window.__game.scene.getScene('game').nabor; return n.s?.mapa && !n.zajety; }, null, { timeout: 90000 });
  const plan = await ev(() => {
    const s = window.__game.scene.getScene('game'), nb = s.nabor, P = (k) => nb.punkt(k);
    const d = (a, b) => Math.round(Math.hypot(a.x - b.x, a.y - b.y) / 1.92);
    const st = { x: s.player.x, y: s.player.y };
    return { miejsca: nb.s.miejsca, prosto: { nabor: d(st, P('nabor')), posterunek: d(P('nabor'), P('posterunek')), plac: d(P('posterunek'), P('plac')) } };
  });
  console.log('plan', Math.round((Date.now() - t0) / 1000) + 's', 'ms (nabór/posterunek/plac):', JSON.stringify(await ev(() => window.__naborCzasy)), JSON.stringify(plan));
  assert(saved.story.nabor.mapa === 'lublin', 'places saved at once');
  if (fix) assert(plan.miejsca.posterunek.zastepczy, 'empty map: a field post');
  else if (!process.env.LL) assert.equal(plan.miejsca.posterunek.zastepczy, false, 'Lublin centre: a real post');
  await page.waitForTimeout(2500);
  await zrzut('1-nabor');
  // A single refusal gives directions back to the post. Signing up later still works.
  let d = await pogadaj('dowodca');
  assert.match(d.text, lang === 'pl' ? /szkoleniu straży/ : /guard training/);
  assert.deepEqual(d.buttons, lang === 'pl' ? ['Zapisuję się', 'Może później'] : ['Sign me up', 'Maybe later']);
  await choose(1);
  d = await czekajDialog(/na posterunku|at the guard post/);
  assert.equal(d.buttons.length, 1);
  await page.waitForFunction(() => window.__game.scene.getScene('game').nabor.s.status === 'odmowa' && !window.__game.scene.getScene('game').nabor.zajety);
  await choose(0);
  d = await pogadaj('dowodca'); await choose(0);
  await czekajEtap('dostawa');
  await czekajDialog(/zgłoszenie|application/); await choose(0); await choose(0);
  assert.equal(saved.equip.bron, 'miecz_rekruta');
  assert.equal(saved.equip.dystans, 'tarcza_drewniana');
  assert.deepEqual(saved.story.nabor.pozyczone.sort(), ['miecz_rekruta', 'tarcza_drewniana']);
  // The lent kit can't be dropped.
  assert.equal(await ev(() => { const g = window.__gear; g.bag.push({ item: 'miecz_rekruta' }); return window.__inv?.dropFromBag ? 'x' : 'ok'; }), 'ok');
  await ev(() => window.__gear.bag.pop());
  // A reload keeps the places.
  const miejsca = saved.story.nabor.miejsca;
  await go(); await czekajEtap('dostawa');
  assert.deepEqual((await N()).miejsca, miejsca, 'places survive a reload');
  const q = await ev(() => window.__game.scene.getScene('game').activeQuests()[0]);
  assert.equal(q.id, 'nabor.straz.v2'); assert(q.pos, 'arrow to the post');
  // Owner, 7 Dec 2026: hitches of ~300 ms every second after loading came from the arrow's street routing. Now the
  // arrow just points at the goal, so building the quest list must stay cheap.
  const msZadan = await ev(() => { const s = window.__game.scene.getScene('game'); s.player.x += 40; const t = performance.now(); for (let i = 0; i < 20; i++) { s.player.x += 3; s.activeQuests(); } s.player.x -= 100; return (performance.now() - t) / 20; });
  console.log('activeQuests ms:', msZadan.toFixed(2)); assert(msZadan < 20, `quest list too slow: ${msZadan} ms`);
  d = await pogadaj('urzednik'); await choose(0);
  await czekajEtap('trener');
  d = await czekajDialog(/pierwsze zadanie|first task/); await choose(0);
  d = await pogadaj('trener'); await choose(0); await czekajEtap('kukla');
  await page.waitForTimeout(800);
  // One real sword swing at the dummy (Space), then the rest straight on the dummy.
  await ev(() => { const s = window.__game.scene.getScene('game'), k = s.nabor.kukla; s.player.setPosition(k.x - 9, k.y); s.player.face?.(1, 0); s.player.facing.set(1, 0); });
  await page.waitForTimeout(400);
  await page.keyboard.press('Space');
  await page.waitForTimeout(900);
  // The dummy stands on grass/earth, at least 15 m from any street's edge (owner, 6 Dec 2026).
  const grunt = await ev(() => { const s = window.__game.scene.getScene('game'), k = s.nabor.kukla, c = s.city, PX = 1.92, R = 15 * PX; let ulica = Infinity; for (const l of c.query({ x0: k.x - 80, y0: k.y - 80, x1: k.x + 80, y1: k.y + 80 }).lines) if (['major', 'medium', 'minor', 'service', 'pedestrian'].includes(l.kind)) { let m = Infinity; for (let i = 0; i + 3 < l.pts.length; i += 2) { const ax = l.pts[i], ay = l.pts[i + 1], bx = l.pts[i + 2], by = l.pts[i + 3], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((k.x - ax) * dx + (k.y - ay) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(ax + dx * t - k.x, ay + dy * t - k.y)); } ulica = Math.min(ulica, (m - l.width / 2) / PX); } return { pod: c.surfaceAt(k.x, k.y), ulicaM: Math.round(ulica) }; });
  console.log('kukła', JSON.stringify(grunt));
  // The square is trampled earth now (owner, 7 Dec 2026): walked like a dirt path, no trees or tall grass on it.
  assert(['trawa', 'piasek', 'pole', 'bloto', 'sciezka'].includes(grunt.pod), 'dummy on grass/earth: ' + grunt.pod);
  const placOk = await ev(() => { const s = window.__game.scene.getScene('game'), sd = s.city.siedliska.find((q) => q.plac); return sd && { srodek: s.city.surfaceAt(sd.x, sd.y), slupki: s.children.list.filter((o) => o.texture?.key === 'nabor-slupek').length }; });
  console.log('plac', JSON.stringify(placOk));
  assert(placOk && placOk.srodek === 'sciezka' && placOk.slupki >= 8, 'training square: trampled ground + posts');
  // Task line last, marked for copper italics.
  { const t = (await ostatni()).text; assert(/\u2063📜/.test(t) && t.trim().endsWith(t.split('\u2063')[1].trim()), 'task line last'); }
  assert(grunt.ulicaM >= 15, 'dummy ≥ 15 m from a street: ' + grunt.ulicaM);
  const poCiosie = (await N()).kuklaMiecz;
  console.log('kukła po prawdziwym ciosie:', poCiosie);
  await zrzut('2-kukla');
  await traf('kukla', 'ostrze', 10 - poCiosie);
  assert.equal((await N()).kuklaMiecz, 10);
  d = await pogadaj('trener'); await choose(0);
  await page.waitForFunction(() => window.__game.scene.getScene('game').nabor.runda?.tryb === 'sparing');
  await page.waitForTimeout(2500);
  await zrzut('3-sparing');
  assert.equal(await ev(() => window.__game.scene.getScene('game').player.hp > 0), true);
  // Real blows (owner, 7 Dec 2026): the trainer hits like an enemy and the round stops at half the hero's life,
  // then he patches the hero up.
  const bicie = await ev(() => {
    const s = window.__game.scene.getScene('game'), nb = s.nabor, p = nb.partnerzy[0], hp0 = s.player.hp;
    let n = 0, min = hp0;
    while (s.player.hp > hp0 / 2 && n++ < 400) { s.player.invulnerableUntil = 0; nb.ranaCwiczebna(1, p.s); min = Math.min(min, s.player.hp); }
    return { hp0, min, max: window.__game.scene.getScene('game').player.hp, n };
  });
  await page.waitForTimeout(300);
  const poBiciu = await ev(() => ({ hp: window.__game.scene.getScene('game').player.hp, runda: !!window.__game.scene.getScene('game').nabor.runda }));
  console.log('sparing bicie', JSON.stringify(bicie), JSON.stringify(poBiciu));
  assert(bicie.min < bicie.hp0 && bicie.min > 0, 'blows hurt for real, never knock out');
  assert(!poBiciu.runda && poBiciu.hp === bicie.hp0, 'stops at half, patched up after');
  d = await czekajDialog(/Stop!/); await choose(0);
  await page.waitForFunction(() => window.__game.scene.getScene('game').nabor.runda?.tryb === 'sparing');
  await traf('sparing', 'ostrze', 30);
  await czekajEtap('dwojka');
  d = await czekajDialog(/Tadeusz, Julka/); await choose(0);
  await page.waitForFunction(() => window.__game.scene.getScene('game').nabor.runda?.tryb === 'dwojka');
  await page.waitForTimeout(1500);
  await zrzut('4-dwojka');
  await traf('dwojka', 'ostrze', 30);
  d = await czekajDialog(/oboje|both out/); await choose(0);
  await czekajEtap('dokument');
  d = await czekajDialog(/jako-taki|so-so/); await choose(0);
  d = await pogadaj('trener');
  assert.match(d.text, /piórem|pen/); await choose(0);
  await ev(() => { window.__game.scene.getScene('game').nabor.s.dokumentOd -= 301000; });
  d = await pogadaj('trener'); await choose(0); await czekajEtap('decyzja');
  // Decision: B, C, then A.
  d = await pogadaj('urzednik');
  assert.equal(d.buttons.length, 4);
  assert.match(d.buttons[1], /mieczem|sword/);
  assert.match(d.buttons[2], /rabusiami|robbers/);
  assert.match(d.buttons[3], /przerwy|break/);
  await choose(1); await czekajEtap('b_krzepa'); await czekajDialog(/trenerowi|trainer/); await choose(0);
  d = await pogadaj('trener'); assert.match(d.text, /Krzepa|Strength/); await choose(0);
  await ev(() => { window.__gear.skills.miecz = 5000; });
  d = await pogadaj('trener'); await choose(0); await czekajEtap('decyzja');
  assert(saved.bag.some((s) => s.item === 'zelazny_jakosc2'), 'B: better sword');
  d = await pogadaj('urzednik'); assert.equal(d.buttons.length, 3, 'B not again');
  const miksturyPrzed = await ev(() => window.__game.scene.getScene('game').potions());
  await choose(1); await czekajEtap('c_krypta'); d = await czekajDialog(/skrzynię|chest/);
  assert.match(d.text, /alchemika|alchemist/, 'where to buy potions');
  assert.equal(await ev(() => window.__game.scene.getScene('game').potions()), miksturyPrzed + 4, 'four potions with the cellar task');
  await page.waitForTimeout(12000); await zrzut('9-zadanie');
  await ev(() => { const u = window.__game.scene.getScene('ui'); u.pisanie && u.dopiszDoKonca(); u.dialogChoose?.(0); });
  await page.waitForTimeout(4000); await zrzut('9b-zadanie');
  await choose(0);
  await page.waitForFunction(() => window.__game.scene.getScene('game').lochy?.lista.some((w) => w.id === 'misja:nabor.c:0'), null, { timeout: 20000 });
  console.log('krypta', JSON.stringify(saved.story.nabor.miejsca.krypta));
  // The dungeon's chest (GameScene records the mission dungeon's chest like this).
  await ev(() => { window.__session.questResults['nabor.c'] = { originMap: 'lublin', routeM: 0, choices: { 'loch:0': '1' } }; });
  await czekajEtap('c_luk');
  assert(saved.bag.some((s) => s.item === 'luk_marcina') || saved.equip.bron === 'luk_marcina', 'Marcin bow given');
  d = await pogadaj('urzednik'); assert.match(d.text, /Marcina|Marcin's/); await choose(0); await czekajEtap('luk_sprzet');
  assert.equal(saved.story.nabor.luk, 'luk_marcina');
  // The trainer introduces the arrows and the gear. Controls wait until the bow is equipped.
  d = await pogadaj('trener'); assert.match(d.text, /strzał|arrows/); await choose(0);
  d = await czekajDialog(/kołczan|quiver/);
  assert.doesNotMatch(d.text, /stożek|cone/);
  await choose(0);
  d = await pogadaj('trener'); assert.match(d.text, /kołczan|quiver/, 'intro only once'); await choose(0);
  // Bow path: put the bow and quiver on.
  await ev(() => { const g = window.__gear; for (const id of ['luk_marcina', 'kolczan_lowcy']) { const i = g.bag.findIndex((s) => s.item === id); const it = g.bag[i]; g.bag.splice(i, 1); const m = id.startsWith('kolczan') ? 'dystans' : 'bron'; if (g.equip[m] && g.equip[m] !== 'kijek') g.bag.push({ item: g.equip[m] }); g.equip[m] = it.item; } });
  await czekajEtap('luk_kukla');
  await page.waitForFunction(() => window.__game.scene.getScene('game').nabor.celowaniePokazane);
  d = await pogadaj('trener');
  assert.match(d.text, /8 m/);
  assert.match(d.text, mobile ? /ATAK|ATTACK/ : /Spację|Space/);
  await choose(0);
  const strzaly = await ev(() => window.__gear.ammo.strzaly);
  // One real shot at the dummy (practice arrow: the count doesn't change).
  await ev(() => { const s = window.__game.scene.getScene('game'), k = s.nabor.kukla; s.player.setPosition(k.x - 30, k.y); s.player.facing.set(1, 0); });
  await page.waitForTimeout(700);
  // A real click (desktop) / tap (phone) on the dummy: the bow shoots at what was clicked.
  for (let i = 0; i < 8 && (await N()).kuklaLuk === 0; i++) {
    const kp = await ev(() => { const s = window.__game.scene.getScene('game'), k = s.nabor.kukla, c = s.cameras.main, r = s.game.canvas.getBoundingClientRect(); const sx = (k.x - c.worldView.x) * c.zoom / (s.game.canvas.width / r.width) + r.left, sy = (k.y - 6 - c.worldView.y) * c.zoom / (s.game.canvas.height / r.height) + r.top; return { x: sx, y: sy }; });
    if (mobile) await page.touchscreen.tap(kp.x, kp.y); else await page.mouse.click(kp.x, kp.y);
    await page.waitForTimeout(1300);
  }
  await page.waitForTimeout(1500);
  await zrzut('5-luk');
  assert.equal(await ev(() => window.__gear.ammo.strzaly), strzaly, 'practice arrows');
  const lk = (await N()).kuklaLuk;
  console.log('kukła łuk po prawdziwym strzale:', lk);
  await traf('kukla', 'strzala', 5 - lk);
  await czekajEtap('luk_tarcza');
  d = await czekajDialog(/ruchomym|moving one/); await choose(0);
  await page.waitForFunction(() => window.__game.scene.getScene('game').nabor.runda?.tryb === 'tarcza');
  await page.waitForTimeout(1500); await zrzut('6-tarcza');
  // The trainer runs round the square and the dummy is gone, so aiming catches only him (owner, 7 Dec 2026).
  const biegA = await page.evaluate(() => { const n = window.__game.scene.getScene('game').nabor; const t = n.partnerzy[0].s; return { kukla: !!n.kukla?.active, x: t.x, y: t.y }; });
  assert.equal(biegA.kukla, false, 'no dummy during the shield round');
  // A random turn can bring the trainer back to the same point between two snapshots.
  await page.waitForFunction(a => {
    const t = window.__game.scene.getScene('game').nabor.partnerzy[0].s;
    return Math.hypot(t.x - a.x, t.y - a.y) > 4;
  }, biegA, { timeout: 10000 });
  await traf('tarcza', 'strzala', 5);
  await czekajEtap('luk_cwicz'); await czekajDialog(/tarcza musi|shield has to/); await choose(0);
  await ev(() => { window.__gear.skills.luk += 5000; });
  await page.waitForTimeout(400);
  d = await pogadaj('trener'); await czekajEtap('luk_obrona'); d = await czekajDialog(/Kamila|Kamil/); await choose(0);
  await page.waitForFunction(() => window.__game.scene.getScene('game').nabor.runda?.tryb === 'obrona');
  await ev(() => {
    const s = window.__game.scene.getScene('game');
    if (s.nabor.odliczanie <= s.time.now || s.nabor.partnerzy.length) throw Error('no countdown');
  });
  await zrzut('7-obrona');
  const czekajNaPare = () => page.waitForFunction(() => {
    const n = window.__game.scene.getScene('game').nabor;
    return n.runda?.tryb === 'obrona' && n.partnerzy.length === 2;
  });
  let speed = 0;
  for (let i = 1; i <= 3; i++) {
    await czekajNaPare();
    speed = await ev(() => {
      const s = window.__game.scene.getScene('game'), n = s.nabor;
      if (n.kukla?.active) throw Error('dummy in defence');
      n.partnerzy[0].s.setPosition(s.player.x + 2, s.player.y);
      return n.partnerzy[0].o.predkosc;
    });
    await czekajDialog(i < 3 ? /Złapali|caught/ : /wolniej|slow down/);
    assert.equal((await N()).podejscia, i);
    assert.equal((await N()).blokadaDo, undefined);
    await choose(0);
  }
  await czekajNaPare();
  assert.equal(await ev(() => window.__game.scene.getScene('game').nabor.partnerzy[0].o.predkosc), speed * 0.8);
  await page.waitForTimeout(500);
  await zrzut('8-para');
  for (let i = 0; i < 4; i++) {
    const check = await ev(i => {
      const s = window.__game.scene.getScene('game'), n = s.nabor, e = n.partnerzy[i].s;
      const active = n.partnerzy.filter(p => p.s.active).length;
      const hit = () => e.hit(s.player.getCenter(), s.time.now, 1, { rodzaj: 'strzala', bohater: true });
      hit();
      const half = e.udzialZycia === 0.5 && n.partnerzy[i].pauzaDo > s.time.now;
      hit();
      const ghost = s.analizaCelu({x:1,y:0}, 'luk', false, 180).cel?.e === e;
      return { active, half, ghost, hidden: !e.visible };
    }, i);
    assert.deepEqual(check, { active: i === 3 ? 1 : 2, half: true, ghost: false, hidden: true });
    if (i < 3) await page.waitForFunction(i => {
      const n = window.__game.scene.getScene('game').nabor;
      return !n.partnerzy[i].s.active && n.partnerzy.length === Math.min(4, i+3);
    }, i);
  }
  await czekajEtap('luk_dokument'); await czekajDialog(/dokument|document/); await choose(0);
  d = await pogadaj('urzednik'); await choose(0);
  await page.waitForFunction(() => window.__game.scene.getScene('game').nabor.s.status === 'ukonczony' && !window.__game.scene.getScene('game').nabor.zajety);
  assert.equal(saved.story.nabor.status, 'ukonczony');
  assert.deepEqual(saved.story.nabor.pozyczone, [], 'kit is the hero\'s now');
  assert.equal(saved.flagi.samouczek, 1);
  await zrzut('8-koniec');
  // Repeating talks never gives a second weapon.
  const ileLukow = saved.bag.filter((s) => s.item === 'luk_marcina').length + (saved.equip.bron === 'luk_marcina' ? 1 : 0);
  assert.equal(ileLukow, 1);
  assert.deepEqual(errors, [], errors.join('\n'));
  console.log(`browser-nabor ${tag}: OK`);
} finally {
  await browser.close();
  await new Promise((r) => server.httpServer.close(r));
}
