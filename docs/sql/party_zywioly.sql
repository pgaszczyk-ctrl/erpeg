-- Dodatki od żywiołów w walce drużynowej (24.12.2026). PRZYGOTOWANE, NIEURUCHOMIONE.
-- Właściciel zgodził się 25.12.2026 („walki drużynowe jak najbardziej mają uwzględniać te same statystyki”). Baza jest wspólna dla TEST i PROD.
-- Obrażenia broni zostają fizyczne, a każdy żywioł dodaje własny rzut z własnym oporem (Przedmiot.dodatki w src/content/przedmioty.ts).
-- Uruchomić raz, po party_krytyki_153 i healing, razem z wydaniem gry na PROD, nie wcześniej (obecna gra liczy te bronie solo po staremu). Starsza gra działa dalej.
-- Bez migracji nowa gra też działa: w drużynie te cztery bronie liczą się wtedy po staremu.
-- Test na lokalnej bazie: scripts/tests/party-zywioly.mjs (sprawdza też zgodność wierszy z katalogiem gry).
begin;
set local search_path = party_d02_private, pg_catalog;
do $$
declare
  roll regprocedure := 'party_d02_private.combat_roll(jsonb,text,party_d02_private.combat_foe)'::regprocedure;
  body text := pg_get_functiondef(roll);
  old text; replacement text;
begin
  if exists (select 1 from pg_attribute where attrelid = 'party_d02_private.combat_weapon'::regclass and attname = 'extra' and not attisdropped)
    then raise exception 'party_zywioly already applied'; end if;
  alter table party_d02_private.combat_weapon add column extra jsonb not null default '{}';

  for old, replacement in select * from (values
    ($o$second_allowed boolean; raw_points text;$o$,
     $n$second_allowed boolean; raw_points text; bonus record;$n$),
    ($o$    damage:=damage+part*($o$,
     $n$    -- Added elements: flat, never raised by level or skill, each against its own resistance.
    if skill_lv>=w.power then
      for bonus in select key as id,(value->>0)::int as lo,(value->>1)::int as hi from jsonb_each(w.extra) loop
        mult:=case when e.resistance=bonus.id then 0.05 else coalesce((resistance_map->>bonus.id)::numeric,1) end;
        if mult<=0 and e.wave=1 then mult:=.5; end if;
        part:=part+(bonus.lo+floor(random()*(bonus.hi-bonus.lo+1)))::numeric*mult;
      end loop;
    end if;
    damage:=damage+part*($n$)
  ) v(a, b) loop
    if array_length(string_to_array(body, old), 1) <> 2 then raise exception 'Unexpected combat_roll: %', old; end if;
    body := replace(body, old, replacement);
  end loop;
  execute body;

  update party_d02_private.combat_weapon w set element = 'fizyczny', extra = v.extra::jsonb
  from (values
    -- BEGIN dodatki
    ('mlot_burzowy','{"piorun":[1,12]}'),
    ('swietlisty','{"swiatlo":[4,6]}'),
    ('excalibur','{"swiatlo":[6,10]}'),
    ('gromowladny','{"piorun":[1,9]}')
    -- END dodatki
  ) v(weapon, extra) where w.weapon = v.weapon;
  if (select count(*) from party_d02_private.combat_weapon where extra <> '{}') <> 4 then raise exception 'Missing weapons'; end if;
end $$;
commit;

-- Cofnięcie (w razie potrzeby):
--   update party_d02_private.combat_weapon set extra='{}', element=case when weapon in ('mlot_burzowy','gromowladny') then 'piorun' else 'swiatlo' end
--     where weapon in ('mlot_burzowy','swietlisty','excalibur','gromowladny');
-- Kolumna i pętla mogą zostać: przy pustym `extra` nic nie dodają.
