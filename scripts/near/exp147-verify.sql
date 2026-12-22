-- Only inside an explicit test transaction which is rolled back. Synthetic records.
begin;
do $verify$
declare
 a uuid; b uuid; player_token text; did uuid; attempt uuid; spec jsonb; credit jsonb;
 journal text; xp bigint; full_pool bigint; loot jsonb; key0 text;
 target text; expected bigint; wrong boolean; sample record;
 s0 jsonb:='{"wersjaExp":2,"stats":{"kills":{}},"swiat":{"generacja":"sample","czas":0,"rew":0,"dane":{},"nr":0,"ruchy":[],"pozaWalka":0,"nrExtra":0,"extra":[]}}';
 next_data jsonb; claims jsonb; weights jsonb; mkey text:='["ulica","lublin","sample"]';
begin
 for sample in select * from (values
 ('Gryzel','extra',99,1980),('Oby','extra',1,20),('Flor','extra',30,600),
 ('Gryzel','extra',0,1050),('wilk','extra',30,null::integer),('glut','ruchy',1,null::integer),('wilk','ruchy',80,null::integer))
 as t(foe,stream,pct,expected)
 loop
   a:=gen_random_uuid(); b:=gen_random_uuid(); player_token:=gen_random_uuid()::text;
   did:=gen_random_uuid(); attempt:=gen_random_uuid(); target:=sample.foe; journal:=sample.stream;
   key0:=target||'|1|0|'||did::text;
   insert into public.players(id,name,idik,start_x,start_y,token_hash,session_open,save,exp)
     values(a,'Trial'||left(a::text,6),left(b::text,8),0,0,encode(extensions.digest(player_token,'sha256'),'hex'),true,s0,0);
   insert into exp1129.stan(gracz,stworzona_v2,poprzedni_exp,start_exp,poprzedni_zapis) values(a,true,0,0,s0);
   weights:=case when sample.pct=0 then null else jsonb_build_object(a::text,sample.pct,b::text,100-sample.pct) end;
   insert into party_d02_private.combat_credit(realm,death_id,player,enemy_key,xp_weights)
     values('prod',did,a,key0,weights);
   credit:=public.party_rewards_d06(player_token,'prod',did,null)->0;
   if credit is null or credit::text like '%'||a::text||'%' or credit::text like '%'||b::text||'%' then raise exception 'Invalid public credit';end if;
   spec:=nullif(credit->'split','null'::jsonb);
   full_pool:=case when sample.expected is not null then 2000 else exp1129.baza_walki(exp1129.katalog_walki(),public.game_stwory(),target,1) end;
   expected:=coalesce(sample.expected,round(full_pool*sample.pct/100.0));
   xp:=coalesce(party_d02_private.part147(full_pool,spec),1050);
   if xp<>expected and mod(full_pool*sample.pct,100)<>50 then raise exception 'Unexpected allocation % %',xp,expected;end if;
   next_data:=jsonb_set(s0,array['stats','kills',target],'1');
   next_data:=jsonb_set(next_data,'{swiat,rew}','1');
   if journal='extra' then
     next_data:=jsonb_set(next_data,'{swiat,nrExtra}','1');
     next_data:=jsonb_set(next_data,'{swiat,pozaWalka}',to_jsonb(xp));
     next_data:=jsonb_set(next_data,'{swiat,extra}',jsonb_build_array(jsonb_build_object('typ','wrog','kind',target,'nr',1,'po',0,'pietro',1,'mnoznik',1,'inne',0)));
   else
     loot:=exp1129.lup_walki(exp1129.katalog_walki(),public.game_stwory(),target,false,exp1129.ziarno_lupu(mkey,'sample-1','1/0'));
     next_data:=jsonb_set(next_data,'{swiat,nr}','1');
     next_data:=jsonb_set(next_data,'{swiat,ruchy}',jsonb_build_array(jsonb_build_object(
       'nr',1,'inne',0,'cykl','sample-1','a',jsonb_build_object('kind',target,'k',mkey,'i',0,'ile',1),
       'suma',xp,'lup',coalesce(loot::text,'null'))));
   end if;
   claims:=jsonb_build_array(jsonb_build_object('deathId',did,'enemyKey',key0,'journal',journal,'seq',1,'attempt',attempt,'kind',target));
   wrong:=false;
   begin
     perform public.party_save_d06(player_token,'prod',claims,next_data,(xp+1)::text);
   exception when others then wrong:=true;
   end;
   if not wrong or exists(select from party_d02_private.combat_receipt where player=a) then raise exception 'Bad amount accepted or receipt leaked';end if;
   if public.party_save_d06(player_token,'prod',claims,next_data,xp::text) is distinct from true then raise exception 'Correct save refused'; end if;
   if public.party_save_d06(player_token,'prod',claims,next_data,xp::text) is distinct from true then raise exception 'Exact retry failed';end if;
   if (select exp from public.players where id=a)<>xp or public.party_rewards_d06(player_token,'prod',did,null)<>'[]'::jsonb
      then raise exception 'Duplicate or missing XP';end if;
 end loop;
end $verify$;
select 'PASS' as reward_tests;
rollback;
