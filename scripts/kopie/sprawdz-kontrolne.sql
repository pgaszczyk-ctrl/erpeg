-- EXP-LORE S01 • kontrola danych syntetycznych PO odtworzeniu i porządkach.
-- Każdy błąd przerywa (ON_ERROR_STOP). Na końcu jedna linia PASS.
\set ON_ERROR_STOP on
do $$
declare t text; r text; n int; e bigint; s jsonb;
begin
  -- Postacie i dokładne wartości
  select count(*) into n from players; assert n = 5, 'liczba postaci '||n;
  select exp into e from players where idik='TESTNOWA'; assert e = 9007199254740993, 'EXP v2 niedokładny: '||e;
  select save into s from players where idik='TESTNOWA';
  assert (s->>'wersjaExp')::int = 2 and (s->'chest'->>'coins')::int = 5000
     and s->'chest'->'slots'->1->'counts'->>'jablko' = '42' and s->'gen'->0->>'state' = 'active',
     'zapis v2 / kufer / otwarte zadanie niezgodne';
  assert (select dead from players where idik='TESTPOLE'), 'postać po porażce straciła stan';
  -- Sesje: stare karty nie wracają
  assert syn_save('nowy-token', '{"rev":99}') = 'sesja', 'stary token nadal działa';
  assert syn_save('stary-token', '{"rev":99}') = 'sesja', 'stary token nadal działa (2)';
  -- Rozliczenia nienaruszone
  select count(*) into n from party_d02_private.combat_credit; assert n = 2, 'prawa do nagród '||n;
  select count(*) into n from party_d02_private.combat_receipt; assert n = 1, 'wypłaty '||n;
  -- Drużyny i cron wyłączone
  select count(*) into n from party_d02_private.rooms; assert n = 0, 'pokoje wróciły: '||n;
  select count(*) into n from cron.job where active; assert n = 0, 'aktywne zadania cykliczne: '||n;
  -- Logowanie kodem, wczytanie, zapis i ponowne logowanie
  t := syn_login('Nowa Postac','TESTNOWA'); assert t is not null, 'logowanie kodem nie działa';
  assert syn_save(t, '{"rev":6,"coins":1}') = 'starszy', 'starszy zapis nadpisał nowszy';
  assert syn_save(t, s || '{"rev":8}') = 'ok', 'zapis po odtworzeniu nie działa';
  t := syn_login('Nowa Postac','TESTNOWA');
  assert (select (save->>'rev')::int from players where idik='TESTNOWA') = 8, 'zapis nie przetrwał ponownego logowania';
  -- Jednokrotna wypłata: A już odebrał, B odbiera raz
  t := syn_login('Druzynowa A','TESTDRUA');
  r := syn_odbierz(t, '00000000-0000-4000-8000-0000000000d1', gen_random_uuid());
  assert r = 'juz:00000000-0000-4000-8000-0000000000e1', 'A dostał drugą wypłatę: '||r;
  assert (select exp from players where idik='TESTDRUA') = 2000, 'EXP A zmienione';
  t := syn_login('Druzynowa B','TESTDRUB');
  assert syn_odbierz(t, '00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-0000000000e2') = 'wyplacono', 'B nie odebrał';
  r := syn_odbierz(t, '00000000-0000-4000-8000-0000000000d1', gen_random_uuid());
  assert r = 'juz:00000000-0000-4000-8000-0000000000e2', 'B: ponowienie dało inny wynik '||r;
  assert (select exp from players where idik='TESTDRUB') = 2115, 'B: wypłata nie jest jednokrotna';
  raise notice 'PASS: kontrolne postacie, sesje, zapis v2, kufer, zadania, wypłaty i porządki zgodne';
end $$;
