-- D07. Run once after D02-D06, as the same owner. No change to public RPCs.
-- D04 serializes starts, movement and hits with the existing room lock.
begin;
set local search_path = pg_catalog, party_d02_private, pg_temp;

-- Keep the original aggro centre even if we assign a distinct resting place.
alter table party_d02_private.combat_foe add column leash_origin jsonb;

-- Source of scales: Slime.ts. Verified against promienM in party-spacing.mjs.
create function party_d02_private.foot_m(k text) returns float8
language sql immutable strict set search_path='' as $$
  select 1.55::float8 * case
    when k in ('rdzawiec', 'gacek') then 0.7
    when k in ('szczur') then 0.75
    when k in ('blob', 'dachowiec', 'pniak', 'licho') then 0.8
    when k in ('kominiarz', 'gekon_cierniowy', 'krasnolud_wartownik', 'krasnolud_kusznik') then 0.85
    when k in ('bagniak', 'piaskowy_szczypiec') then 0.9
    when k in ('waz_pnaczowy', 'krasnolud_majster', 'rabus_zabijaka', 'rabus_rewolwerowiec') then 0.95
    when k in ('wodnik', 'jezozwierz', 'kozica', 'krasnolud_wodz') then 1.05
    when k in ('rabus_herszt', 'kajman_mulowy') then 1.08
    when k in ('zebatkowy_zuk', 'skrzyniak', 'dzik', 'szpon_stepowy') then 1.1
    when k in ('kajman_stary') then 1.18
    when k in ('szronowy_upior') then 1.2
    when k in ('elzet') then 1.25
    when k in ('warg') then 1.3
    when k in ('trzcinowy_lowca', 'baba_wodna') then 1.35
    when k in ('starsza_driada', 'poludnica') then 1.4
    when k in ('szczurzy_krol', 'szeroki_bagniak', 'kamiennik', 'duzy_szczypiec') then 1.5
    when k in ('stary_kopacz', 'debowiec') then 1.6
    when k in ('nakrecany_taran', 'niedzwiedz', 'borowy', 'tkaczka') then 1.7
    when k in ('herszt', 'rurowy_golem') then 1.8
    when k in ('wielki_glut', 'koziol', 'wielki_herszt', 'upior', 'stary_debowiec', 'stary_niedzwiedz') then 1.9
    else 1 end
$$;

-- Work in a local east/north frame. A move samples the arc about the hero
-- first, so that a free flank still permits a melee hit. Cap both the search
-- and the speed. Other active sites in this party are obstacles, never moved.
create function party_d02_private.formation_point(
  g combat_site, who uuid, species text, goal jsonb, prev jsonb, victim jsonb, budget float8
) returns jsonb language plpgsql set search_path=pg_catalog,party_d02_private,pg_temp as $$
declare
  lat float8 := (goal->>'lat')::float8;
  lon float8 := (goal->>'lon')::float8;
  east float8 := 111195*cos(radians(lat));
  foot float8 := foot_m(species);
  px float8; py float8; cx float8; cy float8; radius float8; heading float8;
  xs float8[]; ys float8[]; gaps float8[];
  n int; x float8; y float8; angle float8; len float8; quality float8;
  best float8 := -1; bx float8 := 0; best_y float8 := 0;
  arc boolean := victim is not null;
  candidate jsonb; limit_m float8 := least(12,budget);
begin
  if abs(east)<0.01 then return goal; end if;
  select array_agg(dx),array_agg(dy),array_agg(space_m*space_m) into xs,ys,gaps
  from (
    select degrees(atan2(sin(theta),cos(theta)))*east dx,
      ((f.pos->>'lat')::float8-lat)*111195 dy, foot+foot_m(f.kind)+1.5 space_m
    from combat_site s join combat_foe f on f.site_id=s.id and f.wave=s.wave
    cross join lateral (select radians((f.pos->>'lon')::float8-lon) theta) a
    where s.room=g.room and f.death is null and f.life<>who
      and abs((s.center_pt->>'lat')::float8-lat)<0.002
      and abs((f.pos->>'lat')::float8-lat)<0.00022
      and metres(f.pos,goal)<limit_m+8
    order by metres(f.pos,goal),s.site,f.slot limit 40
  ) near_foes;
  n:=coalesce(cardinality(xs),0);
  if n=0 then return goal; end if;
  if prev is not null then
    angle:=radians((prev->>'lon')::float8-lon);
    px:=degrees(atan2(sin(angle),cos(angle)))*east;
    py:=((prev->>'lat')::float8-lat)*111195;
  end if;
  if arc then
    angle:=radians((victim->>'lon')::float8-lon);
    cx:=degrees(atan2(sin(angle),cos(angle)))*east;
    cy:=((victim->>'lat')::float8-lat)*111195;
    radius:=sqrt(cx*cx+cy*cy);
    heading:=atan2(-cy,-cx);
  end if;
  for i in 0..72 loop
    if i=0 then x:=0; y:=0;
    elsif not arc and prev is not null then
      -- Return along a fan pointing home. Never drift away or orbit a blocked slot.
      exit when i>10;
      angle:=atan2(-py,-px)+ceil(i/2.0)*0.22*case when i%2=0 then -1 else 1 end;
      len:=least(budget,sqrt(px*px+py*py))*cos(ceil(i/2.0)*0.22);
      x:=px+len*cos(angle); y:=py+len*sin(angle);
    elsif arc and i<=24 then
      angle:=heading+ceil(i/2.0)*least(0.26,1.35/greatest(1,radius))*
        case when i%2=0 then -1 else 1 end;
      x:=cx+radius*cos(angle); y:=cy+radius*sin(angle);
    else
      -- Golden angle breaks ties for identical spawns and collinear approaches.
      angle:=i*2.399963229728653;
      len:=least(limit_m,case when i<=16 then 2*foot+1.53
        else (2*foot+1.53)*sqrt(i/16.0) end);
      x:=len*cos(angle); y:=len*sin(angle);
    end if;
    if i>0 and x*x+y*y>limit_m*limit_m+0.001 then continue; end if;
    if i>0 and prev is not null then
      len:=sqrt((x-px)^2+(y-py)^2);
      if len>budget then
        x:=px+(x-px)*budget/len; y:=py+(y-py)*budget/len;
      end if;
      if arc and (x-cx)^2+(y-cy)^2<1.8^2 then continue; end if;
    end if;
    quality:=1;
    for j in 1..n loop
      quality:=least(quality,((x-xs[j])^2+(y-ys[j])^2)/gaps[j]);
      exit when quality<=best;
    end loop;
    if quality<=best then continue; end if;
    if i=0 and quality>=0.99999 then return goal; end if;
    if abs(lat+y/111195)>90 then continue; end if;
    if prev is null then
      angle:=radians(lon+x/east);
      candidate:=jsonb_build_object('lat',lat+y/111195,'lon',degrees(atan2(sin(angle),cos(angle))));
      if metres(candidate,g.center_pt)>60 then continue; end if;
    end if;
    best:=quality; bx:=x; best_y:=y;
    exit when quality>=0.99999;
  end loop;
  if bx=0 and best_y=0 then return goal; end if;
  angle:=radians(lon+bx/east);
  return jsonb_build_object('lat',lat+best_y/111195,'lon',degrees(atan2(sin(angle),cos(angle))));
end $$;

create function party_d02_private.form_spawn() returns trigger
language plpgsql set search_path=pg_catalog,party_d02_private,pg_temp as $$
declare g combat_site;
begin
  select * into strict g from combat_site where id=new.site_id;
  new.pos:=formation_point(g,new.life,new.kind,new.pos,null,null,12);
  if new.pos<>new.origin then
    new.leash_origin:=new.origin;
    new.origin:=new.pos;
  end if;
  return new;
end $$;
create trigger combat_formation before insert on party_d02_private.combat_foe
for each row execute function party_d02_private.form_spawn();

create or replace function party_d02_private.combat_tick(g combat_site, ms bigint, cutoff timestamptz)
returns void language plpgsql set search_path=pg_catalog,party_d02_private,pg_temp as $$
declare
  e combat_foe; k combat_kind; victim bigint; dest jsonb; d float8;
  last_pos jsonb; step_m float8;
  dt float8 := least(0.5,(ms-g.tick)/1000.0);
  role_def jsonb; tier jsonb; reach float8; changed boolean := false;
begin
  if ms-g.tick<180 then return; end if;
  select data->(g.rank::text) into tier from combat_rule where name='RANGI';
  for e in select * from combat_foe where site_id=g.id and wave=g.wave and death is null order by slot loop
    last_pos:=e.pos;
    select * into k from combat_kind where kind=e.kind;
    select data->(case when g.rank=1 then 'bazowa' else e.role_name end) into role_def
      from combat_rule where name='ROLE';
    reach := case when e.role_name in ('kusznik','miotacz') then 22 else 6 end;
    -- Keep windup locked. Otherwise prefer the most recent attacker, then nearest seat.
    select m.seat,m.pose,metres(m.pose,e.pos) into victim,dest,d from members m
      where m.room=g.room and m.moved>=cutoff and m.pose is not null
      and (m.pose->>'level')::numeric=0 and metres(m.pose,coalesce(e.leash_origin,e.origin))<=(role_def->>'poscigM')::int+reach
      and (e.mode<>'windup' or m.seat=e.target)
      order by (select max(h.ms) from combat_hit h where h.life=e.life and h.player=m.player
        and h.amount>0 and h.ms>=combat_tick.ms-5000) desc nulls last,metres(m.pose,e.pos),m.seat limit 1;
    if e.mode='windup' and ms<e.ready then continue; end if;
    if e.mode='windup' then
      if victim is not null and d<=reach+1 and ms-e.ready<=1000 then
        e.strike:=jsonb_build_object('seq',coalesce((e.strike->>'seq')::int,0)+1,
          'seat',victim,'at',ms,'damage',round(k.damage*(tier->>'cios')::numeric*(role_def->>'cios')::numeric,2));
      end if;
      e.ready:=ms+round(1200*(tier->>'odpoczynek')::numeric);
      e.mode:='recover';
    elsif victim is null then
      if e.mode='idle' and e.pos=e.origin then continue; end if;
      e.mode:='idle';
      e.pos:=case when metres(e.pos,e.origin)<1 then e.origin else towards(e.pos,e.origin,dt*6) end;
    elsif d>reach then
      e.mode:='chase';
      step_m:=dt*k.speed/1.92*(tier->>'tempo')::numeric*(role_def->>'tempo')::numeric;
      e.pos:=towards(e.pos,dest,least(d-reach+0.25,step_m));
    elsif ms>=e.ready then
      e.mode:='windup';
      e.ready:=ms+700;
    else
      continue;
    end if;
    -- Never move a committed windup, its target, or a strike during recovery.
    if e.mode in ('chase','idle') and last_pos<>e.pos then
      e.pos:=formation_point(g,e.life,e.kind,e.pos,last_pos,
        case when e.mode='chase' then dest end,
        case when e.mode='chase' then step_m else dt*6 end);
    end if;
    update combat_foe set target=victim,pos=e.pos,mode=e.mode,ready=e.ready,strike=e.strike where life=e.life;
    changed:=true;
  end loop;
  if changed then update combat_site set tick=ms,version=version+1 where id=g.id; end if;
end $$;

revoke all on function party_d02_private.foot_m(text),
  party_d02_private.formation_point(combat_site,uuid,text,jsonb,jsonb,jsonb,float8),
  party_d02_private.form_spawn(),party_d02_private.combat_tick(combat_site,bigint,timestamptz)
  from public,anon,authenticated;
commit;
