-- Rekompensata (właściciel, 23 XII 2026): jedna postać dostaje „Młot burzowy” przy najbliższym logowaniu.
-- Wpis wprost do zapisu przepadłby: otwarta gra nadpisuje plecak swoim zapisem. Logowanie daje nowy klucz sesji
-- i dopiero wtedy gra czyta plecak z serwera. Znacznik flagi.dar_mlot pilnuje, że dar jest jeden.
-- Po odebraniu: drop trigger dar_mlot on public.players; drop function exp1129.dar_mlot();
create function exp1129.dar_mlot() returns trigger language plpgsql set search_path to 'pg_catalog' as $f$
declare b jsonb; i int; d jsonb:='{"item":"mlot_burzowy"}';
begin
 if new.save#>'{flagi,dar_mlot}' is not null or jsonb_typeof(new.save->'bag') is distinct from 'array' then return new; end if;
 b:=new.save->'bag';
 select min(n)::int-1 into i from jsonb_array_elements(b) with ordinality t(x,n) where x='null'::jsonb;
 if i is not null then new.save:=jsonb_set(new.save,array['bag',i::text],d);
 else
  -- Pełny plecak: pierwsze wolne miejsce w skrzyni; bez wolnego miejsca dar czeka na kolejne logowanie.
  select min(n)::int-1 into i from jsonb_array_elements(new.save#>'{chest,slots}') with ordinality t(x,n) where x='null'::jsonb;
  if i is null then return new; end if;
  new.save:=jsonb_set(new.save,array['chest','slots',i::text],d);
 end if;
 new.save:=jsonb_set(new.save,'{flagi}',coalesce(new.save->'flagi','{}')||'{"dar_mlot":1}');
 return new;
exception when others then return new; -- dar nigdy nie blokuje logowania
end $f$;
revoke all on function exp1129.dar_mlot() from public, anon, authenticated;
create trigger dar_mlot before update of token_hash on public.players for each row
 when (new.id='ad5526e2-7f62-4256-8b82-61a3a043bd40' and new.token_hash is not null and new.token_hash is distinct from old.token_hash)
 execute function exp1129.dar_mlot();
