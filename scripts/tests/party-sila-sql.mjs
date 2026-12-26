// Siła wspólnego podziemia, EXP i próg łupu na lokalnej bazie (PGlite), nigdy na prawdziwej:
// PGLITE_MODULE=…/node_modules/@electric-sql/pglite node scripts/tests/party-sila-sql.mjs
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { setupHealing } from '../near/healing-db.mjs';
import { sql } from './party-serwer.mjs';
const vite = await createServer({ configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const { db, query, ids, tokens, seats, room } = await setupHealing(['Miecz', 'Mag', 'Luk', 'Medyk']);
const P = 'party_d02_private', SITE = 'ulica:sila', id = () => crypto.randomUUID();
const kod = async () => (await query("select md5(prosrc) m from pg_proc where proname='party_combat_d04'"))[0].m;
const blisko = (a, b, co) => assert(Math.abs(a - b) < .01, `${co}: ${a} zamiast ${b}`);
try {
  const load = (p) => vite.ssrLoadModule('/src/' + p + '.ts');
  const { mapaLochu } = await load('loch/mapa'), { planPoziomu } = await load('party/jama'), { planGrupy } = await load('balans/grupy/index');
  const { wKomnatach } = await load('balans/kanaly'), { xpShare } = await load('party/combatRewards'), { PRZEDMIOTY } = await load('content/przedmioty');
  await db.exec(`create schema if not exists exp1129;
    create function exp1129.zablokuj_token(t text) returns public.players language sql as $$select p.* from public._player_by_token(t) p$$;
    create function public.save_game_v2(t text,s jsonb,x text) returns boolean language sql as $$select true$$;`);
  await db.exec(sql('party_rewards_d06'));
  { // Podział EXP w odbiorze nagrody: te same dwie zamiany co w shared_exp_147.sql.
    let f = (await query("select pg_get_functiondef('public.party_rewards_d06(text,text,uuid,jsonb)'::regprocedure) d"))[0].d;
    f = f.replace('select c.death_id,c.enemy_key,c.created_at', 'select c.death_id,c.enemy_key,c.created_at,c.xp_weights')
      .replace("'at',q.created_at)", "'at',q.created_at,'split',party_d02_private.allocation147(case when p_realm='prod' then q.xp_weights end,actor,q.death_id))");
    await db.exec(f);
    assert.equal((await query("select md5(prosrc) m from pg_proc where proname='party_rewards_d06'"))[0].m, '19c28bfeaef95f1a9e13a48fee5d853e', 'odbiór nagrody jak na żywej bazie');
  }
  await db.exec(sql('party_podziemia_155')); await db.exec(sql('leczenie_podziemia_155'));
  // Ta sama treść funkcji co na żywej bazie 25.12.2026 (odczyt md5). Inaczej próba niczego nie dowodzi.
  const tick = async () => (await query("select md5(prosrc) m from pg_proc where proname='combat_tick'"))[0].m;
  const przed = await kod(), tick0 = await tick(); assert.equal(tick0, '4d9a380f828c36f4d9506efda000c032', 'combat_tick inny niż żywy'); assert.equal(przed, '95cb5873e5fc6ca1644cfddd6f178a54', 'lokalna funkcja inna niż żywa');
  if(process.env.UPDATE) await (await import('./update-wspolny.mjs')).wgrajCalosc(db);
  else {
    await db.exec(sql('party_sila_156'));
    const po = await kod(); assert.notEqual(po, przed);
    await assert.rejects(db.exec(sql('party_sila_156'))); await db.exec('rollback'); assert.equal(await kod(), po, 'drugie uruchomienie nic nie zmienia');
    await db.exec(sql('party_sila_156_cofnij')); assert.deepEqual([await kod(), await tick()], [przed, tick0], 'wycofanie odtwarza funkcje'); await db.exec(sql('party_sila_156'));
  }
  assert.equal((await query(`select bool_or(has_function_privilege('anon',p.oid,'execute')) a from pg_proc p where proname like 'crew_%'`))[0].a, false);
  const R = (await query(`select data from ${P}.combat_rule where name='DRUZYNA'`))[0].data;
  assert.deepEqual(R.pancerz, Object.fromEntries(PRZEDMIOTY.filter((p) => p.moc && (['zbroja', 'helm', 'buty'].includes(p.miejsce) || (p.miejsce === 'dystans' && !p.rodzaj))).map((p) => [p.id, p.moc])), 'pancerz jak w grze');
  assert.deepEqual([...R.leczenie].sort(), PRZEDMIOTY.filter((p) => p.pomoc).map((p) => p.id).sort(), 'lista broni leczących jak w grze');

  const bron = ['rycerski', 'kostur_krysztalowy', 'dlugi_luk', 'kostur_jutrzenki'];
  const poziomy = async (exp) => { for (const [i, x] of exp.entries()) await query('update players set exp=$2,save=$3 where id=$1', ids[i], x, { magic: true, equip: { bron: bron[i] }, skills: { miecz: 114020, magia: 114020, luk: 114020 } }); };
  await poziomy(['14400', '14400', '14400', '14400']);
  const cmd = async (i, c) => (await query("select public.party_combat_d04($1,'prod',$2) r", tokens[i], { partyId: room, groupKey: SITE, ...c }))[0].r;
  const pose = (i, p) => query(`update ${P}.members set pose=$2,moved=now() where player=$1`, ids[i], p && { lift: 0, walking: false, angle: 0, level: 0, lat: 51.25, lon: 22.56, ...p });
  let start, dol;
  // Stawia czysty poziom pod ziemią. Trafienia wpisuje wprost, żeby udziały były znane co do punktu.
  const poziom = async (fala, kto) => {
    await db.exec(`delete from ${P}.combat_site; delete from ${P}.combat_credit; delete from ${P}.combat_hit; delete from ${P}.combat_clock`);
    await query(`insert into ${P}.combat_site(room,site,center_pt,family,wave,rank,next_at,tick) values($1,$2,'{"lat":51.25,"lon":22.56}','bandyta',2,2,0,0)`, room, SITE);
    if (fala > 3) await db.exec(`update ${P}.combat_site set wave=${fala - 1},rank=${fala - 1},crew=4,cave='{"map":"x"}'`);
    const city = mapaLochu(`loch:tunel:jaskinia:77:51.25000:22.56000:p${fala}`), plan = planGrupy({ ziarno: 'x', gatunek: 'bandyta', fala });
    const pkt = wKomnatach(city.loch, plan, plan.czlonkowie).map((p) => p.punkt), T = city.loch.T;
    start = city.toLatLon((city.loch.start.x + .5) * T, (city.loch.start.y + .5) * T); dol = { ...start, level: -fala, cave: SITE };
    for (const i of ids.keys()) await pose(i, kto.includes(i) ? dol : null);
    const s = await cmd(kto[0], { op: 'start', wave: fala, ...start, cave: planPoziomu(city), enemies: plan.czlonkowie.map((c, i) => ({ kind: c.kind, slot: fala + '/' + i, ...city.toLatLon(pkt[i].x, pkt[i].y) })) });
    assert.equal(s.wave, fala, JSON.stringify(s).slice(0, 200)); return s;
  };
  const suma = (s) => s.enemies.reduce((a, e) => a + e.maxHp, 0);
  const baza = async () => +(await query(`select sum(2*(t.data->f.wave::text->>'hp')::numeric*(r.data->f.role_name->>'hp')::numeric) n from ${P}.combat_foe f, ${P}.combat_rule t, ${P}.combat_rule r where t.name='RANGI' and r.name='ROLE'`))[0].n;

  // 1. Życie rośnie z każdą osobą, także rannym, i nie spada po odejściu.
  let s = await poziom(3, [0]); assert.equal(s.cave.crew, 1); blisko(suma(s), await baza(), 'jedna osoba = solo');
  const ranny = s.enemies[0].lifeId, trup = s.enemies[1].lifeId;
  await query(`update ${P}.combat_foe set hp=maximum/4 where life=$1`, ranny);
  await query(`update ${P}.combat_foe set hp=0,death=gen_random_uuid(),mode='dead' where life=$1`, trup);
  const trupHp = s.enemies[1].maxHp, zywi = suma(s) - trupHp;
  for (const n of [2, 3, 4]) {
    await pose(n - 1, dol); const v = s.version; s = await cmd(0, { op: 'read' });
    assert.equal(s.cave.crew, n); assert(s.version > v);
    blisko((suma(s) - trupHp) / zywi, R.hp[n - 1], n + ' osoby');
    const e = s.enemies.find((x) => x.lifeId === ranny); blisko(e.hp / e.maxHp, .25, 'procent życia rannego');
    assert.equal(s.enemies.find((x) => x.lifeId === trup).maxHp, trupHp, 'pokonany bez zmian');
  }
  const pelne = suma(s); await pose(2, null); await pose(3, { level: 0 }); s = await cmd(1, { op: 'read' });
  assert.equal(s.cave.crew, 4); blisko(suma(s), pelne, 'odejście niczego nie obniża');
  // Kto zagląda z ulicy, nie wzmacnia wrogów, a następny poziom liczy od nowa.
  s = await poziom(3, [0]); await pose(1, { level: 0 }); await cmd(1, { op: 'read' }); s = await cmd(0, { op: 'read' }); assert.equal(s.cave.crew, 1);
  s = await poziom(4, [0, 1]); assert.equal(s.cave.crew, 2); blisko(suma(s), R.hp[1] * await baza(), 'nowy poziom od nowa');
  console.log('PASS życie: solo', (await baza()).toFixed(0), 'HP, dołączanie, odejście, nowy poziom');

  // 2. EXP: ostatni cios przez prawdziwy RPC, odbiór przez party_rewards_d06 i dzisiejszy kod gry.
  const POOL = 1000;
  const zabij = async (fala, kto, wklad) => {
    let z = await poziom(fala, kto); z = await cmd(kto[0], { op: 'read' });
    const e = z.enemies[0], razem = wklad.reduce((a, b) => a + b, 0);
    for (const [k, w] of wklad.entries()) if (w) await query(`insert into ${P}.combat_hit(realm,life,player,action,amount,ms,hit_type) values('prod',$1,$2,$3,$4,0,'normal')`, e.lifeId, ids[k], id(), w - (k === kto[0] ? .001 : 0));
    await query(`update ${P}.combat_foe set hp=.001 where life=$1`, e.lifeId);
    for (const k of kto) await pose(k, { ...dol, lat: e.lat, lon: e.lon });
    const r = await cmd(kto[0], { op: 'hit', lifeId: e.lifeId, actionId: id(), at: (await cmd(kto[0], { op: 'read' })).now });
    assert.equal(r.error, undefined, JSON.stringify(r).slice(0, 200)); assert(razem > 0);
    const wynik = [];
    for (const k of kto) {
      const f = (await cmd(k, { op: 'read' })).enemies.find((x) => x.lifeId === e.lifeId);
      const [q] = f.eligible ? (await query("select public.party_rewards_d06($1,'prod',$2) r", tokens[k], f.deathId))[0].r : [];
      const exp = q ? xpShare(q.split)(POOL) : 0;
      if (q) assert.equal(+(await query(`select ${P}.part147($1,$2) n`, POOL, q.split))[0].n, exp, 'serwer liczy tyle samo co gra');
      wynik.push({ exp, loot: f.loot });
    }
    return wynik;
  };
  const exp = async (...a) => (await zabij(...a)).map((x) => x.exp);
  assert.deepEqual(await exp(3, [0], [10]), [1000], 'solo bez zmian');
  assert.deepEqual(await exp(3, [0, 1], [10, 10]), [715, 715], 'dwie role');
  assert.deepEqual(await exp(3, [0, 1, 2], [10, 10, 10]), [660, 660, 660], 'trzy role');
  assert.deepEqual(await exp(5, [0, 1, 2, 3], [10, 10, 10, 10]), [650, 650, 650, 650], 'cztery role');
  assert.deepEqual(await exp(3, [0, 1], [20, 0]), [1000, 0], 'kto stoi z boku, nic nie dostaje i nic nie dodaje');
  assert.deepEqual(await exp(3, [0, 1], [18, 2]), [1000, 143], 'nierówny udział, najwyżej tyle co solo');
  bron[1] = 'rycerski'; await poziomy(['14400', '14400', '14400', '14400']);
  assert.deepEqual(await exp(3, [0, 1], [10, 10]), [650, 650], 'ta sama rola bez premii');
  bron[1] = 'kostur_krysztalowy'; await poziomy(['14400', '2400', '14400', '14400']); // poziomy 10 i 6
  assert.deepEqual(await exp(3, [0, 1], [10, 10]), [650, 650], 'za duża różnica poziomów');
  await poziomy(['14400', '3900', '14400', '14400']); // 10 i 7
  assert.deepEqual(await exp(3, [0, 1], [10, 10]), [715, 715], '2/3 poziomu wystarcza');
  console.log('PASS EXP: role, poziomy, limit solo, zgodność z obecną grą i zapisem');

  // 3. Łowcy gonią najsłabszego, a cios towarzysza z bliska ich odciąga.
  {
    await poziomy(['14400', '14400', '14400', '14400']);
    for (const [i, eq] of [[0, { bron: 'rycerski', dystans: 'tarcza_okuta', zbroja: 'kolczuga', helm: 'zelazny_helm', buty: 'zelazne_buty' }], [1, { bron: 'kostur_krysztalowy', zbroja: 'plaszcz_iskier' }]])
      await query('update players set save=jsonb_set(save,$2,$3) where id=$1', ids[i], '{equip}', eq);
    const z = await poziom(4, [0, 1]);
    const lista = z.enemies.filter((e) => e.hunter);
    assert(lista.length >= 1 && lista.length <= R.ilu[3] && lista.every((e) => R.lowcy.includes(e.role)), JSON.stringify(z.enemies.map((e) => [e.role, e.hunter])));
    const [prey] = await query(`select prey from ${P}.combat_site`); assert.equal(+prey.prey, +seats[1], 'najsłabszy to mag');
    const w = lista[0], zwykly = z.enemies.find((e) => !e.hunter && !['kusznik', 'miotacz'].includes(e.role));
    // Tank stoi tuż obok obu, mag 5 m dalej.
    const obok = (e, m) => ({ ...dol, lat: e.lat, lon: e.lon + m / 69000 });
    const stan = async (e) => (await cmd(0, { op: 'read' })).enemies.find((x) => x.lifeId === e.lifeId);
    const tik = async (e) => { await query(`update ${P}.combat_foe set mode='chase',target=null,ready=0,pos=$2 where life=$1`, e.lifeId, { lat: e.lat, lon: e.lon }); await query(`update ${P}.combat_site set tick=0`); return (await stan(e)).target; };
    for (const e of [w, zwykly]) {
      await pose(0, obok(e, 1)); await pose(1, obok(e, 5));
      assert.equal(await tik(e), +seats[e === w ? 1 : 0], e === w ? 'łowca idzie po maga' : 'zwykły wróg bije najbliższego');
    }
    await pose(0, obok(w, 1)); await pose(1, obok(w, 5));
    const teraz = +(await cmd(0, { op: 'read' })).now;
    await query(`insert into ${P}.combat_hit(realm,life,player,action,amount,ms,hit_type) values('prod',$1,$2,$3,1,$4,'normal')`, w.lifeId, ids[0], id(), teraz);
    assert.equal(await tik(w), +seats[0], 'cios z bliska odciąga łowcę');
    await query(`update ${P}.combat_hit set ms=ms-3000`); assert.equal(await tik(w), +seats[1], 'po chwili wraca do maga');
    await pose(1, null); await query(`update ${P}.combat_site set prey_at=0`); assert.equal(await tik(w), +seats[0], 'sam na sam: zwykły cel');
    await poziomy(['14400', '14400', '14400', '14400']);
    console.log('PASS łowcy: mag, odciąganie, sam na sam');
  }

  // 4. Próg łupu.
  assert.deepEqual((await zabij(3, [0, 1], [90, 10])).map((x) => x.loot), [true, true]);
  assert.deepEqual((await zabij(3, [0, 1], [91, 9])).map((x) => x.loot), [true, false]);
  assert.deepEqual((await zabij(3, [0, 1], [91, 0])).map((x) => x.loot), [true, null]);
  // Sam leczący: udział z aid_score, bez jednego ciosu.
  { let z = await poziom(3, [0, 3]); z = await cmd(0, { op: 'read' }); const e = z.enemies[0];
    await query(`insert into ${P}.aid_score values($1,$2,$3,$4,1,6,0.5)`, room, e.lifeId, ids[3], ids[0]);
    await query(`insert into ${P}.combat_hit(realm,life,player,action,amount,ms,hit_type) values('prod',$1,$2,$3,50,0,'normal')`, e.lifeId, ids[0], id());
    await query(`update ${P}.combat_foe set hp=.001 where life=$1`, e.lifeId); for (const k of [0, 3]) await pose(k, { ...dol, lat: e.lat, lon: e.lon });
    await cmd(0, { op: 'hit', lifeId: e.lifeId, actionId: id(), at: (await cmd(0, { op: 'read' })).now });
    const f = (await cmd(3, { op: 'read' })).enemies.find((x) => x.lifeId === e.lifeId); assert.equal(f.loot, true, 'leczący ma łup');
    const [q] = (await query("select public.party_rewards_d06($1,'prod',$2) r", tokens[3], f.deathId))[0].r; assert.equal(xpShare(q.split)(POOL), 286, 'H=0,5 → 20% × 1,3 × 1,1'); }
  // Ulica: życie i EXP jak dotąd, sam próg łupu.
  await db.exec(`delete from ${P}.combat_site; delete from ${P}.combat_credit; delete from ${P}.combat_clock`);
  for (const i of ids.keys()) await pose(i, {});
  s = await cmd(0, { op: 'start', wave: 1, lat: 51.25, lon: 22.56, enemies: [{ kind: 'bandyta', slot: '1/0', lat: 51.25, lon: 22.56 }] });
  assert.equal(s.enemies[0].maxHp, 40); assert.equal(s.cave, undefined);
  await query(`insert into ${P}.combat_hit(realm,life,player,action,amount,ms,hit_type) values('prod',$1,$2,$3,9.999,0,'normal'),('prod',$1,$4,$5,30,0,'normal')`, s.enemies[0].lifeId, ids[0], id(), ids[1], id());
  await query(`update ${P}.combat_foe set hp=.001`); s = await cmd(0, { op: 'hit', lifeId: s.enemies[0].lifeId, actionId: id(), at: (await cmd(0, { op: 'read' })).now });
  const [u] = (await query("select public.party_rewards_d06($1,'prod',$2) r", tokens[0], s.enemies[0].deathId))[0].r; assert.equal(xpShare(u.split)(POOL), 250, 'ulica: zwykły podział');
  console.log('PASS próg łupu, leczący, ulica bez zmian');
} finally { await vite.close(); await db.close(); }
