-- Kontrola zapisu walk w stanie z żywej bazy z 25.12.2026 (odczyt), sprzed glebokosc_157.sql. Do prób lokalnych i porównań.
-- NIE uruchamiać na wspólnej bazie: tam te funkcje już są.
create schema if not exists exp1129;

-- md5(prosrc) 0f586d1fefcc465196a352681f567a53
CREATE OR REPLACE FUNCTION exp1129.zaokr_walki(x double precision)
 RETURNS bigint
 LANGUAGE sql
 IMMUTABLE STRICT
 SET search_path TO 'pg_catalog'
AS $function$
  select floor(x)::bigint + ((x-floor(x)) >= 0.5)::integer
$function$;

-- md5(prosrc) 97041f9b3d18502f9cbe8ca9297b248a
CREATE OR REPLACE FUNCTION exp1129.razy32(a bigint, b bigint)
 RETURNS bigint
 LANGUAGE sql
 IMMUTABLE STRICT
 SET search_path TO 'pg_catalog'
AS $function$
  select ((a & 65535) * b + ((a >> 16) * (b & 65535) << 16)) & 4294967295
$function$;

-- md5(prosrc) 0c70eca1b05b0b45ca11cb3b306a0757
CREATE OR REPLACE FUNCTION exp1129.rzut(seed bigint, n integer)
 RETURNS double precision
 LANGUAGE plpgsql
 IMMUTABLE STRICT
 SET search_path TO 'pg_catalog'
AS $function$
declare
  s bigint := (seed+n*1831565813::bigint) & 4294967295;
  t bigint;
begin
  t := exp1129.razy32(s # (s >> 15), 1 | s);
  t := ((t + exp1129.razy32(t # (t >> 7),61 | t)) # t) & 4294967295;
  return (t # (t >> 14))::float8/4294967296::float8;
end
$function$;

-- md5(prosrc) b1ee14d8380dff18ce7b7e30cc4a0193
CREATE OR REPLACE FUNCTION exp1129.ziarno_lupu(k text, cykl text, cel text)
 RETURNS bigint
 LANGUAGE plpgsql
 IMMUTABLE STRICT
 SET search_path TO 'pg_catalog'
AS $function$
declare
  h bigint := 2166136261;
  znak text;
  kod integer;
begin
  -- JS for..of iterates codepoints, charCodeAt(0) takes the first UTF-16 unit.
  foreach znak in array string_to_array(to_json(array[k,cykl,cel])::text, null) loop
    kod:=ascii(znak);
    if kod>65535 then kod:=55296+((kod-65536)>>10); end if;
    h:=((h # kod)*16777619) & 4294967295;
  end loop;
  return h;
end
$function$;

-- md5(prosrc) e6bb4d870342b1a60b38d3d2d00c4fd6
CREATE OR REPLACE FUNCTION exp1129.prog(l integer)
 RETURNS bigint
 LANGUAGE sql
 IMMUTABLE STRICT
 SET search_path TO 'pg_catalog'
AS $function$
 select case when l between 1 and 19 then
   (array[0,100,300,600,1400,2400,3900,6400,9900,14400,20400,28400,38900,
          52400,69400,90900,117900,151400,192400])[l]::bigint
   when l>=20 then 242400 + (l-20)::bigint * (55000 + 5000::bigint * (l-20)) end
$function$;

-- md5(prosrc) 490c605944c5f7722ce126d18dcbac0b
CREATE OR REPLACE FUNCTION exp1129.liczba(x text)
 RETURNS bigint
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'pg_catalog'
AS $function$
begin
 if x is null or x !~ '^(0|[1-9][0-9]{0,15})$' or x::bigint>9007199254740991
 then raise exception 'Nieprawidłowa wartość EXP'; end if;
 return x::bigint;
end $function$;

-- md5(prosrc) 4d0e6d0b38b8a7839e63c6c32e15d26b
CREATE OR REPLACE FUNCTION exp1129.teraz()
 RETURNS bigint
 LANGUAGE sql
 SET search_path TO 'pg_catalog'
AS $function$
 select floor(extract(epoch from clock_timestamp())*1000)::bigint
$function$;

-- md5(prosrc) 1a095714670c4ece9d4177e39fc79d4f
CREATE OR REPLACE FUNCTION exp1129.poziom(x bigint)
 RETURNS integer
 LANGUAGE plpgsql
 IMMUTABLE STRICT
 SET search_path TO 'pg_catalog'
AS $function$
declare a int := 1; b int := 20; m int;
begin
 if x not between 0 and 9007199254740991 then raise exception 'EXP poza zakresem klienta'; end if;
 while exp1129.prog(b)<=x loop a:=b; b:=2*b; end loop;
 while b-a>1 loop
   m:=(a+b)/2;
   if exp1129.prog(m)<=x then a:=m; else b:=m; end if;
 end loop;
 return a;
end $function$;

-- md5(prosrc) 7780139330613eb2482c63dbcf617c4d
CREATE OR REPLACE FUNCTION exp1129.strata(x bigint, hardkor boolean)
 RETURNS bigint
 LANGUAGE sql
 IMMUTABLE STRICT
 SET search_path TO 'pg_catalog'
AS $function$
 select case when hardkor then (x+9)/10 when x<1400 then 0
             else (x-exp1129.prog(exp1129.poziom(x)))/2 end
$function$;

-- md5(prosrc) aa615b2ea9a78781a3bbfe0ccd6ebcc7
CREATE OR REPLACE FUNCTION exp1129.przyrost(a jsonb, b jsonb, k text)
 RETURNS integer
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'pg_catalog'
AS $function$
declare
  przed jsonb:=coalesce(a->'stats'->k,'0'::jsonb);
  po jsonb:=coalesce(b->'stats'->k,'0'::jsonb);
  n int;
begin
  if jsonb_typeof(przed)<>'number' or jsonb_typeof(po)<>'number' then raise exception 'Licznik %',k; end if;
  n:=(po::text)::int-(przed::text)::int;
  if n not between 0 and 100 then raise exception 'Przyrost %',k; end if;
  return n;
end $function$;

-- md5(prosrc) c8957727becae0571d5d2dd48e600788
CREATE OR REPLACE FUNCTION exp1129.katalog_walki()
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'pg_catalog'
AS $function$
-- BEGIN CATALOG
  select $dane$ {
  "exp": {"glut":5,"wielki_glut":40,"bandyta":15,"driada":5,"zombie":6,"szkielet":6,"wojownik":0,"herszt":40,"koziol":150,"wielki_herszt":100,"blob":3,"wodnik":25,"smok":0,"wilk":12,"elzet":0,"duch":15,"upior":90,"szczur":4,"szczurzy_krol":45,"kopacz":12,"stary_kopacz":50,"pajak":10,"kominiarz":11,"rdzawiec":4,"zebatkowy_zuk":22,"nakrecany_taran":70,"gacek":4,"dachowiec":8,"rurowy_golem":90,"skrzyniak":35,"starsza_driada":45,"debowiec":40,"stary_debowiec":95,"niedzwiedz":60,"stary_niedzwiedz":120,"bagniak":12,"szeroki_bagniak":55,"pniak":8,"dzik":18,"gekon_cierniowy":12,"jezozwierz":22,"kamiennik":60,"kozica":18,"szpon_stepowy":24,"sep":16,"sniezny_wilk":12,"waz_pnaczowy":20,"trzcinowy_lowca":36,"krab_brzegowy":18,"szronowy_upior":48,"krasnolud_wartownik":30,"krasnolud_kusznik":30,"krasnolud_majster":90,"krasnolud_wodz":280,"rabus_zabijaka":28,"rabus_rewolwerowiec":30,"rabus_dynamitard":85,"rabus_herszt":270,"kajman_straznik":30,"kajman_harpunnik":32,"kajman_mulowy":88,"kajman_stary":290,"goracznik":34,"borowy":320,"baba_wodna":280,"poludnica":280,"licho":200,"piaskowy_szczypiec":12,"duzy_szczypiec":55,"tkaczka":45,"warg":45},
  "lup": {"wilk":[{"co":"kiel","ile":1,"szansa":80},{"co":"kiel","ile":1,"szansa":30},{"co":"mikstura","ile":1,"szansa":3}],"warg":[{"co":"kiel","ile":2,"szansa":90},{"co":"kiel","ile":1,"szansa":55},{"co":"mikstura","ile":1,"szansa":6},{"co":"diament","ile":1,"szansa":0.1}],"glut":[{"co":"zloto","ile":3,"szansa":70},{"co":"zloto","ile":3,"szansa":30},{"co":"mikstura","ile":1,"szansa":3},{"co":"jablko","ile":1,"szansa":20},{"co":"strzaly","ile":5,"szansa":10},{"co":"los_kijek","ile":1,"szansa":2},{"co":"los_skorzane_buty","ile":1,"szansa":1.5},{"co":"los_skorzany_helm","ile":1,"szansa":1.5},{"co":"los_zelazny","ile":1,"szansa":1}],"koziol":[{"co":"kiel","ile":6,"szansa":100},{"co":"kiel","ile":4,"szansa":60},{"co":"mikstura","ile":1,"szansa":100},{"co":"mikstura","ile":1,"szansa":60},{"co":"diament","ile":1,"szansa":5}],"bandyta":[{"co":"zloto","ile":10,"szansa":90},{"co":"zloto","ile":8,"szansa":40},{"co":"strzaly","ile":10,"szansa":25},{"co":"mikstura","ile":1,"szansa":4},{"co":"los_zelazny","ile":1,"szansa":3},{"co":"los_skorzany_helm","ile":1,"szansa":3}],"wielki_glut":[{"co":"zloto","ile":25,"szansa":100},{"co":"zloto","ile":20,"szansa":50},{"co":"mikstura","ile":1,"szansa":15},{"co":"los_zelazny","ile":1,"szansa":6},{"co":"los_skorzana_zbroja","ile":1,"szansa":6},{"co":"los_kolczuga","ile":1,"szansa":2},{"co":"los_stalowy","ile":1,"szansa":2}],"driada":[{"co":"zywica","ile":1,"szansa":35},{"co":"jablko","ile":3,"szansa":60},{"co":"sliwka","ile":2,"szansa":40},{"co":"mikstura","ile":1,"szansa":8},{"co":"drewno","ile":1,"szansa":30},{"co":"zloto","ile":3,"szansa":40}],"zombie":[{"co":"zloto","ile":5,"szansa":80},{"co":"mikstura","ile":1,"szansa":3},{"co":"los_skorzane_buty","ile":1,"szansa":2}],"szkielet":[{"co":"zloto","ile":6,"szansa":85},{"co":"zloto","ile":4,"szansa":40},{"co":"strzaly","ile":6,"szansa":20},{"co":"los_zelazny_helm","ile":1,"szansa":1.5},{"co":"los_kijek","ile":1,"szansa":3}],"herszt":[{"co":"zloto","ile":40,"szansa":100},{"co":"zloto","ile":30,"szansa":60},{"co":"mikstura","ile":1,"szansa":30},{"co":"los_zelazny","ile":1,"szansa":10},{"co":"los_kolczuga","ile":1,"szansa":5},{"co":"diament","ile":1,"szansa":1}],"duch":[{"co":"zloto","ile":5,"szansa":80},{"co":"mikstura","ile":1,"szansa":8}],"szczur":[{"co":"szczurzy_zab","ile":1,"szansa":55},{"co":"mikstura","ile":1,"szansa":1.5}],"szczurzy_krol":[{"co":"szczurzy_zab","ile":4,"szansa":100},{"co":"ogon_krola","ile":1,"szansa":60},{"co":"mikstura","ile":1,"szansa":30},{"co":"diament","ile":1,"szansa":0.5}],"kopacz":[{"co":"pazur_kopacza","ile":1,"szansa":60},{"co":"ruda_zelaza","ile":1,"szansa":8},{"co":"wegiel","ile":1,"szansa":12},{"co":"mikstura","ile":1,"szansa":3}],"stary_kopacz":[{"co":"pazur_kopacza","ile":3,"szansa":100},{"co":"zloty_pazur","ile":1,"szansa":60},{"co":"ruda_zelaza","ile":2,"szansa":40},{"co":"mikstura","ile":1,"szansa":30},{"co":"diament","ile":1,"szansa":0.5}],"pajak":[{"co":"nic_pajecza","ile":1,"szansa":60},{"co":"mikstura","ile":1,"szansa":3}],"tkaczka":[{"co":"nic_pajecza","ile":3,"szansa":100},{"co":"jedwab_tkaczki","ile":1,"szansa":60},{"co":"mikstura","ile":1,"szansa":30},{"co":"diament","ile":1,"szansa":0.5}],"kominiarz":[{"co":"sadza","ile":1,"szansa":60},{"co":"wegiel","ile":1,"szansa":10},{"co":"mikstura","ile":1,"szansa":3}],"rdzawiec":[{"co":"rdzawy_pancerzyk","ile":1,"szansa":45},{"co":"ruda_zelaza","ile":1,"szansa":6}],"zebatkowy_zuk":[{"co":"zebatki","ile":1,"szansa":70},{"co":"ruda_zelaza","ile":1,"szansa":15},{"co":"mikstura","ile":1,"szansa":4}],"nakrecany_taran":[{"co":"zebatki","ile":3,"szansa":100},{"co":"sprezyna","ile":1,"szansa":60},{"co":"mikstura","ile":1,"szansa":30},{"co":"diament","ile":1,"szansa":0.5}],"gacek":[{"co":"blona_skrzydla","ile":1,"szansa":45},{"co":"mikstura","ile":1,"szansa":1.5}],"dachowiec":[{"co":"koci_was","ile":1,"szansa":50}],"rurowy_golem":[{"co":"mosiezny_zawor","ile":1,"szansa":100},{"co":"zebatki","ile":2,"szansa":70},{"co":"miedz","ile":2,"szansa":50},{"co":"mikstura","ile":1,"szansa":40},{"co":"diament","ile":1,"szansa":1}],"starsza_driada":[{"co":"zywica","ile":3,"szansa":100},{"co":"drewno","ile":2,"szansa":60},{"co":"mikstura","ile":1,"szansa":30},{"co":"zloto","ile":15,"szansa":60}],"debowiec":[{"co":"twarda_kora","ile":1,"szansa":80},{"co":"drewno","ile":2,"szansa":60},{"co":"mikstura","ile":1,"szansa":6}],"stary_debowiec":[{"co":"twarda_kora","ile":3,"szansa":100},{"co":"serce_debu","ile":1,"szansa":60},{"co":"drewno","ile":4,"szansa":80},{"co":"mikstura","ile":1,"szansa":35},{"co":"diament","ile":1,"szansa":0.5}],"niedzwiedz":[{"co":"skora_niedzwiedzia","ile":1,"szansa":70},{"co":"pazur_niedzwiedzia","ile":1,"szansa":60},{"co":"mikstura","ile":1,"szansa":15}],"stary_niedzwiedz":[{"co":"skora_niedzwiedzia","ile":1,"szansa":100},{"co":"pazur_niedzwiedzia","ile":2,"szansa":100},{"co":"kiel_niedzwiedzia","ile":1,"szansa":60},{"co":"mikstura","ile":1,"szansa":40},{"co":"diament","ile":1,"szansa":1}],"bagniak":[{"co":"skora_bagniaka","ile":1,"szansa":55},{"co":"mikstura","ile":1,"szansa":3}],"szeroki_bagniak":[{"co":"skora_bagniaka","ile":2,"szansa":100},{"co":"perla_bagna","ile":1,"szansa":60},{"co":"mikstura","ile":1,"szansa":30}],"pniak":[{"co":"drewno","ile":1,"szansa":60},{"co":"twarda_kora","ile":1,"szansa":15},{"co":"zywica","ile":1,"szansa":15}],"dzik":[{"co":"kiel_dzika","ile":1,"szansa":65},{"co":"mikstura","ile":1,"szansa":4}],"piaskowy_szczypiec":[{"co":"karapaks","ile":1,"szansa":60},{"co":"mikstura","ile":1,"szansa":3}],"duzy_szczypiec":[{"co":"karapaks","ile":2,"szansa":100},{"co":"szczypce","ile":1,"szansa":60},{"co":"mikstura","ile":1,"szansa":30}],"gekon_cierniowy":[{"co":"kolec","ile":1,"szansa":55},{"co":"mikstura","ile":1,"szansa":3}],"jezozwierz":[{"co":"kolec","ile":3,"szansa":80},{"co":"mikstura","ile":1,"szansa":5}],"kamiennik":[{"co":"rdzen_kamiennika","ile":1,"szansa":60},{"co":"ruda_zelaza","ile":1,"szansa":40},{"co":"mikstura","ile":1,"szansa":20}],"kozica":[{"co":"rog_kozicy","ile":1,"szansa":55},{"co":"mikstura","ile":1,"szansa":4}],"szpon_stepowy":[{"co":"pazur_szpona","ile":1,"szansa":60},{"co":"mikstura","ile":1,"szansa":5}],"sep":[{"co":"pioro_sepa","ile":2,"szansa":70},{"co":"mikstura","ile":1,"szansa":3}],"sniezny_wilk":[{"co":"futro_sniezne","ile":1,"szansa":55},{"co":"kiel","ile":1,"szansa":30},{"co":"mikstura","ile":1,"szansa":3}],"waz_pnaczowy":[{"co":"skora_weza","ile":1,"szansa":60},{"co":"mikstura","ile":1,"szansa":3}],"trzcinowy_lowca":[{"co":"luska_trzcinowa","ile":1,"szansa":65},{"co":"mikstura","ile":1,"szansa":6}],"krab_brzegowy":[{"co":"skorupa_kraba","ile":1,"szansa":60},{"co":"mikstura","ile":1,"szansa":3}],"szronowy_upior":[{"co":"szronowy_krysztal","ile":1,"szansa":55},{"co":"mikstura","ile":1,"szansa":10}],"krasnolud_wartownik":[{"co":"zloto","ile":12,"szansa":90},{"co":"zebatki","ile":1,"szansa":30},{"co":"mikstura","ile":1,"szansa":5},{"co":"los_zelazny_helm","ile":1,"szansa":4}],"krasnolud_kusznik":[{"co":"zloto","ile":10,"szansa":90},{"co":"belty","ile":8,"szansa":45},{"co":"mikstura","ile":1,"szansa":5}],"krasnolud_majster":[{"co":"zloto","ile":40,"szansa":100},{"co":"zebatki","ile":2,"szansa":70},{"co":"sprezyna","ile":1,"szansa":25},{"co":"mikstura","ile":1,"szansa":30},{"co":"los_kolczuga","ile":1,"szansa":6}],"rabus_zabijaka":[{"co":"zloto","ile":12,"szansa":90},{"co":"lont","ile":1,"szansa":20},{"co":"mikstura","ile":1,"szansa":5},{"co":"los_skorzany_helm","ile":1,"szansa":4}],"rabus_rewolwerowiec":[{"co":"zloto","ile":10,"szansa":90},{"co":"naboje","ile":6,"szansa":45},{"co":"luska_naboju","ile":2,"szansa":50},{"co":"mikstura","ile":1,"szansa":5}],"rabus_dynamitard":[{"co":"zloto","ile":40,"szansa":100},{"co":"lont","ile":2,"szansa":70},{"co":"sprezyna","ile":1,"szansa":20},{"co":"mikstura","ile":1,"szansa":30},{"co":"los_skorzana_zbroja","ile":1,"szansa":6}],"rabus_herszt":[{"co":"zloto","ile":120,"szansa":100},{"co":"parowa_ostroga","ile":1,"szansa":100},{"co":"mikstura","ile":2,"szansa":100},{"co":"diament","ile":1,"szansa":5}],"kajman_straznik":[{"co":"zloto","ile":12,"szansa":90},{"co":"luska_kajmana","ile":1,"szansa":45},{"co":"mikstura","ile":1,"szansa":5},{"co":"los_skorzana_zbroja","ile":1,"szansa":3}],"kajman_harpunnik":[{"co":"zloto","ile":10,"szansa":90},{"co":"zab_kajmana","ile":1,"szansa":50},{"co":"strzaly","ile":8,"szansa":30},{"co":"mikstura","ile":1,"szansa":5}],"kajman_mulowy":[{"co":"zloto","ile":40,"szansa":100},{"co":"luska_kajmana","ile":2,"szansa":70},{"co":"zab_kajmana","ile":2,"szansa":50},{"co":"mikstura","ile":1,"szansa":30},{"co":"los_kolczuga","ile":1,"szansa":5}],"kajman_stary":[{"co":"zloto","ile":125,"szansa":100},{"co":"zloty_kiel_kajmana","ile":1,"szansa":100},{"co":"mikstura","ile":2,"szansa":100},{"co":"diament","ile":1,"szansa":5}],"krasnolud_wodz":[{"co":"zloto","ile":120,"szansa":100},{"co":"zarowy_tryb","ile":1,"szansa":100},{"co":"mikstura","ile":2,"szansa":100},{"co":"diament","ile":1,"szansa":5}],"goracznik":[{"co":"zarzacy_wegielek","ile":1,"szansa":60},{"co":"wegiel","ile":1,"szansa":40},{"co":"mikstura","ile":1,"szansa":6}],"borowy":[{"co":"galazka_borowego","ile":1,"szansa":100},{"co":"zywica","ile":3,"szansa":100},{"co":"mikstura","ile":1,"szansa":100}],"baba_wodna":[{"co":"plotno_baby_wodnej","ile":1,"szansa":100},{"co":"perla_bagna","ile":1,"szansa":50},{"co":"mikstura","ile":1,"szansa":100}],"poludnica":[{"co":"sierp_poludnicy","ile":1,"szansa":100},{"co":"mikstura","ile":1,"szansa":100}],"licho":[{"co":"oko_licha","ile":1,"szansa":100},{"co":"mikstura","ile":1,"szansa":100}],"skrzyniak":[{"co":"zab_skrzyniaka","ile":1,"szansa":100},{"co":"zloto","ile":30,"szansa":100},{"co":"zloto","ile":25,"szansa":70},{"co":"mikstura","ile":1,"szansa":40},{"co":"los_zelazny_helm","ile":1,"szansa":8},{"co":"los_kolczuga","ile":1,"szansa":5},{"co":"diament","ile":1,"szansa":2}],"upior":[{"co":"zloto","ile":60,"szansa":100},{"co":"zloto","ile":40,"szansa":70},{"co":"mikstura","ile":1,"szansa":50},{"co":"los_stalowy","ile":1,"szansa":10},{"co":"los_zelazny_helm","ile":1,"szansa":10},{"co":"los_kolczuga","ile":1,"szansa":8},{"co":"diament","ile":1,"szansa":2}]},
  "zwierzeta": ["wilk","warg","koziol","szczur","szczurzy_krol","kopacz","stary_kopacz","pajak","tkaczka","rdzawiec","gacek","dachowiec","niedzwiedz","stary_niedzwiedz","bagniak","szeroki_bagniak","dzik","piaskowy_szczypiec","duzy_szczypiec","pniak","gekon_cierniowy","jezozwierz","kamiennik","kozica","szpon_stepowy","sep","sniezny_wilk","waz_pnaczowy","trzcinowy_lowca","krab_brzegowy"],
  "przedmioty": ["rower","hulajnoga_parowa","miecz_rekruta","luk_rekruta","luk_marcina","rozdzka_szkolna","kapelusz_szkolny","kijek","kilof","siekiera","zelazny","miecz_mosiezny","prosty_miecz_2h","topor_drwalski","mlot_kowalski","buzdygan","kamien_na_sznurku","miecz_dwureczny","topor_dwureczny","mlot_dwureczny","mlot_burzowy","rope_dart","stalowy","szabla_hartowana","rycerski","karabela_damascenska","szklany_miecz","luk","luk_refleksyjny","dlugi_luk","kusza","pistolet_parowy","rozdzka","kostur_krysztalowy","kula","ksiega","ksiega_grimuar","kolczan_lowcy","kolczan_zloty","tarcza_drewniana","tarcza_okuta","kosciany_helm","kosciana_zbroja","skorzana_zbroja","kolczuga","skorzany_helm","zelazny_helm","helm_rogaty","kapelusz","czapka_maga","korona","skorzane_buty","zelazne_buty","swietlisty","excalibur","podkowa_szczescia","gromowladny","gwizdek_maszynisty","kluczyk_nakrecacz","kieszonkowy_chronometr","cukierniczy_cylinder","pioro_trybunalu","zegarek_czeladnika","filtr_aetherowy","klasztorny_pochlaniacz","plaszcz_cechmistrza","karabin_trybunal","latarenka_blon","naszyjnik_swietlikow","serce_arkionu","szczurzy_naszyjnik","kocie_oko","zebaty_bieg","rdzawy_napiersnik","zawor_golema","zlota_pilka","buty_biegacza","paczek","hamburger","kijek_jakosc0","kijek_jakosc2","kijek_jakosc3","kijek_jakosc4","zelazny_jakosc0","zelazny_jakosc2","zelazny_jakosc3","zelazny_jakosc4","stalowy_jakosc0","stalowy_jakosc2","stalowy_jakosc3","stalowy_jakosc4","skorzana_zbroja_jakosc0","skorzana_zbroja_jakosc2","skorzana_zbroja_jakosc3","skorzana_zbroja_jakosc4","kolczuga_jakosc0","kolczuga_jakosc2","kolczuga_jakosc3","kolczuga_jakosc4","skorzany_helm_jakosc0","skorzany_helm_jakosc2","skorzany_helm_jakosc3","skorzany_helm_jakosc4","zelazny_helm_jakosc0","zelazny_helm_jakosc2","zelazny_helm_jakosc3","zelazny_helm_jakosc4","skorzane_buty_jakosc0","skorzane_buty_jakosc2","skorzane_buty_jakosc3","skorzane_buty_jakosc4","zelazne_buty_jakosc0","zelazne_buty_jakosc2","zelazne_buty_jakosc3","zelazne_buty_jakosc4"],
  "rodziny": {"kaftan_lowcy":["kaftan_lowcy_jakosc0","kaftan_lowcy","kaftan_lowcy_jakosc2","kaftan_lowcy_jakosc3","kaftan_lowcy_jakosc4"],"kijek":["kijek_jakosc0","kijek","kijek_jakosc2","kijek_jakosc3","kijek_jakosc4"],"zelazny":["zelazny_jakosc0","zelazny","zelazny_jakosc2","zelazny_jakosc3","zelazny_jakosc4"],"stalowy":["stalowy_jakosc0","stalowy","stalowy_jakosc2","stalowy_jakosc3","stalowy_jakosc4"],"skorzana_zbroja":["skorzana_zbroja_jakosc0","skorzana_zbroja","skorzana_zbroja_jakosc2","skorzana_zbroja_jakosc3","skorzana_zbroja_jakosc4"],"kolczuga":["kolczuga_jakosc0","kolczuga","kolczuga_jakosc2","kolczuga_jakosc3","kolczuga_jakosc4"],"skorzany_helm":["skorzany_helm_jakosc0","skorzany_helm","skorzany_helm_jakosc2","skorzany_helm_jakosc3","skorzany_helm_jakosc4"],"zelazny_helm":["zelazny_helm_jakosc0","zelazny_helm","zelazny_helm_jakosc2","zelazny_helm_jakosc3","zelazny_helm_jakosc4"],"skorzane_buty":["skorzane_buty_jakosc0","skorzane_buty","skorzane_buty_jakosc2","skorzane_buty_jakosc3","skorzane_buty_jakosc4"],"zelazne_buty":["zelazne_buty_jakosc0","zelazne_buty","zelazne_buty_jakosc2","zelazne_buty_jakosc3","zelazne_buty_jakosc4"]},
  "premie": {"glut":[{"co":"jablko","ile":5},{"co":"skorzany_helm_jakosc3","ile":1}],"bandyta":[{"co":"drewno","ile":1},{"co":"kamien_na_sznurku","ile":1}],"kopacz":[{"co":"ruda_zelaza","ile":1},{"co":"zloty_pazur","ile":1}],"wilk":[{"co":"kiel","ile":1},{"co":"futro_sniezne","ile":5}],"szczur":[{"co":"szczurzy_zab","ile":2},{"co":"ogon_krola","ile":1}]},
  "przywolani": ["szczur","driada","bagniak","krasnolud_wartownik","rabus_zabijaka","kajman_straznik","wilk","blob"],
  "szefowie": ["herszt","wielki_herszt","upior","krasnolud_wodz","wielki_herszt","rabus_herszt","kajman_stary"],
  "bandyci": ["prosty_miecz_2h","topor_drwalski","mlot_kowalski","buzdygan","kamien_na_sznurku"],
  "kosci": ["kosciany_helm","kosciana_zbroja"],
  "sprzet": ["prosty_miecz_2h","topor_drwalski","mlot_kowalski","buzdygan","kamien_na_sznurku","kosciany_helm","kosciana_zbroja"],
  "skrzynia": {"krypta":150,"podziemia":110,"jaskinia":320,"kopalnia":280,"dom":90},
  "scenka": {"zaplecze":30,"studzienka":22,"komorki":24,"rog":26,"zagroda":24,"sad":20,"miedza":30,"nora":34},
  "sklady": {"zaplecze":{"kind":"bandyta","ile":[2,3],"elita":"herszt"},"studzienka":{"kind":"szczur","ile":[3,5],"elita":"szczurzy_krol"},"komorki":{"kind":"kopacz","ile":[2,3],"elita":"stary_kopacz"},"rog":{"kind":"bandyta","ile":[2,3],"elita":"herszt"},"zagroda":{"kind":"glut","ile":[3,4],"domieszka":"kopacz","elita":"wielki_glut"},"sad":{"kind":"glut","ile":[2,4],"elita":"wielki_glut"},"miedza":{"kind":"wilk","ile":[2,3],"elita":"warg"},"nora":{"kind":"wilk","ile":[2,3],"elita":"warg"}},
  "ulica": 15,
  "gang": {"Banda":40,"Mały gang":60,"Wielki gang":250,"Grupka":15},
  "smok": {},
  "fort": {"wyzwolenie":420,"sklad":90,"maszyna":140},
  "pokoj": 220,
  "czasy": {"ulica":30,"scenka":60,"lowisko":15,"szef":360,"legenda":1440,"loch":120,"skrzynia":1440},
  "liderzy": {"glut":"wielki_glut","bandyta":"herszt","kopacz":"stary_kopacz","wilk":"warg","szczur":"szczurzy_krol"}
  } $dane$::jsonb
-- END CATALOG
$function$;

-- md5(prosrc) 85697e0d933fd49d88c564dda3cf2ed7
CREATE OR REPLACE FUNCTION exp1129.baza_walki(katalog jsonb, panel jsonb, kind text, p integer)
 RETURNS bigint
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'pg_catalog'
AS $function$
declare
  b bigint := coalesce((panel->kind->>'exp')::bigint,(katalog->'exp'->>kind)::bigint);
  mnoz double precision := (array[1,4.0::float8/3,2,2.25,2.5,2.75])[least(p,6)];
begin
  if (katalog->'exp' ? kind and b>=0 and p between 1 and 100) is not true then
    raise exception 'Nieznany przeciwnik lub piętro';
  end if;
  if b=0 or p=1 then return b; end if;
  return greatest(5,exp1129.zaokr_walki(b*mnoz/5)*5);
end
$function$;

-- md5(prosrc) 7f3f659a0cd8a2d7acf39d1708741899
CREATE OR REPLACE FUNCTION exp1129.lup_walki(katalog jsonb, panel jsonb, kind text, straznik boolean, seed bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE STRICT
 SET search_path TO 'pg_catalog'
AS $function$
declare
  zwierze boolean:=katalog->'zwierzeta' ? kind;
  lista jsonb := panel->kind->'lup';
  wynik jsonb := 'null';
  w jsonb;
  co text;
  ile integer;
  szansa double precision;
  q integer;
  r double precision;
  n integer:=0;
  pula jsonb;
  rodzina jsonb;
  kolejka text[];
  ilosci jsonb;
  przedmiot text;
begin
  if coalesce(jsonb_array_length(lista),0)=0 then lista:=katalog->'lup'->kind; end if;
  for w in select value from jsonb_array_elements(lista) loop
    co:=w->>'co';
    ile:=exp1129.zaokr_walki((w->>'ile')::float8);
    szansa:=(w->>'szansa')::float8;
    if co is null or ile is null or ile<=0 or szansa is null or szansa<0 then continue; end if;
    if zwierze and (co='zloto' or left(co,4)='los_' or katalog->'przedmioty' ? co) then continue; end if;
    if wynik='null'::jsonb then wynik:='[]'; end if;
    n:=n+1;
    if exp1129.rzut(seed,n)*100>=szansa then continue; end if;
    rodzina:=case when left(co,4)='los_' then katalog->'rodziny'->substr(co,5) end;
    if rodzina is null then
      wynik:=wynik||jsonb_build_object('co',co,'ile',ile);
      continue;
    end if;
    kolejka:='{}'; ilosci:='{}';
    for i in 1..ile loop
      n:=n+1; r:=exp1129.rzut(seed,n)*100;
      q:=case when r<21 then 0 when r<43 then 1 when r<68 then 2 when r<90 then 3 else 4 end;
      przedmiot:=rodzina->>q;
      if not (ilosci ? przedmiot) then kolejka:=array_append(kolejka,przedmiot); end if;
      ilosci:=ilosci||jsonb_build_object(przedmiot,coalesce((ilosci->>przedmiot)::integer,0)+1);
    end loop;
    foreach przedmiot in array kolejka loop
      wynik:=wynik||jsonb_build_object('co',przedmiot,'ile',ilosci->przedmiot);
    end loop;
  end loop;
  if zwierze then return wynik; end if;
  r:=exp1129.rzut(seed,n+1);
  if straznik or katalog->'szefowie' ? kind then
    if r<0.20 then pula:=katalog->'sprzet';
    else
      pula:=case when r>=0.85 then '["stalowy","kolczuga","zelazny_helm","zelazne_buty"]'::jsonb
             else '["zelazny","skorzana_zbroja","skorzany_helm","skorzane_buty","kaftan_lowcy"]'::jsonb end;
      q:=case when r<0.50 then 1 when r<0.85 then 2 when r<0.97 then 3 else 4 end;
    end if;
  elsif kind in ('bandyta','rabus_zabijaka','rabus_rewolwerowiec','rabus_dynamitard') and r<0.03 then
    pula:=katalog->'bandyci';
  elsif kind='szkielet' and r<0.02 then pula:=katalog->'kosci';
  end if;
  if pula is not null then
    przedmiot:=pula->>floor(exp1129.rzut(seed,n+2)*jsonb_array_length(pula))::int;
    if r>=0.20 then przedmiot:=coalesce(katalog->'rodziny'->przedmiot->>q,przedmiot); end if;
    if wynik='null'::jsonb then wynik:='[]'; end if;
    wynik:=wynik||jsonb_build_object('co',przedmiot,'ile',1);
  end if;
  return wynik;
end
$function$;

-- md5(prosrc) db83d616050ae77d34277397d2385e41
CREATE OR REPLACE FUNCTION exp1129.premia_fali(gatunek text, k text, cykl text, fala integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE STRICT
 SET search_path TO 'pg_catalog'
AS $function$
declare
  para jsonb:=exp1129.katalog_walki()->'premie'->gatunek;
  los float8;
begin
  if para is null or fala not between 2 and 5 then raise exception 'Nieznana premia grupy'; end if;
  if fala in (2,4) then los:=exp1129.rzut(exp1129.ziarno_lupu(k,cykl,'fala'||fala),1); end if;
  if fala=2 and los>=0.5 then return '[]'; end if;
  if fala=5 or (fala=4 and los<0.20) then return para; end if;
  return jsonb_build_array(para->0);
end
$function$;

-- md5(prosrc) 30f7afbc6082d307b5f0347681700b2e
CREATE OR REPLACE FUNCTION exp1129.fale_walki(k text, w jsonb, przeslane jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'pg_catalog'
AS $function$
declare
  klucz jsonb:=k::jsonb;
  m jsonb:=przeslane->'fale';
  premie jsonb:=coalesce(w->'premie','{}');
  s jsonb:=m#>'{zapis,stan}';
  st jsonb:=w#>'{fale,zapis,stan}';
  f integer:=(s->>'fala')::int;
  r integer:=(s->>'ranga')::int;
  o jsonb;
  ids text[]:='{}';
  zmarli jsonb:='["pierwsza"]';
  liczby integer[]:=array[(w#>>'{liczby,1}')::int,4,5,6,6];
  idx integer;
  j integer;
  n integer;
  id text;
  gotowka jsonb:=w->'wyplaty';
begin
  if m is null then
    if przeslane ? 'premie' then raise exception 'Brak fali dla premii'; end if;
    return w;
  end if;
  if (klucz->>0 in ('ulica','scenka')
      and jsonb_build_array(m#>>'{m,zrodlo}',m#>>'{m,mapa}',m#>>'{m,id}')=klucz
      and jsonb_build_array(s#>>'{klucz,zrodlo}',s#>>'{klucz,mapa}',s#>>'{klucz,id}')=klucz
      and m#>>'{m,gatunek}' in ('glut','bandyta','kopacz','szczur','wilk')
      and (case when klucz->>0='ulica' then m#>>'{m,gatunek}'=w->>'gatunek'
           else exists(select from jsonb_each_text(w->'warianty') t where t.value=m#>>'{m,gatunek}') end)
      and coalesce(jsonb_typeof(m#>'{m,podZiemia}'),'boolean')='boolean' and jsonb_typeof(m->'ziarno')='string'
      and jsonb_typeof(m#>'{zapis,nr}')='number' and (m#>>'{zapis,nr}')::bigint>=1
      and jsonb_typeof(m#>'{zapis,rozliczeni}')='number'
      and jsonb_typeof(s->'fala')='number' and jsonb_typeof(s->'ranga')='number'
      and jsonb_typeof(s->'pozostaloMs')='number'
      and s#>'{srodek,x}'=m#>'{m,x}' and s#>'{srodek,y}'=m#>'{m,y}'
      and jsonb_typeof(m#>'{m,x}')='number' and jsonb_typeof(m#>'{m,y}')='number'
      and jsonb_typeof(s->'ocalali')='array' and jsonb_typeof(s->'polegli')='array'
      and jsonb_typeof(s->'nagrody')='array' and jsonb_typeof(s->'blokada')='boolean'
      and (s->>'pozostaloMs')::float8 between 0 and 5000 and f between 1 and 5
      and r between greatest(1,f-1) and f and (s->'oczekuje'='null'::jsonb or (s->>'oczekuje')::int=f+1 and f<5)
      and (case when (s->>'blokada')::bool then
                s->>'powod' in ('odwrot','porazka','zwyciestwo') and s->'oczekuje'='null'::jsonb
                and (s->>'pozostaloMs')::float8=0 and (r=f or s->>'powod'='odwrot')
                and (s->>'powod'<>'zwyciestwo' or (f=5 and s->'ocalali'='[]'::jsonb))
              else s->'powod'='null'::jsonb and r=f end)
      and (not (w ? 'fale') or (w#>'{fale,ziarno}'=m->'ziarno' and (w#>'{fale,m}')-'podZiemia'=(m->'m')-'podZiemia'
        and (m#>>'{zapis,nr}')::bigint>=(w#>>'{fale,zapis,nr}')::bigint
        and f>=(st->>'fala')::int and (not (st->>'blokada')::bool or
             ((s->>'blokada')::bool and f=(st->>'fala')::int and r=(st->>'ranga')::int and s->'powod'=st->'powod'))))) is not true
    then raise exception 'Niespójny stan fal'; end if;
  for o in select value from jsonb_array_elements(s->'ocalali') loop
    if (jsonb_typeof(o->'hp')='number' and jsonb_typeof(o->'maxHp')='number' and (o->>'hp')::float8>0 and (o->>'hp')::float8<=(o->>'maxHp')::float8
        and (o->>'id') ~ ('^'||f||'/[0-5]$') and not (w->'wyplaty' ? (o->>'id'))
        and not ((o->>'id')=any(ids))) is not true then raise exception 'Niespójny stan ocalałych'; end if;
    ids:=array_append(ids,o->>'id');
  end loop;
  -- Wave one is represented by a single completion token. Later waves
  -- partition their slots between paid kills and the current survivors.
  if liczby[1] is null then raise exception 'Brak pierwszej fali'; end if;
  -- Fala II: 3–6 sztuk. Liczbę ustala pierwsza nagroda, a przed nią lista stojących wrogów.
  if f>=2 then
    liczby[2]:=coalesce((w#>>'{liczby,2}')::int,cardinality(ids));
    if (liczby[2] between 3 and 6) is not true then raise exception 'Nieprawidłowa druga fala'; end if;
  end if;
  for j in 1..f loop
    for idx in 0..liczby[j]-1 loop
      id:=j||'/'||idx;
      if gotowka ? id then
        if j>1 then zmarli:=zmarli||to_jsonb(id); end if;
      elsif j=f and j>1 and id=any(ids) then ids:=array_remove(ids,id);
      else raise exception 'Niepełna fala lub utracony ocalały'; end if;
    end loop;
  end loop;
  n:=jsonb_array_length(s->'nagrody');
  if (cardinality(ids)=0 and s->'polegli' @> zmarli
      and jsonb_array_length(s->'polegli')=jsonb_array_length(zmarli)
      and (m#>>'{zapis,rozliczeni}')::int between 1 and jsonb_array_length(zmarli)
      and n between greatest(1,f-1) and f
      and (n<>f or s->'ocalali'='[]'::jsonb)
      and (s->'oczekuje'='null'::jsonb or n=f)
      and (s->'oczekuje'<>'null'::jsonb or (s->>'pozostaloMs')::float8=0)) is not true then
    raise exception 'Niezgodne rozliczenie fali'; end if;
  for j in 1..n loop
    o:=s->'nagrody'->(j-1);
    if (o->'fala'=to_jsonb(j) and o->'ranga'=to_jsonb(case when j=f then r else j end)
        and o->'odebrana'='true'::jsonb) is not true then
      raise exception 'Nieprawidłowa nagroda fali'; end if;
    if j>1 and j=(o->>'ranga')::int and not (premie ? j::text) then
      premie:=premie||jsonb_build_object(j::text,exp1129.premia_fali(m#>>'{m,gatunek}',k,w->>'cykl',j));
    end if;
  end loop;
  if premie is distinct from coalesce(przeslane->'premie','{}') then
    raise exception 'Niezgodna premia fali'; end if;
  if premie<>'{}'::jsonb then w:=w||jsonb_build_object('premie',premie); end if;
  if exists (select from jsonb_array_elements(st->'nagrody') poprzednia
      where poprzednia->'odebrana'='true'::jsonb and not (s->'nagrody' @> jsonb_build_array(poprzednia)))
    then raise exception 'Powtórne przyznanie nagrody fali'; end if;
  return w || jsonb_build_object('fale',m);
end
$function$;

-- md5(prosrc) d48cb1f0ea3d4e6f70d771003708139b
CREATE OR REPLACE FUNCTION exp1129.rozlicz_cel(stan jsonb, ruch jsonb, meta jsonb, generacja text, teraz_ms bigint, xp bigint, katalog jsonb, panel jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog'
AS $function$
declare
  a jsonb:=ruch->'a';
  k text:=a->>'k';
  klucz jsonb:=k::jsonb;
  typ text:=klucz->>0;
  mapa text:=klucz->>1;
  miejsce text:=klucz->>2;
  cykl text:=ruch->>'cykl';
  kind text:=a->>'kind';
  i int:=(a->>'i')::int;
  ile int:=(a->>'ile')::int;
  f int:=coalesce((a->>'fala')::int,1);
  r int:=coalesce((a->>'ranga')::int,f);
  p int:=coalesce((a->>'pietro')::int,1);
  mnoz float8:=coalesce((a->>'mnoznik')::float8,1);
  straznik boolean:=coalesce((a->>'straznik')::bool,false);
  ukryty boolean:=coalesce((a->>'ukryty')::bool,false);
  grupa boolean:=typ in ('ulica','scenka');
  id text:=case when kind='!final' then 'final' else f||'/'||i end;
  baza bigint;
  suma bigint;
  bonus bigint:=0;
  gotowka jsonb;
  liczby jsonb;
  lup jsonb:='null';
  gatunek text;
  d int;
  prog int;
  src numeric;
  klasa integer;
  nr_pietra integer;
  warianty jsonb;
  rodzaj_lochu text;
begin
  if (length(k) between 1 and 2048 and length(mapa)>0 and length(miejsce)>0
      and k=to_json(array[typ,mapa,miejsce])::text and katalog->'czasy' ? typ
      and length(cykl) between 1 and 80 and kind<>'' and ile between 1 and 4096 and i between 0 and ile-1
      and f between 1 and (case when grupa then 5 else 1 end) and r between greatest(1,f-1) and f
      and p between 1 and 100 and (p=1 or typ in ('loch','skrzynia'))
      and (mnoz=1 or (typ in ('szef','lowisko') and mnoz in (1.15,1.3)))
      and (not straznik or typ='loch') and (not ukryty or typ='skrzynia')
      and jsonb_typeof(a->'i')='number' and jsonb_typeof(a->'ile')='number'
      and jsonb_typeof(ruch->'lup')='string') is not true then raise exception 'Błędny cel'; end if;
  if kind='smok' and katalog->'smok'='{}'::jsonb then raise exception 'Wyłączone smoki'; end if;
  if stan is null then
    if not starts_with(cykl,generacja||'-') or substr(cykl,length(generacja)+2)!~'^[1-9][0-9]*$'
      then raise exception 'Błędna generacja cyklu'; end if;
    stan:=jsonb_build_object('cykl',cykl,'wyplaty','{}'::jsonb,'liczby','{}'::jsonb);
  elsif stan->>'cykl' is distinct from cykl then raise exception 'Spotkanie trwa';
  end if;
  gotowka:=stan->'wyplaty';
  liczby:=stan->'liczby';
  if gotowka ? id then raise exception 'Powtórzona nagroda'; end if;
  if f>1 or kind='!final' then
    prog:=greatest(1,f-1);
    if not (liczby ? prog::text) or exists(select from generate_series(0,(liczby->>prog::text)::int-1) idx
       where not (gotowka ? (prog||'/'||idx))) then raise exception 'Niepełna poprzednia fala'; end if;
  end if;
  if kind<>'!final' and liczby ? f::text and (liczby->>f::text)::int<>ile then
    raise exception 'Zmiana składu';
  end if;
  -- Multiple scenarios share a leader. Keep only the possible variants
  -- given the paid positions so far, even if the kills came out of order.
  if grupa and f=1 then
    gatunek:=meta#>>'{m,gatunek}';
    if typ='ulica' and kind<>'!final' then
      if kind not in ('glut','wilk') or ile>4 or coalesce(stan->>'gatunek',kind)<>kind
         or coalesce(gatunek,kind)<>kind then raise exception 'Nieprawidłowa grupa uliczna'; end if;
      stan:=stan||jsonb_build_object('gatunek',kind);
    elsif typ='scenka' then
      select jsonb_object_agg(t.key,t.value->'kind') into warianty from jsonb_each(katalog->'sklady') t
        where (not (stan ? 'warianty') or stan->'warianty' ? t.key)
          and (gatunek is null or t.value->>'kind'=gatunek)
          and case when kind='!final' then t.key=a->>'scenka' else
            ile between 1+(t.value#>>'{ile,0}')::int and 1+(t.value#>>'{ile,1}')::int
            and kind=(case when i=0 then t.value->>'elita' when i%2=0 and t.value ? 'domieszka'
                       then t.value->>'domieszka' else t.value->>'kind' end) end;
      if warianty is null then raise exception 'Nieprawidłowy skład scenki'; end if;
      stan:=stan||jsonb_build_object('warianty',warianty);
    end if;
  end if;
  if typ='loch' or (typ='skrzynia' and left(kind,1)<>'!') then
    if miejsce<>(case when typ='loch' then 'pietro' else 'skarb' end)
      or mapa !~ '^loch:(piec:|sklad:|kotly:|prolog:|misja:)?(krypta|podziemia|jaskinia|kopalnia|dom):[0-9]+:-?[0-9.]+:-?[0-9.]+(:h[1-3][cbkra][1-4][01](:g[1-4])?(:m)?)?(:k[mdw])?(:p[0-6])?$'
      then raise exception 'Nieznane wnętrze'; end if;
    rodzaj_lochu:=substring(mapa from '^loch:(?:piec:|sklad:|kotly:|prolog:|misja:)?(krypta|podziemia|jaskinia|kopalnia|dom):');
    klasa:=substring(mapa from ':h([1-3])')::integer;
    nr_pietra:=coalesce(substring(mapa from ':p([0-6])$')::integer,1);
    if klasa is not null then
      if rodzaj_lochu<>'dom' or nr_pietra>substring(mapa from ':h[1-3][cbkra]([1-4])')::int
         or (nr_pietra=0 and mapa !~ ':h[1-3][cbkra][1-4]1')
         or (mapa ~ ':g[1-4]' and nr_pietra<>0)
         then raise exception 'Nieznany poziom domu'; end if;
      klasa:=klasa + case when mapa like '%:h%:m%' then 0
                           when nr_pietra=0 then 1+coalesce(substring(mapa from ':g([1-4])')::int,0)
                           else 2*(nr_pietra-1) end;
    end if;
    if p<>coalesce(klasa,nr_pietra)
       or (ukryty and (nr_pietra<>6 or rodzaj_lochu not in ('krypta','podziemia')))
       or (mapa ~ '^loch:(piec|sklad|kotly|prolog|misja):' and nr_pietra<>1)
       or (rodzaj_lochu in ('kopalnia','jaskinia') and nr_pietra>
         (case substring(mapa from ':k([mdw])(:p[0-6])?$') when 'm' then 1 when 'd' then 6 when 'w' then 5 else 3 end))
       then raise exception 'Nieprawidłowa klasa piętra'; end if;
  end if;
  if kind in ('!fort','!fortSklad','!fortMaszyna') then
    if typ<>(case when kind='!fort' then 'szef' else 'skrzynia' end) or ile<>1
       or not starts_with(miejsce,substr(kind,2)||':') then raise exception 'Nieznany fort'; end if;
    suma:=(katalog->'fort'->>(case kind when '!fort' then 'wyzwolenie' when '!fortSklad' then 'sklad' else 'maszyna' end))::bigint;
  elsif typ='skrzynia' then
    if ile<>1 or not (katalog->'skrzynia' ? kind)
       or kind<>(case when mapa ~ ':g[1-4](:k[mdw])?:p0$' then 'jaskinia' else rodzaj_lochu end)
       then raise exception 'Nieznana skrzynia'; end if;
    suma:=exp1129.zaokr_walki((katalog->'skrzynia'->>kind)::float8*(1+0.25::float8*(p-1))*(case when ukryty then 2 else 1 end));
  elsif kind in ('!legenda','!pokoj') then
    if typ<>'legenda' or ile<>1 then raise exception 'Nieznana legenda'; end if;
    suma:=case when kind='!pokoj' then (katalog->>'pokoj')::bigint else 0 end;
  else
    if kind='!final' then
      if not grupa or f<>1 or i<>0 or ile<>1 then raise exception 'Nieznany finał'; end if;
      baza:=case when typ='ulica' then (katalog->>'ulica')::bigint else (katalog->'scenka'->>(a->>'scenka'))::bigint end;
      if baza is null then raise exception 'Nieznana scenka'; end if;
    else
      if f>1 then
        gatunek:=meta#>>'{m,gatunek}';
        if (katalog->'liderzy' ? gatunek
          and (meta#>>'{zapis,stan,fala}')::int>=f
          and (r=f or ((meta#>>'{zapis,stan,fala}')::int=f and (meta#>>'{zapis,stan,ranga}')::int=r))
          and (not (stan ? 'obnizona') or (stan->>'obnizona')::int=r)
          and (case when f=2 then ile between 3 and 6 else ile=(array[0,0,5,6,6])[f] end)
          and kind=(case when i=0 and f=5 then katalog->'liderzy'->>gatunek else gatunek end)
          and (not coalesce((stan#>>'{fale,zapis,stan,blokada}')::boolean,false)
             or ((stan#>>'{fale,zapis,stan,fala}')::int=f and (stan#>>'{fale,zapis,stan,ranga}')::int=r)))
          is not true then raise exception 'Nieprawidłowy skład posiłków'; end if;
        if r<f then stan:=stan||jsonb_build_object('obnizona',r); end if;
      elsif typ='legenda' and (ile<>1 or kind not in ('borowy','baba_wodna','poludnica','licho'))
        then raise exception 'Nieprawidłowa grupa'; end if;
      baza:=exp1129.baza_walki(katalog,panel,kind,p);
      lup:=exp1129.lup_walki(katalog,panel,kind,straznik,exp1129.ziarno_lupu(k,cykl,id));
    end if;
    d:=exp1129.poziom(xp) - case when grupa then (array[4,6,9,13,16])[r]
        when typ='loch' then 8+3*(p-1) when typ='lowisko' then 7 else 18 end;
    prog:=case when d<=3 then 100 when d<=5 then 85 when d<=7 then 65 when d<=9 then 45 when d<=12 then 25 else 10 end;
    suma:=case when baza=0 then 0 else greatest(1,exp1129.zaokr_walki(baza*mnoz*r/f*prog/100)) end;
  end if;
  suma:=party_d02_private.earned147(suma,generacja,'ruchy',(ruch->>'nr')::bigint,kind);
  gotowka:=gotowka||jsonb_build_object(id,suma);
  if not (liczby ? f::text) then liczby:=liczby||jsonb_build_object(f::text,ile); end if;
  if typ='loch' and not (gotowka ? 'bonus')
      and not exists(select from generate_series(0,ile-1) idx where not (gotowka ? ('1/'||idx))) then
    select sum(value::bigint) into src from jsonb_each_text(gotowka);
    bonus:=case when src>0 then greatest(1,round(src/4)) else 0 end;
    gotowka:=gotowka||jsonb_build_object('bonus',bonus);
  end if;
  if (ruch->>'lup')::jsonb is distinct from lup or ruch->'suma' is distinct from to_jsonb(suma+bonus)
    then raise exception 'Niezgodny łup lub EXP'; end if;
  return stan||jsonb_build_object('liczby',liczby,'wyplaty',gotowka,'doMs',teraz_ms+(katalog->'czasy'->>typ)::bigint*60000);
end
$function$;

-- md5(prosrc) 1fa1f892c047fe2d5cc21b55d6ee2b6b
CREATE OR REPLACE FUNCTION exp1129.sprawdz_walke(stary jsonb, nowy jsonb, stare_exp bigint, nowe_exp bigint, nagrody_misji bigint, wiek integer, teraz_ms bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog'
AS $function$
declare
  st jsonb:=stary->'swiat';
  s jsonb:=nowy->'swiat';
  nr bigint:=(st->>'nr')::bigint;
  nx bigint:=coalesce((st->>'nrExtra')::bigint,0);
  gen text:=st->>'generacja';
  b bigint:=(st->>'pozaWalka')::bigint;
  x bigint:=stare_exp;
  misje bigint:=nagrody_misji;
  wpis record;
  akcja jsonb;
  ile bigint;
  kwota bigint;
  typ text;
  kind text;
  p integer;
  mnoz float8;
  k text;
  w jsonb;
  katalog jsonb;
  panel jsonb:='{}';
  dane jsonb;
  liczniki jsonb:='{}';
  licznik text;
  doplaty integer:=0;
  delta bigint;
  ruchy integer:=jsonb_array_length(s->'ruchy');
  dodatki integer:=coalesce(jsonb_array_length(s->'extra'),0);
begin
  if (gen<>'' and gen=s->>'generacja' and nr>=0 and nx>=0 and x>=0 and misje>=0
      and jsonb_typeof(s->'dane')='object' and jsonb_typeof(s->'ruchy')='array'
      and jsonb_typeof(coalesce(s->'extra','[]'))='array' and jsonb_typeof(s->'pozaWalka')='number')
     is not true then raise exception 'Nieprawidłowy stan walki'; end if;
  select coalesce(jsonb_object_agg(t.key,t.value),'{}') into dane
    from jsonb_each(st->'dane') t where (t.value->>'doMs')::bigint>teraz_ms;
  if ruchy>0 or dodatki>0 then
    -- Reject a permuted or gapped journal before sorting the two streams.
    -- Acknowledged prefixes may still be included until a queued save returns.
    if exists(select from jsonb_array_elements(s->'ruchy') with ordinality t(e,ord)
        where (jsonb_typeof(e->'nr')='number' and (e->>'nr')::bigint>=1
          and (e->>'nr')::bigint=(s->>'nr')::bigint-ruchy+ord) is not true)
       or exists(select from (
          select e,ord,lag((e->>'po')::bigint,1,0::bigint) over(order by ord) as po
          from jsonb_array_elements(s->'extra') with ordinality t(e,ord)) t
        where (jsonb_typeof(e->'nr')='number' and jsonb_typeof(e->'po')='number' and (e->>'nr')::bigint>=1
          and (e->>'nr')::bigint=coalesce((s->>'nrExtra')::bigint,0)-dodatki+ord
          and (e->>'po')::bigint between po and (s->>'nr')::bigint) is not true)
      then raise exception 'Kolejność dziennika'; end if;
    katalog:=exp1129.katalog_walki();
    if to_regprocedure('public.game_stwory()') is not null then panel:=coalesce(public.game_stwory(),'{}'); end if;
  end if;
  for wpis in
    select * from (
      select value as zd, 0 as dodatkowy,(value->>'nr')::bigint as po,ord
          from jsonb_array_elements(s->'ruchy') with ordinality as ruch(value,ord)
          where (value->>'nr')::bigint>nr
      union all
      select value,1,(value->>'po')::bigint,ord
          from jsonb_array_elements(s->'extra') with ordinality as dod(value,ord)
          where (value->>'nr')::bigint>nx
    ) zdarzenia order by po,dodatkowy,ord
  loop
    ile:=(wpis.zd->>'inne')::bigint-b;
    if (ile between 0 and misje and jsonb_typeof(wpis.zd->'inne')='number') is not true then
      raise exception 'Niepotwierdzona zmiana EXP'; end if;
    misje:=misje-ile; b:=b+ile; x:=x+ile;
    licznik:=null;
    if wpis.dodatkowy=0 then
      nr:=nr+1;
      if wpis.po is distinct from nr then raise exception 'Kolejność ruchów'; end if;
      akcja:=wpis.zd->'a';
      k:=akcja->>'k';
      kind:=akcja->>'kind';
      w:=exp1129.rozlicz_cel(dane->k,wpis.zd,s->'dane'->k->'fale',gen,teraz_ms,x,katalog,panel);
      dane:=dane||jsonb_build_object(k,w);
      kwota:=(wpis.zd->>'suma')::bigint;
      if kind='!final' then licznik:=case when k::jsonb->>0='ulica' then 'gangs' else 'scenki' end;
      elsif left(kind,1)<>'!' and k::jsonb->>0<>'skrzynia' then licznik:='kills.'||kind;
      end if;
    else
      nx:=nx+1;
      if wpis.po is distinct from nr or (wpis.zd->>'nr')::bigint is distinct from nx then
        raise exception 'Kolejność nagród'; end if;
      typ:=wpis.zd->>'typ'; kind:=wpis.zd->>'kind';
      p:=coalesce((wpis.zd->>'pietro')::int,1);
      mnoz:=coalesce((wpis.zd->>'mnoznik')::float8,1);
      case typ
        when 'kara' then kwota:=-exp1129.strata(x,wiek=19);
        when 'wrog' then
          if mnoz not in (1,3) or kind='smok' or p not between 1 and 9 then raise exception 'Nieznany mnożnik'; end if;
          if p>1 and not (katalog->'przywolani' ? kind) then raise exception 'Nieznany przywołany stwór'; end if;
          if mnoz=3 then
            if p<>1 or kind not in ('krab_brzegowy','trzcinowy_lowca','szpon_stepowy','kozica','niedzwiedz','dzik','warg')
              then raise exception 'Nieznany okaz'; end if;
            doplaty:=doplaty+1;
          end if;
          if kind in ('Gryzel','Oby','Flor') then
            if (p=1 and mnoz=1 and exists (
              select from party_d02_private.combat_receipt r
              where r.player=nullif(current_setting('exp.rift_player',true),'')::uuid
              and r.generation=gen and r.journal='extra' and r.seq=nx and r.kind=wpis.zd->>'kind'
            )) is not true then raise exception 'Brak potwierdzenia wyprawy'; end if;
            kwota:=1050;
          else
            kwota:=exp1129.zaokr_walki(exp1129.baza_walki(katalog,panel,kind,p)*mnoz);
          end if;
          kwota:=party_d02_private.earned147(kwota,gen,'extra',nx,kind);
          licznik:='kills.'||kind;
        when 'smok' then
          -- A disabled SMOKI_WLACZONE flag produces an empty reward table.
          if katalog->'smok'='{}'::jsonb then raise exception 'Wyłączone smoki'; end if;
          kwota:=(katalog->'smok'->>kind)::bigint; licznik:='kills.smok';
        when 'gang' then kwota:=(katalog->'gang'->>kind)::bigint; licznik:='gangs';
        when 'scenka' then kwota:=(katalog->'scenka'->>kind)::bigint; licznik:='scenki';
        when 'zagadka' then
          kwota:=case kind when 'luigi' then 1 when 'margo' then 10 when 'dziadkowie' then 50
               when 'quiz' then 10 when 'biblioteka' then 10 when 'prosba' then (array[10,15,20,30])[p] end;
        else raise exception 'Nieznane źródło EXP';
      end case;
      if kwota is null then raise exception 'Niezgodny rodzaj nagrody'; end if;
      b:=b+kwota;
    end if;
    x:=x+kwota;
    if licznik is not null then
      liczniki:=liczniki||jsonb_build_object(licznik,coalesce((liczniki->>licznik)::int,0)+1);
    end if;
  end loop;
  if (nr=(s->>'nr')::bigint and nx=coalesce((s->>'nrExtra')::bigint,0) and x+misje=nowe_exp
      and b+misje=(s->>'pozaWalka')::bigint) is not true then raise exception 'Niezgodne EXP lub liczniki zdarzeń'; end if;
  -- With dragons enabled, deposits can have one with no EXP. Each other counter has exactly
  -- one source in GameScene and must match its journal in both directions.
  for licznik in
    select unnest(array['gangs','scenki'])
    union select jsonb_object_keys(liczniki)
    union select 'kills.'||jsonb_object_keys(stary#>'{stats,kills}')
    union select 'kills.'||jsonb_object_keys(nowy#>'{stats,kills}')
  loop
    ile:=coalesce((liczniki->>licznik)::bigint,0);
    delta:=coalesce((nowy->'stats'#>>string_to_array(licznik,'.'))::bigint,0)
         - coalesce((stary->'stats'#>>string_to_array(licznik,'.'))::bigint,0);
    if delta<ile or (delta<>ile and (licznik<>'kills.smok' or exp1129.katalog_walki()->'smok'='{}'::jsonb)) then
      raise exception 'Niezgodne statystyki %',licznik; end if;
  end loop;
  if doplaty>0 and doplaty>(select count(*) from jsonb_each(nowy->'daily') t
        where starts_with(t.key,'okaz:') and t.value @> '{"n":1,"a":0}'::jsonb
          and t.value->>'d'>coalesce(stary->'daily'->t.key->>'d','')
          and abs((t.value->>'d')::date-(to_timestamp(teraz_ms/1000) at time zone 'UTC')::date)<=1)
    then raise exception 'Brak nowego trofeum okazu'; end if;
  select coalesce(jsonb_object_agg(t.key,
    case when (s->'dane'->t.key->'fale' is null and s->'dane'->t.key->'premie' is null)
      or (t.value=st->'dane'->t.key and t.value->'fale'=s->'dane'->t.key->'fale'
          and t.value->'premie' is not distinct from s->'dane'->t.key->'premie') then t.value
      else exp1129.fale_walki(t.key,t.value,s->'dane'->t.key) end),'{}')
    into dane from jsonb_each(dane) t;
  return dane;
end
$function$;
