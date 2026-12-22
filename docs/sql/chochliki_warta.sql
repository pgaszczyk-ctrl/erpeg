-- Local proposal after D04/D05 and monster_exp_147. One transaction.
-- Preserve life IDs, hit limits, awards, privileges and existing fights.
do $warta$
declare
  d04 regprocedure := 'public.party_combat_d04(text,text,jsonb)'::regprocedure;
  roll regprocedure := 'party_d02_private.combat_roll(jsonb,text,party_d02_private.combat_foe)'::regprocedure;
  body text := pg_get_functiondef(d04);
  calc text := pg_get_functiondef(roll);
  guard jsonb := '{"hp":{"3":94,"4":116,"5":150},"dobosz":{"3":0,"4":1,"5":1}}';
  old text;
  replacement text;
begin
  if (select data#>'{glut,warta}' from party_d02_private.combat_rule where name='RODZINY')=guard
    and strpos(body,'-- Chochlik grate')>0 and strpos(body,'-- Chochlik guard')>0
    and strpos(calc,'-- Chochlik frost')>0 then return; end if;
  if strpos(body,'-- Chochlik guard')>0 or strpos(calc,'-- Chochlik frost')>0 then
    raise exception 'Unexpected guard version';
  end if;
  update party_d02_private.combat_rule set data=jsonb_set(data,'{glut,warta}',guard)
   where name='RODZINY' and data#>>'{glut,sklad,3,0}'='dobosz'
     and data#>>'{glut,sklad,4,1}'='dobosz' and data#>>'{glut,sklad,5,1}'='dobosz'
     and data#>'{glut,warta}' is null;
  if not found then raise exception 'Unexpected imp roster'; end if;

  for old,replacement in select * from (values
    ($o$when 'start' then array['wave','lat','lon','enemies']$o$,
     $n$when 'start' then array['wave','lat','lon','enemies','grate']$n$),
    ($o$err:='wave'; roster:=null;
    else$o$,
     $n$err:='wave'; roster:=null;
    -- Chochlik grate. Check only a real advance, after the duplicate and cooldown paths.
    -- Use the stored centre and the caller's fresh pose, never another party member.
    elsif g.family='glut' and wave_no>1 and
      (p_cmd->'grate' is distinct from 'true'::jsonb or (metres(pose_self,g.center_pt)<=12) is not true)
      then return denied;
    else$n$),
    ($o$resist:=case when (idx=0 and random()<(tier->>'opor')::float8)$o$,
     $n$-- Chochlik guard. The original slot stays with its drummer on retreat.
        resist:=case when family_def->'warta' is not null and wave_no>=3 then
            case when idx=(family_def->'warta'->'dobosz'->>(wave_no::text))::int then 'fizyczny'
                 when idx=0 and random()<(tier->>'drugiOpor')::float8 then
                   case when random()<.5 then 'ogien' else 'magia' end end
          when (idx=0 and random()<(tier->>'opor')::float8)$n$),
    ($o$life_hp:=2*coalesce((tier->>'hp')::numeric,k.hp)$o$,
     $n$life_hp:=2*coalesce((family_def->'warta'->'hp'->>(wave_no::text))::numeric,(tier->>'hp')::numeric,k.hp)$n$),
    ($o$select data->((g.rank-1)::text) into tier from combat_rule where name='RANGI';$o$,
     $n$select data->((g.rank-1)::text) into tier from combat_rule where name='RANGI';
        select data->g.family into family_def from combat_rule where name='RODZINY';
        if family_def->'warta'->'hp'->((g.rank-1)::text) is not null then
          tier:=jsonb_set(tier,'{hp}',family_def->'warta'->'hp'->((g.rank-1)::text));
        end if;$n$),
    ($o$resistance=case when g.rank>3 then resistance end$o$,
     $n$resistance=case when g.rank>3 and (g.family<>'glut' or g.rank>4 or resistance='fizyczny') then resistance end$n$),
    ($o$'skills',p.save->'skills','exp',p.exp$o$,
     $n$'skills',p.save->'skills','exp',p.exp,
          'nasycenia',case when e.wave>=3 and e.kind in ('glut','wielki_glut') then p.save->'nasycenia' end$n$)
  ) as patches(before_text,after_text) loop
    if array_length(string_to_array(body,old),1) is distinct from 2 then
      raise exception 'Unexpected D04 definition near %', old;
    end if;
    body:=replace(body,old,replacement);
  end loop;

  -- Resolve the saved weapon effect on the server. No client command selects an element.
  old:=$o$element_id:=case when skill_lv>=w.power then w.element else 'fizyczny' end;$o$;
  if array_length(string_to_array(calc,old),1) is distinct from 2 then raise exception 'Unexpected combat roll'; end if;
  calc:=replace(calc,old,old||$n$
    -- Chochlik frost. A fallback stick must not inherit another weapon's effect.
    if e.wave>=3 and e.kind in ('glut','wielki_glut') and
       w.weapon=save_data->'equip'->>(case i when 1 then 'bron' else 'dystans' end) and
       save_data->'nasycenia'->w.weapon->>'e'='mroz' and
       jsonb_typeof(save_data->'nasycenia'->w.weapon->'until')='number' and
       (save_data->'nasycenia'->w.weapon->>'until') ~ '^[0-9]{13}$' then
      if (save_data->'nasycenia'->w.weapon->>'until')::bigint - floor(extract(epoch from clock_timestamp())*1000)
          between 1 and 600000 then element_id:='mroz'; end if;
    end if;$n$);
  execute body;
  execute calc;
end $warta$;
