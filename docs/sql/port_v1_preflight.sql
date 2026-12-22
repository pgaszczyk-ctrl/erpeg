-- Read-only. No individual player data, sessions, names or balances.
select
 to_regclass('exp1129.port_v1_config') is null as fresh_install,
 to_regprocedure('public.port_trip_v1(text,text,text,text,uuid,integer,uuid,uuid)') is null as rpc_available,
 to_regprocedure('public._player_by_token(text)') is not null as session_lookup,
 to_regprocedure('public.save_game_v2(text,jsonb,text)') is not null as save_v2,
 to_regclass('public.ma_trips') is not null as transit_guard,
 (select relrowsecurity from pg_class where oid='public.players'::regclass) as players_rls,
 (select count(*)=9 from information_schema.columns where table_schema='public' and table_name='players'
    and column_name in ('id','owner','token_hash','save','dead','session_open','session_expires_at','snapshot','exp')) as player_columns,
 not exists(select from jsonb_each(public.game_settings()::jsonb) where key similar to '(pociag|woznica|prom)%') as base_tariffs;
