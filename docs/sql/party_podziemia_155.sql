-- Drużyna schodzi razem do jednego podziemia (fale III–V). Wgrywać PRZED publikacją gry.
-- Starsza gra działa dalej: kto stoi na ulicy, widzi pokonaną falę II, a nie wrogów spod ziemi.
-- Zapis graczy bez zmian: wspólne zabójstwa idą, jak dotąd, do dziennika „extra”.
-- Podmienia dokładne fragmenty żywych funkcji. Inna wersja którejkolwiek = błąd i brak zmian.
-- Test: scripts/tests/party-podziemia-sql.mjs.
begin;
-- Poziom, na którym toczy się walka: {map, w, h, lat, lon, dlat, dlon, bits}; bits = podłoga (1) i skała (0).
alter table party_d02_private.combat_site add column if not exists cave jsonb;

-- Czy bohater stoi tam, gdzie walczy ta grupa: na ulicy albo na tym samym poziomie tego samego podziemia.
create or replace function party_d02_private.in_place(pose jsonb, g party_d02_private.combat_site) returns boolean
language sql immutable set search_path='pg_catalog','party_d02_private','pg_temp' as $$
  select coalesce(case when g.cave is null then (pose->>'level')::numeric=0
    else (pose->>'level')::numeric=-g.wave and pose->>'cave'=g.site end,false)
$$;

create or replace function party_d02_private.good_cave(c jsonb) returns boolean
language plpgsql immutable set search_path='pg_catalog','party_d02_private','pg_temp' as $$
declare w int; h int; m float8;
begin
  if jsonb_typeof(c) is distinct from 'object' or c-array['map','w','h','lat','lon','dlat','dlon','bits']<>'{}'::jsonb
    or not good_point(c) or coalesce((c->'w')::text,'') !~ '^[1-9][0-9]$' or coalesce((c->'h')::text,'') !~ '^[1-9][0-9]$'
    or coalesce(c->>'map','') !~ '^loch:[a-z]+:[a-z]+:[0-9]{1,12}:-?[0-9.]{1,12}:-?[0-9.]{1,12}:p[3-5]$'
    or jsonb_typeof(c->'dlat') is distinct from 'number' or jsonb_typeof(c->'dlon') is distinct from 'number'
    or coalesce(c->>'bits','') !~ '^[0-9a-f]+$' then return false; end if;
  w:=(c->>'w')::int; h:=(c->>'h')::int;
  if length(c->>'bits')<>ceil(w*h/4.0) or abs((c->>'lat')::float8)>85 then return false; end if;
  -- Kratka ma 8 px mapy, czyli ok. 4,17 m w obu kierunkach.
  m:=(c->>'dlat')::float8*111195;
  if m not between 3.9 and 4.5 then return false; end if;
  m:=(c->>'dlon')::float8*111195*cos(radians((c->>'lat')::float8));
  return m between 3.9 and 4.5;
end $$;

-- Podłoga pod punktem, z zapasem na szerokość ciała (ułamek kratki).
create or replace function party_d02_private.cave_free(c jsonb, p jsonb, gap float8 default 0.2) returns boolean
language plpgsql immutable set search_path='pg_catalog','pg_temp' as $$
declare w int:=(c->>'w')::int; h int:=(c->>'h')::int; b text:=c->>'floor'; x float8; y float8; tx int; ty int;
begin
  x:=((p->>'lon')::float8-(c->>'lon')::float8)/(c->>'dlon')::float8;
  y:=((c->>'lat')::float8-(p->>'lat')::float8)/(c->>'dlat')::float8;
  for i in 0..(case when gap=0 then 0 else 3 end) loop
    tx:=floor(x+gap*case when i%2=0 then -1 else 1 end); ty:=floor(y+gap*case when i<2 then -1 else 1 end);
    if tx<0 or ty<0 or tx>=w or ty>=h or substr(b,ty*w+tx+1,1)<>'1' then return false; end if;
  end loop;
  return true;
end $$;

-- Prosta droga bez skały (wzrok, cios, strzał).
create or replace function party_d02_private.cave_line(c jsonb, a jsonb, b jsonb) returns boolean
language plpgsql immutable set search_path='pg_catalog','pg_temp' as $$
declare w int; h int; f text; x float8; y float8; dx float8; dy float8; n int; tx int; ty int;
begin
  if c is null then return true; end if;
  w:=(c->>'w')::int; h:=(c->>'h')::int; f:=c->>'floor';
  x:=((a->>'lon')::float8-(c->>'lon')::float8)/(c->>'dlon')::float8;
  y:=((c->>'lat')::float8-(a->>'lat')::float8)/(c->>'dlat')::float8;
  dx:=((b->>'lon')::float8-(a->>'lon')::float8)/(c->>'dlon')::float8;
  dy:=((a->>'lat')::float8-(b->>'lat')::float8)/(c->>'dlat')::float8;
  n:=greatest(1,least(400,ceil(sqrt(dx*dx+dy*dy)*4)));
  for i in 1..n-1 loop
    tx:=floor(x+dx*i/n); ty:=floor(y+dy*i/n);
    if tx<0 or ty<0 or tx>=w or ty>=h or substr(f,ty*w+tx+1,1)<>'1' then return false; end if;
  end loop;
  return true;
end $$;

-- Krok w stronę celu. Przy skale ślizga się wzdłuż niej, jak u jednego gracza.
create or replace function party_d02_private.cave_step(c jsonb, a jsonb, b jsonb) returns jsonb
language plpgsql immutable set search_path='pg_catalog','party_d02_private','pg_temp' as $$
declare p jsonb;
begin
  if c is null or cave_free(c,b) then return b; end if;
  p:=jsonb_build_object('lat',a->'lat','lon',b->'lon');
  if cave_free(c,p) then return p; end if;
  p:=jsonb_build_object('lat',b->'lat','lon',a->'lon');
  if cave_free(c,p) then return p; end if;
  return a;
end $$;

do $grants$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='party_d02_private' and p.proname in ('in_place','good_cave','cave_free','cave_line','cave_step') loop
    execute format('revoke all on function %s from public,anon,authenticated',f);
  end loop;
end $grants$;

do $patch$
declare
  z record; def text; nowa text;
begin
  for z in select * from (values
    -- ---------- party_d02: pozycja pod ziemią (poziom -3…-5 i klucz podziemia)
    (1,'public','party_d02',$a$'attackAngle','attacks'] = '{}'::jsonb$a$,$b$'attackAngle','attacks','cave'] = '{}'::jsonb$b$),
    (2,'public','party_d02',$a$and xy->'level' in ('-1'::jsonb,'0'::jsonb,'1'::jsonb)$a$,
$b$and xy->'level' in ('-1'::jsonb,'0'::jsonb,'1'::jsonb,'-3'::jsonb,'-4'::jsonb,'-5'::jsonb)
      and case when xy->'level' in ('-3'::jsonb,'-4'::jsonb,'-5'::jsonb)
        then coalesce(xy->>'cave','') ~ '^(ulica|scenka):[a-zA-Z0-9._:,/|+-]{1,140}$' else not (xy ? 'cave') end$b$),
    -- ---------- boss_life: najsilniejszy także spośród tych, którzy zeszli
    (3,'party_d02_private','boss_life',$a$(m.pose->>'level')::numeric=0$a$,$b$(m.pose->>'level')::numeric in (0,-3,-4,-5)$b$),
    -- ---------- form_spawn: pod ziemią miejsca wybiera plan komnat
    (4,'party_d02_private','form_spawn',$a$  select * into strict g from combat_site where id=new.site_id;$a$,
$b$  select * into strict g from combat_site where id=new.site_id;
  if g.cave is not null then return new; end if;$b$),
    -- ---------- combat_tick
    (4.5,'party_d02_private','combat_tick',$a$last_pos jsonb; step_m float8;$a$,$b$last_pos jsonb; stepped jsonb; step_m float8;$b$),
    (5,'party_d02_private','combat_tick',$a$      and (m.pose->>'level')::numeric=0 and metres(m.pose,coalesce(e.leash_origin,e.origin))$a$,
$b$      and in_place(m.pose,g) and (g.cave is null or (e.mode in ('chase','windup') and m.seat=e.target) or cave_line(g.cave,e.pos,m.pose))
      and metres(m.pose,coalesce(e.leash_origin,e.origin))$b$),
    (6,'party_d02_private','combat_tick',$a$if victim is not null and d<=reach+1 and ms-e.ready<=1000 then$a$,
$b$if victim is not null and d<=reach+1 and ms-e.ready<=1000 and cave_line(g.cave,e.pos,dest) then$b$),
    (7,'party_d02_private','combat_tick',$a$e.pos:=case when metres(e.pos,e.origin)<1 then e.origin else towards(e.pos,e.origin,dt*6) end;$a$,
$b$e.pos:=case when metres(e.pos,e.origin)<1 then e.origin else cave_step(g.cave,e.pos,towards(e.pos,e.origin,dt*6)) end;$b$),
    (8,'party_d02_private','combat_tick',$a$elsif d>reach then$a$,$b$elsif d>reach or not cave_line(g.cave,e.pos,dest) then$b$),
    (9,'party_d02_private','combat_tick',$a$e.pos:=towards(e.pos,dest,least(d-reach+0.25,step_m));$a$,
$b$e.pos:=cave_step(g.cave,e.pos,towards(e.pos,dest,case when d>reach then least(d-reach+0.25,step_m) else step_m end));$b$),
    (10,'party_d02_private','combat_tick',$a$      e.pos:=formation_point(g,e.life,e.kind,e.pos,last_pos,
        case when e.mode='chase' then dest end,
        case when e.mode='chase' then step_m else dt*6 end);$a$,
$b$      stepped:=e.pos;
      e.pos:=formation_point(g,e.life,e.kind,e.pos,last_pos,
        case when e.mode='chase' then dest end,
        case when e.mode='chase' then step_m else dt*6 end);
      if g.cave is not null and not cave_free(g.cave,e.pos) then e.pos:=stepped; end if;$b$),
    -- ---------- party_combat_d04
    (12,'public','party_combat_d04',$a$array['wave','lat','lon','enemies','grate']$a$,$b$array['wave','lat','lon','enemies','grate','cave']$b$),
    (13,'public','party_combat_d04',$a$amount numeric; next_ready bigint;$a$,$b$lv int; vw int; cave_map jsonb; amount numeric; next_ready bigint;$b$),
    (14,'public','party_combat_d04',$a$  if pose_self is null or (pose_self->>'level')::numeric<>0 then return denied; end if;$a$,
$b$  -- 0 = ulica, -3…-5 = poziom wspólnego podziemia pod wejściem tej grupy.
  lv:=(pose_self->>'level')::int;
  if lv is null or lv not in (0,-3,-4,-5) or (lv<0 and pose_self->>'cave' is distinct from site_key) then return denied; end if;$b$),
    (15,'public','party_combat_d04',$a$metres(spawn,center_pt)>60$a$,$b$metres(spawn,center_pt)>(case when lv<0 then 400 else 60 end)$b$),
    (16,'public','party_combat_d04',$a$    if metres(pose_self,center_pt)>180 or (g.id is not null and metres(g.center_pt,center_pt)>10) then return denied; end if;$a$,
$b$    if lv<0 then
      cave_map:=p_cmd->'cave';
      if g.id is null or (g.cave is null and g.wave>2) then return denied; end if;
      if wave_no<>-lv or not good_cave(cave_map) or metres(pose_self,center_pt)>50 then return invalid; end if;
      -- Dopełnienie zerami jest na końcu, więc pierwsze w*h znaków to kolejne wiersze planu.
      cave_map:=cave_map-'bits'||jsonb_build_object('floor',left((select string_agg((('x'||c)::bit(4))::text,'' order by o)
        from regexp_split_to_table(cave_map->>'bits','') with ordinality t(c,o)),(cave_map->>'w')::int*(cave_map->>'h')::int));
      if exists(select from jsonb_array_elements(roster) v where not cave_free(cave_map,v)) then return invalid; end if;
    elsif metres(pose_self,center_pt)>180 or (g.id is not null and metres(g.center_pt,center_pt)>10) then return denied; end if;$b$),
    (17,'public','party_combat_d04',$a$    elsif wave_no=g.wave then$a$,$b$    elsif lv=0 and g.cave is not null then
      err:='wave'; roster:=null; -- zeszli już pod ziemię, ulica nie woła następnych
    elsif wave_no=g.wave then$b$),
    (18,'public','party_combat_d04',$a$elsif g.family='glut' and wave_no>1 and$a$,$b$elsif g.family='glut' and wave_no>1 and lv=0 and$b$),
    (19,'public','party_combat_d04',$a$set wave=wave_no,rank=wave_no,next_at=null,$a$,$b$set wave=wave_no,rank=wave_no,cave=case when lv<0 then cave_map end,next_at=null,$b$),
    (20,'public','party_combat_d04',$a$    (m.pose->>'level')::numeric=0 and metres(m.pose,g.center_pt)<=200;
  nearby:=driver is not null;$a$,
$b$    (m.pose->>'cave'=g.site or ((m.pose->>'level')::numeric=0 and metres(m.pose,g.center_pt)<=200));
  -- Kto właśnie schodzi, przez chwilę nie ma pozycji. Nie zamykaj mu wydarzenia.
  nearby:=driver is not null or ((g.cave is not null or (g.wave=2 and g.next_at is not null)) and exists(
    select from members m where m.room=rid and m.player<>actor and m.pose is null and m.moved>=t-interval '20 seconds'));$b$),
    (21,'public','party_combat_d04',$a$    if nearby and metres(pose_self,g.center_pt)>200 then return denied;$a$,
$b$    if lv<0 or (nearby and metres(pose_self,g.center_pt)>200) then return denied;$b$),
    (22,'public','party_combat_d04',$a$  elsif metres(pose_self,g.center_pt)>200 then return denied;
  else
    perform combat_tick(g,ms,cutoff);$a$,
$b$  elsif lv=0 and metres(pose_self,g.center_pt)>200 then return denied;
  elsif in_place(pose_self,g) then
    perform combat_tick(g,ms,cutoff);$b$),
    (23,'public','party_combat_d04',$a$elsif e.wave<>g.wave or ms-(p_cmd->>'at')$a$,$b$elsif e.wave<>g.wave or not in_place(pose_self,g) or ms-(p_cmd->>'at')$b$),
    (24,'public','party_combat_d04',$a$where m.room=rid and m.moved>=cutoff and (m.pose->>'level')::numeric=0
              and metres(m.pose,e.pos)<=200$a$,$b$where m.room=rid and m.moved>=cutoff and in_place(m.pose,g)
              and metres(m.pose,e.pos)<=(case when g.cave is null then 200 else 400 end)$b$),
    (25,'public','party_combat_d04',$a$  select * into g from combat_site where id=g.id;
  select jsonb_agg($a$,$b$  select * into g from combat_site where id=g.id;
  -- Kto został na ulicy albo na wyższym poziomie, widzi swoją falę już pokonaną.
  vw:=case when g.cave is null then g.wave when lv=0 then 2 else least(g.wave,-lv) end;
  select jsonb_agg($b$),
    (26,'public','party_combat_d04',$a$from combat_foe f where f.site_id=g.id and f.wave=g.wave;$a$,$b$from combat_foe f where f.site_id=g.id and f.wave=vw;$b$),
    (27,'public','party_combat_d04',$a$'version',g.version,'wave',g.wave,$a$,$b$'version',g.version,'wave',vw,$b$),
    (28,'public','party_combat_d04',$a$'rank',g.rank,'closed',g.closed,'driver',driver,'nextAt',g.next_at,'enemies',result,'ack',ack)$a$,
$b$'rank',case when vw=g.wave then g.rank else vw end,'closed',g.closed and (lv=0 or vw=g.wave),'driver',driver,
    'nextAt',case when vw=g.wave then g.next_at else coalesce(g.next_at,ms) end,'enemies',result,'ack',ack)
    -- Dla schodzących później: które podziemie i na którym poziomie są pozostali.
    ||case when g.cave is null then '{}'::jsonb else jsonb_build_object('cave',jsonb_build_object('map',g.cave->'map',
      'level',case when g.next_at is not null and not exists(select from members m where m.room=rid and m.moved>=cutoff and in_place(m.pose,g))
        then g.wave+1 else g.wave end)) end$b$)
  ) t(nr,ns,fn,stare,nowe) order by nr loop
    select pg_get_functiondef(p.oid) into strict def from pg_proc p join pg_namespace n on n.oid=p.pronamespace
      where n.nspname=z.ns and p.proname=z.fn;
    nowa:=replace(def,z.stare,z.nowe);
    if (length(def)-length(replace(def,z.stare,'')))<>length(z.stare) then
      raise exception 'Inna wersja funkcji %: fragment %',z.fn,z.nr; end if;
    execute nowa;
  end loop;
end $patch$;
commit;
