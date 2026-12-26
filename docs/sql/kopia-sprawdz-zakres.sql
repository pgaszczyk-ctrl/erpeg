-- S01 · 26.12.2026 · kontrola zakresu. Tylko metadane, bez odczytu treści tabel.
with sch as (
  select oid, nspname from pg_namespace
  where nspname not like 'pg\_%' and nspname not in ('information_schema','auth','storage','realtime',
    'extensions','graphql','graphql_public','vault','net','cron','supabase_migrations',
    'supabase_functions','pgbouncer','pgsodium','pgsodium_masks','_realtime','_analytics','tests')
), tab as (
select c.oid,s.nspname from pg_class c join sch s on s.oid=c.relnamespace where c.relkind in ('r','p','v','m','S')
), objects as (
select nspname from sch
union all select nspname from tab
union all select nspname from pg_constraint co join tab t on t.oid=co.conrelid
union all select nspname from pg_index i join tab t on t.oid=i.indrelid
union all select nspname from pg_trigger tg join tab t on t.oid=tg.tgrelid where not tg.tgisinternal
union all select nspname from pg_policy po join tab t on t.oid=po.polrelid
union all select nspname from pg_proc p join sch s on s.oid=p.pronamespace where p.prokind in ('f','p')
)
select nspname,count(*) from objects group by 1 order by 1;
