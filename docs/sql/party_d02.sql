-- D02 + D03. Temporary party state only. The game session (not a supplied
-- character name, role or JWT subject) identifies the caller. No save writes.
-- Run as one migration. A database crash may clear the unlogged party state.
create schema party_d02_private;
revoke all on schema party_d02_private from public, anon, authenticated;

create unlogged table party_d02_private.rooms (
  id uuid primary key default gen_random_uuid(),
  realm text not null check (realm in ('test','prod')),
  goal text not null check (goal in ('walk','dungeon','rift')),
  board text,
  code text unique,
  deadline timestamptz,
  ping jsonb,
  check ((board is null) = (code is not null)),
  check ((deadline is null) = (code is null)),
  unique (realm,id)
);
create index party_d02_board on party_d02_private.rooms(realm,board) where board is not null;

create unlogged table party_d02_private.members (
  realm text not null,
  player uuid not null,
  room uuid not null,
  seat bigint generated always as identity,
  hero jsonb not null,
  seen timestamptz not null,
  pose jsonb,
  moved timestamptz,
  signalled timestamptz,
  primary key(realm,player),
  foreign key(realm,room) references party_d02_private.rooms(realm,id) on delete cascade
) with (fillfactor=75);
create index party_d02_roster on party_d02_private.members(room,seat);

create unlogged table party_d02_private.attempts (
  player uuid primary key,
  since timestamptz not null,
  tries integer not null
);
alter table party_d02_private.rooms enable row level security;
alter table party_d02_private.members enable row level security;
alter table party_d02_private.attempts enable row level security;
revoke all on all tables in schema party_d02_private from public, anon, authenticated;
revoke all on all sequences in schema party_d02_private from public, anon, authenticated;

-- Six independent 5-bit samples from UUIDv4 randomness (before version bits).
create function party_d02_private.fresh_code() returns text
language plpgsql volatile set search_path = '' as $$
declare
  b bytea;
  c text;
begin
  loop
    b := uuid_send(gen_random_uuid());
    c := '';
    for i in 0..5 loop
      c := c || substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789',1+(get_byte(b,i) & 31),1);
    end loop;
    exit when not exists (select 1 from party_d02_private.rooms where code=c);
  end loop;
  return c;
end $$;

-- Only cosmetic fields from strojPostaci. No executable renderer parameters,
-- arbitrary nested objects or unbounded geometry supplied by a peer.
create function party_d02_private.valid_outfit(o jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare
  k text;
  v jsonb;
  slot text;
  obj jsonb;
begin
  if jsonb_typeof(o) is distinct from 'object' then return false; end if;
  for k,v in select * from jsonb_each(o) loop
    case
      when k='kolory' then
        if jsonb_typeof(v)<>'object' then return false; end if;
        if exists (select 1 from jsonb_each_text(v) where key not in ('skora','wlosy','mundur','spodnie','szal')
          or coalesce(value,'') !~ '^#[0-9a-fA-F]{6}$') then return false; end if;
      when k='eq' then
        if jsonb_typeof(v)<>'object' then return false; end if;
        for slot,obj in select * from jsonb_each(v) loop
          if slot not in ('helm','bron','druga','zbroja','buty') or jsonb_typeof(obj)<>'object'
            or (obj->>'typ' is distinct from slot and (slot<>'druga' or obj->>'typ' is distinct from 'bron'))
            or coalesce(obj->>'kolor','') !~ '^#[0-9a-fA-F]{6}$' then return false; end if;
          if exists (
            select 1 from jsonb_each(obj) where not case
              when key in ('typ','ksztalt') then value::text ~ '^"[a-z0-9_]{1,32}"$'
              when key in ('kolor','kolor2','zdobienie','rogi','pioro','krysztal','poswiata','strzaly','skrzydelka')
                then value::text ~ '^"#[0-9a-fA-F]{6}"$'
              when key in ('szer','dl') then value between '0.1'::jsonb and '3'::jsonb
              when key in ('nosal','kamien','naramiennik','cholewa') then jsonb_typeof(value)='boolean'
              else false end
          ) then return false; end if;
        end loop;
      when k in ('styl','plec','fryz','fryzId','oburacz','idBroni','helmTyp','bron','peleryna') then
        if v::text !~ '^"[a-zA-Z0-9_.:+-]{1,100}"$' then return false; end if;
      when k in ('rekrut','helm','naramiennik','tarcza','pas','mankiet','podwiniete') then
        if v not in ('true'::jsonb,'false'::jsonb,'1'::jsonb,'0'::jsonb) then return false; end if;
      else return false;
    end case;
  end loop;
  return true;
end $$;

-- Only the summary is visible on the named noticeboard or to an invitee.
create function party_d02_private.notice(r party_d02_private.rooms, cutoff timestamptz)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id',r.id,'goal',r.goal,'leader',m.hero->>'name',
    'level',m.hero->'level','free',4-count(*) over ())
  from party_d02_private.members m where m.room=r.id and m.seen>=cutoff
  order by m.seat limit 1
$$;
revoke all on all functions in schema party_d02_private from public, anon, authenticated;

-- D08: cosmetic attack snapshots only; fixed bounds, no new tables or RPCs.
create or replace function party_d02_private.valid_attack_history(h jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare
  e jsonb;
  seq integer;
  age integer;
  previous_seq integer := 0;
  previous_age integer := 3000;
begin
  if jsonb_typeof(h) is distinct from 'object' then return false; end if;
  if h - array['stream','events'] <> '{}'::jsonb
    or jsonb_typeof(h->'stream') is distinct from 'string'
    or coalesce(h->>'stream','') !~ '^[0-9a-f]{16}$'
    or jsonb_typeof(h->'events') is distinct from 'array' then return false; end if;
  if jsonb_array_length(h->'events') not between 1 and 8 then return false; end if;
  for e in select value from jsonb_array_elements(h->'events') loop
    if jsonb_typeof(e) is distinct from 'array' then return false; end if;
    if jsonb_array_length(e) <> 4 then return false; end if;
    if jsonb_typeof(e->0) is distinct from 'number'
      or coalesce(e->>0,'') !~ '^[1-9][0-9]{0,5}$'
      or jsonb_typeof(e->1) is distinct from 'string'
      or coalesce(e->>1,'') not in ('cios','mocny','luk','czar')
      or jsonb_typeof(e->2) is distinct from 'number'
      or not (e->2 between '-3.15'::jsonb and '3.15'::jsonb)
      or jsonb_typeof(e->3) is distinct from 'number'
      or coalesce(e->>3,'') !~ '^(0|[1-9][0-9]{0,3})$' then return false; end if;
    seq := (e->>0)::integer; age := (e->>3)::integer;
    if seq <= previous_seq or age > previous_age then return false; end if;
    previous_seq := seq; previous_age := age;
  end loop;
  return true;
end $$;
revoke all on function party_d02_private.valid_attack_history(jsonb) from public, anon, authenticated;

create function public.party_d02(p_token text, p_realm text, p_cmd jsonb, p_hero jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  t timestamptz := clock_timestamp();
  ms bigint := floor(extract(epoch from t)*1000);
  cutoff timestamptz := t - interval '2 minutes';
  res jsonb := jsonb_build_object('now',ms,'notices','[]'::jsonb,'poses','[]'::jsonb);
  denied jsonb := res || '{"error":"denied"}'::jsonb;
  actor uuid;
  nickname text;
  actor_hero jsonb;
  op text := p_cmd->>'op';
  board_key text := p_cmd->>'board';
  xy jsonb := nullif(p_cmd->'pose','null'::jsonb);
  cmd_code text := p_cmd->>'code';
  r party_d02_private.rooms%rowtype;
  leader uuid;
  n integer;
  roster jsonb;
  poses jsonb;
  info jsonb;
  listings jsonb;
  err text;
begin
  if p_realm is null or p_realm not in ('test','prod') or p_token is null or octet_length(p_token) not between 1 and 512
    or op is null or op not in ('sync','read','inspect','create','join','boardJoin','renew','signal','leave')
    or octet_length(p_cmd::text)>1024 or octet_length(p_hero::text)>4096
    or (board_key is not null and (octet_length(board_key) not between 1 and 160 or board_key ~ '[[:cntrl:]]'))
  then return denied; end if;

  select a.id,a.name into actor,nickname from public._player_by_token(p_token) a;
  if actor is null then return denied; end if;

  if op='sync' and xy is not null then
    if jsonb_typeof(xy)<>'object' then return denied; end if;
    if not coalesce(
      xy - array['lat','lon','angle','level','walking','lift','attack','attackKind','attackAngle','attacks'] = '{}'::jsonb
      and (not (xy ? 'attacks') or party_d02_private.valid_attack_history(xy->'attacks'))
      and xy->'lat' between '-90'::jsonb and '90'::jsonb
      and xy->'lon' between '-180'::jsonb and '180'::jsonb
      and xy->'angle' between '-3.15'::jsonb and '3.15'::jsonb
      and xy->'lift' between '-128'::jsonb and '128'::jsonb
      and xy->'level' in ('-1'::jsonb,'0'::jsonb,'1'::jsonb)
      and jsonb_typeof(xy->'walking')='boolean'
      -- Optional last attack, shown to the party as an animation only (no damage, no target).
      and case when xy ? 'attack' then
        coalesce(xy->>'attack','') ~ '^[1-9][0-9]{0,5}$' and jsonb_typeof(xy->'attack')='number'
        and coalesce(xy->>'attackKind','') in ('cios','mocny','luk','czar')
        and jsonb_typeof(xy->'attackAngle')='number' and xy->'attackAngle' between '-3.15'::jsonb and '3.15'::jsonb
        else not (xy ? 'attackKind' or xy ? 'attackAngle') end,false)
    then return denied; end if;
  end if;
  if op in ('join','boardJoin','create') or (op='sync' and p_hero is not null and p_hero<>'{}'::jsonb) then
    if coalesce((p_hero->'level')::text,'') !~ '^[1-9][0-9]{0,5}$'
      or not party_d02_private.valid_outfit(p_hero->'outfit') then return denied; end if;
    actor_hero := jsonb_build_object('name',nickname,'level',p_hero->'level','outfit',p_hero->'outfit');
  end if;

  -- Throttle code guesses and changes across realms, even after a new login.
  if op in ('inspect','join','boardJoin','create','renew') then
    insert into party_d02_private.attempts as a values (actor,t,1)
      on conflict (player) do update set
        tries=case when a.since<=t-interval '60 seconds' then 1 else a.tries+1 end,
        since=case when a.since<=t-interval '60 seconds' then t else a.since end
      where a.tries<12 or a.since<=t-interval '60 seconds';
    if not found then return denied; end if;
  end if;

  -- Only rare membership/code changes share a lock. Sync serializes per party.
  -- All reads age out missing peers; a new party also sweeps abandoned rows.
  if op in ('create','join','boardJoin','leave','renew') then
    perform pg_advisory_xact_lock(20641219, 2);
    if op='create' then
      delete from party_d02_private.rooms g where not exists
        (select 1 from party_d02_private.members m where m.room=g.id and m.seen>=cutoff);
      delete from party_d02_private.attempts where player in (
        select player from party_d02_private.attempts where since<t-interval '1 day'
        limit 128 for update skip locked
      );
    end if;
  end if;

  select g.* into r from party_d02_private.rooms g
    join party_d02_private.members m on m.room=g.id
    where m.realm=p_realm and m.player=actor for update of g;
  if r.id is not null then
    delete from party_d02_private.members where room=r.id and seen<cutoff;
    if not exists (select 1 from party_d02_private.members where room=r.id and player=actor) then
      if not exists (select 1 from party_d02_private.members where room=r.id) then
        delete from party_d02_private.rooms where id=r.id;
      end if;
      r := null;
    end if;
  end if;

  if r.id is not null and op in ('create','join','boardJoin','inspect') then
    err := 'member';
  elsif op='create' then
    if coalesce(p_cmd->>'goal','') not in ('walk','dungeon','rift') then return denied; end if;
    insert into party_d02_private.rooms (realm,goal,board,code,deadline)
      values(p_realm,p_cmd->>'goal',board_key,
        case when board_key is null then party_d02_private.fresh_code() end,
        case when board_key is null then t+interval '20 minutes' end)
      returning * into r;
    insert into party_d02_private.members (realm,player,room,hero,seen) values(p_realm,actor,r.id,actor_hero,t);
  elsif op in ('join','boardJoin','inspect') then
    if op='boardJoin' then
      if board_key is null or coalesce(p_cmd->>'id','') !~ '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$' then
        return res || '{"error":"invalid"}'::jsonb;
      end if;
      select * into r from party_d02_private.rooms
        where realm=p_realm and id=(p_cmd->>'id')::uuid and board=board_key for update;
    elsif cmd_code ~ '^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$' then
      select * into r from party_d02_private.rooms where realm=p_realm and code=cmd_code for update;
    end if;
    if r.id is null then return res || '{"error":"invalid"}'::jsonb; end if;
    if r.deadline<=t then return res || '{"error":"expired"}'::jsonb; end if;
    delete from party_d02_private.members where room=r.id and seen<cutoff;
    select count(*) into n from party_d02_private.members where room=r.id;
    if n=0 then
      delete from party_d02_private.rooms where id=r.id;
      return res || '{"error":"expired"}'::jsonb;
    end if;
    if op='inspect' then return res || jsonb_build_object('preview',party_d02_private.notice(r,cutoff)); end if;
    if n>=4 then return res || '{"error":"full"}'::jsonb; end if;
    insert into party_d02_private.members (realm,player,room,hero,seen) values(p_realm,actor,r.id,actor_hero,t);
  elsif op='leave' and r.id is not null then
    delete from party_d02_private.members where room=r.id and player=actor;
    if not exists (select 1 from party_d02_private.members where room=r.id) then
      delete from party_d02_private.rooms where id=r.id;
    elsif r.board is null then
      update party_d02_private.rooms set code=party_d02_private.fresh_code(),
        deadline=t+interval '20 minutes', ping=null where id=r.id;
    end if;
    return res;
  elsif op='renew' then
    select m.player into leader from party_d02_private.members m where m.room=r.id order by seat limit 1;
    if leader=actor and r.board is null then
      update party_d02_private.rooms set code=party_d02_private.fresh_code(),
        deadline=t+interval '20 minutes' where id=r.id returning * into r;
    else err := 'denied'; end if;
  elsif op='signal' then
    update party_d02_private.members set signalled=t where room=r.id and player=actor
      and (signalled is null or signalled<=t-interval '500 milliseconds')
      and p_cmd->>'signal' in ('here','wait','ready');
    if found then
      update party_d02_private.rooms set ping=jsonb_build_object('name',nickname,'at',ms,
        'signal',p_cmd->>'signal','seq',greatest(ms,1+(ping->>'seq')::bigint)) where id=r.id returning * into r;
    else err := 'denied'; end if;
  end if;

  if op='read' and board_key is not null then
    select jsonb_agg(q.entry) into listings from (
      select party_d02_private.notice(g,cutoff) as entry from party_d02_private.rooms g
      where realm=p_realm and board=board_key and exists
        (select 1 from party_d02_private.members m where m.room=g.id and m.seen>=cutoff)
      order by g.id limit 32
    ) q;
    if listings is not null then res := res || jsonb_build_object('notices',listings); end if;
  end if;
  if err is not null then res := res || jsonb_build_object('error',err); end if;
  if r.id is null then return res; end if;

  -- Empty sync clears the pose. Repeated idle frames need no per-frame write.
  if op='sync' then
    update party_d02_private.members m set pose=xy, moved=t, seen=t, hero=coalesce(actor_hero,m.hero)
      where m.room=r.id and m.player=actor and (
        (m.pose is distinct from xy and (xy is null or m.moved is null or m.moved<=t-interval '110 milliseconds'))
        or m.moved is null or m.moved<t-interval '1 second' or (actor_hero is not null and m.hero<>actor_hero));
  else
    update party_d02_private.members m set seen=t where m.room=r.id and m.player=actor and m.seen<t-interval '5 seconds';
  end if;
  -- Display names may repeat. Never expose account, session or character IDs.
  select (array_agg(m.player order by seat))[1],
    jsonb_agg(m.hero || jsonb_build_object('seat',m.seat,'self',m.player=actor) order by seat),
    jsonb_agg(jsonb_build_object('name',m.hero->>'name','seat',m.seat,'pose',m.pose,
      'ageMs',greatest(0,floor(extract(epoch from (t-m.moved))*1000))) order by seat)
      filter (where m.pose is not null and m.moved>=t-interval '6 seconds')
    into leader,roster,poses from party_d02_private.members m where m.room=r.id;
  info := jsonb_build_object('id',r.id,'goal',r.goal,'members',roster);
  if r.board is not null then info := info || jsonb_build_object('board',r.board); end if;
  if leader=actor and r.deadline>t then
    info := info || jsonb_build_object('invite',jsonb_build_object('code',r.code,'until',floor(extract(epoch from r.deadline)*1000)));
  end if;
  if (r.ping->>'at')::bigint>=ms-6000 then info := info || jsonb_build_object('ping',r.ping); end if;
  return res || jsonb_build_object('party',info,'poses',coalesce(poses,'[]'::jsonb));
end $$;
revoke all on function public.party_d02(text,text,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.party_d02(text,text,jsonb,jsonb) to anon, authenticated;
