-- Wrogowie w drużynie walczą jak solo: szarża, doskok, kopanie, zasadzka, strzały do uniknięcia, pancerz, szał, sieci, wezwania, podział,
-- ściany budynków na ulicy i płomienie widoczne dla wszystkich. PRZYGOTOWANE, NIE URUCHOMIONE.
-- Czwarta w kolejności: party_zywioly.sql, party_jak_solo.sql, party_ataki.sql, party_wrogowie.sql, potem od razu publikacja gry.
-- Serwer wybiera atak, chwilę i kierunek (`act`). Gra każdego gracza pokazuje go kodem gry solo i sama sprawdza, czy trafił w jego bohatera.
-- Starsza gra dostaje dalej `strike` w chwili ciosu. Zmieniane funkcje porównuje z oczekiwanymi co do znaku: inna wersja = błąd i brak zmian.
begin;
set local search_path = party_d02_private, pg_catalog;
do $check$
declare f text; oczekiwane text; got text;
begin
  for f, oczekiwane in select * from (values
    ('party_d02_private.combat_tick(party_d02_private.combat_site,bigint,timestamptz)','eee88384d23df8ac61087620e1f6c63c'),
    ('party_d02_private.combat_strike(text,uuid,uuid,party_d02_private.combat_site,jsonb,jsonb,bigint,timestamptz)','1f791c6b86b38305b2c9720c7df8feeb'),
    ('party_d02_private.foe_effects(party_d02_private.combat_foe,bigint)','d3303aa5e6bc5146c65476b397b1ba92'),
    ('party_d02_private.cave_free(jsonb,jsonb,double precision)','fc09a79ae0219f978631e168242d2f2c'),
    ('party_d02_private.cave_line(jsonb,jsonb,jsonb)','3813e1a8ada37a03f520410b91806139'),
    ('party_d02_private.cave_step(jsonb,jsonb,jsonb)','094997abbbcbe4cf934c2dfb731b57ca'),
    ('party_d02_private.form_spawn()','783f320ff388147afa3800624757dfca'),
    ('public.party_combat_d04(text,text,jsonb)','ed998b33d0ab2db52bd3d21ff7c1a5ac')
  ) v(x,y) loop
    select md5(prosrc) into got from pg_proc where oid=f::regprocedure;
    if got is distinct from oczekiwane then raise exception 'Inna wersja: % (%). Przenieś tamte zmiany, nie wyłączaj kontroli.', f, got; end if;
  end loop;
end $check$;

-- act: co wróg teraz robi (seq, a = atak, at i hit = początek i cios w ms, lat/lon skąd, aLat/aLon w co, tLat/tLon dokąd biegnie, pow = siła, cut = przerwany).
-- cool: kiedy który atak jest znów gotowy; shell/shell_at: pancerz do kiedy i w którą stronę (kąt jak w grze: wschód 0, południe +); open: odsłonięty;
-- burn: płonie; struck: ostatni raz trafiony; seen: od kiedy walczy; dive/dive_to: kopanie; via: obejście ściany.
alter table combat_foe add column act jsonb, add column act_seq bigint not null default 0, add column cool jsonb not null default '{}', add column shell bigint not null default 0,
  add column shell_at float8, add column open bigint not null default 0, add column burn bigint not null default 0, add column struck bigint not null default 0,
  add column seen bigint not null default 0, add column calls int not null default 0, add column splits int not null default 0, add column born int not null default 0,
  add column orbit int not null default 1, add column under boolean not null default false, add column dive bigint, add column dive_to jsonb, add column via jsonb;
alter table combat_site add column walls jsonb;
-- Atak obszarowy może zranić kilku: leczenie rozlicza ranę każdego osobno.
alter table aid_strike drop constraint aid_strike_pkey, add primary key(life,seq,seat);

-- Jak walczy który wróg w której roli (src/party/profil.ts planSerwera).
create table combat_mind(kind text references combat_kind(kind), role text, plan jsonb not null, primary key(kind,role));
alter table combat_mind enable row level security;
revoke all on combat_mind from public,anon,authenticated;
insert into combat_mind(kind,role,plan) values
-- BEGIN umysly
    ('glut','bazowa','{"sight":40,"lose":70,"speed":10,"rest":1100,"want":15,"moves":[{"a":"rzut","t":"d","lo":4.8,"hi":24,"wind":850,"line":true,"track":true,"dmg":1,"reach":24}]}'),
    ('wielki_glut','bazowa','{"sight":40,"lose":70,"speed":10,"rest":1100,"want":4.8,"moves":[{"a":"doskok","t":"w","hi":6,"wind":750,"track":true,"len":9.6,"ms":320,"w":0.9,"dmg":2}],"wait":7.5}'),
    ('bandyta','bazowa','{"sight":40,"lose":70,"speed":10,"rest":1100,"want":4.8,"moves":[{"a":"doskok","t":"w","hi":6,"wind":750,"track":true,"len":9.6,"ms":320,"w":0.9,"dmg":1}],"wait":7.5}'),
    ('driada','bazowa','{"sight":40,"lose":70,"speed":10,"rest":1100,"want":4.8,"moves":[{"a":"doskok","t":"w","hi":6,"wind":750,"track":true,"len":9.6,"ms":320,"w":0.9,"dmg":1}],"wait":7.5}'),
    ('zombie','bazowa','{"sight":40,"lose":70,"speed":10,"rest":1100,"want":4.8,"moves":[{"a":"doskok","t":"w","hi":6,"wind":750,"track":true,"len":9.6,"ms":320,"w":0.9,"dmg":1}],"wait":7.5}'),
    ('szkielet','bazowa','{"sight":40,"lose":70,"speed":10,"rest":1100,"want":4.8,"moves":[{"a":"doskok","t":"w","hi":6,"wind":750,"track":true,"len":9.6,"ms":320,"w":0.9,"dmg":1}],"wait":7.5}'),
    ('wojownik','bazowa','{"sight":40,"lose":70,"speed":10,"rest":1100,"want":4.8,"moves":[{"a":"doskok","t":"w","hi":6,"wind":750,"track":true,"len":9.6,"ms":320,"w":0.9,"dmg":1}],"wait":7.5}'),
    ('herszt','bazowa','{"sight":40,"lose":70,"speed":10,"rest":1100,"want":4.8,"moves":[{"a":"doskok","t":"w","hi":6,"wind":750,"track":true,"len":9.6,"ms":320,"w":0.9,"dmg":2}],"wait":7.5}'),
    ('koziol','bazowa','{"sight":55,"lose":100,"speed":8,"rest":1100,"want":3.85,"moves":[{"a":"rogi","t":"w","hi":5.5,"wind":1000,"track":true,"dmg":6,"reach":5.5,"p":0.5},{"a":"tupniecie","t":"w","hi":5.6000000000000005,"wind":1400,"dmg":4,"reach":7},{"a":"taran","t":"w","hi":26,"wind":1200,"track":true,"len":30,"ms":750,"w":1.6,"dmg":6,"cool":5000}],"boss":true}'),
    ('wielki_herszt','bazowa','{"sight":40,"lose":70,"speed":10,"rest":1100,"want":4.8,"moves":[{"a":"doskok","t":"w","hi":6,"wind":750,"track":true,"len":9.6,"ms":320,"w":0.9,"dmg":2}],"wait":7.5}'),
    ('blob','bazowa','{"sight":40,"lose":70,"speed":10,"rest":1100,"want":4.8,"moves":[{"a":"doskok","t":"w","hi":6,"wind":750,"track":true,"len":9.6,"ms":320,"w":0.9,"dmg":1}],"wait":7.5}'),
    ('wodnik','bazowa','{"sight":40,"lose":70,"speed":10,"rest":1100,"want":4.8,"moves":[{"a":"doskok","t":"w","hi":6,"wind":750,"track":true,"len":9.6,"ms":320,"w":0.9,"dmg":1}],"wait":7.5}'),
    ('smok','bazowa','{"sight":40,"lose":70,"speed":10,"rest":1100,"want":4.8,"moves":[{"a":"doskok","t":"w","hi":6,"wind":750,"track":true,"len":9.6,"ms":320,"w":0.9,"dmg":2}],"wait":7.5}'),
    ('wilk','bazowa','{"sight":44,"lose":75,"speed":11,"rest":1000,"want":5.6,"moves":[{"a":"doskok","t":"w","hi":7,"wind":650,"track":true,"len":10.88,"ms":320,"w":0.9,"dmg":2}],"wait":8.75}'),
    ('elzet','bazowa','{"sight":40,"lose":70,"speed":10,"rest":1100,"want":4.8,"moves":[{"a":"doskok","t":"w","hi":6,"wind":750,"track":true,"len":9.6,"ms":320,"w":0.9,"dmg":1}],"wait":7.5}'),
    ('duch','bazowa','{"sight":40,"lose":70,"speed":10,"rest":1100,"want":4.8,"moves":[{"a":"doskok","t":"w","hi":6,"wind":750,"track":true,"len":9.6,"ms":320,"w":0.9,"dmg":1}],"wait":7.5}'),
    ('upior','bazowa','{"sight":55,"lose":100,"speed":8,"rest":1100,"want":3.85,"moves":[{"a":"rogi","t":"w","hi":5.5,"wind":1000,"track":true,"dmg":6,"reach":5.5,"p":0.5},{"a":"tupniecie","t":"w","hi":5.6000000000000005,"wind":1400,"dmg":4,"reach":7},{"a":"taran","t":"w","hi":26,"wind":1200,"track":true,"len":30,"ms":750,"w":1.6,"dmg":6,"cool":5000}],"boss":true}'),
    ('szczur','bazowa','{"sight":40,"lose":70,"speed":12,"rest":900,"want":3.2,"moves":[{"a":"doskok","t":"w","hi":4,"wind":550,"track":true,"len":6.6,"ms":220,"w":0.8,"dmg":1}],"swarm":true,"wait":5}'),
    ('szczurzy_krol','bazowa','{"sight":50,"lose":90,"speed":8,"rest":1200,"want":2.8,"moves":[{"a":"ugryz","t":"w","hi":3.5,"wind":800,"track":true,"dmg":3,"reach":3.5},{"a":"szarza","t":"w","hi":18,"wind":1100,"track":true,"len":20,"ms":625,"w":1.6,"dmg":4,"lo":5,"cool":4500,"line":true,"miss":1600}],"charge":9,"split":{"at":[0.66,0.33],"kind":"szczur"}}'),
    ('kopacz','bazowa','{"sight":45,"lose":80,"speed":7,"rest":1200,"want":2.8,"moves":[{"a":"klin","t":"w","hi":3.5,"wind":750,"track":true,"dmg":1,"reach":3.5},{"a":"kopanie","t":"w","lo":5,"hi":999,"wind":450,"cool":4000,"track":true}],"dive":{"speed":11,"ms":2600,"up":{"a":"wynurz","t":"w","hi":0,"wind":950,"dmg":1.5,"reach":2.4}}}'),
    ('stary_kopacz','bazowa','{"sight":50,"lose":90,"speed":6.5,"rest":1300,"want":3.36,"moves":[{"a":"klin","t":"w","hi":4.2,"wind":800,"track":true,"dmg":2,"reach":4.2},{"a":"kopanie","t":"w","lo":5,"hi":999,"wind":500,"cool":4200,"track":true}],"dive":{"speed":10,"ms":2800,"home":true,"up":{"a":"wynurz","t":"w","hi":0,"wind":1050,"dmg":2.5,"reach":3.2}},"mimic":{"near":3,"up":{"a":"budzenie","t":"w","hi":0,"wind":400,"dmg":3,"reach":4}}}'),
    ('pajak','bazowa','{"sight":40,"lose":75,"speed":11,"rest":1100,"want":6.4,"moves":[{"a":"siec","t":"d","lo":5,"hi":14,"wind":1000,"cool":7000,"line":true,"track":true},{"a":"doskok","t":"w","hi":8,"wind":700,"track":true,"len":10.2,"ms":300,"w":0.9,"dmg":2,"flank":3}],"flank":7}'),
    ('kominiarz','bazowa','{"sight":42,"lose":75,"speed":9,"rest":1200,"want":13.5,"moves":[{"a":"zaslona","t":"d","lo":4,"hi":18,"wind":1100,"cool":8000,"track":true,"line":true},{"a":"rzut","t":"d","lo":4.2,"hi":22,"wind":900,"line":true,"track":true,"dmg":1,"reach":22}]}'),
    ('rdzawiec','bazowa','{"sight":36,"lose":65,"speed":11,"rest":950,"want":3.2,"moves":[{"a":"doskok","t":"w","hi":4,"wind":600,"track":true,"len":6.44,"ms":230,"w":0.8,"dmg":1}],"swarm":true,"wait":5}'),
    ('zebatkowy_zuk','bazowa','{"sight":40,"lose":70,"speed":6,"rest":1700,"want":3.38,"moves":[{"a":"pancerz","hi":7,"wind":500,"cool":7000,"shell":2500},{"a":"zamach","t":"w","hi":4.5,"wind":1150,"track":true,"dmg":3,"reach":4.5,"open":1500}]}'),
    ('nakrecany_taran','bazowa','{"sight":48,"lose":85,"speed":6.5,"rest":1800,"want":4.5,"moves":[{"a":"pancerz","hi":8,"wind":550,"cool":6500,"shell":2800},{"a":"zamach","t":"w","hi":6,"wind":1250,"track":true,"dmg":5,"reach":6,"open":1700}],"rage":{"at":0.3,"speed":1.3,"rest":0.7}}'),
    ('gacek','bazowa','{"sight":40,"lose":70,"speed":13,"rest":900,"want":4,"moves":[{"a":"zaslona","t":"d","lo":0,"hi":6,"wind":900,"cool":9000,"track":true,"line":true},{"a":"doskok","t":"w","hi":5,"wind":550,"track":true,"len":7.2,"ms":240,"w":0.8,"dmg":1}],"swarm":true,"wait":6.25}'),
    ('dachowiec','bazowa','{"sight":38,"lose":70,"speed":13,"rest":1000,"want":5.6,"moves":[{"a":"doskok","t":"w","hi":7,"wind":600,"track":true,"len":9.36,"ms":260,"w":0.9,"dmg":1,"flank":3}],"flank":6}'),
    ('rurowy_golem','bazowa','{"sight":44,"lose":80,"speed":5,"rest":2000,"want":4.88,"moves":[{"a":"zaslona","t":"w","lo":0,"hi":9,"wind":1300,"cool":7500,"track":true},{"a":"zamach","t":"w","hi":6.5,"wind":1350,"track":true,"dmg":6,"reach":6.5,"open":1800}]}'),
    ('skrzyniak','bazowa','{"sight":30,"lose":60,"speed":8,"rest":1100,"want":4,"moves":[{"a":"doskok","t":"w","hi":5,"wind":650,"track":true,"len":7.8,"ms":260,"w":1,"dmg":3,"flank":3}],"flank":5,"mimic":{"near":3,"up":{"a":"budzenie","t":"w","hi":0,"wind":400,"dmg":5,"reach":4}}}'),
    ('starsza_driada','bazowa','{"sight":46,"lose":80,"speed":8,"rest":1300,"want":11.5,"moves":[{"a":"wezwanie","hi":30,"wind":1300,"cool":12000,"kind":"driada","n":2,"uses":2},{"a":"siec","t":"d","lo":5,"hi":14,"wind":1100,"cool":8000,"line":true,"track":true},{"a":"rzut","t":"d","lo":3.5999999999999996,"hi":20,"wind":900,"line":true,"track":true,"dmg":2,"reach":20}]}'),
    ('debowiec','bazowa','{"sight":42,"lose":75,"speed":5.5,"rest":1800,"want":4.13,"moves":[{"a":"zamach","t":"w","hi":5.5,"wind":1300,"track":true,"dmg":4,"reach":5.5,"open":1700}]}'),
    ('stary_debowiec','bazowa','{"sight":50,"lose":90,"speed":5,"rest":1900,"want":5.25,"moves":[{"a":"zamach","t":"w","hi":7,"wind":1400,"track":true,"dmg":6,"reach":7,"open":1800}],"rage":{"at":0.3,"speed":1.3,"rest":0.7}}'),
    ('niedzwiedz','bazowa','{"sight":44,"lose":70,"speed":9,"rest":1500,"want":3.75,"moves":[{"a":"zamach","t":"w","hi":5,"wind":1100,"track":true,"dmg":5,"reach":5,"open":1600}]}'),
    ('stary_niedzwiedz','bazowa','{"sight":50,"lose":80,"speed":9,"rest":1600,"want":4.5,"moves":[{"a":"zamach","t":"w","hi":6,"wind":1200,"track":true,"dmg":7,"reach":6,"open":1700}],"rage":{"at":0.3,"speed":1.3,"rest":0.7}}'),
    ('bagniak','bazowa','{"sight":42,"lose":75,"speed":7,"rest":1400,"want":2.8,"moves":[{"a":"klin","t":"w","hi":3.5,"wind":750,"track":true,"dmg":2,"reach":3.5},{"a":"kopanie","t":"w","lo":5,"hi":999,"wind":400,"cool":4200,"track":true}],"dive":{"speed":11,"ms":2400,"up":{"a":"wynurz","t":"w","hi":0,"wind":1000,"dmg":3,"reach":2.6}}}'),
    ('szeroki_bagniak','bazowa','{"sight":50,"lose":85,"speed":6.5,"rest":1500,"want":3.36,"moves":[{"a":"wezwanie","hi":30,"wind":1200,"cool":11000,"kind":"bagniak","n":2,"uses":2},{"a":"klin","t":"w","hi":4.2,"wind":800,"track":true,"dmg":4,"reach":4.2},{"a":"kopanie","t":"w","lo":5,"hi":999,"wind":450,"cool":4500,"track":true}],"dive":{"speed":10,"ms":2600,"up":{"a":"wynurz","t":"w","hi":0,"wind":1100,"dmg":5,"reach":3.6}}}'),
    ('pniak','bazowa','{"sight":36,"lose":65,"speed":9,"rest":1000,"want":3.2,"moves":[{"a":"doskok","t":"w","hi":4,"wind":600,"track":true,"len":6.24,"ms":240,"w":0.8,"dmg":1}],"wait":5}'),
    ('dzik','bazowa','{"sight":44,"lose":75,"speed":8,"rest":1200,"want":2.4,"moves":[{"a":"ugryz","t":"w","hi":3,"wind":750,"track":true,"dmg":2,"reach":3},{"a":"szarza","t":"w","hi":18,"wind":1000,"track":true,"len":18,"ms":600,"w":1.5,"dmg":3,"lo":5,"cool":4000,"line":true,"miss":1500}],"charge":9}'),
    ('gekon_cierniowy','bazowa','{"sight":38,"lose":70,"speed":12,"rest":1000,"want":6.4,"moves":[{"a":"doskok","t":"w","hi":8,"wind":600,"track":true,"len":8.84,"ms":260,"w":0.85,"dmg":2,"flank":3}],"flank":5}'),
    ('jezozwierz','bazowa','{"sight":42,"lose":75,"speed":7,"rest":1500,"want":2.4,"moves":[{"a":"pancerz","hi":6,"wind":500,"cool":8000,"shell":2000},{"a":"ugryz","t":"w","hi":3,"wind":800,"track":true,"dmg":2,"reach":3},{"a":"szarza","t":"w","hi":16,"wind":1150,"track":true,"len":16,"ms":571,"w":1.6,"dmg":3,"lo":5,"cool":4500,"line":true,"miss":1900}],"charge":9}'),
    ('kamiennik','bazowa','{"sight":36,"lose":65,"speed":4.5,"rest":2000,"want":3,"moves":[{"a":"zamach","t":"w","hi":4,"wind":1300,"track":true,"dmg":6,"reach":4,"open":1900}],"mimic":{"near":3.5,"up":{"a":"budzenie","t":"w","hi":0,"wind":500,"dmg":5,"reach":4.5}}}'),
    ('kozica','bazowa','{"sight":46,"lose":80,"speed":10,"rest":1300,"want":2.4,"moves":[{"a":"ugryz","t":"w","hi":3,"wind":700,"track":true,"dmg":2,"reach":3},{"a":"szarza","t":"w","hi":14,"wind":900,"track":true,"len":12,"ms":353,"w":1.3,"dmg":3,"lo":4,"cool":4000,"line":true,"miss":1300}],"charge":8}'),
    ('szpon_stepowy','bazowa','{"sight":48,"lose":85,"speed":15,"rest":1100,"want":8.8,"moves":[{"a":"doskok","t":"w","hi":11,"wind":700,"track":true,"len":12.16,"ms":320,"w":1,"dmg":3,"flank":3}],"flank":8}'),
    ('sep','bazowa','{"sight":50,"lose":90,"speed":12,"rest":2200,"want":7.2,"moves":[{"a":"doskok","t":"w","hi":9,"wind":900,"track":true,"len":12.96,"ms":360,"w":1,"dmg":3}],"wait":11.25}'),
    ('sniezny_wilk','bazowa','{"sight":46,"lose":80,"speed":11,"rest":1000,"want":5.6,"moves":[{"a":"doskok","t":"w","hi":7,"wind":650,"track":true,"len":10.88,"ms":320,"w":0.9,"dmg":2}],"wait":8.75}'),
    ('waz_pnaczowy','bazowa','{"sight":40,"lose":72,"speed":9,"rest":1300,"want":2,"moves":[{"a":"ugryz","t":"w","hi":2.5,"wind":650,"track":true,"dmg":2,"reach":2.5},{"a":"szarza","t":"w","hi":9,"wind":950,"track":true,"len":9,"ms":300,"w":0.9,"dmg":3,"lo":3,"cool":3600,"line":true,"miss":1500}],"charge":7}'),
    ('malpolud','bazowa','{"sight":40,"lose":72,"speed":10,"rest":1200,"want":4.8,"moves":[{"a":"klin","t":"w","hi":2.6,"wind":750,"track":true,"dmg":3,"reach":2.6},{"a":"doskok","t":"w","hi":6,"wind":750,"track":true,"len":8.7,"ms":290,"w":1,"dmg":3}],"wait":7.5}'),
    ('malpolud_miotacz','bazowa','{"sight":42,"lose":74,"speed":9,"rest":1500,"want":10.5,"moves":[{"a":"rzut","t":"d","lo":3,"hi":15,"wind":1050,"line":true,"track":true,"dmg":2,"reach":15}]}'),
    ('stary_malpolud','bazowa','{"sight":46,"lose":84,"speed":8,"rest":1600,"want":4.5,"moves":[{"a":"wezwanie","hi":18,"wind":1400,"cool":16000,"kind":"malpolud","n":2,"uses":1},{"a":"zamach","t":"w","hi":6,"wind":1250,"track":true,"dmg":6,"reach":6,"open":1700}],"rage":{"at":0.3,"speed":1.3,"rest":0.7}}'),
    ('chupacabra','bazowa','{"sight":44,"lose":80,"speed":14,"rest":1100,"want":7.2,"moves":[{"a":"doskok","t":"w","hi":9,"wind":750,"track":true,"len":11.16,"ms":310,"w":1,"dmg":3,"flank":3}],"flank":6}'),
    ('stara_chupacabra','bazowa','{"sight":50,"lose":90,"speed":13,"rest":1200,"want":8,"moves":[{"a":"wezwanie","hi":16,"wind":1200,"cool":16000,"kind":"chupacabra","n":2,"uses":1},{"a":"doskok","t":"w","hi":10,"wind":850,"track":true,"len":12.54,"ms":330,"w":1.2,"dmg":5,"flank":3}],"flank":7,"rage":{"at":0.35,"speed":1.3,"rest":0.65}}'),
    ('trzcinowy_lowca','bazowa','{"sight":40,"lose":70,"speed":7,"rest":1700,"want":4,"moves":[{"a":"klin","t":"w","hi":5,"wind":950,"track":true,"dmg":5,"reach":5},{"a":"kopanie","t":"w","lo":6,"hi":999,"wind":500,"cool":5200,"track":true}],"dive":{"speed":9,"ms":2800,"up":{"a":"wynurz","t":"w","hi":0,"wind":1150,"dmg":4,"reach":3}}}'),
    ('krab_brzegowy','bazowa','{"sight":36,"lose":65,"speed":9,"rest":1200,"want":3.2,"moves":[{"a":"pancerz","hi":6,"wind":450,"cool":7000,"shell":2200},{"a":"doskok","t":"w","hi":4,"wind":800,"track":true,"len":5.28,"ms":240,"w":0.9,"dmg":3}],"wait":5}'),
    ('szronowy_upior','bazowa','{"sight":40,"lose":70,"speed":5,"rest":1800,"want":4.5,"moves":[{"a":"zamach","t":"w","hi":6,"wind":1500,"track":true,"dmg":4,"reach":6,"open":1500}]}'),
    ('krasnolud_wartownik','bazowa','{"sight":30,"lose":60,"speed":9,"rest":1300,"want":4,"moves":[{"a":"pancerz","hi":6,"wind":500,"cool":7500,"shell":2200},{"a":"doskok","t":"w","hi":5,"wind":800,"track":true,"len":7.8,"ms":300,"w":1,"dmg":3}],"wait":6.25}'),
    ('krasnolud_kusznik','bazowa','{"sight":40,"lose":70,"speed":8,"rest":1600,"want":10.5,"moves":[{"a":"rzut","t":"d","lo":3,"hi":15,"wind":1200,"line":true,"track":true,"dmg":3,"reach":15}]}'),
    ('krasnolud_majster','bazowa','{"sight":34,"lose":70,"speed":7,"rest":1700,"want":4.13,"moves":[{"a":"zamach","t":"w","hi":5.5,"wind":1300,"track":true,"dmg":5,"reach":5.5,"open":1700}]}'),
    ('krasnolud_wodz','bazowa','{"sight":36,"lose":70,"speed":7,"rest":1600,"want":4.5,"moves":[{"a":"wezwanie","hi":18,"wind":1400,"cool":16000,"kind":"krasnolud_wartownik","n":2,"uses":1},{"a":"zamach","t":"w","hi":6,"wind":1300,"track":true,"dmg":6,"reach":6,"open":1600}],"rage":{"at":0.3,"speed":1.3,"rest":0.7}}'),
    ('rabus_zabijaka','bazowa','{"sight":30,"lose":60,"speed":10,"rest":1200,"want":4.8,"moves":[{"a":"klin","t":"w","hi":2.2,"wind":650,"track":true,"dmg":3,"reach":2.2},{"a":"doskok","t":"w","hi":6,"wind":700,"track":true,"len":8.4,"ms":280,"w":1,"dmg":3}],"wait":7.5}'),
    ('rabus_rewolwerowiec','bazowa','{"sight":42,"lose":72,"speed":9,"rest":1400,"want":11.5,"moves":[{"a":"rzut","t":"d","lo":3,"hi":16,"wind":1000,"line":true,"track":true,"dmg":3,"reach":16}]}'),
    ('rabus_dynamitard','bazowa','{"sight":40,"lose":72,"speed":7,"rest":1900,"want":9.5,"moves":[{"a":"rzut","t":"d","lo":2.4,"hi":13,"wind":1500,"line":true,"track":true,"dmg":4,"reach":13}]}'),
    ('rabus_herszt','bazowa','{"sight":36,"lose":70,"speed":7,"rest":1600,"want":4.5,"moves":[{"a":"wezwanie","hi":18,"wind":1400,"cool":16000,"kind":"rabus_zabijaka","n":2,"uses":1},{"a":"zaslona","t":"w","lo":0,"hi":8,"wind":1200,"cool":11000,"track":true},{"a":"zamach","t":"w","hi":6,"wind":1250,"track":true,"dmg":6,"reach":6,"open":1600}],"rage":{"at":0.3,"speed":1.3,"rest":0.7}}'),
    ('kajman_straznik','bazowa','{"sight":30,"lose":60,"speed":9,"rest":1300,"want":4.4,"moves":[{"a":"pancerz","hi":6,"wind":500,"cool":7800,"shell":2200},{"a":"doskok","t":"w","hi":5.5,"wind":800,"track":true,"len":7.8,"ms":300,"w":1,"dmg":3}],"wait":6.875}'),
    ('kajman_harpunnik','bazowa','{"sight":42,"lose":72,"speed":8,"rest":1700,"want":11,"moves":[{"a":"rzut","t":"d","lo":3,"hi":16,"wind":1300,"line":true,"track":true,"dmg":4,"reach":16}]}'),
    ('kajman_mulowy','bazowa','{"sight":40,"lose":75,"speed":7,"rest":1600,"want":3.36,"moves":[{"a":"klin","t":"w","hi":4.2,"wind":850,"track":true,"dmg":4,"reach":4.2},{"a":"kopanie","t":"w","lo":5,"hi":999,"wind":450,"cool":4800,"track":true}],"dive":{"speed":10,"ms":2600,"up":{"a":"wynurz","t":"w","hi":0,"wind":1100,"dmg":5,"reach":3.2}}}'),
    ('kajman_stary','bazowa','{"sight":36,"lose":70,"speed":6.5,"rest":1700,"want":4.88,"moves":[{"a":"wezwanie","hi":18,"wind":1400,"cool":16000,"kind":"kajman_straznik","n":2,"uses":1},{"a":"pancerz","hi":7,"wind":600,"cool":9500,"shell":2000},{"a":"zamach","t":"w","hi":6.5,"wind":1350,"track":true,"dmg":6,"reach":6.5,"open":1700}],"rage":{"at":0.3,"speed":1.25,"rest":0.7}}'),
    ('goracznik','bazowa','{"sight":44,"lose":80,"speed":8,"rest":1500,"want":9,"moves":[{"a":"rzut","t":"d","lo":2.4,"hi":13,"wind":1500,"line":true,"track":true,"dmg":4,"reach":13}]}'),
    ('borowy','bazowa','{"sight":40,"lose":60,"speed":6,"rest":1700,"want":3.75,"moves":[{"a":"wezwanie","hi":16,"wind":1400,"cool":15000,"kind":"wilk","n":2,"uses":1},{"a":"siec","t":"d","lo":14,"hi":14,"wind":1300,"cool":9000,"line":true,"track":true},{"a":"zamach","t":"w","hi":5,"wind":1400,"track":true,"dmg":6,"reach":5,"open":1600}]}'),
    ('baba_wodna','bazowa','{"sight":40,"lose":60,"speed":7,"rest":1500,"want":8,"moves":[{"a":"wezwanie","hi":14,"wind":1300,"cool":11000,"kind":"blob","n":2,"uses":2},{"a":"rzut","t":"d","lo":2.4,"hi":12,"wind":1300,"line":true,"track":true,"dmg":5,"reach":12}]}'),
    ('poludnica','bazowa','{"sight":44,"lose":60,"speed":9,"rest":1400,"want":2.8,"moves":[{"a":"ugryz","t":"w","hi":3.5,"wind":800,"track":true,"dmg":5,"reach":3.5},{"a":"szarza","t":"w","hi":14,"wind":1000,"track":true,"len":14,"ms":438,"w":1.6,"dmg":6,"lo":4,"cool":3800,"line":true,"miss":1500}],"charge":8}'),
    ('licho','bazowa','{"sight":40,"lose":60,"speed":13,"rest":1100,"want":6.4,"moves":[{"a":"doskok","t":"w","hi":8,"wind":650,"track":true,"len":9.52,"ms":280,"w":0.9,"dmg":3,"flank":3}],"flank":5}'),
    ('piaskowy_szczypiec','bazowa','{"sight":42,"lose":75,"speed":7,"rest":1300,"want":2.8,"moves":[{"a":"klin","t":"w","hi":3.5,"wind":700,"track":true,"dmg":2,"reach":3.5},{"a":"kopanie","t":"w","lo":5,"hi":999,"wind":400,"cool":4000,"track":true}],"dive":{"speed":12,"ms":2400,"up":{"a":"wynurz","t":"w","hi":0,"wind":950,"dmg":3,"reach":2.4}}}'),
    ('duzy_szczypiec','bazowa','{"sight":50,"lose":85,"speed":6.5,"rest":1400,"want":3.6,"moves":[{"a":"pancerz","hi":7,"wind":500,"cool":7500,"shell":2500},{"a":"klin","t":"w","hi":4.5,"wind":800,"track":true,"dmg":4,"reach":4.5},{"a":"kopanie","t":"w","lo":5,"hi":999,"wind":450,"cool":4400,"track":true}],"dive":{"speed":11,"ms":2600,"up":{"a":"wynurz","t":"w","hi":0,"wind":1050,"dmg":5,"reach":3.4}}}'),
    ('tkaczka','bazowa','{"sight":50,"lose":90,"speed":10,"rest":1200,"want":7.2,"moves":[{"a":"siec","t":"d","lo":5,"hi":16,"wind":1000,"cool":5500,"line":true,"track":true},{"a":"doskok","t":"w","hi":9,"wind":800,"track":true,"len":10.88,"ms":340,"w":1.1,"dmg":4,"flank":3}],"flank":8,"rage":{"at":0.3,"speed":1.3,"rest":0.7}}'),
    ('warg','bazowa','{"sight":50,"lose":85,"speed":10,"rest":1300,"want":5.6,"moves":[{"a":"klin","t":"w","hi":4,"wind":850,"track":true,"dmg":5,"reach":4},{"a":"skok","t":"w","hi":16,"wind":1350,"track":true,"len":17.64,"ms":420,"w":1,"dmg":6,"lo":9,"cool":7000},{"a":"doskok","t":"w","hi":7,"wind":800,"track":true,"len":10.88,"ms":340,"w":1,"dmg":3}],"wait":8.75}'),
    ('glut','psotnik','{"sight":31,"lose":41,"speed":10,"rest":1100,"want":4.8,"moves":[{"a":"doskok","t":"w","hi":6,"wind":750,"track":true,"len":7.56,"ms":280,"w":0.8,"dmg":1}],"wait":7.5}'),
    ('glut','miotacz','{"sight":31,"lose":41,"speed":10,"rest":1100,"want":15,"moves":[{"a":"rzut","t":"d","lo":4.8,"hi":24,"wind":850,"line":true,"track":true,"dmg":1,"reach":24}]}'),
    ('glut','dobosz','{"sight":29,"lose":39,"speed":10,"rest":1100,"want":11,"moves":[{"a":"rzut","t":"d","lo":3.5999999999999996,"hi":24,"wind":1100,"line":true,"track":true,"dmg":1,"reach":24}]}'),
    ('glut','flanka','{"sight":38,"lose":48,"speed":10,"rest":1100,"want":4.8,"moves":[{"a":"doskok","t":"w","hi":6,"wind":750,"track":true,"len":7.56,"ms":280,"w":0.8,"dmg":1}],"wait":7.5}'),
    ('wielki_glut','dowodca','{"sight":33,"lose":43,"speed":10,"rest":1100,"want":4.8,"moves":[{"a":"doskok","t":"w","hi":6,"wind":750,"track":true,"len":9.6,"ms":320,"w":0.9,"dmg":2}],"wait":7.5}'),
    ('bandyta','tarczownik','{"sight":30,"lose":40,"speed":10,"rest":1100,"want":4.8,"moves":[{"a":"doskok","t":"w","hi":6,"wind":750,"track":true,"len":9.6,"ms":320,"w":0.9,"dmg":1}],"wait":7.5}'),
    ('bandyta','kusznik','{"sight":31,"lose":41,"speed":10,"rest":1100,"want":15.5,"moves":[{"a":"rzut","t":"d","lo":4.8,"hi":25,"wind":1000,"line":true,"track":true,"dmg":1,"reach":25}]}'),
    ('bandyta','nozownik','{"sight":38,"lose":48,"speed":10,"rest":1100,"want":4.8,"moves":[{"a":"doskok","t":"w","hi":6,"wind":750,"track":true,"len":9.6,"ms":320,"w":0.9,"dmg":1}],"wait":7.5}'),
    ('bandyta','osilek','{"sight":30,"lose":40,"speed":10,"rest":1100,"want":4.5,"moves":[{"a":"zamach","t":"w","hi":6,"wind":1150,"track":true,"dmg":1.5,"reach":6,"open":1250}]}'),
    ('herszt','dowodca','{"sight":33,"lose":43,"speed":10,"rest":1100,"want":4.8,"moves":[{"a":"doskok","t":"w","hi":6,"wind":750,"track":true,"len":9.6,"ms":320,"w":0.9,"dmg":2}],"wait":7.5}'),
    ('kopacz','wynurzenie','{"sight":34,"lose":44,"speed":7,"rest":1200,"want":2.8,"moves":[{"a":"klin","t":"w","hi":3.5,"wind":750,"track":true,"dmg":1,"reach":3.5},{"a":"kopanie","t":"w","lo":5,"hi":999,"wind":450,"cool":4000,"track":true}],"dive":{"speed":11,"ms":2600,"up":{"a":"wynurz","t":"w","hi":0,"wind":950,"dmg":1.5,"reach":2.4}}}'),
    ('kopacz','szarza','{"sight":36,"lose":46,"speed":7,"rest":1200,"want":2.8,"moves":[{"a":"ugryz","t":"w","hi":3.5,"wind":750,"track":true,"dmg":1,"reach":3.5},{"a":"szarza","t":"w","hi":14,"wind":1100,"track":true,"len":15,"ms":536,"w":1.2,"dmg":1.5,"lo":5,"cool":5500,"line":true,"miss":1250}],"charge":9}'),
    ('kopacz','skalny','{"sight":28,"lose":38,"speed":7,"rest":1200,"want":3.75,"moves":[{"a":"zamach","t":"w","hi":5,"wind":1050,"track":true,"dmg":1,"reach":5,"open":1350}]}'),
    ('kopacz','flanka','{"sight":38,"lose":48,"speed":7,"rest":1200,"want":2.8,"moves":[{"a":"klin","t":"w","hi":3.5,"wind":750,"track":true,"dmg":1,"reach":3.5},{"a":"kopanie","t":"w","lo":5,"hi":999,"wind":450,"cool":4000,"track":true}],"dive":{"speed":11,"ms":2600,"up":{"a":"wynurz","t":"w","hi":0,"wind":950,"dmg":1.5,"reach":2.4}}}'),
    ('stary_kopacz','dowodca','{"sight":33,"lose":43,"speed":6.5,"rest":1300,"want":3.36,"moves":[{"a":"klin","t":"w","hi":4.2,"wind":800,"track":true,"dmg":2,"reach":4.2},{"a":"kopanie","t":"w","lo":5,"hi":999,"wind":500,"cool":4200,"track":true}],"dive":{"speed":10,"ms":2800,"home":true,"up":{"a":"wynurz","t":"w","hi":0,"wind":1050,"dmg":2.5,"reach":3.2}}}'),
    ('wilk','skok','{"sight":36,"lose":46,"speed":11,"rest":1000,"want":5.6,"moves":[{"a":"skok","t":"w","hi":14,"wind":1100,"track":true,"len":15.12,"ms":420,"w":0.9,"dmg":2,"lo":8,"cool":6000},{"a":"doskok","t":"w","hi":7,"wind":650,"track":true,"len":10.88,"ms":320,"w":0.9,"dmg":2}],"wait":8.75}'),
    ('wilk','nagonka','{"sight":34,"lose":44,"speed":11,"rest":1000,"want":5.6,"moves":[{"a":"doskok","t":"w","hi":7,"wind":650,"track":true,"len":10.88,"ms":320,"w":0.9,"dmg":2}],"wait":8.75}'),
    ('wilk','flanka','{"sight":38,"lose":48,"speed":11,"rest":1000,"want":5.6,"moves":[{"a":"doskok","t":"w","hi":7,"wind":650,"track":true,"len":10.88,"ms":320,"w":0.9,"dmg":2}],"wait":8.75}'),
    ('warg','dowodca','{"sight":33,"lose":43,"speed":10,"rest":1300,"want":5.6,"moves":[{"a":"klin","t":"w","hi":4,"wind":850,"track":true,"dmg":5,"reach":4},{"a":"skok","t":"w","hi":16,"wind":1350,"track":true,"len":17.64,"ms":420,"w":1,"dmg":6,"lo":9,"cool":7000},{"a":"doskok","t":"w","hi":7,"wind":800,"track":true,"len":10.88,"ms":340,"w":1,"dmg":3}],"wait":8.75}'),
    ('szczur','nagonka','{"sight":34,"lose":44,"speed":12,"rest":900,"want":3.2,"moves":[{"a":"doskok","t":"w","hi":4,"wind":550,"track":true,"len":6.6,"ms":220,"w":0.8,"dmg":1}],"wait":5}'),
    ('szczur','flanka','{"sight":38,"lose":48,"speed":12,"rest":900,"want":3.2,"moves":[{"a":"doskok","t":"w","hi":4,"wind":550,"track":true,"len":6.6,"ms":220,"w":0.8,"dmg":1}],"wait":5}'),
    ('szczur','skok','{"sight":36,"lose":46,"speed":12,"rest":900,"want":3.2,"moves":[{"a":"skok","t":"w","hi":14,"wind":1100,"track":true,"len":15.12,"ms":420,"w":0.8,"dmg":1,"lo":8,"cool":6000},{"a":"doskok","t":"w","hi":4,"wind":550,"track":true,"len":6.6,"ms":220,"w":0.8,"dmg":1}],"wait":5}'),
    ('szczurzy_krol','dowodca','{"sight":33,"lose":43,"speed":8,"rest":1200,"want":2.8,"moves":[{"a":"ugryz","t":"w","hi":3.5,"wind":800,"track":true,"dmg":3,"reach":3.5},{"a":"szarza","t":"w","hi":18,"wind":1100,"track":true,"len":20,"ms":625,"w":1.6,"dmg":4,"lo":5,"cool":4500,"line":true,"miss":1600}],"charge":9}')
    -- END umysly
;

create function mind_of(species text, role_id text) returns jsonb language sql stable set search_path='pg_catalog','party_d02_private','pg_temp' as $$
  select plan from combat_mind m where m.kind=species and m.role in (role_id,'bazowa') order by m.role=role_id desc limit 1
$$;
create function move_of(mind jsonb, id text) returns jsonb language sql immutable set search_path='pg_catalog','pg_temp' as $$
  select case id when 'wynurz' then mind#>'{dive,up}' when 'budzenie' then mind#>'{mimic,up}'
    else (select value from jsonb_array_elements(mind->'moves') where value->>'a'=id limit 1) end
$$;
-- Punkt przesunięty o metry na wschód i północ; ile metrów na wschód i północ jest b od a.
create function shifted(p jsonb, east float8, north float8) returns jsonb language sql immutable set search_path='pg_catalog','pg_temp' as $$
  select jsonb_build_object('lat',(p->>'lat')::float8+north/111195,'lon',(p->>'lon')::float8+east/(111195*greatest(.01,cos(radians((p->>'lat')::float8)))))
$$;
create function offset_m(a jsonb, b jsonb, out east float8, out north float8) language sql immutable set search_path='pg_catalog','pg_temp' as $$
  select degrees(atan2(sin(x),cos(x)))*111195*cos(radians((a->>'lat')::float8)),((b->>'lat')::float8-(a->>'lat')::float8)*111195
  from (select radians((b->>'lon')::float8-(a->>'lon')::float8) x) v
$$;
-- Odległość punktu od odcinka a-b.
create function path_gap(p jsonb, a jsonb, b jsonb) returns float8 language sql immutable set search_path='pg_catalog','party_d02_private','pg_temp' as $$
  select sqrt((q.east-f*r.east)^2+(q.north-f*r.north)^2) from offset_m(a,p) q, offset_m(a,b) r,
    lateral (select greatest(0,least(1,(q.east*r.east+q.north*r.north)/greatest(.0001,r.east^2+r.north^2))) f) v
$$;

-- Plan ulicy (`open`): poza planem jest wolno, a ze środka ściany zawsze można wyjść.
create or replace function cave_free(c jsonb, p jsonb, gap float8 default 0.2) returns boolean
language plpgsql immutable set search_path='pg_catalog','pg_temp' as $$
declare w int:=(c->>'w')::int; h int:=(c->>'h')::int; b text:=c->>'floor'; x float8; y float8; tx int; ty int; outside boolean:=c ? 'open';
begin
  x:=((p->>'lon')::float8-(c->>'lon')::float8)/(c->>'dlon')::float8;
  y:=((c->>'lat')::float8-(p->>'lat')::float8)/(c->>'dlat')::float8;
  for i in 0..(case when gap=0 then 0 else 3 end) loop
    tx:=floor(x+gap*case when i%2=0 then -1 else 1 end); ty:=floor(y+gap*case when i<2 then -1 else 1 end);
    if tx<0 or ty<0 or tx>=w or ty>=h then
      if not outside then return false; end if;
    elsif substr(b,ty*w+tx+1,1)<>'1' then return false; end if;
  end loop;
  return true;
end $$;
create or replace function cave_line(c jsonb, a jsonb, b jsonb) returns boolean
language plpgsql immutable set search_path='pg_catalog','pg_temp' as $$
declare w int; h int; f text; x float8; y float8; dx float8; dy float8; n int; tx int; ty int; outside boolean:=c ? 'open';
begin
  if c is null then return true; end if;
  w:=(c->>'w')::int; h:=(c->>'h')::int; f:=c->>'floor';
  x:=((a->>'lon')::float8-(c->>'lon')::float8)/(c->>'dlon')::float8;
  y:=((c->>'lat')::float8-(a->>'lat')::float8)/(c->>'dlat')::float8;
  dx:=((b->>'lon')::float8-(a->>'lon')::float8)/(c->>'dlon')::float8;
  dy:=((a->>'lat')::float8-(b->>'lat')::float8)/(c->>'dlat')::float8;
  n:=greatest(1,least(400,ceil(sqrt(dx*dx+dy*dy)*4)));
  for i in 1..n-1 loop
    tx:=floor(x+dx*i/n); ty:=floor(y+dy*i/n);
    if tx<0 or ty<0 or tx>=w or ty>=h then
      if not outside then return false; end if;
    -- Bohater i wróg mogą stać tuż przy ścianie, w kratce liczonej jako ściana.
    elsif substr(f,ty*w+tx+1,1)<>'1' and not (outside and ((tx=floor(x) and ty=floor(y)) or (tx=floor(x+dx) and ty=floor(y+dy)))) then return false; end if;
  end loop;
  return true;
end $$;
create or replace function cave_step(c jsonb, a jsonb, b jsonb) returns jsonb
language plpgsql immutable set search_path='pg_catalog','party_d02_private','pg_temp' as $$
declare p jsonb;
begin
  if c is null or cave_free(c,b) then return b; end if;
  p:=jsonb_build_object('lat',a->'lat','lon',b->'lon');
  if cave_free(c,p) then return p; end if;
  p:=jsonb_build_object('lat',b->'lat','lon',a->'lon');
  if cave_free(c,p) then return p; end if;
  if c ? 'open' and not cave_free(c,a,0) then return b; end if;
  return a;
end $$;

-- Najbliższy punkt na drodze naokoło ściany z a do b. null: w okolicy (objazd do 24 kratek) drogi nie ma.
create function way_point(c jsonb, a jsonb, b jsonb) returns jsonb
language plpgsql immutable set search_path='pg_catalog','party_d02_private','pg_temp' as $$
declare
  w int:=(c->>'w')::int; h int:=(c->>'h')::int; sx int; sy int; gx int; gy int; start_no int; goal_no int; free varbit; front varbit; next_front varbit;
  fronts varbit[]; steps int:=0; cell int; d int; p jsonb; good jsonb;
begin
  sx:=floor(((a->>'lon')::float8-(c->>'lon')::float8)/(c->>'dlon')::float8); sy:=floor(((c->>'lat')::float8-(a->>'lat')::float8)/(c->>'dlat')::float8);
  gx:=floor(((b->>'lon')::float8-(c->>'lon')::float8)/(c->>'dlon')::float8); gy:=floor(((c->>'lat')::float8-(b->>'lat')::float8)/(c->>'dlat')::float8);
  if least(sx,sy,gx,gy)<1 or greatest(sx,gx)>=w-1 or greatest(sy,gy)>=h-1 then return null; end if;
  start_no:=sy*w+sx; goal_no:=gy*w+gx;
  if start_no=goal_no then return null; end if;
  -- Zalewanie od celu całą mapą naraz: bit = kratka, przesunięcie o 1 = sąsiad w wierszu, o w = sąsiad w kolumnie. Pierwsza i ostatnia kolumna
  -- są zamknięte, żeby woda nie przeszła na sąsiedni wiersz.
  free:=((c->>'floor')::varbit) & repeat('0'||repeat('1',w-2)||'0',h)::varbit;
  free:=set_bit(set_bit(free,start_no,1),goal_no,1);
  front:=set_bit(repeat('0',w*h)::varbit,goal_no,1); fronts:=array[front];
  loop
    next_front:=(front|(front<<1)|(front>>1)|(front<<w)|(front>>w)) & free;
    steps:=steps+1;
    if next_front=front or steps>abs(sx-gx)+abs(sy-gy)+24 then return null; end if;
    exit when get_bit(next_front,start_no)=1;
    front:=next_front; fronts:=fronts||front;
  end loop;
  -- Od wroga ku celowi: zawsze do sąsiada zalanego krok wcześniej. Idzie prosto do najdalszego punktu tej drogi, który stąd widać.
  cell:=start_no;
  for i in reverse steps..greatest(1,steps-23) loop
    foreach d in array array[1,-1,w,-w] loop
      if get_bit(fronts[i],cell+d)=1 then cell:=cell+d; exit; end if;
    end loop;
    p:=jsonb_build_object('lat',(c->>'lat')::float8-(cell/w+.5)*(c->>'dlat')::float8,'lon',(c->>'lon')::float8+(cell%w+.5)*(c->>'dlon')::float8);
    if good is not null and not cave_line(c,a,p) then exit; end if;
    good:=p;
  end loop;
  return good;
end $$;

-- Droga na najbliższą sekundę; gdy jej nie ma, następna próba dopiero za 3 s.
create function way_cached(c jsonb, a jsonb, b jsonb, ms bigint) returns jsonb language sql immutable set search_path='pg_catalog','party_d02_private','pg_temp' as $$
  select coalesce(p||jsonb_build_object('till',ms+1000),jsonb_build_object('till',ms+3000)) from (select way_point(c,a,b) p) v
$$;

-- Plan ulicy z gry: 80 na 80 kratek po 2 m wokół miejsca walki.
create function good_walls(c jsonb, center_pt jsonb) returns boolean
language plpgsql immutable set search_path='pg_catalog','party_d02_private','pg_temp' as $$
begin
  if jsonb_typeof(c) is distinct from 'object' or c-array['w','h','lat','lon','dlat','dlon','bits']<>'{}'::jsonb or not good_point(c)
    or c->'w' is distinct from '80'::jsonb or c->'h' is distinct from '80'::jsonb or jsonb_typeof(c->'dlat') is distinct from 'number' or jsonb_typeof(c->'dlon') is distinct from 'number'
    or coalesce(c->>'bits','') !~ '^[0-9a-f]+$' or length(c->>'bits')<>1600 or abs((c->>'lat')::float8)>85 then return false; end if;
  return (c->>'dlat')::float8*111195 between 1.9 and 2.1 and (c->>'dlon')::float8*111195*cos(radians((c->>'lat')::float8)) between 1.9 and 2.1
    and metres(center_pt,shifted(c,80,-80))<=20;
end $$;

-- Nowy wróg obok innego: pomocnik wezwany przez przywódcę albo szczur oderwany od Szczurzego Króla.
create function foe_spawn(g combat_site, e combat_foe, species text, ms bigint) returns void
language plpgsql set search_path='pg_catalog','party_d02_private','pg_temp' as $$
declare k combat_kind; n int; hp_now numeric; spot jsonb; a float8:=random()*6.283; name text;
begin
  select * into k from combat_kind where kind=species;
  if k.kind is null or (select count(*) from combat_foe f where f.site_id=g.id and f.wave=g.wave and f.death is null)>=20 then return; end if;
  select count(*) into n from combat_foe f where f.site_id=g.id and f.wave=g.wave and starts_with(f.slot,e.slot||'~');
  name:=e.slot||'~'||n; hp_now:=2*k.hp;
  for i in 0..7 loop
    spot:=shifted(e.pos,4.5*cos(a+i*.785),4.5*sin(a+i*.785));
    exit when coalesce(g.cave,g.walls) is null or cave_free(coalesce(g.cave,g.walls),spot);
    spot:=e.pos;
  end loop;
  insert into combat_foe(site_id,wave,slot,kind,enemy_key,hp,maximum,role_name,origin,pos,ready,mode,target,seen,struck,born)
    values(g.id,g.wave,name,k.kind,concat_ws('|',k.kind,g.wave,name,g.site),hp_now,hp_now,'bazowa',spot,spot,ms+700,'chase',e.target,ms,ms,e.born+1);
end $$;

create or replace function combat_tick(g combat_site, ms bigint, cutoff timestamptz) returns void
language plpgsql set search_path='pg_catalog','party_d02_private','pg_temp' as $$
declare
  -- Zapas na drogę wiadomości do graczy: od pokazania zamachu do ciosu mija co najmniej tyle, co solo.
  lead constant int:=200;
  e combat_foe; k combat_kind; mind jsonb; mv jsonb; pick jsonb; role_def jsonb; tier jsonb; map jsonb:=coalesce(g.cave,g.walls)||'{}'; -- kopia w pamięci: inaczej każde sprawdzenie rozpakowuje plan z tabeli
  victim bigint; pose jsonb; d float8; dt float8:=least(.5,(ms-g.tick)/1000.0); pace float8; speed float8; step float8; want float8; range_m float8; raging boolean; hot boolean;
  busy int; waiting boolean; clear boolean; flanked boolean; was text; spot jsonb; goal jsonb; o record; q record; vx float8; vy float8; len float8; radial float8; tang float8;
  at_ms bigint; share numeric; rest_ms numeric; started boolean:=false; changed boolean:=false; a float8; side float8;
begin
  if ms-g.tick<180 then return; end if;
  select data->(g.rank::text) into tier from combat_rule where name='RANGI';
  for e in select * from combat_foe where site_id=g.id and wave=g.wave and death is null order by slot loop
    if e.stun>ms then continue; end if;
    select * into k from combat_kind where kind=e.kind;
    mind:=mind_of(e.kind,case when g.wave=1 then 'bazowa' else e.role_name end);
    select data->(case when g.rank=1 then 'bazowa' else e.role_name end) into role_def from combat_rule where name='ROLE';
    share:=round((tier->>'cios')::numeric*(role_def->>'cios')::numeric,4);
    raging:=mind ? 'rage' and e.hp<e.maximum*(mind#>>'{rage,at}')::numeric;
    pace:=case when e.root>ms then 0 when e.slow>ms then e.slow_by else 1 end;
    speed:=(mind->>'speed')::float8*(tier->>'tempo')::float8*(role_def->>'tempo')::float8*case when raging then (mind#>>'{rage,speed}')::float8 else 1 end;
    rest_ms:=(mind->>'rest')::numeric*(tier->>'odpoczynek')::numeric*case when raging then (mind#>>'{rage,rest}')::numeric else 1 end;
    hot:=e.struck>ms-8000;
    range_m:=case when g.wave=1 then 52 else (role_def->>'poscigM')::float8+case when (mind->>'want')::float8>8 then 22 else 6 end end+case when hot then 45 else 0 end;
    was:=e.mode; victim:=null; pose:=null; d:=null;
    -- Zaczęty atak zostaje przy swoim celu. Poza tym najpierw ten, kto ostatnio trafił, potem najbliższy.
    select m.seat,m.pose,metres(m.pose,e.pos) into victim,pose,d from members m
      where m.room=g.room and m.moved>=cutoff and m.pose is not null and in_place(m.pose,g)
      and case when e.mode in ('windup','dash','under') then m.seat=e.target else
        (g.cave is null or (e.mode='chase' and m.seat=e.target) or cave_line(g.cave,e.pos,m.pose))
        and metres(m.pose,coalesce(e.leash_origin,e.origin))<=range_m
        and metres(m.pose,e.pos)<=(case when hot then 999 when e.mode in ('idle','mimic') then (mind->>'sight')::float8 else (mind->>'lose')::float8 end) end
      order by (select max(h.ms) from combat_hit h where h.life=e.life and h.player=m.player
        and h.amount>0 and h.ms>=combat_tick.ms-5000) desc nulls last,metres(m.pose,e.pos),m.seat limit 1;

    if e.mode='windup' then
      mv:=move_of(mind,e.act->>'a');
      -- Kierunek śledzi cel przez pierwszą część zapowiedzi, potem jest zablokowany: tyle czasu jest na unik.
      if not e.act ? 'lock' then
        if victim is not null and mv ? 'track' then e.act:=e.act||jsonb_build_object('aLat',pose->'lat','aLon',pose->'lon'); end if;
        if e.ready-ms<=greatest(350,(mv->>'wind')::numeric*.4) then
          e.act:=e.act||'{"lock":true}';
          if mv ? 'len' then
            -- Bieg kończy się na ścianie.
            goal:=e.pos; select * into o from offset_m(e.pos,jsonb_build_object('lat',e.act->'aLat','lon',e.act->'aLon')); len:=greatest(.01,sqrt(o.east^2+o.north^2));
            for i in 1..ceil((mv->>'len')::float8)::int loop
              step:=least(i,(mv->>'len')::float8); spot:=shifted(e.pos,o.east/len*step,o.north/len*step);
              exit when map is not null and not cave_free(map,spot);
              goal:=spot;
            end loop;
            e.act:=e.act||jsonb_build_object('tLat',goal->'lat','tLon',goal->'lon');
          end if;
        end if;
      end if;
      e.act:=e.act||jsonb_build_object('hit',e.ready);
      if ms>=e.ready then
        at_ms:=e.ready; goal:=jsonb_build_object('lat',e.act->'tLat','lon',e.act->'tLon');
        if mv ? 'dmg' and ms-at_ms<=1000 then
          insert into aid_strike select e.life,(e.act->>'seq')::bigint,m.seat,ceil((mv->>'dmg')::numeric*share),clock_timestamp() from members m
            where m.room=g.room and m.moved>=cutoff and in_place(m.pose,g) and metres(m.pose,e.pos)<=greatest((mv->>'hi')::float8,(mv->>'reach')::float8,(mv->>'len')::float8)+6 on conflict do nothing;
          if victim is not null and (case when mv ? 'len' then path_gap(pose,e.pos,goal)<=(mv->>'w')::float8+k.size+1
            when mv->>'a'='rzut' then d<=(mv->>'hi')::float8+1 and cave_line(map,e.pos,pose) else d<=(mv->>'reach')::float8+2 end) then
            e.strike:=jsonb_build_object('seq',e.act->'seq','seat',victim,'at',ms,'damage',round((mv->>'dmg')::numeric*share,2));
          end if;
        end if;
        if mv ? 'len' then e.mode:='dash'; e.ready:=at_ms+(mv->>'ms')::int;
        elsif mv->>'a'='kopanie' then
          e.mode:='under'; e.under:=true; e.dive:=at_ms+(mind#>>'{dive,ms}')::int; e.dive_to:=jsonb_build_object('lat',e.act->'aLat','lon',e.act->'aLon');
        else
          e.mode:='recover'; e.under:=false;
          if mv ? 'shell' then
            select * into o from offset_m(e.pos,jsonb_build_object('lat',e.act->'aLat','lon',e.act->'aLon'));
            e.shell:=at_ms+(mv->>'shell')::int; e.shell_at:=round(atan2(-o.north,o.east)::numeric,3); e.ready:=e.shell;
          else
            if mv ? 'open' then e.open:=at_ms+(mv->>'open')::int; end if;
            e.ready:=at_ms+greatest(coalesce((mv->>'open')::bigint,0),stretched(rest_ms,0,e.shock-at_ms,e.shock_by));
          end if;
          if mv ? 'n' then for i in 1..(mv->>'n')::int loop perform foe_spawn(g,e,mv->>'kind',ms); end loop; end if;
        end if;
      end if;
    elsif e.mode='dash' then
      mv:=move_of(mind,e.act->>'a'); goal:=jsonb_build_object('lat',e.act->'tLat','lon',e.act->'tLon'); spot:=jsonb_build_object('lat',e.act->'lat','lon',e.act->'lon');
      e.pos:=case when ms>=e.ready then goal else towards(spot,goal,metres(spot,goal)*greatest(0,1-(e.ready-ms)::float8/(mv->>'ms')::float8)) end;
      if ms>=e.ready then
        e.mode:='recover'; at_ms:=e.ready; e.ready:=at_ms+stretched(rest_ms,0,e.shock-at_ms,e.shock_by);
        -- Chybiona szarża: oszołomiony i odsłonięty.
        if mv ? 'miss' and not exists(select from members m where m.room=g.room and m.moved>=cutoff and in_place(m.pose,g) and path_gap(m.pose,spot,goal)<=(mv->>'w')::float8+k.size+2) then
          e.ready:=at_ms+(mv->>'miss')::int; e.open:=e.ready; e.daze:=greatest(e.daze,e.ready); e.mark:='💫';
        end if;
      end if;
    elsif e.mode='under' then
      goal:=case when mind#>'{dive,home}' is not null and pose is not null then pose else e.dive_to end; len:=metres(e.pos,goal);
      if len<1.6 or ms>=e.dive then
        if len<3 and (map is null or cave_free(map,goal)) then e.pos:=jsonb_build_object('lat',goal->'lat','lon',goal->'lon'); end if;
        pick:=mind#>'{dive,up}';
      else e.pos:=cave_step(map,e.pos,towards(e.pos,goal,(mind#>>'{dive,speed}')::float8*dt)); end if;
    elsif e.mode='recover' and ms<e.ready then continue;
    elsif e.mode='mimic' then
      if victim is null or d>(mind#>>'{mimic,near}')::float8+k.size then continue; end if;
      pick:=mind#>'{mimic,up}';
    elsif victim is null then
      if e.mode='idle' and e.pos=e.origin then continue; end if;
      e.mode:='idle'; e.seen:=0;
      if pace>0 then
        goal:=e.origin; spot:=e.pos; len:=metres(e.pos,e.origin);
        if map is not null and not cave_line(map,e.pos,goal) then
          if e.via is null or (e.via->>'till')::bigint<ms or metres(e.pos,e.via)<1 then e.via:=way_cached(map,e.pos,goal,ms); end if;
          if e.via ? 'lat' then goal:=e.via; end if;
        end if;
        e.pos:=case when len<1 then e.origin else cave_step(map,e.pos,towards(e.pos,goal,dt*6*pace)) end;
        if e.pos<>e.origin then e.pos:=formation_point(g,e.life,e.kind,e.pos,spot,null,dt*6*pace); end if;
        if map is not null and not cave_free(map,e.pos) then e.pos:=cave_step(map,spot,towards(spot,goal,dt*6*pace)); end if;
      end if;
    else
      -- Gry pytają o spokojnych wrogów rzadko (co 850 ms). Pierwszy atak czeka, aż każdy w drużynie zdąży zobaczyć, że wróg ruszył.
      if e.mode='idle' or e.seen=0 then e.seen:=ms; e.ready:=greatest(e.ready,ms+900); end if;
      e.mode:='chase'; waiting:=false; clear:=cave_line(map,e.pos,pose); flanked:=false; spot:=e.pos;
      select * into o from offset_m(pose,e.pos); -- skąd wróg patrzy na bohatera
      if mind ? 'flank' then
        -- Zasadzka: bok bohatera bliższy wrogowi, trochę z tyłu (kierunek spojrzenia: 0 = południe, + = wschód).
        a:=coalesce((pose->>'angle')::float8,0); side:=case when o.east*cos(a)+o.north*sin(a)>=0 then 1 else -1 end;
        goal:=shifted(pose,(cos(a)*side*.95-sin(a)*.3)*(mind->>'flank')::float8,(sin(a)*side*.95+cos(a)*.3)*(mind->>'flank')::float8);
        flanked:=metres(e.pos,goal)<2.5;
      end if;
      -- Kto właśnie odpoczął, przepuszcza czekających.
      if ms>=e.ready and not (was='recover' and exists(select from combat_foe f where f.site_id=g.id and f.wave=g.wave and f.death is null and f.life<>e.life and f.target=victim and f.mode='chase')) then
        for mv in select value from jsonb_array_elements(mind->'moves') loop
          continue when d>(mv->>'hi')::float8 or d<coalesce((mv->>'lo')::float8,0) or coalesce((e.cool->>(mv->>'a'))::bigint,0)>ms or (mv ? 'line' and not clear)
            or (mv ? 'uses' and (e.calls>=(mv->>'uses')::int or ms-e.seen<1500)) or (mv ? 'shell' and ms-e.struck>1500 and random()>.1)
            or (mv ? 'p' and random()>(mv->>'p')::float8) or (mv ? 'flank' and not flanked and d>=(mv->>'flank')::float8);
          if mv ? 't' and not mind ? 'boss' then
            -- Na jednego bohatera naraz: dwóch wręcz i jeden z daleka (od II fali dwóch), kolejne zapowiedzi nie w tej samej chwili.
            select count(*) into busy from combat_foe f where f.site_id=g.id and f.wave=g.wave and f.death is null and f.life<>e.life and f.target=victim and f.act->>'t'=mv->>'t'
              and (f.mode in ('windup','dash','under') or (g.wave=1 and f.mode='recover' and f.shell<=ms));
            if busy>=(case when mv->>'t'='w' or g.wave>1 then 2 else 1 end) or (g.wave>1 and started) then waiting:=true; exit; end if;
          end if;
          pick:=mv; started:=true; exit;
        end loop;
      end if;
      if pick is null and pace>0 then
        want:=(mind->>'want')::float8; step:=speed*pace*dt; vx:=0; vy:=0;
        if waiting then want:=coalesce((mind->>'wait')::float8,want); end if;
        if mind ? 'charge' and coalesce((e.cool->>'szarza')::bigint,0)<=ms then want:=(mind->>'charge')::float8; end if;
        if random()<(case when mind ? 'swarm' then .15 else .02 end) then e.orbit:=-e.orbit; end if;
        if not clear then
          -- Naokoło budynku albo za róg korytarza.
          if e.via is null or (e.via->>'till')::bigint<ms or metres(e.pos,e.via)<1 then e.via:=way_cached(map,e.pos,pose,ms); end if;
          select * into q from offset_m(e.pos,case when e.via ? 'lat' then e.via else pose end); vx:=q.east; vy:=q.north;
        elsif mind ? 'flank' then
          if d<(mind->>'flank')::float8*.7 and not flanked then vx:=o.east; vy:=o.north;
          elsif not flanked then select * into q from offset_m(e.pos,goal); vx:=q.east; vy:=q.north; step:=step*1.1; end if;
        else
          -- Do swojej odległości, a przy niej powoli wokół bohatera.
          len:=greatest(.1,d); radial:=greatest(-1,least(1,(want-d)/6)); tang:=case when waiting or abs(d-want)<6 then .45*e.orbit else 0 end;
          vx:=o.east/len*radial-o.north/len*tang; vy:=o.north/len*radial+o.east/len*tang;
          len:=sqrt(vx^2+vy^2); step:=case when len<.08 then 0 else step*least(1,len) end;
        end if;
        len:=sqrt(vx^2+vy^2);
        if step>0 and len>.001 then
          if not clear or mind ? 'flank' then step:=least(step,len); end if;
          e.pos:=cave_step(map,spot,shifted(spot,vx/len*step,vy/len*step)); goal:=e.pos;
          e.pos:=formation_point(g,e.life,e.kind,e.pos,spot,pose,step);
          if map is not null and not cave_free(map,e.pos) then e.pos:=goal; end if;
        end if;
      end if;
    end if;

    if pick is not null then
      e.mode:='windup'; e.act_seq:=e.act_seq+1; e.target:=coalesce(victim,e.target); e.ready:=ms+lead+stretched((pick->>'wind')::numeric,0,e.shock-ms,e.shock_by);
      spot:=case when pick->>'a'='wynurz' or pose is null then e.pos else pose end;
      e.act:=jsonb_build_object('seq',e.act_seq,'a',pick->'a','at',ms,'hit',e.ready,'lat',e.pos->'lat','lon',e.pos->'lon','aLat',spot->'lat','aLon',spot->'lon','pow',share)
        ||case when pick ? 't' then jsonb_build_object('t',pick->'t') else '{}' end;
      if pick ? 'cool' then e.cool:=e.cool||jsonb_build_object(pick->>'a',ms+(pick->>'cool')::int); end if;
      if pick ? 'uses' then e.calls:=e.calls+1; end if;
      pick:=null;
    end if;
    update combat_foe set target=case when e.mode in ('windup','dash','under') then e.target else victim end,pos=e.pos,mode=e.mode,ready=e.ready,strike=e.strike,act=e.act,act_seq=e.act_seq,cool=e.cool,
      shell=e.shell,shell_at=e.shell_at,open=e.open,daze=e.daze,mark=e.mark,seen=e.seen,calls=e.calls,orbit=e.orbit,under=e.under,dive=e.dive,dive_to=e.dive_to,via=e.via where life=e.life;
    changed:=true;
  end loop;
  if changed then update combat_site set tick=ms,version=version+1 where id=g.id; end if;
end $$;

create or replace function foe_effects(f combat_foe, ms bigint) returns jsonb language sql immutable set search_path='pg_catalog','party_d02_private','pg_temp' as $$
  select case when f.death is not null then '{}'::jsonb else
    case when f.stun>ms then jsonb_build_object('held',f.stun) else '{}' end||case when f.daze>ms then jsonb_build_object('daze',f.daze,'mark',f.mark) else '{}' end
    ||case when f.root>ms then jsonb_build_object('root',f.root) else '{}' end||case when f.slow>ms then jsonb_build_object('slow',f.slow,'slowBy',f.slow_by) else '{}' end
    ||case when f.shock>ms then jsonb_build_object('shock',f.shock,'shockBy',f.shock_by) else '{}' end
    ||case when f.shell>ms then jsonb_build_object('shell',f.shell,'shellAt',f.shell_at) else '{}' end||case when f.open>ms then jsonb_build_object('open',f.open) else '{}' end
    ||case when f.burn>ms then jsonb_build_object('burn',f.burn) else '{}' end||case when f.under then '{"under":true}'::jsonb else '{}' end
    ||case when f.mode='mimic' then '{"mimic":true}'::jsonb else '{}' end end
$$;

do $patch$
declare body text; old text; replacement text; f regprocedure; zmiany record;
begin
  for zmiany in select * from (values
    ('party_d02_private.form_spawn()'::regprocedure, array[
      $o$  if g.cave is not null then return new; end if;
$o$, $n$  new.orbit:=case when random()<.5 then 1 else -1 end;
  if g.cave is not null then return new; end if;
  if g.wave=1 and mind_of(new.kind,'bazowa') ? 'mimic' then new.mode:='mimic'; end if;
$n$,
      $o$  if new.pos<>new.origin then$o$, $n$  if g.walls is not null and not cave_free(g.walls,new.pos) then new.pos:=new.origin; end if;
  if new.pos<>new.origin then$n$]),
    ('party_d02_private.combat_strike(text,uuid,uuid,party_d02_private.combat_site,jsonb,jsonb,bigint,timestamptz)'::regprocedure, array[
      'jumped boolean:=false;', 'jumped boolean:=false; mind jsonb; was text; far record; ranged boolean; held combat_weapon;',
      $o$  if e.death is not null then err:='dead'; return; end if;
$o$, $n$  if e.death is not null then err:='dead'; return; end if;
  if e.under then err:='late'; return; end if; -- pod ziemią
  was:=e.mode;
$n$,
      $o$  amount:=least(e.hp,round(amount,3));
$o$, $n$  if not tick and amount>0 then
    -- Udawany kopiec uderzony pierwszy: cios krytyczny. Pancerz: z przodu odbija cios wręcz, strzał i czar słabiej; mróz go zbija.
    if e.mode='mimic' then amount:=amount*2; end if;
    if e.shell>ms then
      select * into far from offset_m(e.pos,pose_self);
      if not chain and b.chill>0 then e.shell:=0;
      elsif cos(atan2(-far.north,far.east)-e.shell_at)>-.3 then
        held:=hand_ready(saved,saved->>'exp',1,false);
        ranged:=chain or case when coalesce(s.kind,'')<>'' then s.kind in ('strzala','magia') else coalesce(held.skill,'miecz')<>'miecz' end;
        amount:=amount*case when chain then .5 when b.hammer then .5 when ranged then .5 else 0 end;
      end if;
    end if;
  end if;
  if e.open>ms then amount:=amount*1.5; end if;
  amount:=least(e.hp,round(amount,3));
$n$,
      $o$  if effect='special' and not chain and s.skill<>'kolba' then
$o$, $n$  if e.mode='mimic' and not tick and amount>0 then special:=coalesce(special,'crit'); e.mode:='chase'; e.ready:=greatest(e.ready,ms+400); end if;
  if effect='special' and not chain and s.skill<>'kolba' then
$n$,
      $o$  e.hp:=e.hp-amount;
$o$, $n$  e.hp:=e.hp-amount;
  if not tick then e.struck:=ms; end if;
  if effect='burn' then e.burn:=greatest(e.burn,ms+700);
  elsif not tick and not chain and k.burns>0 and amount>0 and b.fire>0 then e.burn:=greatest(e.burn,ms+case when coalesce(s.strong,false) then 4000 else 3000 end); end if;
$n$,
      'false,false,pose_self,g.cave);', 'false,false,pose_self,coalesce(g.cave,g.walls));',
      $o$b.hammer,pose_self,g.cave); end if;$o$, $n$b.hammer,pose_self,coalesce(g.cave,g.walls)); end if;$n$,
      $o$  update combat_foe f set hp=e.hp,$o$, $n$  if e.death is null then
    -- Ogłuszony traci zaczęty zamach i bieg.
    if was='dash' and e.stun>ms then e.mode:='recover'; e.ready:=greatest(e.stun,ms+400); end if;
    if was in ('windup','dash') and e.mode='recover' then e.act:=e.act||'{"cut":true}'; end if;
    -- Podział przy progach życia; zamrożony ani spowolniony się nie dzieli.
    mind:=mind_of(e.kind,case when g.wave=1 then 'bazowa' else e.role_name end);
    if mind ? 'split' and e.born<2 and e.splits<jsonb_array_length(mind#>'{split,at}') and e.hp<=e.maximum*(mind->'split'->'at'->>e.splits)::numeric then
      e.splits:=e.splits+1;
      if e.root<=ms and e.slow<=ms then perform foe_spawn(g,e,mind#>>'{split,kind}',ms); end if;
    end if;
  end if;
  update combat_foe f set act=e.act,shell=e.shell,burn=e.burn,struck=e.struck,splits=e.splits,hp=e.hp,$n$]),
    ('public.party_combat_d04(text,text,jsonb)'::regprocedure, array[
      $o$'enemies','grate','cave']$o$, $n$'enemies','grate','cave','walls']$n$,
      $o$    if g.id is null then
      if wave_no<>1 then return invalid; end if;
$o$, $n$    if p_cmd ? 'walls' and (wave_no<>1 or not good_walls(p_cmd->'walls',center_pt)) then return invalid; end if;
    if g.id is null then
      if wave_no<>1 then return invalid; end if;
$n$,
      $o$insert into combat_site(room,site,center_pt,family,tick) values$o$, $n$insert into combat_site(walls,room,site,center_pt,family,tick) values$n$,
      $o$values(rid,site_key,center_pt,$o$, $n$values(case when p_cmd ? 'walls' then (p_cmd->'walls')-'bits'||jsonb_build_object('open',true,'floor',(select string_agg((('x'||c)::bit(4))::text,'' order by o)
          from regexp_split_to_table(p_cmd#>>'{walls,bits}','') with ordinality t(c,o))) end,rid,site_key,center_pt,$n$,
      $o$'fx',foe_effects(f,ms),$o$, $n$'fx',foe_effects(f,ms),'act',case when f.death is null then f.act end,$n$])
  ) v(fn, pary) loop
    body:=pg_get_functiondef(zmiany.fn);
    for i in 1..array_length(zmiany.pary,1) by 2 loop
      old:=zmiany.pary[i]; replacement:=zmiany.pary[i+1];
      if array_length(string_to_array(body,old),1) is distinct from 2 then raise exception 'Nieoczekiwana treść %: %', zmiany.fn, old; end if;
      body:=replace(body,old,replacement);
    end loop;
    execute body;
  end loop;
end $patch$;

revoke all on function mind_of(text,text),move_of(jsonb,text),shifted(jsonb,float8,float8),offset_m(jsonb,jsonb),path_gap(jsonb,jsonb,jsonb),way_point(jsonb,jsonb,jsonb),way_cached(jsonb,jsonb,jsonb,bigint),
  good_walls(jsonb,jsonb),foe_spawn(combat_site,combat_foe,text,bigint) from public,anon,authenticated;
commit;

-- Cofnięcie: przywrócić osiem funkcji z kopii zrobionej przed uruchomieniem (pg_get_functiondef). Nowe kolumny, tabela i funkcje mogą zostać, ale przy
-- trwających walkach najpierw: update party_d02_private.combat_foe set mode='recover',under=false where death is null and mode in ('dash','under','mimic');
