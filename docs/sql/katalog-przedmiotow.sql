-- Separate snapshots for TEST and PROD. Only the authenticated admin RPC writes.
create table if not exists public.katalog_gry (
  srodowisko text primary key check (srodowisko in ('test', 'prod')),
  rewizja integer not null check (rewizja > 0),
  katalog jsonb not null
);
alter table public.katalog_gry enable row level security;
revoke all on table public.katalog_gry from public, anon, authenticated;

create or replace function public.game_katalog(p_srodowisko text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select jsonb_build_object('rewizja', rewizja, 'katalog', katalog)
       from public.katalog_gry where srodowisko = p_srodowisko),
    '{"rewizja":0,"katalog":{"przedmioty":[],"profile":[],"reguly":[],"zestawy":[]}}'::jsonb
  );
$$;

create or replace function public.admin_zapisz_katalog(
  p_key text, p_srodowisko text, p_rewizja integer, p_katalog jsonb
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  poprzedni public.katalog_gry;
  nowa_rewizja integer;
begin
  if not coalesce(public._admin_ok(p_key), false) then
    return jsonb_build_object('error', 'Złe hasło admina.');
  end if;
  if p_srodowisko is null or p_srodowisko not in ('test', 'prod') or p_rewizja is null or p_rewizja < 0
     or p_katalog is null or octet_length(p_katalog::text) > 950000
     or jsonb_typeof(p_katalog) is distinct from 'object'
     or jsonb_typeof(p_katalog->'przedmioty') is distinct from 'array'
     or jsonb_typeof(p_katalog->'profile') is distinct from 'array'
     or jsonb_typeof(p_katalog->'reguly') is distinct from 'array'
     or jsonb_typeof(p_katalog->'zestawy') is distinct from 'array' then
    return jsonb_build_object('error', 'Nieprawidłowy katalog (limit 950 kB).');
  end if;
  perform pg_advisory_xact_lock(hashtext('erpeg/katalog/' || p_srodowisko));
  select * into poprzedni from public.katalog_gry where srodowisko = p_srodowisko;
  if coalesce(poprzedni.rewizja, 0) <> p_rewizja then
    return jsonb_build_object('error', 'Katalog zmienił się w innym oknie. Zapisz kopię szkicu i wczytaj nowszą wersję.');
  end if;
  if exists (
    select 1 from jsonb_array_elements(poprzedni.katalog->'przedmioty') as stary
    where not exists (
      select 1 from jsonb_array_elements(p_katalog->'przedmioty') as nowy
      where nowy->>'id' = stary->>'id' and nowy->>'wzor' = stary->>'wzor'
    )
  ) then
    return jsonb_build_object('error', 'Opublikowane ID i wzory przedmiotów trzeba zachować dla zapisów graczy.');
  end if;
  nowa_rewizja := p_rewizja + 1;
  insert into public.katalog_gry(srodowisko, rewizja, katalog)
    values (p_srodowisko, nowa_rewizja, p_katalog)
    on conflict (srodowisko) do update set rewizja = excluded.rewizja, katalog = excluded.katalog;
  insert into public.admin_log(what) values ('katalog ' || p_srodowisko || ' r' || nowa_rewizja);
  return jsonb_build_object('rewizja', nowa_rewizja, 'katalog', p_katalog);
end;
$$;

revoke all on function public.game_katalog(text), public.admin_zapisz_katalog(text, text, integer, jsonb) from public;
grant execute on function public.game_katalog(text), public.admin_zapisz_katalog(text, text, integer, jsonb) to anon, authenticated;
