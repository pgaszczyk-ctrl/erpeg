-- After D04. combat_credit is the server's frozen decision at death.
-- Keep receipts across logouts, party cleanup, leader changes and credit pruning.
begin;
create table if not exists party_d02_private.combat_receipt (
  realm text not null check (realm in ('test','prod')),
  death_id uuid not null,
  player uuid not null,
  generation text not null,
  journal text not null check (journal in ('ruchy','extra')),
  seq bigint not null check (seq > 0),
  kind text not null,
  attempt uuid not null,
  paid_at timestamptz not null default clock_timestamp(),
  primary key(realm, death_id, player),
  unique(player, generation, journal, seq)
);
alter table party_d02_private.combat_receipt enable row level security;
revoke all on party_d02_private.combat_receipt from public, anon, authenticated;
create index if not exists combat_credit_inbox_d06
  on party_d02_private.combat_credit (realm,player,created_at,death_id);

-- Optional exact lookup on death, or paged recovery after a lost death packet.
create or replace function public.party_rewards_d06(p_token text,p_realm text,
  p_death uuid default null,p_after jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid;
begin
  if p_realm is null or p_realm not in ('test','prod') or p_token is null
     or octet_length(p_token) not between 1 and 512 or octet_length(p_after::text)>256
  then raise exception 'D06: invalid'; end if;
  select a.id into actor from public._player_by_token(p_token) a;
  if actor is null then raise exception 'Sesja wygasła'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('deathId',q.death_id,'enemyKey',q.enemy_key,
      'at',q.created_at) order by q.created_at,q.death_id)
    from (
      select c.death_id,c.enemy_key,c.created_at
      from party_d02_private.combat_credit c
      where c.realm=p_realm and c.player=actor and (p_death is null or c.death_id=p_death)
        and (p_after is null or (c.created_at,c.death_id)>
          ((p_after->>'at')::timestamptz,(p_after->>'deathId')::uuid))
        and not exists (select from party_d02_private.combat_receipt r
          where r.realm=c.realm and r.death_id=c.death_id and r.player=c.player)
      order by c.created_at,c.death_id limit 32
    ) q
  ),'[]'::jsonb);
end $$;

-- Existing v2 is the only writer of players. Its session lock, EXP, quest,
-- loot, revision, exact-retry and fog checks all remain in force.
create or replace function public.party_save_d06(p_token text,p_realm text,
  p_claims jsonb,p_save jsonb,p_exp text)
returns boolean language plpgsql security definer set search_path='' as $$
declare
  hero public.players;
  world jsonb := p_save->'swiat';
  old_world jsonb;
  gen text := world->>'generacja';
  c record;
  paid party_d02_private.combat_receipt;
  required jsonb := '{}';
  n bigint;
begin
  if p_realm is null or p_realm not in ('test','prod') or p_token is null
    or octet_length(p_token) not between 1 and 512 or jsonb_typeof(p_claims) is distinct from 'array'
    or jsonb_array_length(p_claims) not between 1 and 256
    or octet_length(p_claims::text)>2097152 or gen is null
    or p_save->'wersjaExp' is distinct from '2'::jsonb
  then raise exception 'D06: invalid'; end if;
  hero := exp1129.zablokuj_token(p_token);
  old_world := hero.save->'swiat';
  if gen is distinct from old_world->>'generacja' or
     (select count(distinct (v->>'deathId')::uuid) from jsonb_array_elements(p_claims) v)
       <> jsonb_array_length(p_claims)
  then raise exception 'D06: invalid batch'; end if;

  for c in select * from jsonb_to_recordset(p_claims) as x(
    "deathId" uuid,"enemyKey" text,kind text,journal text,seq bigint,attempt uuid)
  loop
    select * into paid from party_d02_private.combat_receipt r
      where r.realm=p_realm and r.player=hero.id and r.death_id=c."deathId";
    if found then
      -- A later queued snapshot may include this same event after a lost ACK.
      if (paid.generation,paid.journal,paid.seq,paid.kind,paid.attempt)
        is distinct from (gen,c.journal,c.seq,c.kind,c.attempt)
      then raise exception 'D06: already paid'; end if;
      continue;
    end if;
    perform 1 from party_d02_private.combat_credit k where k.realm=p_realm
      and k.player=hero.id and k.death_id=c."deathId" and k.enemy_key=c."enemyKey" for share;
    if not found or split_part(c."enemyKey",'|',1) is distinct from c.kind or length(c.kind) not between 1 and 128 or left(c.kind,1)='!'
    then raise exception 'D06: denied'; end if;

    -- Bind this receipt to one NEW kill in this player's journal.
    if c.journal='ruchy' then
      if c.seq<=coalesce((old_world->>'nr')::bigint,0) or c.seq>(world->>'nr')::bigint
        or not exists(select from jsonb_array_elements(world->'ruchy') v
          where (v->>'nr')::bigint=c.seq and v#>>'{a,kind}'=c.kind)
      then raise exception 'D06: missing move'; end if;
    elsif c.journal='extra' then
      if c.seq<=coalesce((old_world->>'nrExtra')::bigint,0) or c.seq>(world->>'nrExtra')::bigint
        or not exists(select from jsonb_array_elements(world->'extra') v
          where (v->>'nr')::bigint=c.seq and v->>'typ'='wrog' and v->>'kind'=c.kind)
      then raise exception 'D06: missing extra'; end if;
    else raise exception 'D06: invalid journal';
    end if;
    n := coalesce((required->>c.kind)::bigint,0)+1;
    required := jsonb_set(required,array[c.kind],to_jsonb(n));
    if coalesce((p_save->'stats'->'kills'->>c.kind)::bigint,0)
      < coalesce((hero.save->'stats'->'kills'->>c.kind)::bigint,0)+n
    then raise exception 'D06: missing kill'; end if;
    insert into party_d02_private.combat_receipt(realm,death_id,player,generation,journal,seq,kind,attempt)
      values(p_realm,c."deathId",hero.id,gen,c.journal,c.seq,c.kind,c.attempt);
  end loop;
  if public.save_game_v2(p_token,p_save,p_exp) is distinct from true
  then raise exception 'D06: save failed'; end if;
  return true;
end $$;
revoke all on function public.party_rewards_d06(text,text,uuid,jsonb),
  public.party_save_d06(text,text,jsonb,jsonb,text) from public, anon, authenticated;
grant execute on function public.party_rewards_d06(text,text,uuid,jsonb),
  public.party_save_d06(text,text,jsonb,jsonb,text) to anon, authenticated;
commit;
