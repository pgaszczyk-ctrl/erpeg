-- Run after party_d02.sql, as a single transaction on an isolated test DB.
-- All player fixtures, including same-name characters, are synthetic.
begin;
do $$
declare
  tokens text[] := '{}';
  test_hero jsonb := '{"name":"Ignored","level":4,"outfit":{"styl":"A","fryz":"krotkie","fryzId":"zaczesane","idBroni":"miecz_jakosc4","eq":{"druga":{"typ":"bron","kolor":"#bbc123"}}}}';
  r jsonb;
  invite jsonb;
  walk jsonb := '{"op":"sync","pose":{"lat":51.26,"lon":22.55,"walking":true,"level":0,"lift":0,"angle":1.1}}';
  board text := gen_random_uuid()::text;
  pub jsonb;
  party_id uuid;
begin
  assert not has_schema_privilege('anon','party_d02_private','USAGE');
  assert not has_table_privilege('authenticated','party_d02_private.members','SELECT');
  assert public.party_d02(gen_random_uuid()::text,'test','{"op":"read"}','{}')->>'error'='denied';
  for i in 1..8 loop
    tokens[i] := gen_random_uuid()::text;
    insert into public.players(name,idik,start_x,start_y,token_hash,session_open,session_expires_at)
      values ('D02 Fixture '||least(i,6),public._new_code(),0,0,encode(extensions.digest(tokens[i],'sha256'),'hex'),
        true,now()+interval '1 hour');
  end loop;
  r := public.party_d02(tokens[1],'test','{"op":"create","goal":"walk"}',test_hero);
  assert r#>>'{party,members,0,name}'='D02 Fixture 1';
  party_id := (r#>>'{party,id}')::uuid;
  invite := jsonb_build_object('op','inspect','code',r#>>'{party,invite,code}');
  assert public.party_d02(tokens[2],'prod',invite,'{}')->>'error'='invalid';
  assert public.party_d02(tokens[2],'test',invite,'{}')#>>'{preview,free}'='3';
  for i in 2..4 loop
    r := public.party_d02(tokens[i],'test',invite || '{"op":"join"}',test_hero);
    assert jsonb_array_length(r#>'{party,members}')=i and r#>'{party,invite}' is null;
  end loop;
  assert public.party_d02(tokens[5],'test',invite || '{"op":"join"}',test_hero)->>'error'='full';
  assert public.party_d02(tokens[2],'test','{"op":"renew"}','{}')->>'error'='denied';
  assert public.party_d02(tokens[2],'test',walk,'{}')#>>'{poses,0,name}'='D02 Fixture 2';
  assert public.party_d02(tokens[3],'test','{"op":"read"}','{}')#>>'{poses,0,pose,lat}'='51.26';
  assert public.party_d02(tokens[5],'test','{"op":"read"}','{}')->'poses'='[]'::jsonb;
  assert public.party_d02(tokens[2],'test',jsonb_set(walk,'{pose,lat}','99'),'{}')->>'error'='denied';
  -- The last attack travels with the pose (animation only); malformed attacks are refused.
  assert public.party_d02(tokens[3],'test',walk || '{"pose":{"lat":51.26,"lon":22.55,"walking":false,"level":0,"lift":0,"angle":1.1,"attack":7,"attackKind":"mocny","attackAngle":-0.5}}','{}')->>'error' is null;
  assert jsonb_path_exists(public.party_d02(tokens[4],'test','{"op":"read"}','{}'),'$.poses[*] ? (@.pose.attack == 7 && @.pose.attackKind == "mocny")');
  assert public.party_d02(tokens[3],'test',jsonb_set(walk,'{pose,attackKind}','"mocny"'),'{}')->>'error'='denied';
  assert public.party_d02(tokens[3],'test',walk || '{"pose":{"lat":51.26,"lon":22.55,"walking":false,"level":0,"lift":0,"angle":1.1,"attack":7,"attackKind":"ogien","attackAngle":0}}','{}')->>'error'='denied';
  assert public.party_d02(tokens[3],'test',walk || '{"pose":{"lat":51.26,"lon":22.55,"walking":false,"level":0,"lift":0,"angle":1.1,"attack":"7","attackKind":"cios","attackAngle":0}}','{}')->>'error'='denied';
  assert public.party_d02(tokens[3],'test',walk || '{"pose":{"lat":51.26,"lon":22.55,"walking":false,"level":0,"lift":0,"angle":1.1,"attack":0,"attackKind":"cios","attackAngle":0}}','{}')->>'error'='denied';
  assert public.party_d02(tokens[3],'test','{"op":"sync","pose":null}','{}')->>'error' is null;
  assert public.party_d02(tokens[2],'test','{"op":"sync","pose":null}','{}')->'poses'='[]'::jsonb;
  assert public.party_d02(tokens[1],'test','{"op":"signal","signal":"ready"}','{}')#>>'{party,ping,signal}'='ready';
  assert public.party_d02(tokens[2],'test','{"op":"read"}','{}')#>>'{party,ping,name}'='D02 Fixture 1';
  assert public.party_d02(tokens[1],'test','{"op":"leave"}','{}')->'party' is null;
  r := public.party_d02(tokens[2],'test','{"op":"read"}','{}');
  assert r#>>'{party,members,0,name}'='D02 Fixture 2' and r#>>'{party,invite,code}'<>invite->>'code';
  update party_d02_private.rooms set deadline=now()-interval '10 seconds' where id=party_id;
  assert public.party_d02(tokens[5],'test',jsonb_set(invite,'{code}',r#>'{party,invite,code}'),'{}')->>'error'='expired';
  assert public.party_d02(tokens[2],'test','{"op":"renew"}','{}')#>'{party,invite}' is not null;
  update party_d02_private.members set seen=now()-interval '5 minutes'
    where room=party_id and hero->>'name'='D02 Fixture 2';
  assert public.party_d02(tokens[3],'test','{"op":"read"}','{}')#>>'{party,members,0,name}'='D02 Fixture 3';
  r := public.party_d02(tokens[6],'test',jsonb_build_object('op','create','goal','rift','board',board),test_hero);
  assert r#>'{party,invite}' is null;
  pub := jsonb_build_object('op','boardJoin','id',r#>>'{party,id}','board',board);
  assert public.party_d02(tokens[7],'test',jsonb_build_object('op','read','board',board),'{}')#>>'{notices,0,leader}'='D02 Fixture 6';
  assert public.party_d02(tokens[7],'test',pub || '{"board":"wrong"}',test_hero)->>'error'='invalid';
  r := public.party_d02(tokens[7],'test',pub,test_hero);
  assert r#>>'{party,members,1,name}'='D02 Fixture 6' and r#>>'{party,members,0,self}'='false'
    and r#>>'{party,members,1,self}'='true' and r#>>'{party,members,0,seat}'<>r#>>'{party,members,1,seat}';
  assert public.party_d02(tokens[7],'test',walk,'{}')#>>'{poses,0,seat}'=r#>>'{party,members,1,seat}';
  for i in 1..12 loop
    assert public.party_d02(tokens[8],'test','{"op":"inspect","code":"?"}','{}')->>'error'='invalid';
  end loop;
  assert public.party_d02(tokens[8],'test','{"op":"inspect","code":"?"}','{}')->>'error'='denied';
  perform set_config('party.test_token',tokens[7],true);
end $$;
set local role anon;
do $$
begin
  assert public.party_d02(current_setting('party.test_token'),'test','{"op":"read"}','{}')#>>'{party,goal}'='rift';
end $$;
rollback;
select 'PASS D02/D03 (fixtures rolled back)' as result;
