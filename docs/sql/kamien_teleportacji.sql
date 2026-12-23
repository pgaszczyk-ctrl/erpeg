-- Kamień teleportacji – przedmiot TESTOWY (właściciel, 23 XII 2026). Kto może go mieć:
--  gracz = jedna postać, konto = wszystkie postacie jednego konta (players.owner);
--  dar = true: leży w plecaku przy pierwszym wejściu do gry (gdy jest miejsce); każdy uprawniony kupi go też w sklepie za 1 monetę.
-- Koniec testów: `delete from exp1129.kamien_teleportacji;` – kamień gaśnie przy następnym logowaniu, bez wydania.
create table if not exists exp1129.kamien_teleportacji (
  gracz uuid unique references public.players(id) on delete cascade,
  konto uuid unique,
  dar boolean not null default false,
  check (num_nonnulls(gracz, konto) = 1)
);
alter table exp1129.kamien_teleportacji enable row level security;
revoke all on table exp1129.kamien_teleportacji from public, anon, authenticated;

create or replace function public.kamien_teleportacji(p_token text) returns text
language sql stable security definer set search_path to '' as $f$
  select case when bool_or(k.dar) then 'dar' when count(*) > 0 then 'sklep' end
  from public._player_by_token(p_token) p
  join exp1129.kamien_teleportacji k on k.gracz = p.id or k.konto = p.owner
$f$;
revoke all on function public.kamien_teleportacji(text) from public;
grant execute on function public.kamien_teleportacji(text) to anon, authenticated;

-- Uprawnieni (wpisani na serwerze; adresu konta nie trzymamy w repo):
-- insert into exp1129.kamien_teleportacji(gracz, dar) values ('ad5526e2-7f62-4256-8b82-61a3a043bd40', true); -- Evuz
-- insert into exp1129.kamien_teleportacji(konto) select id from auth.users where email = '<adres konta>';
