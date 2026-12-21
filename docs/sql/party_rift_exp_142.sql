-- After D06. Bind the EXP v2 journal to the D06 receipt from this save.
-- No catalog unlock for ordinary solo kills. Preserve the existing signatures and grants.
begin;
do $migration$
declare
  fn regprocedure := 'exp1129.sprawdz_walke(jsonb,jsonb,bigint,bigint,bigint,integer,bigint)'::regprocedure;
  pay regprocedure := 'public.party_save_d06(text,text,jsonb,jsonb,text)'::regprocedure;
  body text;
  original text := 'kwota:=exp1129.zaokr_walki(exp1129.baza_walki(katalog,panel,kind,p)*mnoz);';
  call_save text := 'if public.save_game_v2(p_token,p_save,p_exp) is distinct from true';
begin
  if (select md5(prosrc) from pg_proc where oid=fn) is distinct from '4c8cd4cf939b0e52c6ae7ff8e962d09a'
    or (select md5(prosrc) from pg_proc where oid=pay) is distinct from '2921201e5049c22ae9babe708a7f2545'
    then raise exception 'Unexpected EXP v2 or D06 version'; end if;
  body:=pg_get_functiondef(fn);
  if array_length(string_to_array(body,original),1)<>2 then raise exception 'Unexpected validator'; end if;
  execute replace(body,original,$code$if kind in ('Gryzel','Oby','Flor') then
            if (p=1 and mnoz=1 and exists (
              select from party_d02_private.combat_receipt r
              where r.player=nullif(current_setting('exp.rift_player',true),'')::uuid
              and r.generation=gen and r.journal='extra' and r.seq=nx and r.kind=wpis.zd->>'kind'
            )) is not true then raise exception 'Brak potwierdzenia wyprawy'; end if;
            kwota:=1050;
          else
            $code$||original||E'\n          end if;');
  body:=pg_get_functiondef(pay);
  if array_length(string_to_array(body,call_save),1)<>2 then raise exception 'Unexpected D06'; end if;
  execute replace(body,call_save,$code$perform set_config('exp.rift_player',hero.id::text,true);
  $code$||call_save);
end $migration$;
commit;
