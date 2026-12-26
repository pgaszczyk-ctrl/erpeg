// Wyłącznie lokalny PGlite. Wspólny punkt startu dla sprawdzania aktualizacji i testów przeglądarkowych.
import { sql } from './party-serwer.mjs';
import { aktualizacja } from '../update-sql.mjs';
export async function podstawa(db) {
  await db.exec(`create schema if not exists exp1129;
    create table if not exists public.game_settings(k text primary key,v numeric,updated_at timestamptz default now());
    create table if not exists party_d02_private.combat_receipt(realm text,death_id uuid,player uuid,generation text,journal text,seq bigint,kind text,attempt uuid,paid_at timestamptz default now(),primary key(realm,death_id,player));
    alter table party_d02_private.combat_receipt add column if not exists xp_split jsonb;
    update party_d02_private.combat_rule set data=jsonb_set(data,'{glut,warta}','{"hp":{"3":94,"4":116,"5":150},"dobosz":{"3":0,"4":1,"5":1}}') where name='RODZINY';`);
  if (!(await db.query("select from pg_proc where proname='earned147'")).rows.length) {
    const s = sql('shared_exp_147'), a = s.indexOf('create function party_d02_private.earned147');
    await db.exec(s.slice(a, s.indexOf('revoke all', a)));
  }
  await db.exec(sql('exp1129_przed_157'));
  // Kontrakt misji pobocznych w izolacji, jak w cuda-dzungla-sql.mjs.
  await db.exec(`create function exp1129.poboczne(a jsonb, b jsonb, kampania bigint) returns bigint language plpgsql stable as $function$
declare elzet int:=0; etap int:=0; wynik bigint:=0;
begin
  if elzet<5 and etap>=5 then wynik:=wynik+100; end if;
  return wynik;
end $function$;`);
}
export async function przygotujArene(db) {
  await podstawa(db);
  for (const f of ['cuda_dzungla_156','zbroja_mistrza_156']) await db.exec(sql(f));
}
export async function wgrajCalosc(db) {
  await podstawa(db);
  await db.exec(aktualizacja());
}
