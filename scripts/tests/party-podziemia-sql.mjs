// Wspólne podziemie drużyny na lokalnej bazie (PGlite), nigdy na prawdziwej:
// PGLITE_MODULE=/sciezka/node_modules/@electric-sql/pglite node scripts/tests/party-podziemia-sql.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import { serwerDruzyny, sql } from './party-serwer.mjs';
const { PGlite } = createRequire(import.meta.url)(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const vite = await createServer({ configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const db = new PGlite(), q = async (s, p) => (await db.query(s, p)).rows;
try {
  const load = (p) => vite.ssrLoadModule('/src/' + p + '.ts');
  const { getMapa, planPoziomu } = { getMapa: (await load('loch/mapa')).mapaLochu, planPoziomu: (await load('party/jama')).planPoziomu };
  const { planGrupy } = await load('balans/grupy/index'), { wKomnatach } = await load('balans/kanaly');
  await db.exec(`create role anon; create role authenticated; create role service_role; create schema exp1129;
    create table public.players(id uuid primary key default gen_random_uuid(),name text,token text,save jsonb,exp bigint default 0);
    create function public._player_by_token(p_token text) returns public.players language sql as $$select p.* from public.players p where token=p_token$$;
    create function exp1129.zablokuj_token(t text) returns public.players language sql as $$select p.* from public.players p where token=t$$;
    create function public.save_game_v2(t text,s jsonb,x text) returns boolean language sql as $$select true$$;`);
  await serwerDruzyny(db);
  await db.exec(sql('party_podziemia_155'));
  await assert.rejects(db.exec(sql('party_podziemia_155')), /Inna wersja/); await db.exec('rollback');
  await db.exec(sql('party_sila_156'));
  assert.equal((await q(`select bool_or(has_function_privilege('anon',p.oid,'execute')) a from pg_proc p where proname in ('in_place','good_cave','cave_free','cave_line','cave_step','boss_life')`))[0].a, false);

  const tu = { lat: 51.25, lon: 22.56 }, hero = { level: 1, outfit: {} };
  const d02 = async (t, cmd) => (await q("select public.party_d02($1,'test',$2,$3) r", [t, cmd, hero]))[0].r;
  const cmd = async (t, c) => (await q("select public.party_combat_d04($1,'test',$2) r", [t, c]))[0].r;
  const poza = async (t, p) => {
    await q("update party_d02_private.members set moved=now()-interval '2 seconds' where player=(select id from players where token=$1)", [t]);
    const r = await d02(t, { op: 'sync', pose: p && { lift: 0, walking: false, angle: 0, level: 0, ...tu, ...p } });
    await db.exec('update party_d02_private.members set moved=now()'); return r;
  };
  const minelo = (s) => db.exec(`update party_d02_private.combat_site set next_at=next_at-${s * 1000},tick=tick-${s * 1000}; update party_d02_private.combat_clock set ready=0,opened=0; update party_d02_private.combat_foe set ready=ready-${s * 1000} where mode<>'idle'`);
  const T = ['ada', 'bob', 'cyd'];
  for (const t of T) await q('insert into players(name,token,save,exp) values($1,$1,$2,242400)', [t, { equip: { bron: 'rycerski' }, skills: { miecz: 114020 } }]);
  let nr = 0;
  for (const [gatunek, typ, rodzaj] of [['glut', 'kanal', 'podziemia'], ['wilk', 'jama', 'jaskinia'], ['kopacz', 'tunel', 'jaskinia']]) {
    const room = (await d02('ada', { op: 'create', goal: 'walk' })).party, z = { partyId: room.id, groupKey: 'ulica:t' + ++nr };
    await d02('bob', { op: 'join', code: room.invite.code });
    const dobij = async (t, s, skad) => { // t podchodzi do każdego żywego i bije
      for (const e of s.enemies) for (let i = 0; i < 600; i++) {
        const w = (await cmd(t, { ...z, op: 'read' })).enemies.find((f) => f.lifeId === e.lifeId); if (!w || w.hp === 0) break;
        await poza(t, { ...skad, lat: w.lat, lon: w.lon }); await minelo(1);
        const now = (await cmd(t, { ...z, op: 'read' })).now;
        await cmd(t, { ...z, op: 'hit', lifeId: e.lifeId, actionId: crypto.randomUUID(), at: now });
      }
      return cmd(t, { ...z, op: 'read' });
    };
    for (const t of ['ada', 'bob']) await poza(t, {});
    await minelo(1);
    let s = await cmd('ada', { ...z, op: 'start', wave: 1, ...tu, enemies: [{ ...tu, kind: gatunek, slot: '1/0' }] });
    assert.equal(s.enemies.length, 1, JSON.stringify(s)); assert.equal(s.cave, undefined);
    await dobij('ada', s, {}); await poza('ada', {}); await minelo(6);
    s = await cmd('ada', { ...z, op: 'start', wave: 2, ...tu, grate: true, enemies: [0, 1, 2, 3].map((i) => ({ ...tu, kind: gatunek, slot: '2/' + i })) });
    assert.equal(s.wave, 2, JSON.stringify(s)); s = await dobij('ada', s, {}); assert(s.nextAt && !s.closed);
    // Schodząc, ada przez chwilę nie ma pozycji. Bob z drugiego końca miasta nie może wtedy zamknąć wydarzenia.
    await poza('ada', null); await poza('bob', { lat: 51.27 });
    assert.equal((await cmd('bob', { ...z, op: 'reset' })).error, 'denied');
    for (let fala = 3; fala <= 5; fala++) {
      const city = getMapa(`loch:${typ}:${rodzaj}:${1234 + nr}:51.25000:22.56000:p${fala}`), plan = planGrupy({ ziarno: 'x', gatunek, fala });
      const pkt = wKomnatach(city.loch, plan, plan.czlonkowie).map((p) => p.punkt), start = city.toLatLon((city.loch.start.x + .5) * city.loch.T, (city.loch.start.y + .5) * city.loch.T);
      const dol = { ...start, level: -fala, cave: z.groupKey }, cave = planPoziomu(city);
      const wrogowie = plan.czlonkowie.map((c, i) => ({ kind: c.kind, slot: fala + '/' + i, ...city.toLatLon(pkt[i].x, pkt[i].y) }));
      const zacznij = { ...z, op: 'start', wave: fala, ...start, cave, enemies: wrogowie };
      assert(JSON.stringify(zacznij).length < 3600, 'rozkaz za długi: ' + JSON.stringify(zacznij).length);
      await poza('ada', dol);
      const przed = await cmd('ada', { ...z, op: 'read' }); assert.equal(przed.wave, fala - 1); assert(przed.nextAt); assert(przed.enemies.every((e) => e.hp === 0));
      await minelo(6);
      assert.equal((await cmd('ada', { ...zacznij, cave: { ...cave, bits: cave.bits.replace(/./g, '0') } })).error, 'invalid', 'wrogowie nie w skale');
      s = await cmd('ada', zacznij); assert.equal(s.wave, fala, JSON.stringify(s).slice(0, 300)); assert.equal(s.enemies.length, plan.czlonkowie.length);
      for (const [i, e] of s.enemies.entries()) assert(Math.abs(e.lat - wrogowie[i].lat) < 1e-9, 'wrogowie w swoich komnatach');
      // Ulica (także stara gra): pokonana fala II, bez wrogów spod ziemi. Nikt nie zawoła fali na ulicę.
      await poza('bob', {});
      const ul = await cmd('bob', { ...z, op: 'read' });
      assert.equal(ul.wave, 2); assert(ul.enemies.every((e) => e.hp === 0)); assert(ul.nextAt && !ul.closed); assert.deepEqual(ul.cave, { crew: 1, map: city.id, level: fala }, 'bob na ulicy nie wzmacnia wrogów');
      assert.equal((await cmd('bob', { ...z, op: 'start', wave: fala + 1 > 5 ? 5 : fala + 1, ...tu, grate: true, enemies: wrogowie.map((w) => ({ ...w, ...tu })) })).error, 'wave');
      assert.equal((await cmd('bob', { ...z, op: 'hit', lifeId: s.enemies[0].lifeId, actionId: crypto.randomUUID(), at: ul.now })).error, 'late', 'z ulicy nikogo nie trafi');
      // Dołącza bob: ci sami wrogowie. Fałszywy klucz podziemia nie wpuszcza.
      await poza('bob', { ...dol, cave: 'ulica:inne' }); assert.equal((await cmd('bob', { ...z, op: 'read' })).error, 'denied');
      await poza('bob', dol); const b = await cmd('bob', { ...z, op: 'read' });
      assert.deepEqual(b.enemies.map((e) => e.lifeId), s.enemies.map((e) => e.lifeId));
      // Wrogowie idą za bohaterem i nigdy nie wchodzą w skałę. Przez skałę nie widzą i nie biją.
      const podloga = (p) => { const m = city.fromLatLon(p.lat, p.lon); return city.loch.siatka[Math.floor(m.y / 8) * city.loch.w + Math.floor(m.x / 8)] === 1; };
      // Ile kratek skały leży na prostej drodze. Muśnięcie narożnika (serwer sprawdza co ćwierć kratki) nie jest strzałem przez ścianę.
      const skala = (a, c) => { let k = 0; const p = city.fromLatLon(a.lat, a.lon), o = city.fromLatLon(c.lat, c.lon), d = Math.hypot(p.x - o.x, p.y - o.y) / 8; for (let i = 0; i <= 200; i++) if (!podloga({ lat: a.lat + (c.lat - a.lat) * i / 200, lon: a.lon + (c.lon - a.lon) * i / 200 })) k++; return k * d / 200; };
      const ciosy = new Map(); let ruszyli = 0, ms = 0, n = 0;
      for (const cel of s.enemies.slice(0, 3)) {
        const m = city.fromLatLon(cel.lat, cel.lon);
        for (const [dx, dy] of [[5, 0], [0, 5], [-5, 0], [0, -5], [4, 4]]) {
          const g = city.toLatLon(m.x + dx * 8, m.y + dy * 8); if (!podloga(g)) continue;
          await poza('ada', { ...dol, ...g }); await new Promise((ok) => setTimeout(ok, 3)); const odTad = Date.now(); // wcześniejsze ciosy padły w poprzednim miejscu
          for (let i = 0; i < 8; i++) {
            await minelo(1); const t0 = performance.now(); const r = await cmd('ada', { ...z, op: 'read' }); ms += performance.now() - t0; n++;
            for (const e of r.enemies) {
              assert(podloga(e), 'wróg w skale');
              if (e.lat !== s.enemies.find((x) => x.lifeId === e.lifeId).lat) ruszyli++;
              if (e.strike && e.strike.seq !== ciosy.get(e.lifeId)) { ciosy.set(e.lifeId, e.strike.seq); if (e.strike.at >= odTad && e.strike.seat === r.driver) assert(skala(e, g) < .4, 'cios przez skałę: ' + skala(e, g).toFixed(2) + ' kratki'); }
            }
          }
        }
      }
      assert(ruszyli > 0, 'nikt się nie ruszył'); assert(ciosy.size > 0, 'nikt nie uderzył');
      // Kto został piętro wyżej, widzi czysty poziom i może iść dalej.
      s = await dobij('ada', await cmd('ada', { ...z, op: 'read' }), dol);
      assert(s.enemies.every((e) => e.hp === 0 && e.eligible)); assert.equal(s.closed, fala === 5); assert.equal(!!s.nextAt, fala < 5);
      assert((await cmd('bob', { ...z, op: 'read' })).enemies.every((e) => !e.eligible), 'bez udziału nie ma nagrody');
      console.log('PASS', gatunek, 'poziom', fala, 'odczyt', (ms / n).toFixed(1), 'ms');
    }
    await poza('ada', {}); const po = await cmd('ada', { ...z, op: 'read' }); assert(po.closed); assert.equal(po.wave, 2);
    for (const t of ['ada', 'bob']) await d02(t, { op: 'leave' });
  }
  // Wszyscy wyszli i odeszli: wydarzenie się zamyka.
  const room = (await d02('cyd', { op: 'create', goal: 'walk' })).party, z = { partyId: room.id, groupKey: 'ulica:koniec' };
  await poza('cyd', {}); await minelo(1); await cmd('cyd', { ...z, op: 'start', wave: 1, ...tu, enemies: [{ ...tu, kind: 'glut', slot: '1/0' }] });
  await db.exec(`update party_d02_private.combat_site set wave=3,cave='{"map":"x"}' where site='ulica:koniec'`);
  await poza('cyd', { lat: 51.27 }); await cmd('cyd', { ...z, op: 'reset' });
  assert.equal((await q("select closed from party_d02_private.combat_site where site='ulica:koniec'"))[0].closed, true);
  console.log('PASS wspólne podziemie: serwer');
} finally { await vite.close(); await db.close(); }
