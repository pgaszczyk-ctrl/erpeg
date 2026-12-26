// Capes and quieter hits (owner, 25 Dec 2026). An ordinary build first: npx vite build (or DIST=<folder>), then
// node scripts/tests/browser-peleryna-trafienia.mjs   (TELEFON=1 PORT=4192 = the phone; both may run side by side)
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { preview } from 'vite';
import { wejdz, zapamietaj } from './wejscie.mjs';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const tel = process.env.TELEFON === '1', port = +(process.env.PORT ?? 4191), nazwa = tel ? 'telefon' : 'komputer', kat = 'work/peleryna';
await mkdir(kat, { recursive: true });
const server = await preview({ ...(process.env.DIST && { build: { outDir: process.env.DIST } }), preview: { host: '127.0.0.1', port, strictPort: true } });
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const ring = [0, 0, 5760, 0, 0, 5760, -5760, 0];
const map = { unitsPerM: 1.92, w: 3000, h: 3000, bounds: { minLat: 51.2, maxLat: 51.3, minLon: 22.4, maxLon: 22.5 }, boundary: [ring], areas: [['grass', ring]], lines: [], buildings: [], pois: [], towns: [['Lublin', 2880, 2880]] };
try {
  const context = await browser.newContext(tel ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, locale: 'pl-PL', timezoneId: 'Europe/Warsaw' } : { viewport: { width: 1280, height: 720 }, locale: 'pl-PL', timezoneId: 'Europe/Warsaw' });
  await context.addInitScript(() => { const D = Date, o = D.UTC(2026, 9, 12, 10, 30) - D.now(); window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + o); } static now() { return D.now() + o; } }; });
  await context.route('**/map/lublin.json', r => r.fulfill({ json: map }));
  await context.route('**/map/world.json', r => r.fulfill({ json: { lublin: [], towns: [], edges: [] } }));
  await context.route('**/*.supabase.co/**', r => {
    const fn = new URL(r.request().url()).pathname.split('/').pop(); let json = null;
    if (fn === 'login') json = { token: 'fixture', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 2880, start_y: 2880, map_scale: 1.92, exp: 9000, dead: false, age: 12, konto: true, trudnosc_wybrana: true, save: { wersjaExp: 2, coins: 90000, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1, 'prolog.recruit.v1': 1 }, missions: { 'prolog.recruit.v1': 'done' }, equip: { bron: 'luk', zbroja: 'peleryna_tropiciela' }, strzaly: 200, skills: { luk: 100, miecz: 8000 } } } };
    if (['heartbeat', 'logout', 'log_error', 'save_game', 'save_game_v2'].includes(fn)) json = true;
    if (['game_content', 'school_quizzes', 'game_ports', 'kurier_wiesci', 'my_characters', 'game_stwory'].includes(fn)) json = [];
    if (fn === 'game_settings') json = {}; if (fn === 'ma_stan') json = { enabled: false };
    if (fn === 'server_now') json = new Date().toISOString();
    return r.fulfill({ json });
  });
  await context.route(/r2\.dev/, r => r.fulfill({ status: 404, body: '' }));
  await zapamietaj(context);
  const page = await context.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${port}/?lang=pl&pogoda=czysto&pora=lato&ostrosc=1&nabor=0&scenki=0&lowiska=0&zoom=2`);
  await wejdz(page);
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 90000 });
  await page.waitForFunction(() => document.getElementById('loading-map')?.hidden !== false, null, { timeout: 60000 });
  await page.evaluate(() => {
    const s = window.__game.scene.getScene('game');
    window.__sprzatnij = () => { for (const e of [...s.enemies]) { s.wilki.get(e)?.destroy(); e.destroy(); } s.enemies = []; };
    window.__stwor = (dx, dy, k = 'bandyta') => { const e = s.spawnEnemy(s.player.x + dx, s.player.y + dy, 't', k); e.hp = 1e5; e.setVisible(true); e.daze(s.time.now, 1e9); return e; };
    window.__strzal = (e, los) => { const R = Math.random, d = Math.hypot(e.x - s.player.x, e.y - s.player.y); s.lastShot = -1e9; window.__gear.ammo.strzaly = 200; s.bezKosztuStrzalu = true; if (los !== undefined) Math.random = () => los; try { s.fireShot({ id: 'luk', miejsce: 'bron', rodzaj: 'luk', moc: 4 }, { x: (e.x - s.player.x) / d, y: (e.y - s.player.y) / d }, false, s.time.now, true, true, 60, false, true, 1); return s.shots.at(-1); } finally { Math.random = R; s.bezKosztuStrzalu = false; } };
    // Whole flights in fixed steps, whatever the headless frame rate.
    window.__dolec = (q) => { const y = []; for (let i = 0; i < 400 && s.shots.includes(q); i++) { s.updateShots(1 / 60); y.push([q.x, q.y]); } return y; };
    s.protectUntil = s.noHurtUntil = Infinity; __sprzatnij();
  });

  // The catalogue: both capes are on offer, the master's armour asks for strength.
  const katalog = await page.evaluate(() => { const s = window.__game.scene.getScene('game'), i = window.__inv; return { oferta: s.offers('sklep').map(p => p.id), wym: i.weaponRequirement('zbroja_mistrza'), lekka: i.weaponRequirement('peleryna_tropiciela'), peleryna: window.__gear.equip.zbroja }; });
  assert.equal(katalog.peleryna, 'peleryna_tropiciela', 'the worn cape is loaded from the save');
  assert(!katalog.lekka, 'the light cape has no requirement');

  // A miss goes past the body and stays in the ground; a hit sticks in the body and walks with it.
  const lot = await page.evaluate(async () => {
    const s = window.__game.scene.getScene('game'), out = {};
    let e = __stwor(56, 0), q = __strzal(e, .9999); const hp = e.hp;
    out.pudlo = !!q.pudlo; const tor = __dolec(q);
    out.mija = Math.min(...tor.map(([x, y]) => Math.hypot(x - e.x, y - e.y))); out.cialo = e.size; out.caly = e.hp === hp;
    out.wZiemi = s.sladyStrzal.wbite.filter(w => !w.cel).length; out.napis = s.children.list.some(o => o.name === 'comic-miss:PUDŁO');
    __sprzatnij(); e = __stwor(56, 0);
    q = __strzal(e, 0); __dolec(q); out.trafiony = e.hp < 1e5; const w = s.sladyStrzal.wbite.find(w => w.cel === e); out.wCiele = !!w;
    s.sladyStrzal.update(e); const przed = w.im.x; e.x += 9; s.sladyStrzal.update(e); out.idzie = w.im.x - przed;
    const zycie = e.hp; e.hp = 0; s.sladyStrzal.update(undefined); out.poSmierci = s.sladyStrzal.wbite.some(w => w.cel === e); e.hp = zycie; __sprzatnij();
    // (The chance is averaged, since every shot is practice.) One roll per arrow: the share of hits equals the bow's own chance (two rolls would square it).
    e = __stwor(56, 0); let traf = 0, szansa = 0; const N = 1500;
    for (let i = 0; i < N; i++) { const h = e.hp; szansa += s.szansaStrzalu('luk', false, e, 0, 1, false) / N; __dolec(__strzal(e)); if (e.hp < h) traf++; e.x = s.player.x + 56; e.y = s.player.y; e.kb?.set?.(0, 0); }
    out.szansa = szansa; out.udzial = traf / N; __sprzatnij(); return out;
  });
  console.log(nazwa, lot);
  assert(lot.pudlo && lot.caly && lot.napis, 'a rolled miss does not wound and says so');
  assert(lot.mija > lot.cialo + 3, 'the missing arrow passes beside the body'); assert.equal(lot.wZiemi, 1, 'and stays in the ground');
  assert(lot.trafiony && lot.wCiele, 'a hit sticks in the enemy'); assert(Math.abs(lot.idzie - 9) < .01, 'and moves with it'); assert(!lot.poSmierci);
  assert(Math.abs(lot.udzial - lot.szansa) < .04, `hit share ${lot.udzial} = chance ${lot.szansa}`);

  // Numbers: ordinary quiet, critical loud. The bar appears after the first wound and is thin; the glow is on the ground.
  const walka = await page.evaluate(async () => {
    const s = window.__game.scene.getScene('game'), V = s.player.facing.constructor, od = new V(s.player.x, s.player.y), out = {};
    s.children.list.filter(o => String(o.name).startsWith('comic-')).forEach(o => o.destroy());
    const a = window.__a = __stwor(46, -20, 'glut'), b = window.__b = __stwor(58, 14); a.hp = b.hp = 100;
    b.walkaDo = s.time.now + 1e6; b.updatePasek(s.time.now); out.nietkniety = !!b.podpis?.visible;
    a.hit(od, s.time.now, 12, { rodzaj: 'ostrze', bohater: true }); b.hit(od, s.time.now, 31, { rodzaj: 'strzala', krytyk: true, bohater: true });
    const l = s.children.list.filter(o => String(o.name).startsWith('comic-hit'));
    out.liczby = l.map(o => [o.name, o.list[0].alpha, o.list[0].list[0].commandBuffer.length]);
    b.updatePasek(s.time.now); out.ranny = !!b.podpis?.visible;
    for (let i = 0; i < 60 && !b.shadow; i++) await new Promise(r => setTimeout(r, 50));
    s.sladyStrzal.update(b); s.sladyStrzal.celOd -= 500; s.sladyStrzal.update(b);
    const p = s.children.list.find(o => o.name === 'poswiata-celu'); out.poswiata = p && { v: p.visible, a: p.alpha, dx: Math.abs(p.x - b.x), pod: p.depth < b.shadow.depth };
    return out;
  });
  console.log(nazwa, JSON.stringify(walka));
  const [zwykla, krytyk] = [walka.liczby.find(l => /:12$/.test(l[0])), walka.liczby.find(l => /:31!$/.test(l[0]))];
  assert(zwykla[1] <= .6 && zwykla[2] < 20, 'an ordinary number is half-transparent, without a star'); assert(krytyk[2] > 50 && krytyk[1] === 1, 'the critical keeps its star');
  assert(!walka.nietkniety && walka.ranny, 'the bar only over a wounded enemy');
  assert(walka.poswiata.v && walka.poswiata.a > .1 && walka.poswiata.a < .75 && walka.poswiata.dx < .01 && walka.poswiata.pod, 'a delicate glow under the target');
  await page.screenshot({ path: `${kat}/${nazwa}-walka.png` });

  // The cape: walking frames come from the drawer, the settle frames follow the stop.
  await page.evaluate(() => { __sprzatnij(); window.__gear.equip.zbroja = 'zbroja_mistrza'; });
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    // Every picture the hero shows from now on, in order: a film strip of the cape.
    const s = window.__game.scene.getScene('game'), tasma = window.__tasma = [], c = document.createElement('canvas');
    s.events.on('postupdate', () => { const o = s.ludzik3d.image, k = o?.texture.key; if (!k?.startsWith('chibi:') || tasma.at(-1)?.k === k) return;
      const im = o.texture.getSourceImage(); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
      tasma.push({ k, idzie: s.player.vel.length() > 5, src: c.toDataURL() }); });
  });
  await page.keyboard.down('d'); await page.waitForTimeout(12000);
  await page.screenshot({ path: `${kat}/${nazwa}-bieg.png` });
  await page.keyboard.up('d'); await page.waitForTimeout(3000);
  await page.screenshot({ path: `${kat}/${nazwa}-postoj.png` });
  const tasma = await page.evaluate(() => __tasma);
  console.log(nazwa, 'klatki', tasma.length, 'w ruchu', new Set(tasma.filter(t => t.idzie).map(t => t.k)).size);
  const plansza = await context.newPage();
  await plansza.setContent(`<body style="margin:8px;background:#5f7f3c;display:flex;flex-wrap:wrap;gap:4px;width:1200px">${[...tasma.slice(0, 20), ...tasma.slice(-28)].map(t => `<img src="${t.src}" style="image-rendering:pixelated;zoom:2;outline:${t.idzie ? 0 : 1}px solid #fff">`).join('')}`);
  await plansza.screenshot({ path: `${kat}/${nazwa}-tasma.png`, fullPage: true }); await plansza.close(); await page.bringToFront();
  assert(new Set(tasma.filter(t => t.idzie).map(t => t.k)).size >= 4, 'the caped hero walks with computed frames');
  await page.evaluate(() => window.__game.scene.getScene('ui').openCharacter?.('eq')); await page.waitForTimeout(3000);
  await page.screenshot({ path: `${kat}/${nazwa}-kufer.png` });
  assert.deepEqual(errors, []);
  console.log('PASS', nazwa, katalog.oferta.filter(i => /peleryna|mistrza|kolczuga|zbroja/.test(i)), JSON.stringify(katalog.wym));
} finally { await browser.close(); await new Promise(r => server.httpServer.close(r)); }
