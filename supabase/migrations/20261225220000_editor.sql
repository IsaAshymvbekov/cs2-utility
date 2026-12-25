-- Lineup editor: atomic save, incomplete drafts, picture storage.

-- Text needs at least one language, so a draft can be written in either.
-- Strict: a missing optional text is allowed, an empty one is not.
create or replace function is_i18n(v jsonb) returns boolean
language sql immutable strict as $$
  select jsonb_typeof(v) = 'object'
     and (length(btrim(coalesce(v ->> 'en', ''))) > 0 or length(btrim(coalesce(v ->> 'ru', ''))) > 0)
$$;

-- Drafts may be incomplete. Radar markers stay optional until a map has a radar image.
alter table lineups
  alter column start_callout_id   drop not null,
  alter column landing_callout_id drop not null,
  alter column target_callout_id  drop not null,
  alter column difficulty set default 'medium',
  drop constraint published_needs_markers,
  add constraint published_needs_callouts check (
    status <> 'published' or (
      published_at is not null
      and start_callout_id is not null and landing_callout_id is not null and target_callout_id is not null));

-- Saves a lineup and everything under it in one transaction: all of it or none.
-- Security invoker: the row level policies decide who may save what.
create function save_lineup(p jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_id   uuid := (p ->> 'id')::uuid;
  v_map  uuid := (p ->> 'map_id')::uuid;
  v_step jsonb; v_throw jsonb; v_video jsonb; v_child uuid; v_source uuid; v_pos int;
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in to save' using errcode = '42501';
  end if;

  if exists (select 1 from public.lineups where id = v_id) then
    if not public.can_edit_lineup(v_id) then
      raise exception 'You cannot edit this lineup' using errcode = '42501';
    end if;
    -- Coverage points at the map, so it goes before the map can change.
    delete from public.lineup_coverage_areas where lineup_id = v_id;
    update public.lineups set
      map_id = v_map, grenade_id = (p ->> 'grenade_id')::uuid, side = (p ->> 'side')::public.team_side,
      bombsite = (p ->> 'bombsite')::public.bombsite, difficulty = (p ->> 'difficulty')::public.difficulty,
      name = p -> 'name', description = nullif(p -> 'description', 'null'), tip = nullif(p -> 'tip', 'null'),
      start_callout_id = (p ->> 'start_callout_id')::uuid, landing_callout_id = (p ->> 'landing_callout_id')::uuid,
      target_callout_id = (p ->> 'target_callout_id')::uuid
    where id = v_id;
    delete from public.lineup_steps where lineup_id = v_id;
    delete from public.lineup_throw_mechanics where lineup_id = v_id;
    delete from public.lineup_videos where lineup_id = v_id;
  else
    insert into public.lineups (id, author_id, map_id, grenade_id, side, bombsite, difficulty, name, description, tip,
      start_callout_id, landing_callout_id, target_callout_id)
    values (v_id, (select auth.uid()), v_map, (p ->> 'grenade_id')::uuid, (p ->> 'side')::public.team_side,
      (p ->> 'bombsite')::public.bombsite, (p ->> 'difficulty')::public.difficulty, p -> 'name',
      nullif(p -> 'description', 'null'), nullif(p -> 'tip', 'null'),
      (p ->> 'start_callout_id')::uuid, (p ->> 'landing_callout_id')::uuid, (p ->> 'target_callout_id')::uuid);
  end if;

  insert into public.lineup_coverage_areas (lineup_id, map_id, callout_id, role)
  select v_id, v_map, (c ->> 'callout_id')::uuid, (c ->> 'role')::public.coverage_role
  from jsonb_array_elements(p -> 'coverage') c;

  v_pos := 0;
  for v_step in select * from jsonb_array_elements(p -> 'steps') loop
    v_pos := v_pos + 1;
    insert into public.lineup_steps (lineup_id, position, stage, instruction)
    values (v_id, v_pos, (v_step ->> 'stage')::public.step_stage, v_step -> 'instruction') returning id into v_child;
    insert into public.lineup_screenshots (lineup_id, step_id, sort_order, storage_path, description, annotations)
    select v_id, v_child, (s.n - 1)::smallint, s.shot ->> 'storage_path', s.shot -> 'description', s.shot -> 'annotations'
    from jsonb_array_elements(v_step -> 'screenshots') with ordinality s (shot, n);
  end loop;

  v_pos := 0;
  for v_throw in select * from jsonb_array_elements(p -> 'throws') loop
    v_pos := v_pos + 1;
    insert into public.lineup_throw_mechanics
      (lineup_id, position, throw_technique_id, movement, direction, requires_jump, requires_crouch, release_timing)
    values (v_id, v_pos, (v_throw ->> 'technique_id')::uuid, (v_throw ->> 'movement')::public.throw_movement,
      (v_throw ->> 'direction')::public.throw_direction,
      jsonb_path_exists(v_throw, '$.actions[*] ? (@.input == "jump")'),
      jsonb_path_exists(v_throw, '$.actions[*] ? (@.input == "crouch")'),
      nullif(v_throw -> 'release_timing', 'null'))
    returning id into v_child;
    insert into public.lineup_actions (lineup_id, mechanics_id, beat, sort_order, input, action)
    select v_id, v_child, (a.act ->> 'beat')::smallint, a.n::smallint, (a.act ->> 'input')::public.throw_input,
           (a.act ->> 'action')::public.throw_action
    from jsonb_array_elements(v_throw -> 'actions') with ordinality a (act, n);
  end loop;

  v_pos := 0;
  for v_video in select * from jsonb_array_elements(p -> 'videos') loop
    v_pos := v_pos + 1;
    select id into v_source from public.video_sources
    where platform = (v_video ->> 'platform')::public.video_platform
      and creator_name = btrim(v_video ->> 'creator_name')
      and permission = (v_video ->> 'permission')::public.video_permission limit 1;
    if v_source is null then
      insert into public.video_sources (platform, creator_name, permission)
      values ((v_video ->> 'platform')::public.video_platform, btrim(v_video ->> 'creator_name'),
              (v_video ->> 'permission')::public.video_permission) returning id into v_source;
    end if;
    insert into public.lineup_videos (lineup_id, source_id, title, original_url, start_seconds, sort_order)
    values (v_id, v_source, v_video ->> 'title', v_video ->> 'url', (v_video ->> 'start_seconds')::int, v_pos);
  end loop;

  -- A lineup that is already public must still be complete after the edit.
  update public.lineups set status = status where id = v_id and status = 'published';
  return v_id;
end $$;
revoke execute on function save_lineup from public, anon;
grant execute on function save_lineup to authenticated, service_role;

-- Verifying a lineup covers its pictures too.
create or replace function set_verification(p_lineup uuid, p_status verification_status, p_game_build text default null, p_notes text default null)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_staff() then
    raise exception 'Moderators only' using errcode = '42501';
  end if;
  if p_status = 'demo' then
    raise exception 'Demo is not a verification result' using errcode = '22023';
  end if;
  if p_status = 'verified' and coalesce(btrim(p_game_build), '') = '' then
    raise exception 'Enter the CS2 version this was tested on' using errcode = '23514';
  end if;
  update public.lineups set
    verification = p_status,
    verified_by         = case when p_status = 'verified' then (select auth.uid()) else verified_by end,
    verified_at         = case when p_status = 'verified' then now() else verified_at end,
    verified_game_build = case when p_status = 'verified' then btrim(p_game_build) else verified_game_build end,
    status              = case when p_status = 'rejected' and status = 'published' then 'archived' else status end
  where id = p_lineup and verification <> 'demo';
  if not found then
    raise exception 'Lineup not found, or it is demo content' using errcode = 'P0002';
  end if;
  update public.lineup_screenshots set verification = p_status where lineup_id = p_lineup;
  insert into public.lineup_verification_history (lineup_id, status, game_build, notes, verified_by)
  values (p_lineup, p_status, nullif(btrim(p_game_build), ''), p_notes, (select auth.uid()));
end $$;

-- ---------- Pictures ----------
-- Public to read, so the app can show and cache them. Only staff upload for now.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lineup-media', 'lineup-media', true, 3145728, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy lineup_media_staff_read   on storage.objects for select to authenticated using (bucket_id = 'lineup-media' and public.is_staff());
create policy lineup_media_staff_add    on storage.objects for insert to authenticated with check (bucket_id = 'lineup-media' and public.is_staff());
create policy lineup_media_staff_remove on storage.objects for delete to authenticated using (bucket_id = 'lineup-media' and public.is_staff());
