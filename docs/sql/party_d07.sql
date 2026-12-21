-- Party expeditions on PROD and TEST. D02, D04, D06 and D05 must exist. One lock per party.
begin;
create unlogged table if not exists party_d02_private.rift (
  room uuid primary key references party_d02_private.rooms(id) on delete cascade,
  data jsonb not null
);
alter table party_d02_private.rift enable row level security;
revoke all on party_d02_private.rift from public,anon,authenticated;

-- Same centreline and taper as bend() and danger() in src/astral/motion.ts.
create or replace function party_d02_private.tendril_contact(m jsonb, px float8, py float8)
returns boolean language plpgsql immutable strict set search_path=pg_catalog as $$
declare
  ox float8:=(m#>>'{to,x}')::float8; oy float8:=(m#>>'{to,y}')::float8;
  tx float8:=(m#>>'{target,x}')::float8-ox; ty float8:=(m#>>'{target,y}')::float8-oy;
  theta float8; along float8; across float8; anchor float8; u float8; v float8; bend float8;
begin
  if (m->>'attack')::int<>3 then return false; end if;
  for i in 0..6 loop
    theta:=atan2(ty,tx)+i*2*pi()/7;
    along:=(px-ox)*cos(theta)+(py-oy)*sin(theta);
    if along<0 or along>52 then continue; end if;
    across:=(py-oy)*cos(theta)-(px-ox)*sin(theta);
    anchor:=case when i=0 then sqrt(tx^2+ty^2) else 18+9*sin(i*3.93+(m->>'seq')::int*.58) end;
    u:=least(1,along/9);v:=greatest(0,(along-39)/13);
    bend:=u*u*(3-2*u)*(case when i%2=0 then 1 else -1 end)*
      (sin((along-anchor)*.163)*(3.85+1.23*cos(i*2.39+along*.29))+6*v*v*(3-2*v));
    if abs(across-bend)<=.72+1.83*power(1-along/52,.74::float8) then return true; end if;
  end loop;
  return false;
end $$;
revoke all on function party_d02_private.tendril_contact(jsonb,float8,float8) from public,anon,authenticated;

-- Flor uses one epoch per fight. Intervals are half-open. Never run a
-- client timer for damage or spawn one school per connected player.
create or replace function party_d02_private.flor_open(age_ms bigint)
returns boolean language sql immutable strict set search_path=pg_catalog as $$
  select age_ms>=7000 and age_ms%7000<5000
$$;

-- Compact shared positions in decimetres. Each slot is [x,y] or JSON null
-- until the next generation. Only called under the existing room lock.
create or replace function party_d02_private.flor_tick(s jsonb, squad jsonb, t bigint)
returns jsonb language plpgsql set search_path=pg_catalog as $$
declare
  epoch bigint:=coalesce((s->>'florAt')::bigint,t);
  wave int:=(t-epoch)/7000; born bigint:=epoch+7000*wave;
  fresh boolean:=wave<>coalesce((s->>'wave')::int,-1);
  heroes jsonb; target jsonb; origin jsonb; school jsonb:=s->'school'; v jsonb;
  dt float8; a float8; dx float8; dy float8; x float8; y float8; f float8; n int; j int;
begin
  if not fresh and (wave=0 or t-(s->>'schoolTick')::bigint<90) then return s; end if;
  select jsonb_agg(value order by key) into heroes from jsonb_each(squad)
    where (value->>'hp')::int>0 and t-(value->>'seen')::bigint<6000
      and (value->>'x')::float8^2+(value->>'y')::float8^2<=60^2;
  n:=coalesce(jsonb_array_length(heroes),0);
  if fresh then
    origin:=coalesce(s#>'{boss,to}','{"x":0,"y":0}'::jsonb);
    target:=coalesce(heroes->(wave%greatest(1,n)),origin);
    x:=(target->>'x')::float8;y:=(target->>'y')::float8;
    a:=atan2(y-(origin->>'y')::float8,x-(origin->>'x')::float8);
    x:=x-4*cos(a);y:=y-4*sin(a);
    f:=greatest(1,sqrt(x*x+y*y)/52);
    s:=s||jsonb_build_object('florAt',epoch,'wave',wave,'boss',jsonb_build_object(
      'seq',wave+1,'start',born,'attack',0,'from',origin,'to',jsonb_build_object('x',x/f,'y',y/f),
      'target',jsonb_build_object('x',target->'x','y',target->'y')));
    if wave=0 then return s; end if;
    select jsonb_agg(jsonb_build_array(round(550*cos(phi)),round(550*sin(phi))) order by slot) into school
      from (select slot,slot*2*pi()/13+wave*1.1 phi from generate_series(0,12) slot) positions;
  end if;
  dt:=least(0.45,(t-coalesce((s->>'schoolTick')::bigint,born))/1000.0);
  if n>0 and not fresh then
    for j in 0..12 loop
      v:=school->j;
      if v='null'::jsonb then continue; end if;
      target:=heroes->((j+wave)%n);
      x:=(v->>0)::float8;y:=(v->>1)::float8;
      a:=j*2*pi()/13+wave*1.1+0.0011*(t-born);
      dx:=10*(target->>'x')::float8+24*cos(a)-x;
      dy:=10*(target->>'y')::float8+24*sin(a)-y;
      f:=least(1,dt*(134+j%4*11)/greatest(1,sqrt(dx*dx+dy*dy)));
      school:=jsonb_set(school,array[j::text],jsonb_build_array(round(x+dx*f),round(y+dy*f)));
    end loop;
  end if;
  return s||jsonb_build_object('school',school,'schoolTick',t);
end $$;
revoke all on function party_d02_private.flor_tick(jsonb,jsonb,bigint),party_d02_private.flor_open(bigint) from public,anon,authenticated;

create or replace function public.party_d07(p_token text,p_realm text,p_room uuid,p_cmd jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog,party_d02_private,pg_temp as $$
declare
  chosen text; mask int; slotno int; tad jsonb; flor boolean;
  leech jsonb:=p_cmd->'leech'; lash jsonb; gain float8;
  who uuid; me members%rowtype; k text; leader bigint; total integer;
  op text:=p_cmd->>'op'; nowms bigint; s jsonb; old jsonb; squad jsonb; hero jsonb;
  x float8; y float8; rad float8; dmg float8; hp float8; applied float8; health float8;
  target jsonb; n integer; prev jsonb; pool jsonb; pack jsonb; lvl int; move int; idx int; angle float8; gate jsonb:=p_cmd->'gate';
begin
  if p_realm is null or p_realm not in ('prod','test') or octet_length(p_cmd::text)>512 or op is null
     or op not in ('read','open','enter','yes','no','step','leave','close') then return null; end if;
  select a.id into who from public._player_by_token(p_token) a;
  if who is null then return null; end if;
  select * into me from members where room=p_room and player=who and realm=p_realm;
  if not found then return null; end if;
  perform 1 from rooms where id=p_room and realm=p_realm for update;
  if not found then return null; end if;
  nowms:=floor(extract(epoch from clock_timestamp())*1000);
  k:=me.seat::text;
  select min(seat),count(*) into leader,total from members where room=p_room;
  select data into old from rift where room=p_room;
  s:=old;
  if (s->>'expires')::bigint<nowms then s:=null; end if;
  if s is null and op='open' and me.seat=leader and total>=2 and good_point(gate)
      and nowms-extract(epoch from me.moved)*1000<6000 and metres(me.pose,gate) between 49 and 504 then
    chosen:=(array['Oby','Gryzel','Flor'])[1+floor(random()*3)::int];
    s:=jsonb_build_object('id',gen_random_uuid(),'stage','gate','gate',gate,
      -- Draw once under the room lock. Low two bits select jungle for Flor, lava for both demons.
      'demon',chosen,
      'seed',floor(random()*2500000)::int*4+(case when chosen='Flor' then 2 else 0 end),'expires',nowms+600000);
  end if;
  if s is null then
    if old is not null then delete from rift where room=p_room; end if;
    return null;
  end if;
  if s->>'id' is distinct from p_cmd->>'id' then op:='read'; end if;
  if s->>'stage'='gate' and (total<2 or (op='close' and me.seat=leader)) then
    delete from rift where room=p_room; return null;
  end if;
  if s->>'stage'='gate' and op='enter' and total>=2 and metres(me.pose,s->'gate')<=16
     and nowms-extract(epoch from me.moved)*1000<3000 then
    select jsonb_object_agg(seat::text,'{}'::jsonb) into squad from members where room=p_room;
    s:=s||jsonb_build_object('stage','ask','end',nowms+15000,'squad',squad,'expires',nowms+600000);
  end if;
  squad:=s->'squad';
  if s->>'stage' in ('ask','run') then
    -- Freeze seats when the portal is entered, remove seats which left the room.
    select coalesce(jsonb_object_agg(m.seat::text,squad->m.seat::text),'{}') into squad
      from members m where m.room=p_room and squad ? m.seat::text;
  end if;
  if s->>'stage'='ask' then
    if squad ? k and nowms<(s->>'end')::bigint then
      if op='no' then squad:=squad-k;
      elsif op='yes' then squad:=jsonb_set(squad,array[k],'{"yes":true}'); end if;
    end if;
    select count(*) into n from jsonb_each(squad);
    if n<2 then
      s:=(s-'end'-'squad')||'{"stage":"gate"}';
    elsif nowms>=(s->>'end')::bigint or not exists(select from jsonb_each(squad) where value->>'yes' is null) then
      select jsonb_object_agg(key,jsonb_build_object('x',-1600,'y',0,'hp',100,'seen',nowms,'last',0,'hits',0))
        into squad from jsonb_each(squad);
      select least(60,round(avg((m.hero->>'level')::integer))::int) into lvl
        from members m where m.room=p_room and squad ? m.seat::text;
      hp:=(95+25*lvl)*n;
      -- Keep the first and last encounters. Occasionally leave a quiet stretch in the middle.
      select jsonb_agg(jsonb_build_object('hp',v,'max',v,'x',-1600+200*slot) order by slot) into pack
        from (select slot,6+lvl*3+floor(random()*5)::int v from generate_series(1,7) slot
              where slot<>case when ((s->>'seed')::int/4)%2=1 then 0 else 2+((s->>'seed')::int/8)%5 end) q;
      s:=s||jsonb_build_object('stage','run','expires',nowms+1800000,'max',hp,'hp',hp,'level',lvl,'mobs',pack);
    end if;
    if s->>'stage'='ask' then s:=jsonb_set(s,'{squad}',squad); end if;
  end if;
  if s->>'stage'='run' then
    hp:=(s->>'hp')::float8;
    flor:=coalesce(s->>'demon'='Flor',false);
    if flor and s?'florAt' then s:=flor_tick(s,squad,nowms); end if;
    hero:=squad->k;
    -- The room lock covers healing and damage. Consume the hit even at full HP.
    -- A short grace period lets a lost packet be retried after the next move starts.
    lash:=case when s#>>'{boss,attack}'='3' then s->'boss' else s->'lastLash' end;
    if coalesce(s->>'demon','Gryzel')='Gryzel' and op in ('step','leave') and hero is not null and hp>0 and lash is not null
       and leech->>'seq'=lash->>'seq' and coalesce((hero->>'drained')::int,0)<(lash->>'seq')::int
       and nowms-(lash->>'start')::bigint between 2050 and 5250
       and nowms-(hero->>'seen')::bigint<6000
       and (leech->>'before')::int>(leech->>'after')::int and (leech->>'after')::int>=0 then
      x:=(leech->>'x')::float8;y:=(leech->>'y')::float8;
      if sqrt((x-(hero->>'x')::float8)^2+(y-(hero->>'y')::float8)^2)
           <=6+least(3200,greatest(nowms-(hero->>'seen')::bigint,abs((hero->>'seen')::bigint-(lash->>'start')::bigint-2050)))*.040
         and tendril_contact(lash,x,y) then
        gain:=least(7::float8,greatest(0,(s->>'max')::float8-hp));
        hp:=hp+gain;
        s:=s||jsonb_build_object('absorbed',coalesce((s->>'absorbed')::float8,0)+gain);
        hero:=hero||jsonb_build_object('drained',lash->'seq');
        squad:=jsonb_set(squad,array[k],hero);
      end if;
    end if;
    if op='leave' then squad:=squad-k; end if;
    if hero is not null and op='step' then
      x:=(p_cmd->>'x')::float8; y:=(p_cmd->>'y')::float8;
      if x between -1640 and 74 and abs(y)<=105 and sqrt((x-(hero->>'x')::float8)^2+(y-(hero->>'y')::float8)^2)
              <= 6+least(20000,nowms-(hero->>'seen')::bigint)*0.040 then
        hero:=hero||jsonb_build_object('x',x,'y',y,'seen',nowms,'hp',greatest(0,(p_cmd->>'hp')::int));
        -- One sweep may catch several tadpoles. Clear slots idempotently,
        -- independently of the ordinary weapon queue. No kill/XP credits.
        if flor and s?'school' and p_cmd->>'wave'=s->>'wave' and (hero->>'hp')::int>0 then
          mask:=coalesce((p_cmd->>'catch')::int,0);
          for slotno in 0..12 loop
            tad:=s->'school'->slotno;
            if tad='null'::jsonb then continue; end if;
            rad:=(x-(tad->>0)::float8/10)^2+(y-(tad->>1)::float8/10)^2;
            if mask between 1 and 8191 and (mask & (1<<slotno))<>0 and rad<=75^2 then
              s:=jsonb_set(s,array['school',slotno::text],'null'::jsonb);
            elsif rad<=3^2 and coalesce((hero->>'slowed')::bigint,0)+750<=nowms then
              hero:=hero||jsonb_build_object('slowed',nowms+600);
            end if;
          end loop;
        end if;
        idx:=(p_cmd->>'idx')::int;
        -- The normal combat engine supplies post-mitigation contact.
        -- Sequence numbers survive retries. The room lock serializes both swords.
        if (p_cmd->>'seq')::int=(hero->>'last')::int+1 then
          dmg:=least(250,greatest(0,(p_cmd->>'damage')::float8));
          applied:=0;
          if idx=-1 and x*x+y*y<=75^2 and s?'boss' then
            -- One check for every contact, including spells and damage over time.
            if flor and not flor_open(nowms-(s->>'florAt')::bigint) then dmg:=dmg*.2; end if;
            applied:=least(hp,dmg);hp:=greatest(0,round((hp-applied)::numeric,6)::float8);
            if applied>0 then hero:=jsonb_set(hero,'{hits}',to_jsonb((hero->>'hits')::int+1)); end if;
          elsif idx>=0 and idx<jsonb_array_length(s->'mobs') and abs(x-(s->'mobs'->idx->>'x')::float8)<100 then
            health:=(s->'mobs'->idx->>'hp')::float8;
            applied:=least(dmg,health);
            s:=jsonb_set(s,array['mobs',idx::text,'hp'],to_jsonb(health-applied));
          end if;
          hero:=hero||jsonb_build_object('last',(p_cmd->>'seq')::int,'applied',applied);
        end if;
        squad:=jsonb_set(squad,array[k],hero);
      end if;
    end if;
    if hp=0 then
      s:=s-'school'-'schoolTick';
      s:=s||jsonb_build_object('stage','win','expires',nowms+120000,'at',nowms);
      insert into combat_credit(realm,death_id,player,enemy_key)
        select p_realm,(s->>'id')::uuid,m.player,coalesce(s->>'demon','Gryzel')||'|1|0|'||(s->>'id') from members m
         where m.room=p_room and (squad->m.seat::text->>'hits')::int>0
           and nowms-(squad->m.seat::text->>'seen')::bigint<60000;
    elsif squad='{}' then
      delete from rift where room=p_room; return null;
    elsif flor and s?'florAt' then
      null; -- already advanced before resolving contacts
    elsif coalesce((s#>>'{boss,start}')::bigint,0)+3150<=nowms then
      select count(*),(array_agg(value order by random()))[1] into n,target from jsonb_each(squad)
        where (value->>'hp')::int>0 and nowms-(value->>'seen')::bigint<6000
          and (value->>'x')::float8^2+(value->>'y')::float8^2<=54^2;
      -- The group sees the same one-off challenge. No attack or hit is
      -- accepted until it ends, even if a player already stands at the altar.
      if n>=2 and not (s?'boss' or s?'roar') then
        s:=s||jsonb_build_object('roar',nowms+180);
      elsif flor and n>=2 and nowms>=(s->>'roar')::bigint+2800 then
        s:=flor_tick(s,squad,nowms);
      elsif n>=(case when s?'boss' then 1 else 2 end)
          and (s?'boss' or nowms>=(s->>'roar')::bigint+2800) then
        pool:=s->'pool';
        if pool is null or pool='[]' then
          pool:=case when s->>'demon'='Oby' then '[0,1,2,3,4]'::jsonb else '[0,1,2,3,4,5,6]'::jsonb end;
        end if;
        select value::int into move from jsonb_array_elements_text(pool)
         where value::int<>coalesce((s#>>'{boss,attack}')::int,-1) order by random() limit 1;
        select coalesce(jsonb_agg(value),'[]') into pool from jsonb_array_elements(pool) where value::int<>move;
        prev:=coalesce(s#>'{boss,to}',jsonb_build_object('x',0,'y',0));
        x:=(target->>'x')::float8;y:=(target->>'y')::float8;
        angle:=atan2(y-(prev->>'y')::float8,x-(prev->>'x')::float8);
        if move=5 then angle:=angle+pi()/2; end if;
        rad:=case when s->>'demon'='Oby' then (array[-7,-16,0,-20,-12])[move+1]
          else (array[-5,12,0,-23,-15,-19,-4])[move+1] end;
        x:=x+cos(angle)*rad;y:=y+sin(angle)*rad;
        rad:=greatest(1,sqrt(x*x+y*y)/55);
        if s#>>'{boss,attack}'='3' then s:=s||jsonb_build_object('lastLash',s->'boss');
        else s:=s-'lastLash'; end if;
        s:=s||jsonb_build_object('pool',pool,'boss',jsonb_build_object(
          'seq',coalesce((s#>>'{boss,seq}')::int,0)+1,'start',nowms+200,'attack',move,
          'from',prev,'to',jsonb_build_object('x',x/rad,'y',y/rad),
          'target',jsonb_build_object('x',target->'x','y',target->'y')));
      end if;
    end if;
    s:=s||jsonb_build_object('hp',hp,'squad',squad);
  end if;
  if s->>'stage' in ('lost','win') and op='leave' then
    s:=jsonb_set(s,'{squad}',(s->'squad')-k);
    if s->'squad'='{}' then delete from rift where room=p_room; return null; end if;
  end if;
  if s is distinct from old then
    insert into rift(room,data) values(p_room,s) on conflict(room) do update set data=excluded.data;
  end if;
  return s||jsonb_build_object('now',nowms);
end $$;
revoke all on function public.party_d07(text,text,uuid,jsonb) from public,authenticated;
grant execute on function public.party_d07(text,text,uuid,jsonb) to anon;
commit;
