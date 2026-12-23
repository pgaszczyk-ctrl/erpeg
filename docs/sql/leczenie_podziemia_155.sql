-- Leczenie w drużynie także we wspólnym podziemiu (fale III–V, poziomy −3…−5).
-- Kolejność: party_podziemia_155.sql i healing.sql (dowolnie), POTEM ten plik. NIE wykonany na wspólnej bazie. Można go wykonać ponownie.
-- healing.sql liczy odległość tylko na poziomie 0, więc pod ziemią nikt nie był w zasięgu czaru.
-- Zmienia jedną funkcję: ten sam poziom i to samo podziemie (pose.cave) = ta sama okolica. Bez zmian danych.
-- Wycofanie: ponownie utworzyć aid_distance z healing.sql. Test: scripts/tests/leczenie-podziemia-sql.mjs.
begin;
do $check$
begin
  if to_regprocedure('party_d02_private.aid_distance(text,uuid,uuid,uuid)') is null then raise exception 'Najpierw healing.sql'; end if;
  if to_regprocedure('party_d02_private.good_cave(jsonb)') is null then raise exception 'Najpierw party_podziemia_155.sql'; end if;
end $check$;
do $patch$
declare
  fn regprocedure:='party_d02_private.aid_distance(text,uuid,uuid,uuid)'::regprocedure;
  def text:=pg_get_functiondef(fn);
  stare text:=$a$where x.realm=r and x.player=a and y.player=b and least(x.moved,y.moved)>now()-interval '3 seconds'
      and x.pose->>'level'='0' and y.pose->>'level'='0';$a$;
  nowe text:=$b$where x.realm=r and x.player=a and y.player=b and least(x.moved,y.moved)>now()-interval '3 seconds'
      and x.pose->>'level' in ('0','-3','-4','-5') and y.pose->>'level'=x.pose->>'level'
      and y.pose->>'cave' is not distinct from x.pose->>'cave';$b$;
begin
  if strpos(def,nowe)>0 then return; end if;
  if length(def)-length(replace(def,stare,''))<>length(stare) then raise exception 'Inna wersja aid_distance'; end if;
  execute replace(def,stare,nowe);
end $patch$;
commit;
