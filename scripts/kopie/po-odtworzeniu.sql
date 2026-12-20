-- EXP-LORE S01 • porządki na ODTWORZONEJ KOPII ROBOCZEJ (nigdy na działającej bazie).
-- Cel: kopia nie wysyła niczego na zewnątrz, nie wznawia starych sesji ani drużyn,
-- a rozliczenia zostają nienaruszone (wypłacone = wypłacone, oczekujące = oczekujące).
-- Bezpiecznik: wymaga jawnego oznaczenia celu w tej samej sesji:
--   set exp.cel = 'kopia-robocza';
do $$
begin
  if coalesce(current_setting('exp.cel', true), '') <> 'kopia-robocza' then
    raise exception 'Odmowa: to nie jest oznaczona kopia robocza (set exp.cel = ''kopia-robocza'').';
  end if;
  if current_database() = 'postgres' and exists (select 1 from pg_roles where rolname = 'supabase_admin')
     and coalesce(current_setting('exp.potwierdzam_supabase', true), '') <> 'tak' then
    raise exception 'Odmowa: wygląda na projekt Supabase. Dla nowego projektu-kopii ustaw też exp.potwierdzam_supabase = tak.';
  end if;
end $$;

-- 1. Zadania cykliczne i wychodzące zapytania (pogoda MET/Open-Meteo przez pg_net) wyłączone.
do $$ begin
  if to_regclass('cron.job') is not null then update cron.job set active = false; end if;
end $$;

-- 2. Sesje graczy: żadna stara karta nie wraca. Logowanie kodem nadal działa.
update public.players
   set session_open = false, token_hash = null,
       session_expires_at = least(session_expires_at, now());

-- 3. Drużyny, zaproszenia, walka grupowa: stan chwilowy (tabele UNLOGGED). Kopia fizyczna
--    i tak go nie zawiera; z kopii logicznej usuwamy go, żeby nie wznowić wygasłych pokoi.
do $$ declare t text; begin
  foreach t in array array['combat_hit','combat_clock','combat_foe','combat_site','members','rooms','attempts'] loop
    if to_regclass('party_d02_private.'||t) is not null then
      execute format('delete from party_d02_private.%I', t);
    end if;
  end loop;
end $$;
-- combat_credit (prawo do nagrody) i combat_receipt (wypłacone) ZOSTAJĄ bez zmian:
-- powtórzone odebranie zwróci wcześniejszy wynik, a nie drugą wypłatę.
