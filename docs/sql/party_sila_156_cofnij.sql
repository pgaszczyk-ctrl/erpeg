-- Wycofanie party_sila_156.sql: ta sama lista fragmentów, w drugą stronę. Udziały już zapisane w combat_credit pozostają ważne.
-- Trwające walki pod ziemią zachowują podniesione życie do końca poziomu. Jeśli wykonano glebokosc_157.sql, najpierw wycofaj ją.
begin;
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
  ) t(nr,nowe,stare) order by nr loop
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
  ) t(nr,nowe,stare) order by nr loop
    if length(def)-length(replace(def,z.stare,''))<>length(z.stare) then
      raise exception 'Inna wersja combat_tick: fragment %',z.nr; end if;
    def:=replace(def,z.stare,z.nowe);
  end loop;
  execute def;
end $patch$;
drop function party_d02_private.crew_share(jsonb,uuid,party_d02_private.combat_site);
drop function party_d02_private.crew_prey(party_d02_private.combat_site,bigint,timestamptz);
drop function party_d02_private.crew_grow(party_d02_private.combat_site,timestamptz);
drop function party_d02_private.is_hunter(party_d02_private.combat_foe);
drop function party_d02_private.crew_bonus(jsonb);
drop function party_d02_private.crew_power(int);
delete from party_d02_private.combat_rule where name='DRUZYNA';
alter table party_d02_private.combat_site drop column crew, drop column prey, drop column prey_at;
alter table party_d02_private.combat_credit drop column loot;
commit;
