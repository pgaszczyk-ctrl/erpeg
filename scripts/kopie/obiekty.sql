-- EXP-LORE S01 • obiekty bazy aplikacji z odciskiem (md5) każdej definicji.
-- Tylko odczyt. Bez danych graczy: dla tabel liczy się wyłącznie liczba wierszy.
-- Schematy aplikacji: public, party_d02_private, exp1129 oraz każdy przyszły,
-- który nie jest schematem systemowym Postgresa/Supabase.
-- Rola kopia_odczyt ma domyślnie transakcje tylko do odczytu. Widok tymczasowy żyje tylko w tej
-- transakcji, którą skrypty odcisku kończą ROLLBACK – nic nie zostaje w bazie.
begin;
set transaction read write;
-- Odcisk niezależny od środowiska: pełne nazwy (bez wpływu search_path) i uprawnienia bez „kto nadał”
-- (po odtworzeniu nadającym jest postgres zamiast pg_database_owner/supabase_admin).
set local search_path = pg_catalog;
create temp view kopia_obiekty as
with sch as (
  select oid, nspname from pg_namespace
  where nspname not like 'pg\_%' and nspname not in ('information_schema','auth','storage','realtime',
    'extensions','graphql','graphql_public','vault','net','cron','supabase_migrations',
    'supabase_functions','pgbouncer','pgsodium','pgsodium_masks','_realtime','_analytics','tests')
), tab as (
  select c.oid, s.nspname||'.'||c.relname as nazwa, c.relkind, c.relpersistence, c.relrowsecurity,
         c.relforcerowsecurity, coalesce(c.relacl, acldefault(case when c.relkind='S' then 's'::"char" else 'r'::"char" end, c.relowner)) as relacl
  from pg_class c join sch s on s.oid = c.relnamespace
  where c.relkind in ('r','p','v','m','S')
)
select 'schemat'::text rodzaj, nspname::text nazwa,
       md5(coalesce((select array_agg(regexp_replace(a::text, '/.*$', '') order by regexp_replace(a::text, '/.*$', '') collate "C") from unnest(coalesce(n.nspacl, acldefault('n', n.nspowner))) a)::text,''))::text odcisk
  from pg_namespace n where n.oid in (select oid from sch)
union all
select case relkind when 'S' then 'sekwencja' when 'v' then 'widok' when 'm' then 'widok' else 'tabela' end,
       t.nazwa,
       md5(concat_ws('|', relpersistence::text, relrowsecurity, relforcerowsecurity,
         (select array_agg(regexp_replace(a::text, '/.*$', '') order by regexp_replace(a::text, '/.*$', '') collate "C") from unnest(relacl) a)::text,
         (select string_agg(attname||':'||format_type(atttypid, atttypmod)||':'||attnotnull||':'||attidentity::text||':'||attgenerated::text||':'||
                   coalesce(pg_get_expr(d.adbin, d.adrelid),''), ',' order by attnum)
            from pg_attribute a left join pg_attrdef d on d.adrelid=a.attrelid and d.adnum=a.attnum
            where a.attrelid=t.oid and a.attnum>0 and not a.attisdropped),
         case when relkind in ('v','m') then pg_get_viewdef(t.oid) end))
  from tab t
union all
-- CHECK bez nawiasów: po odtworzeniu Postgres spłaszcza zagnieżdżone AND ((A AND B) AND C → A AND B AND C),
-- logika ta sama, tekst inny.
select 'ograniczenie', t.nazwa||'.'||co.conname,
       md5(case when co.contype = 'c' then regexp_replace(pg_get_constraintdef(co.oid), '[()]', '', 'g') else pg_get_constraintdef(co.oid) end)
  from pg_constraint co join tab t on t.oid=co.conrelid
union all
select 'indeks', t.nazwa||'.'||ic.relname, md5(pg_get_indexdef(i.indexrelid))
  from pg_index i join tab t on t.oid=i.indrelid join pg_class ic on ic.oid=i.indexrelid
union all
select 'wyzwalacz', t.nazwa||'.'||tg.tgname, md5(pg_get_triggerdef(tg.oid))
  from pg_trigger tg join tab t on t.oid=tg.tgrelid where not tg.tgisinternal
union all
select 'polityka', t.nazwa||'.'||po.polname,
       md5(concat_ws('|', po.polcmd::text, po.polpermissive, po.polroles::text,
         pg_get_expr(po.polqual, po.polrelid), pg_get_expr(po.polwithcheck, po.polrelid)))
  from pg_policy po join tab t on t.oid=po.polrelid
union all
select 'funkcja', s.nspname||'.'||p.proname||'('||pg_get_function_identity_arguments(p.oid)||')',
       md5(concat_ws('|', pg_get_functiondef(p.oid), p.prosecdef, p.proconfig::text,
         (select array_agg(regexp_replace(a::text, '/.*$', '') order by regexp_replace(a::text, '/.*$', '') collate "C") from unnest(coalesce(p.proacl, acldefault('f', p.proowner))) a)::text))
  from pg_proc p join sch s on s.oid=p.pronamespace where p.prokind in ('f','p')
union all
-- Liczności (zagregowane, bez treści wierszy). query_to_xml pozwala liczyć bez tworzenia funkcji.
select 'wiersze', t.nazwa,
       (xpath('/row/n/text()', query_to_xml(format('select count(*) as n from %s', t.oid::regclass), false, true, '')))[1]::text
  from tab t where t.relkind in ('r','p');
