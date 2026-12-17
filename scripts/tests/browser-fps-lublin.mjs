// Local TEST preview. See docs/fps-lublin.md. No live RPCs.
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const out = process.env.OUT || 'work/fps-lublin';
const host = 'http://127.0.0.1:' + (process.env.PORT || 4173);
const route = [[15291,10334],[15320,10304],[15356,10260],[15388,10221],[15404,10201]];
const [x,y] = route[0];
const player = { name:'Jam', idik:'ANGELIKA', start_place:'Lublin', start_x:x, start_y:y, map_scale:1.92,
  exp:5940, dead:false, age:9, konto:true, save:{ coins:250, story:{st:'koniec', walked:99},
    flagi:{samouczek:1,nabor:1}, tu:{m:'lublin',x,y,s:1.92}, equip:{bron:'zelazny'} } };
await mkdir(out, { recursive:true });
const browser = await chromium.launch({ executablePath:process.env.BROWSER_EXECUTABLE,
  args:['--no-sandbox','--enable-unsafe-swiftshader','--enable-precise-memory-info',...(process.env.CANVAS ? ['--disable-webgl'] : [])] });
try {
  for (const light of (process.env.LIGHT || 'day,night').split(',')) await run(light);
} finally { await browser.close(); }

async function run(light) {
  const options = { viewport:{width:390,height:844}, isMobile:true, hasTouch:true,
    deviceScaleFactor:1, locale:'pl-PL', timezoneId:'Europe/Warsaw', serviceWorkers:'block' };
  const ctx = await browser.newContext(options);
  await ctx.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.origin === host) return r.continue();
    if (!u.hostname.endsWith('.supabase.co')) return r.abort();
    const fn = u.pathname.split('/').pop();
    let json = null;
    if (fn === 'login') json = {token:'test',player};
    if (/^(game_content|school_quizzes|game_ports|kurier_wiesci|my_characters|stwory_lup|game_stwory)$/.test(fn)) json = [];
    if (fn === 'game_settings') json = {};
    if (fn === 'server_now') json = new Date().toISOString();
    if (/^(save_game|heartbeat|log_error|logout)$/.test(fn)) json = true;
    return r.fulfill({ json });
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
  await page.addInitScript(() => {
    // Use real intervals between animation callbacks, including stalls during scene restarts.
    window.scene = () => window.__game?.scene.getScene('game');
    let last;
    window.begin = () => {
      window.sample = { times:last === undefined ? [] : [last], gaps:0, steps:0, outside:0, drawnOutside:0, drawnInside:0, worker:[] };
      window.__odcinki?.zeruj();
    };
    begin();
    const frame = () => {
      const t = performance.now(), s = scene();
      sample.times.push(t);
      last = t;
      if (s?.mapView && s.scene.isActive() && s.city && !s.city.loch && !document.querySelector('#loading-map:not([hidden])')) {
        const v = s.cameras.main.worldView;
        const x0 = Math.floor(v.x/512), x1 = Math.floor(v.right/512);
        const y0 = Math.floor(v.y/512), y1 = Math.floor(v.bottom/512);
        let visible = 0;
        for (let i=x0; i<=x1; i++) for (let j=y0; j<=y1; j++) {
          const c = s.mapView.chunks.get(i+','+j);
          if (c?.img.visible && c.paintedVer !== undefined) visible++;
        }
        if (visible < (x1-x0+1)*(y1-y0+1)) sample.gaps++;
        const drawn = s.cameras.main.renderList;
        for (const c of s.mapView.chunks.values()) {
          if (!c.img.visible) continue;
          const outside = c.img.x+512<=v.x || c.img.y+512<=v.y || c.img.x>=v.right || c.img.y>=v.bottom;
          if (outside) sample.outside++;
          if (drawn.includes(c.img)) {
            if (outside) sample.drawnOutside++;
            else sample.drawnInside++;
          }
        }
        sample.steps++;
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    const post = Worker.prototype.postMessage;
    const watched = new WeakSet();
    Worker.prototype.postMessage = function(...args) {
      if (!watched.has(this)) {
        watched.add(this);
        this.addEventListener('message', ({data}) => {
          if (data?.computeMs !== undefined) sample.worker.push(data.computeMs);
        });
      }
      return post.apply(this,args);
    };
  });
  const url = host+'/?lang=pl&live=1&pogoda=czysto&wiatr=0&pora=lato&snieg=0&ostrosc=1&wysokoscSlonca='+
    (light === 'day' ? 40 : -10)+'#postac=Jam&kod=ANGELIKA';
  const results = [];
  await page.goto(url);
  const ready = () => page.waitForFunction(() => scene()?.scene.isActive() && !scene().city?.loch &&
    scene().firstViewReady() && !document.querySelector('#loading-map:not([hidden])'), null, {timeout:150000});
  await ready();
  console.log(light,'ready',await page.evaluate(() => [scene().player.x,scene().player.y,scene().fogView.daylight,scene().city.id]));
  async function end(name) {
    const data = await page.evaluate(() => {
      const s = scene(), v = s.cameras.main.worldView, d = s.mapView.diagnostics();
      const sum = window.__odcinki.suma();
      return { ...sample, sum, hitches:window.__odcinki.zaciecia(),
        renderer:s.game.renderer.type, heap:performance.memory?.usedJSHeapSize, loaded:s.city.loadedTiles.size,
        position:[s.player.x,s.player.y], daylight:s.fogView.daylight,
        view:[v.width,v.height], map:d, objects:s.children.length,
        buildings:s.city.buildingsIn({x0:v.x,y0:v.y,x1:v.right,y1:v.bottom}).length,
        readyAt:performance.now() };
    });
    const dt = data.times.slice(1).map((t,i) => t-data.times[i]).sort((a,b) => a-b);
    const q = p => +dt[Math.ceil(p*dt.length)-1].toFixed(1);
    const stats = { name, n:dt.length, p50:q(.50), p95:q(.95), p99:q(.99), max:q(1),
      over33:dt.filter(t => t>33).length, gaps:data.gaps, worker:data.worker.length,
      tiles:data.loaded, heapMiB:Math.round(data.heap/1048576), at:data.position.map(Math.round) };
    console.log(JSON.stringify(stats));
    console.log(Object.entries(data.sum).sort((a,b)=>b[1]-a[1]).slice(0,12).map(([k,v])=>k+'='+Math.round(v)).join(' '));
    results.push({ stats, ...data });
    await writeFile(out+'/'+light+'.json', JSON.stringify({ browser:browser.version(), options, url, route, results, errors },null,2));
  }
  await end('start');
  assert.equal(results[0].daylight, light==='day' ? 1 : 0);
  assert(results[0].buildings > 0);
  assert(results[0].position.every((n,i)=>Math.abs(n-route[0][i]) < 4));
  await page.evaluate(() => { window.__session.immortal = true; });
  // Supply directions at the normal walking speed. Keep animation, collisions and streaming active.
  async function walk(name, points) {
    await page.evaluate(points => {
      const p = scene().player, move = p.move;
      let i = 0;
      window.arrived = false;
      p.move = function(ix,iy,...args) {
        while (i < points.length) {
          const dx = points[i][0]-p.x, dy = points[i][1]-p.y, d = Math.hypot(dx,dy);
          if (d > 3) return move.call(p,dx/d,dy/d,...args);
          i++;
        }
        p.move = move;
        window.arrived = true;
        return move.call(p,0,0,...args);
      };
      begin();
    }, points);
    await page.waitForFunction(() => window.arrived, null, {timeout:120000}).catch(async e => {
      console.error(await page.evaluate(() => [scene().player.x,scene().player.y,scene().player.speed,scene().story.busy]));
      throw e;
    });
    await end(name);
  }
  await walk('first',route);
  await walk('reverse',route.toReversed());
  await walk('repeat',route);
  await page.screenshot({path:out+'/'+light+'.png'});
  await page.evaluate(() => {
    const s = scene();
    begin();
    window.wolf = s.spawnEnemy(s.player.x+23,s.player.y,undefined,'wilk');
  });
  for (let i=0; i<10; i++) {
    await page.keyboard.press('Space',{delay:80});
    await page.waitForTimeout(360);
  }
  assert(await page.evaluate(() => wolf.isDead || !!scene().wilki.get(wolf)), 'wolf encounter');
  await end('combat');
  const hatch = await page.evaluate(() => {
    const s = scene(), dist = k => Math.hypot(k.x-s.player.x,k.y-s.player.y);
    const k = s.lochy.lista.filter(k=>k.rodzaj==='krypta').sort((a,b) => dist(a)-dist(b))[0];
    s.player.setPosition(k.x,k.y+10);
    return {x:k.x,y:k.y,kind:k.rodzaj};
  });
  console.log('hatch',hatch);
  await page.waitForTimeout(1000);
  await ready();
  await page.evaluate(k => scene().zejdzDoLochu(scene().lochy.lista.find(q=>q.x===k.x && q.y===k.y)),hatch);
  await page.waitForFunction(() => scene().city?.loch && scene().scene.isActive() && !document.querySelector('#loading-map:not([hidden])'));
  await page.waitForTimeout(1500);
  await page.evaluate(() => { begin(); scene().wyjdzZLochu(); });
  await ready();
  const returnMs = await page.evaluate(() => performance.now()-sample.times[0]);
  await page.evaluate(ms => { sample.returnMs = ms; }, returnMs);
  await page.waitForTimeout(3500);
  await end('return');
  await page.screenshot({path:out+'/'+light+'-return.png'});
  assert(results.slice(1).every(d => d.steps && !d.gaps), 'incomplete terrain in view');
  await ctx.close();
  assert.deepEqual(errors,[]);
}
