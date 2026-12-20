-- EXP-LORE S01 • SYNTETYCZNA baza do próby kopii (lokalny Postgres, nigdy Supabase).
-- Odwzorowuje kształt żywej bazy z 19.12.2026 tam, gdzie ma to znaczenie dla kopii:
-- kolumny players, zapis v2 w jsonb, UNLOGGED drużyny, combat_credit/receipt (D04/D06),
-- cron, role anon/authenticated. Funkcje syn_* to ZASTĘPNIKI do testu semantyki
-- po odtworzeniu (sesje, wersja zapisu, jednokrotna wypłata), nie kod gry.
create role anon nologin; create role authenticated nologin;
create schema extensions; create extension pgcrypto with schema extensions;
create schema auth; create function auth.uid() returns uuid language sql as $$ select null::uuid $$;
create schema cron;
create table cron.job(jobid bigserial primary key, jobname text, schedule text, command text, active boolean default true);
insert into cron.job(jobname, schedule, command) values
  ('weather-tick','50 4,10,16 * * *','select weather_tick()'),
  ('weather-collect','*/2 * * * *','select weather_collect()');

create table public.players(
  id uuid primary key default extensions.gen_random_uuid(), name text not null, idik text not null,
  pass_hash text, start_place text, start_x real not null default 0, start_y real not null default 0,
  save jsonb not null default '{}', exp bigint not null default 0, dead boolean not null default false,
  died_at timestamptz, death_place text, token_hash text, session_open boolean not null default false,
  snapshot jsonb, last_seen timestamptz, failed_logins integer not null default 0, last_failed_at timestamptz,
  created_at timestamptz not null default now(), map_scale real not null default 1.92,
  death_x real, death_y real, death_scale real, resurrections integer not null default 0,
  redeem_fails integer not null default 0, redeem_fail_at timestamptz, age smallint not null default 7,
  owner uuid, immortal boolean not null default false, infinite_resurrect boolean not null default false,
  trudnosc_zmiana date, trudnosc_wybrana boolean not null default false,
  session_expires_at timestamptz not null default now() + interval '7 days',
  unique(name, idik));
alter table public.players enable row level security;
revoke all on public.players from public, anon, authenticated;

create schema party_d02_private;
revoke all on schema party_d02_private from public, anon, authenticated;
create unlogged table party_d02_private.rooms(id uuid primary key default extensions.gen_random_uuid(),
  realm text not null, goal text not null, board text, code text unique, deadline timestamptz, ping jsonb, unique(realm,id));
create unlogged table party_d02_private.members(realm text not null, player uuid not null, room uuid not null,
  seat bigint generated always as identity, hero jsonb not null, seen timestamptz not null, pose jsonb,
  moved timestamptz, signalled timestamptz, primary key(realm,player),
  foreign key(realm,room) references party_d02_private.rooms(realm,id) on delete cascade);
create table party_d02_private.combat_credit(realm text not null, death_id uuid not null, player uuid not null,
  enemy_key text not null, created_at timestamptz not null default now(), primary key(realm,death_id,player));
create table party_d02_private.combat_receipt(realm text not null, death_id uuid not null, player uuid not null,
  generation text not null, journal text not null, seq bigint not null, kind text not null, attempt uuid not null,
  paid_at timestamptz not null default clock_timestamp(), primary key(realm,death_id,player),
  unique(player,generation,journal,seq));
alter table party_d02_private.rooms enable row level security;
alter table party_d02_private.members enable row level security;
alter table party_d02_private.combat_credit enable row level security;
alter table party_d02_private.combat_receipt enable row level security;

-- Zastępniki RPC (security definer, jak w grze; anon może wykonać tylko je).
create function public.syn_login(p_name text, p_code text) returns text
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare t text := encode(gen_random_bytes(16), 'hex');
begin
  update players set token_hash = encode(digest(t,'sha256'),'hex'), session_open = true,
         session_expires_at = now() + interval '7 days', last_seen = now()
   where name = p_name and idik = p_code;
  if not found then return null; end if;
  return t;
end $$;
create function public._syn_gracz(p_token text) returns players
language sql stable security definer set search_path = public, extensions, pg_temp as $$
  select * from players where token_hash = encode(digest(p_token,'sha256'),'hex')
     and session_open and session_expires_at > now() $$;
-- Zapis: serwer odrzuca starszą rewizję niż zapisana (starsza karta nie cofa postępu).
create function public.syn_save(p_token text, p_save jsonb) returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare g players := _syn_gracz(p_token);
begin
  if g.id is null then return 'sesja'; end if;
  if coalesce((p_save->>'rev')::int,0) <= coalesce((g.save->>'rev')::int,0) then return 'starszy'; end if;
  update players set save = p_save where id = g.id; return 'ok';
end $$;
-- Odebranie nagrody: jedno życie przeciwnika = jedna wypłata; powtórka zwraca ten sam wynik.
create function public.syn_odbierz(p_token text, p_death uuid, p_attempt uuid) returns text
language plpgsql security definer set search_path = public, party_d02_private, pg_temp as $$
declare g players := _syn_gracz(p_token); r combat_receipt;
begin
  if g.id is null then return 'sesja'; end if;
  select * into r from combat_receipt where realm='prod' and death_id=p_death and player=g.id;
  if found then return 'juz:'||r.attempt; end if;
  if not exists (select 1 from combat_credit where realm='prod' and death_id=p_death and player=g.id) then
    return 'brak'; end if;
  insert into combat_receipt(realm,death_id,player,generation,journal,seq,kind,attempt)
  values('prod',p_death,g.id,'g1','ruchy',(select count(*)+1 from combat_receipt where player=g.id),'wilk',p_attempt);
  update players set exp = exp + 15 where id = g.id;
  return 'wyplacono';
end $$;
revoke all on function public.syn_login(text,text), public._syn_gracz(text), public.syn_save(text,jsonb),
  public.syn_odbierz(text,uuid,uuid) from public;
grant execute on function public.syn_login(text,text), public.syn_save(text,jsonb),
  public.syn_odbierz(text,uuid,uuid) to anon, authenticated;

-- Dane kontrolne: deterministyczne, fikcyjne (stałe UUID, kody TEST….).
insert into public.players(id,name,idik,exp,save,dead,token_hash,session_open,last_seen) values
 ('00000000-0000-4000-8000-000000000001','Stara Postac','TESTSTAR',4500,
  '{"rev":3,"coins":120,"bag":[{"id":"kijek"}],"missions":{"m1":"done"}}',false,
  encode(extensions.digest('stary-token','sha256'),'hex'),true,'2026-12-18 10:00+00'),
 ('00000000-0000-4000-8000-000000000002','Nowa Postac','TESTNOWA',9007199254740993,
  '{"rev":7,"wersjaExp":2,"coins":987654321,"diamenty":3,
    "chest":{"coins":5000,"slots":[{"id":"zelazny"},{"goods":"owoce","counts":{"jablko":42}}]},
    "bag":[{"id":"stalowy"},{"esencja":"mroz"}],"equip":{"bron":"rycerski","zbroja":"skorzana_zbroja_3"},
    "gen":[{"id":"gen-1","state":"active","etap":2}],"questResults":{"cw_czarci_wyrok":{"wyrok":"laska"}}}',false,
  encode(extensions.digest('nowy-token','sha256'),'hex'),true,'2026-12-19 20:00+00'),
 ('00000000-0000-4000-8000-000000000003','Polegla Postac','TESTPOLE',800,'{"rev":2,"coins":0}',true,null,false,null),
 ('00000000-0000-4000-8000-000000000004','Druzynowa A','TESTDRUA',2000,'{"rev":5}',false,null,false,null),
 ('00000000-0000-4000-8000-000000000005','Druzynowa B','TESTDRUB',2100,'{"rev":5}',false,null,false,null);
insert into party_d02_private.rooms(id,realm,goal) values ('00000000-0000-4000-8000-0000000000a1','prod','walk');
insert into party_d02_private.members(realm,player,room,hero,seen) values
 ('prod','00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-0000000000a1','{}','2026-12-19 20:00+00'),
 ('prod','00000000-0000-4000-8000-000000000005','00000000-0000-4000-8000-0000000000a1','{}','2026-12-19 19:58+00');
-- Jedno życie wilka: A ma już wypłatę (receipt), B ma prawo do nagrody, które czeka.
insert into party_d02_private.combat_credit(realm,death_id,player,enemy_key) values
 ('prod','00000000-0000-4000-8000-0000000000d1','00000000-0000-4000-8000-000000000004','wilk'),
 ('prod','00000000-0000-4000-8000-0000000000d1','00000000-0000-4000-8000-000000000005','wilk');
insert into party_d02_private.combat_receipt(realm,death_id,player,generation,journal,seq,kind,attempt) values
 ('prod','00000000-0000-4000-8000-0000000000d1','00000000-0000-4000-8000-000000000004','g1','ruchy',1,'wilk',
  '00000000-0000-4000-8000-0000000000e1');
