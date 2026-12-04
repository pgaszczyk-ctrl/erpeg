-- Draft snapshots for review by the programmer. No gameplay consumers.
create table public.admin_uml_quest_drafts (
  id uuid primary key,
  quest_id text not null,
  title text not null,
  quest jsonb not null,
  created_at timestamptz not null default now()
);
create index admin_uml_quest_drafts_created_idx
  on public.admin_uml_quest_drafts (created_at desc, id desc);
alter table public.admin_uml_quest_drafts enable row level security;
revoke all on table public.admin_uml_quest_drafts from public, anon, authenticated;

create function public.admin_uml_quest_save(p_key text, p_id uuid, p_quest jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  snapshot public.admin_uml_quest_drafts;
begin
  if public._admin_ok(p_key) is not true then
    raise exception 'Złe hasło admina' using errcode = '42501';
  end if;
  if p_id is null or p_quest is null or jsonb_typeof(p_quest) <> 'object'
    or octet_length(p_quest::text) > 1048576
    or jsonb_typeof(p_quest->'id') is distinct from 'string'
    or length(btrim(p_quest->>'id')) not between 1 and 150
    or jsonb_typeof(p_quest->'title') is distinct from 'string'
    or length(btrim(p_quest->>'title')) not between 1 and 250
    or jsonb_typeof(p_quest->'nodes') is distinct from 'array' then
    raise exception 'Niepoprawny dokument questa lub przekroczony limit 1 MiB.' using errcode = '22023';
  end if;
  insert into public.admin_uml_quest_drafts (id, quest_id, title, quest)
  values (p_id, p_quest->>'id', p_quest->>'title', p_quest)
  on conflict (id) do nothing;
  select * into snapshot from public.admin_uml_quest_drafts where id = p_id;
  if snapshot.quest is distinct from p_quest then
    raise exception 'Identyfikator zapisu należy już do innej wersji.' using errcode = '22023';
  end if;
  return jsonb_build_object('id', snapshot.id, 'created_at', snapshot.created_at);
end;
$$;

create function public.admin_uml_quest_list(p_key text)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if public._admin_ok(p_key) is not true then
    raise exception 'Złe hasło admina' using errcode = '42501';
  end if;
  return (select coalesce(jsonb_agg(to_jsonb(d) order by d.created_at desc, d.id desc), '[]'::jsonb)
    from (select id, quest_id, title, created_at from public.admin_uml_quest_drafts
          order by created_at desc, id desc limit 100) d);
end;
$$;

create function public.admin_uml_quest_open(p_key text, p_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  document jsonb;
begin
  if public._admin_ok(p_key) is not true then
    raise exception 'Złe hasło admina' using errcode = '42501';
  end if;
  select quest into document from public.admin_uml_quest_drafts where id = p_id;
  if not found then
    raise exception 'Zapis questa nie istnieje.' using errcode = '22023';
  end if;
  return document;
end;
$$;

revoke all on function public.admin_uml_quest_save(text, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.admin_uml_quest_list(text) from public, anon, authenticated;
revoke all on function public.admin_uml_quest_open(text, uuid) from public, anon, authenticated;
grant execute on function public.admin_uml_quest_save(text, uuid, jsonb) to anon, authenticated;
grant execute on function public.admin_uml_quest_list(text) to anon, authenticated;
grant execute on function public.admin_uml_quest_open(text, uuid) to anon, authenticated;
