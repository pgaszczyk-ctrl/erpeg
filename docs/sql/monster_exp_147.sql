-- Apply after the D06 combat_credit.xp_weights addition. D05 batches already
-- execute D04 once per command, under the same room lock.
do $migration$
declare
  fn regprocedure := 'public.party_combat_d04(text,text,jsonb)'::regprocedure;
  original text := $old$          insert into combat_credit(realm,death_id,player,enemy_key,created_at)
            select distinct p_realm,e.death,m.player,e.enemy_key,t from members m
            join combat_hit ch on ch.player=m.player and ch.life=e.life and ch.amount>0
            where m.room=rid and m.moved>=cutoff and (m.pose->>'level')::numeric=0 and metres(m.pose,e.pos)<=200;$old$;
  replacement text := $new$          -- Only accepted, committed hits on this life count. Their amounts
          -- are capped at actual remaining HP, including 6-place wave resets.
          -- A departed contributor cannot transfer their share to the finisher.
          with totals as (
            select ch.player,round(sum(ch.amount)*1000000)::bigint as weight
            from combat_hit ch
            where ch.realm=p_realm and ch.life=e.life and ch.amount>0
            group by ch.player
          ), frozen as (
            select jsonb_object_agg(player::text,weight) as weights from totals where weight>0
          )
          insert into combat_credit(realm,death_id,player,enemy_key,created_at,xp_weights)
            select p_realm,e.death,m.player,e.enemy_key,t,f.weights
            from members m cross join frozen f
            where m.room=rid and m.moved>=cutoff and (m.pose->>'level')::numeric=0
              and metres(m.pose,e.pos)<=200 and f.weights ? m.player::text;$new$;
  body text := pg_get_functiondef(fn);
begin
  if (select md5(prosrc) from pg_proc where oid=fn) is distinct from '0adacc1a7c32a3ec1bc01bc9382faafa'
    or array_length(string_to_array(body,original),1)<>2 then
    raise exception 'Unexpected D04 monster credit definition';
  end if;
  perform xp_weights from party_d02_private.combat_credit limit 0;
  execute replace(body,original,replacement);
end $migration$;
