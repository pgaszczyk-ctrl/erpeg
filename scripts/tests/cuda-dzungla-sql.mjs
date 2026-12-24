// docs/sql/cuda_dzungla_156.sql na lokalnej bazie (PGlite): zaślepki żywych funkcji z tymi samymi fragmentami, potem sprawdzenie
// doświadczenia za cuda i nowych stworów. Run: PGLITE_MODULE=<ścieżka do dist/index.js> node scripts/tests/cuda-dzungla-sql.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const { PGlite } = await import(process.env.PGLITE_MODULE ? pathToFileURL(process.env.PGLITE_MODULE) : '@electric-sql/pglite');
const db = new PGlite(), sql = readFileSync('docs/sql/cuda_dzungla_156.sql', 'utf8');
await db.exec(`create role anon; create role authenticated; create schema exp1129; create schema party_d02_private;
create function exp1129.katalog_walki() returns jsonb language sql immutable as $function$ select $dane$ {
  "exp": {"waz_pnaczowy":20,"goracznik":34},
  "lup": {"goracznik":[{"co":"wegiel","ile":1,"szansa":40}]},
  "zwierzeta": ["trzcinowy_lowca","krab_brzegowy"],
  "przywolani": ["szczur","blob"]
  } $dane$::jsonb $function$;
create function exp1129.poboczne(a jsonb, b jsonb, kampania bigint) returns bigint language plpgsql stable as $function$
declare elzet int:=0; etap int:=0; wynik bigint:=0;
begin
  if elzet<5 and etap>=5 then wynik:=wynik+100; end if;
  return wynik;
end $function$;
create function party_d02_private.foot_m(k text) returns float8 language sql immutable strict as $function$
  select 1.55::float8 * case
    when k in ('warg') then 1.3
    else 1 end
$function$;
create table party_d02_private.combat_kind(kind text primary key, hp numeric, speed numeric, damage numeric, resist jsonb, grade text);`);
await db.exec(sql);
const jeden = async (q, p = []) => Object.values((await db.query(q, p)).rows[0])[0];
const kat = await jeden('select exp1129.katalog_walki()');
for (const id of ['malpolud', 'malpolud_miotacz', 'stary_malpolud', 'chupacabra', 'stara_chupacabra']) assert(kat.exp[id] > 0 && kat.lup[id].length, id);
assert.deepEqual([kat.zwierzeta.includes('chupacabra'), kat.zwierzeta.includes('malpolud'), kat.przywolani.includes('malpolud')], [true, false, true]);
const exp = (a, b) => jeden('select exp1129.poboczne($1,$2,0)', [JSON.stringify({ flagi: a }), JSON.stringify({ flagi: b })]);
assert.equal(+await exp({}, { 'cud:angel': 20811 }), 300);
assert.equal(+await exp({ 'cud:angel': 1 }, { 'cud:angel': 1, 'cud:niagara': 2, inna: 1 }), 300);
assert.equal(+await exp({ 'cud:angel': 1 }, { 'cud:angel': 1 }), 0);
assert.equal(+await jeden("select exp1129.poboczne('{}','{}',0)"), 0);
await assert.rejects(exp({ 'cud:angel': 1 }, {}), /Cofnięto cud/);
await assert.rejects(exp({}, { 'cud:zmyslony': 1 }), /Nieznany cud/);
assert(Math.abs(await jeden("select party_d02_private.foot_m('stary_malpolud')") - 1.55 * 1.8) < 1e-9);
assert.equal(+await jeden('select count(*) from party_d02_private.combat_kind'), 5);
// Drugi raz nic nie psuje: przerywa, bo szukany fragment już się zmienił albo stwór już jest.
await assert.rejects(db.exec(sql));
await db.exec('rollback').catch(() => {});
assert.equal(+await exp({}, { 'cud:angel': 1 }), 300);
console.log('cuda-dzungla-sql: OK');
