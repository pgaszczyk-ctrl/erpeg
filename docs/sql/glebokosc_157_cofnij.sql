-- Wycofanie glebokosc_157.sql. UWAGA: gra z nowym balansem (pole `bal`) przestanie się wtedy zapisywać, więc najpierw starsza gra.
begin;
do $zmiana$
declare z record; d text;
  nowy boolean:=to_regclass('party_d02_private.combat_skill') is not null;
  cios text:=case when nowy then 'party_d02_private.combat_blow(jsonb,text,party_d02_private.combat_foe,party_d02_private.combat_skill,numeric)'
    else 'party_d02_private.combat_roll(jsonb,text,party_d02_private.combat_foe)' end;
begin
  for z in select * from (values
    (1,'exp1129.rozlicz_cel(jsonb,jsonb,jsonb,text,bigint,bigint,jsonb,jsonb)',
     $a$baza:=exp1129.baza_walki(katalog,panel,kind,p);$a$,
     $b$baza:=exp1129.baza_walki(katalog,panel,kind,p,coalesce((a->>'bal')::int,1))
        *case when coalesce((a->>'bal')::int,1)>1 then (array[1,1,2,3,5])[f] else 1 end;$b$),
    (2,'exp1129.sprawdz_walke(jsonb,jsonb,bigint,bigint,bigint,integer,bigint)',
     $a$kwota:=exp1129.zaokr_walki(exp1129.baza_walki(katalog,panel,kind,p)*mnoz);$a$,
     $b$kwota:=exp1129.zaokr_walki(exp1129.baza_walki(katalog,panel,kind,p,coalesce((wpis.zd->>'bal')::int,1))*mnoz)
              *party_d02_private.nagroda157((wpis.zd->>'fala')::int,gen,nx,kind);$b$),
    (4,cios,
     $a$  damage:=0;$a$,
     $b$  damage:=0; nauka:=least(1,l/10.0);$b$),
    (3,cios,
     case when nowy then 'main_broken boolean;' else 'second_allowed boolean; raw_points text;' end,
     case when nowy then 'main_broken boolean;' else 'second_allowed boolean; raw_points text;' end||' nauka numeric;'),
    (5,cios,
     $a$when 'miecz' then 330-10*skill_lv
        when 'luk' then greatest(400,670-20*skill_lv) else greatest(300,790-40*skill_lv) end)$a$,
     $b$when 'miecz' then 320-nauka*10*(skill_lv-1)
        when 'luk' then 650-nauka*(650-greatest(400,670-20*skill_lv)) else 750-nauka*(750-greatest(300,790-40*skill_lv)) end)$b$),
    (6,cios,
     $a$+.06*least(4,skill_lv-1)+.02*greatest(0,skill_lv-5))$a$,
     $b$+nauka*(.06*least(4,skill_lv-1)+.02*greatest(0,skill_lv-5)))$b$),
    (7,cios,
     case when nowy then 'part:=part+gear.focus*1.5*factor;' else 'when ''ksiega'' then 9 when ''ksiega_grimuar'' then 12' end,
     case when nowy then 'part:=part+(least(4.5,gear.focus*1.5)+greatest(0,gear.focus*1.5-4.5)*.45)*factor;'
       else 'when ''ksiega'' then 6.525 when ''ksiega_grimuar'' then 7.875' end)
  ) t(nr,f,nowe,stare) order by nr desc loop
    d:=pg_get_functiondef(z.f::regprocedure);
    if length(d)-length(replace(d,z.stare,''))<>length(z.stare) then
      raise exception 'Inna wersja funkcji %, fragment %',z.f,z.nr; end if;
    execute replace(d,z.stare,z.nowe);
  end loop;
end $zmiana$;
update party_d02_private.combat_weapon w set lo=v.lo,hi=v.hi from (values
    ('buzdygan',12,14),
    ('excalibur',26,27),
    ('gromowladny',15,17),
    ('karabela_damascenska',23,24),
    ('karabin_trybunal',24,26),
    ('kostur_jutrzenki',12,15),
    ('kusza',15,17),
    ('miecz_dwureczny',17,20),
    ('mlot_burzowy',21,25),
    ('mlot_dwureczny',21,25),
    ('mlot_kowalski',14,15),
    ('pistolet_parowy',21,23),
    ('rycerski',18,20),
    ('swietlisty',14,15),
    ('szklany_miecz',24,26),
    ('topor_drwalski',12,14),
    ('topor_dwureczny',18,22)) v(weapon,lo,hi) where w.weapon=v.weapon;
update party_d02_private.combat_rule set data=data||jsonb_build_object(
    '4',data->'4'||'{"hp":91,"cios":1.5}','5',data->'5'||'{"hp":140,"cios":1.53}') where name='RANGI';
update party_d02_private.combat_rule set data=jsonb_set(data,'{glut,warta,hp}',data#>'{glut,warta,hp}'||'{"4":116,"5":150}') where name='RODZINY' and data#>'{glut,warta,hp}' is not null;
drop function party_d02_private.nagroda157(int,text,bigint,text);
drop function exp1129.baza_walki(jsonb,jsonb,text,integer,integer);
commit;
