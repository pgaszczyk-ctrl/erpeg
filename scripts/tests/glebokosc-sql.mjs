// docs/sql/glebokosc_157.sql na lokalnej bazie (PGlite) z funkcjami w stanie z żywej bazy. Nigdy na prawdziwej.
//   node scripts/tests/glebokosc-sql.mjs [dziennik-starszej-gry.json]
// Dziennik starszej gry: `node scripts/tests/fale-serwer.mjs` uruchomione w kopii repo sprzed tej zmiany.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { setupHealing } from '../near/healing-db.mjs';
import { sql } from './party-serwer.mjs';
import { wczytaj } from './balans-glebokosci.mjs';

const nowe = JSON.parse(execFileSync('node', ['scripts/tests/fale-serwer.mjs'], { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'inherit'] }));
const stare = process.argv[2] && JSON.parse(readFileSync(process.argv[2], 'utf8'));
const { db, query, ids } = await setupHealing(['Miecz']);
const P = 'party_d02_private', wart = async (q, ...v) => Object.values((await query(q, ...v))[0])[0];
const md5 = (f) => wart('select md5(prosrc) from pg_proc where oid=$1::regprocedure', f);
const F = { cel: 'exp1129.rozlicz_cel(jsonb,jsonb,jsonb,text,bigint,bigint,jsonb,jsonb)', zapis: 'exp1129.sprawdz_walke(jsonb,jsonb,bigint,bigint,bigint,integer,bigint)',
  rzut: `${P}.combat_roll(jsonb,text,${P}.combat_foe)` };
// Tylko tabela potwierdzeń z party_rewards_d06.
await db.exec(`create table if not exists ${P}.combat_receipt(realm text,death_id uuid,player uuid,generation text,journal text,seq bigint,kind text,attempt uuid,paid_at timestamptz default now(),primary key(realm,death_id,player))`);
await db.exec(`alter table ${P}.combat_receipt add column if not exists xp_split jsonb`);
{ const s = sql('shared_exp_147'), a = s.indexOf('create function party_d02_private.earned147'); await db.exec(s.slice(a, s.indexOf('revoke all', a))); }
await db.exec(sql('exp1129_przed_157'));
await db.exec(`update ${P}.combat_rule set data=jsonb_set(data,'{glut,warta}','{"hp":{"3":94,"4":116,"5":150},"dobosz":{"3":0,"4":1,"5":1}}') where name='RODZINY'`); // chochliki_warta, na żywo od dawna
const przed = Object.fromEntries(await Promise.all(Object.entries(F).map(async ([k, f]) => [k, await md5(f)])));
assert.deepEqual(przed, { cel: 'd48cb1f0ea3d4e6f70d771003708139b', zapis: '1fa1f892c047fe2d5cc21b55d6ee2b6b', rzut: '53ed76d63627283217ba4ca49c5d42ea' }, 'jak na żywej bazie 25.12.2026');

/** Kolejne zapisy jednego spotkania przez prawdziwą kontrolę serwera. Zwraca pierwszy błąd albo null. */
const zagraj = async ({ stary, kroki }, potwierdz = true) => {
  const ident = ids[0]; await db.exec(`delete from ${P}.combat_receipt; delete from ${P}.combat_credit; select set_config('exp.rift_player','${ident}',false)`);
  let poprzedni = stary;
  for (const { nowy, exp0, exp1 } of kroki) {
    if (potwierdz) for (const e of nowy.swiat.extra) if (e.fala) {
      const d = crypto.randomUUID();
      await query(`insert into ${P}.combat_credit(realm,death_id,player,enemy_key,created_at) values('prod',$1,$2,$3,now())`, d, ident, `${e.kind}|${e.fala}|${e.fala}/0|scenka:x`);
      await query(`insert into ${P}.combat_receipt(realm,death_id,player,generation,journal,seq,kind,attempt) values('prod',$1,$2,$3,'extra',$4,$5,$1)`, d, ident, nowy.swiat.generacja, e.nr, e.kind);
    }
    try {
      const dane = await wart('select exp1129.sprawdz_walke($1,$2,$3,$4,0,12,$5) d', poprzedni, nowy, exp0, exp1, nowy.swiat.czas);
      poprzedni = { ...nowy, swiat: { ...nowy.swiat, dane } };
    } catch (e) { return e.message; }
  }
  return null;
};
const wszystkie = async (lista, co) => { for (const w of lista) { const b = await zagraj(w); assert.equal(b, null, `${co}: ${w.opis}: ${b}`); } console.log('PASS', co, lista.length, 'spotkań'); };

if (stare) await wszystkie(stare, 'starsza gra na dzisiejszej bazie');
assert.match(await zagraj(nowe.find((w) => w.opis === 'loch poziom 3')), /Niezgod/, 'nowa gra na starej bazie: odrzucona, więc SQL musi być pierwszy');
// Cofnięcie samego balansu ma zachować pozostałe poprawki aktualizacji.
for(const f of ['party_podziemia_155','leczenie_podziemia_155']) await db.exec(sql(f));
await (await import('./update-wspolny.mjs')).podstawa(db);
const {kolejnosc}=await import('../update-sql.mjs');
assert.equal(kolejnosc.at(-1),'glebokosc_157');
for(const f of kolejnosc.slice(0,-1)) await db.exec(sql(f));
F.cios = `${P}.combat_blow(jsonb,text,${P}.combat_foe,${P}.combat_skill,numeric)`;
const stanPrzed = Object.fromEntries(await Promise.all(Object.entries(F).map(async ([k, f]) => [k, await md5(f)])));
await db.exec(sql('glebokosc_157'));
await wszystkie(nowe, 'nowa gra na nowej bazie');
if (stare) await wszystkie(stare, 'starsza gra na nowej bazie');
const druzyna = nowe.find((w) => w.opis.startsWith('drużyna'));
assert.match(await zagraj(druzyna, false), /Brak potwierdzenia fali/, 'fala bez potwierdzenia drużyny');
await assert.rejects(db.exec(sql('glebokosc_157'))); await db.exec('rollback');

// Walka drużynowa: te same obrażenia i tempo co w grze, dla każdej broni i kilku poziomów.
const r = await wczytaj(); let ile = 0;
const regula = (n) => wart(`select data from ${P}.combat_rule where name=$1`, n);
assert.deepEqual(await regula('RANGI'), JSON.parse(JSON.stringify(r.RANGI)), 'siła fal jak w grze');
assert.deepEqual((await regula('RODZINY')).glut.warta.hp, JSON.parse(JSON.stringify(r.RODZINY.glut.warta.hp)));
// Losując 80 razy można przeoczyć skrajne łączne obrażenia dwóch niezależnych kości.
// W kopii funkcji podajemy dokładnie oba końce zakresu dla każdego składnika.
for (const [i,los] of ['0','0.999999'].entries()) {
  await db.exec((await wart('select pg_get_functiondef($1::regprocedure)',F.cios))
    .replace('party_d02_private.combat_blow(', 'party_d02_private.test_blow_'+i+'(').replaceAll('random()',los+'::float8'));
}
for (const [poziom, stopien] of [[1, 1], [3, 5], [5, 14], [9, 12], [10, 10], [20, 20]]) for (const b of r.bronie()) {
  const skill = b.rodzaj === 'magia' ? 'magia' : b.rodzaj === 'luk' ? 'luk' : 'miecz';
  if (b.wymaganySkill > stopien || (b.wymaganyPoziom ?? 1) > poziom || b.oburacz === 'lina') continue;
  r.gear.equip = { bron: b.id, dystans: null, zbroja: null, helm: null, buty: null, amulet: null, talizman: null, talizman2: null, talizman3: null };
  r.gear.skills = { miecz: 0, luk: 0, magia: 0, [skill]: r.pointsForLevel(stopien) }; r.gear.magic = true; r.gear.wear = {};
  r.ustawPoziomBroni(() => poziom); r.ustawPoziomPostaci(() => poziom);
  const [lo, hi] = r.bazaBroni(b), gra = (los) => (b.rodzaj ? r.shotDamage(b, los) : r.meleeDamage(los));
  const [w] = await query(`with e as (select jsonb_populate_record(null::${P}.combat_foe,'{"kind":"bandyta","wave":2,"hp":100000}') foe)
    select lo.damage::float8 a,hi.damage::float8 b,hi.delay_ms d from e,
    lateral ${P}.test_blow_0($1,$2,e.foe,null,1) lo, lateral ${P}.test_blow_1($1,$2,e.foe,null,1) hi`,
    { equip: r.gear.equip, skills: r.gear.skills }, String(r.expNaPoziom(poziom)));
  const k = b.zywiol === 'piorun' ? null : 1; if (k) { assert(Math.abs(w.a - gra(() => 0)) < .01, `${b.id} ${poziom}/${stopien}: ${w.a} a w grze ${gra(() => 0)}`); assert(Math.abs(w.b - gra(() => .9999)) < .01, b.id); }
  assert(Math.abs(w.d - r.cooldown(skill)) <= (skill === 'miecz' ? 12 : 3), `${b.id} ${poziom}/${stopien}: przerwa ${w.d}, w grze ${r.cooldown(skill)}`); assert(hi > lo); ile++;
}
console.log('PASS drużyna liczy broń i trening jak gra:', ile, 'przypadków');
await db.exec(sql('glebokosc_157_cofnij'));
assert.deepEqual(Object.fromEntries(await Promise.all(Object.entries(F).map(async ([k, f]) => [k, await md5(f)]))), stanPrzed, 'wycofanie odtwarza funkcje');
assert.equal(await wart(`select lo||'-'||hi from ${P}.combat_weapon where weapon='karabela_damascenska'`), '23-24');
assert.deepEqual((await regula('RANGI'))[4], { hp: 91, cios: 1.5, opor: .75, tempo: 1.14, drugiOpor: .25, odpoczynek: .84 });
console.log('PASS wycofanie');
await db.close();
