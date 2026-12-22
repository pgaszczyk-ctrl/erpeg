-- Shared project, additive rollout. Seed with scripts/siec/katalog-v1.mjs.
-- No global activation, no player imports. Run once in a transaction.
begin;
-- exp1129 is private and is included in the game's S01 backup and restore checks.
set local lock_timeout='3s';
create table exp1129.port_v1_baseline(player uuid primary key, created timestamptz not null default now(),data jsonb not null);
create table exp1129.port_v1_config(
 singleton boolean primary key default true check(singleton),
 opened boolean not null default false, courtyards boolean not null default false,
 trade boolean not null default false, resonance tstzrange,
 factor numeric not null default 2 check(factor between 1.5 and 10),
 per_hour int not null default 600 check(per_hour between 0 and 10000),
 minimum int not null default 8000 check(minimum between 1000 and 100000)
);
insert into exp1129.port_v1_config default values;
create table exp1129.port_v1_pilot(player uuid primary key);
create table exp1129.port_v1_station(id text primary key,m text unique not null,lat float8 not null,lon float8 not null,doors jsonb not null,annex boolean not null);
create table exp1129.port_v1_route(
 a text references exp1129.port_v1_station,b text references exp1129.port_v1_station,
 cost int not null check(cost>0),seconds int not null check(seconds>0),legs jsonb not null,
 primary key(a,b),check(a<>b)
);
create table exp1129.port_v1_account(
 player uuid primary key,rev uuid,home text references exp1129.port_v1_station,
 ticket jsonb, stone jsonb
);
create table exp1129.port_v1_carrier(owner_id uuid primary key,paid_at timestamptz not null);
create table exp1129.port_v1_link(
 id uuid primary key default gen_random_uuid(), author uuid not null, owner_id uuid not null,
 a text not null,b text not null,expires timestamptz not null,uses int not null default 0 check(uses between 0 and 6),
 foreign key(a,b) references exp1129.port_v1_route
);
create index port_v1_links_available on exp1129.port_v1_link(a,b,expires) where uses<6;
create table exp1129.port_v1_credit(
 link uuid references exp1129.port_v1_link, passenger uuid,author uuid not null,amount int not null check(amount>0),
 collected boolean not null default false,primary key(link,passenger)
);
create index port_v1_credit_due on exp1129.port_v1_credit(author) where not collected;
create table exp1129.port_v1_receipt(
 rev uuid primary key,request_id uuid unique not null,player uuid not null,action text not null,origin text not null,destination text,
 delta int not null,balance bigint not null,created timestamptz not null default clock_timestamp()
);
do $guard$
declare tab text;
begin
 foreach tab in array array['baseline','config','pilot','station','route','account','carrier','link','credit','receipt'] loop
  execute format('alter table exp1129.%I enable row level security','port_v1_'||tab);
  execute format('revoke all on exp1129.%I from public,anon,authenticated','port_v1_'||tab);
  if exists(select from pg_roles where rolname='kopia_odczyt') then
    execute format('grant select on exp1129.%I to kopia_odczyt','port_v1_'||tab);
  end if;
 end loop;
end $guard$;


-- The ordinary save path already orders world revisions. This extra marker rejects
-- snapshots queued before an accepted trip, including snapshots from a stale tab.
create function exp1129.port_v1_check_marker() returns trigger language plpgsql security definer
set search_path=pg_catalog as $$
begin
 if new.save#>>'{story,f07,portRev}' is distinct from
   (select rev::text from exp1129.port_v1_account where player=new.id)
 then raise exception 'Otwórz ponownie postać po podróży.'; end if;
 return new;
end $$;
revoke all on function exp1129.port_v1_check_marker() from public,anon,authenticated;
create trigger port_v1_marker before update of save on public.players for each row
when ((old.save#>>'{story,f07,portRev}') is distinct from (new.save#>>'{story,f07,portRev}'))
execute function exp1129.port_v1_check_marker();

create function public.port_trip_v1(p_token text,p_from text,p_to text,p_op text,p_rev uuid,p_amount int,p_link uuid,p_request uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare
 auth_player public.players; p public.players; u exp1129.port_v1_account; cfg exp1129.port_v1_config;
 src exp1129.port_v1_station; dst exp1129.port_v1_station; r exp1129.port_v1_route; offer exp1129.port_v1_link;
 t timestamptz; last_trip timestamptz; f jsonb; pos jsonb; landing jsonb; res jsonb; enabled boolean; event_now boolean;
 money bigint; due int; delta int:=0; fare int; commission int; km int; seconds int; dest text; move boolean:=false;
begin
 auth_player:=public._player_by_token(p_token);
 select * into p from public.players where id=auth_player.id and token_hash=auth_player.token_hash
   and not dead and session_open and session_expires_at>clock_timestamp() for update;
 if not found or p.owner is null then raise exception 'Zaloguj się na konto postaci.'; end if;
 t:=clock_timestamp();
 select * into cfg from exp1129.port_v1_config where singleton for share;
 if not found then raise exception 'Brak ustawień portów.';end if;
 enabled:=coalesce(cfg.opened,false) or exists(select from exp1129.port_v1_pilot where player=p.id);
 select paid_at into last_trip from exp1129.port_v1_carrier where owner_id=p.owner;
 select * into u from exp1129.port_v1_account where player=p.id;
 if p_op is null then raise exception 'Brak operacji.';end if;
 if p_request is not null and exists(select from exp1129.port_v1_receipt rc where request_id=p_request and player=p.id
     and rev=u.rev and action=p_op and origin=p_from and rc.delta=p_amount)
 then return jsonb_build_object('rev',u.rev,'money',p.save->'coins','landing',
   case when p_op in ('jump','finish','return') then p.save->'tu' end);end if;
 if not enabled and u.rev is null then return jsonb_build_object('closed',true); end if;
 f:=p.save#>'{story,f07}'; pos:=p.save->'tu';
 if p_op not in ('return','cancel','finish','collect','list','check') and
    (coalesce(p.exp,0)<3900 or p.save#>>'{story,piec,szczelina,progress,scene}' is distinct from '12'
     or not coalesce(p.save#>'{story,piec,szczelina,progress,marks}' ? 'finish_intro',false))
 then raise exception 'Najpierw ukończ wprowadzenie do szczeliny na 7. poziomie.';end if;
 if (f->>'etap'='gotowe' and f->'odebrano'='true'::jsonb and f->>'numer'=f->>'odpis'
    and f->>'A'<>f->>'B' and length(f->>'numer')>0 and jsonb_typeof(f->'kursy')='array'
    and (f->'kursy') ? ((f->>'numer')||'/bilet') and (f->'kursy') ? ((f->>'numer')||'/pieczec')) is not true
 then raise exception 'Najpierw ukończ zadanie Eryka.';end if;
 if exists(select from public.ma_trips where player=p.id and state='pending') then raise exception 'Dokończ poprzednią podróż.';end if;
 select * into src from exp1129.port_v1_station where id=p_from;
 if src.id is null or coalesce((pos->>'level')::int,0)<>0 or not exists(
   select from jsonb_array_elements(src.doors) d where pos->>'m'=coalesce(d->>'m',src.m) and (pos->>'s')::numeric in (1.92,2.88)
   and ((pos->>'x')::numeric/(pos->>'s')::numeric-(d->>'x')::numeric/1.92)^2
     + ((pos->>'y')::numeric/(pos->>'s')::numeric-(d->>'y')::numeric/1.92)^2<=100)
 then raise exception 'Podejdź do wejścia do hali.';end if;
 money:=(p.save->>'coins')::bigint;
 if money is null or money<0 then raise exception 'Sprawdź saldo.';end if;
 if u.rev is distinct from p_rev or (f->>'portRev') is distinct from u.rev::text then raise exception 'Odśwież zapis postaci.';end if;
 u.player:=p.id;
 u.home:=coalesce(u.home,src.id);
 if (u.stone->>'until')::timestamptz<=t then u.stone:=null;end if;
 select coalesce(sum(amount),0) into due from exp1129.port_v1_credit where author=p.id and not collected;
 event_now:=coalesce(cfg.resonance @> t,false);
 res:=jsonb_build_object('money',money,'due',due,'home',u.home,'ticket',u.ticket,'stone',u.stone,
  'now',t,'open',enabled,'event',event_now,'trade',cfg.trade and enabled);
 if p_op='check' then return jsonb_build_object('unchanged',true);end if;
 if p_op='list' then
   return res||jsonb_build_object('ports',coalesce((select jsonb_agg(s.id order by s.id)
     from exp1129.port_v1_station s where s.id<>src.id and enabled and (not s.annex or cfg.courtyards)),'[]'),
     'direct',coalesce((select jsonb_agg(b) from exp1129.port_v1_route where a=src.id),'[]'));
 end if;
 if p_op<>'quote' and p_request is null then raise exception 'Brak numeru operacji.';end if;
 if not enabled and p_op not in ('return','finish','cancel','collect') then raise exception 'Trwają prace w porcie.';end if;
 if u.ticket is not null and p_op not in ('finish','cancel','collect') then raise exception 'Masz już bilet.';end if;
 dest:=case p_op when 'return' then u.home when 'finish' then u.ticket->>'to' else p_to end;
 if p_op in ('quote','jump','book','return','finish') then
   select * into dst from exp1129.port_v1_station where id=dest;
   if dst.id is null or dest=src.id or (dst.annex and not cfg.courtyards and p_op not in ('return','finish')) then raise exception 'Brak połączenia.';end if;
   landing:=(dst.doors->0)||jsonb_build_object('m',dst.m,'s',1.92);
 end if;
 if p_op in ('quote','jump','book') then
   select * into r from exp1129.port_v1_route where a=src.id and b=dest;
   if cfg.trade and r.a is not null then
     select * into offer from exp1129.port_v1_link l where l.a=src.id and l.b=dest and l.expires>t and l.uses<6
       and l.owner_id<>p.owner and l.author<>p.id and not exists(
        select from exp1129.port_v1_credit c where c.link=l.id and c.passenger=p.owner)
       order by l.expires,l.id limit 1 for update;
   end if;
   -- No verified itinerary: estimate an unbroken coach journey, never a zero fare.
   km:=greatest(1,ceil(6371*acos(least(1,greatest(-1,sin(radians(src.lat))*sin(radians(dst.lat))
      +cos(radians(src.lat))*cos(radians(dst.lat))*cos(radians(src.lon-dst.lon))))))::int);
   seconds:=coalesce(r.seconds,45*km);
   fare:=100*ceil(greatest(cfg.minimum,cfg.factor*coalesce(r.cost,100+30*km)+seconds::numeric*cfg.per_hour/3600)/100)::int;
   commission:=10*ceil(fare*0.015)::int;
   if event_now then fare:=0; end if;
   if p_op='quote' then
     return res||jsonb_build_object('fare',fare,'seconds',seconds,'cost',r.cost,'legs',r.legs,'fee',commission,'link',offer.id,
      'available',event_now or offer.id is not null or last_trip is null or last_trip<=t-interval '24 hours');
   end if;
 end if;
 case p_op
 when 'jump' then
   if p_link is distinct from offer.id or (not event_now and offer.id is null and last_trip>t-interval '24 hours')
    then raise exception 'Oferta zmieniła się. Sprawdź cenę.';end if;
   if not event_now and offer.id is null then
     insert into exp1129.port_v1_carrier values(p.owner,t) on conflict(owner_id)
       do update set paid_at=t where exp1129.port_v1_carrier.paid_at<=t-interval '24 hours';
     if not found then raise exception 'Kurs przewoźnika został już wykorzystany.';end if;
   end if;
   if not event_now and offer.id is not null then
     update exp1129.port_v1_link set uses=uses+1 where id=offer.id;
     insert into exp1129.port_v1_credit(link,passenger,author,amount) values(offer.id,p.owner,offer.author,commission);
   end if;
   delta:=-fare;move:=true;
 when 'book' then
   if r.a is null then raise exception 'Brak zwykłej trasy.';end if;
   delta:=-r.cost;
   u.ticket:=jsonb_build_object('from',src.id,'to',dest,'price',r.cost,'ready',t+r.seconds*interval '1 second',
     'cargo',cfg.trade and u.stone is null,'fee',commission);
 when 'cancel' then
   if u.ticket is null then raise exception 'Brak biletu.';end if;
   delta:=(u.ticket->>'price')::int;u.ticket:=null;
 when 'finish' then
   if u.ticket is null or u.ticket->>'from'<>src.id or (u.ticket->>'ready')::timestamptz>t then raise exception 'Przeprawa jeszcze trwa.';end if;
   if u.ticket->'cargo'='true'::jsonb then
     u.stone:=jsonb_build_object('from',src.id,'to',dest,'fee',u.ticket->'fee','until',t+interval '7 days');
   end if;
   u.ticket:=null;move:=true;
 when 'return' then move:=true;
 when 'mount' then
   if not cfg.trade or u.stone is null or u.stone->>'to'<>src.id then raise exception 'Brak kamienia w tej hali.';end if;
   insert into exp1129.port_v1_link(author,owner_id,a,b,expires) values(p.id,p.owner,u.stone->>'from',src.id,t+interval '72 hours');
   delta:=-3000;u.stone:=null;
 when 'collect' then
   if due<=0 then raise exception 'Brak prowizji.';end if;
   with claimed as (update exp1129.port_v1_credit set collected=true where author=p.id and not collected returning amount)
     select sum(amount) into delta from claimed;
 else raise exception 'Nieznana czynność.';
 end case;
 if p_amount is distinct from delta or money+delta not between 0 and 2147483647 then raise exception 'Sprawdź cenę i saldo.';end if;
 if u.rev is null then
   insert into exp1129.port_v1_baseline(player,data) values(p.id,jsonb_build_object(
     'tu',p.save->'tu','at',p.save->'at','coins',money,'f07',f,'exp',p.exp::text));
 end if;
 u.rev:=gen_random_uuid();
 insert into exp1129.port_v1_account select u.* on conflict(player) do update set
    rev=u.rev,ticket=u.ticket,stone=u.stone;
 p.save:=jsonb_set(p.save,'{story,f07,portRev}',to_jsonb(u.rev))||jsonb_build_object('coins',money+delta);
 if move then p.save:=p.save||jsonb_build_object('tu',landing,'at',landing);end if;
 update public.players set save=p.save,snapshot=case when move then null else snapshot end where id=p.id;
 insert into exp1129.port_v1_receipt(rev,request_id,player,action,origin,destination,delta,balance) values(u.rev,p_request,p.id,p_op,src.id,dest,delta,money+delta);
 return jsonb_build_object('rev',u.rev,'money',money+delta,'landing',case when move then landing end);
end $$;
revoke all on function public.port_trip_v1(text,text,text,text,uuid,int,uuid,uuid) from public;
grant execute on function public.port_trip_v1(text,text,text,text,uuid,int,uuid,uuid) to anon,authenticated;
commit;
