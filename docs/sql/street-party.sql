-- Private bridge to the live D02 party. Only the authenticated street RPC may
-- call these functions, after checking proximity, invitation, owner and expiry.
-- The invite records a room or the nil UUID for a solo sender. Nothing is
-- created on send, decline or timeout. No grant to any client.
create or replace function party_d02_private.street_room(p_player uuid) returns uuid
language sql stable security invoker set search_path = '' as $$
  select m.room from party_d02_private.members m where m.realm='prod' and m.player=p_player
    and m.seen>=statement_timestamp()-interval '2 minutes'
$$;

create or replace function party_d02_private.street_invite(p_token text, p_hero jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  actor uuid;
  room_id uuid;
begin
  if p_token is null or octet_length(p_token) not between 1 and 512
    or octet_length(p_hero::text)>4096 or coalesce((p_hero->'level')::text,'') !~ '^[1-9][0-9]{0,5}$'
    or party_d02_private.valid_outfit(p_hero->'outfit') is not true then return null; end if;
  select a.id into actor from public._player_by_token(p_token) a;
  if actor is null then return null; end if;
  room_id:=party_d02_private.street_room(actor);
  if room_id is null then return '00000000-0000-0000-0000-000000000000'::uuid; end if;
  return (select r.id from party_d02_private.rooms r where r.realm='prod' and r.id=room_id
    and r.board is null and r.deadline>clock_timestamp() and actor=(
      select m.player from party_d02_private.members m where m.room=r.id
        and m.seen>=statement_timestamp()-interval '2 minutes' order by m.seat limit 1)
    and (select count(*) from party_d02_private.members m where m.room=r.id
        and m.seen>=statement_timestamp()-interval '2 minutes')<4);
end $$;

create or replace function party_d02_private.street_join(
  p_token text, p_hero jsonb, p_sender uuid, p_room uuid, p_sender_hero jsonb
) returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  actor uuid;
  nickname text;
  t timestamptz;
  cutoff timestamptz;
  r party_d02_private.rooms%rowtype;
  result jsonb;
  solo boolean := p_room='00000000-0000-0000-0000-000000000000'::uuid;
begin
  if p_room is null or p_sender is null or p_token is null or octet_length(p_token) not between 1 and 512
    or octet_length(p_sender_hero::text)>4096 or coalesce((p_sender_hero->'level')::text,'') !~ '^[1-9][0-9]{0,5}$'
    or party_d02_private.valid_outfit(p_sender_hero->'outfit') is not true then return false; end if;
  select a.id into actor from public._player_by_token(p_token) a;
  if actor is null or actor=p_sender then return false; end if;

  -- Match D02 lock order: rate-limit rows, then global membership lock, then room.
  insert into party_d02_private.attempts(player,since,tries)
    select id,clock_timestamp(),0 from unnest(array[actor,p_sender]) u(id)
    where solo or id=actor order by id on conflict(player) do nothing;
  perform 1 from party_d02_private.attempts a where a.player=actor or (solo and a.player=p_sender)
    order by a.player for update;
  perform pg_advisory_xact_lock(20641219,2);
  t:=clock_timestamp();
  cutoff:=t-interval '2 minutes';
  select a.name into nickname from public.players a where a.id=p_sender and not a.dead
    and a.session_open and a.session_expires_at>t;
  if not found or party_d02_private.street_room(actor) is not null then return false; end if;

  if solo then
    -- The sender's token never leaves their client. Mirror D02's private
    -- walk creation, using the validated invitation as the sender's consent.
    if party_d02_private.street_room(p_sender) is not null then return false; end if;
    update party_d02_private.attempts a set
      tries=case when a.since<=t-interval '60 seconds' then 1 else a.tries+1 end,
      since=case when a.since<=t-interval '60 seconds' then t else a.since end
      where a.player=p_sender and (a.tries<12 or a.since<=t-interval '60 seconds');
    if not found then return false; end if;
    delete from party_d02_private.rooms g where g.realm='prod' and not exists
      (select 1 from party_d02_private.members m where m.room=g.id and m.seen>=cutoff);
    delete from party_d02_private.members m where m.realm='prod' and m.player=p_sender and m.seen<cutoff;
    if exists(select from party_d02_private.members m where m.realm='prod' and m.player=p_sender)
      then return false; end if;
    insert into party_d02_private.rooms(realm,goal,code,deadline)
      values('prod','walk',party_d02_private.fresh_code(),t+interval '20 minutes') returning * into r;
    insert into party_d02_private.members(realm,player,room,hero,seen)
      values('prod',p_sender,r.id,jsonb_build_object('name',nickname,
        'level',p_sender_hero->'level','outfit',p_sender_hero->'outfit'),t);
  else
    select g.* into r from party_d02_private.rooms g where g.realm='prod' and g.id=p_room
      and g.board is null and g.deadline>t for update;
    if not found or p_sender is distinct from (select m.player from party_d02_private.members m
      where m.room=r.id and m.seen>=cutoff order by m.seat limit 1) then return false; end if;
  end if;
  -- The existing join enforces capacity, expiry, game identity, attempt quota,
  -- and valid appearance. The short code never travels in a street response.
  result:=public.party_d02(p_token,'prod',jsonb_build_object('op','join','code',r.code),p_hero);
  if result ? 'error' or (result#>>'{party,id}') is distinct from r.id::text then
    if solo then delete from party_d02_private.rooms where id=r.id; end if;
    return false;
  end if;
  return true;
end $$;

revoke all on function party_d02_private.street_room(uuid),
  party_d02_private.street_invite(text,jsonb),
  party_d02_private.street_join(text,jsonb,uuid,uuid,jsonb) from public, anon, authenticated;
