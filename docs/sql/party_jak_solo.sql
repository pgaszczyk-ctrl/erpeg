-- Walka drużynowa liczy cios tak samo jak solo (25.12.2026). PRZYGOTOWANE, NIEURUCHOMIONE. Baza jest wspólna dla TEST i PROD: uruchomić za zgodą właściciela.
-- Kolejność: party_zywioly.sql, ten plik, publikacja gry. Wszystko w jednym wydaniu. Starsza gra działa dalej.
-- Co wyrównuje: zepsuta broń (jak kijek), esencje na broni, ogłuszenie esencją dębu, kołczany, kule i księgi, wpływ stroju na czary,
-- premia za poziom powyżej 20, młoty i kije na szkieletach, bronie w drugiej ręce oraz liczby broni ustawione w panelu admina (public.game_settings).
-- Funkcje porównuje z oczekiwanymi co do znaku. Inna wersja którejkolwiek = błąd i brak zmian.
-- Test na lokalnej bazie: scripts/tests/party-jak-solo.mjs (te same ciosy liczy gra i serwer).
begin;
set local search_path = party_d02_private, pg_catalog;
do $check$
declare f text; want text; got text;
begin
  for f, want in values
    ('party_d02_private.combat_roll(jsonb,text,party_d02_private.combat_foe)','e848dcd9d38984e9d72ef0e650c4fe57'),
    ('party_d02_private.combat_special(jsonb,text,party_d02_private.combat_foe,numeric)','2a34ef016649159e05e3eebbb8bdabc3'),
    ('public.party_combat_d04(text,text,jsonb)','95cb5873e5fc6ca1644cfddd6f178a54')
  loop
    select md5(prosrc) into got from pg_proc where oid=f::regprocedure;
    if got<>want then raise exception 'Inna wersja: % (%)', f, got; end if;
  end loop;
  if to_regclass('public.game_settings') is null then raise exception 'Brak public.game_settings'; end if;
end $check$;

-- durability: null = nie zużywa się; glass: mnożnik wytrzymałości go nie dotyczy; blunt: tępa (szkielety);
-- onehand: może być z drugą bronią; focus: kula, księga lub kołczan 0 = nic nie daje, 1 = daje (chyba że panel ustawił własny zakres), 2 = zawsze.
alter table combat_weapon add column durability int, add column glass boolean not null default false, add column blunt boolean not null default false,
  add column onehand boolean not null default false, add column focus int not null default 0;
update combat_weapon w set durability=v.durability, glass=v.glass, blunt=v.blunt, onehand=v.onehand, focus=v.focus
from (values
    -- BEGIN bronie
('miecz_rekruta',null,false,false,true,1),
    ('luk_rekruta',null,false,false,false,1),
    ('luk_marcina',800,false,false,false,1),
    ('rozdzka_szkolna',null,false,false,true,1),
    ('kijek',null,false,true,false,0),
    ('kilof',200,false,false,false,1),
    ('siekiera',200,false,false,false,1),
    ('zelazny',600,false,false,true,0),
    ('miecz_mosiezny',750,false,false,true,1),
    ('prosty_miecz_2h',650,false,false,false,1),
    ('topor_drwalski',550,false,false,false,1),
    ('mlot_kowalski',500,false,true,false,1),
    ('buzdygan',800,false,true,false,1),
    ('kamien_na_sznurku',400,false,true,false,1),
    ('miecz_dwureczny',1000,false,false,false,0),
    ('topor_dwureczny',950,false,false,false,0),
    ('mlot_dwureczny',1100,false,true,false,0),
    ('mlot_burzowy',1100,false,true,false,0),
    ('rope_dart',900,false,false,false,1),
    ('stalowy',900,false,false,true,0),
    ('szabla_hartowana',1050,false,false,true,0),
    ('rycerski',1200,false,false,true,1),
    ('karabela_damascenska',1500,false,false,true,1),
    ('szklany_miecz',15,true,false,true,1),
    ('luk',800,false,false,false,1),
    ('luk_refleksyjny',900,false,false,false,1),
    ('dlugi_luk',1000,false,false,false,1),
    ('kusza',1200,false,false,false,1),
    ('pistolet_parowy',1400,false,false,true,1),
    ('rozdzka_rosy',null,false,false,true,2),
    ('rozdzka_serca',null,false,false,true,2),
    ('kostur_opiekuna',null,false,false,false,2),
    ('kostur_jutrzenki',null,false,false,false,2),
    ('rozdzka',null,false,false,true,1),
    ('kostur_krysztalowy',null,false,false,true,1),
    ('swietlisty',null,false,false,true,1),
    ('excalibur',null,false,false,true,1),
    ('gromowladny',null,false,false,true,1),
    ('karabin_trybunal',1600,false,false,true,1),
    ('kijek_jakosc0',null,false,true,true,0),
    ('kijek_jakosc2',null,false,true,true,0),
    ('kijek_jakosc3',null,false,true,true,0),
    ('kijek_jakosc4',null,false,true,true,0),
    ('zelazny_jakosc0',600,false,false,true,0),
    ('zelazny_jakosc2',600,false,false,true,0),
    ('zelazny_jakosc3',600,false,false,true,0),
    ('zelazny_jakosc4',600,false,false,true,0),
    ('stalowy_jakosc0',900,false,false,true,0),
    ('stalowy_jakosc2',900,false,false,true,0),
    ('stalowy_jakosc3',900,false,false,true,0),
    ('stalowy_jakosc4',900,false,false,true,0),
    ('stalowy~wampir1',900,false,false,true,0),
    ('stalowy~wampir2',900,false,false,true,0),
    ('stalowy~wampir3',900,false,false,true,0),
    ('stalowy_jakosc0~wampir1',900,false,false,true,0),
    ('stalowy_jakosc0~wampir2',900,false,false,true,0),
    ('stalowy_jakosc0~wampir3',900,false,false,true,0),
    ('stalowy_jakosc2~wampir1',900,false,false,true,0),
    ('stalowy_jakosc2~wampir2',900,false,false,true,0),
    ('stalowy_jakosc2~wampir3',900,false,false,true,0),
    ('stalowy_jakosc3~wampir1',900,false,false,true,0),
    ('stalowy_jakosc3~wampir2',900,false,false,true,0),
    ('stalowy_jakosc3~wampir3',900,false,false,true,0),
    ('stalowy_jakosc4~wampir1',900,false,false,true,0),
    ('stalowy_jakosc4~wampir2',900,false,false,true,0),
    ('stalowy_jakosc4~wampir3',900,false,false,true,0)
    -- END bronie
) v(weapon,durability,glass,blunt,onehand,focus) where w.weapon=v.weapon;
do $rows$ begin
  if (select count(*) from combat_weapon where onehand or focus>0 or durability is not null or blunt or grip<>'')<>(select count(*) from combat_weapon)
    then raise exception 'Broń bez danych'; end if;
end $rows$;

alter table combat_gear add column focus numeric not null default 0, add column focus_skill text;
insert into combat_gear(item,crit,metal,focus,focus_skill) select item,0,false,moc,skill from (values
    -- BEGIN wsparcie
    ('kula',3,'magia'),('ksiega',6,'magia'),('ksiega_grimuar',8,'magia'),('kolczan_lowcy',1,'luk'),('kolczan_zloty',3,'luk')
    -- END wsparcie
) v(item,moc,skill)
on conflict(item) do update set focus=excluded.focus,focus_skill=excluded.focus_skill;

-- Broń z liczbami z panelu admina, tak jak ustawBronie w src/content/bron.ts.
create function weapon_now(id text) returns combat_weapon
language plpgsql stable set search_path='pg_catalog','party_d02_private','pg_temp' as $$
declare w combat_weapon; v numeric; a int; b int;
begin
  select * into w from combat_weapon where weapon=id;
  if w.weapon is null then return w; end if;
  select s.v into v from public.game_settings s where s.k='bron_'||id||'_zakres';
  if v between 10002 and 100020000 and v=trunc(v) then
    a:=div(v,10001); b:=mod(v,10001);
    if a between 1 and 10000 and b between a and 10000 then
      w.lo:=least(a,9999); w.hi:=greatest(w.lo+1,b);
      if w.focus=1 then w.focus:=0; end if;
    end if;
  end if;
  select s.v into v from public.game_settings s where s.k='bron_'||id||'_trwalosc';
  if v between 1 and 1000000 and v=trunc(v) then w.durability:=v;
  elsif w.durability is not null and not w.glass then
    select s.v into v from public.game_settings s where s.k='wytrzymalosc_mnoznik';
    if v<>'NaN' then w.durability:=greatest(1,floor(w.durability*least(20,greatest(.1,v))+.5)); end if;
  end if;
  return w;
end $$;

create function weapon_broken(save_data jsonb, w combat_weapon) returns boolean
language sql immutable set search_path='pg_catalog','party_d02_private','pg_temp' as $$
  select coalesce(w.durability<=case when save_data->'zuzycie'->>w.weapon ~ '^[0-9]{1,9}$' then (save_data->'zuzycie'->>w.weapon)::int end,false)
$$;

-- Esencja działająca na tej broni. Termin zapisał zegar telefonu: 10 minut i 2 minuty zapasu.
create function weapon_essence(save_data jsonb, id text) returns text
language plpgsql stable set search_path='pg_catalog','pg_temp' as $$
declare x jsonb:=save_data->'nasycenia'->id;
begin
  if jsonb_typeof(x->'until') is distinct from 'number' or coalesce(x->>'until','') !~ '^[0-9]{13}$' then return null; end if;
  if (x->>'until')::bigint-floor(extract(epoch from clock_timestamp())*1000) between 1 and 720000 then return x->>'e'; end if;
  return null;
end $$;

-- Ile odporność wroga zostawia z ciosu tego żywiołu. shot/blunt: czym bije główna ręka.
create function element_left(e combat_foe, resist jsonb, element text, shot boolean, blunt boolean) returns numeric
language plpgsql immutable set search_path='pg_catalog','party_d02_private','pg_temp' as $$
declare m numeric;
begin
  if e.resistance=element then m:=.05;
  elsif e.kind='szkielet' and element='fizyczny' and shot then m:=0;
  elsif e.kind='szkielet' and element='fizyczny' and blunt then m:=1;
  else m:=coalesce((resist->>element)::numeric,1); end if;
  return case when m<=0 and e.wave=1 then .5 else m end;
end $$;
revoke all on function weapon_now(text),weapon_broken(jsonb,combat_weapon),weapon_essence(jsonb,text),
  element_left(combat_foe,jsonb,text,boolean,boolean) from public,anon,authenticated;

create or replace function combat_roll(save_data jsonb, experience text, e combat_foe,
  out damage numeric, out reach numeric, out delay_ms integer)
language plpgsql set search_path='pg_catalog','party_d02_private','pg_temp' as $$
declare
  w combat_weapon; main combat_weapon; stick combat_weapon:=weapon_now('kijek'); gear combat_gear;
  l int; skill_lv int; exp_now numeric; d numeric; hero numeric; cloth numeric; factor numeric; part numeric; hurt numeric; mult numeric;
  resist jsonb; raw_points text; element_id text; essence text; own boolean; broken boolean; bonus record;
begin
  exp_now:=case when experience ~ '^[0-9]{1,64}$' then experience::numeric else 0 end;
  select max(v.lvl) into l from combat_level v where v.xp<=exp_now;
  hero:=.02*(l-1);
  -- Powyżej 20. poziomu: src/content/progresja.ts, próg 20+d = 242400 + d*(55000+5000*d), premia 10% * d/(d+30).
  if exp_now>=302400 then
    d:=floor((sqrt(3025000000+20000*(exp_now-242400))-55000)/10000);
    if 242400+d*(55000+5000*d)>exp_now then d:=d-1; elsif 242400+(d+1)*(60000+5000*d)<=exp_now then d:=d+1; end if;
    hero:=hero+.1*d/(d+30);
  end if;
  select k.resist into resist from combat_kind k where k.kind=e.kind;
  -- Strój maga i metal zmieniają siłę czarów (nie leczenia).
  select 1+case when save_data#>>'{equip,zbroja}'='plaszcz_iskier' then .2 else 0 end
    -coalesce(sum(case when slot='zbroja' then .2 else .05 end),0) into cloth
    from unnest(array['zbroja','helm','buty']) slot join combat_gear g on g.item=save_data->'equip'->>slot and g.metal;
  damage:=0;
  for i in 1..2 loop
    w:=weapon_now(save_data->'equip'->>(case i when 1 then 'bron' else 'dystans' end));
    if i=2 and (w.weapon is null or not w.onehand or not (main.onehand or main.weapon='kijek')) then exit; end if;
    raw_points:=save_data->'skills'->>w.skill;
    select max(v.lvl) into skill_lv from combat_level v where v.points<=case
      when raw_points ~ '^[0-9]{1,18}([.][0-9]{1,18})?$' then raw_points::numeric else 0 end;
    own:=not (w.weapon is null or l<w.required or skill_lv<w.training);
    if not own then
      if i=2 then exit; end if;
      w:=stick; skill_lv:=1;
    end if;
    if i=1 then
      main:=w;
      delay_ms:=round((case w.skill when 'miecz' then 330-10*skill_lv
        when 'luk' then greatest(400,670-20*skill_lv) else greatest(300,790-40*skill_lv) end)/0.75*w.delay);
      if w.grip='lina' then delay_ms:=greatest(600,delay_ms+200); end if;
      reach:=20/1.92*(case when w.grip='lina' then 2.4 when w.skill='miecz' then w.reach
        else 4*1.06^(skill_lv-1)*(case when w.skill='luk' then 1.1 else 1 end) end)+2;
    end if;
    -- Zepsuta broń bije jak kijek: jego obrażenia, trening i tempo własne, bez dodanych żywiołów.
    broken:=own and weapon_broken(save_data,w);
    if broken then w.lo:=stick.lo; w.hi:=stick.hi; end if;
    essence:=case when own then weapon_essence(save_data,w.weapon) end;
    element_id:=case when essence in ('mroz','ogien','piorun','swiatlo') then essence
      when skill_lv>=w.power then w.element else 'fizyczny' end;
    factor:=case w.skill when 'luk' then 1.25 when 'magia' then 1.15*cloth else 1 end;
    part:=(w.lo+floor(random()*(w.hi-w.lo+1)))::numeric*(1+hero+.06*least(4,skill_lv-1)+.02*greatest(0,skill_lv-5))*factor;
    -- Kula, księga albo kołczan w drugiej ręce wzmacniają strzał.
    if i=1 and w.grip='' and w.skill<>'miecz' and (w.focus>0 or broken) then
      select * into gear from combat_gear g where g.item=save_data#>>'{equip,dystans}' and g.focus_skill=w.skill;
      if gear.item is not null then part:=part+gear.focus*1.5*factor; end if;
    end if;
    hurt:=part*element_left(e,resist,element_id,main.skill='luk',main.blunt);
    -- Dodane żywioły: stałe, poziom i trening ich nie podnoszą, każdy ma własny opór.
    if skill_lv>=w.power and not broken then
      for bonus in select key as id,(value->>0)::int as lo,(value->>1)::int as hi from jsonb_each(w.extra) loop
        hurt:=hurt+(bonus.lo+floor(random()*(bonus.hi-bonus.lo+1)))::numeric*element_left(e,resist,bonus.id,main.skill='luk',main.blunt);
      end loop;
    end if;
    damage:=damage+hurt*(case when i=1 then 1 when main.skill='miecz' and w.skill='miecz' then .35 else .5 end);
  end loop;
  damage:=least(e.hp,round(damage,3));
end $$;

do $patch$
declare fn regprocedure; body text; old text; replacement text;
begin
  for fn, old, replacement in select * from (values
    -- Zepsuty młot nie miażdży.
    ('party_d02_private.combat_special(jsonb,text,party_d02_private.combat_foe,numeric)'::regprocedure,
     $o$elsif w.grip in ('mlot','topor') and random()<0.1 then$o$,
     $n$elsif w.grip in ('mlot','topor') and not weapon_broken(save_data,weapon_now(w.weapon)) and random()<0.1 then$n$),
    ('public.party_combat_d04(text,text,jsonb)'::regprocedure,
     $o$'nasycenia',case when e.wave>=3 and e.kind in ('glut','wielki_glut') then p.save->'nasycenia' end)$o$,
     $n$'nasycenia',p.save->'nasycenia','zuzycie',p.save->'zuzycie')$n$),
    -- Esencja dębu: 40% szans, że wróg przez 1,5 s nie zaatakuje, a zaczęty zamach przepada. Smoki się nie dają (src/content/esencje.ts).
    ('public.party_combat_d04(text,text,jsonb)'::regprocedure,
     $o$        update combat_site set version=version+1 where id=g.id;
        if e.death is not null then$o$,
     $n$        update combat_site set version=version+1 where id=g.id;
        if e.death is null and amount>0 and not tick and e.kind<>'smok'
          and weapon_essence(saved,saved->'equip'->>'bron')='dab' and random()<.4 then
          update combat_foe set mode='recover',ready=greatest(ready,ms+1500) where life=e.life returning * into e;
          ack:=ack||'{"stun":true}';
        end if;
        if e.death is not null then$n$)
  ) v(f, a, b) loop
    body:=pg_get_functiondef(fn);
    if array_length(string_to_array(body,old),1) is distinct from 2 then raise exception 'Nieoczekiwana treść: %', old; end if;
    execute replace(body,old,replacement);
  end loop;
end $patch$;
commit;

-- Cofnięcie: przywrócić combat_roll, combat_special i party_combat_d04 z kopii zrobionej przed uruchomieniem (pg_get_functiondef). Nowe kolumny mogą zostać.
