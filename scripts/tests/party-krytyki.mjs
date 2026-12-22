// Party criticals, crushing blows and bosses' life on a disposable local database (PGlite); never the real server.
// PGLITE_MODULE=/path/to/node_modules/@electric-sql/pglite node scripts/tests/party-krytyki.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { PGlite } = createRequire(import.meta.url)(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const db = new PGlite(), sql = (n) => readFileSync(new URL(`../../docs/sql/${n}.sql`, import.meta.url), 'utf8');
const q = async (s, p) => (await db.query(s, p)).rows;
await db.exec(`create role anon; create role authenticated; create role service_role;
  create table public.players(id uuid primary key default gen_random_uuid(),name text,token text,save jsonb,exp bigint default 0);
  create function public._player_by_token(p_token text) returns public.players language sql as $$select p.* from public.players p where token=p_token$$;`);
await db.exec(sql('party_d02')); await db.exec(sql('party_combat_d04')); await db.exec(sql('party_spacing_d07'));
await db.exec('alter table party_d02_private.combat_credit add column xp_weights jsonb');
await db.exec(`update party_d02_private.combat_rule set data=jsonb_set(data,'{glut,warta}','{"hp":{"3":94,"4":116,"5":150},"dobosz":{"3":0,"4":1,"5":1}}') where name='RODZINY'`);
await db.exec(sql('party_combat_przed_153')); await db.exec(sql('party_krytyki_153'));
await assert.rejects(db.exec(sql('party_krytyki_153')), /Unexpected party combat version/); await db.exec('rollback');
const uprawnienia = await q(`select p.proname, has_function_privilege('anon',p.oid,'execute') a from pg_proc p where proname in ('boss_life','combat_special','party_combat_d04') order by 1`);
assert.deepEqual(uprawnienia.map((r) => r.a), [false, false, true]);
assert.equal((await q(`select has_table_privilege('anon','party_d02_private.combat_gear','select') a`))[0].a, false);

const tu = { lat: 51.25, lon: 22.56 }; let nr = 0;
const XP = { 1: 0, 10: 14400, 20: 242400 }, PKT = { 1: 0, 10: 7489, 20: 114020 };
const gracz = async (poziom, equip) => {
  const token = 'g' + ++nr;
  await q('insert into public.players(name,token,save,exp) values($1,$1,$2,$3)', [token, { equip, skills: { miecz: PKT[poziom], luk: PKT[poziom], magia: PKT[poziom] } }, XP[poziom]]);
  return token;
};
const party = async (t, cmd) => (await q("select public.party_d02($1,'test',$2,$3) r", [t, cmd, { level: 1, outfit: {} }]))[0].r;
const wolaj = async (t, cmd) => (await q("select public.party_combat_d04($1,'test',$2) r", [t, cmd]))[0].r;
const stan = async (t) => { await db.exec("update party_d02_private.members set moved=now()-interval '2 seconds'"); await party(t, { op: 'sync', pose: { ...tu, level: 0, lift: 0, walking: false, angle: 0 } }); await db.exec('update party_d02_private.members set moved=now()'); };
const start = async (t, kind) => {
  const r = await party(t, { op: 'create', goal: 'walk' }); await stan(t); await db.exec('update party_d02_private.combat_clock set opened=0,ready=0');
  const zasieg = { partyId: r.party.id, groupKey: 'ulica:t' + ++nr };
  const s = await wolaj(t, { ...zasieg, op: 'start', wave: 1, ...tu, enemies: [{ ...tu, kind, slot: '1/0' }] }); assert.ok(s.enemies, JSON.stringify(s));
  return { zasieg, wrog: s.enemies[0], t };
};
// Bosses: life by the strongest member nearby; others unchanged.
const zycie = async (poziom, kind) => (await start(await gracz(poziom, {}), kind)).wrog.hp;
assert.equal(await zycie(1, 'koziol'), 576); assert.equal(await zycie(20, 'koziol'), 1200);
assert.equal(await zycie(1, 'bandyta'), 40); assert.equal(await zycie(20, 'bandyta'), 40); assert.equal(await zycie(20, 'tkaczka'), 100);

// Rolls of the special itself, many at once.
const losy = async (poziom, equip, kind, hit = 10, n = 6000) => {
  const [r] = await q(`with foe as materialized (select jsonb_populate_record(null::party_d02_private.combat_foe,
      jsonb_build_object('kind',$3::text,'hp',1000,'wave',1,'slot','1/0','role_name','bazowa')) f)
    select count(*) filter (where s.special='crit')::float/count(*) crit, count(*) filter (where s.special='crush')::float/count(*) crush,
      max(s.dealt) maks, min(s.dealt) mini from foe, generate_series(1,$5::int) i,
      lateral party_d02_private.combat_special($1,$2,foe.f,$4::numeric+i*0) s`,
  [{ equip, skills: { miecz: PKT[poziom], luk: PKT[poziom] } }, String(XP[poziom]), kind, hit, n]);
  return { crit: Math.round(r.crit * 100), crush: Math.round(r.crush * 100), maks: +r.maks, mini: +r.mini };
};
const blisko = (a, b, co) => assert.ok(Math.abs(a - b) <= 3, `${co}: ${a} zamiast ${b}`);
const najlepszy = { bron: 'karabin_trybunal', dystans: 'kolczan_zloty', zbroja: 'kaftan_lowcy_jakosc4', helm: 'skorzany_helm_jakosc4', buty: 'skorzane_buty_jakosc4', talizman: 'kocie_oko' };
const wyniki = {
  start: await losy(1, { bron: 'luk' }, 'bandyta'), najlepszy: await losy(20, najlepszy, 'bandyta'), metal: await losy(20, { ...najlepszy, helm: 'zelazny_helm' }, 'bandyta'),
  mlot: await losy(20, { bron: 'mlot_dwureczny' }, 'bandyta'), mlotBoss: await losy(20, { bron: 'mlot_dwureczny' }, 'koziol'), mlotElita: await losy(20, { bron: 'topor_dwureczny' }, 'tkaczka'),
  zaSlaby: await losy(1, { bron: 'mlot_dwureczny' }, 'bandyta', 10, 500), miecz: await losy(20, { bron: 'rycerski' }, 'bandyta', 10, 500), pudlo: await losy(20, najlepszy, 'bandyta', 0, 500),
};
console.log(wyniki);
blisko(wyniki.start.crit, 5, 'start'); blisko(wyniki.najlepszy.crit, 67, 'najlepszy'); blisko(wyniki.metal.crit, 30, 'metal'); assert.equal(wyniki.najlepszy.maks, 25);
blisko(wyniki.mlot.crush, 10, 'młot'); assert.equal(wyniki.mlot.maks, 257.5); assert.equal(wyniki.mlotBoss.maks, 109); assert.equal(wyniki.mlotElita.maks, 109);
for (const k of ['zaSlaby', 'miecz', 'pudlo']) assert.equal(wyniki[k].crit + wyniki[k].crush, 0, k);

// A whole fight through the public function: special in the ack, the same after a repeated request, the foe dies once.
for (const [equip, kind, special] of [[najlepszy, 'wielki_herszt', 'crit'], [{ bron: 'mlot_dwureczny' }, 'wielki_herszt', 'crush']]) {
  const w = await start(await gracz(20, equip), kind); let hp = w.wrog.hp, widziane = 0, r;
  assert.equal(hp, 600);
  for (let i = 0; i < 200 && hp > 0; i++) {
    await stan(w.t); await db.exec('update party_d02_private.combat_clock set ready=0');
    const cmd = { ...w.zasieg, op: 'hit', lifeId: w.wrog.lifeId, actionId: crypto.randomUUID(), at: Date.now() };
    r = await wolaj(w.t, cmd); assert.ok(r.ack, JSON.stringify(r).slice(0, 300));
    const po = +r.enemies[0].hp; assert.ok(Math.abs(hp - r.ack.damage - po) < 1e-6);
    if (r.ack.special === 'crush') assert.ok(po > 0, 'a crushing blow never finishes');
    if (r.ack.special === special) widziane++; else assert.equal(r.ack.special, null);
    const znow = await wolaj(w.t, cmd); assert.deepEqual([znow.ack.duplicate, znow.ack.special, +znow.ack.damage], [true, r.ack.special, +r.ack.damage]);
    hp = po;
  }
  assert.ok(r.enemies[0].deathId); if (special === 'crit') assert.ok(widziane > 0);
  assert.equal((await q('select count(*)::int n from party_d02_private.combat_credit where death_id=$1', [r.enemies[0].deathId]))[0].n, 1);
  // Leaving after a won wave (reset) still works with the new column.
  await db.exec("update party_d02_private.members set moved=now()-interval '10 seconds'");
}
// A wounded later wave falls back one rank (the branch reading combat_kind next to the variable `tier`).
{
  const w = await start(await gracz(10, { bron: 'rycerski' }), 'bandyta');
  await db.exec(`update party_d02_private.combat_site set wave=2,rank=2 where site='${w.zasieg.groupKey}'; update party_d02_private.combat_foe set wave=2 where life='${w.wrog.lifeId}'`);
  await stan(w.t); await db.exec(`update party_d02_private.members set pose=pose||'{"lat":51.254}'`);
  const r = await wolaj(w.t, { ...w.zasieg, op: 'reset' }); assert.ok(!r.error && r.closed, JSON.stringify(r).slice(0, 300));
}
console.log('PASS'); await db.close();
