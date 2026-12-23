// Helpers for browser-poziomy.mjs with F2=perf or F2=movie, CANVAS=1.
// Playwright supplies a real PMTiles extract. Never contact an account server.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
export async function archiveFixture(context, url) {
  const buf = readFileSync('data/world-sample/berlin.pmtiles');
  await context.route(url, (route) => {
    const [a, b] = route.request().headers().range.slice(6).split('-').map(Number);
    return route.fulfill({
      status: 206,
      body: buf.subarray(a, b + 1),
      headers: { 'content-range': `bytes ${a}-${b}/${buf.length}`, 'access-control-allow-origin': '*' },
    });
  });
}
export async function replay(page, mode, url, lastSave) {
  await page.evaluate(async () => {
    const s = scena,
      c = s.city;
    if (!c.id.startsWith('w:52.5')) throw Error(c.id);
    const p = s.player;
    s.noHurtUntil = s.protectUntil = Infinity;
    window.bench = (x, y, z = 3) => {
      p.setPosition(x, y - 5);
      p.vel.set(0, 0);
      p.level = 0;
      s.cameras.main.setZoom(z, 0.8 * z).centerOn(p.x, p.y);
    };
    window.follow = (x, y) => {
      const dx = x - p.x,
        dy = y - 5 - p.y;
      p.vel.set(dx, dy).normalize().scale(32);
      p.facing.copy(p.vel).normalize();
    };
  });
  if (mode === 'smoke') {
    const result = await page.evaluate(() => {
      const s = scena,
        c = s.city,
        p = s.player;
      s.game.loop.stop();
      const sites = [...c.odkrycia.query({ x0: -3000, y0: -8200, x1: 3000, y1: -2800 })];
      const point = sites.find((p) => p.typ === 'zapasy' && c.heroFree(p.x, p.y, 2, 1.5));
      if (!point) throw Error('Missing supplies');
      bench(point.x, point.y);
      s.cameras.main.preRender();
      p.face(0, 1);
      s.vision = [];
      s.updateFog();
      const safe = s.przyNpc(point.x, point.y);
      const action = () => s.interactionCandidates().find((t) => t.id === point.id);
      if (!action()) throw Error('No action');
      let choose;
      s.dialog = (d) => {
        if (d.onChoose) choose = d.onChoose;
      };
      const before = JSON.stringify([__gear.bag, __gear.resources.counts]);
      action().run();
      choose(0);
      const bag = JSON.stringify([__gear.bag, __gear.resources.counts]);
      choose(0);
      const once = before !== bag && !action() && __session.flagi[point.id] === 1 && bag === JSON.stringify([__gear.bag, __gear.resources.counts]);
      const k = s.mapView.korony;
      k.blisko = () => [{ t: { x: (p.x + 12) * 2, y: p.y * 2, g: 'jablon', o: 'sad' }, a: { ky: 40 } }];
      k.sezon = () => false;
      const winter = s.celeDrzew().length;
      k.sezon = () => true;
      const summer = s.celeDrzew().length;
      const e = s.spawnEnemy(p.x + 60, p.y + 5, undefined, 'bandyta', true);
      e.ambient = true;
      e.oznaczBandyte(true);
      const schools = c.places.filter((p) => p.kind === 'library' || p.isced === 'kindergarten').length;
      return { id: point.id, safe, once, winter, summer, schools, marked: !!e.ostrzezenie?.visible };
    });
    console.log(result);
    assert(result.safe && result.once && result.winter === 0 && result.summer > 0 && result.marked && result.schools);
    for (let i = 0; i < 80 && !lastSave()?.flagi?.[result.id]; i++) await page.waitForTimeout(100);
    assert.equal(lastSave()?.flagi?.[result.id], 1);
    await page.goto(url);
    await page.waitForFunction(
      () => window.__game?.scene.isActive('game') && document.getElementById('loading-map')?.hidden,
    );
    assert(
      await page.evaluate((id) => {
        const s = __game.scene.getScene('game'),
          p = s.player;
        return (
          __session.flagi[id] === 1 &&
          s.city.przyOdkryciu(p.x, p.y)?.id === id &&
          !s.interactionCandidates().some((t) => t.id === id)
        );
      }, result.id),
    );
    console.log('reload OK');
    return;
  }
  if (mode === 'perf') {
    await page.evaluate(() => {
      const s = scena,
        p = s.player;
      const a = s.city.fromLatLon(52.52885618, 13.39800075),
        b = s.city.fromLatLon(52.52894155, 13.4012238);
      const y = a.y - (a.x * (b.y - a.y)) / (b.x - a.x);
      window.pt = (x) => ({ x, y: y + (x * (b.y - a.y)) / (b.x - a.x) });
      bench(-144, pt(-144).y);
      window.dest = pt(-144);
      s.ruch.krok = () => {
        follow(dest.x, dest.y);
        p.vel.scale(Math.min(1, Math.hypot(p.x - dest.x, p.y + 5 - dest.y) * 2));
      };
    });
    await page.waitForTimeout(3000);
    for (let i = 0; i < 3; i++) {
      const values = await page.evaluate(
        (dir) =>
          new Promise((resolve) => {
            const s = scena,
              p = s.player,
              dt = [],
              seam = [];
            window.dest = pt(144 * dir);
            const start = p.x;
            let last = performance.now(),
              t0 = last;
            const tick = () => {
              const now = performance.now(),
                d = now - last;
              last = now;
              dt.push(d);
              if (Math.abs(p.x) < 36) seam.push(d);
              if (p.x * dir >= 142 || now - t0 > 13000) {
                s.game.events.off('postrender', tick);
                resolve({ start, end: p.x, dt, seam });
              }
            };
            s.game.events.on('postrender', tick);
          }),
        i % 2 ? -1 : 1,
      );
      const stat = (v) => [
        v.length,
        v.sort((a, b) => a - b)[Math.ceil(0.95 * v.length) - 1],
        v.filter((t) => t > 33).length,
      ];
      console.log('Linienstraße', values.start, values.end, stat(values.dt), stat(values.seam));
      assert(values.start * values.end < 0 && Math.abs(values.end) > 141);
      if (process.env.OUTPUT) writeFileSync(process.env.OUTPUT + i + '.json', JSON.stringify(values));
    }
    return;
  }
  const out = process.env.OUTPUT || 'work/film-f2';
  mkdirSync(out, { recursive: true });
  await page.evaluate(() => {
    const s = scena;
    s.game.loop.stop();
    window.now = s.time.now;
    window.frame = () => s.game.step((now += 1000 / 25), 1000 / 25);
    s.ruch.krok = () => follow(window.dest.x, window.dest.y);
  });
  for (let i = 0; i < 2; i++) {
    console.log(
      'shot',
      await page.evaluate(async (i) => {
        const s = scena,
          m = 1.92;
        const pos = i ? s.city.fromLatLon(52.521451, 13.415849) : s.city.fromLatLon(52.515138, 13.406877);
        await s.city.ensure(pos.x, pos.y, 1250);
        const a = s.city.crossings.at(i ? -1 : 1, pos.x, pos.y);
        window.axis = a;
        const start = a.at(-12 * m);
        bench(start.x, start.y, i ? 4.7 : 3.7);
        window.dest = start;
        return [a.length / m, a.piers.length];
      }, i),
    );
    for (let j = 0; j < 90; j++) {
      await page.evaluate(() => frame());
      await page.waitForTimeout(18);
    }
    const count = i ? 125 : 175;
    for (let k = 0; k < count; k++) {
      const [x, y, level, jpg] = await page.evaluate((k) => {
        const s = scena,
          p = s.player;
        window.dest = axis.at((k * 0.66 - 10) * 1.92);
        frame();
        const c = document.createElement('canvas');
        c.width = 960;
        c.height = 600;
        c.getContext('2d').drawImage(s.game.canvas, 0, 0, 960, 600);
        return [p.x, p.y, p.level, c.toDataURL('image/jpeg', 0.95).split(',')[1]];
      }, k);
      if (k % 40 === 0) console.log(i, k, x, y, level);
      writeFileSync(out + '/' + String(i * 175 + k).padStart(4, '0') + '.jpg', Buffer.from(jpg, 'base64'));
    }
  }
}
