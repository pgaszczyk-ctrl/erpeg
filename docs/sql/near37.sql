-- Private test pairing. The caller never supplies an account ID, player token or save.
create schema if not exists near37;
revoke all on schema near37 from public, anon, authenticated;
create table if not exists near37.testers(owner uuid primary key);
alter table near37.testers enable row level security;
revoke all on near37.testers from public, anon, authenticated;
-- Enrol only the already verified accounts. No new registrations enter the pilot.
insert into near37.testers select id from auth.users
 where email_confirmed_at is not null and deleted_at is null on conflict do nothing;
create unlogged table if not exists near37.rooms(
 owner uuid primary key, host uuid unique, guest uuid unique, invite uuid unique,
 created timestamptz not null, deadline timestamptz not null, joined boolean default false,
 sent bigint[] default array[0,0], received bigint[] default array[0,0],
 body text[] default array['',''], stamp timestamptz[] default array['epoch','epoch']::timestamptz[],
 daily date not null, bytes integer default 0, calls integer default 0, starts int default 1
);
alter table near37.rooms enable row level security;
revoke all on near37.rooms from public, anon, authenticated;

create or replace function public.near37_exchange(p_op text,p_ticket uuid,p_seq bigint,p_ack bigint,p_data text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); t timestamptz:=clock_timestamp(); today date:=(t at time zone 'UTC')::date;
 r near37.rooms%rowtype; i int; j int; sz int:=octet_length(p_data);
begin
 if p_op is null or p_ticket is null or p_seq is null or p_ack is null or p_data is null
    or sz>49152 or p_seq<0 or p_ack<0 then return null; end if;
 if p_op='create' then
   if u is null or not exists(select 1 from near37.testers x join auth.users a on a.id=x.owner
       where x.owner=u and a.deleted_at is null and a.email_confirmed_at is not null) then return null; end if;
   insert into near37.rooms as old(owner,host,invite,created,deadline,daily)
   values(u,gen_random_uuid(),gen_random_uuid(),t,t+interval '5 minutes',today)
   on conflict(owner) do update set
     guest=null,host=excluded.host,invite=excluded.invite,joined=false,created=t,deadline=excluded.deadline,
     sent=array[0,0],received=array[0,0],body=array['',''],daily=today,
     bytes=case when old.daily=today then old.bytes else 0 end,
     calls=case when old.daily=today then old.calls else 0 end,
     starts=case when old.daily=today then old.starts+1 else 1 end
   where old.created<t-interval '5 seconds' and (old.daily<>today or old.starts<24)
   returning * into r;
   if not found then return null;end if;
   return jsonb_build_object('ticket',r.host,'invite',r.invite);
 elsif p_op='join' then
   update near37.rooms set guest=gen_random_uuid(),invite=null,joined=true,deadline=t+interval '60 minutes'
   where invite=p_ticket and not joined and deadline>t returning * into r;
   if not found then return null;end if;
   return jsonb_build_object('ticket',r.guest);
 elsif p_op not in ('sync','stop') then return null;
 end if;
 select * into r from near37.rooms where host=p_ticket or guest=p_ticket for update;
 if not found then return null;end if;
 if r.deadline<=t or p_op='stop' or r.bytes+sz>33554432 or r.calls>=32000 then
   update near37.rooms set host=null,guest=null,invite=null,body=array['',''],deadline=t where owner=r.owner;
   return null;
 end if;
 if not r.joined then return jsonb_build_object('waiting',true);end if;
 i:=case when r.host=p_ticket then 1 else 2 end;j:=3-i;
 if r.stamp[i]>t-interval '160 milliseconds' then return jsonb_build_object('slow',true);end if;
 if p_ack>r.sent[j] then return null;end if;
 r.received[i]:=greatest(r.received[i],p_ack);
 if r.received[i]=r.sent[j] then r.body[j]:=''; end if;
 if sz>0 and p_seq=r.sent[i]+1 and r.received[j]=r.sent[i] then
   r.sent[i]:=p_seq;r.body[i]:=p_data;r.bytes:=r.bytes+sz;
 end if;
 r.stamp[i]:=t;
 update near37.rooms set sent=r.sent,received=r.received,body=r.body,stamp=r.stamp,bytes=r.bytes,calls=calls+1
 where owner=r.owner;
 return jsonb_build_object('seq',r.sent[j],'data',r.body[j],'sent',r.sent[i],'ack',r.received[j],
    'remaining',floor(extract(epoch from (r.deadline-t))),'bytes',r.bytes);
end;$$;
revoke all on function public.near37_exchange(text,uuid,bigint,bigint,text) from public, anon, authenticated;
grant execute on function public.near37_exchange(text,uuid,bigint,bigint,text) to anon,authenticated;
