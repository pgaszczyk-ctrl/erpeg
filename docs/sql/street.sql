-- Worldwide street presence. Each player owns one latest game pose. Never publish
-- the players table, its primary key, session token, save or account identifier.
create schema if not exists street146;
revoke all on schema street146 from public,anon,authenticated;
create unlogged table street146.live(
 actor uuid primary key, handle uuid unique not null default gen_random_uuid(),
 sid text not null, seen timestamptz not null, lat double precision not null, pose jsonb not null,
 hero jsonb not null, revision uuid not null default gen_random_uuid(), nick text not null,
 voice_ok boolean not null, enabled boolean not null default false, muted boolean not null default false,
 spoke timestamptz, speech jsonb, asked timestamptz, paired uuid, accepted timestamptz
) with (fillfactor=75);
create index street146_lat on street146.live(lat);
create unlogged table street146.asks(
 target uuid primary key, sender uuid unique not null, kind text not null,
 id uuid unique not null default gen_random_uuid(), expires timestamptz not null, room uuid
);
create unlogged table street146.signals(
 id bigint generated always as identity primary key, sender uuid not null, target uuid not null,
 at_time timestamptz not null, data jsonb not null
);
create index street146_incoming on street146.signals(target,id);
create table street146.limits(
 actor uuid not null, target uuid not null, refusals int not null, until_at timestamptz not null,
 primary key(actor,target)
);
create table street146.blocks(
 actor uuid not null, target uuid not null, id uuid unique not null default gen_random_uuid(),
 nick text not null, primary key(actor,target)
);
create table street146.reports(
 actor uuid not null, target uuid not null, reason text not null, at_time timestamptz not null,
 primary key(actor,target)
);
-- Soft daily payload ceiling shared by the new feature. Existing party and save
-- calls remain available when this budget runs out.
create unlogged table street146.budget(day date primary key, used bigint not null);
alter table street146.live enable row level security;
alter table street146.asks enable row level security;
alter table street146.signals enable row level security;
alter table street146.limits enable row level security;
alter table street146.blocks enable row level security;
alter table street146.reports enable row level security;
alter table street146.budget enable row level security;
revoke all on all tables in schema street146 from public,anon,authenticated;
revoke all on all sequences in schema street146 from public,anon,authenticated;

create function street146.meters(a jsonb,b jsonb) returns double precision
language sql immutable strict set search_path='' as $$
 select case when ((a->>'level')='-1') <> ((b->>'level')='-1') then 1e9 else
 12742017.6*asin(sqrt(least(1.0,
 sin(radians((a->>'lat')::float8-(b->>'lat')::float8)/2)^2+
 cos(radians((a->>'lat')::float8))*cos(radians((b->>'lat')::float8))*
 sin(radians((a->>'lon')::float8-(b->>'lon')::float8)/2)^2))) end
$$;
create function street146.denied(a uuid,b uuid) returns boolean language sql stable set search_path='' as $$
 select exists(select from street146.blocks x where (x.actor=a and x.target=b) or (x.actor=b and x.target=a))
$$;
create function street146.person(l street146.live) returns jsonb language sql immutable set search_path='' as $$
 select jsonb_build_object('id',l.handle,'name',l.nick,'level',l.hero->'level','child',true,'outfit',l.hero->'outfit')
$$;
create function street146.valid_pose(xy jsonb) returns boolean language sql immutable set search_path='' as $$
 select coalesce(
      xy -array['lat','lon','angle','level','walking','lift','attack','attackKind','attackAngle','attacks'] = '{}'::jsonb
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
$$;
revoke all on all functions in schema street146 from public,anon,authenticated;

create function public.street_sync(p_token text,p_pose jsonb,p_hero jsonb,p_cmd jsonb,p_known jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 t timestamptz:=clock_timestamp(); today date:=(t at time zone 'UTC')::date;
 cutoff timestamptz:=t-interval '5 seconds';
 who uuid; nickname text; sid0 text; trusted boolean;
 me street146.live%rowtype; other street146.live%rowtype; ask street146.asks%rowtype;
 op text:=p_cmd->>'type'; dest text:=p_cmd->>'to'; kind0 text:=p_cmd->>'kind';
 found_peer boolean:=false; d double precision; note text; r uuid; n int; until0 timestamptz;
 room0 uuid; same_room boolean; teammate bigint; can_talk boolean; packet jsonb; result jsonb;
 peers jsonb:='[]'; people jsonb:='[]'; friends jsonb:='[]'; blocked0 jsonb:='[]';
 messages jsonb:='[]'; signals0 jsonb:='[]'; invite0 jsonb; sending jsonb; item record;
begin
 if p_token is null or octet_length(p_token) not between 1 and 512 or octet_length(p_pose::text)>1600
   or octet_length(p_cmd::text)>18000 or octet_length(p_hero::text)>4096 or octet_length(p_known::text)>3072
   or coalesce(jsonb_typeof(p_known),'')<>'object' then return null;end if;
 select p.id,p.name,p.token_hash,exists(select from near37.testers k where k.owner=p.owner)
 into who,nickname,sid0,trusted from public._player_by_token(p_token) p;
 if who is null then return null;end if;
 perform pg_advisory_xact_lock(14601,hashtext(who::text));
 select * into me from street146.live where actor=who;
 if p_pose is null or p_pose='null'::jsonb or me.seen<cutoff or me.sid<>sid0 then
   delete from street146.asks where sender=me.handle or target=me.handle;
   delete from street146.signals where sender=me.handle or target=me.handle;
   delete from street146.live where actor=who;
   me:=null;
   if p_pose is null or p_pose='null'::jsonb then return '{"left":true}'::jsonb;end if;
 end if;
 if me.seen>t-interval '110 milliseconds' then return '{"slow":true}'::jsonb;end if;
 if exists(select from street146.budget where day=today and used>=75497472) then return '{"limited":true}'::jsonb;end if;
 if jsonb_typeof(p_pose)<>'object' or not street146.valid_pose(p_pose) then return null;end if;
 if p_hero is null or p_hero='{}'::jsonb then
   if me.handle is null then return '{"hero":true}'::jsonb;end if;
   p_hero:=me.hero;
 elsif coalesce((p_hero->'level')::text,'') !~ '^[1-9][0-9]{0,5}$'
     or not coalesce(party_d02_private.valid_outfit(p_hero->'outfit'),false) then return null;
 else p_hero:=jsonb_build_object('level',p_hero->'level','outfit',p_hero->'outfit');end if;
 insert into street146.live as x(actor,sid,nick,pose,lat,seen,hero,voice_ok)
 values(who,sid0,nickname,p_pose,(p_pose->>'lat')::float8,t,p_hero,trusted)
 on conflict(actor) do update set seen=t,pose=p_pose,lat=excluded.lat,hero=p_hero,nick=nickname,voice_ok=trusted,
 revision=case when x.hero=p_hero then x.revision else gen_random_uuid() end returning * into me;
 if random()<.025 then
   delete from street146.live where actor in (select actor from street146.live where seen<t-interval '30 seconds' limit 64 for update skip locked);
   delete from street146.signals where at_time<t-interval '15 seconds';
   delete from street146.asks where expires<=t;
   delete from street146.limits where until_at<t-interval '2 days';
   delete from street146.reports where at_time<t-interval '30 days';
   delete from street146.budget where day<today;
 end if;

 -- Invitations and replies share a short lock. Verify both live actors at the instant of acceptance.
 if op in ('invite','answer','block') then perform pg_advisory_xact_lock(14602,1);end if;
 if op='answer' then
   delete from street146.asks where target=me.handle and id::text=p_cmd->>'id' and expires>t returning * into ask;
   dest:=ask.sender::text;kind0:=ask.kind;
 end if;
 if dest ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
   select a.* into other from street146.live a join public.players p on p.id=a.actor
     where a.handle=dest::uuid and a.actor<>who and a.seen>=cutoff and a.sid=p.token_hash
       and p.session_open and not p.dead and p.session_expires_at>t;
   d:=street146.meters(me.pose,other.pose);
   found_peer:=other.actor is not null and d<=500 and not street146.denied(who,other.actor);
 end if;
 if op='voice' then
   me.enabled:=trusted and coalesce(p_cmd->'value'='true'::jsonb,false);
   if not me.enabled then me.paired:=null;end if;
 elsif op='mute' then
   me.muted:=coalesce(p_cmd->'value'='true'::jsonb,true);
 elsif op='leave' and kind0='voice' then me.paired:=null;
 elsif op='block' and found_peer then
   insert into street146.blocks(actor,target,nick) values(who,other.actor,other.nick) on conflict do nothing;
   delete from street146.asks where (sender=me.handle and target=other.handle) or (sender=other.handle and target=me.handle);
   if me.paired=other.handle then me.paired:=null;end if;
 elsif op='unblock' then
   delete from street146.blocks where actor=who and id::text=dest;
 elsif op='report' and found_peer and p_cmd->>'reason' in ('spam','abuse','other') then
   insert into street146.reports values(who,other.actor,p_cmd->>'reason',t)
   on conflict(actor,target) do update set at_time=t,reason=excluded.reason;
   note:='reported';
 elsif op='speech' and p_cmd->>'mode' in ('quick','emote') and p_cmd->>'text' ~ '^([0-9]|1[0-5])$' then
   if me.spoke is null or me.spoke<t-interval '1200 milliseconds' then
     me.spoke:=t; me.speech:=jsonb_build_object('id',me.handle,'mode',p_cmd->>'mode','text',p_cmd->>'text','key',gen_random_uuid());
   else note:='wait';end if;
 elsif op in ('invite','answer') then
   if not found_peer or d>200 or kind0 is null or kind0 not in ('party','voice') then note:='gone';
   elsif kind0='voice' and not (trusted and other.voice_ok and me.enabled and other.enabled and me.paired is null and other.paired is null) then note:='busy';
   elsif op='invite' then
     delete from street146.asks where expires<=t and (sender in(me.handle,other.handle) or target in(me.handle,other.handle));
     select until_at into until0 from street146.limits where actor=who and target=other.actor;
     if until0>t or me.asked>t-interval '3 seconds' then note:='wait';
     elsif kind0='party' and party_d02_private.street_room(other.actor) is not null then note:='busy';
     elsif exists(select from street146.asks where target in(me.handle,other.handle) or sender in(me.handle,other.handle)) then note:='busy';
     else
       if kind0='party' then r:=party_d02_private.street_invite(p_token,me.hero);end if;
       if kind0='party' and r is null then note:='party';
       else
         insert into street146.asks(target,sender,kind,expires,room) values(other.handle,me.handle,kind0,t+interval '15 seconds',r);
         me.asked:=t;note:='sent';
       end if;
     end if;
   elsif p_cmd->'yes'='false'::jsonb then
     select case when until_at<t-interval '1 day' or (refusals>=5 and until_at<=t) then 1 else refusals+1 end into n
       from street146.limits where actor=other.actor and target=who;
     n:=coalesce(n,1);
     until0:=case when n>=5 then (((t at time zone 'Europe/Warsaw')::date+1)+time '04:23') at time zone 'Europe/Warsaw'
                  when n>=3 then t+interval '5 minutes' else t+interval '30 seconds' end;
     insert into street146.limits values(other.actor,who,n,until0) on conflict(actor,target) do update set refusals=n,until_at=until0;
   elsif p_cmd->'yes'='true'::jsonb then
     if kind0='party' then
       if not party_d02_private.street_join(p_token,me.hero,other.actor,ask.room,other.hero) then note:='party';
       else note:='joined';end if;
     else
       update street146.live set paired=me.handle,accepted=t where handle=other.handle and enabled and paired is null;
       if found then me.paired:=other.handle;me.accepted:=t;else note:='busy';end if;
     end if;
     if note is distinct from 'party' then delete from street146.limits where actor=other.actor and target=who;end if;
   end if;
 end if;
 if me.paired is not null and (not trusted or not me.enabled or not exists(
   select from street146.live v where v.handle=me.paired and v.paired=me.handle
   and v.seen>=cutoff and v.voice_ok and v.enabled and street146.meters(me.pose,v.pose)<=500
   and not street146.denied(who,v.actor))) then me.paired:=null;end if;
 if op is not null or me.paired is null and me.accepted is not null then
   update street146.live set enabled=me.enabled,muted=me.muted,paired=me.paired,
     accepted=case when me.paired is not null then me.accepted end,
     spoke=me.spoke,speech=me.speech,asked=me.asked where actor=who;
 end if;
 if op='signal' and found_peer and me.paired=other.handle and p_cmd#>>'{data,kind}' in ('ready','offer','answer') then
   insert into street146.signals(sender,target,at_time,data) values(me.handle,me.paired,t,p_cmd->'data');
 end if;
 if me.paired is not null then
   with s as (delete from street146.signals where target=me.handle returning *)
   select coalesce(jsonb_agg(jsonb_build_object('from',sender,'data',data) order by id),'[]')
     into signals0 from s where sender=me.paired and at_time>=me.accepted and at_time>t-interval '12 seconds';
 end if;
 room0:=party_d02_private.street_room(who);
 select * into ask from street146.asks where target=me.handle and expires>t;
 -- The indexed latitude band is safe at the poles and on either side of the date line.
 for item in
   select v as person,street146.meters(me.pose,v.pose) as dist
   from street146.live v join public.players p on p.id=v.actor
   where v.actor<>who and v.lat between me.lat-.00451 and me.lat+.00451
     and v.seen>=cutoff and p.session_open and not p.dead and p.session_expires_at>t and v.sid=p.token_hash
     and street146.meters(me.pose,v.pose)<=500 and not street146.denied(who,v.actor)
   order by (v.handle=me.paired) desc nulls last,(v.handle=ask.sender) desc nulls last,dist,v.handle limit 24
 loop
   other:=item.person;d:=item.dist;
   teammate:=null;
   if room0 is not null then
     select m.seat into teammate from party_d02_private.members m where m.realm='prod' and m.room=room0
       and m.player=other.actor and m.seen>=t-interval '2 minutes';
   end if;
   same_room:=teammate is not null;
   can_talk:=trusted and other.voice_ok and other.enabled and (other.paired is null or other.paired=me.handle);
   packet:=jsonb_build_object('id',other.handle,'pose',other.pose,'distance',ceil(d)::int,
     'ageMs',greatest(0,floor(extract(epoch from t-other.seen)*1000))::int,'v',other.revision,
     'voice',coalesce(me.paired=other.handle,false),'canVoice',can_talk,'party',same_room,'partySeat',teammate);
   if p_known->>other.handle::text is distinct from other.revision::text then packet:=packet||street146.person(other);end if;
   peers:=peers||jsonb_build_array(packet);
   if same_room then people:=people||jsonb_build_array(other.handle);end if;
   if me.paired=other.handle then friends:=jsonb_build_array(other.handle);end if;
   if ask.sender=other.handle and d<=200 and (ask.kind='party' or (can_talk and me.enabled)) then
     invite0:=jsonb_build_object('id',ask.id,'kind',ask.kind,'expires',floor(extract(epoch from ask.expires)*1000),'from',street146.person(other));
   end if;
   if other.spoke>t-interval '4 seconds' and d<=80 then messages:=messages||jsonb_build_array(other.speech);end if;
 end loop;
 if me.spoke>t-interval '4 seconds' then messages:=messages||jsonb_build_array(me.speech);end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',b.id,'name',b.nick)),'[]') into blocked0 from street146.blocks b where b.actor=who;
 result:=jsonb_build_object('now',floor(extract(epoch from t)*1000),'self',street146.person(me)-'outfit',
   'partyId',room0,'members',people,'contacts',friends,'peers',peers,'invite',invite0,'blockedUsers',blocked0,
   'friendVoice',trusted,'voiceEnabled',me.enabled,'muted',me.muted,'signals',signals0,'speeches',messages,'notice',note);
 insert into street146.budget as b values(today,octet_length(result::text)+400)
   on conflict(day) do update set used=b.used+excluded.used;
 return result;
end $$;
revoke all on function public.street_sync(text,jsonb,jsonb,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.street_sync(text,jsonb,jsonb,jsonb,jsonb) to anon,authenticated;
