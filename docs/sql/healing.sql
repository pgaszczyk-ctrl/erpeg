-- Local extension for 1.153. Apply once after street, D04/D07, 147 and party_krytyki_153.
begin;
insert into party_d02_private.combat_weapon
 select weapon||'~wampir'||tier,lo,hi,skill,element,delay,reach,grip,training,required,power
 from party_d02_private.combat_weapon cross join generate_series(1,3) tier
 where weapon='stalowy' or weapon ~ '^stalowy_jakosc[0234]$';
insert into party_d02_private.combat_weapon values
 ('rozdzka_rosy',4,6,'magia','magia',1,1,'',1,1,1),
 ('rozdzka_serca',6,8,'magia','magia',1,1,'',3,1,1),
 ('kostur_opiekuna',9,11,'magia','magia',1,1,'staff',4,1,1),
 ('kostur_jutrzenki',12,15,'magia','magia',1,1,'staff',7,1,1);
create unlogged table party_d02_private.aid_state(
 realm text, actor uuid, run uuid, hp numeric, cap numeric, seen timestamptz, ready timestamptz,
 primary key(realm,actor));
create index aid_recent on party_d02_private.aid_state(realm,seen) where hp<cap;
create unlogged table party_d02_private.aid_cast(
 id uuid primary key default gen_random_uuid(), spell uuid not null, realm text, caster uuid, target uuid, room uuid, run uuid, offered numeric,
 at_time timestamptz, received numeric, unique(realm,caster,spell,target));
create index aid_pending on party_d02_private.aid_cast(realm,target,at_time) where received is null;
create unlogged table party_d02_private.aid_score(
 room uuid references party_d02_private.rooms(id) on delete cascade, life uuid, caster uuid, target uuid,
 seq bigint, hp numeric, share numeric, primary key(room,life,caster,target,seq));
revoke all on party_d02_private.aid_state,party_d02_private.aid_cast,party_d02_private.aid_score from public,anon,authenticated;

-- Remember actual D04 attack events across newer strikes and repeated snapshots.
create unlogged table party_d02_private.aid_strike(
 life uuid references party_d02_private.combat_foe(life) on delete cascade,
 seq bigint, seat bigint, amount numeric, at_time timestamptz, primary key(life,seq));
revoke all on party_d02_private.aid_strike from public,anon,authenticated;
create function party_d02_private.aid_record() returns trigger language plpgsql
set search_path=pg_catalog,party_d02_private,pg_temp as $$
begin
 insert into aid_strike values(new.life,(new.strike->>'seq')::bigint,(new.strike->>'seat')::bigint,
   ceil((new.strike->>'damage')::numeric),clock_timestamp()) on conflict do nothing;
 return new;
end $$;
revoke all on function party_d02_private.aid_record() from public,anon,authenticated;
create trigger aid_strike after update of strike on party_d02_private.combat_foe
for each row when (new.strike is not null and new.strike is distinct from old.strike)
execute function party_d02_private.aid_record();

-- Get distance from the existing presence channels. No client chooses another player's identity.
create function party_d02_private.aid_distance(r text,a uuid,b uuid,instance uuid)
returns float8 language plpgsql stable set search_path=pg_catalog,party_d02_private,pg_temp as $$
declare d float8;
begin
 if a=b or street146.denied(a,b) then return null; end if;
 if instance is null then
   select metres(x.pose,y.pose) into d from members x join members y using(room)
    where x.realm=r and x.player=a and y.player=b and least(x.moved,y.moved)>now()-interval '3 seconds'
      and x.pose->>'level'='0' and y.pose->>'level'='0';
   if d is null and r='prod' then
     select street146.meters(x.pose,y.pose) into d from street146.live x,street146.live y
      where x.actor=a and y.actor=b and least(x.seen,y.seen)>now()-interval '3 seconds'
        and x.pose->>'level'='0' and y.pose->>'level'='0';
   end if;
 else
   select sqrt(((p->>'x')::float8-(q->>'x')::float8)^2+((p->>'y')::float8-(q->>'y')::float8)^2)
    into d from members x join members y using(room) join rift z using(room)
      cross join lateral (select z.data->'squad'->x.seat::text p,z.data->'squad'->y.seat::text q) t
    where x.player=a and y.player=b and x.realm=r and z.data->>'stage'='run' and z.data->>'id'=instance::text
      and (p->>'hp')::numeric>0 and (q->>'hp')::numeric>0
      and least((p->>'seen')::bigint,(q->>'seen')::bigint)>extract(epoch from now())*1000-3500;
 end if;
 return d;
end $$;

-- Existing Hamilton division handles mixed weights, including healers with zero attacks.
-- H = sum of healed fractions. Support fraction = min(0.40, H/(2+H)).
create function party_d02_private.aid_weights(dmg jsonb, encounter uuid)
returns jsonb language sql stable strict set search_path=pg_catalog,party_d02_private,pg_temp as $$
 with d as (select key,value::numeric n from jsonb_each_text(dmg)),
 h as (select caster::text key,sum(share) n from aid_score where life=encounter group by caster),
 sums as (select (select sum(n) from d) damage,(select sum(n) from h) healed),
 w as (select key,round(1000000*(coalesce(d.n,0)*greatest(2,1.5*healed)+coalesce(h.n,0)*damage)) v
       from d full join h using(key) cross join sums)
 select case when not exists(select from h) then dmg else
    (select jsonb_object_agg(key,v) from w where v>0) end
$$;

create function public.healing_sync(p_token text,p_realm text,p_cmd jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog,party_d02_private,pg_temp as $$
declare
 ident uuid; saved jsonb; member_row members; t timestamptz:=clock_timestamp(); old_state aid_state;
 instance uuid:=(p_cmd->>'run')::uuid; health numeric:=(p_cmd->>'hp')::numeric; maximum numeric:=(p_cmd->>'max')::numeric;
 request_id uuid:=(p_cmd->>'cast')::uuid; ack jsonb:=p_cmd->'ack'; entry aid_cast; targets int;
 strength int; wait_s int; mp int; skill int; outbox jsonb; result jsonb:='{}'; held text;
 actual numeric; left_hp numeric; portion numeric; source uuid; swing bigint; part jsonb;
 budget numeric; already numeric; boss jsonb;
begin
 if p_realm not in ('prod','test') or p_realm is null or octet_length(p_cmd::text)>4096 or
    maximum is null or maximum not between 1 and 10000 or health is null or health not between 0 and maximum then return null; end if;
 select p.id,p.save into ident,saved from public._player_by_token(p_token) p;
 if ident is null then return null; end if;
 select * into member_row from members where player=ident and realm=p_realm;
 if member_row.room is not null then perform 1 from rooms where id=member_row.room for update; end if;
 insert into aid_state(realm,actor) values(p_realm,ident) on conflict do nothing;
 select * into old_state from aid_state where realm=p_realm and actor=ident for update;
 if ack is not null then
   select * into entry from aid_cast where id=(ack->>'id')::uuid and target=ident and realm=p_realm
      and received is null and at_time>t-interval '5 seconds' and run is not distinct from instance for update;
   if found then
     actual:=greatest(0,least(entry.offered,coalesce((ack->>'amount')::numeric,0),
         old_state.cap-old_state.hp,health-coalesce((ack->>'before')::numeric,health)));
     if old_state.hp<=0 or (ack->>'before')::numeric<=0 or health<=0 or old_state.cap<>maximum then actual:=0; end if;
     update aid_cast set received=actual where id=entry.id;
     -- Only wounds from the same shared fight can earn XP. Potions and leech never send a cast receipt.
     if actual>0 and entry.room=member_row.room and exists(select from members where room=entry.room and player=entry.caster) then
       left_hp:=actual;
       for part in select value from jsonb_array_elements(ack->'wounds') loop
         exit when left_hp<=0;
         source:=(part->>'life')::uuid; swing:=(part->>'seq')::bigint; budget:=null;
         if instance is null then
           select k.amount into budget from combat_foe f join combat_site g on g.id=f.site_id
             join aid_strike k on k.life=f.life
             where f.life=source and g.room=entry.room and f.death is null and not g.closed
               and f.wave=g.wave and k.seat=member_row.seat and k.seq=swing and k.at_time>t-interval '2 minutes';
         elsif source=instance then
           select data into boss from rift where room=entry.room and data->>'id'=instance::text and data->>'stage'='run';
           if found and swing between (boss#>>'{boss,seq}')::bigint-5 and (boss#>>'{boss,seq}')::bigint
              and swing>0 then budget:=least(maximum,12+floor((boss->>'level')::numeric*.3)); end if;
         end if;
         if budget is null then continue; end if;
         select coalesce(sum(hp),0) into already from aid_score where room=entry.room and life=source and target=ident and seq=swing;
         portion:=least(left_hp,budget-already,coalesce((part->>'hp')::numeric,0));
         if portion<=0 then continue; end if;
         insert into aid_score values(entry.room,source,entry.caster,ident,swing,portion,portion/maximum)
           on conflict(room,life,caster,target,seq) do update set hp=aid_score.hp+excluded.hp,share=aid_score.share+excluded.share;
         left_hp:=left_hp-portion;
       end loop;
     end if;
   end if;
 end if;
 update aid_state set run=instance,hp=health,cap=maximum,seen=t where realm=p_realm and actor=ident;
 if request_id is not null and health>0 then
   -- The caster row lock serializes retries. Each recipient has an independent receipt.
   select count(*) into targets from aid_cast where spell=request_id and caster=ident and realm=p_realm;
   if targets=0 and old_state.ready>t then result:='{"error":"cooldown"}';
   elsif targets=0 then
     held:=saved#>>'{equip,bron}';
     select v.power,v.cool,v.cost,w.training into strength,wait_s,mp,skill
       from (values ('rozdzka_rosy',2,3,12),('rozdzka_serca',3,3,16),('kostur_opiekuna',4,4,20),('kostur_jutrzenki',6,4,26)) v(id,power,cool,cost)
       join combat_weapon w on w.weapon=v.id where v.id=held and held=p_cmd->>'weapon'
       and (w.grip='' or saved#>>'{equip,dystans}' is null);
     if strength is null or saved->>'magic' is distinct from 'true' or coalesce((p_cmd->>'mana')::numeric,0)<mp or
        not exists(select from combat_level where lvl=skill and points<=coalesce((saved#>>'{skills,magia}')::numeric,0)) then
          result:='{"error":"equipment"}';
     else
       -- Take one snapshot. Never skip a patient because their own heartbeat holds a lock.
       insert into aid_cast(spell,realm,caster,target,room,run,offered,at_time)
       select request_id,p_realm,ident,u.actor,member_row.room,instance,least(strength,u.cap-u.hp),t
       from aid_state u join public.players p on p.id=u.actor
       where u.realm=p_realm and u.actor<>ident and u.hp>0 and u.hp<u.cap and u.seen>t-interval '2 seconds'
         and not p.dead and p.session_open and p.session_expires_at>t
         and u.run is not distinct from instance and aid_distance(p_realm,ident,u.actor,instance)<=50;
       get diagnostics targets=row_count;
       if targets>0 then
         update aid_state set ready=t+make_interval(secs=>wait_s) where realm=p_realm and actor=ident;
       end if;
     end if;
   end if;
   if targets>0 then
     -- Only public handles or the caster's own party seats, never player IDs.
     select jsonb_build_object('sent',sum(z.offered),'links',jsonb_agg(coalesce(m.seat::text,l.handle::text) order by z.id))
       into result from aid_cast z
       left join members m on m.room=z.room and m.player=z.target
       left join street146.live l on z.realm='prod' and z.run is null and l.actor=z.target
       where z.realm=p_realm and z.caster=ident and z.spell=request_id;
   end if;
 end if;
 select jsonb_build_object('id',z.id,'hp',least(z.offered,maximum-health)) into outbox from aid_cast z
   where z.realm=p_realm and z.target=ident and z.run is not distinct from instance and z.received is null
     and z.at_time>t-interval '2 seconds' and health>0 and aid_distance(p_realm,z.caster,ident,instance)<=50
   order by at_time,z.id limit 1;
 if random()<.01 then
   delete from aid_strike where at_time<t-interval '2 minutes';
   delete from aid_cast where at_time<t-interval '2 minutes';
   delete from aid_state where seen<t-interval '2 minutes';
   delete from aid_score where not exists(select from combat_foe where life=aid_score.life and death is null)
     and not exists(select from rift where data->>'id'=aid_score.life::text and data->>'stage'='run');
 end if;
 return result||jsonb_build_object('incoming',outbox);
end $$;
revoke all on function party_d02_private.aid_distance(text,uuid,uuid,uuid),party_d02_private.aid_weights(jsonb,uuid),
 public.healing_sync(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.healing_sync(text,text,jsonb) to anon,authenticated;

do $migration$
declare fn regprocedure; body text;
begin
 -- The wand accepts the ordinary focus bonus. A staff consumes both hands.
 fn:='party_d02_private.combat_roll(jsonb,text,party_d02_private.combat_foe)'::regprocedure;
 body:=pg_get_functiondef(fn);
 if strpos(body,'when ''magia'' then 1.15')=0 then raise exception 'Requires party_krytyki_153'; end if;
 body:=replace(body,'damage:=damage+part*',
 $code$if i=1 and w.weapon in ('rozdzka_rosy','rozdzka_serca') then
      part:=part+1.15*mult*case save_data#>>'{equip,dystans}'
       when 'kula' then 4.5 when 'ksiega' then 9 when 'ksiega_grimuar' then 12 else 0 end;
    end if;
    -- Both spell and focus scale with the caster's clothes. Healing HP stay fixed.
    if w.weapon in ('rozdzka_rosy','rozdzka_serca','kostur_opiekuna','kostur_jutrzenki') then
      part:=part*(1+case when save_data#>>'{equip,zbroja}'='plaszcz_iskier' then .2 else 0 end
        - (select coalesce(sum(case when slot='zbroja' then .2 else .05 end),0)
           from unnest(array['zbroja','helm','buty']) slot
           join combat_gear g on g.item=save_data->'equip'->>slot and g.metal));
    end if;
    damage:=damage+part*$code$);
 if strpos(body,'ksiega_grimuar')=0 then raise exception 'Missing D04 combat_roll'; end if;
 execute body;
 fn:='public.party_combat_d04(text,text,jsonb)'::regprocedure;
 body:=replace(pg_get_functiondef(fn),'jsonb_object_agg(player::text,weight) as weights',
   'party_d02_private.aid_weights(jsonb_object_agg(player::text,weight),e.life) as weights');
 if strpos(body,'aid_weights(')=0 then raise exception 'Missing monster_exp_147'; end if;
 execute body;
 fn:='public.party_d07(text,text,uuid,jsonb)'::regprocedure;
 body:=replace(pg_get_functiondef(fn),'insert into combat_credit(realm,death_id,player,enemy_key,xp_weights)',
 $code$weights:=party_d02_private.aid_weights(weights,(s->>'id')::uuid);
      for hero in select to_jsonb(m.seat::text) from members m where m.room=p_room and weights ? m.player::text
         and squad ? m.seat::text and (squad->m.seat::text->>'hits')::int=0 loop
        squad:=jsonb_set(squad,array[hero#>>'{}','assisted'],'true');
      end loop;
      insert into combat_credit(realm,death_id,player,enemy_key,xp_weights)$code$);
 body:=replace(body,$old$and (squad->m.seat::text->>'hits')::int>0$old$,
    $new$and ((squad->m.seat::text->>'hits')::int>0 or squad->m.seat::text->>'assisted'='true')$new$);
 if strpos(body,'aid_weights(')=0 or strpos(body,'assisted''=''true')=0 then raise exception 'Missing boss_exp_147'; end if;
 execute body;
end $migration$;
commit;
