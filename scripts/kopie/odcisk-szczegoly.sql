-- EXP-LORE S01 • pełna lista obiektów z odciskami (do porównania, gdy podsumowanie się różni).
\ir obiekty.sql
select rodzaj, nazwa, odcisk from kopia_obiekty order by rodzaj collate "C", nazwa collate "C";
rollback;
