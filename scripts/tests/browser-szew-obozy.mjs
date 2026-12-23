// Świat bez szwów: obozy, łowiska i forty przy linii sektora (49,25° N, Zakopane) są te same z obu map sąsiadów,
// a po długiej drodze przez linię gra oddaje teren daleko z tyłu (i dalej działa).
// Uruchom po `npm run build`: node scripts/tests/browser-szew-obozy.mjs   (TELEFON=1, PORT)
import { createRequire } from 'node:module';
import { readFile, mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const TEL = process.env.TELEFON === '1', port = +(process.env.PORT ?? (TEL ? 4198 : 4197)), base = `http://127.0.0.1:${port}`;
const server = await preview({ preview: { host: '127.0.0.1', port, strictPort: true } });
const sample = await readFile('data/world-sample/zakopane.pmtiles');
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const GDZIE = 'work/szew-obozy', kto = TEL ? 'tel' : 'pc';
await mkdir(GDZIE, { recursive: true });
const k = Math.PI / 180;
const start = (o, st) => {
  const mLat = 111132.954 - 559.822 * Math.cos(2 * o.lat * k), mLon = 111412.84 * Math.cos(o.lat * k);
  return { m: `w:${o.lat.toFixed(4)},${o.lon.toFixed(4)}`, x: (st.lon - o.lon) * mLon * 1.92, y: (o.lat - st.lat) * mLat * 1.92, s: 1.92 };
};
let zapis = { coins: 1000, wersjaExp: 2, story: { st: 'start', walked: 0 }, flagi: { samouczek: 1 } };
const ctx = await browser.newContext(TEL ? { viewport: { width: 740, height: 360 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce', locale: 'pl-PL' }
  : { viewport: { width: 960, height: 540 }, reducedMotion: 'reduce', locale: 'pl-PL' });
await ctx.route('**/*.supabase.co/**', (r) => {
  const fn = new URL(r.request().url()).pathname.split('/').pop();
  let j = true;
  if (fn === 'login') j = { token: 'x', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 15000, start_y: 12000, map_scale: 1.92, save: zapis, exp: 0, age: 9, dead: false, immortal: true } };
  else if (/^save_game/.test(fn)) {
    const s = r.request().postDataJSON().p_save;
    if (s) zapis = { ...zapis, ...s, fogs: { ...(zapis.fogs ?? {}), ...(s.fogs ?? {}) } };
  } else if (fn === 'settings') j = { external: { google: false } };
  else if (fn === 'weather') j = { cell: 't', at: new Date().toISOString(), h: [] };
  else if (fn === 'server_now') j = new Date().toISOString();
  else if (fn === 'ma_stan') j = { enabled: false };
  else if (/game_settings|game_stwory/.test(fn)) j = {};
  else if (/game_|quizzes|kurier|answers|my_characters/.test(fn)) j = [];
  return r.fulfill({ json: j });
});
await ctx.route((u) => u.pathname.endsWith('/sample.pmtiles'), (r) => {
  const m = /bytes=(\d+)-(\d+)/.exec(r.request().headers().range ?? '');
  const a = +m[1], e = Math.min(+m[2], sample.length - 1);
  return r.fulfill({ status: 206, body: sample.subarray(a, e + 1), headers: { 'Content-Range': `bytes ${a}-${e}/${sample.length}`, 'Accept-Ranges': 'bytes' } });
});
await ctx.route('**/elevation-tiles-prod/**', (r) => r.abort());
await ctx.addInitScript(() => {
  localStorage.setItem('exp-postac', JSON.stringify({ name: 'Jam', code: 'ANGELIKA' }));
  localStorage.setItem('exp-instalacja-proponowana', '1');
  localStorage.setItem('exp-ostrosc', '1');
});
const bledy = [];
async function wejdz(tu) {
  zapis = { ...zapis, tu, fogs: {} };
  const p = await ctx.newPage();
  p.on('pageerror', (e) => bledy.push(e.message));
  await p.goto(`${base}/?lang=pl&pogoda=czysto&ostrosc=1&world=${base}/sample.pmtiles`);
  await p.getByRole('button', { name: /Kontynuuj|▶ Jam/ }).click({ timeout: 40000 });
  await p.waitForFunction(() => { const s = window.__game?.scene.getScene('game'), l = document.getElementById('loading-map'); return s?.sys.isActive() && s.firstViewReady() && (!l || l.hidden); }, null, { timeout: 150000 });
  return p;
}
// Wszystko, co zaplanowano w pasie ±1,6 km wokół linii i ±3 km na boki.
const plan = (p) => p.evaluate(async () => {
  const s = window.__game.scene.getScene('game'), c = s.city, M = 1.92;
  s.scene.pause();
  const q = c.fromLatLon(49.25, 19.9);
  await c.ensure(q.x, q.y, 6500 * M);
  const L = s.lowiska, F = s.forty, K = L.komorkaPx;
  const spot = { x: s.player.x, y: s.player.y };
  // Najpierw forty (obozy je omijają), potem obozy i łowiska – tak samo jak w grze, tylko dla całego pasa naraz.
  for (const co of ['forty', 'lowiska']) for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) {
    const x = q.x + i * 1000 * M, y = q.y + j * 900 * M;
    if (co === 'forty') { if (F) { F.nast = 0; F.update(x, y, performance.now()); } } else L.update(x, y, performance.now());
    await new Promise((r) => setTimeout(r, 0));
  }
  s.player.setPosition(spot.x, spot.y);
  const geo = (x, y) => { const g = c.toLatLon(x, y); return [+g.lat.toFixed(5), +g.lon.toFixed(5)]; };
  const pas = (o) => { const g = c.toLatLon(o.x, o.y); return Math.abs(g.lat - 49.25) < 0.0145 && Math.abs(g.lon - 19.9) < 0.04; };
  return { id: c.id, K,
    obozy: L.siedliska.filter(pas).map((o) => ({ id: o.id, g: geo(o.x, o.y), n: o.obrys.length })),
    lowiska: L.lowiska.filter(pas).map((o) => ({ id: o.id, g: geo(o.x, o.y), n: o.pakiety.length })),
    forty: (F?.lista ?? []).filter(pas).map((o) => ({ id: o.id, g: geo(o.x, o.y), n: o.fort.domy.length })) };
});
const metry = (a, b) => Math.hypot((a[0] - b[0]) * 111200, (a[1] - b[1]) * 72700);
try {
  const [pA, pB] = [await wejdz(start({ lat: 49.3, lon: 19.9 }, { lat: 49.2515, lon: 19.905 })), await wejdz(start({ lat: 49.2, lon: 19.9 }, { lat: 49.2485, lon: 19.905 }))];
  const [A, B] = await Promise.all([plan(pA), plan(pB)]);
  assert.notEqual(A.id, B.id);
  for (const co of ['obozy', 'lowiska', 'forty']) {
    const wA = A[co], naB = new Map(B[co].map((o) => [o.id, o]));
    const te = wA.filter((o) => naB.has(o.id) && naB.get(o.id).n === o.n && metry(o.g, naB.get(o.id).g) < 3);
    console.log(kto, co, `${te.length} te same z ${wA.length} (${A.id}) i ${B[co].length} (${B.id})`, new Set(wA.map((o) => o.id.split(':').slice(0, 2).join(':'))).size, 'sektory');
    if (te.length < Math.max(wA.length, B[co].length)) console.log('   różne:', JSON.stringify(wA.filter((o) => !te.includes(o))), JSON.stringify(B[co].filter((o) => !te.some((t) => t.id === o.id))));
    assert(te.length >= Math.max(wA.length, B[co].length) * 0.8, co);
  }
  assert(A.obozy.length + A.lowiska.length >= 4);
  await pB.close({ runBeforeUnload: false });
  // Długa droga: skokami po 300 m na północ (3 kafle na sekundę), aż teren z tyłu zacznie znikać; potem widok dalej jest.
  const d = await pA.evaluate(async () => {
    const s = window.__game.scene.getScene('game'), c = s.city, widok = s.mapView;
    s.scene.resume();
    const kafli = () => c.loadedTiles.size, r = { przed: kafli(), domy: c.buildings.length };
    const cel = c.fromLatLon(49.165, 19.905), od = { x: s.player.x, y: s.player.y };
    for (let i = 1; i <= 24; i++) { s.player.setPosition(od.x + (cel.x - od.x) * i / 24, od.y + (cel.y - od.y) * i / 24); await new Promise((q) => setTimeout(q, 400)); }
    s.zwolnijAt = 0;
    for (let i = 0; i < 60 && !(s.firstViewReady() && kafli() < r.przed); i++) await new Promise((q) => setTimeout(q, 500));
    return { ...r, po: kafli(), domyPo: c.buildings.length, ten: s.mapView === widok, gotowy: s.firstViewReady(), mapa: c.id };
  });
  console.log(kto, 'długa droga:', JSON.stringify(d));
  assert(d.ten && d.gotowy && d.po < d.przed && d.domyPo < d.domy);
  await pA.screenshot({ path: `${GDZIE}/${kto}-po-dlugiej-drodze.png` });
  assert.deepEqual(bledy, []);
  console.log('OK', kto);
} finally { await browser.close(); await server.httpServer.close(); }
