-- Siła wspólnego podziemia rośnie z liczbą osób (właściciel, 25.12.2026). NIE wykonany na wspólnej bazie.
-- Po party_podziemia_155, healing i leczenie_podziemia_155. Podmienia dokładne fragmenty żywej party_combat_d04:
-- inna wersja albo drugie uruchomienie = błąd i brak zmian. Ulica bez zmian (poza progiem łupu).
--  1. Pod ziemią życie wrogów ×1 / 1,3 / 1,65 / 2 dla 1–4 osób na poziomie: walka, która samemu trwa 30 s, we dwoje trwa ok.
--     20 s, a w czwórkę ok. 15 s. Kto dojdzie później, podnosi je od razu (procent życia zostaje), a odejście go nie obniża.
--     Następny poziom liczy od nowa.
--  2. Pula EXP rośnie tak samo, z premią za różne role (+10/20/30%), gdy najsłabszy ma co najmniej 2/3 poziomu
--     najsilniejszego. Nikt nie dostaje za wroga więcej niż solo. Udział jest gotowy w xp_weights, więc odbiór nagrody,
--     kontrola zapisu i starsza gra liczą go bez zmian.
--  3. Łup od 10% wkładu (obrażenia i leczenie razem). Poniżej zostaje EXP i licznik. Egzekwuje to nowa gra (pole loot).
--  4. Od fali II jeden wróg z grupy, a od fali IV dwóch, to łowcy (nożownik, skoczek, flanka). Gonią tego, kto najmniej
--     wytrzyma: liczy się poziom i pancerz, więc zwykle maga. Cios z bliska od kogoś innego odciąga łowcę na 2,5 s.
-- Liczby: wiersz DRUZYNA w combat_rule. Test: scripts/tests/party-sila-sql.mjs. Wycofanie: party_sila_156_cofnij.sql.
begin;
alter table party_d02_private.combat_site add column crew int not null default 1, add column prey bigint, add column prey_at bigint;
alter table party_d02_private.combat_credit add column loot boolean not null default true;
insert into party_d02_private.combat_rule values('DRUZYNA','{"hp":[1,1.3,1.65,2],"role":[0,0.1,0.2,0.3],"lup":0.1,
  "leczenie":["rozdzka_rosy","rozdzka_serca","kostur_opiekuna","kostur_jutrzenki"],
  "lowcy":["nozownik","skok","flanka"],"ilu":[0,1,1,2,2],
  "pancerz":{"peleryna_tropiciela":4,"zbroja_mistrza":16,"kapelusz_szkolny":1,"tarcza_drewniana":1,"tarcza_okuta":3,"kosciany_helm":4,"kosciana_zbroja":8,"skorzana_zbroja":6,"kolczuga":10,"plaszcz_iskier":3,"plaszcz_kopuly":3,"plaszcz_mgly":3,"kaftan_lowcy":2,"skorzany_helm":3,"zelazny_helm":5,"helm_rogaty":6,"kapelusz":1,"czapka_maga":1,"korona":3,"skorzane_buty":2,"zelazne_buty":4,"cukierniczy_cylinder":1,"klasztorny_pochlaniacz":5,"plaszcz_cechmistrza":6,"buty_biegacza":2,"skorzana_zbroja_jakosc0":5,"skorzana_zbroja_jakosc2":7,"skorzana_zbroja_jakosc3":8,"skorzana_zbroja_jakosc4":10,"kolczuga_jakosc0":9,"kolczuga_jakosc2":11,"kolczuga_jakosc3":12,"kolczuga_jakosc4":14,"skorzany_helm_jakosc0":2,"skorzany_helm_jakosc2":4,"skorzany_helm_jakosc3":5,"skorzany_helm_jakosc4":6,"zelazny_helm_jakosc0":4,"zelazny_helm_jakosc2":6,"zelazny_helm_jakosc3":7,"zelazny_helm_jakosc4":8,"skorzane_buty_jakosc0":1,"skorzane_buty_jakosc2":3,"skorzane_buty_jakosc3":4,"skorzane_buty_jakosc4":5,"zelazne_buty_jakosc0":3,"zelazne_buty_jakosc2":5,"zelazne_buty_jakosc3":6,"zelazne_buty_jakosc4":7,"kaftan_lowcy_jakosc0":1,"kaftan_lowcy_jakosc2":2,"kaftan_lowcy_jakosc3":3,"kaftan_lowcy_jakosc4":4}}');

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

-- Łowca: pierwszy (od fali IV dwóch pierwszych) z grupy o takiej roli. Zostaje nim do końca, także gdy inni padną.
create function party_d02_private.is_hunter(e party_d02_private.combat_foe) returns boolean
language sql stable set search_path='pg_catalog','party_d02_private','pg_temp' as $$
  select data->'lowcy' ? e.role_name and (select count(*) from combat_foe f where f.site_id=e.site_id and f.wave=e.wave
    and data->'lowcy' ? f.role_name and f.slot<e.slot)<(data->'ilu'->>(least(e.wave,5)-1))::int
  from combat_rule where name='DRUZYNA'
$$;

-- Kto najmniej wytrzyma: życie z poziomu razy pancerz (30+p)/30. Zapis gracza bywa duży, więc liczymy najwyżej co 8 s.
create function party_d02_private.crew_prey(g party_d02_private.combat_site, ms bigint, cutoff timestamptz)
returns party_d02_private.combat_site
language plpgsql set search_path='pg_catalog','party_d02_private','pg_temp' as $$
declare who bigint;
begin
  if g.wave<2 or ms-g.prey_at<8000 and (g.prey is null
    or exists(select from members m where m.room=g.room and m.seat=g.prey and m.moved>=cutoff and in_place(m.pose,g))) then return g; end if;
  select seat into who from (
    select m.seat,count(*) over() n,
      (10+least(20,(select max(lvl) from combat_level where xp<=p.exp::numeric))*.5)*(30+(select coalesce(sum((r.data->'pancerz'->>worn.value)::numeric),0)
        from jsonb_each_text(coalesce(p.save->'equip','{}')) worn where worn.key in ('zbroja','helm','buty','dystans'))) lasts
    from members m join public.players p on p.id=m.player join combat_rule r on r.name='DRUZYNA'
    where m.room=g.room and m.moved>=cutoff and m.pose is not null and in_place(m.pose,g)
      and (g.cave is not null or metres(m.pose,g.center_pt)<=60)) q
    where n>1 order by lasts,seat limit 1;
  update combat_site set prey=who,prey_at=ms where id=g.id returning * into g;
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
  party_d02_private.is_hunter(party_d02_private.combat_foe),party_d02_private.crew_prey(party_d02_private.combat_site,bigint,timestamptz),
  party_d02_private.crew_bonus(jsonb),party_d02_private.crew_share(jsonb,uuid,party_d02_private.combat_site)
  from public,anon,authenticated;

do $patch$
declare
  nowy boolean:=to_regclass('party_d02_private.combat_mind') is not null;
  z record; def text:=pg_get_functiondef('public.party_combat_d04(text,text,jsonb)'::regprocedure);
begin
  for z in select * from (values
    (1,$a$set wave=wave_no,rank=wave_no,cave=$a$,$b$set wave=wave_no,rank=wave_no,crew=1,prey_at=null,cave=$b$),
    (2,$a$  elsif in_place(pose_self,g) then
    perform combat_tick(g,ms,cutoff);$a$,$b$  elsif in_place(pose_self,g) then
    g:=crew_prey(crew_grow(g,cutoff),ms,cutoff);
    perform combat_tick(g,ms,cutoff);$b$),
    (3,$a$insert into combat_credit(realm,death_id,player,enemy_key,created_at,xp_weights)
            select p_realm,e.death,m.player,e.enemy_key,t,f.weights
            from members m cross join frozen f$a$,$b$insert into combat_credit(realm,death_id,player,enemy_key,created_at,xp_weights,loot)
            select p_realm,e.death,m.player,e.enemy_key,t,s.part,s.loot
            from members m cross join frozen f cross join lateral crew_share(f.weights,m.player,g) s$b$),
    (4,$a$c.player=actor and c.death_id=f.death)) order by f.slot)$a$,$b$c.player=actor and c.death_id=f.death),
    'loot',(select c.loot from combat_credit c where c.realm=p_realm and c.player=actor and c.death_id=f.death),
    'hunter',g.prey is not null and is_hunter(f)) order by f.slot)$b$),
    (5,$a$jsonb_build_object('cave',jsonb_build_object('map',g.cave->'map',$a$,$b$jsonb_build_object('cave',jsonb_build_object('crew',g.crew,'map',g.cave->'map',$b$)
  ) t(nr,stare,nowe) order by nr loop
    if length(def)-length(replace(def,z.stare,''))<>length(z.stare) then
      raise exception 'Inna wersja party_combat_d04: fragment %',z.nr; end if;
    def:=replace(def,z.stare,z.nowe);
  end loop;
  execute def;

  def:=pg_get_functiondef('party_d02_private.combat_tick(party_d02_private.combat_site,bigint,timestamptz)'::regprocedure);
  for z in select * from (values
    (1,$a$role_def jsonb; tier jsonb;$a$,$b$role_def jsonb; tier jsonb; lowca boolean; zaczepka bigint;$b$),
    (2,case when nowy then $a$    was:=e.mode; victim:=null; pose:=null; d:=null;$a$ else $a$    -- Keep windup locked.$a$ end,
    $b$    lowca:=g.prey is not null and is_hunter(e); zaczepka:=null;
    if lowca then
      select m.seat into zaczepka from combat_hit h join members m on m.room=g.room and m.player=h.player
        where h.life=e.life and h.amount>0 and h.ms>=combat_tick.ms-2500 and metres(m.pose,e.pos)<=9
          and m.moved>=cutoff and in_place(m.pose,g) order by h.ms desc,m.seat limit 1;
    end if;
$b$||case when nowy then $a$    was:=e.mode; victim:=null; pose:=null; d:=null;$a$ else $a$    -- Keep windup locked.$a$ end),
    (3,$a$      order by (select max(h.ms)$a$,$b$      order by (lowca and m.seat=coalesce(zaczepka,g.prey)) desc nulls last,(select max(h.ms)$b$)
  ) t(nr,stare,nowe) order by nr loop
    if length(def)-length(replace(def,z.stare,''))<>length(z.stare) then
      raise exception 'Inna wersja combat_tick: fragment %',z.nr; end if;
    def:=replace(def,z.stare,z.nowe);
  end loop;
  execute def;
end $patch$;
commit;
