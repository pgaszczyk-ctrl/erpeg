-- EXP-LORE S01 • podsumowanie odcisku bazy (tylko odczyt, kilkanaście wierszy).
-- Uruchom na żywej bazie i na odtworzonej kopii; schemat musi się zgadzać co do bajtu.
-- Wiersze 'wiersze' porównuj osobno (dzienniki rosną między odczytami).
\ir obiekty.sql
select rodzaj, count(*) as ile,
       case when rodzaj = 'wiersze' then sum(case when rodzaj = 'wiersze' then odcisk::bigint end)::text
            else md5(string_agg(nazwa||'='||odcisk, ';' order by nazwa collate "C")) end as odcisk
from kopia_obiekty group by rodzaj
union all
select 'SCHEMAT_RAZEM', count(*), md5(string_agg(rodzaj||':'||nazwa||'='||odcisk, ';' order by rodzaj collate "C", nazwa collate "C"))
from kopia_obiekty where rodzaj <> 'wiersze'
order by 1;
rollback;
