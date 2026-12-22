-- Apply after street.sql. No historical positions or raw coordinates in the roster.
begin;
create table street146.friendships (
  link uuid primary key default gen_random_uuid(),
  sender uuid not null references public.players(id) on delete cascade,
  recipient uuid not null references public.players(id) on delete cascade,
  created timestamptz not null default now(), accepted boolean not null default false,
  sender_share boolean not null default false, recipient_share boolean not null default false,
  check (sender<>recipient)
);
create unique index friendship_pair on street146.friendships(least(sender,recipient),greatest(sender,recipient));
create index friendship_sender on street146.friendships(sender);
create index friendship_recipient on street146.friendships(recipient);
create table street146.friend_cooldown (
  actor uuid primary key references public.players(id) on delete cascade, until_at timestamptz not null
);
alter table street146.friendships enable row level security;
alter table street146.friend_cooldown enable row level security;
revoke all on street146.friendships,street146.friend_cooldown from public,anon,authenticated;

-- A block also cancels pending requests. Unblocking cannot restore sharing.
create function street146.forget_friend() returns trigger language plpgsql set search_path='' as $$
begin
  delete from street146.friendships where least(sender,recipient)=least(new.actor,new.target)
    and greatest(sender,recipient)=greatest(new.actor,new.target);
  return new;
end $$;
revoke all on function street146.forget_friend() from public,anon,authenticated;
create trigger forget_blocked after insert on street146.blocks for each row execute function street146.forget_friend();

create function street146.bearing(a jsonb,b jsonb) returns integer
language sql immutable strict set search_path='' as $$
  with angles as (select radians((a->>'lat')::float8) x,radians((b->>'lat')::float8) y,
    radians((b->>'lon')::float8-(a->>'lon')::float8) z)
  select (8+round(degrees(atan2(sin(z)*cos(y),cos(x)*sin(y)-sin(x)*cos(y)*cos(z)))/45)::int)%8 from angles
$$;
revoke all on function street146.bearing(jsonb,jsonb) from public,anon,authenticated;

-- Use the nearest known town as a landmark, never as proof of city boundaries.
create function street146.town(p jsonb) returns text language sql stable strict set search_path='' as $$
  select name from (
    select m.name,street146.meters(p,jsonb_build_object('lat',m.lat,'lon',m.lon,'level',p->'level')) d
    from public.ma_miasta m where m.lat between (p->>'lat')::float8-0.14 and (p->>'lat')::float8+0.14
  ) t where d<=15000 order by d,name limit 1
$$;
revoke all on function street146.town(jsonb) from public,anon,authenticated;

create function public.street_friends(p_token text,p_cmd jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  who uuid; dest uuid; op text:=p_cmd->>'op'; stamp timestamptz:=clock_timestamp();
  fresh timestamptz:=stamp-interval '5 seconds'; mypose jsonb; result jsonb; note text; n int;
begin
  if p_token is null or octet_length(p_token) not between 1 and 512 or octet_length(p_cmd::text)>512
    or op is null or op not in ('list','request','accept','remove','share') then return null; end if;
  select p.id into who from public._player_by_token(p_token) p;
  if who is null then return null; end if;
  if op<>'list' then perform pg_advisory_xact_lock(14602,1); end if;
  if op='request' then
    insert into street146.friend_cooldown as c values(who,stamp+interval '3 seconds')
      on conflict(actor) do update set until_at=excluded.until_at where c.until_at<=stamp;
    if not found then return '{"error":"wait"}'::jsonb;end if;
    if p_cmd?'handle' then
      select l.actor into dest from street146.live l join public.players p on p.id=l.actor
        join street146.live me on me.actor=who where l.handle::text=p_cmd->>'handle'
        and l.seen>=fresh and me.seen>=fresh and l.sid=p.token_hash and street146.meters(me.pose,l.pose)<=500;
    elsif length(trim(p_cmd->>'name')) between 1 and 64 then
      -- Names are not unique. Never pick an arbitrary recipient.
      begin
        select p.id into strict dest from public.players p
          where lower(p.name)=lower(trim(p_cmd->>'name')) and not p.dead;
      exception
        when no_data_found then return '{"error":"unavailable"}'::jsonb;
        when too_many_rows then return '{"error":"ambiguous"}'::jsonb;
      end;
    end if;
    if dest is null or dest=who or street146.denied(who,dest) then return '{"error":"unavailable"}'::jsonb;end if;
    delete from street146.friendships where not accepted and created<stamp-interval '7 days'
      and (sender in(who,dest) or recipient in(who,dest));
    if (select count(*) from street146.friendships where sender=who or recipient=who)>=100
      or (select count(*) from street146.friendships where sender=dest or recipient=dest)>=100
      or (select count(*) from street146.friendships where sender=who and not accepted)>=15 then
      return '{"error":"full"}'::jsonb;
    end if;
    insert into street146.friendships(sender,recipient) values(who,dest) on conflict do nothing;
    note:=case when found then 'sent' else 'exists' end;
  elsif op in ('accept','remove','share') then
    if op='accept' then
      update street146.friendships set accepted=true where link::text=p_cmd->>'id'
        and recipient=who and not accepted and created>=stamp-interval '7 days'
        and not street146.denied(sender,recipient);
    elsif op='remove' then
      delete from street146.friendships where link::text=p_cmd->>'id' and who in(sender,recipient);
    else
      if jsonb_typeof(p_cmd->'value') is distinct from 'boolean' then return null;end if;
      update street146.friendships set
        sender_share=case when sender=who then (p_cmd->>'value')::boolean else sender_share end,
        recipient_share=case when recipient=who then (p_cmd->>'value')::boolean else recipient_share end
        where link::text=p_cmd->>'id' and who in(sender,recipient) and accepted and not street146.denied(sender,recipient);
    end if;
    get diagnostics n=row_count;
    if n=0 then return '{"error":"gone"}'::jsonb; end if;
  end if;
  select v.pose into mypose from street146.live v join public.players p on p.id=v.actor
    where v.actor=who and v.sid=p.token_hash and v.seen>=fresh;
  with links as (
    select f.link,f.accepted,f.sender=who outgoing,
      case when f.sender=who then f.recipient else f.sender end other,
      case when f.sender=who then f.sender_share else f.recipient_share end sharing,
      case when f.sender=who then f.recipient_share else f.sender_share end visible
    from street146.friendships f where who in(f.sender,f.recipient)
      and (f.accepted or f.created>=stamp-interval '7 days') and not street146.denied(f.sender,f.recipient)
  ), roster as (
    select f.*,p.name,v.actor is not null online,v.pose,
      case when f.visible then street146.meters(mypose,v.pose) end d
    from links f join public.players p on p.id=f.other
      left join street146.live v on f.accepted and v.actor=f.other and v.seen>=fresh and v.sid=p.token_hash
        and p.session_open and not p.dead and p.session_expires_at>stamp
  )
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id',link,'name',name,
    'state',case when accepted then 'friend' when outgoing then 'sent' else 'received' end,
    'online',case when accepted then online end,'sharing',case when accepted then sharing end,
    'town',case when d<21000000 then street146.town(pose) end,
    'meters',case when d<21000000 then (round(d/50)*50)::int end,
    'bearing',case when d between 25 and 21000000 then street146.bearing(mypose,pose) end))
    order by accepted,online desc,outgoing,name),'[]') into result from roster;
  return jsonb_build_object('items',result,'notice',note);
end $$;
revoke all on function public.street_friends(text,jsonb) from public,anon,authenticated;
grant execute on function public.street_friends(text,jsonb) to anon,authenticated;
commit;
