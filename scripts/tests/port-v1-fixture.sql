do $$begin if not exists(select from pg_roles where rolname='anon') then create role anon;create role authenticated;end if;end$$;
create schema exp1129;
create table public.players(exp bigint default 30000,id uuid primary key default gen_random_uuid(),owner uuid default gen_random_uuid(), token_hash text, save jsonb,dead boolean default false, session_open boolean default true,session_expires_at timestamptz default now()+interval '1 hour',snapshot jsonb);
create table public.ma_trips(player uuid,state text);
create function public._player_by_token(text) returns public.players language sql as $$select * from public.players where token_hash=$1$$;
alter database t01 set portfixture.test='yes';
