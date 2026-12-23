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
  ulica text:=$a$if d is null and r='prod' then$a$;
  bez_jamy text:=$b$if d is null and r='prod' and not exists (
       select from members m where m.realm=r and m.player in (a,b)
         and m.moved>now()-interval '3 seconds' and m.pose->>'level' in ('-3','-4','-5')
     ) then$b$;
begin
  -- Przy zejściu wycofanie pozycji z ulicy może dotrzeć później niż pozycja drużyny.
  -- Nie używaj wówczas poprzednich współrzędnych do leczenia między poziomami.
  if strpos(def,nowe)>0 and strpos(def,bez_jamy)>0 then return; end if;
  if length(def)-length(replace(def,stare,''))=length(stare) then
    def:=replace(def,stare,nowe);
  elsif length(def)-length(replace(def,nowe,''))<>length(nowe) then
    raise exception 'Inna wersja aid_distance';
  end if;
  if length(def)-length(replace(def,ulica,''))<>length(ulica) then raise exception 'Inna wersja aid_distance (ulica)'; end if;
  execute replace(def,ulica,bez_jamy);
end $patch$;
commit;
