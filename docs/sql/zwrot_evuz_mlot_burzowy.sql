-- Właściciel, 23 XII 2026: jedna postać kupiła Młot burzowy (19 000 monet), zanim miała go dostać w prezencie.
-- Zamiast drugiego młota dostaje zwrot monet przy najbliższym logowaniu (otwarta gra nadpisałaby wpis w zapisie).
-- Po odebraniu (save.flagi.dar_mlot = 1): drop trigger dar_mlot on public.players; drop function exp1129.dar_mlot();
create or replace function exp1129.dar_mlot() returns trigger language plpgsql set search_path to 'pg_catalog' as $f$
begin
 if new.save#>'{flagi,dar_mlot}' is not null or jsonb_typeof(new.save->'coins') is distinct from 'number'
   or exists(select from public.ma_trips where player=new.id and state='pending') then return new; end if;
 new.save:=jsonb_set(new.save,'{coins}',to_jsonb((new.save->>'coins')::numeric+19000));
 new.save:=jsonb_set(new.save,'{flagi}',coalesce(new.save->'flagi','{}')||'{"dar_mlot":1}');
 return new;
exception when others then return new; -- zwrot nigdy nie blokuje logowania
end $f$;
revoke all on function exp1129.dar_mlot() from public, anon, authenticated;
create trigger dar_mlot before update of token_hash on public.players for each row
 when (new.id='ad5526e2-7f62-4256-8b82-61a3a043bd40' and new.token_hash is not null and new.token_hash is distinct from old.token_hash)
 execute function exp1129.dar_mlot();
