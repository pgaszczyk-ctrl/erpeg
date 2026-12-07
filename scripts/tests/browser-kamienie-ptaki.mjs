// Field stones, crows/pigeons and hoarfrost (owner, 7 Dec 2026) on the real Lublin map. Based on browser-slady.mjs (owner, 25 Nov 2026; src/sladyStop.ts, sound 'krok-trawa'):
// real built game on a flat fixture map (west half grass, east half sand), no player data.
//  - walking on grass plays krok-trawa and makes blades bend and spring back, which vanish within a second,
//  - walking on sand leaves prints, they fade and are gone ~50 m behind the hero,
//  - on a dry dirt-free road nothing is left.
// Run: npm run build && node scripts/tests/browser-kamienie-ptaki.mjs  (TELEFON=1, SZRON=1)   (TELEFON=1)
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { preview } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const phone = process.env.TELEFON === '1', tag = phone ? 'tel' : 'pc';
const server = await preview({ build: { outDir: process.env.PREVIEW_OUTDIR || 'dist' }, preview: { host: '127.0.0.1', port: 4179, strictPort: true } });
const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE, args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'], chromiumSandbox: false });
await mkdir('work/kamienie', { recursive: true });
const context = await browser.newContext({ viewport: phone ? { width: 844, height: 390 } : { width: 1280, height: 800 }, isMobile: phone, hasTouch: phone, locale: 'pl-PL' });
await context.route('**/*.supabase.co/**', r => {
  const name = new URL(r.request().url()).pathname.split('/').pop(); let body = null;
  if (name === 'login') body = { token: 'fixture', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92,
    exp: 0, dead: false, age: 12, konto: true, save: { coins: 0, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 }, equip: { bron: 'zelazny' } } } };
  if (['heartbeat', 'logout', 'log_error', 'save_game'].includes(name)) body = true;
  if (['game_content', 'school_quizzes', 'game_ports', 'kurier_wiesci', 'my_characters', 'game_stwory'].includes(name)) body = [];
  if (name === 'game_settings') body = {}; if (name === 'server_now') body = new Date().toISOString(); return r.fulfill({ json: body });
});
const page = await context.newPage(), errors = [];
page.on('pageerror', e => { errors.push(e.message); console.error(e.stack); });
const game = (fn, arg) => page.evaluate(fn, arg);
const W = phone ? 844 : 1280, H = phone ? 390 : 800;
const shot = (name, r = 160) => page.screenshot({ path: `work/kamienie/${tag}-${name}.png`, clip: { x: W / 2 - r, y: H / 2 - r * 0.75, width: r * 2, height: r * 1.5 } });
// Teleport the hero to the nearest spot of an area kind around lat/lon, with the given surface.
async function idzDo(lat, lon, kind, surface) {
  await game(([lat, lon]) => { const s = window.__game.scene.getScene('game'), p = s.city.fromLatLon(lat, lon); s.player.setPosition(p.x, p.y); s.cameras.main.centerOn(p.x, p.y); }, [lat, lon]);
  await page.waitForTimeout(6000);
  const ok = await game(([kind, surface]) => {
    const s = window.__game.scene.getScene('game'), c = s.city, x0 = s.player.x, y0 = s.player.y;
    for (let r = 0; r < 900; r += 6) for (let a = 0; a < 24; a++) {
      const x = x0 + Math.cos(a * Math.PI / 12) * r, y = y0 + Math.sin(a * Math.PI / 12) * r;
      if (c.surfaceAt(x, y) === surface && c.areaKindsAt(x, y).includes(kind) && !c.isBlocked(x, y)) { s.player.setPosition(x, y); s.cameras.main.centerOn(x, y); return true; }
    }
    return false;
  }, [kind, surface]);
  if (!ok) console.log(await game(() => { const s = window.__game.scene.getScene('game'), c = s.city, h = {}; for (let dy = -900; dy <= 900; dy += 30) for (let dx = -900; dx <= 900; dx += 30) { const k = c.surfaceAt(s.player.x + dx, s.player.y + dy) + ':' + c.areaKindsAt(s.player.x + dx, s.player.y + dy).join('+'); h[k] = (h[k] ?? 0) + 1; } return JSON.stringify(h); }));
  assert.ok(ok, `${kind} near ${lat},${lon}`);
  await page.waitForTimeout(9000);
}
try {
  await page.goto(`http://127.0.0.1:4179/?lang=pl&pogoda=czysto&ostrosc=1&live=1&mieszkancy3d=0&stwory3d=0${process.env.SZRON ? '&szron=' + process.env.SZRON : ''}#postac=Jam&kod=ANGELIKA`);
  await page.waitForFunction(() => window.__game?.scene.getScene('game')?.ptaki && document.getElementById('loading-map')?.hidden !== false, null, { timeout: 180000 });
  await game((z) => { const s = window.__game.scene.getScene('game'); for (const e of [...s.enemies]) e.destroy(); s.enemies = []; s.noHurtUntil = Infinity; s.protectUntil = Infinity; window.__session.immortal = true; s.cameras.main.setZoom(z); s.fogView?.setVisible?.(false); }, phone ? 4 : 6);
  await page.mouse.click(5, 5).catch(() => {});
  // Fields south of the railway station.
  await idzDo(51.23446, 22.55419, 'allotments', 'pole');
  await shot('pole', 220);
  let kamien = null;
  const lista = await game(() => { const s = window.__game.scene.getScene('game'); return [...s.kamieniePolne.kamienie.values()].sort((a, b) => Math.hypot(a.x - s.player.x, a.y - s.player.y) - Math.hypot(b.x - s.player.x, b.y - s.player.y)).slice(0, 15).map(k => ({ id: k.id, x: k.x, y: k.y })); });
  for (const k of lista) {
    await game((k) => window.__game.scene.getScene('game').player.setPosition(k.x + 5, k.y), k);
    await page.waitForTimeout(400);
    if (await game((k) => window.__game.scene.getScene('game').interactionSelection.id === k.id, k)) { kamien = { ...k, n: lista.length }; break; }
  }
  assert.ok(kamien, 'a stone on the field'); console.log('stones around', kamien.n);
  await page.waitForTimeout(800);
  await game(() => { const s = window.__game.scene.getScene('game'); s.cameras.main.setZoom(8); s.fogView?.setVisible?.(false); });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `work/kamienie/${tag}-kamien.png` });
  // No frame or label gives it away; E picks it up in 0.67 s.
  console.log('selected', await game(() => { const s = window.__game.scene.getScene('game'); return [s.interactionSelection.id, s.interactionLabel?.visible, s.interactionLabel?.text]; }));
  assert.equal(await game(() => { const s = window.__game.scene.getScene('game'); return s.interactionSelection.id?.startsWith('kp:') ? s.interactionLabel?.visible : 'other'; }), false, 'no label over a stone');
  await page.keyboard.press('e');
  await page.waitForTimeout(1400);
  const ile = await game(() => window.__gear.bag.filter(s => s.goods === 'kamienie').reduce((a, s) => a + (s.counts.kamien ?? 0), 0));
  assert.equal(ile, 1, 'one unknown stone in the backpack');
  await game(() => window.__game.scene.getScene('game').cameras.main.setZoom(6));
  // Crows on the field?
  const wrony = await game(() => [...window.__game.scene.getScene('game').ptaki.stada.values()].filter(s => s.g === 'wrony').length);
  console.log('crow flocks around', wrony);
  await game(() => { const s = window.__game.scene.getScene('game'); const f = [...s.ptaki.stada.values()].filter(x => x.g === 'wrony').sort((a, b) => Math.hypot(a.x - s.player.x, a.y - s.player.y) - Math.hypot(b.x - s.player.x, b.y - s.player.y))[0]; if (f) s.player.setPosition(f.x + 50, f.y + 10); s.cameras.main.setZoom(8); });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `work/kamienie/${tag}-wrony.png` });
  // Pigeons on a square in the old town.
  await idzDo(51.2478, 22.5679, 'plaza', 'asfalt');
  const st = await game(() => { const s = window.__game.scene.getScene('game'); const f = [...s.ptaki.stada.values()].filter(x => x.g === 'golebie').sort((a, b) => Math.hypot(a.x - s.player.x, a.y - s.player.y) - Math.hypot(b.x - s.player.x, b.y - s.player.y))[0]; if (!f) return null; s.player.setPosition(f.x + 34, f.y + 10); s.cameras.main.setZoom(8); return { x: f.x, y: f.y, n: f.ptaki.length }; });
  assert.ok(st, 'a pigeon flock on a square'); console.log('pigeons', st.n);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `work/kamienie/${tag}-golebie.png` });
  await game(([x, y]) => { const s = window.__game.scene.getScene('game'); s.player.setPosition(x + 6, y); }, [st.x, st.y]);
  await page.waitForTimeout(600);
  await page.screenshot({ path: `work/kamienie/${tag}-golebie-odlot.png` });
  const stany = () => game(([x, y]) => { const s = window.__game.scene.getScene('game'); const f = [...s.ptaki.stada.values()].find(q => q.x === x && q.y === y); return f.ptaki.map(p => p.stan); }, [st.x, st.y]);
  const poOdlocie = await stany(); console.log('after scare', poOdlocie.join(','));
  assert.ok(poOdlocie.every(x => x !== 'ziemia'), 'all flew off');
  await game(([x, y]) => { const s = window.__game.scene.getScene('game'); s.player.setPosition(x + 90, y + 40); }, [st.x, st.y]);
  await page.waitForTimeout(12000);
  const wrocily = await stany(); console.log('later', wrocily.join(','));
  assert.ok(wrocily.filter(x => x === 'ziemia').length >= wrocily.length - 1, 'they came back');
  await shot('golebie-wrocily', 160);
  assert.deepEqual(errors, []);
  console.log('OK', tag);
} finally { await browser.close(); await server.close(); }
