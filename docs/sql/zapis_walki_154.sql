-- Zgłoszenie Evuza (23.12.2026): „Nie udało się zapisać. Niespójny stan fal”, potem „Niezgodny łup lub EXP”.
-- 1. fale_walki: zejście za chochlikami do kanału dopisuje w grze `podZiemia: true` do opisu miejsca
--    (src/balans/posilki.ts); serwer porównywał cały opis i odrzucał każdy następny zapis.
-- 2. Od 1.151 szefowie mogą upuścić Kaftan łowcy (RODZINY_SZEFA w src/content/stwory.ts); serwer losował
--    z czterech rodzin zamiast pięciu, więc łup szefa się nie zgadzał.
-- Zmienia tylko wskazane fragmenty żywych funkcji; gdy któregoś nie ma dokładnie raz, nic nie zmienia.
do $naprawa$
declare
  z record;
  d text;
begin
  for z in select * from (values
    ('exp1129.fale_walki(text,jsonb,jsonb)',
     $a$w#>'{fale,m}'=m->'m'$a$,
     $b$(w#>'{fale,m}')-'podZiemia'=(m->'m')-'podZiemia'$b$),
    ('exp1129.fale_walki(text,jsonb,jsonb)',
     $a$and jsonb_typeof(m->'ziarno')='string'$a$,
     $b$and coalesce(jsonb_typeof(m#>'{m,podZiemia}'),'boolean')='boolean' and jsonb_typeof(m->'ziarno')='string'$b$),
    ('exp1129.lup_walki(jsonb,jsonb,text,boolean,bigint)',
     $a$"skorzane_buty"]'::jsonb end$a$,
     $b$"skorzane_buty","kaftan_lowcy"]'::jsonb end$b$),
    ('exp1129.katalog_walki()',
     $a$"rodziny": {$a$,
     $b$"rodziny": {"kaftan_lowcy":["kaftan_lowcy_jakosc0","kaftan_lowcy","kaftan_lowcy_jakosc2","kaftan_lowcy_jakosc3","kaftan_lowcy_jakosc4"],$b$)
  ) t(f,stare,nowe) loop
    d:=pg_get_functiondef(z.f::regprocedure);
    if length(d)-length(replace(d,z.stare,''))<>length(z.stare) then
      raise exception 'Inna wersja funkcji %',z.f; end if;
    execute replace(d,z.stare,z.nowe);
  end loop;
end
$naprawa$;
