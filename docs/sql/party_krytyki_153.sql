-- 1.153 (owner, 22 Dec 2026: „dodaj to też do walk drużynowych”): bow criticals, crushing blows and bosses' life in
-- party fights, the same numbers as alone (content/walka.ts, przedmioty.ts, bossowie.ts; checked by
-- scripts/tests/krytyk-serwer.mjs). Party bows and spells also get the 1.151 damage multipliers (1.25 and 1.15).
-- Additive: old clients ignore ack.special, fights in progress keep their life. Refuses to run on an unexpected version.
begin;
do $krytyki$
declare
  d04 regprocedure := 'public.party_combat_d04(text,text,jsonb)'::regprocedure;
  roll regprocedure := 'party_d02_private.combat_roll(jsonb,text,party_d02_private.combat_foe)'::regprocedure;
  body text := pg_get_functiondef(d04);
  calc text := pg_get_functiondef(roll);
  old text;
  replacement text;
begin
  if (select md5(prosrc) from pg_proc where oid=d04) is distinct from '636b233ec76860925c1a48a47254da29'
    or (select md5(prosrc) from pg_proc where oid=roll) is distinct from '91eff36dd3f17de6d64aead18f49d48f'
    then raise exception 'Unexpected party combat version'; end if;

  old := $o$*(case when w.skill='luk' then 1.1 else 1 end)*mult;$o$;
  replacement := $n$*(case w.skill when 'luk' then 1.25 when 'magia' then 1.15 else 1 end)*mult;$n$;
  if array_length(string_to_array(calc,old),1)<>2 then raise exception 'Unexpected roll'; end if;
  execute replace(calc,old,replacement);

  for old,replacement in select * from (values
    ($o$tick boolean:=effect in ('burn','bleed');$o$,
     $n$tick boolean:=effect in ('burn','bleed'); special text;$n$),
    ($o$(tier->>'hp')::numeric,k.hp)*(role_def->>'hp')::numeric;
        insert into combat_foe$o$,
     $n$(tier->>'hp')::numeric,
          k.hp*case when k.grade='boss' then boss_life(rid,center_pt,cutoff) else 1 end)*(role_def->>'hp')::numeric;
        insert into combat_foe$n$),
    ($o$          else roll.damage end,3));$o$,
     $n$          else roll.damage end,3));
        -- Criticals and crushing blows: the server rolls them from the saved gear.
        if not tick then
          select b.dealt,b.special into amount,special from combat_special(saved,saved->>'exp',e,amount) b;
        end if;$n$),
    ($o$insert into combat_hit values(p_realm,e.life,actor,act,amount,ms,effect);$o$,
     $n$insert into combat_hit(realm,life,player,action,amount,ms,hit_type,special)
          values(p_realm,e.life,actor,act,amount,ms,effect,special);$n$),
    ($o$'damage',h.amount,'duplicate',true)$o$,
     $n$'damage',h.amount,'duplicate',true,'special',h.special)$n$),
    ($o$'damage',amount,'duplicate',false)$o$,
     $n$'damage',amount,'duplicate',false,'special',special)$n$)
  ) v(a,b) loop
    if array_length(string_to_array(body,old),1)<>2 then raise exception 'Unexpected combat: %',left(old,60); end if;
    body := replace(body,old,replacement);
  end loop;

  alter table party_d02_private.combat_hit add column special text;
  alter table party_d02_private.combat_kind add column grade text;
  create table party_d02_private.combat_gear(item text primary key, crit int not null, metal boolean not null);
  alter table party_d02_private.combat_gear enable row level security;
  revoke all on party_d02_private.combat_gear from public, anon, authenticated;
  execute body;
end $krytyki$;

insert into party_d02_private.combat_gear values
-- BEGIN gear
  ('dlugi_luk',5,false),
  ('helm_rogaty',0,true),
  ('kaftan_lowcy',4,false),
  ('kaftan_lowcy_jakosc0',2,false),
  ('kaftan_lowcy_jakosc2',6,false),
  ('kaftan_lowcy_jakosc3',8,false),
  ('kaftan_lowcy_jakosc4',10,false),
  ('kapelusz',4,false),
  ('karabin_trybunal',10,false),
  ('kolczan_lowcy',3,false),
  ('kolczan_zloty',7,false),
  ('kolczuga',0,true),
  ('kolczuga_jakosc0',0,true),
  ('kolczuga_jakosc2',0,true),
  ('kolczuga_jakosc3',0,true),
  ('kolczuga_jakosc4',0,true),
  ('kosciana_zbroja',0,true),
  ('kosciany_helm',0,true),
  ('kusza',7,false),
  ('luk_marcina',2,false),
  ('luk_refleksyjny',3,false),
  ('pistolet_parowy',8,false),
  ('skorzane_buty',3,false),
  ('skorzane_buty_jakosc0',2,false),
  ('skorzane_buty_jakosc2',5,false),
  ('skorzane_buty_jakosc3',7,false),
  ('skorzane_buty_jakosc4',10,false),
  ('skorzany_helm',3,false),
  ('skorzany_helm_jakosc0',2,false),
  ('skorzany_helm_jakosc2',5,false),
  ('skorzany_helm_jakosc3',7,false),
  ('skorzany_helm_jakosc4',10,false),
  ('zelazne_buty',0,true),
  ('zelazne_buty_jakosc0',0,true),
  ('zelazne_buty_jakosc2',0,true),
  ('zelazne_buty_jakosc3',0,true),
  ('zelazne_buty_jakosc4',0,true),
  ('zbroja_mistrza',0,true),
  ('zelazny_helm',0,true),
  ('zelazny_helm_jakosc0',0,true),
  ('zelazny_helm_jakosc2',0,true),
  ('zelazny_helm_jakosc3',0,true),
  ('zelazny_helm_jakosc4',0,true)
-- END gear
;
update party_d02_private.combat_kind set grade='boss' where kind in ('baba_wodna','borowy','herszt','kajman_stary','koziol','krasnolud_wodz','licho','poludnica','rabus_herszt','szczurzy_krol','upior','wielki_herszt');
update party_d02_private.combat_kind set grade='elita' where kind in ('duzy_szczypiec','elzet','kajman_mulowy','krasnolud_majster','nakrecany_taran','rabus_dynamitard','smok','starsza_driada','stary_debowiec','stary_kopacz','stary_niedzwiedz','szeroki_bagniak','tkaczka','wielki_glut','wodnik');

-- A boss is as tough as the most experienced member near it needs: x1.2 at level 1 up to x2.5 at level 20.
create function party_d02_private.boss_life(rid uuid, center_pt jsonb, cutoff timestamptz) returns numeric
language sql stable set search_path=pg_catalog,party_d02_private,pg_temp as $$
  select round(coalesce(1.2+1.3*(max(l.lvl)-1)/19.0,1.2),4)
  from members m join public.players p on p.id=m.player join combat_level l on l.xp<=p.exp::numeric
  where m.room=rid and m.moved>=cutoff and (m.pose->>'level')::numeric=0 and metres(m.pose,center_pt)<=200
$$;

-- What the blow becomes: a bow's critical, a heavy weapon's crushing blow (a share of the life left, never the last blow).
create function party_d02_private.combat_special(save_data jsonb, experience text, e party_d02_private.combat_foe,
  hit numeric, out dealt numeric, out special text)
language plpgsql volatile set search_path=pg_catalog,party_d02_private,pg_temp as $$
declare
  w combat_weapon; l int; skill_lv int; raw_points text; crit int; metal boolean; worn int; rest numeric;
begin
  dealt := hit;
  if hit is null or hit<=0 then return; end if;
  select * into w from combat_weapon where weapon=save_data->'equip'->>'bron';
  if w.weapon is null then return; end if;
  select max(lvl) into l from combat_level where xp<=case when experience ~ '^[0-9]{1,64}$' then experience::numeric else 0 end;
  raw_points := save_data->'skills'->>w.skill;
  select max(lvl) into skill_lv from combat_level where points<=case
    when raw_points ~ '^[0-9]{1,18}([.][0-9]{1,18})?$' then raw_points::numeric else 0 end;
  -- A weapon too demanding falls back to the stick in combat_roll.
  if l<w.required or skill_lv<w.training then return; end if;
  if w.skill='luk' then
    select coalesce(max(s.crit),0) into crit from combat_gear s where s.item=w.weapon;
    select coalesce(bool_or(s.metal),false),coalesce(sum(s.crit),0) into metal,worn
      from unnest(array['zbroja','helm','buty','dystans']) slot
      join combat_gear s on s.item=save_data->'equip'->>slot;
    if not metal then crit := crit+worn; end if;
    if random()*100<least(67,5+15*(skill_lv-1)/19.0+crit) then
      dealt := least(e.hp,round(dealt*2.5,3)); special := 'crit';
    end if;
  elsif w.grip in ('mlot','topor') and random()<0.1 then
    rest := e.hp-dealt;
    if rest>0 then
      dealt := trunc(dealt+rest*(case when e.role_name='dowodca' or (e.wave=4 and e.slot='4/0') or exists(
        select 1 from combat_kind k where k.kind=e.kind and k.grade is not null) then 0.1 else 0.25 end),3);
      special := 'crush';
    end if;
  end if;
end $$;
revoke all on function party_d02_private.boss_life(uuid,jsonb,timestamptz),
  party_d02_private.combat_special(jsonb,text,party_d02_private.combat_foe,numeric) from public,anon,authenticated;
commit;
