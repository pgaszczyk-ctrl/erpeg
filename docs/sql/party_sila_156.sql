-- Siła wspólnego podziemia rośnie z liczbą osób (właściciel, 25.12.2026). NIE wykonany na wspólnej bazie.
-- Po party_podziemia_155, healing i leczenie_podziemia_155. Podmienia dokładne fragmenty żywej party_combat_d04:
-- inna wersja albo drugie uruchomienie = błąd i brak zmian. Ulica bez zmian (poza progiem łupu).
--  1. Pod ziemią życie wrogów ×1 / 1,7 / 2,4 / 3,1 dla 1–4 osób na poziomie. Kto dojdzie później, podnosi je od razu
--     (procent życia zostaje), a odejście go nie obniża. Następny poziom liczy od nowa.
--  2. Pula EXP rośnie tak samo, z premią za różne role (+10/20/30%), gdy najsłabszy ma co najmniej 2/3 poziomu
--     najsilniejszego. Nikt nie dostaje za wroga więcej niż solo. Udział jest gotowy w xp_weights, więc odbiór nagrody,
--     kontrola zapisu i starsza gra liczą go bez zmian.
--  3. Łup od 10% wkładu (obrażenia i leczenie razem). Poniżej zostaje EXP i licznik. Egzekwuje to nowa gra (pole loot).
-- Liczby: wiersz DRUZYNA w combat_rule. Test: scripts/tests/party-sila-sql.mjs. Wycofanie: party_sila_156_cofnij.sql.
begin;
alter table party_d02_private.combat_site add column crew int not null default 1;
alter table party_d02_private.combat_credit add column loot boolean not null default true;
insert into party_d02_private.combat_rule values('DRUZYNA','{"hp":[1,1.7,2.4,3.1],"role":[0,0.1,0.2,0.3],"lup":0.1,
  "leczenie":["rozdzka_rosy","rozdzka_serca","kostur_opiekuna","kostur_jutrzenki"]}');

create function party_d02_private.crew_power(n int) returns numeric
language sql stable set search_path='pg_catalog','party_d02_private','pg_temp' as $$
  select (data->'hp'->>(least(greatest(n,1),jsonb_array_length(data->'hp'))-1))::numeric from combat_rule where name='DRUZYNA'
$$;

-- Kto jest teraz na poziomie. Skład w trakcie poziomu tylko rośnie, razem z życiem żywych wrogów.
create function party_d02_private.crew_grow(g party_d02_private.combat_site, cutoff timestamptz)
returns party_d02_private.combat_site
language plpgsql set search_path='pg_catalog','party_d02_private','pg_temp' as $$
declare n int; k numeric;
begin
  if g.cave is null then return g; end if;
  select count(*) into n from members m where m.room=g.room and m.moved>=cutoff and in_place(m.pose,g);
  if n<=g.crew then return g; end if;
  k:=crew_power(n)/crew_power(g.crew);
  update combat_foe set hp=round(hp*k,3),maximum=round(maximum*k,3) where site_id=g.id and wave=g.wave and death is null;
  update combat_site set crew=n,version=version+1 where id=g.id returning * into g;
  return g;
end $$;

-- Premia za różne role wśród tych, którzy wnieśli co najmniej próg. Rola = broń w ręce; różdżki i kostury lecznicze osobno.
create function party_d02_private.crew_bonus(weights jsonb) returns numeric
language sql stable set search_path='pg_catalog','party_d02_private','pg_temp' as $$
  with r as (select data from combat_rule where name='DRUZYNA'),
  w as (select key,value::numeric v,sum(value::numeric) over() total from jsonb_each_text(weights)),
  h as (
    select case when r.data->'leczenie' ? (p.save->'equip'->>'bron') then 'leczenie' else coalesce(c.skill,'miecz') end rola,
      (select max(lvl) from combat_level where xp<=p.exp::numeric) lvl
    from r,w join public.players p on p.id::text=w.key
    left join combat_weapon c on c.weapon=p.save->'equip'->>'bron'
    where w.v>=w.total*(r.data->>'lup')::numeric)
  select case when 3*min(h.lvl)>=2*max(h.lvl) then (select (data->'role'->>(count(distinct h.rola)::int-1))::numeric from r) else 0 end from h
$$;

-- Udział jednej osoby: {ona, reszta}. Reszta to zerowy uuid, więc podział i kontrola zapisu działają jak dotąd.
create function party_d02_private.crew_share(weights jsonb, who uuid, g party_d02_private.combat_site, out part jsonb, out loot boolean)
language plpgsql stable set search_path='pg_catalog','party_d02_private','pg_temp' as $$
declare mine numeric:=(weights->>who::text)::numeric; total numeric;
begin
  part:=weights;
  if mine is null then return; end if;
  select sum(value::numeric) into total from jsonb_each_text(weights);
  loot:=mine>=total*(select (data->>'lup')::numeric from combat_rule where name='DRUZYNA');
  if g.cave is null or g.crew<2 then return; end if;
  mine:=least(total,round(mine*crew_power(g.crew)*(1+coalesce(crew_bonus(weights),0))));
  part:=jsonb_build_object(who::text,mine)
    ||case when mine<total then jsonb_build_object('00000000-0000-0000-0000-000000000000',total-mine) else '{}'::jsonb end;
end $$;

revoke all on function party_d02_private.crew_power(int),party_d02_private.crew_grow(party_d02_private.combat_site,timestamptz),
  party_d02_private.crew_bonus(jsonb),party_d02_private.crew_share(jsonb,uuid,party_d02_private.combat_site)
  from public,anon,authenticated;

do $patch$
declare
  z record; def text:=pg_get_functiondef('public.party_combat_d04(text,text,jsonb)'::regprocedure);
begin
  for z in select * from (values
    (1,$a$set wave=wave_no,rank=wave_no,cave=$a$,$b$set wave=wave_no,rank=wave_no,crew=1,cave=$b$),
    (2,$a$  elsif in_place(pose_self,g) then
    perform combat_tick(g,ms,cutoff);$a$,$b$  elsif in_place(pose_self,g) then
    g:=crew_grow(g,cutoff);
    perform combat_tick(g,ms,cutoff);$b$),
    (3,$a$insert into combat_credit(realm,death_id,player,enemy_key,created_at,xp_weights)
            select p_realm,e.death,m.player,e.enemy_key,t,f.weights
            from members m cross join frozen f$a$,$b$insert into combat_credit(realm,death_id,player,enemy_key,created_at,xp_weights,loot)
            select p_realm,e.death,m.player,e.enemy_key,t,s.part,s.loot
            from members m cross join frozen f cross join lateral crew_share(f.weights,m.player,g) s$b$),
    (4,$a$c.player=actor and c.death_id=f.death)) order by f.slot)$a$,$b$c.player=actor and c.death_id=f.death),
    'loot',(select c.loot from combat_credit c where c.realm=p_realm and c.player=actor and c.death_id=f.death)) order by f.slot)$b$),
    (5,$a$jsonb_build_object('cave',jsonb_build_object('map',g.cave->'map',$a$,$b$jsonb_build_object('cave',jsonb_build_object('crew',g.crew,'map',g.cave->'map',$b$)
  ) t(nr,stare,nowe) order by nr loop
    if length(def)-length(replace(def,z.stare,''))<>length(z.stare) then
      raise exception 'Inna wersja party_combat_d04: fragment %',z.nr; end if;
    def:=replace(def,z.stare,z.nowe);
  end loop;
  execute def;
end $patch$;
commit;
