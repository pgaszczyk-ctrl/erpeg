-- D05. One bounded HTTP request per client tick, not one per actor.
-- Membership is resolved from the token again in D04. Check the room as
-- well so that a delayed command cannot hit the same spawn in a new party.
create or replace function public.party_frame_d05(p_token text,p_realm text,p_room uuid,p_commands jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  item jsonb;
  result jsonb := '[]'::jsonb;
begin
  if p_realm is null or p_realm not in ('test','prod') or p_room is null
    or p_token is null or octet_length(p_token) not between 1 and 512
    or jsonb_typeof(p_commands) is distinct from 'array' or octet_length(p_commands::text)>24576
  then return null; end if;
  if jsonb_array_length(p_commands) not between 1 and 12 then return null; end if;
  perform 1 from party_d02_private.rooms r where r.realm=p_realm and r.id=p_room
    and exists(select from party_d02_private.members m join public._player_by_token(p_token) a on a.id=m.player
      where m.realm=r.realm and m.room=r.id) for update;
  if not found then return null; end if;
  for item in select value from jsonb_array_elements(p_commands) loop
    if item->>'partyId' is distinct from p_room::text then return null; end if;
    result:=result||jsonb_build_array(public.party_combat_d04(p_token,p_realm,item));
  end loop;
  return result;
end $$;
revoke all on function public.party_frame_d05(text,text,uuid,jsonb) from public;
grant execute on function public.party_frame_d05(text,text,uuid,jsonb) to anon,authenticated;
