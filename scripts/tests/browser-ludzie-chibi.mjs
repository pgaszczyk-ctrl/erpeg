// People on the map as code-drawn chibis (src/chibi/LudzieChibi.ts): measures the drawn height of each person next to
// the hero (opaque pixels of the actual frame × scale), checks the chibi turns to where the person walks and stands with
// its feet where the hidden sprite's feet are. Screens in work/ludzie/.
// Run: npm run build && npx vite preview --port 4173 & node scripts/tests/browser-ludzie-chibi.mjs  (TELEFON=1 for a phone)
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const TELEFON = process.env.TELEFON === '1';
const sfx = TELEFON ? '-tel' : '';
const URL0 = `http://127.0.0.1:${process.env.PORT || 4173}/`;
fs.mkdirSync('work/ludzie', { recursive: true });
const browser = await chromium.launch({ args: ['--no-sandbox', '--enable-unsafe-swiftshader'], chromiumSandbox: false });
const gracz = (o = {}) => ({ name: 'Zbyszko', idik: 'ABCD1234', start_place: 'Krakowskie Przedmieście 1', start_x: 0, start_y: 0, map_scale: 1.92, save: { coins: 250, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 } }, exp: 450, dead: false, died_at: null, age: 6, konto: true, ...o });
try {
  const ctx = await browser.newContext(TELEFON
    ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, locale: 'pl-PL' }
    : { viewport: { width: 1280, height: 720 }, locale: 'pl-PL' });
  let startXY = null;
  await ctx.route('**/*.supabase.co/**', (route) => {
    const name = new URL(route.request().url()).pathname.split('/').pop();
    const req = route.request().postDataJSON?.() ?? {};
    let body = null;
    if (name === 'create_character') { startXY = [req.p_start_x, req.p_start_y]; body = { token: 't', player: gracz({ start_x: req.p_start_x, start_y: req.p_start_y }) }; }
    if (name === 'login') body = { token: 't', player: gracz({ start_x: startXY?.[0] ?? 3000, start_y: startXY?.[1] ?? 3000 }) };
    if (/game_content|school_quizzes|game_ports|kurier_wiesci|my_characters/.test(name)) body = [];
    if (name === 'game_settings') body = {};
    if (['heartbeat', 'save_game', 'logout', 'log_error'].includes(name)) body = true;
    if (name === 'server_now') body = new Date().toISOString();
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${URL0}?lang=pl&ostrosc=1&pogoda=czysto&live=0`);
  await page.getByRole('button', { name: 'Nowa postać' }).click();
  await page.getByRole('textbox').first().fill('Zbyszko');
  await page.getByText('Mężczyzna', { exact: false }).first().click();
  await page.getByPlaceholder(/Zamkowa 9/).fill(process.env.START || 'Dworcowa 11');
  await page.getByRole('button', { name: 'Stwórz postać' }).click();
  await page.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 180000 });
  // Close whatever dialog greets us.
  for (let i = 0; i < 6; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
  await page.waitForTimeout(TELEFON ? 30000 : 22000);
  const pomiar = () => page.evaluate(() => {
    const g = window.__game.scene.getScene('game'); const lc = g.ludzieChibi; const tex = g.textures;
    // Height in world px of the opaque pixels of a texture frame at the image's scale.
    const cache = (window.__hcache ??= {});
    const wys = (img) => {
      const k = img.texture.key;
      if (!(k in cache)) {
        const src = img.texture.getSourceImage(); const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
        const x = c.getContext('2d'); x.drawImage(src, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data;
        let top = -1, bot = -1; for (let y = 0; y < c.height; y++) for (let xx = 0; xx < c.width; xx++) if (d[(y * c.width + xx) * 4 + 3] > 40) { if (top < 0) top = y; bot = y; }
        cache[k] = { top, bot, h: c.height };
      }
      const m = cache[k]; return { h: (m.bot - m.top + 1) * img.scaleY, stopyY: img.y + (m.bot + 1 - img.originY * m.h) * img.scaleY };
    };
    const hero = g.ludzik3d?.image; const h0 = hero ? wys(hero) : null;
    const ludzie = [];
    for (const [a, s] of lc.sloty) {
      if (!s.img.visible) continue;
      const w = wys(s.img);
      // Hidden sprite's feet (its own frame's opaque bottom).
      ludzie.push({ tex: a.texture.key, frame: a.frame?.name, flip: a.flipX, H: s.stroj.H, h: +w.h.toFixed(1), stopyChibi: +w.stopyY.toFixed(1), y: +a.y.toFixed(1), yaw: +s.yaw.toFixed(2), chibiTex: s.img.texture.key, stoi: g.time.now - s.stoi > 160 });
    }
    return { hero: h0 && { h: +h0.h.toFixed(1), stopyY: +h0.stopyY.toFixed(1), y: g.player.y }, ludzie };
  });
  // Sample a few times: heights/feet of everyone seen, walking direction vs the chibi's yaw, the newsboy vs the hero.
  const osoby = {}; const kier = []; const gazeciarze = [];
  for (let i = 0; i < 14; i++) {
    const p1 = await page.evaluate(() => { const g = window.__game.scene.getScene('game'); const out = []; for (const [a] of g.ludzieChibi.sloty) out.push([a.x, a.y]); return out; });
    await page.waitForTimeout(500);
    kier.push(...await page.evaluate((p1) => {
      const g = window.__game.scene.getScene('game'); const out = []; let i = 0;
      for (const [a, s] of g.ludzieChibi.sloty) {
        const [x0, y0] = p1[i++] ?? [a.x, a.y]; const dx = a.x - x0, dy = a.y - y0;
        if (Math.hypot(dx, dy) < 2 || !s.img.visible) continue;
        const ruch = Math.atan2(dx, dy); const k = Number(s.img.texture.key.split('|')[3] ?? NaN);
        const pokazany = (s.img.texture.key.match(/\|(\d+)\|/g) ?? []).length;
        const diff = Math.abs(Math.atan2(Math.sin(ruch - s.yaw), Math.cos(ruch - s.yaw)));
        out.push({ tex: a.texture.key, ruch: +ruch.toFixed(2), yaw: +s.yaw.toFixed(2), roznicaStopni: Math.round(diff * 180 / Math.PI), anim: a.anims?.currentAnim?.key });
      }
      return out;
    }, p1));
    const m = await pomiar();
    for (const l of m.ludzie) { const id = l.tex + '@' + Math.round(l.y / 50); osoby[id] = { ...l, stopyRoznica: +(l.stopyChibi - (l.y + 16 / 3)).toFixed(1), heroH: m.hero?.h }; }
    gazeciarze.push(...await page.evaluate(() => {
      const g = window.__game.scene.getScene('game'); const out = [];
      for (const [a, s] of g.ludzieChibi.sloty) if (/gazeciarz/.test(a.texture.key) && s.img.visible) {
        const hx = g.player.x - a.x, hy = g.player.y - a.y;
        out.push({ frame: a.frame?.name, flip: a.flipX, doBohatera: +Math.atan2(hx, hy).toFixed(2), yaw: +s.yaw.toFixed(2), odl: Math.round(Math.hypot(hx, hy)) });
      }
      return out;
    }));
    // Walk the hero a bit so the newsboy (if any) has to turn.
    const klawisz = ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'][i % 4];
    await page.keyboard.down(klawisz); await page.waitForTimeout(700); await page.keyboard.up(klawisz);
  }
  const m = await pomiar();
  console.log('hero', m.hero);
  console.log('people seen', Object.keys(osoby).length);
  for (const l of Object.values(osoby)) console.log(' ', JSON.stringify({ tex: l.tex, H: l.H, h: l.h, heroH: l.heroH, stopyRoznica: l.stopyRoznica }));
  const zle = kier.filter((k) => k.roznicaStopni > 30);
  console.log('walking samples', kier.length, 'turned >30° off', zle.length, 'worst', Math.max(0, ...kier.map((k) => k.roznicaStopni)));
  for (const k of zle.slice(0, 8)) console.log(' ', JSON.stringify(k));
  console.log('newsboy', gazeciarze.length);
  for (const k of gazeciarze.slice(0, 14)) console.log(' ', JSON.stringify(k));
  await page.screenshot({ path: `work/ludzie/widok${sfx}.png` });
  // Close-ups of up to 6 people (4× crop).
  const boxes = await page.evaluate(() => {
    const g = window.__game.scene.getScene('game'); const c = g.cameras.main, k = g.game.canvas.width / g.game.canvas.clientWidth;
    const out = []; for (const [, s] of g.ludzieChibi.sloty) if (s.img.visible) out.push({ x: (s.img.x - c.worldView.x) * c.zoomX / k, y: (s.img.y - c.worldView.y) * c.zoomY / k });
    const p = g.player; out.unshift({ x: (p.x - c.worldView.x) * c.zoomX / k, y: (p.y - c.worldView.y) * c.zoomY / k, hero: 1 });
    return out.slice(0, 7);
  });
  const vw = TELEFON ? 844 : 1280, vh = TELEFON ? 390 : 720;
  for (const [i, b] of boxes.entries()) {
    const x = Math.max(0, Math.min(vw - 160, b.x - 80)), y = Math.max(0, Math.min(vh - 140, b.y - 100));
    await page.screenshot({ path: `work/ludzie/${b.hero ? 'bohater' : 'osoba' + i}${sfx}.png`, clip: { x, y, width: 160, height: 140 } });
  }
  fs.writeFileSync(`work/ludzie/pomiar${sfx}.json`, JSON.stringify({ osoby, kier, gazeciarze }, null, 1));
  assert(Object.keys(osoby).length > 0, 'people are drawn as chibis');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
