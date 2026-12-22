-- Run together with monster_exp_147.sql and boss_exp_147.sql in one transaction.
-- Old credits lack damage amounts. Preserve their original valuation.
alter table party_d02_private.combat_credit add column xp_weights jsonb;
alter table party_d02_private.combat_receipt add column xp_split jsonb;

-- Only the player's ordinal and anonymous integer damage totals leave the
-- server. Per-death order breaks exact ties without favoring the same seat.
create function party_d02_private.allocation147(weights jsonb, player_id uuid, death uuid)
returns jsonb language plpgsql stable strict security invoker set search_path='' as $$
declare spec jsonb;
begin
  if not (weights ? player_id::text) then raise exception 'Missing XP participant';end if;
  select jsonb_build_object('weights',jsonb_agg(v order by n),'index',min(n) filter(where k=player_id::text)-1)
    into spec from (
      select key k,value v,row_number() over(order by hashtextextended(key,hashtext(death::text)),key) n
      from jsonb_each_text(weights)
    ) contributors;
  return spec;
end $$;

-- Hamilton allocation using exact integer quotients and remainders. Matches
-- xpShare() in src/party/combatRewards.ts, including zero and tied amounts.
create function party_d02_private.part147(pool bigint,spec jsonb)
returns bigint language plpgsql immutable strict security invoker set search_path='' as $$
declare result bigint;
begin
  if pool<0 or jsonb_typeof(spec->'weights') is distinct from 'array' or
    exists(select from jsonb_array_elements_text(spec->'weights') v where coalesce(v,'') !~ '^[1-9][0-9]{0,39}$')
    then raise exception 'Invalid XP weights';end if;
  with w as (
    select ord,weight::numeric*pool amount,sum(weight::numeric) over() total
    from jsonb_array_elements_text(spec->'weights') with ordinality as x(weight,ord)
  ), parts as (
    select ord,div(amount,total) base, row_number() over(order by mod(amount,total) desc,ord) as r,
      pool-sum(div(amount,total)) over() extra from w
  )
  select base+case when r<=extra then 1 else 0 end into strict result from parts where ord=(spec->>'index')::integer+1;
  return result;
end $$;

-- Bind the division to the newly verified, session-local receipt only.
-- When no shared credit applies, the existing solo value is unchanged.
create function party_d02_private.earned147(pool bigint, gen text, book text, pos bigint, enemy text)
returns bigint language plpgsql stable security invoker set search_path='' as $$
declare ident uuid:=nullif(current_setting('exp.rift_player',true),'')::uuid; spec jsonb;
begin
  if ident is not null then
    select r.xp_split into spec from party_d02_private.combat_receipt r
      where r.player=ident and r.generation=gen and r.journal=book and r.seq=pos and r.kind=enemy;
  end if;
  if spec is null then return pool;end if;
  return party_d02_private.part147(case when book='extra' and enemy in ('Gryzel','Oby','Flor') then 2000 else pool end,spec);
end $$;
revoke all on function party_d02_private.allocation147(jsonb,uuid,uuid),
 party_d02_private.part147(bigint,jsonb),party_d02_private.earned147(bigint,text,text,bigint,text)
 from public,anon,authenticated;

do $migration$
declare
  inbox regprocedure:='public.party_rewards_d06(text,text,uuid,jsonb)'::regprocedure;
  pay regprocedure:='public.party_save_d06(text,text,jsonb,jsonb,text)'::regprocedure;
  validate regprocedure:='exp1129.sprawdz_walke(jsonb,jsonb,bigint,bigint,bigint,integer,bigint)'::regprocedure;
  move regprocedure:='exp1129.rozlicz_cel(jsonb,jsonb,jsonb,text,bigint,bigint,jsonb,jsonb)'::regprocedure;
  body text;
begin
  if (select md5(prosrc) from pg_proc where oid=inbox) is distinct from '8bdfb22d49f40b5674abec797d106acb'
    or (select md5(prosrc) from pg_proc where oid=pay) is distinct from '43923cd4bc60260f5dff422618509896'
    or (select md5(prosrc) from pg_proc where oid=validate) is distinct from '7b788dfd467cc90e2ab642f86ce09b15'
    or (select md5(prosrc) from pg_proc where oid=move) is distinct from '9626d4bf57977f5d4628fce9a32e8303' then
      raise exception 'D06 / XP definition has changed, verify before updating';end if;

  -- The separate /test/ build follows its own release train. Preserve its current D06 contract.
  body:=pg_get_functiondef(inbox);
  body:=replace(body,'select c.death_id,c.enemy_key,c.created_at','select c.death_id,c.enemy_key,c.created_at,c.xp_weights');
  body:=replace(body,$old$'at',q.created_at)$old$,$new$'at',q.created_at,'split',party_d02_private.allocation147(case when p_realm='prod' then q.xp_weights end,actor,q.death_id))$new$);
  if strpos(body,'c.xp_weights')=0 or strpos(body,'allocation147(')=0 then raise exception 'D06 read mismatch';end if;
  execute body;
  body:=pg_get_functiondef(pay);
  body:=replace(body,'paid party_d02_private.combat_receipt;', 'spec jsonb; paid party_d02_private.combat_receipt;');
  body:=replace(body,'perform 1 from party_d02_private.combat_credit k', 'select party_d02_private.allocation147(case when p_realm=''prod'' then k.xp_weights end,hero.id,k.death_id) into spec from party_d02_private.combat_credit k');
  body:=replace(body,'generation,journal,seq,kind,attempt)','generation,journal,seq,kind,attempt,xp_split)');
  body:=replace(body,'gen,c.journal,c.seq,c.kind,c.attempt);','gen,c.journal,c.seq,c.kind,c.attempt,spec);');
  if strpos(body,'into spec from party_d02_private')=0 or strpos(body,'attempt,xp_split')=0 or strpos(body,'attempt,spec);')=0
    then raise exception 'D06 save mismatch';end if;
  execute body;

  body:=pg_get_functiondef(move);
  body:=replace(body,'IMMUTABLE','STABLE');
  body:=replace(body,'gotowka:=gotowka||jsonb_build_object(id,suma);',
    $code$suma:=party_d02_private.earned147(suma,generacja,'ruchy',(ruch->>'nr')::bigint,kind);
  gotowka:=gotowka||jsonb_build_object(id,suma);$code$);
  if strpos(body,'earned147(')=0 or strpos(body,'STABLE')=0 then raise exception 'Move validator mismatch';end if;
  execute body;
  body:=pg_get_functiondef(validate);
  body:=replace(body,$old$licznik:='kills.'||kind;
        when 'smok'$old$,$new$kwota:=party_d02_private.earned147(kwota,gen,'extra',nx,kind);
          licznik:='kills.'||kind;
        when 'smok'$new$);
  if strpos(body,'earned147(')=0 then raise exception 'Extra validator mismatch';end if;
  execute body;
end $migration$;
