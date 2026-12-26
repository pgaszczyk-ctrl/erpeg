// Street traffic on real maps: nobody appears or vanishes in the picture, nobody jumps or spins round, the way never
// runs out while the player watches. Node 22+, no network, no browser. MAPA=lublin|berlin|singapur|krakow runs one.
// Lublin uses the built map (public/map, `npm run map`), the others data/world-sample.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'vite';
const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const MAPY = { lublin: null, berlin: [52.5180, 13.4000], singapur: [1.2840, 103.8510], krakow: [50.0614, 19.9372] };
const CO = (process.env.MAPA ?? 'lublin,berlin,singapur').split(',');
const katy = (a, b) => Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)));
try {
  const { CityMap, PX_PER_M: M } = await vite.ssrLoadModule('/src/map/CityMap.ts');
  const { Rowerzysci } = await vite.ssrLoadModule('/src/pojazdy/rowerzysci.ts');
  const { Spacer } = await vite.ssrLoadModule('/src/ulica/spacer.ts');
  const { pozaKadrem } = await vite.ssrLoadModule('/src/ulica/kadr.ts');
  const { rng } = await vite.ssrLoadModule('/src/rng.ts');
  const { trasy, zaprzeg, jedz, przedluz } = await vite.ssrLoadModule('/src/scenes/Karawany.ts');
  const { worldMap, useWorldSource } = await vite.ssrLoadModule('/src/map/world.ts');
  for (const nazwa of CO) {
    let city, hero;
    if (nazwa === 'lublin') {
      if (!existsSync('public/map/lublin.json')) { console.log('SKIP lublin: brak public/map'); continue; }
      globalThis.fetch = async (u) => ({ ok: true, json: async () => JSON.parse(readFileSync('public/' + String(u).replace(/^.*?map\//, 'map/').split('?')[0])) });
      city = new CityMap(JSON.parse(readFileSync('public/map/lublin.json')), 'lublin');
      hero = city.fromLatLon(51.2478, 22.5600);
    } else {
      const d = readFileSync(`data/world-sample/${nazwa}.pmtiles`);
      useWorldSource({ getKey: () => nazwa, getBytes: async (o, n) => ({ data: d.buffer.slice(d.byteOffset + o, d.byteOffset + o + n) }) });
      city = worldMap(...MAPY[nazwa]);
      city.terrain = null;
      hero = { x: 0, y: 0 };
    }
    await city.ensure(hero.x, hero.y, 1500 * M);
    const wolne = (x, y) => city.isFree(x, y, 2, 1.5);

    // Riders: 20 minutes with the player strolling about, then following one rider.
    const los = rng(7), u = new Rowerzysci(los), dt = 1 / 30;
    let now = 0, widziani = new Map(), dawni = new Map(), ilu = 0, klatki = 0, czas = 0, najgorszy = 0;
    const gracz = { ...hero }, typy = {};
    const kadr = () => ({ x: gracz.x, y: gracz.y, hx: 320, hy: 180 });
    const krok = (sledz) => {
      now += dt * 1000;
      const t0 = performance.now();
      u.krok(city, gracz, dt, now, 0, { pokaz() {} }, [], wolne, () => true, undefined, kadr());
      const t = performance.now() - t0; czas += t; najgorszy = Math.max(najgorszy, t);
      const teraz = new Map(u.lista.map((r) => [r.id, r]));
      for (const [id, r] of teraz) {
        const byl = dawni.get(id);
        if (!byl) { assert.ok(pozaKadrem(kadr(), r) > 0, 'a rider appeared in the picture'); typy[r.typ] = (typy[r.typ] ?? 0) + 1; continue; }
        const d = Math.hypot(r.x - byl.x, r.y - byl.y);
        assert.ok(d <= r.v * dt + 0.01, `rider jumped ${d}`);
        assert.ok(katy(byl.kat, r.kat) <= 4 * dt + 1e-6, 'rider spun round');
        assert.ok(wolne(r.x, r.y), 'rider in a wall');
      }
      for (const [id, r] of dawni) if (!teraz.has(id)) assert.ok(pozaKadrem(kadr(), r) > 0, 'a rider vanished in the picture');
      for (const [id, r] of teraz) widziani.set(id, r.droga);
      dawni = new Map([...teraz].map(([id, r]) => [id, { x: r.x, y: r.y, kat: r.kat }]));
      ilu += u.lista.length; klatki++;
      if (sledz) { gracz.x = sledz.x; gracz.y = sledz.y + 14; }
    };
    for (let i = 0; i < 20 * 60 / dt; i++) krok();
    const srednio = ilu / klatki;
    assert.ok(srednio > 0.9 && srednio <= 1.6, `mean number of riders ${srednio}`);
    const udzial = (typy.hulajnoga ?? 0) / widziani.size;
    assert.ok(Math.abs(udzial - 0.25) < 0.08, `scooters ${udzial}`);
    const [ktos] = u.lista;
    let koniec = 0;
    if (ktos) {
      const start = ktos.droga;
      // Lublin: the owner's 20 km, with the map loading along the way. The samples are small: as far as they reach.
      const cel = nazwa === 'lublin' ? 20_000 : 3000;
      let przy = { ...hero };
      for (let i = 0; koniec < cel && i < 3600 / dt && u.lista.includes(ktos); i++) {
        krok(ktos);
        koniec = (ktos.droga - start) / M;
        const d = Math.hypot(ktos.x - przy.x, ktos.y - przy.y);
        if (nazwa === 'lublin' && d > 500 * M) { przy = { x: ktos.x, y: ktos.y }; await city.ensure(przy.x, przy.y, 1500 * M); }
        else if (d > 1100 * M) break;
      }
      assert.ok(u.lista.includes(ktos), 'a watched rider disappeared');
      if (nazwa === 'lublin') assert.ok(koniec >= 19_999, `watched for ${koniec} m only`);
    }
    console.log(`PASS ${nazwa} jadący: średnio ${srednio.toFixed(2)}, przejazdów ${widziani.size}, ${JSON.stringify(typy)}, śledzony ${Math.round(koniec)} m, ${(czas / klatki).toFixed(3)} ms/klatkę, najdłużej ${najgorszy.toFixed(1)} ms`);

    // People: the same draws as Walker, then half an hour of walking.
    const linie = city.lines.filter((l) => ['major', 'medium', 'minor'].includes(l.kind) && l.pts.length >= 4 && Math.hypot(l.pts[0] - hero.x, l.pts[1] - hero.y) < 700 * M).slice(0, 60);
    let ulic = 0, czekali = 0, tPieszo = 0, nPieszo = 0;
    for (const [n, l] of linie.entries()) {
      const s = new Spacer(l.pts, l.width, 14, rng(n), city, rng(n + 999));
      const w0 = { x: s.x, y: s.y };
      let max = 0, cz = false;
      const mozna = (a, b) => wolne(b.x, b.y) || !wolne(a.x, a.y);
      const t0 = performance.now();
      for (let i = 0; i < 600 * 20; i++) {
        const { x, y } = s;
        s.stepSafe(0.05, mozna);
        assert.ok(Math.hypot(s.x - x, s.y - y) <= 14 * 0.05 + 1e-6, 'person jumped');
        max = Math.max(max, Math.hypot(s.x - w0.x, s.y - w0.y));
        cz ||= s.czeka;
      }
      tPieszo += performance.now() - t0; nPieszo += 12000;
      if (max > 200 * M) ulic++;
      if (cz) czekali++;
    }
    assert.ok(ulic > linie.length * 0.2, `only ${ulic} of ${linie.length} strolled on`);
    console.log(`PASS ${nazwa} piesi: ${ulic}/${linie.length} odeszło ponad 200 m, ${czekali} czekało na kogoś, ${(tPieszo / nPieszo * 1000).toFixed(1)} µs/krok`);

    // Wagons: find a route anywhere around, then drive on and on.
    const tests = { clear: wolne, stations: {} };
    let trasa, prob = 0;
    const wykonaj = (g) => { let m = 0; for (;;) { const t0 = performance.now(), r = g.next(); m = Math.max(m, performance.now() - t0); if (r.done) return [r.value, m]; } };
    const dystanse = [];
    let najdluzszy = 0;
    for (let a = 0; a < 40 && dystanse.length < 6; a++) {
      const p = { x: hero.x + 90 * M * Math.sqrt(a) * Math.cos(a * 2.4), y: hero.y + 90 * M * Math.sqrt(a) * Math.sin(a * 2.4) };
      const [t] = wykonaj(trasy(city, p, tests));
      prob++;
      if (!t.length) continue;
      trasa = { ...t[0], poses: t[0].poses.slice() };
      const w = zaprzeg(trasa, 0, 0);
      let droga = 0, stoi = 0;
      for (let i = 0; i < 60 * 60 * 6 && stoi < 60 && droga < 3000; i++) {
        if (!trasa.end && trasa.poses.length - w.s < 260) {
          const [ok, ms] = wykonaj(przedluz(city, trasa, tests, w.s + 90));
          najdluzszy = Math.max(najdluzszy, ms);
          if (!ok) trasa.end = true;
        }
        const done = Math.floor(w.s) - 60;
        if (done > 240) { trasa.poses.splice(0, done); w.s -= done; }
        const { x, y, yaw, step } = w, [k0] = w.wheels;
        jedz(w, 1 / 60, []);
        const d = Math.hypot(w.x - x, w.y - y);
        assert.ok(d < 0.6, `wagon jumped ${d}`);
        assert.ok(katy(yaw, w.yaw) < 0.06, `wagon spun ${katy(yaw, w.yaw)}`);
        assert.ok(w.step - step > -1e-6 && w.step - step < 1.2, `gait jumped ${w.step - step}`);
        assert.ok(Math.abs(w.wheels[0] - k0) < 1.5, 'wheel jumped');
        droga += d; stoi = d ? 0 : stoi + 1;
      }
      dystanse.push(Math.round(droga / M));
    }
    console.log(`${dystanse.length ? 'PASS' : 'BRAK TRAS'} ${nazwa} wozy (m, próba do ${Math.round(3000 / M)}): ${dystanse.join(', ')}; prób ${prob}; najdłuższa porcja szukania dalszej drogi ${najdluzszy.toFixed(1)} ms`);
  }
} finally { await vite.close(); }
