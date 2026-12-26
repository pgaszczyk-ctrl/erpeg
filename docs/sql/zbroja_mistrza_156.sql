-- Mistrzowska zbroja rycerza (25.12.2026). PRZYGOTOWANE, NIE WGRANE: wgrać za zgodą właściciela razem z wydaniem gry.
-- Serwer walk drużynowych musi wiedzieć, że to metal (słabsze czary, bez premii do krytyka z reszty sprzętu).
-- Bez tego wiersza walki drużynowe działają, tylko nie odejmują kary za metalową zbroję. Można uruchomić wielokrotnie.
insert into party_d02_private.combat_gear(item, crit, metal) values ('zbroja_mistrza', 0, true)
on conflict (item) do update set crit = excluded.crit, metal = excluded.metal;
