-- S05. Retain the old flow for older clients and never reopen completed training.
begin;
do $migration$
declare
  fn regprocedure := 'exp1129.sprawdz_misje(jsonb,jsonb)'::regprocedure;
  body text;
  original text := $s$if a->>'status' in ('ukonczony','rezygnacja') or stary#>>'{missions,nabor.straz.v2}'='done' then$s$;
begin
  if (select md5(prosrc) from pg_proc where oid=fn) is distinct from '0d3c3f4741b394c8f60461d7b08a479e'
    then raise exception 'Unexpected recruitment validator'; end if;
  body:=pg_get_functiondef(fn);
  if array_length(string_to_array(body,original),1)<>2 then raise exception 'Unexpected S05'; end if;
  execute replace(body,original,$code$if a->>'status'='rezygnacja' and b->>'status'='aktywny' then
    if (z='decyzja' and na_etap=z and b @> '{"wersja":2,"papiery":["dokument"]}'
       and not b ? 'wznowOd' and not b ? 'depozyt'
       and a->'nagrody' is not distinct from b->'nagrody'
       and not b @> '{"nagrody":["koniec"]}'
       and coalesce((a->>'wznowOd')::bigint,0)<=exp1129.teraz()
       and nowy#>>'{missions,nabor.straz.v2}'='active') is not true
    then raise exception 'Nie można wznowić naboru'; end if;
  elsif a->>'status'='aktywny' and b->>'status'='rezygnacja' and b?'wznowOd' then
    if (z='decyzja' and na_etap=z and b @> '{"wersja":2}'
       and jsonb_typeof(b->'wznowOd')='number' and (b->>'wznowOd')::bigint>0
       and (b->>'wznowOd')::bigint<=exp1129.teraz()+90000
       and a->'nagrody' is not distinct from b->'nagrody'
       and b->'pozyczone'='[]'::jsonb and b->'depozyt'=a->'pozyczone'
       and stary#>>'{missions,nabor.straz.v2}' is distinct from 'done'
       and nowy#>>'{missions,nabor.straz.v2}' is null) is not true
    then raise exception 'Nie można przerwać naboru'; end if;
  elsif a->>'status'='rezygnacja' and a->'wznowOd' is distinct from b->'wznowOd' then
    raise exception 'Zmiana czasu wznowienia';
  els$code$||original);
end $migration$;
commit;
