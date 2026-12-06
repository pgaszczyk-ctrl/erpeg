// Narrow passages (docs/worek-na-pozniej.md, point 8): if the hero can walk into a tight lane between a wall and
// a building he must be able to walk out again with ordinary keys. Real Lublin map, real moveActor.
// For a window around each spot, a graph of positions (0.5 px grid) is built from the 8 arrow-key moves; "trapped" =
// reachable from a street but with no way back to one.
// Run: npx vite build && node scripts/tests/browser-przesmyki.mjs   (TELEFON=1 adds the phone screenshot; SPOT=name filters)
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { preview } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const phone = process.env.TELEFON === '1', tag = phone ? 'tel' : 'pc';
const server = await preview({ build: { outDir: 'dist' }, preview: { host: '127.0.0.1', port: Number(process.env.PORT||4178), strictPort: true } });
const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE, args: ['--no-sandbox', '--enable-unsafe-swiftshader'], chromiumSandbox: false });
await mkdir('work/przesmyki', { recursive: true });
const context = await browser.newContext({ viewport: phone ? { width: 844, height: 390 } : { width: 1280, height: 800 }, isMobile: phone, hasTouch: phone, locale: 'pl-PL' });
// Spots: street name (start of the street from the index) + a few other dense streets.
const SPOTY = (process.env.SPOT ? process.env.SPOT.split('|') : ['Cyrulicza', 'Grodzka', 'Złota', 'Rybna', 'Peowiaków', 'Lubartowska']);
const start = { x: 15258, y: 9758 };
await context.route('**/*.supabase.co/**', r => {
  const name = new URL(r.request().url()).pathname.split('/').pop(); let body = null;
  if (name === 'login') body = { token: 'fixture', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: start.x, start_y: start.y, map_scale: 1.92,
    exp: 0, dead: false, age: 12, konto: true, save: { coins: 0, story: { st: 'koniec', walked: 99 }, flagi: { samouczek: 1 } } } };
  if (['heartbeat', 'logout', 'log_error', 'save_game'].includes(name)) body = true;
  if (['game_content', 'school_quizzes', 'game_ports', 'kurier_wiesci', 'my_characters', 'game_stwory'].includes(name)) body = [];
  if (name === 'game_settings') body = {}; if (name === 'server_now') body = new Date().toISOString(); return r.fulfill({ json: body });
});
const page = await context.newPage(); const errors = [];
page.on('pageerror', e => { errors.push(e.message); });
try {
  await page.goto(`http://127.0.0.1:${process.env.PORT||4178}/?lang=pl&pogoda=czysto&ostrosc=1&live=1&mieszkancy3d=0&stwory3d=0#postac=Jam&kod=ANGELIKA`);
  await page.waitForFunction(() => window.__game?.scene.getScene('game')?.city && document.getElementById('loading-map')?.hidden !== false, null, { timeout: 180000 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => { const s = window.__game.scene.getScene('game'); for (const e of [...s.enemies]) e.destroy(); s.enemies = []; s.noHurtUntil = Infinity; s.protectUntil = Infinity; window.__session.immortal = true; });
  const wyniki = [];
  for (const nazwa of SPOTY) {
    const w = await page.evaluate(async (nazwa) => {
      const s = window.__game.scene.getScene('game'), c = s.city, p = s.player;
      const k = nazwa.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').toLowerCase();
      const ul = [...c.streets.entries()].find(([n]) => n.includes(k))?.[1];
      if (!ul) return { nazwa, brak: true };
      const sx = ul.x, sy = ul.y;
      p.x = sx; p.y = sy - 5; p.vel.set(0, 0);
      c.ensure(sx, sy, 700);
      for (let i = 0; i < 100 && !c.ready({ x0: sx - 160, y0: sy - 160, x1: sx + 160, y1: sy + 160 }); i++) await new Promise(r => setTimeout(r, 100));
      const R = 110, G = 0.5, N = Math.round((2 * R) / G);
      const id = (i, j) => j * N + i, X = i => sx - R + i * G, Y = j => sy - R + j * G;
      const free = (x, y) => s.freeFeet(x, y + 5);
      const f = new Uint8Array(N * N), road = new Uint8Array(N * N);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { f[id(i, j)] = free(X(i), Y(j)) ? 1 : 0; if (f[id(i, j)] && c.roadAt(X(i), Y(j) + 5)) road[id(i, j)] = 1; }
      const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
      const dt = 1 / 60, v = 37 / 1.0;
      const nxt = []; // per cell: array of target ids (or -1)
      const step = (i, j, d) => {
        const l = Math.hypot(d[0], d[1]); p.x = X(i); p.y = Y(j); p.vel.set(d[0] / l * v, d[1] / l * v);
        for (let k = 0; k < 4; k++) s.moveActor(p, dt);
        const ni = Math.round((p.x - (sx - R)) / G), nj = Math.round((p.y - (sy - R)) / G);
        return ni >= 0 && nj >= 0 && ni < N && nj < N ? id(ni, nj) : -1;
      };
      const fwd = new Map(), back = new Map();
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const a = id(i, j); if (!f[a]) continue;
        for (const d of DIRS) { const b = step(i, j, d); if (b >= 0 && b !== a && f[b]) { (fwd.get(a) ?? fwd.set(a, []).get(a)).push(b); (back.get(b) ?? back.set(b, []).get(b)).push(a); } }
      }
      const bfs = (adj, seeds) => { const seen = new Uint8Array(N * N); const q = []; for (const a of seeds) { seen[a] = 1; q.push(a); }
        while (q.length) { const a = q.pop(); for (const b of adj.get(a) ?? []) if (!seen[b]) { seen[b] = 1; q.push(b); } } return seen; };
      const seeds = []; for (let a = 0; a < N * N; a++) if (road[a]) seeds.push(a);
      const dojdzie = bfs(fwd, seeds), wyjdzie = bfs(back, seeds);
      const pulapki = []; let ile = 0;
      for (let a = 0; a < N * N; a++) if (dojdzie[a] && !wyjdzie[a]) { ile++; if (pulapki.length < 6) pulapki.push([+X(a % N).toFixed(1), +Y(Math.floor(a / N)).toFixed(1)]); }
      // A trap cell must be rescued by the "pinned" fallback (nothing around it is free, pushing puts him on roomy ground).
      const nierat = [];
      for (const [x, y] of pulapki) {
        p.x = x; p.y = y - 5; p.vel.set(30, 0); s.pinPos = { x: 0, y: 0, n: 0 };
        const a = s.zakleszczony(p, y), b = s.zakleszczony(p, y);
        if (!(a || b) || !s.freeFeet(p.x, p.y + 5)) nierat.push([x, y]);
      }
      return { nierat, nazwa, sx, sy, wolne: f.reduce((a, b) => a + b, 0), ulica: seeds.length, pulapek: ile, przyklady: pulapki };
    }, nazwa);
    console.log(JSON.stringify(w)); wyniki.push(w);
  }
  const miejsce = wyniki.find(w => w.przyklady?.length)?.przyklady[0] ?? [start.x, start.y];
  await page.evaluate(([x, y]) => { const s = window.__game.scene.getScene('game'); s.player.x = x; s.player.y = y - 5; s.cameras.main.setZoom(8); }, miejsce);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `work/przesmyki/${tag}.png` });
  const zle = wyniki.filter(w => w.nierat?.length);
  assert.equal(zle.length, 0, `traps not rescued: ${JSON.stringify(zle.map(z => [z.nazwa, z.nierat]))}`);
  assert.deepEqual(errors, []);
  console.log('OK');
} finally { await browser.close(); await server.close(); }
