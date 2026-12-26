-- Cuda świata i dżungla (24.12.2026). PRZYGOTOWANE, NIE WGRANE. Plik powstaje z liczb gry: scripts/sql-cuda-dzungla.ts.
-- Trzeba wgrać za zgodą właściciela PRZED opublikowaniem gry: bez tego serwer odrzuci CAŁY zapis postaci, która zdobędzie cud
-- (300 EXP) albo pokona małpoluda czy chupacabrę. Starsza gra działa po tej zmianie bez różnicy.
-- Zmienia tylko wskazane fragmenty żywych funkcji; gdy któregoś nie ma dokładnie raz, nic nie zmienia. Test: scripts/tests/cuda-dzungla-sql.mjs
begin;
create or replace function exp1129.cuda() returns text[] language sql immutable set search_path='pg_catalog' as $cuda$
  select array['angel','tugela','iguazu','wiktoria','niagara','kaieteur','gullfoss','seljalandsfoss','skogafoss','dettifoss','yosemite','multnomah','jogfalls','nohkalikai','bangioc','huangguoshu','nachi','sutherland','wallaman','murchison','tisissat','ouzoud','ren','staubbach','krimml','gavarnie','voringsfossen','plitwice','siklawa','kamienczyk','everest','annapurna','matterhorn','montblanc','eiger','trecime','triglav','rysy','giewont','olimp','bennevis','oldmanstorr','elbrus','ararat','fudzi','huangshan','huashan','kinabalu','aoraki','stolowa','toubkal','fitzroy','torresdelpaine','aconcagua','glowacukru','roraima','denali','halfdome','kilimandzaro','etna','wezuwiusz','stromboli','teide','hverfjall','bromo','ijen','tambora','krakatau','mayon','aso','kilauea','crater','sthelens','cotopaxi','villarrica','arenal','pacaya','ngorongoro','ertaale','nyiragongo','santorini','tongariro','kolorado','antelope','horseshoe','bryce','zion','colca','cobre','fishriver','blyde','verdon','tara','vikos','samaria','fjadrargljufur','skokitygrysa','szaryn','wadimudzib','todra','kingscanyon','dunajec','uluru','monumentvalley','delicatearch','devilstower','thewave','kapadocja','pamukkale','meteory','grobla','prebischtor','bastei','szczeliniec','preikestolen','trolltunga','zhangjiajie','danxia','shilin','vinicunca','sigiriya','tsingy','waverock','spitzkoppe','valleluna','richat','wieliczka','postojna','szkocjan','macocha','eisriesenwelt','sondoong','waitomo','mammoth','carlsbad','ikkil','batu','reedflute','oldfaithful','prismatic','strokkur','blekitnalaguna','tatio','waiotapu','beppu','dallol','dolinagejzerow','rotorua','uyuni','bajkal','titicaca','moraine','louise','bled','morskieoko','hallstatt','jiuzhaigou','martwe','natron','okawango','pantanal','everglades','hillier','biebrza','kaindy','peritomoreno','jokulsarlon','ilulissat','aletsch','geiranger','milford','lofoty','nordkapp','svalbard','franzjosef','mendenhall','sossusvlei','ergchebbi','bialapustynia','wadirum','atakama','dolinasmierci','whitesands','darwaza','pinnacles','huacachina','lencois','gobi','wydmalebsko','pilat','moher','halong','apostolowie','etretat','dover','durdledoor','reynisfjara','navagio','caboroca','ponta','bigsur','napali','dobranadzieja','galapagos','ansesource','borabora','ushuaia','kreta','railay','fundy','sekwoje','redwood','baobaby','arashiyama','bialowieza','krzywylas','manaus','monteverde','yakushima','darkhedges','daintree','bwindi','piramidy','machupicchu','petra','tajmahal','wielkimur','angkor','chichenitza','tikal','teotihuacan','moai','stonehenge','koloseum','akropol','eiffel','sagrada','neuschwanstein','montsaintmichel','malbork','hagiasophia','goldengate','wolnosci','chrystusrio','nazca','fushimi','borobudur','bagan','opera','lalibela','abusimbel','persepolis']
$cuda$;
revoke all on function exp1129.cuda() from public, anon, authenticated;
do $naprawa$
declare
  z record;
  d text;
begin
  for z in select * from (values
    (1,'exp1129.katalog_walki()',
     $stare$"waz_pnaczowy":20,$stare$,
     $nowe$"waz_pnaczowy":20,"malpolud":24,"malpolud_miotacz":22,"stary_malpolud":100,"chupacabra":24,"stara_chupacabra":75,$nowe$),
    (2,'exp1129.katalog_walki()',
     $stare$"goracznik":[{$stare$,
     $nowe$"malpolud":[{"co":"zloto","ile":9,"szansa":70},{"co":"drewno","ile":1,"szansa":35},{"co":"mikstura","ile":1,"szansa":4}],"malpolud_miotacz":[{"co":"zloto","ile":8,"szansa":70},{"co":"sliwka","ile":2,"szansa":40},{"co":"mikstura","ile":1,"szansa":4}],"stary_malpolud":[{"co":"zloto","ile":45,"szansa":100},{"co":"kiel","ile":2,"szansa":70},{"co":"mikstura","ile":1,"szansa":40},{"co":"los_skorzana_zbroja","ile":1,"szansa":6}],"chupacabra":[{"co":"kiel","ile":1,"szansa":55},{"co":"mikstura","ile":1,"szansa":4}],"stara_chupacabra":[{"co":"kiel","ile":3,"szansa":100},{"co":"pazur_szpona","ile":1,"szansa":60},{"co":"mikstura","ile":1,"szansa":35}],"goracznik":[{$nowe$),
    (3,'exp1129.katalog_walki()',
     $stare$"trzcinowy_lowca","krab_brzegowy"],$stare$,
     $nowe$"trzcinowy_lowca","krab_brzegowy","chupacabra","stara_chupacabra"],$nowe$),
    (4,'exp1129.katalog_walki()',
     $stare$"przywolani": ["szczur",$stare$,
     $nowe$"przywolani": ["szczur","malpolud","chupacabra",$nowe$),
    (5,'exp1129.poboczne(jsonb,jsonb,bigint)',
     $stare$  if elzet<5 and etap>=5 then wynik:=wynik+100; end if;$stare$,
     $nowe$  if elzet<5 and etap>=5 then wynik:=wynik+100; end if;
  -- Cuda świata (src/content/cudaSwiata.ts): każdy raz w życiu postaci, tylko z listy, 300 EXP.
  if exists(select from jsonb_object_keys(coalesce(a->'flagi','{}')) q where q like 'cud:%' and not coalesce(b->'flagi','{}') ? q) then
    raise exception 'Cofnięto cud świata';
  end if;
  if exists(select from jsonb_object_keys(coalesce(b->'flagi','{}')) q where q like 'cud:%' and not substr(q,5)=any(exp1129.cuda())) then
    raise exception 'Nieznany cud świata';
  end if;
  wynik:=wynik+300*(select count(*) from jsonb_object_keys(coalesce(b->'flagi','{}')) q where q like 'cud:%' and not coalesce(a->'flagi','{}') ? q);$nowe$),
    (6,'party_d02_private.foot_m(text)',
     $stare$    else 1 end$stare$,
     $nowe$    when k='malpolud' then 1.15
    when k='malpolud_miotacz' then 1.05
    when k='stary_malpolud' then 1.8
    when k='chupacabra' then 1.05
    when k='stara_chupacabra' then 1.7
    else 1 end$nowe$)
  ) t(nr,f,stare,nowe) order by nr loop
    d:=pg_get_functiondef(z.f::regprocedure);
    if length(d)-length(replace(d,z.stare,''))<>length(z.stare) then
      raise exception 'Inna wersja funkcji % (zmiana %)',z.f,z.nr; end if;
    execute replace(d,z.stare,z.nowe);
  end loop;
end
$naprawa$;
insert into party_d02_private.combat_kind(kind,hp,speed,damage,resist,grade) values
  ('malpolud',28,32,3,'{"ogien":1.4}',null),
  ('malpolud_miotacz',20,28,2,'{"ogien":1.4}',null),
  ('stary_malpolud',120,26,6,'{"ogien":1.3,"fizyczny":0.9}','elita'),
  ('chupacabra',22,42,3,'{"swiatlo":1.6,"mroz":1.25}',null),
  ('stara_chupacabra',80,38,5,'{"swiatlo":1.5,"mroz":1.25}','elita');
commit;
