-- 1.154: podziemia zamiast fal od trzeciej. Fala II ma teraz 3–6 wrogów (WEJSCIA.ile w src/balans/wejscia.ts),
-- a serwer wymagał dokładnie czterech i odrzucał cały zapis. Starsza gra (zawsze 4) przechodzi dalej, więc plik
-- wgrywa się PRZED publikacją gry. Sprawdzone: scripts/tests/fale-serwer.mjs. Podmiana dokładnych fragmentów:
-- inna wersja funkcji = błąd i brak zmian.
do $patch$
declare
  zmiany constant text[][]:=array[
    ['rozlicz_cel','and ile=(array[0,4,5,6,6])[f]',
     'and (case when f=2 then ile between 3 and 6 else ile=(array[0,0,5,6,6])[f] end)'],
    ['fale_walki','if liczby[1] is null then raise exception ''Brak pierwszej fali''; end if;',
     'if liczby[1] is null then raise exception ''Brak pierwszej fali''; end if;
  -- Fala II: 3–6 sztuk. Liczbę ustala pierwsza nagroda, a przed nią lista stojących wrogów.
  if f>=2 then
    liczby[2]:=coalesce((w#>>''{liczby,2}'')::int,cardinality(ids));
    if (liczby[2] between 3 and 6) is not true then raise exception ''Nieprawidłowa druga fala''; end if;
  end if;']];
  i int; def text;
begin
  for i in 1..array_length(zmiany,1) loop
    select pg_get_functiondef(p.oid) into strict def from pg_proc p join pg_namespace n on n.oid=p.pronamespace
      where n.nspname='exp1129' and p.proname=zmiany[i][1];
    if (length(def)-length(replace(def,zmiany[i][2],'')))/length(zmiany[i][2])<>1 then
      raise exception 'Inna wersja funkcji %',zmiany[i][1]; end if;
    execute replace(def,zmiany[i][2],zmiany[i][3]);
  end loop;
end $patch$;
