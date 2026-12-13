// Wielopoziomowe podziemia (atlas, etap 5) w prawdziwej grze na mapie Lublina, wersja testowa:
// zajęty dom z piwnicą → wyrwa w piwnicy → jaskinia −2 → z powrotem do piwnicy (bohater przy wyrwie) → −2 → −3 →
// szyb: odblokowanie skrótu i wyjście na powierzchnię z pełnym kadrem → od drzwi domu „Szybem na −3” prosto do szybu.
// Zapis pod ziemią wskazuje wejście na powierzchni. Uruchom: VITE_TEST=1 npx vite build --outDir dist-test &&
// npx vite preview --outDir dist-test --port 4188 & node scripts/tests/browser-glebia.mjs (TELEFON=1)
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const PORT = process.env.PORT ?? 4188, OUT = 'work/glebia', mobile = process.env.TELEFON === '1', sfx = mobile ? '-tel' : '';
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] });
let zle = 0;
const blad = (...a) => { console.log('BŁĄD', ...a); zle++; };
const context = await browser.newContext({ viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 720 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1, locale: 'pl-PL', timezoneId: 'Europe/Warsaw' });
await context.addInitScript(() => { try { localStorage.setItem('exp-przyblizenie', '0'); } catch {} });
const save = { coins: 100, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1, 'prolog.recruit.v1': 1 }, missions: { 'prolog.recruit.v1': 'done' } };
let zapisy = [];
await context.route('**/*.supabase.co/**', (route) => {
  const path = new URL(route.request().url()).pathname;
  let body = null;
  if (path.endsWith('/login')) body = { token: 't', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92, save, exp: 2600, dead: false, died_at: null, age: 9, konto: true, trudnosc_wybrana: true } };
  if (path.endsWith('/game_settings')) body = {};
  if (path.endsWith('/game_content') || path.endsWith('/school_quizzes') || path.endsWith('/game_ports')) body = [];
  if (path.endsWith('/server_now')) body = new Date().toISOString();
  if (path.endsWith('/weather')) body = { cell: 'test', at: new Date().toISOString(), h: [] };
  if (path.endsWith('/save_game')) { try { zapisy.push(JSON.parse(route.request().postData() ?? '{}')); } catch {} body = true; }
  if (path.endsWith('/heartbeat')) body = true;
  return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
});
await context.route(/r2\.dev/, (route) => route.fulfill({ status: 404, body: '' }));
const page = await context.newPage();
page.on('pageerror', (e) => blad('pageerror', e.message));
page.on('dialog', (d) => d.accept());
const q = new URLSearchParams({ lang: 'pl', pogoda: 'czysto', przejete: '1' });
await page.goto(`http://127.0.0.1:${PORT}/?${q}#postac=Jam&kod=ANGELIKA`);
const game = (f, a) => page.evaluate(f, a);
const czekaj = (f, a, t = 120000) => page.waitForFunction(f, a, { timeout: t });
await czekaj(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, 240000);
// Okładka wczytywania w wolnym kontenerze bywa dłuższa niż jej limit – odsłoń ręcznie.
const odslon = () => game(() => { const r = document.getElementById('loading-map'); if (r && !r.hidden) { r.hidden = true; const g = window.__game.scene.getScene('game'); g.scene.setVisible(true); g.scene.setVisible(true, 'ui'); } document.querySelectorAll('#samouczek-krok').forEach((e) => e.remove()); });
await odslon();
await game(() => {
  const s = window.__game.scene.getScene('game');
  window.__dialogi = [];
  const orig = s.dialog.bind(s);
  s.dialog = (req) => { window.__dialogi.push({ title: req.title, text: req.text, buttons: req.buttons }); window.__ostatni = req; return orig(req); };
});
const wybierz = async (szukaj) => {
  await czekaj(() => window.__ostatni, null, 15000);
  const d = await game(() => ({ title: window.__ostatni.title, buttons: window.__ostatni.buttons, text: window.__ostatni.text }));
  const i = typeof szukaj === 'number' ? szukaj : d.buttons.findIndex((b) => szukaj.test(b));
  if (i < 0) { blad('brak przycisku', szukaj, JSON.stringify(d)); return d; }
  await game((i) => { const req = window.__ostatni; window.__ostatni = null; window.__game.scene.getScene('ui').closeDialog?.(); window.__game.scene.resume('game'); req.onChoose(i); }, i);
  return d;
};
// Po każdej zmianie sceny trzeba podpiąć dialog jeszcze raz (scena jest ta sama, ale metoda zostaje – wystarczy raz).
const poziom = async () => {
  await czekaj(() => { const g = window.__game.scene.getScene('game'); return g.scene.isActive() && g.loch && !g.travelling && g.player; }, null, 120000);
  await page.waitForTimeout(1500);
  return game(() => { const g = window.__game.scene.getScene('game'), p = g.loch.plan; return { id: g.city.id, poziom: p.poziom, pd: p.podDomem ?? null, klasa: p.klasa, rodzaj: p.rodzaj, nazwa: g.loch.nazwaPoziomu, wyrwa: !!p.wyrwa, szyb: !!p.szyb, potworow: g.enemies.filter((e) => e.active && !e.isDead).length, hero: [g.player.x, g.player.y] }; });
};
const dotknij = (co) => game((co) => { const g = window.__game.scene.getScene('game'), l = g.loch, q = l[co]; g.talkReadyAt = 0; g.player.setPosition(q.x, q.y + 6); g.enemies.forEach((e) => { if (e.active) e.setActive(false).setVisible(false); }); return g.lochDotyk(({ x: q.x, y: q.y })); }, co);
const bezWrogow = () => game(() => { const g = window.__game.scene.getScene('game'); for (const e of g.enemies) if (e.active) { e.isDead = true; e.setActive(false).setVisible(false); } });

// 1. Stań przy zajętym domu w centrum, wybierz dom z piwnicą i wyrwą.
const dom = await game(async () => {
  const s = window.__game.scene.getScene('game');
  const c = s.city.fromLatLon(51.2465, 22.5684);
  s.player.setPosition(c.x, c.y);
  await s.city.ensure(c.x, c.y, 5200);
  const P = window.__przejete.mapa();
  const r = 4500 * 1.92;
  const lista = P.policz({ x0: c.x - r, y0: c.y - r, x1: c.x + r, y1: c.y + r });
  lista.sort((a, b) => Math.hypot((a.b.x0 + a.b.x1) / 2 - c.x, a.b.y1 - c.y) - Math.hypot((b.b.x0 + b.b.x1) / 2 - c.x, b.b.y1 - c.y));
  const z = lista[0];
  if (!z) return null;
  const d = s.city.entranceOf(z.b), p = s.city.freeNear(d.x, d.y + 6) ?? d;
  s.player.setPosition(p.x, p.y);
  return { adres: z.b.addresses[0] ?? z.b.name };
});
if (!dom) { blad('brak zajętego domu'); process.exit(1); }
await czekaj(() => window.__game.scene.getScene('game').lochy?.lista.some((w) => w.dom), null, 60000);
const seed = await game(() => {
  const g = window.__game.scene.getScene('game'), w = g.lochy.lista.find((q) => q.dom);
  w.dom.pieter = 1; w.dom.piwnica = true;
  while (!window.__glebia.wyrwaDomu(w.seed, true)) w.seed = (w.seed + 1) >>> 0;
  window.__dom = w;
  return w.seed;
});
const K = await game((s) => window.__glebia.poziomyGlebi(s), seed);
console.log('dom', dom.adres, 'seed', seed, 'poziomów jaskini', K);
// Przy drzwiach: zapowiedź wilgoci z piwnicy.
await game(() => { const g = window.__game.scene.getScene('game'); g.talkReadyAt = 0; g.lochDotyk(({ x: window.__dom.x, y: window.__dom.y }), window.__dom); });
let d = await wybierz(/Schodzę/);
if (!/wilgoć/.test(d.text)) blad('dialog domu bez zapowiedzi wyrwy', d.text);
let o = await poziom();
console.log('parter', JSON.stringify(o));
await game(() => window.__game.scene.getScene('game').przejdzPoziom(0));
o = await poziom();
console.log('piwnica', JSON.stringify(o));
if (o.poziom !== 0 || !o.wyrwa) blad('piwnica bez wyrwy');
const klasaPiwnicy = o.klasa;
// Zrzut wyrwy: bohater obok.
await bezWrogow();
await game(() => { const g = window.__game.scene.getScene('game'), w = g.loch.wyrwa; g.player.setPosition(w.x + 22, w.y + 10); });
await page.waitForTimeout(1800);
const odSkrzyni = await game(() => { const g = window.__game.scene.getScene('game'), w = g.loch.wyrwa, k = g.loch.skrzynia; return g.loch.plan.maSkrzynie ? Math.hypot(w.x - k.x, w.y - k.y) : 999; });
if (odSkrzyni < 40) blad('wyrwa przy skrzyni', odSkrzyni);
await page.screenshot({ path: `${OUT}/piwnica-wyrwa${sfx}.png` });
// 2. W wyrwę → −2.
await dotknij('wyrwa');
d = await wybierz(/Schodzę w wyrwę/);
o = await poziom();
console.log('−2', JSON.stringify(o));
if (o.rodzaj !== 'jaskinia' || o.pd?.g !== 1 || !/−2/.test(o.nazwa)) blad('to nie jaskinia −2', JSON.stringify(o));
if (o.klasa !== klasaPiwnicy + 1) blad('klasa −2', o.klasa, 'piwnica', klasaPiwnicy);
if (o.potworow < 2) blad('za mało stworów na −2', o.potworow);
const rodzaje = await game(() => [...new Set(window.__game.scene.getScene('game').enemies.filter((e) => e.active).map((e) => e.kindId))]);
console.log('stwory −2', rodzaje.join(', '));
await page.screenshot({ path: `${OUT}/jaskinia-2${sfx}.png` });
// 3. W górę → piwnica, bohater przy wyrwie.
await dotknij('schody');
d = await wybierz(/Wspinam się/);
o = await poziom();
const przyWyrwie = await game(() => { const g = window.__game.scene.getScene('game'), w = g.loch.wyrwa; return Math.hypot(w.x - g.player.x, w.y - g.player.y); });
console.log('z powrotem w piwnicy, od wyrwy', Math.round(przyWyrwie), 'px');
if (o.poziom !== 0 || o.pd || przyWyrwie > 30) blad('po wspinaczce nie w piwnicy przy wyrwie', JSON.stringify(o), przyWyrwie);
// 4. −2 → −3 (szyb).
await dotknij('wyrwa');
await wybierz(/Schodzę w wyrwę/);
o = await poziom();
await bezWrogow();
await dotknij('zejscie');
d = await wybierz(/Schodzę/);
o = await poziom();
console.log('−3', JSON.stringify(o));
if (o.pd?.g !== 2 || !o.szyb) blad('−3 bez szybu', JSON.stringify(o));
if (o.klasa !== klasaPiwnicy + 2) blad('klasa −3', o.klasa);
// Zapis pod ziemią: miejsce zapisu to wejście na powierzchni, nie jaskinia.
const mz = await game(() => window.__game.scene.getScene('game').miejsceZapisu());
if (String(mz.m).startsWith('loch:')) blad('zapis pod ziemią wskazuje jaskinię', JSON.stringify(mz));
await game(() => { const g = window.__game.scene.getScene('game'), q = g.loch.szyb; g.player.setPosition(q.x + 18, q.y + 4); });
await page.waitForTimeout(1500);
await page.screenshot({ path: `${OUT}/jaskinia-3-szyb${sfx}.png` });
// 5. Szyb: skrót odblokowany, wyjście na powierzchnię z pełnym kadrem.
zapisy = [];
await dotknij('szyb');
d = await wybierz(/Wychodzę szybem/);
if (!/Skrót jest odblokowany/.test(d.text)) blad('szyb bez odblokowania', d.text);
await czekaj(() => { const g = window.__game.scene.getScene('game'); return g.scene.isActive() && !g.loch && !g.travelling && g.lochy; }, null, 120000);
const t0 = Date.now();
await czekaj(() => window.__game.scene.getScene('game').firstViewReady?.(), null, 120000);
await odslon();
const kadr = await game(() => {
  const g = window.__game.scene.getScene('game'), cam = g.cameras.main, v = cam.worldView, mv = g.mapView;
  return { srodek: Math.round(Math.hypot(v.centerX - g.player.x, v.centerY - g.player.y)), stale: mv.stale.size, widoczny: g.scene.isVisible(), kawalkow: mv.chunks.size, skrot: window.__session.daily[`skrot:${window.__dom.seed}`] };
});
console.log('powierzchnia po szybie', JSON.stringify(kadr), 'gotowa po', Date.now() - t0, 'ms');
if (!kadr.skrot) blad('skrót nie zapisany w daily');
if (kadr.srodek > 40 || !kadr.widoczny || !kadr.kawalkow) blad('niepełny kadr po wyjściu', JSON.stringify(kadr));
if (!zapisy.some((z) => JSON.stringify(z).includes(`skrot:${seed}`))) blad('zapis gry bez skrótu');
await page.waitForTimeout(2500);
await page.screenshot({ path: `${OUT}/powierzchnia-po-szybie${sfx}.png` });
// Kontrola „pełnego kadru”: piksele ekranu nie są jednolitym tłem (zielonym/czarnym).
const roznorodnosc = await page.evaluate(() => new Promise((res) => window.__game.renderer.snapshot((img) => { const c = document.createElement('canvas'); c.width = 64; c.height = 36; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 64, 36); const d = x.getImageData(0, 0, 64, 36).data; const k = new Set(); for (let i = 0; i < d.length; i += 4) k.add(`${d[i] >> 4},${d[i + 1] >> 4},${d[i + 2] >> 4}`); res(k.size); })));
console.log('kolorów na ekranie po wyjściu', roznorodnosc);
if (roznorodnosc < 20) blad('ekran po wyjściu prawie jednolity – mapa nie namalowana', roznorodnosc);
// 6. Od drzwi domu: „Szybem na −3” prosto do szybu.
await czekaj(() => window.__game.scene.getScene('game').lochy, null, 30000);
await game(() => { const g = window.__game.scene.getScene('game'); g.talkReadyAt = 0; g.player.setPosition(window.__dom.x, window.__dom.y + 6); g.lochDotyk(({ x: window.__dom.x, y: window.__dom.y }), window.__dom); });
d = await wybierz(/Szybem na −3/);
if (d.buttons.length !== 3) blad('dialog domu bez skrótu', JSON.stringify(d.buttons));
o = await poziom();
const wrogPrzySzybie = await game(() => { const g = window.__game.scene.getScene('game'), q = g.loch.szyb; return Math.min(999, ...g.enemies.filter((e) => e.active && !e.isDead).map((e) => Math.hypot(e.x - q.x, e.y - q.y))); });
console.log('najbliższy stwór od szybu', Math.round(wrogPrzySzybie), 'px');
if (wrogPrzySzybie < 40) blad('stwór tuż przy szybie', wrogPrzySzybie);
const odSzybu = await game(() => { const g = window.__game.scene.getScene('game'), q = g.loch.szyb; return q ? Math.hypot(q.x - g.player.x, q.y - g.player.y) : 999; });
console.log('skrót: poziom', JSON.stringify(o.pd), 'od szybu', Math.round(odSzybu), 'px');
if (o.pd?.g !== 2 || odSzybu > 30) blad('skrót nie prowadzi do szybu na −3');
await page.screenshot({ path: `${OUT}/skrot-na-3${sfx}.png` });
// 7. Najgłębszy poziom: skrzynia i strażnik.
if (K >= 3) {
  await bezWrogow();
  await dotknij('zejscie');
  await wybierz(/Schodzę/);
  o = await poziom();
  console.log('−4', JSON.stringify(o));
  if (o.pd?.g !== 3) blad('brak −4');
}
const ostatni = await game(() => { const g = window.__game.scene.getScene('game'); return { skrzynia: g.loch.plan.maSkrzynie, g: g.loch.plan.podDomem?.g, K: g.loch.plan.podDomem?.poziomy }; });
console.log('poziom', ostatni.g, 'z', ostatni.K, 'skrzynia', ostatni.skrzynia);
if ((ostatni.g === ostatni.K) !== ostatni.skrzynia) blad('skrzynia nie na ostatnim poziomie');
await context.close();
await browser.close();
if (zle) { console.log(`${zle} błędów`); process.exit(1); }
console.log('OK');
