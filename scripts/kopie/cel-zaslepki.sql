-- EXP-LORE S01 • minimalne zaślepki Supabase w IZOLOWANYM Postgresie do próby odtworzenia.
-- Funkcje gry odwołują się do ról anon/authenticated, auth.uid(), rozszerzeń i (pogoda) net/cron.
-- Zaślepki nie łączą się z niczym: net.http_get zwraca null, cron nie istnieje jako harmonogram.
-- Lista może wymagać uzupełnienia po pierwszym przebiegu na prawdziwej kopii (pg_restore --exit-on-error pokaże brak).
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role nologin; end if;
end $$;
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists "uuid-ossp" with schema extensions;
create schema if not exists auth;
create or replace function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
create or replace function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;
create schema if not exists net;
create or replace function net.http_get(url text, params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000)
  returns bigint language sql as $$ select null::bigint $$;
create schema if not exists cron;
create table if not exists cron.job(jobid bigserial primary key, jobname text, schedule text, command text, active boolean default true);
