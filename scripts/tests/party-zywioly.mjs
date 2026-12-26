// Added elements of weapons in party fights (docs/sql/party_zywioly.sql) on a disposable local database; never the real server.
// PGLITE_MODULE=/path/to/node_modules/@electric-sql/pglite node scripts/tests/party-zywioly.mjs   (after dodatki-zywiolow.mjs)
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { PGlite } = createRequire(import.meta.url)(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const { PRZEDMIOTY } = await import(path.resolve('work/dodatki-modules/content/przedmioty.js'));
const { ODPORNOSCI } = await import(path.resolve('work/dodatki-modules/content/zywioly.js'));
const db = new PGlite(), sql = (n) => readFileSync(new URL(`../../docs/sql/${n}.sql`, import.meta.url), 'utf8');
const q = async (s, p) => (await db.query(s, p)).rows;
await db.exec(`create role anon; create role authenticated; create role service_role;
  create table public.players(id uuid primary key default gen_random_uuid(),name text,token text,save jsonb,exp bigint default 0);
  create function public._player_by_token(p_token text) returns public.players language sql as $$select p.* from public.players p where token=p_token$$;`);
await db.exec(sql('party_d02')); await db.exec(sql('party_combat_d04')); await db.exec(sql('party_spacing_d07'));
await db.exec('alter table party_d02_private.combat_credit add column xp_weights jsonb');
await db.exec(`update party_d02_private.combat_rule set data=jsonb_set(data,'{glut,warta}','{"hp":{"3":94,"4":116,"5":150},"dobosz":{"3":0,"4":1,"5":1}}') where name='RODZINY'`);
await db.exec(sql('party_combat_przed_153')); await db.exec(sql('party_krytyki_153'));
// combat_roll as it is on the server since 23 Dec 2026: the same replacements as chochliki_warta.sql and healing.sql make.
{
  const def = async () => (await q("select pg_get_functiondef('party_d02_private.combat_roll(jsonb,text,party_d02_private.combat_foe)'::regprocedure) d"))[0].d;
  const warta = sql('chochliki_warta'), old = /old:=\$o\$(element_id:=[\s\S]*?)\$o\$;/.exec(warta)[1], dopisek = /replace\(calc,old,old\|\|\$n\$([\s\S]*?)\$n\$\)/.exec(warta)[1];
  let body = await def();
  if (!body.includes('-- Chochlik frost')) { assert(body.includes(old)); body = body.replace(old, () => old + dopisek); }
  const leczenie = /replace\(body,'damage:=damage\+part\*',\s*\$code\$([\s\S]*?)\$code\$\)/.exec(sql('healing'))[1];
  body = body.replace('damage:=damage+part*', () => leczenie); assert(body.includes('ksiega_grimuar') && body.includes('-- Chochlik frost'));
  await db.exec(body);
}

const XP = { 1: 0, 20: 242400 }, PKT = { 1: 0, 20: 114020 };
const rzuty = async (bron, kind, { poziom = 20, dystans = null, resistance = null, wave = 1, n = 4000 } = {}) => {
  const [r] = await q(`with foe as materialized (select jsonb_populate_record(null::party_d02_private.combat_foe,
      jsonb_build_object('kind',$3::text,'hp',100000,'wave',$5::int,'slot','1/0','role_name','bazowa','resistance',$6::text)) f)
    select min(s.damage)::float mn, max(s.damage)::float mx, avg(s.damage)::float sr from foe, generate_series(1,$4::int) i,
      lateral party_d02_private.combat_roll($1::jsonb || jsonb_build_object('i',i),$2,foe.f) s`,
  [JSON.stringify({ equip: { bron, dystans }, skills: { miecz: PKT[poziom], luk: PKT[poziom], magia: PKT[poziom] } }), String(XP[poziom]), kind, n, wave, resistance]);
  return r;
};
const blisko = (a, b, co) => assert.ok(Math.abs(a - b) < 0.02, `${co}: ${a} zamiast ${b}`);
const zwyklyPrzed = await rzuty('rycerski', 'bandyta');
await db.exec(sql('party_zywioly'));
await assert.rejects(db.exec(sql('party_zywioly')), /already applied/); await db.exec('rollback');

// The server's rows are the game's.
const gra = Object.fromEntries(PRZEDMIOTY.filter((p) => p.miejsce === 'bron' && p.dodatki).map((p) => [p.id, p.dodatki]));
const baza = Object.fromEntries((await q("select weapon, extra from party_d02_private.combat_weapon where extra<>'{}'")).map((r) => [r.weapon, r.extra]));
assert.deepEqual(baza, gra);
assert.equal((await q("select count(*)::int n from party_d02_private.combat_weapon where extra<>'{}' and element<>'fizyczny'"))[0].n, 0);

// An ordinary weapon is unchanged; a magic one adds exactly its range to the physical blow.
const zwykly = await rzuty('rycerski', 'bandyta');
assert.deepEqual([zwykly.mn, zwykly.mx], [zwyklyPrzed.mn, zwyklyPrzed.mx]);
const mnoz = 1 + 0.02 * 19 + 0.06 * 4 + 0.02 * 15;
const [w] = await q("select lo,hi from party_d02_private.combat_weapon where weapon='gromowladny'");
const grom = await rzuty('gromowladny', 'bandyta');
blisko(grom.mn, w.lo * mnoz + 1, 'najmniej'); blisko(grom.mx, w.hi * mnoz + 9, 'najwięcej');
// Each part meets its own resistance: a skeleton resists the blade, not the light.
const O = ODPORNOSCI.szkielet, [s] = await q("select lo,hi from party_d02_private.combat_weapon where weapon='swietlisty'");
const kosci = await rzuty('swietlisty', 'szkielet');
blisko(kosci.mn, s.lo * mnoz * (O.fizyczny ?? 1) + 4 * (O.swiatlo ?? 1), 'szkielet'); blisko(kosci.mx, s.hi * mnoz * (O.fizyczny ?? 1) + 6 * (O.swiatlo ?? 1), 'szkielet');
// A wave's profile against lightning cuts only the lightning.
const profil = await rzuty('gromowladny', 'bandyta', { resistance: 'piorun', wave: 2 });
blisko(profil.mx, w.hi * mnoz + 9 * 0.05, 'profil');
// Several elements on one weapon, and the second hand's usual share.
await db.exec(`update party_d02_private.combat_weapon set extra='{"mroz":[1,2],"ogien":[2,4],"piorun":[1,3]}' where weapon='rycerski'`);
const [r] = await q("select lo,hi from party_d02_private.combat_weapon where weapon='rycerski'");
const kilka = await rzuty('rycerski', 'bandyta', { n: 20000 });
blisko(kilka.mn, r.lo * mnoz + 4, 'kilka żywiołów'); blisko(kilka.mx, r.hi * mnoz + 9, 'kilka żywiołów');
await db.exec(`update party_d02_private.combat_weapon set extra='{}' where weapon='rycerski'`);
const para = await rzuty('rycerski', 'bandyta', { dystans: 'gromowladny', n: 20000 });
blisko(para.mx, r.hi * mnoz + 0.35 * (w.hi * mnoz + 9), 'druga ręka');
console.log('PASS', { grom, kosci, profil, kilka, para }); await db.close();
