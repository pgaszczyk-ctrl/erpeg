-- After the D06 combat_credit.xp_weights migration. Keep the existing room lock,
-- grants and hit sequence. The ledger lives with its rift and is never part of
-- the public run JSON. An abandoned run loses its ledger with the row.
alter table party_d02_private.rift add column if not exists boss_damage jsonb;

do $migration$
declare
  fn regprocedure := 'public.party_d07(text,text,uuid,jsonb)'::regprocedure;
  body text;
begin
  if (select md5(prosrc) from pg_proc where oid=fn) is distinct from '9b01d1a0e0ace19c3b828f2140ef4a10'
    then raise exception 'Unexpected D07 version before 1.147'; end if;
  body:=pg_get_functiondef(fn);
  body:=replace(body,'chosen text; mask int;', 'weights jsonb; units bigint; chosen text; mask int;');
  body:=replace(body,'select data into old from rift where room=p_room;',
    'select data,boss_damage into old,weights from rift where room=p_room;');
  body:=replace(body,'then s:=null; end if;', 'then s:=null; weights:=null; end if;');
  -- NULL denotes a fight already under way at the time of the upgrade.
  -- Those few fights have no historical damage values, so retain their old award.
  body:=replace(body,'hp:=(95+25*lvl)*n;', 'hp:=(95+25*lvl)*n; weights:=''{}''::jsonb;');
  body:=replace(body,$before$applied:=least(hp,dmg);hp:=greatest(0,round((hp-applied)::numeric,6)::float8);
            if applied>0 then hero:=jsonb_set(hero,'{hits}',to_jsonb((hero->>'hits')::int+1)); end if;$before$,
  $after$health:=hp;
            applied:=least(hp,dmg);
            hp:=greatest(0,round((hp-applied)::numeric,6)::float8);
            -- Measure the actual loss of HP, after Flor's resistance, the
            -- remaining-HP ceiling and six-decimal rounding. No overkill XP.
            units:=round((health::numeric-hp::numeric)*1000000)::bigint;
            applied:=units::float8/1000000;
            if units>0 then
              hero:=jsonb_set(hero,'{hits}',to_jsonb((hero->>'hits')::int+1));
              if weights is not null then
                weights:=jsonb_set(weights,array[who::text],
                  to_jsonb(coalesce((weights->>who::text)::bigint,0)+units));
              end if;
            end if;$after$);
  -- Preserve the existing loot eligibility window. A departed player's
  -- contribution stays in the denominator even after their seat is removed.
  body:=replace(body,'insert into combat_credit(realm,death_id,player,enemy_key)',
    'insert into combat_credit(realm,death_id,player,enemy_key,xp_weights)');
  body:=replace(body,$before$||'|1|0|'||(s->>'id') from members m$before$,
                     $after$||'|1|0|'||(s->>'id'),weights from members m$after$);
  body:=replace(body,'insert into rift(room,data) values(p_room,s) on conflict(room) do update set data=excluded.data;',
    'insert into rift(room,data,boss_damage) values(p_room,s,weights) on conflict(room) do update set data=excluded.data,boss_damage=excluded.boss_damage;');
  if strpos(body,'units:=round(')=0 or strpos(body,'boss_damage=excluded.boss_damage')=0
    or strpos(body,'weights from members m')=0 or strpos(body,'weights:=''{}''::jsonb')=0
    then raise exception 'D07 1.147 transformation failed'; end if;
  execute body;
end $migration$;
