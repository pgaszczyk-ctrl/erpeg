create or replace function public.admin_uml_quest_list(p_key text)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if public._admin_ok(p_key) is not true then
    raise exception 'Złe hasło admina' using errcode = '42501';
  end if;
  return (select coalesce(jsonb_agg(to_jsonb(d) order by d.created_at desc, d.id desc), '[]'::jsonb)
    from (select id, quest_id, title, created_at,
                 case when (quest #>> '{editor,category}') in ('repeatable', 'lore', 'local')
                   then quest #>> '{editor,category}' end as category
          from public.admin_uml_quest_drafts
          order by created_at desc, id desc limit 100) d);
end;
$$;
