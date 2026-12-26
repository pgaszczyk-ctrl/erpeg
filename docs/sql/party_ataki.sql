-- Drużyna: ataki specjalne, spowolnienie, zamrożenie, ogłuszenie i odrzut na serwerze (25.12.2026). PRZYGOTOWANE, NIEURUCHOMIONE.
-- Baza jest wspólna dla TEST i PROD: uruchomić za zgodą właściciela.
-- Kolejność: party_zywioly.sql, party_jak_solo.sql, ten plik, publikacja gry. Wszystko w jednym wydaniu.
-- Starsza gra działa dalej: jej „heavy” i „sweep” liczą się jak dotąd. Nowa gra bez tej migracji też działa, po staremu.
-- Funkcje porównuje z oczekiwanymi co do znaku. Inna wersja którejkolwiek = błąd i brak zmian.
-- Test na lokalnej bazie: scripts/tests/party-ataki.mjs (te same ataki liczy gra i serwer, liczby w tabelach pochodzą z plików gry).
begin;
set local search_path = party_d02_private, pg_catalog;
do $check$
declare f text; want text; got text;
begin
  for f, want in values
    ('party_d02_private.combat_roll(jsonb,text,party_d02_private.combat_foe)','b2b0f0bce78899fcd82da3fd96a6b690'),
    ('party_d02_private.combat_special(jsonb,text,party_d02_private.combat_foe,numeric)','050d703071527485c0b0a43aeb736dd9'),
    ('party_d02_private.combat_tick(party_d02_private.combat_site,bigint,timestamptz)','4d9a380f828c36f4d9506efda000c032'),
    ('public.party_combat_d04(text,text,jsonb)','f163c8cef66453ab624af72db4bce9ba')
  loop
    select md5(prosrc) into got from pg_proc where oid=f::regprocedure;
    if got<>want then raise exception 'Inna wersja: % (%)', f, got; end if;
  end loop;
end $check$;

-- Wróg: do kiedy (ms) i jak bardzo. stun: nic nie robi; daze: z gwiazdkami (mark); root: stoi w lodzie, ale bije w zasięgu;
-- slow: wolniej chodzi; shock: wolniej atakuje; guard: ochrona przed kolejnym mocnym lodem i prądem; stagger: przerwa między zachwianiami młotem.
alter table combat_foe add column stun bigint not null default 0, add column daze bigint not null default 0, add column mark text,
  add column root bigint not null default 0, add column slow bigint not null default 0, add column slow_by numeric not null default 1,
  add column shock bigint not null default 0, add column shock_by numeric not null default 1,
  add column guard bigint not null default 0, add column stagger bigint not null default 0;
-- raw: siła ciosu przed oporem; fire: jej ognista część (z niej pali się wróg); strong: mocny ogień, pali dłużej.
alter table combat_hit add column skill text, add column cast_id uuid, add column part int not null default 0,
  add column raw numeric not null default 0, add column fire numeric not null default 0, add column strong boolean not null default false;
alter table combat_clock add column special_ready bigint not null default 0, add column cast_id uuid, add column cast_ms bigint not null default 0;

-- Ataki specjalne: WALKA_SPECJALNE i WALKA w src/content/walka.ts, użycie w GameScene.specjalny.
-- melee: zasięg w zasięgach zwykłego ciosu; shot: lot strzału ('' brak, 1 zwykły, 2 mocny); hits: najwięcej trafień jednego użycia, per_foe: na jednego wroga.
-- element: wymuszony żywioł; whole: cały cios w tym żywiole, razem z dodatkami broni; kind: czym bije (kości szkieletów).
create table combat_skill(skill text, part int, mult numeric not null, melee numeric not null, shot int not null, hits int not null, per_foe int not null,
  element text, whole boolean not null, kind text not null, strong boolean not null, stun int not null, mark text, crit boolean not null, essence boolean not null,
  primary key(skill,part));
alter table combat_skill enable row level security;
revoke all on combat_skill from public,anon,authenticated;
insert into combat_skill values
    -- BEGIN ataki
    ('mocny',0,2.2,1.3,0,12,1,null,false,'',true,800,'💫',false,false),
    ('zamach',0,1.6,1.3,0,12,1,null,false,'',true,0,null,false,false),
    ('wir',0,1.65,1.55,0,12,1,null,false,'',true,0,null,true,false),
    ('seria',0,1.5,2.4,0,3,1,null,false,'',true,0,null,false,true),
    ('tarcza',0,1.5,1.2,0,12,1,'fizyczny',true,'tepe',true,1200,'💫',false,false),
    ('ziemia',0,1.6,1.7,0,12,1,'fizyczny',false,'tepe',true,1100,'💫',false,false),
    ('blask',0,1.7,1.8,0,12,1,'swiatlo',false,'ostrze',true,900,'☀',false,false),
    ('przebicie',0,2,0,2,3,1,null,false,'',true,0,null,true,true),
    ('salwa',0,1.2,0,1,3,5,null,false,'',false,0,null,true,true),
    ('belt',0,2.4,0,2,1,1,null,false,'',true,1500,'💫',true,true),
    ('parowy',0,1.75,2.4,0,12,1,null,false,'strzala',true,900,'💨',false,false),
    ('krag',0,1.55,1.8,0,12,1,null,false,'magia',true,0,null,false,false),
    ('mocny_czar',0,2.2,0,2,1,1,null,false,'',true,0,null,false,true),
    ('lodowa_fala',0,1.5,2.6,0,12,1,'mroz',true,'magia',true,1600,'❄',false,false),
    ('wachlarz',0,2.2,0,1,1,1,'ogien',false,'magia',false,0,null,false,true),
    ('wachlarz',1,1.4,1.6,1,12,1,'ogien',true,'magia',true,0,null,false,false),
    -- Cios łukiem albo różdżką z bliska: tempo zwykłego ataku.
    ('kolba',0,0.5,1,0,1,1,'fizyczny',true,'tepe',false,0,null,false,false)
    -- END ataki
;

-- special: własny atak broni (działa z jej mocą); base: atak z rodzaju broni, tarcza, kołczan, kula lub księga mogą go zmienić; chain: łańcuch piorunów; soft: siła efektu dodanych żywiołów.
alter table combat_weapon add column special text, add column base text, add column chain jsonb, add column soft numeric not null default 1;
update combat_weapon w set special=v.special, base=v.base, chain=v.chain::jsonb, soft=v.soft from (values
    -- BEGIN bronie
    ('miecz_rekruta',null,'zamach',null,1),
    ('luk_rekruta',null,'przebicie',null,1),
    ('luk_marcina',null,'salwa',null,1),
    ('rozdzka_szkolna',null,'krag',null,1),
    ('kijek',null,'zamach',null,1),
    ('kilof',null,'ziemia',null,1),
    ('siekiera',null,'ziemia',null,1),
    ('zelazny',null,'zamach',null,1),
    ('miecz_mosiezny',null,'zamach',null,1),
    ('prosty_miecz_2h','wir','wir',null,1),
    ('topor_drwalski','wir','wir',null,1),
    ('mlot_kowalski','wir','wir',null,1),
    ('buzdygan','wir','wir',null,1),
    ('kamien_na_sznurku','seria','seria',null,1),
    ('miecz_dwureczny','wir','wir',null,1),
    ('topor_dwureczny','wir','wir',null,1),
    ('mlot_dwureczny','wir','wir',null,1),
    ('mlot_burzowy','wir','wir',null,1),
    ('rope_dart','seria','seria',null,1),
    ('stalowy',null,'zamach',null,1),
    ('szabla_hartowana',null,'mocny',null,1),
    ('rycerski',null,'zamach',null,1),
    ('karabela_damascenska',null,'mocny',null,1),
    ('szklany_miecz',null,'zamach',null,1),
    ('luk',null,'przebicie',null,1),
    ('luk_refleksyjny',null,'przebicie',null,1),
    ('dlugi_luk',null,'przebicie',null,1),
    ('kusza',null,'belt',null,1),
    ('pistolet_parowy',null,'parowy',null,1),
    ('rozdzka_rosy','uzdrowienie','uzdrowienie',null,1),
    ('rozdzka_serca','uzdrowienie','uzdrowienie',null,1),
    ('kostur_opiekuna','uzdrowienie','uzdrowienie',null,1),
    ('kostur_jutrzenki','uzdrowienie','uzdrowienie',null,1),
    ('rozdzka',null,'krag',null,1),
    ('kostur_krysztalowy',null,'lodowa_fala',null,1),
    ('swietlisty',null,'zamach',null,1),
    ('excalibur','blask','zamach',null,1),
    ('gromowladny',null,'zamach','{"magic":3,"jumps":3,"mult":0.6,"reach":21}',1),
    ('karabin_trybunal',null,'przebicie',null,1),
    ('kijek_jakosc0',null,'zamach',null,1),
    ('kijek_jakosc2',null,'zamach',null,1),
    ('kijek_jakosc3',null,'zamach',null,1),
    ('kijek_jakosc4',null,'zamach',null,1),
    ('zelazny_jakosc0',null,'zamach',null,1),
    ('zelazny_jakosc2',null,'zamach',null,1),
    ('zelazny_jakosc3',null,'zamach',null,1),
    ('zelazny_jakosc4',null,'zamach',null,1),
    ('stalowy_jakosc0',null,'zamach',null,1),
    ('stalowy_jakosc2',null,'zamach',null,1),
    ('stalowy_jakosc3',null,'zamach',null,1),
    ('stalowy_jakosc4',null,'zamach',null,1),
    ('stalowy~wampir1',null,'zamach',null,1),
    ('stalowy~wampir2',null,'zamach',null,1),
    ('stalowy~wampir3',null,'zamach',null,1),
    ('stalowy_jakosc0~wampir1',null,'zamach',null,1),
    ('stalowy_jakosc0~wampir2',null,'zamach',null,1),
    ('stalowy_jakosc0~wampir3',null,'zamach',null,1),
    ('stalowy_jakosc2~wampir1',null,'zamach',null,1),
    ('stalowy_jakosc2~wampir2',null,'zamach',null,1),
    ('stalowy_jakosc2~wampir3',null,'zamach',null,1),
    ('stalowy_jakosc3~wampir1',null,'zamach',null,1),
    ('stalowy_jakosc3~wampir2',null,'zamach',null,1),
    ('stalowy_jakosc3~wampir3',null,'zamach',null,1),
    ('stalowy_jakosc4~wampir1',null,'zamach',null,1),
    ('stalowy_jakosc4~wampir2',null,'zamach',null,1),
    ('stalowy_jakosc4~wampir3',null,'zamach',null,1)
    -- END bronie
) v(weapon,special,base,chain,soft) where w.weapon=v.weapon;

-- size, push: metry (promień ciała, odrzut mocnym ciosem); steady: boss, nie da się go ogłuszyć ani odrzucić; burns: 0 nie płonie, 1.6 drewniany.
alter table combat_kind add column size numeric not null default 3.125, add column push numeric not null default 7.8125,
  add column steady boolean not null default false, add column burns numeric not null default 1;
update combat_kind k set size=v.size, push=v.push, steady=v.steady, burns=v.burns from (values
    -- BEGIN wrogowie
    ('glut',3.125,7.813,false,1),
    ('wielki_glut',6.875,3.551,false,1),
    ('bandyta',3.125,7.813,false,1),
    ('driada',3.125,7.813,false,1.6),
    ('zombie',3.125,7.813,false,1),
    ('szkielet',3.125,7.813,false,0),
    ('wojownik',3.125,7.813,false,1),
    ('herszt',5.625,4.34,false,1),
    ('koziol',7.813,0,true,1),
    ('wielki_herszt',7.813,3.125,false,1),
    ('blob',2.5,9.766,false,1),
    ('wodnik',3.281,7.44,false,1),
    ('smok',7.292,0,true,1),
    ('wilk',3.125,7.813,false,1),
    ('elzet',3.906,0,true,1),
    ('duch',3.125,7.813,false,1),
    ('upior',5.937,0,true,1),
    ('szczur',2.344,10.417,false,1),
    ('szczurzy_krol',4.688,5.208,false,1),
    ('kopacz',3.125,7.813,false,1),
    ('stary_kopacz',5,4.883,false,1),
    ('pajak',3.125,7.813,false,1),
    ('kominiarz',2.656,9.191,false,1),
    ('rdzawiec',2.187,11.161,false,1),
    ('zebatkowy_zuk',3.438,7.102,false,1),
    ('nakrecany_taran',5.313,4.596,false,1),
    ('gacek',2.187,11.161,false,1),
    ('dachowiec',2.5,9.766,false,1),
    ('rurowy_golem',5.625,4.34,false,1),
    ('skrzyniak',3.438,7.102,false,1),
    ('starsza_driada',4.375,5.58,false,1),
    ('debowiec',5,4.883,false,1),
    ('stary_debowiec',6.25,3.906,false,1),
    ('niedzwiedz',5.313,4.596,false,1),
    ('stary_niedzwiedz',6.25,3.906,false,1),
    ('bagniak',2.813,8.681,false,1),
    ('szeroki_bagniak',4.688,5.208,false,1),
    ('pniak',2.5,9.766,false,1),
    ('dzik',3.438,7.102,false,1),
    ('gekon_cierniowy',2.656,9.191,false,1),
    ('jezozwierz',3.281,7.44,false,1),
    ('kamiennik',4.688,5.208,false,1),
    ('kozica',3.281,7.44,false,1),
    ('szpon_stepowy',3.438,7.102,false,1),
    ('sep',3.125,7.813,false,1),
    ('sniezny_wilk',3.125,7.813,false,1),
    ('waz_pnaczowy',2.969,8.224,false,1),
    ('malpolud',3.594,6.793,false,1),
    ('malpolud_miotacz',3.281,7.44,false,1),
    ('stary_malpolud',5.625,4.34,false,1),
    ('chupacabra',3.281,7.44,false,1),
    ('stara_chupacabra',5.313,4.596,false,1),
    ('trzcinowy_lowca',4.219,5.787,false,1),
    ('krab_brzegowy',3.125,7.813,false,1),
    ('szronowy_upior',3.75,6.51,false,1),
    ('krasnolud_wartownik',2.656,9.191,false,1),
    ('krasnolud_kusznik',2.656,9.191,false,1),
    ('krasnolud_majster',2.969,8.224,false,1),
    ('krasnolud_wodz',3.281,7.44,false,1),
    ('rabus_zabijaka',2.969,8.224,false,1),
    ('rabus_rewolwerowiec',2.969,8.224,false,1),
    ('rabus_dynamitard',3.125,7.813,false,1),
    ('rabus_herszt',3.375,7.234,false,1),
    ('kajman_straznik',3.125,7.813,false,1),
    ('kajman_harpunnik',3.125,7.813,false,1),
    ('kajman_mulowy',3.375,7.234,false,1),
    ('kajman_stary',3.688,6.621,false,1),
    ('goracznik',3.125,7.813,false,1),
    ('borowy',5.313,4.596,false,1),
    ('baba_wodna',4.219,5.787,false,1),
    ('poludnica',4.375,5.58,false,1),
    ('licho',2.5,9.766,false,1),
    ('piaskowy_szczypiec',2.813,8.681,false,1),
    ('duzy_szczypiec',4.688,5.208,false,1),
    ('tkaczka',5.313,4.596,false,1),
    ('warg',4.063,6.01,false,1)
    -- END wrogowie
) v(kind,size,push,steady,burns) where k.kind=v.kind;
do $rows$ begin
  if exists(select from combat_weapon where base is null) then raise exception 'Broń bez ataku'; end if;
end $rows$;

create function hero_level(experience text) returns int language sql stable set search_path='pg_catalog','party_d02_private','pg_temp' as $$
  select max(lvl) from combat_level where xp<=case when experience ~ '^[0-9]{1,64}$' then experience::numeric else 0 end
$$;
create function hero_training(save_data jsonb, skill text) returns int language sql stable set search_path='pg_catalog','party_d02_private','pg_temp' as $$
  select max(lvl) from combat_level where points<=case when save_data->'skills'->>skill ~ '^[0-9]{1,18}([.][0-9]{1,18})?$'
    then (save_data->'skills'->>skill)::numeric else 0 end
$$;

-- Broń, którą bohater naprawdę walczy: 1 główna ręka, 2 druga broń. Bez wymagań albo mocy = null w `weapon`.
create function hand_ready(save_data jsonb, experience text, hand int, awake boolean) returns combat_weapon
language plpgsql stable set search_path='pg_catalog','party_d02_private','pg_temp' as $$
declare w combat_weapon; main combat_weapon; none combat_weapon; lv int;
begin
  main:=weapon_now(coalesce(save_data#>>'{equip,bron}','kijek'));
  w:=case when hand=1 then main else weapon_now(save_data#>>'{equip,dystans}') end;
  if hand=2 and not (w.onehand and (main.onehand or main.weapon='kijek')) then return none; end if;
  lv:=hero_training(save_data,w.skill);
  if w.weapon is null or hero_level(experience)<w.required or lv<w.training or (awake and lv<w.power) then return none; end if;
  return w;
end $$;

-- Atak specjalny tej postaci (specjalnyBroni ?? specjalnyZEkwipunku w grze). null: broń nie spełnia wymagań albo dwuręczna jest zepsuta.
create function hero_special(save_data jsonb, experience text) returns text
language plpgsql stable set search_path='pg_catalog','party_d02_private','pg_temp' as $$
declare w combat_weapon; own combat_weapon; off_id text:=coalesce(save_data#>>'{equip,dystans}','');
begin
  w:=hand_ready(save_data,experience,1,false);
  if w.weapon is null or (w.grip<>'' and weapon_broken(save_data,w)) then return null; end if;
  own:=hand_ready(save_data,experience,1,true);
  if own.special is not null then return own.special; end if;
  own:=hand_ready(save_data,experience,2,true);
  if own.special<>'uzdrowienie' then return own.special; end if;
  return case
    when w.base in ('zamach','mocny','ziemia') and off_id like 'tarcza\_%' then 'tarcza'
    when w.base='przebicie' and off_id like 'kolczan%' then 'salwa'
    when w.base='krag' and off_id like 'kula%' then 'wachlarz'
    when w.base='krag' and off_id like 'ksiega%' then 'mocny_czar'
    else w.base end;
end $$;

-- Jeden cios albo jedno trafienie atakiem specjalnym. damage: po oporach, bez limitu życia; raw: przed oporem; fire: ognista część;
-- chill, bolt: siła efektu mrozu i pioruna (0 = brak).
create function combat_blow(save_data jsonb, experience text, e combat_foe, s combat_skill, power numeric,
  out damage numeric, out reach numeric, out delay_ms integer, out raw numeric, out fire numeric, out chill numeric, out bolt numeric, out hammer boolean)
language plpgsql set search_path='pg_catalog','party_d02_private','pg_temp' as $$
declare
  w combat_weapon; main combat_weapon; stick combat_weapon:=weapon_now('kijek'); gear combat_gear;
  l int; skill_lv int; main_lv int; exp_now numeric; d numeric; hero numeric; cloth numeric; factor numeric; part numeric; hurt numeric; share numeric;
  resist jsonb; element_id text; essence text; own boolean; broken boolean; main_broken boolean; bonus record; shot boolean; blunt boolean; flame numeric:=0;
begin
  exp_now:=case when experience ~ '^[0-9]{1,64}$' then experience::numeric else 0 end;
  l:=hero_level(experience);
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
  damage:=0; raw:=0; fire:=0; chill:=0; bolt:=0;
  for i in 1..2 loop
    w:=weapon_now(save_data->'equip'->>(case i when 1 then 'bron' else 'dystans' end));
    if i=2 and (w.weapon is null or not w.onehand or not (main.onehand or main.weapon='kijek')) then exit; end if;
    skill_lv:=hero_training(save_data,w.skill);
    own:=not (w.weapon is null or l<w.required or skill_lv<w.training);
    if not own then
      if i=2 then exit; end if;
      w:=stick; skill_lv:=1;
    end if;
    -- Zepsuta broń bije jak kijek: jego obrażenia, trening i tempo własne, bez dodanych żywiołów.
    broken:=own and weapon_broken(save_data,w);
    if i=1 then
      main:=w; main_lv:=skill_lv; main_broken:=broken;
      shot:=case when s.kind<>'' then s.kind='strzala' else w.skill='luk' end;
      blunt:=case when s.kind<>'' then s.kind='tepe' else w.blunt end;
      delay_ms:=round((case w.skill when 'miecz' then 330-10*skill_lv
        when 'luk' then greatest(400,670-20*skill_lv) else greatest(300,790-40*skill_lv) end)/0.75*w.delay);
      if w.grip='lina' then delay_ms:=greatest(600,delay_ms+200); end if;
    end if;
    if broken then w.lo:=stick.lo; w.hi:=stick.hi; end if;
    -- Blask Excaliboo z drugiej ręki: różdżka albo pistolet w głównej uderza wtedy jak pięść (losujAtak bez strzału).
    if i=1 and s.skill='blask' and w.skill<>'miecz' then
      if not broken then w.lo:=1; w.hi:=2; end if;
      w.extra:='{}'; w.skill:='miecz'; w.grip:='';
      skill_lv:=greatest(hero_training(save_data,'miecz'),w.training);
    end if;
    essence:=case when own then weapon_essence(save_data,w.weapon) end;
    element_id:=case when s.element is not null then s.element when essence in ('mroz','ogien','piorun','swiatlo') then essence
      when skill_lv>=w.power then w.element else 'fizyczny' end;
    factor:=case w.skill when 'luk' then 1.25 when 'magia' then 1.15*cloth else 1 end;
    part:=(w.lo+floor(random()*(w.hi-w.lo+1)))::numeric*(1+hero+.06*least(4,skill_lv-1)+.02*greatest(0,skill_lv-5))*factor;
    -- Kula, księga albo kołczan w drugiej ręce wzmacniają strzał.
    if i=1 and w.grip='' and w.skill<>'miecz' and (w.focus>0 or broken) then
      select * into gear from combat_gear g where g.item=save_data#>>'{equip,dystans}' and g.focus_skill=w.skill;
      if gear.item is not null then part:=part+gear.focus*1.5*factor; end if;
    end if;
    share:=coalesce(s.mult,1)*coalesce(power,1)*(case when i=1 then 1 when main.skill='miecz' and w.skill='miecz' then .35 else .5 end);
    -- Dodane żywioły (od drugiego wiersza): stałe, poziom i trening ich nie podnoszą, każdy ma własny opór.
    for bonus in select element_id as id,part as size,1::numeric as soft,true as base
      union all select case when s.whole then element_id else x.key end,((x.value->>0)::int+floor(random()*((x.value->>1)::int-(x.value->>0)::int+1)))::numeric,
        case when s.whole then 1 else w.soft end,coalesce(s.whole,false)
      from jsonb_each(w.extra) x where skill_lv>=w.power and not broken
    loop
      part:=bonus.size*share;
      hurt:=part*element_left(e,resist,bonus.id,shot,blunt);
      damage:=damage+hurt; raw:=raw+part;
      if hurt>0 then
        -- Od II fali pali się od siły przed oporem, wcześniej od rany (zastosujEfekty w grze).
        -- Ogień obu rąk pali razem, ogień dodany do broni osobno (liczy się silniejszy).
        if bonus.id='ogien' then
          part:=case when e.wave>1 then part else hurt end;
          if bonus.base then flame:=flame+part; part:=flame; end if;
          fire:=greatest(fire,part);
        end if;
        if bonus.id='mroz' then chill:=greatest(chill,bonus.soft); end if;
        if bonus.id='piorun' then bolt:=greatest(bolt,bonus.soft); end if;
      end if;
    end loop;
  end loop;
  hammer:=main.grip='mlot' and not main_broken;
  -- Zasięg w metrach mapy: zwykły cios 20/1.92, strzał razy tyle co w grze, 2 m zapasu na opóźnienie i promień ciała wroga.
  d:=case when main.grip<>'' and main.grip<>'lina' and not main_broken then main.reach else 1 end;
  reach:=4*1.06^(main_lv-1)*(case when main.skill='luk' then 1.1 else 1 end)*(case when s.shot=2 and main_lv>=4 then 1.3 else 1 end);
  reach:=2+20/1.92*(case when s.skill is null then case when main.grip='lina' then 2.4 when main.skill='miecz' then d else reach end
    else case when s.shot>0 then reach else 0 end+s.melee*d end);
end $$;

create or replace function combat_roll(save_data jsonb, experience text, e combat_foe,
  out damage numeric, out reach numeric, out delay_ms integer)
language sql set search_path='pg_catalog','party_d02_private','pg_temp' as $$
  select least(e.hp,round(b.damage,3)),b.reach,b.delay_ms from combat_blow(save_data,experience,e,null,1) b
$$;

-- Ile potrwa zamach albo odpoczynek (rest ms), gdy wróg jest porażony od `since` do `till` ms od teraz i atakuje w tempie `pace`.
create function stretched(rest numeric, since numeric, till numeric, pace numeric) returns bigint
language sql immutable set search_path='pg_catalog','pg_temp' as $$
  select round(case when till<=since or rest<=since then rest else since+least((rest-since)/pace,rest-since+(till-since)*(1-pace)) end)::bigint
$$;

-- Co trafienie robi z wrogiem, który przeżył. Liczby: MAGIA_ZYWIOLOW, WALKA, TECHNIKI i ESENCJE w grze.
create function foe_struck(e combat_foe, k combat_kind, ms bigint, strong boolean, chill numeric, bolt numeric,
  stun_ms int, stun_mark text, oak boolean, hammer boolean, hero jsonb, cave jsonb) returns combat_foe
language plpgsql stable set search_path='pg_catalog','party_d02_private','pg_temp' as $$
declare dazes jsonb:='[]'; z jsonb; m numeric; far float8;
begin
  if k.kind='smok' then strong:=false; end if;
  if strong then
    -- Odrzut: 50 px/s przez 0,3 s, przez ten czas wróg nic nie robi, a zaczęty zamach przepada.
    e.stun:=greatest(e.stun,ms+300);
    if e.mode='windup' then e.mode:='recover'; e.ready:=ms+400; end if;
    far:=metres(e.pos,hero);
    if k.push>0 and far>0.05 then e.pos:=cave_step(cave,e.pos,towards(e.pos,hero,(-k.push)::float8)); end if;
  end if;
  if chill>0 then
    if strong and chill>=1 and ms>=e.guard then
      e.root:=greatest(e.root,ms+1000); e.guard:=ms+1000+2500;
    else
      m:=1-(1-.45)*chill; e.slow_by:=case when ms<e.slow then least(e.slow_by,m) else m end; e.slow:=greatest(e.slow,ms+1500);
    end if;
  end if;
  if bolt>0 then
    if strong and bolt>=1 and ms>=e.guard and not k.steady then
      dazes:=dazes||'[[750,"⚡"]]'; e.guard:=ms+750+2500;
    else
      m:=1-(1-.6)*bolt; e.slow_by:=case when ms<e.slow then least(e.slow_by,m) else m end; e.slow:=greatest(e.slow,ms+1000);
      m:=1-(1-.55)*bolt;
      if e.mode in ('windup','recover') and e.ready>ms then e.ready:=ms+stretched(e.ready-ms,greatest(0,e.shock-ms),1000,m); end if;
      e.shock_by:=m; e.shock:=greatest(e.shock,ms+1000);
    end if;
  end if;
  if stun_ms>0 then dazes:=dazes||jsonb_build_array(jsonb_build_array(stun_ms,stun_mark)); end if;
  if oak then dazes:=dazes||'[[1500,"💫"]]'; end if;
  if hammer and k.kind<>'smok' and ms>=e.stagger then e.stagger:=ms+2400; dazes:=dazes||'[[180,"💫"]]'; end if;
  if not k.steady then
    for z in select value from jsonb_array_elements(dazes) loop
      if e.mode='windup' then e.mode:='recover'; e.ready:=ms+400; end if;
      if ms+(z->>0)::int>=e.daze then e.daze:=ms+(z->>0)::int; e.mark:=z->>1; end if;
      e.stun:=greatest(e.stun,e.daze);
    end loop;
  end if;
  return e;
end $$;

-- Jedno trafienie: kontrola, obrażenia, zapis i skutki. landed: cios wszedł, foe = wróg po nim.
create function combat_strike(p_realm text, actor uuid, rid uuid, g combat_site, pose_self jsonb, p_cmd jsonb, ms bigint, t timestamptz,
  out err text, out ack jsonb, out landed boolean, out foe combat_foe)
language plpgsql set search_path='pg_catalog','party_d02_private','pg_temp' as $$
declare
  e combat_foe; k combat_kind; h combat_hit; src combat_hit; s combat_skill; b record; c combat_clock; w combat_weapon; resist jsonb; saved jsonb;
  effect text:=coalesce(p_cmd->>'effect','normal'); tick boolean:=effect in ('burn','bleed'); skill_id text:=p_cmd->>'skill';
  chain boolean:=coalesce(skill_id,'')='lancuch'; basic boolean; act uuid:=(p_cmd->>'actionId')::uuid; cast_no uuid:=(p_cmd->>'cast')::uuid;
  part_no int:=coalesce((p_cmd->>'part')::int,0); power numeric:=coalesce((p_cmd->>'power')::numeric,1);
  amount numeric; rough numeric; reach numeric; special text; oak boolean:=false; n int; lit int; most int; every int; jumped boolean:=false;
begin
  landed:=false;
  select * into e from combat_foe where life=(p_cmd->>'lifeId')::uuid and site_id=g.id;
  if e.life is null then err:='late'; return; end if;
  select * into h from combat_hit where realm=p_realm and player=actor and action=act;
  if h.life is not null then
    if h.life<>e.life then err:='conflict';
    else ack:=jsonb_build_object('actionId',act,'lifeId',h.life,'damage',h.amount,'duplicate',true,'special',h.special); end if;
    return;
  end if;
  if e.wave<>g.wave or not in_place(pose_self,g) or ms-(p_cmd->>'at')::bigint not between 0 and 4000 then err:='late'; return; end if;
  if e.death is not null then err:='dead'; return; end if;
  -- Project only the relevant save fields. Minimal D02 test login
  -- fixtures lack save/exp and deliberately use the starter profile.
  begin
    select jsonb_build_object('equip',p.save->'equip','skills',p.save->'skills','exp',p.exp,
      'nasycenia',p.save->'nasycenia','zuzycie',p.save->'zuzycie')
      into saved from public.players p where p.id=actor;
  exception when undefined_column then saved:='{}';
  end;
  select * into k from combat_kind where kind=e.kind;
  resist:=k.resist;
  select * into c from combat_clock where realm=p_realm and player=actor;
  basic:=effect in ('normal','heavy') or coalesce(skill_id,'')='kolba';
  err:='cooldown';
  if basic and c.ready>ms then return; end if;

  if effect='bleed' then
    select * into src from combat_hit ch where ch.realm=p_realm and ch.player=actor and ch.life=e.life and ch.hit_type in ('normal','heavy')
      and ch.ms>=combat_strike.ms-3500 order by ch.ms desc limit 1;
    if src.life is null or src.amount<=0 or exists(select from combat_hit ch where ch.life=e.life and ch.player=actor and ch.hit_type='bleed' and ch.ms>combat_strike.ms-400)
      or (select count(*) from combat_hit ch where ch.life=e.life and ch.player=actor and ch.hit_type='bleed' and ch.ms>=src.ms)>=2 then return; end if;
    rough:=src.raw*.09; amount:=rough*element_left(e,resist,'fizyczny',false,false);
  elsif effect='burn' then
    if k.burns<=0 then return; end if;
    select * into src from combat_hit ch where ch.realm=p_realm and ch.player=actor and ch.life=e.life and ch.fire>0 and ch.hit_type<>'burn'
      and ch.ms>=combat_strike.ms-case when ch.strong then 4900 else 3900 end order by ch.ms desc limit 1;
    most:=case when src.strong then 8 else 6 end;
    if src.life is null then
      -- Płomień przeskoczył z wroga podpalonego przed chwilą: na jednego, od mocnego ognia na dwóch następnych, w promieniu 2,2 wzrostu bohatera.
      jumped:=true;
      select ch.* into src from combat_hit ch where ch.realm=p_realm and ch.player=actor and ch.fire>0 and ch.hit_type<>'burn'
        and ch.ms between combat_strike.ms-7000 and combat_strike.ms-1000
        and exists(select from combat_foe f where metres(f.pos,e.pos)<=15.4+k.size+4 and f.life<>e.life
          and (f.life=ch.life or exists(select from combat_hit bh where bh.life=f.life and bh.player=actor and bh.hit_type='burn' and bh.part=1 and bh.ms>=ch.ms)))
        order by ch.ms desc limit 1;
      if src.life is null then return; end if;
      most:=case when src.strong then 5 else 3 end;
      select count(distinct ch.life) into lit from combat_hit ch where ch.player=actor and ch.realm=p_realm and ch.hit_type='burn' and ch.part=1 and ch.ms>=src.ms and ch.life<>e.life;
      if lit>=(case when src.strong then 2 else 1 end) then return; end if;
    end if;
    if exists(select from combat_hit ch where ch.life=e.life and ch.player=actor and ch.hit_type='burn' and ch.ms>combat_strike.ms-400)
      or (select count(*) from combat_hit ch where ch.life=e.life and ch.player=actor and ch.hit_type='burn' and ch.ms>=src.ms)>=most then return; end if;
    rough:=greatest(.05,src.fire*.12)*k.burns;
    amount:=rough*case when e.resistance='ogien' then .05 else greatest(0,coalesce((resist->>'ogien')::numeric,1)) end;
    part_no:=case when jumped then 1 else 0 end;
  elsif chain then
    -- Łańcuch piorunów od ostatniego zwykłego ciosu: skok `part`, każdy słabszy.
    w:=hand_ready(saved,saved->>'exp',1,true);
    if w.chain is null then w:=hand_ready(saved,saved->>'exp',2,true); end if;
    select * into src from combat_hit ch where ch.realm=p_realm and ch.player=actor and ch.hit_type='normal' and ch.ms>=combat_strike.ms-2500 order by ch.ms desc limit 1;
    if w.chain is null or hero_training(saved,'magia')<(w.chain->>'magic')::int or src.life is null or src.life=e.life or src.raw<=0
      or part_no not between 1 and (w.chain->>'jumps')::int
      or exists(select from combat_hit ch where ch.realm=p_realm and ch.player=actor and ch.skill='lancuch' and ch.ms>=src.ms and (ch.life=e.life or ch.part=part_no))
      or not exists(select from combat_hit ch join combat_foe f on f.life=ch.life where ch.realm=p_realm and ch.player=actor and ch.ms>=src.ms
        and (ch.action=src.action or ch.skill='lancuch') and metres(f.pos,e.pos)<=(w.chain->>'reach')::numeric+k.size+4) then return; end if;
    rough:=src.raw*(w.chain->>'mult')::numeric^part_no; amount:=rough*element_left(e,resist,'piorun',false,false);
  else
    if effect='sweep' then
      select * into src from combat_hit ch where ch.realm=p_realm and ch.player=actor and ch.hit_type in ('normal','heavy') and ch.ms>=combat_strike.ms-550 order by ch.ms desc limit 1;
      if src.life is null or src.life=e.life or exists(select from combat_hit ch where ch.life=e.life and ch.player=actor and ch.ms>=src.ms)
        or (select count(*) from combat_hit ch where ch.player=actor and ch.realm=p_realm and ch.ms>=src.ms)>=8 then return; end if;
    elsif effect='special' then
      select * into s from combat_skill v where v.skill=skill_id and v.part=part_no;
      -- Sprzęt z ostatniego zapisu nie daje tego ataku. Zapis bywa w drodze, gra ponowi.
      w:=hand_ready(saved,saved->>'exp',1,false);
      if s.skill is null or (case when s.skill='kolba' then coalesce(w.skill,'miecz')='miecz' else hero_special(saved,saved->>'exp') is distinct from s.skill end)
        then err:='gear'; return; end if;
      if s.skill<>'kolba' then
        if c.cast_id is distinct from cast_no then
          -- Odnowienie w grze trwa 5,33 s; pół sekundy zapasu na opóźnienie sieci.
          if coalesce(c.special_ready,0)>ms then return; end if;
        else
          every:=s.hits+case when s.skill='salwa' and (w.weapon='luk_marcina' or saved#>>'{equip,dystans}'='kolczan_zloty') then 2 else 0 end;
          if ms-c.cast_ms>4000
            or (select count(*) from combat_hit ch where ch.realm=p_realm and ch.player=actor and ch.ms>=c.cast_ms and ch.cast_id=cast_no and ch.part=part_no)>=every
            or (select count(*) from combat_hit ch where ch.realm=p_realm and ch.player=actor and ch.ms>=c.cast_ms and ch.cast_id=cast_no and ch.life=e.life)>=s.per_foe then return; end if;
        end if;
      end if;
    end if;
    select * into b from combat_blow(saved,saved->>'exp',e,s,power);
    rough:=case effect when 'heavy' then 2.2 when 'sweep' then .38 else 1 end;
    amount:=b.damage*rough; rough:=b.raw*rough;
    reach:=b.reach+k.size;
  end if;

  err:=null;
  if metres(pose_self,e.pos)>coalesce(reach,100) or not exists(select 1 from members
    where room=rid and player=actor and moved>=t-interval '2500 milliseconds') then err:='range'; return; end if;
  -- Amounts always come from the server roll or an earlier, committed hit.
  amount:=least(e.hp,round(amount,3));
  -- Criticals and crushing blows: the server rolls them from the saved gear.
  if not tick and not chain and (effect<>'special' or s.crit) then
    select x.dealt,x.special into amount,special from combat_special(saved,saved->>'exp',e,amount) x;
  end if;
  if effect='special' and not chain and s.skill<>'kolba' then
    if c.cast_id is distinct from cast_no then
      insert into combat_clock(realm,player,special_ready,cast_id,cast_ms) values(p_realm,actor,ms+4800,cast_no,ms)
        on conflict(realm,player) do update set special_ready=excluded.special_ready,cast_id=excluded.cast_id,cast_ms=excluded.cast_ms;
    end if;
  elsif basic then
    insert into combat_clock(realm,player,ready) values(p_realm,actor,ms+b.delay_ms*(case when effect='heavy' then 2 else 1 end))
      on conflict(realm,player) do update set ready=excluded.ready;
  end if;
  insert into combat_hit(realm,life,player,action,amount,ms,hit_type,special,skill,cast_id,part,raw,fire,strong)
    values(p_realm,e.life,actor,act,amount,ms,effect,special,skill_id,cast_no,part_no,rough,
      -- Ogień pali w proporcji do rany, tak jak w grze (krytyk pali mocniej, cios ucięty resztką życia słabiej).
      case when tick or chain or k.burns<=0 or b.damage<=0 then 0 else b.fire*amount/b.damage end,coalesce(s.strong,false));
  ack:=jsonb_build_object('actionId',act,'lifeId',e.life,'damage',amount,'duplicate',false,'special',special);
  e.hp:=e.hp-amount;
  if e.hp<=0 then e.death:=gen_random_uuid(); e.mode:='dead'; e.target:=null;
  elsif amount>0 and not tick then
    oak:=(effect<>'special' or s.essence) and not chain and weapon_essence(saved,saved->'equip'->>'bron')='dab' and random()<.4 and not k.steady;
    if chain then e:=foe_struck(e,k,ms,false,0,1,0,null,false,false,pose_self,g.cave);
    else e:=foe_struck(e,k,ms,coalesce(s.strong,false),b.chill,b.bolt,coalesce(s.stun,0),s.mark,oak,effect='normal' and b.hammer,pose_self,g.cave); end if;
    if oak then ack:=ack||'{"stun":true}'; end if;
  end if;
  update combat_foe f set hp=e.hp,death=e.death,mode=e.mode,target=e.target,ready=e.ready,pos=e.pos,stun=e.stun,daze=e.daze,mark=e.mark,
    root=e.root,slow=e.slow,slow_by=e.slow_by,shock=e.shock,shock_by=e.shock_by,guard=e.guard,stagger=e.stagger where f.life=e.life;
  update combat_site set version=version+1 where id=g.id;
  landed:=true; foe:=e;
end $$;

-- Co widać na wrogu: czasy końca w zegarze serwera. Pusty obiekt = nic; gra poznaje po nim serwer z tą migracją.
create function foe_effects(f combat_foe, ms bigint) returns jsonb language sql immutable set search_path='pg_catalog','party_d02_private','pg_temp' as $$
  select case when f.death is not null then '{}'::jsonb else
    case when f.stun>ms then jsonb_build_object('held',f.stun) else '{}' end||case when f.daze>ms then jsonb_build_object('daze',f.daze,'mark',f.mark) else '{}' end
    ||case when f.root>ms then jsonb_build_object('root',f.root) else '{}' end||case when f.slow>ms then jsonb_build_object('slow',f.slow,'slowBy',f.slow_by) else '{}' end
    ||case when f.shock>ms then jsonb_build_object('shock',f.shock,'shockBy',f.shock_by) else '{}' end end
$$;

do $patch$
declare d04 regprocedure:='public.party_combat_d04(text,text,jsonb)'; body text; old text; replacement text; a int; z int; credit text;
begin
  -- Ruch i zamachy wrogów.
  body:=pg_get_functiondef('party_d02_private.combat_tick(party_d02_private.combat_site,bigint,timestamptz)'::regprocedure);
  for old, replacement in select * from (values
    ($o$reach float8; changed boolean := false;$o$, $n$reach float8; changed boolean := false; pace float8;$n$),
    ($o$    last_pos:=e.pos;
$o$, $n$    if e.stun>ms then continue; end if;
    pace:=case when e.root>ms then 0 when e.slow>ms then e.slow_by else 1 end;
    last_pos:=e.pos;
$n$),
    ($o$e.ready:=ms+round(1200*(tier->>'odpoczynek')::numeric);$o$, $n$e.ready:=ms+stretched(1200*(tier->>'odpoczynek')::numeric,0,e.shock-ms,e.shock_by);$n$),
    ($o$e.ready:=ms+700;$o$, $n$e.ready:=ms+stretched(700,0,e.shock-ms,e.shock_by);$n$),
    ($o$e.pos:=case when metres(e.pos,e.origin)<1$o$, $n$e.pos:=case when pace=0 then e.pos when metres(e.pos,e.origin)<1$n$),
    ($o$towards(e.pos,e.origin,dt*6)$o$, $n$towards(e.pos,e.origin,dt*6*pace)$n$),
    ($o$(role_def->>'tempo')::numeric;$o$, $n$(role_def->>'tempo')::numeric*pace;$n$),
    ($o$      e.pos:=cave_step(g.cave,e.pos,towards(e.pos,dest,$o$, $n$      if pace>0 then e.pos:=cave_step(g.cave,e.pos,towards(e.pos,dest,$n$),
    ($o$step_m) else step_m end));$o$, $n$step_m) else step_m end)); end if;$n$),
    ($o$then step_m else dt*6 end);$o$, $n$then step_m else dt*6*pace end);$n$)
  ) v(x, y) loop
    if array_length(string_to_array(body,old),1) is distinct from 2 then raise exception 'Nieoczekiwana treść: %', old; end if;
    body:=replace(body,old,replacement);
  end loop;
  execute body;

  body:=pg_get_functiondef(d04);
  for old, replacement in select * from (values
    ($o$'actionId','at','effect'] else$o$, $n$'actionId','at','effect','skill','cast','part','power'] else$n$),
    ($o$effect not in ('normal','heavy','burn','bleed','sweep') or$o$, $n$effect not in ('normal','heavy','burn','bleed','sweep','special')
    or (effect='special')<>(p_cmd ? 'skill' and p_cmd ? 'cast') or (effect<>'special' and p_cmd ?| array['skill','cast','part'])
    or (effect='special' and (coalesce(p_cmd->>'skill','') !~ '^[a-z_]{1,20}$' or coalesce(p_cmd->>'cast','') !~ uuid_rx
      or coalesce((p_cmd->'part')::text,'0') !~ '^[0-9]$'))
    or (p_cmd ? 'power' and (effect<>'normal' or coalesce((p_cmd->'power')::text,'') !~ '^(1|0[.][1-9][0-9]{0,5})$')) or$n$),
    ($o$'deathId',f.death,$o$, $n$'deathId',f.death,'fx',foe_effects(f,ms),$n$)
  ) v(x, y) loop
    if array_length(string_to_array(body,old),1) is distinct from 2 then raise exception 'Nieoczekiwana treść: %', old; end if;
    body:=replace(body,old,replacement);
  end loop;
  -- Całe liczenie ciosu przechodzi do combat_strike. Podział nagrody po śmierci wroga zostaje słowo w słowo.
  old:=E'    stamp_ms:=ms; act:=(p_cmd->>\'actionId\')::uuid;\n'; a:=strpos(body,old);
  replacement:=E'        if e.death is not null then\n'; z:=strpos(body,replacement);
  if a=0 or z<a then raise exception 'Nieoczekiwany party_combat_d04'; end if;
  credit:=substr(body,z);
  old:=E'          end if;\n        end if;\n      end if;\n    end if;\n  end if;\n\n  select * into g from combat_site where id=g.id;';
  if array_length(string_to_array(credit,old),1) is distinct from 2 then raise exception 'Nieoczekiwany koniec party_combat_d04'; end if;
  credit:=replace(credit,old,E'          end if;\n        end if;\n    end if;\n  end if;\n\n  select * into g from combat_site where id=g.id;');
  body:=left(body,a-1)||$n$    select x.* into struck from combat_strike(p_realm,actor,rid,g,pose_self,p_cmd,ms,t) x;
    err:=struck.err; ack:=struck.ack;
    if struck.landed then
        e:=struck.foe;
$n$||credit;
  old:='roll record;';
  if array_length(string_to_array(body,old),1) is distinct from 2 then raise exception 'Nieoczekiwana treść: %', old; end if;
  execute replace(body,old,'struck record;');
end $patch$;

revoke all on function hero_level(text),hero_training(jsonb,text),hand_ready(jsonb,text,int,boolean),hero_special(jsonb,text),
  combat_blow(jsonb,text,combat_foe,combat_skill,numeric),stretched(numeric,numeric,numeric,numeric),
  foe_struck(combat_foe,combat_kind,bigint,boolean,numeric,numeric,int,text,boolean,boolean,jsonb,jsonb),
  combat_strike(text,uuid,uuid,combat_site,jsonb,jsonb,bigint,timestamptz),foe_effects(combat_foe,bigint) from public,anon,authenticated;
commit;

-- Cofnięcie: przywrócić combat_roll, combat_tick i party_combat_d04 z kopii zrobionej przed uruchomieniem (pg_get_functiondef). Nowe kolumny, tabela i funkcje mogą zostać.
