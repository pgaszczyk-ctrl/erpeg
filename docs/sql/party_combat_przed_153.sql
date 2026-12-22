-- As deployed on the server before party_krytyki_153.sql (read 22 Dec 2026); only for the local test.
CREATE OR REPLACE FUNCTION party_d02_private.combat_roll(save_data jsonb, experience text, e party_d02_private.combat_foe, OUT damage numeric, OUT reach numeric, OUT delay_ms integer)
 RETURNS record
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'party_d02_private', 'pg_temp'
AS $function$
declare
  w combat_weapon; l int; skill_lv int; mult numeric; part numeric; element_id text;
  resistance_map jsonb; second_allowed boolean; raw_points text;
begin
  select max(lvl) into l from combat_level where xp<=case when experience ~ '^[0-9]{1,64}$'
    then experience::numeric else 0 end;
  select resist into resistance_map from combat_kind where kind=e.kind;
  damage:=0;
  for i in 1..2 loop
    select * into w from combat_weapon where weapon=save_data->'equip'->>(case i when 1 then 'bron' else 'dystans' end);
    if i=2 and (w.weapon is null or not second_allowed or w.grip<>'' or
        (w.skill='luk' and w.weapon not like 'pistolet%') or w.weapon in ('kijek','kilof','siekiera')) then exit; end if;
    raw_points:=save_data->'skills'->>w.skill;
    select max(lvl) into skill_lv from combat_level where points<=case
      when raw_points ~ '^[0-9]{1,18}([.][0-9]{1,18})?$' then raw_points::numeric else 0 end;
    if w.weapon is null or l<w.required or skill_lv<w.training then
      if i=2 then exit; end if;
      select * into w from combat_weapon where weapon='kijek';
      skill_lv:=1;
    end if;
    if i=1 then
      second_allowed:=w.grip='' and (w.skill<>'luk' or w.weapon like 'pistolet%');
      delay_ms:=round((case w.skill when 'miecz' then 330-10*skill_lv
        when 'luk' then greatest(400,670-20*skill_lv) else greatest(300,790-40*skill_lv) end)/0.75*w.delay);
      if w.grip='lina' then delay_ms:=greatest(600,delay_ms+200); end if;
      reach:=20/1.92*(case when w.grip='lina' then 2.4 when w.skill='miecz' then w.reach
        else 4*1.06^(skill_lv-1)*(case when w.skill='luk' then 1.1 else 1 end) end)+2;
    end if;
    element_id:=case when skill_lv>=w.power then w.element else 'fizyczny' end;
    -- Chochlik frost. A fallback stick must not inherit another weapon's effect.
    if e.wave>=3 and e.kind in ('glut','wielki_glut') and
       w.weapon=save_data->'equip'->>(case i when 1 then 'bron' else 'dystans' end) and
       save_data->'nasycenia'->w.weapon->>'e'='mroz' and
       jsonb_typeof(save_data->'nasycenia'->w.weapon->'until')='number' and
       (save_data->'nasycenia'->w.weapon->>'until') ~ '^[0-9]{13}$' then
      if (save_data->'nasycenia'->w.weapon->>'until')::bigint - floor(extract(epoch from clock_timestamp())*1000)
          between 1 and 600000 then element_id:='mroz'; end if;
    end if;
    mult:=case when e.resistance=element_id then 0.05
      else coalesce((resistance_map->>element_id)::numeric,1) end;
    if e.kind='szkielet' and w.skill='luk' and element_id='fizyczny' then mult:=0; end if;
    if mult<=0 and e.wave=1 then mult:=.5; end if;
    part:=(w.lo+floor(random()*(w.hi-w.lo+1)))::numeric
      *(1+.02*(l-1)+.06*least(4,skill_lv-1)+.02*greatest(0,skill_lv-5))
      *(case when w.skill='luk' then 1.1 else 1 end)*mult;
    damage:=damage+part*(case when i=1 then 1 when w.skill='miecz' then .35 else .5 end);
  end loop;
  damage:=least(e.hp,round(damage,3));
end $function$;
CREATE OR REPLACE FUNCTION public.party_combat_d04(p_token text, p_realm text, p_cmd jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'party_d02_private', 'pg_temp'
AS $function$
declare
  denied constant jsonb:='{"error":"denied"}';
  invalid constant jsonb:='{"error":"invalid"}';
  uuid_rx constant text:='^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$';
  op text:=p_cmd->>'op'; site_key text:=p_cmd->>'groupKey';
  actor uuid; rid uuid; pose_self jsonb; ms bigint; t timestamptz; cutoff timestamptz;
  g combat_site; e combat_foe; k combat_kind; h combat_hit; act uuid;
  roster jsonb; spawn jsonb; center_pt jsonb; n int; idx int; wave_no int;
  family_def jsonb; tier jsonb; role_def jsonb; role_name text; resist text; life_hp numeric;
  driver bigint; nearby boolean; ack jsonb; err text; result jsonb; roll record;
  effect text:=coalesce(p_cmd->>'effect','normal');
  tick boolean:=effect in ('burn','bleed');
  parent_hit combat_hit; stamp_ms bigint;
  saved jsonb; amount numeric; next_ready bigint; prev_open bigint; slots text[]:='{}';
begin
  if p_realm is null or p_realm not in ('test','prod') or p_token is null or octet_length(p_token) not between 1 and 512
    or jsonb_typeof(p_cmd) is distinct from 'object' or octet_length(p_cmd::text)>4096
    or coalesce(p_cmd->>'partyId','') !~ uuid_rx or coalesce(site_key,'') !~ '^(ulica|scenka|spawn):[a-zA-Z0-9._:,/|+-]{1,140}$'
    or coalesce(op,'') not in ('start','read','hit','reset') then return invalid; end if;
  if p_cmd-array['op','partyId','groupKey']-(case op
    when 'start' then array['wave','lat','lon','enemies','grate']
    when 'hit' then array['lifeId','actionId','at','effect'] else array[]::text[] end) <> '{}'::jsonb then return invalid; end if;
  if op='hit' and (effect not in ('normal','heavy','burn','bleed','sweep') or coalesce(p_cmd->>'lifeId','') !~ uuid_rx or coalesce(p_cmd->>'actionId','') !~ uuid_rx
    or coalesce((p_cmd->'at')::text,'') !~ '^[0-9]{1,15}$') then return invalid; end if;
  select p.id into actor from public._player_by_token(p_token) p;
  if actor is null then return denied; end if;
  -- Same ordering as D02: serialize the room, then recheck current membership.
  select r.id into rid from rooms r join members m on m.room=r.id
    where r.realm=p_realm and r.id=(p_cmd->>'partyId')::uuid and m.player=actor for update of r;
  if rid is null then return denied; end if;
  t:=clock_timestamp(); ms:=floor(extract(epoch from t)*1000); cutoff:=t-interval '6 seconds';
  select m.pose into pose_self from members m where m.room=rid and m.player=actor and m.moved>=cutoff;
  if pose_self is null or (pose_self->>'level')::numeric<>0 then return denied; end if;

  select * into g from combat_site where room=rid and site=site_key;
  if g.id is null and op<>'start' then return '{"error":"missing"}'; end if;
  if op='start' then
    roster:=p_cmd->'enemies';
    if not good_point(p_cmd) or coalesce((p_cmd->'wave')::text,'') !~ '^[1-5]$'
      or jsonb_typeof(roster) is distinct from 'array' then return invalid; end if;
    center_pt:=jsonb_build_object('lat',p_cmd->'lat','lon',p_cmd->'lon');
    wave_no:=(p_cmd->>'wave')::int; n:=jsonb_array_length(roster);
    if n not between 1 and 12 then return invalid; end if;
    for spawn in select value from jsonb_array_elements(roster) loop
      if not good_point(spawn) or spawn-array['slot','kind','lat','lon']<>'{}'::jsonb
        or coalesce((spawn->'slot')::text,'') !~ '^"[a-zA-Z0-9._:/+-]{1,48}"$'
        or spawn->>'slot'=any(slots) or metres(spawn,center_pt)>60
        or not exists(select 1 from combat_kind where kind=spawn->>'kind') then return invalid; end if;
      slots:=array_append(slots,spawn->>'slot');
    end loop;
    if metres(pose_self,center_pt)>180 or (g.id is not null and metres(g.center_pt,center_pt)>10) then return denied; end if;
    if g.id is null then
      if wave_no<>1 then return invalid; end if;
      select opened into prev_open from combat_clock where realm=p_realm and player=actor;
      if ms-prev_open<250 or (select count(*) from combat_site where room=rid)>=1024 then return '{"error":"limit"}'; end if;
      insert into combat_clock(realm,player,opened) values(p_realm,actor,ms)
        on conflict(realm,player) do update set opened=excluded.opened;
      insert into combat_site(room,site,center_pt,family,tick) values(rid,site_key,center_pt,
        (select value->>'kind' from jsonb_array_elements(roster) group by 1 order by count(*) desc,1 limit 1),ms)
        returning * into g;
    elsif wave_no=g.wave then
      roster:=null; -- repeat open, never overwrite life, even when generated in another order
    elsif wave_no<>g.wave+1 or g.closed or g.next_at is null or ms<g.next_at then
      err:='wave'; roster:=null;
    -- Chochlik grate. Check only a real advance, after the duplicate and cooldown paths.
    -- Use the stored centre and the caller's fresh pose, never another party member.
    elsif g.family='glut' and wave_no>1 and
      (p_cmd->'grate' is distinct from 'true'::jsonb or (metres(pose_self,g.center_pt)<=12) is not true)
      then return denied;
    else
      select data->g.family into family_def from combat_rule where name='RODZINY';
      if family_def is null or n<>jsonb_array_length(family_def->'sklad'->(wave_no::text)) then return invalid; end if;
      idx:=0;
      for spawn in select value from jsonb_array_elements(roster) order by value->>'slot' loop
        if spawn->>'kind'<>(case when idx=0 and wave_no=5 then family_def->>'lider' else g.family end)
          or spawn->>'slot'<>wave_no||'/'||idx then return invalid; end if;
        idx:=idx+1;
      end loop;
      update combat_site set wave=wave_no,rank=wave_no,next_at=null,tick=ms,version=version+1 where id=g.id returning * into g;
    end if;
    if roster is not null then
      select data->(wave_no::text) into tier from combat_rule where name='RANGI';
      idx:=0;
      for spawn in select value from jsonb_array_elements(roster) order by value->>'slot' loop
        select * into k from combat_kind where kind=spawn->>'kind';
        role_def:=family_def->'sklad'->(wave_no::text)->idx;
        role_name:=coalesce(case when jsonb_typeof(role_def)='array' then role_def->>floor(random()*2)::int
          else role_def#>>'{}' end,'bazowa');
        select data->role_name into role_def from combat_rule where name='ROLE';
        -- Chochlik guard. The original slot stays with its drummer on retreat.
        resist:=case when family_def->'warta' is not null and wave_no>=3 then
            case when idx=(family_def->'warta'->'dobosz'->>(wave_no::text))::int then 'fizyczny'
                 when idx=0 and random()<(tier->>'drugiOpor')::float8 then
                   case when random()<.5 then 'ogien' else 'magia' end end
          when (idx=0 and random()<(tier->>'opor')::float8)
          or (idx=1 and resist is not null and random()<(tier->>'drugiOpor')::float8)
          then family_def->'opory'->>floor(random()*3)::int end;
        life_hp:=2*coalesce((family_def->'warta'->'hp'->>(wave_no::text))::numeric,(tier->>'hp')::numeric,k.hp)*(role_def->>'hp')::numeric;
        insert into combat_foe(site_id,wave,slot,kind,enemy_key,hp,maximum,role_name,resistance,origin,pos,ready)
          values(g.id,g.wave,spawn->>'slot',k.kind,concat_ws('|',k.kind,g.wave,spawn->>'slot',site_key),
          life_hp,life_hp,role_name,resist,spawn-array['kind','slot'],spawn-array['kind','slot'],ms+idx*350);
        idx:=idx+1;
      end loop;
    end if;
  end if;
  select min(m.seat) into driver from members m where m.room=rid and m.moved>=cutoff and
    (m.pose->>'level')::numeric=0 and metres(m.pose,g.center_pt)<=200;
  nearby:=driver is not null;
  if op='reset' then
    if nearby and metres(pose_self,g.center_pt)>200 then return denied;
    elsif nearby then err:='nearby';
    elsif not g.closed and (g.wave>1 or g.next_at is not null) then
      if g.rank>1 then
        select data->((g.rank-1)::text) into tier from combat_rule where name='RANGI';
        select data->g.family into family_def from combat_rule where name='RODZINY';
        if family_def->'warta'->'hp'->((g.rank-1)::text) is not null then
          tier:=jsonb_set(tier,'{hp}',family_def->'warta'->'hp'->((g.rank-1)::text));
        end if;
        for e in select * from combat_foe where site_id=g.id and wave=g.wave and death is null loop
          select data->e.role_name into role_def from combat_rule where name='ROLE';
          select 2*coalesce((tier->>'hp')::numeric*(role_def->>'hp')::numeric,hp) into life_hp from combat_kind where kind=e.kind;
          update combat_foe set hp=round(hp*life_hp/maximum,6),maximum=life_hp,
            resistance=case when g.rank>3 and (g.family<>'glut' or g.rank>4 or resistance='fizyczny') then resistance end,mode='idle',target=null,pos=origin,ready=ms
            where life=e.life;
        end loop;
      end if;
      update combat_site set closed=true,next_at=null,rank=greatest(rank-1,1),version=version+1 where id=g.id;
    end if;
  elsif metres(pose_self,g.center_pt)>200 then return denied;
  else
    perform combat_tick(g,ms,cutoff);
  end if;
  if op='hit' then
    stamp_ms:=ms; act:=(p_cmd->>'actionId')::uuid;
    select * into e from combat_foe where life=(p_cmd->>'lifeId')::uuid and site_id=g.id;
    select * into h from combat_hit where realm=p_realm and player=actor and action=act;
    select ready into next_ready from combat_clock where realm=p_realm and player=actor;
    if tick or effect='sweep' then
      select * into parent_hit from combat_hit ch
        where ch.realm=p_realm and ch.player=actor and ch.hit_type in ('normal','heavy')
        and ((tick and ch.life=e.life and ch.ms>=stamp_ms-3500) or (effect='sweep' and ch.ms>=stamp_ms-550))
        order by ch.ms desc limit 1;
    end if;
    if e.life is null then err:='late';
    elsif h.life is not null then
      if h.life<>e.life then err:='conflict';
      else ack:=jsonb_build_object('actionId',act,'lifeId',h.life,'damage',h.amount,'duplicate',true); end if;
    elsif e.wave<>g.wave or ms-(p_cmd->>'at')::bigint not between 0 and 4000 then err:='late';
    elsif e.death is not null then err:='dead';
    elsif tick and (parent_hit.life is null or parent_hit.amount<=0 or
      exists(select from combat_hit ch where ch.life=e.life and ch.player=actor and ch.hit_type=effect and ch.ms>stamp_ms-400)
      or (select count(*) from combat_hit ch where ch.life=e.life and ch.player=actor and ch.hit_type=effect and ch.ms>=parent_hit.ms)
        >=case when effect='burn' then 6 else 2 end) then err:='cooldown';
    elsif effect='sweep' and (parent_hit.life is null or parent_hit.life=e.life or
      exists(select from combat_hit ch where ch.life=e.life and ch.player=actor and ch.ms>=parent_hit.ms)
      or (select count(*) from combat_hit ch where ch.player=actor and ch.realm=p_realm and ch.ms>=parent_hit.ms)>=8)
      then err:='cooldown';
    elsif not tick and effect<>'sweep' and next_ready>ms then err:='cooldown';
    else
      -- Project only the two relevant save fields. Minimal D02 test login
      -- fixtures lack save/exp and deliberately use the starter profile.
      begin
        select jsonb_build_object('equip',p.save->'equip','skills',p.save->'skills','exp',p.exp,
          'nasycenia',case when e.wave>=3 and e.kind in ('glut','wielki_glut') then p.save->'nasycenia' end)
          into saved from public.players p where p.id=actor;
      exception when undefined_column then saved:='{}';
      end;
      select * into roll from combat_roll(saved,saved->>'exp',e);
      if metres(pose_self,e.pos)>(case when tick then 100 else roll.reach end) or not exists(select 1 from members
        where room=rid and player=actor and moved>=t-interval '2500 milliseconds') then err:='range';
      else
        -- Amounts always come from the server roll or an earlier, committed hit.
        amount:=least(e.hp,round(case effect
          when 'heavy' then roll.damage*2.2 when 'sweep' then roll.damage*.38
          when 'burn' then parent_hit.amount*.12 when 'bleed' then parent_hit.amount*.09
          else roll.damage end,3));
        if not tick and effect<>'sweep' then
          insert into combat_clock(realm,player,ready) values(p_realm,actor,
            ms+roll.delay_ms*(case when effect='heavy' then 2 else 1 end))
            on conflict(realm,player) do update set ready=excluded.ready;
        end if;
        insert into combat_hit values(p_realm,e.life,actor,act,amount,ms,effect);
        ack:=jsonb_build_object('actionId',act,'lifeId',e.life,'damage',amount,'duplicate',false);
        update combat_foe set hp=hp-amount,death=case when hp=amount then gen_random_uuid() end,
          mode=case when hp=amount then 'dead' else mode end,target=case when hp>amount then target end
          where life=e.life returning * into e;
        update combat_site set version=version+1 where id=g.id;
        if e.death is not null then
          -- Only accepted, committed hits on this life count. Their amounts
          -- are capped at actual remaining HP, including 6-place wave resets.
          -- A departed contributor cannot transfer their share to the finisher.
          with totals as (
            select ch.player,round(sum(ch.amount)*1000000)::bigint as weight
            from combat_hit ch
            where ch.realm=p_realm and ch.life=e.life and ch.amount>0
            group by ch.player
          ), frozen as (
            select jsonb_object_agg(player::text,weight) as weights from totals where weight>0
          )
          insert into combat_credit(realm,death_id,player,enemy_key,created_at,xp_weights)
            select p_realm,e.death,m.player,e.enemy_key,t,f.weights
            from members m cross join frozen f
            where m.room=rid and m.moved>=cutoff and (m.pose->>'level')::numeric=0
              and metres(m.pose,e.pos)<=200 and f.weights ? m.player::text;
          if not exists(select 1 from combat_foe where site_id=g.id and wave=g.wave and death is null) then
            select data->g.family into family_def from combat_rule where name='RODZINY';
            if g.wave=5 or family_def is null or site_key like 'spawn:%' or g.closed then
              update combat_site set closed=true where id=g.id;
            else update combat_site set next_at=ms+5000 where id=g.id;
            end if;
          end if;
        end if;
      end if;
    end if;
  end if;

  select * into g from combat_site where id=g.id;
  select jsonb_agg(f.pos||jsonb_build_object('slot',f.slot,'kind',f.kind,'enemyKey',f.enemy_key,
    'role',f.role_name,'lifeId',f.life,'hp',f.hp,'maxHp',f.maximum,'resistance',f.resistance,
    'phase',case when f.hp=0 then 0 when f.hp*4<=f.maximum then 3 when f.hp*2<=f.maximum then 2 else 1 end,
    'state',f.mode,'target',f.target,'attackAt',case when f.mode='windup' then f.ready end,'strike',f.strike,
    'deathId',f.death,'eligible',exists(select 1 from combat_credit c
      where c.realm=p_realm and c.player=actor and c.death_id=f.death)) order by f.slot)
    into result from combat_foe f where f.site_id=g.id and f.wave=g.wave;
  return jsonb_build_object('now',ms,'partyId',rid,'groupKey',site_key,'version',g.version,'wave',g.wave,
    'family',g.family,'rank',g.rank,'closed',g.closed,'driver',driver,'nextAt',g.next_at,'enemies',result,'ack',ack)
    ||case when err is null then '{}'::jsonb else jsonb_build_object('error',err) end;
end $function$;
