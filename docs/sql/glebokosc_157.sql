-- Im głębiej, tym więcej EXP; słabsze najdroższe bronie; trening zależny od poziomu postaci (właściciel, 25.12.2026).
-- NIE wykonany na wspólnej bazie. Uruchomić PRZED publikacją gry: nowa gra na starej bazie miałaby odrzucane zapisy.
-- Starsza gra na nowej bazie zapisuje dalej: wpisy dziennika bez pola `bal` liczymy po staremu.
--  1. exp1129.baza_walki z numerem balansu: EXP na piętrach ×1 / 1,75 / 2,75 / 4 / 5,25 / 6,5, a na falach III–V ×2 / 3 / 5
--     (te same liczby co BALANS_PIETER i NAGRODA_FALI w src/content/lochy.ts).
--  2. Walki drużynowe: zakresy broni i trening jak w src/content/bron.ts, życie i ciosy fal IV–V jak w
--     src/balans/grupy/dane.ts. Dotyczy wszystkich wersji gry naraz.
-- Podmienia dokładne fragmenty; inna wersja albo drugie uruchomienie = błąd i brak zmian.
-- Test: scripts/tests/glebokosc-sql.mjs. Wycofanie: glebokosc_157_cofnij.sql.
begin;
create function exp1129.baza_walki(katalog jsonb, panel jsonb, kind text, p integer, bal integer) returns bigint
language plpgsql immutable set search_path='pg_catalog' as $$
declare b bigint:=exp1129.baza_walki(katalog,panel,kind,1);
begin
  if bal=1 then return exp1129.baza_walki(katalog,panel,kind,p); end if;
  if (bal=2 and p between 1 and 100) is not true then raise exception 'Nieznana wersja nagród lub piętro'; end if;
  if b=0 or p=1 then return b; end if;
  return greatest(5,exp1129.zaokr_walki(b*(array[1,1.75,2.75,4,5.25,6.5]::float8[])[least(p,6)]/5)*5);
end $$;

-- Fala wspólnego podziemia: tylko z potwierdzenia drużyny dla tego właśnie wpisu.
create function party_d02_private.nagroda157(wave int, gen text, pos bigint, enemy text) returns int
language plpgsql stable set search_path='' as $$
declare ident uuid:=nullif(current_setting('exp.rift_player',true),'')::uuid;
begin
  if wave is null then return 1; end if;
  if wave not between 3 and 5 or not exists(select from party_d02_private.combat_receipt r
      join party_d02_private.combat_credit c on c.realm=r.realm and c.death_id=r.death_id and c.player=r.player
      where r.player=ident and r.generation=gen and r.journal='extra' and r.seq=pos and r.kind=enemy
        and split_part(c.enemy_key,'|',2)=wave::text) then raise exception 'Brak potwierdzenia fali'; end if;
  return (array[2,3,5])[wave-2];
end $$;
revoke all on function exp1129.baza_walki(jsonb,jsonb,text,integer,integer),party_d02_private.nagroda157(int,text,bigint,text)
  from public,anon,authenticated;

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
  ) t(nr,f,stare,nowe) order by nr loop
    d:=pg_get_functiondef(z.f::regprocedure);
    if length(d)-length(replace(d,z.stare,''))<>length(z.stare) then
      raise exception 'Inna wersja funkcji %, fragment %',z.f,z.nr; end if;
    execute replace(d,z.stare,z.nowe);
  end loop;
end $zmiana$;
update party_d02_private.combat_weapon w set lo=v.lo,hi=v.hi from (values
    ('buzdygan',11,13),
    ('excalibur',18,19),
    ('gromowladny',13,15),
    ('karabela_damascenska',17,18),
    ('karabin_trybunal',17,19),
    ('kostur_jutrzenki',11,14),
    ('kusza',13,15),
    ('miecz_dwureczny',13,16),
    ('mlot_burzowy',15,19),
    ('mlot_dwureczny',15,19),
    ('mlot_kowalski',13,14),
    ('pistolet_parowy',15,17),
    ('rycerski',14,16),
    ('swietlisty',13,14),
    ('szklany_miecz',17,19),
    ('topor_drwalski',11,13),
    ('topor_dwureczny',14,18)) v(weapon,lo,hi) where w.weapon=v.weapon;
update party_d02_private.combat_rule set data=data||jsonb_build_object(
    '4',data->'4'||'{"hp":100,"cios":1.7}','5',data->'5'||'{"hp":150,"cios":1.95}') where name='RANGI';
update party_d02_private.combat_rule set data=jsonb_set(data,'{glut,warta,hp}',data#>'{glut,warta,hp}'||'{"4":127,"5":160}') where name='RODZINY' and data#>'{glut,warta,hp}' is not null;
commit;
