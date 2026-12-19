-- D04 after D02, before D06. Apply once as migration owner.
begin;
set local search_path = pg_catalog, party_d02_private, pg_temp;
create table party_d02_private.combat_credit(
  realm text not null, death_id uuid not null, player uuid not null,
  enemy_key text not null, created_at timestamptz not null default now(),
  primary key(realm,death_id,player)
);
create index combat_credit_player on combat_credit(realm,player,created_at);
create table party_d02_private.combat_kind(
  kind text primary key, hp numeric, speed numeric, damage numeric, resist jsonb
);
create table party_d02_private.combat_weapon(
  weapon text primary key, lo int, hi int, skill text, element text, delay numeric,
  reach numeric, grip text, training int, required int, power int
);
create table party_d02_private.combat_level(lvl int primary key, xp bigint, points bigint);
create table party_d02_private.combat_rule(name text primary key, data jsonb);
-- BEGIN catalog
insert into party_d02_private.combat_kind values
  ('glut',10,38,1,'{"ogien":0.5,"mroz":1.5}'),
  ('wielki_glut',60,33,2,'{"ogien":0.5,"mroz":1.5}'),
  ('bandyta',20,64,1,'{}'),
  ('driada',10,36,1,'{"ogien":1.75,"mroz":0.75}'),
  ('zombie',13,32,1,'{"ogien":1.5,"swiatlo":1.5,"mroz":0}'),
  ('szkielet',10,40,1,'{"fizyczny":0.75,"swiatlo":2,"mroz":0,"ogien":0.25}'),
  ('wojownik',20,44,1,'{}'),
  ('herszt',45,40,2,'{}'),
  ('koziol',240,30,2,'{"fizyczny":0.8,"ogien":0.5,"mroz":0.5,"piorun":1.5}'),
  ('wielki_herszt',120,38,2,'{}'),
  ('blob',5,46,1,'{"piorun":2,"ogien":0.5,"mroz":1.5}'),
  ('wodnik',30,30,1,'{"piorun":1.75,"ogien":0.5,"mroz":1.5}'),
  ('smok',200,34,2,'{}'),
  ('wilk',10,44,2,'{"mroz":0.5,"ogien":1.25}'),
  ('elzet',100,40,1,'{}'),
  ('duch',14,36,1,'{"fizyczny":0.8,"swiatlo":2,"magia":1.25,"mroz":0.5}'),
  ('upior',90,34,2,'{"fizyczny":0.6,"swiatlo":2,"magia":1.25,"mroz":0.5}'),
  ('szczur',6,44,1,'{}'),
  ('szczurzy_krol',55,36,2,'{}'),
  ('kopacz',16,30,2,'{}'),
  ('stary_kopacz',60,28,3,'{}'),
  ('pajak',12,40,2,'{}'),
  ('kominiarz',12,36,1,'{}'),
  ('rdzawiec',5,40,1,'{}'),
  ('zebatkowy_zuk',30,24,3,'{}'),
  ('nakrecany_taran',80,26,5,'{}'),
  ('gacek',4,48,1,'{}'),
  ('dachowiec',9,50,1,'{}'),
  ('rurowy_golem',110,20,6,'{}'),
  ('skrzyniak',40,32,3,'{}'),
  ('starsza_driada',45,26,3,'{"ogien":1.75,"mroz":0.75}'),
  ('debowiec',50,20,4,'{"ogien":1.5,"fizyczny":0.8}'),
  ('stary_debowiec',110,18,6,'{"ogien":1.5,"fizyczny":0.8}'),
  ('niedzwiedz',70,34,5,'{"mroz":0.75}'),
  ('stary_niedzwiedz',140,32,7,'{"mroz":0.75}'),
  ('bagniak',14,30,2,'{"piorun":1.75,"ogien":0.75}'),
  ('szeroki_bagniak',60,26,4,'{"piorun":1.75,"ogien":0.75}'),
  ('pniak',9,30,1,'{"ogien":1.75}'),
  ('dzik',22,34,3,'{}'),
  ('gekon_cierniowy',12,34,2,'{"mroz":1.5,"ogien":0.75}'),
  ('jezozwierz',26,28,3,'{"ogien":1.25}'),
  ('kamiennik',70,20,6,'{"fizyczny":0.75,"piorun":1.5,"mroz":0.75}'),
  ('kozica',20,36,3,'{"mroz":0.75}'),
  ('szpon_stepowy',24,40,3,'{"mroz":1.25}'),
  ('sep',16,34,3,'{"piorun":1.5}'),
  ('sniezny_wilk',12,36,2,'{"mroz":0.5,"ogien":1.5}'),
  ('waz_pnaczowy',18,32,3,'{"mroz":1.5}'),
  ('trzcinowy_lowca',40,26,4,'{"piorun":1.5,"mroz":1.25}'),
  ('krab_brzegowy',22,26,3,'{"piorun":1.5}'),
  ('szronowy_upior',50,20,4,'{"mroz":0,"ogien":1.75,"swiatlo":1.5,"fizyczny":0.75}'),
  ('krasnolud_wartownik',34,28,3,'{"ogien":0.6,"piorun":1.4}'),
  ('krasnolud_kusznik',24,26,3,'{"ogien":0.6,"piorun":1.4}'),
  ('krasnolud_majster',85,24,5,'{"ogien":0.5,"piorun":1.5}'),
  ('krasnolud_wodz',210,26,6,'{"ogien":0.5,"piorun":1.4,"fizyczny":0.9}'),
  ('rabus_zabijaka',32,30,3,'{"mroz":1.3}'),
  ('rabus_rewolwerowiec',22,26,3,'{"mroz":1.3,"piorun":1.3}'),
  ('rabus_dynamitard',70,24,4,'{"ogien":0.5,"mroz":1.4}'),
  ('rabus_herszt',200,26,6,'{"ogien":0.7,"mroz":1.3,"fizyczny":0.9}'),
  ('kajman_straznik',36,27,3,'{"mroz":1.4,"piorun":1.3}'),
  ('kajman_harpunnik',24,25,4,'{"mroz":1.4,"piorun":1.3}'),
  ('kajman_mulowy',80,24,5,'{"mroz":1.4,"piorun":1.4,"fizyczny":0.9}'),
  ('kajman_stary',220,25,6,'{"mroz":1.3,"piorun":1.3,"fizyczny":0.85}'),
  ('goracznik',30,26,4,'{"ogien":0,"mroz":1.75}'),
  ('borowy',260,24,6,'{"ogien":1.5,"mroz":0.75}'),
  ('baba_wodna',200,24,5,'{"piorun":1.5,"ogien":0.75}'),
  ('poludnica',180,30,6,'{"ogien":0.5,"mroz":1.5,"swiatlo":0.75}'),
  ('licho',90,38,3,'{"swiatlo":1.75,"fizyczny":0.9}'),
  ('piaskowy_szczypiec',14,30,2,'{"mroz":1.5,"ogien":0.75}'),
  ('duzy_szczypiec',60,26,4,'{"mroz":1.5,"ogien":0.75}'),
  ('tkaczka',50,34,3,'{}'),
  ('warg',32,40,4,'{"mroz":0.5,"ogien":1.25}');
insert into party_d02_private.combat_weapon values
  ('buzdygan',12,14,'miecz','fizyczny',1.7,1.12,'mlot',5,1,1),
  ('dlugi_luk',11,12,'luk','fizyczny',1,1,'',7,1,1),
  ('excalibur',26,27,'miecz','swiatlo',1,1,'',5,10,7),
  ('gromowladny',15,17,'miecz','piorun',1,1,'',6,8,1),
  ('kamien_na_sznurku',8,9,'miecz','fizyczny',1,1,'lina',1,1,1),
  ('karabela_damascenska',23,24,'miecz','fizyczny',1,1,'',12,1,1),
  ('karabin_trybunal',24,26,'luk','fizyczny',1,1,'',12,1,1),
  ('kijek_jakosc0',3,5,'miecz','fizyczny',1,1,'',1,1,1),
  ('kijek',4,6,'miecz','fizyczny',1,1,'',1,1,1),
  ('kijek_jakosc2',5,7,'miecz','fizyczny',1,1,'',1,1,1),
  ('kijek_jakosc3',6,8,'miecz','fizyczny',1,1,'',1,1,1),
  ('kijek_jakosc4',7,9,'miecz','fizyczny',1,1,'',1,1,1),
  ('kilof',5,6,'miecz','fizyczny',1,1,'',1,1,1),
  ('kostur_krysztalowy',9,11,'magia','magia',1,1,'',4,1,1),
  ('kusza',15,17,'luk','fizyczny',1,1,'',10,1,1),
  ('luk',6,8,'luk','fizyczny',1,1,'',1,1,1),
  ('luk_marcina',6,8,'luk','fizyczny',1,1,'',1,1,1),
  ('luk_refleksyjny',8,9,'luk','fizyczny',1,1,'',5,1,1),
  ('luk_rekruta',2,3,'luk','fizyczny',1,1,'',1,1,1),
  ('miecz_dwureczny',17,20,'miecz','fizyczny',1.35,1.32,'miecz',8,1,1),
  ('miecz_mosiezny',8,9,'miecz','fizyczny',1,1,'',4,1,1),
  ('miecz_rekruta',2,3,'miecz','fizyczny',1,1,'',1,1,1),
  ('mlot_burzowy',21,25,'miecz','piorun',1.7,1.12,'mlot',12,1,1),
  ('mlot_dwureczny',21,25,'miecz','fizyczny',1.7,1.12,'mlot',10,1,1),
  ('mlot_kowalski',14,15,'miecz','fizyczny',1.7,1.12,'mlot',6,1,1),
  ('pistolet_parowy',21,23,'luk','fizyczny',1,1,'',12,1,1),
  ('prosty_miecz_2h',11,12,'miecz','fizyczny',1.35,1.32,'miecz',4,1,1),
  ('rope_dart',11,12,'miecz','fizyczny',1,1,'lina',1,1,1),
  ('rozdzka',6,8,'magia','magia',1,1,'',1,1,1),
  ('rozdzka_szkolna',2,3,'magia','magia',1,1,'',1,1,1),
  ('rycerski',18,20,'miecz','fizyczny',1,1,'',10,1,1),
  ('siekiera',5,6,'miecz','fizyczny',1,1,'',1,1,1),
  ('stalowy_jakosc0',7,10,'miecz','fizyczny',1,1,'',5,1,1),
  ('stalowy',8,11,'miecz','fizyczny',1,1,'',5,1,1),
  ('stalowy_jakosc2',9,12,'miecz','fizyczny',1,1,'',5,1,1),
  ('stalowy_jakosc3',10,13,'miecz','fizyczny',1,1,'',5,1,1),
  ('stalowy_jakosc4',11,14,'miecz','fizyczny',1,1,'',5,1,1),
  ('swietlisty',14,15,'miecz','swiatlo',1,1,'',1,1,5),
  ('szabla_hartowana',11,13,'miecz','fizyczny',1,1,'',8,1,1),
  ('szklany_miecz',24,26,'miecz','fizyczny',1,1,'',10,1,1),
  ('topor_drwalski',12,14,'miecz','fizyczny',1.5,1.17,'topor',5,1,1),
  ('topor_dwureczny',18,22,'miecz','fizyczny',1.5,1.17,'topor',9,1,1),
  ('zelazny_jakosc0',5,7,'miecz','fizyczny',1,1,'',3,1,1),
  ('zelazny',6,8,'miecz','fizyczny',1,1,'',3,1,1),
  ('zelazny_jakosc2',7,9,'miecz','fizyczny',1,1,'',3,1,1),
  ('zelazny_jakosc3',8,10,'miecz','fizyczny',1,1,'',3,1,1),
  ('zelazny_jakosc4',9,11,'miecz','fizyczny',1,1,'',3,1,1);
insert into party_d02_private.combat_level values
  (1,0,0),
  (2,100,100),
  (3,300,250),
  (4,600,475),
  (5,1400,813),
  (6,2400,1319),
  (7,3900,2078),
  (8,6400,3217),
  (9,9900,4926),
  (10,14400,7489),
  (11,20400,10693),
  (12,28400,14698),
  (13,38900,19704),
  (14,52400,25961),
  (15,69400,33782),
  (16,90900,43559),
  (17,117900,55780),
  (18,151400,71056),
  (19,192400,90151),
  (20,242400,114020);
insert into party_d02_private.combat_rule values
  ('RANGI','{"1":{"hp":null,"cios":1,"tempo":1,"odpoczynek":1,"opor":0,"drugiOpor":0},"2":{"hp":40,"cios":1.18,"tempo":1.04,"odpoczynek":0.96,"opor":0,"drugiOpor":0},"3":{"hp":74,"cios":1.45,"tempo":1.09,"odpoczynek":0.9,"opor":0.3333333333333333,"drugiOpor":0},"4":{"hp":91,"cios":1.5,"tempo":1.14,"odpoczynek":0.84,"opor":0.75,"drugiOpor":0.25},"5":{"hp":140,"cios":1.53,"tempo":1.18,"odpoczynek":0.8,"opor":1,"drugiOpor":0.3333333333333333}}'),
  ('ROLE','{"bazowa":{"hp":1,"cios":1,"tempo":1,"wejscieM":10,"poscigM":26},"psotnik":{"hp":1.2,"cios":1,"tempo":1,"wejscieM":9,"poscigM":19},"miotacz":{"hp":0.85,"cios":1.15,"tempo":1,"wejscieM":17,"poscigM":19},"dobosz":{"hp":2,"cios":1.8,"tempo":0.95,"wejscieM":15,"poscigM":17},"tarczownik":{"hp":1.3,"cios":1,"tempo":0.85,"wejscieM":9,"poscigM":18},"kusznik":{"hp":0.85,"cios":1.2,"tempo":0.9,"wejscieM":17,"poscigM":19},"nozownik":{"hp":0.9,"cios":1.05,"tempo":1.15,"wejscieM":12,"poscigM":26},"osilek":{"hp":1.2,"cios":1.35,"tempo":0.85,"wejscieM":10,"poscigM":18},"wynurzenie":{"hp":0.9,"cios":1,"tempo":1,"wejscieM":15,"poscigM":22},"szarza":{"hp":1,"cios":1.2,"tempo":1,"wejscieM":10,"poscigM":24},"skalny":{"hp":1.35,"cios":1.15,"tempo":0.85,"wejscieM":9,"poscigM":16},"nagonka":{"hp":1.1,"cios":1,"tempo":1,"wejscieM":9,"poscigM":22},"flanka":{"hp":0.9,"cios":1,"tempo":1.12,"wejscieM":13,"poscigM":26},"skok":{"hp":0.7,"cios":0.95,"tempo":1,"wejscieM":15,"poscigM":24},"dowodca":{"hp":1.53,"cios":1.1,"tempo":1,"wejscieM":12,"poscigM":21}}'),
  ('RODZINY','{"glut":{"lider":"wielki_glut","kontra":"mroz","opory":["ogien","fizyczny","magia"],"sklad":{"2":["psotnik","miotacz","psotnik",["miotacz","psotnik"]],"3":["dobosz","psotnik","flanka","miotacz",["psotnik","miotacz"]],"4":["psotnik","dobosz","flanka","miotacz","psotnik",["flanka","miotacz"]],"5":["dowodca","dobosz","dobosz","flanka","psotnik",["psotnik","miotacz"]]}},"bandyta":{"lider":"herszt","kontra":"piorun","opory":["fizyczny","ogien","magia"],"sklad":{"2":["tarczownik","kusznik","tarczownik",["kusznik","tarczownik"]],"3":["tarczownik","kusznik","nozownik","tarczownik",["nozownik","kusznik"]],"4":["osilek","tarczownik","nozownik","kusznik","tarczownik",["nozownik","kusznik"]],"5":["dowodca","tarczownik","nozownik","kusznik","osilek",["tarczownik","kusznik"]]}},"kopacz":{"lider":"stary_kopacz","kontra":"swiatlo","opory":["fizyczny","piorun","mroz"],"sklad":{"2":["wynurzenie","szarza","wynurzenie",["szarza","wynurzenie"]],"3":["skalny","wynurzenie","flanka","szarza",["wynurzenie","szarza"]],"4":["skalny","wynurzenie","flanka","szarza","skalny",["szarza","wynurzenie"]],"5":["dowodca","wynurzenie","flanka","szarza","skalny",["wynurzenie","skalny"]]}},"wilk":{"lider":"warg","kontra":"ogien","opory":["mroz","fizyczny","piorun"],"sklad":{"2":["skok","skok","nagonka",["nagonka","skok"]],"3":["skok","nagonka","flanka","flanka",["skok","nagonka"]],"4":["skok","skok","flanka","skok","flanka",["nagonka","skok"]],"5":["dowodca","skok","flanka","skok","flanka",["nagonka","skok"]]}},"szczur":{"lider":"szczurzy_krol","kontra":"mroz","opory":["swiatlo","fizyczny","magia"],"sklad":{"2":["nagonka","flanka","nagonka",["flanka","nagonka"]],"3":["skok","nagonka","flanka","flanka",["skok","nagonka"]],"4":["skok","nagonka","flanka","skok","flanka",["nagonka","skok"]],"5":["dowodca","skok","flanka","skok","flanka",["nagonka","skok"]]}}}');
-- END catalog
create unlogged table party_d02_private.combat_site(
  id uuid primary key default gen_random_uuid(), room uuid not null references rooms(id) on delete cascade,
  site text not null, center_pt jsonb not null, family text not null,
  wave int not null default 1, rank int not null default 1, closed boolean not null default false,
  next_at bigint, tick bigint not null, version bigint not null default 1,
  unique(room,site)
);
create unlogged table party_d02_private.combat_foe(
  life uuid primary key default gen_random_uuid(), site_id uuid not null references combat_site(id) on delete cascade,
  wave int not null, slot text not null, kind text not null references combat_kind,
  enemy_key text not null, hp numeric not null, maximum numeric not null,
  role_name text not null, resistance text, origin jsonb not null, pos jsonb not null,
  target bigint, mode text not null default 'idle', ready bigint not null,
  strike jsonb, death uuid, unique(site_id,wave,slot),
  check (hp between 0 and maximum and (hp=0)=(death is not null))
) with (fillfactor=75);
create unlogged table party_d02_private.combat_hit(
  realm text not null, life uuid not null references combat_foe on delete cascade, player uuid not null,
  action uuid not null, amount numeric not null, ms bigint not null, hit_type text not null, primary key(realm,player,action)
);
create index combat_hit_recent on party_d02_private.combat_hit(realm,player,ms desc);
create index combat_hit_aggro on combat_hit(life,ms desc);
create unlogged table party_d02_private.combat_clock(
  realm text, player uuid, ready bigint not null default 0, opened bigint not null default 0,
  primary key(realm,player)
);
do $$
declare n text;
begin
  foreach n in array array['credit','kind','weapon','level','rule','site','foe','hit','clock'] loop
    execute format('alter table party_d02_private.combat_%s enable row level security',n);
    execute format('revoke all on party_d02_private.combat_%s from public, anon, authenticated',n);
  end loop;
end $$;

create function party_d02_private.good_point(p jsonb) returns boolean
language sql immutable set search_path='' as $$
  select coalesce(p->'lat' between '-90'::jsonb and '90'::jsonb
    and p->'lon' between '-180'::jsonb and '180'::jsonb,false)
$$;
create function party_d02_private.metres(a jsonb,b jsonb) returns float8
language sql immutable strict set search_path='' as $$
  select 111195*sqrt(((a->>'lat')::float8-(b->>'lat')::float8)^2+
    (degrees(atan2(sin(dx),cos(dx)))*cos(radians(((a->>'lat')::float8+(b->>'lat')::float8)/2)))^2)
  from (select radians((a->>'lon')::float8-(b->>'lon')::float8) dx) d
$$;
create function party_d02_private.towards(a jsonb,b jsonb,step float8) returns jsonb
language sql immutable strict set search_path=pg_catalog,party_d02_private,pg_temp as $$
  select jsonb_build_object('lat',(a->>'lat')::float8+f*((b->>'lat')::float8-(a->>'lat')::float8),
    'lon',degrees(atan2(sin(x),cos(x))))
  from (select f,radians(lon)+f*atan2(sin(dx),cos(dx)) x from
    (select least(1,step/nullif(metres(a,b),0)) f,(a->>'lon')::float8 lon,
     radians((b->>'lon')::float8-(a->>'lon')::float8) dx) u) v
$$;

-- Server time alone advances a group. Driver is a polling hint, never a write privilege.
create function party_d02_private.combat_tick(g combat_site, ms bigint, cutoff timestamptz)
returns void language plpgsql set search_path=pg_catalog,party_d02_private,pg_temp as $$
declare
  e combat_foe; k combat_kind; victim bigint; dest jsonb; d float8;
  dt float8 := least(0.5,(ms-g.tick)/1000.0);
  role_def jsonb; tier jsonb; reach float8; changed boolean := false;
begin
  if ms-g.tick<180 then return; end if;
  select data->(g.rank::text) into tier from combat_rule where name='RANGI';
  for e in select * from combat_foe where site_id=g.id and wave=g.wave and death is null loop
    select * into k from combat_kind where kind=e.kind;
    select data->(case when g.rank=1 then 'bazowa' else e.role_name end) into role_def
      from combat_rule where name='ROLE';
    reach := case when e.role_name in ('kusznik','miotacz') then 22 else 6 end;
    -- Keep windup locked. Otherwise prefer the most recent attacker, then nearest seat.
    select m.seat,m.pose,metres(m.pose,e.pos) into victim,dest,d from members m
      where m.room=g.room and m.moved>=cutoff and m.pose is not null
      and (m.pose->>'level')::numeric=0 and metres(m.pose,e.origin)<=(role_def->>'poscigM')::int+reach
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
      e.pos:=towards(e.pos,dest,least(d-reach+0.25,dt*k.speed/1.92*(tier->>'tempo')::numeric*(role_def->>'tempo')::numeric));
    elsif ms>=e.ready then
      e.mode:='windup';
      e.ready:=ms+700;
    else
      continue;
    end if;
    update combat_foe set target=victim,pos=e.pos,mode=e.mode,ready=e.ready,strike=e.strike where life=e.life;
    changed:=true;
  end loop;
  if changed then update combat_site set tick=ms,version=version+1 where id=g.id; end if;
end $$;

-- Only saved equipment can select a weapon. No damage, XP or reward in the command.
create function party_d02_private.combat_roll(save_data jsonb, experience text, e combat_foe,
  out damage numeric,out reach numeric,out delay_ms int)
language plpgsql set search_path=pg_catalog,party_d02_private,pg_temp as $$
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
end $$;

create function public.party_combat_d04(p_token text,p_realm text,p_cmd jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog,party_d02_private,pg_temp as $$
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
    when 'start' then array['wave','lat','lon','enemies']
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
        resist:=case when (idx=0 and random()<(tier->>'opor')::float8)
          or (idx=1 and resist is not null and random()<(tier->>'drugiOpor')::float8)
          then family_def->'opory'->>floor(random()*3)::int end;
        life_hp:=2*coalesce((tier->>'hp')::numeric,k.hp)*(role_def->>'hp')::numeric;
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
        for e in select * from combat_foe where site_id=g.id and wave=g.wave and death is null loop
          select data->e.role_name into role_def from combat_rule where name='ROLE';
          select 2*coalesce((tier->>'hp')::numeric*(role_def->>'hp')::numeric,hp) into life_hp from combat_kind where kind=e.kind;
          update combat_foe set hp=round(hp*life_hp/maximum,6),maximum=life_hp,
            resistance=case when g.rank>3 then resistance end,mode='idle',target=null,pos=origin,ready=ms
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
        select jsonb_build_object('equip',p.save->'equip','skills',p.save->'skills','exp',p.exp)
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
          insert into combat_credit(realm,death_id,player,enemy_key,created_at)
            select distinct p_realm,e.death,m.player,e.enemy_key,t from members m
            join combat_hit ch on ch.player=m.player and ch.life=e.life and ch.amount>0
            where m.room=rid and m.moved>=cutoff and (m.pose->>'level')::numeric=0 and metres(m.pose,e.pos)<=200;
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
end $$;
revoke all on function party_d02_private.good_point(jsonb),party_d02_private.metres(jsonb,jsonb),
  party_d02_private.towards(jsonb,jsonb,float8),party_d02_private.combat_tick(combat_site,bigint,timestamptz),
  party_d02_private.combat_roll(jsonb,text,combat_foe),public.party_combat_d04(text,text,jsonb)
  from public,anon,authenticated;
grant execute on function public.party_combat_d04(text,text,jsonb) to anon,authenticated;
commit;
