-- Throw mechanics, staged screenshots, videos, callouts, coverage and verification history.
-- New enum values are only used inside plpgsql bodies: Postgres forbids using them in the
-- transaction that adds them.

-- ---------- Verification statuses ----------
alter type verification_status rename value 'unverified' to 'pending';
alter type verification_status add value if not exists 'needs_retesting';
alter type verification_status add value if not exists 'rejected';

create type step_stage          as enum ('start_position', 'crosshair', 'throw', 'result', 'extra');
create type throw_input         as enum ('forward', 'back', 'left', 'right', 'jump', 'crouch', 'walk', 'primary_attack', 'secondary_attack');
create type throw_action        as enum ('press', 'hold', 'release');
create type throw_movement      as enum ('none', 'walk', 'run');
create type throw_direction     as enum ('forward', 'back', 'left', 'right', 'forward_left', 'forward_right', 'back_left', 'back_right');
create type coverage_role       as enum ('primary', 'secondary', 'blocks');
create type coordinate_kind     as enum ('center', 'outline');
create type video_platform      as enum ('youtube', 'twitch', 'other', 'upload');
-- link_only: open the original page. embed: the platform's own player. hosted: we store the file.
create type video_permission    as enum ('link_only', 'embed', 'hosted');

-- ---------- Callouts (formerly map_areas) ----------
drop function search_lineups;
alter table map_areas rename to map_callouts;
alter table map_callouts
  add column alt_names   text[] not null default '{}',
  add column description jsonb check (is_i18n(description)),
  add column parent_id   uuid,                       -- the larger area this callout belongs to
  add column is_verified boolean not null default false,
  add foreign key (parent_id, map_id) references map_callouts (id, map_id),
  add check (parent_id <> id);

-- Where a callout is on a radar image: one centre, plus an optional outline in order.
create table map_coordinates (
  id         uuid primary key default gen_random_uuid(),
  map_id     uuid not null references maps (id) on delete cascade,
  callout_id uuid not null,
  level_id   uuid not null,
  kind       coordinate_kind not null default 'center',
  position   smallint not null default 0,
  x          real not null check (x between 0 and 1),
  y          real not null check (y between 0 and 1),
  foreign key (callout_id, map_id) references map_callouts (id, map_id) on delete cascade,
  foreign key (level_id, map_id)   references map_levels (id, map_id) on delete cascade,
  unique (callout_id, level_id, kind, position)
);

-- ---------- Lineups: landing is not the same as target ----------
alter table lineups rename column start_area_id  to start_callout_id;
alter table lineups rename column target_area_id to target_callout_id;
alter table lineups rename constraint lineups_start_area_id_map_id_fkey  to lineups_start_callout_fkey;
alter table lineups rename constraint lineups_target_area_id_map_id_fkey to lineups_target_callout_fkey;
alter table lineups
  add column landing_callout_id uuid,
  add column landing_level_id   uuid,
  add column landing_x real check (landing_x between 0 and 1),
  add column landing_y real check (landing_y between 0 and 1),
  add column description jsonb check (is_i18n(description)),
  add column tip         jsonb check (is_i18n(tip)),
  add constraint lineups_landing_callout_fkey foreign key (landing_callout_id, map_id) references map_callouts (id, map_id),
  add constraint lineups_landing_level_fkey   foreign key (landing_level_id, map_id)   references map_levels (id, map_id),
  add constraint lineups_id_map_key unique (id, map_id);

-- ---------- Throw mechanics ----------
-- One row per way to throw the same lineup. Position 1 is the main one.
create table lineup_throw_mechanics (
  id                 uuid primary key default gen_random_uuid(),
  lineup_id          uuid not null references lineups (id) on delete cascade,
  position           smallint not null default 1 check (position between 1 and 9),
  throw_technique_id uuid not null references throw_techniques (id) on delete restrict,
  movement           throw_movement not null default 'none',
  direction          throw_direction,
  requires_jump      boolean not null default false,
  requires_crouch    boolean not null default false,
  release_timing     jsonb check (is_i18n(release_timing)),
  note               jsonb check (is_i18n(note)),
  unique (lineup_id, position),
  unique (id, lineup_id),
  check ((movement = 'none') = (direction is null))
);

-- Actions with the same beat happen together; a higher beat happens later.
create table lineup_actions (
  id           uuid primary key default gen_random_uuid(),
  lineup_id    uuid not null,
  mechanics_id uuid not null,
  beat         smallint not null check (beat between 1 and 20),
  sort_order   smallint not null default 0,
  input        throw_input not null,
  action       throw_action not null,
  -- Measured delay after the previous beat. Null means it has not been measured.
  delay_ms     int check (delay_ms between 0 and 10000),
  note         jsonb check (is_i18n(note)),
  foreign key (mechanics_id, lineup_id) references lineup_throw_mechanics (id, lineup_id) on delete cascade,
  unique (mechanics_id, beat, input)
);
create index on lineup_actions (lineup_id);

insert into lineup_throw_mechanics (lineup_id, throw_technique_id)
select id, throw_technique_id from lineups;

-- ---------- Steps become stages, media becomes screenshots and videos ----------
alter table lineup_steps
  add column stage step_stage not null default 'extra',
  add column title jsonb check (is_i18n(title)),
  add unique (id, lineup_id);
update lineup_steps set stage = (array['start_position', 'crosshair', 'throw', 'result'])[position]::step_stage
where position <= 4;
alter table lineup_steps drop column media_id;
drop table lineup_media;
drop type media_role;
drop type media_kind;

create table lineup_screenshots (
  id           uuid primary key default gen_random_uuid(),
  lineup_id    uuid not null references lineups (id) on delete cascade,
  step_id      uuid not null,
  sort_order   smallint not null default 0,
  storage_path text not null,
  description  jsonb not null check (is_i18n(description)),
  -- Shapes drawn over the image, in 0..1 image coordinates. Validated by the app's schema.
  annotations  jsonb not null default '[]' check (jsonb_typeof(annotations) = 'array' and jsonb_array_length(annotations) <= 20),
  verification verification_status not null default 'pending',
  width_px     int check (width_px > 0),
  height_px    int check (height_px > 0),
  size_bytes   bigint check (size_bytes > 0),
  blurhash     text,
  foreign key (step_id, lineup_id) references lineup_steps (id, lineup_id) on delete cascade
);
create index on lineup_screenshots (lineup_id);
create index on lineup_screenshots (step_id, sort_order);

create table video_sources (
  id              uuid primary key default gen_random_uuid(),
  platform        video_platform not null,
  creator_name    text not null check (length(btrim(creator_name)) between 1 and 120),
  channel_url     text check (channel_url ~ '^https://'),
  permission      video_permission not null default 'link_only',
  permission_note text check (length(permission_note) <= 1000),
  created_by      uuid references users (id) on delete set null default auth.uid(),
  created_at      timestamptz not null default now()
);

create table lineup_videos (
  id            uuid primary key default gen_random_uuid(),
  lineup_id     uuid not null references lineups (id) on delete cascade,
  source_id     uuid not null references video_sources (id) on delete restrict,
  title         text not null check (length(btrim(title)) between 1 and 200),
  original_url  text check (original_url ~ '^https://'),
  storage_path  text,
  start_seconds int not null default 0 check (start_seconds >= 0),
  sort_order    smallint not null default 0,
  check (num_nonnulls(original_url, storage_path) >= 1)
);
create index on lineup_videos (lineup_id, sort_order);
create index on lineup_videos (source_id);

create function check_video_permission() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.storage_path is not null and not exists (
    select 1 from public.video_sources where id = new.source_id and permission = 'hosted') then
    raise exception 'Storing a video file needs a source with "hosted" permission' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger lineup_videos_permission before insert or update on lineup_videos
  for each row execute function check_video_permission();

-- ---------- Coverage ----------
-- primary / secondary: what the grenade covers. blocks: the enemy position or rotation it denies.
create table lineup_coverage_areas (
  id         uuid primary key default gen_random_uuid(),
  lineup_id  uuid not null,
  map_id     uuid not null,
  callout_id uuid not null,
  role       coverage_role not null default 'primary',
  note       jsonb check (is_i18n(note)),
  foreign key (lineup_id, map_id)  references lineups (id, map_id) on update cascade on delete cascade,
  foreign key (callout_id, map_id) references map_callouts (id, map_id),
  unique (lineup_id, callout_id, role)
);
create index on lineup_coverage_areas (callout_id);

-- ---------- Verification history ----------
create table lineup_verification_history (
  id          uuid primary key default gen_random_uuid(),
  lineup_id   uuid not null references lineups (id) on delete cascade,
  status      verification_status not null,
  game_build  text,
  notes       text check (length(notes) <= 2000),
  verified_by uuid references users (id) on delete set null,
  created_at  timestamptz not null default now()
);
create index on lineup_verification_history (lineup_id, created_at desc);

alter table user_settings
  add column key_bindings jsonb not null default '{}' check (jsonb_typeof(key_bindings) = 'object');

insert into throw_techniques (slug, name, sort_order) values
  ('w-jump-throw',      '{"en": "W + Jumpthrow", "ru": "W + Jumpthrow"}', 45),
  ('w-run-throw',       '{"en": "W + Run throw", "ru": "W + бросок с разбега"}', 55),
  ('crouch-jump-throw', '{"en": "Crouch + Jumpthrow", "ru": "Присед + Jumpthrow"}', 85)
on conflict (slug) do nothing;

-- ---------- Functions that changed ----------
-- Verification can now change only through set_verification(), so history is always complete.
create or replace function guard_lineup() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.rating_count := 0; new.rating_avg := null; new.favorite_count := 0;
      new.verified_by := null; new.verified_at := null; new.verified_game_build := null;
      if not public.is_staff() then
        new.status := 'draft'; new.published_at := null; new.verification := 'pending';
      elsif new.verification <> 'demo' then
        new.verification := 'pending';
      end if;
    else
      new.rating_count := old.rating_count; new.rating_avg := old.rating_avg;
      new.favorite_count := old.favorite_count;
      if (new.verification, new.verified_by, new.verified_at, new.verified_game_build)
         is distinct from (old.verification, old.verified_by, old.verified_at, old.verified_game_build) then
        raise exception 'Use set_verification() to change verification' using errcode = '42501';
      end if;
      if not public.is_staff() and (new.status, new.author_id, new.published_at)
         is distinct from (old.status, old.author_id, old.published_at) then
        raise exception 'Only moderators can publish a lineup' using errcode = '42501';
      end if;
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;

-- A screenshot follows its lineup's review: contributors cannot label their own as verified.
create function guard_screenshot() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('anon', 'authenticated') and not public.is_staff() then
    if tg_op = 'INSERT' then
      new.verification := 'pending';
    elsif new.storage_path is distinct from old.storage_path
       or new.annotations is distinct from old.annotations
       or new.verification is distinct from old.verification then
      new.verification := 'pending';
    end if;
  end if;
  return new;
end $$;
create trigger lineup_screenshots_guard before insert or update on lineup_screenshots
  for each row execute function guard_screenshot();

create or replace function check_publishable() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'published' then
    if (select count(distinct stage) from public.lineup_steps
        where lineup_id = new.id and stage <> 'extra') < 4 then
      raise exception 'A published lineup needs all four stages: position, crosshair, throw, result' using errcode = '23514';
    end if;
    if not exists (select 1 from public.lineup_throw_mechanics where lineup_id = new.id and position = 1) then
      raise exception 'A published lineup needs a main throw' using errcode = '23514';
    end if;
    if exists (
      select 1 from public.lineup_throw_mechanics m
      where m.lineup_id = new.id and (
        not exists (select 1 from public.lineup_actions a where a.mechanics_id = m.id
                    and a.input in ('primary_attack', 'secondary_attack') and a.action in ('press', 'release'))
        or m.requires_jump <> exists (select 1 from public.lineup_actions a where a.mechanics_id = m.id and a.input = 'jump')
        or m.requires_crouch <> exists (select 1 from public.lineup_actions a where a.mechanics_id = m.id and a.input = 'crouch'))) then
      raise exception 'Key actions must include the throw and match the jump and crouch flags' using errcode = '23514';
    end if;
    new.published_at := coalesce(new.published_at, now());
  end if;
  return new;
end $$;

create or replace function set_lineup_search_text() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select lower(concat_ws(' ', new.name ->> 'en', new.name ->> 'ru', m.name, g.name ->> 'en', g.name ->> 'ru',
    (select string_agg(concat_ws(' ', c.name ->> 'en', c.name ->> 'ru', array_to_string(c.alt_names, ' ')), ' ')
     from public.map_callouts c
     where c.id in (new.start_callout_id, new.target_callout_id, new.landing_callout_id))))
  into new.search_text
  from public.maps m, public.grenades g
  where m.id = new.map_id and g.id = new.grenade_id;
  new.search_text := coalesce(new.search_text, '');
  return new;
end $$;

create or replace function refresh_search_text() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.lineups set search_text = ''
  where map_id = new.id or grenade_id = new.id
     or start_callout_id = new.id or target_callout_id = new.id or landing_callout_id = new.id;
  return null;
end $$;
drop trigger areas_renamed on map_callouts;
create trigger callouts_renamed after update of name, alt_names on map_callouts
  for each row when ((old.name, old.alt_names) is distinct from (new.name, new.alt_names))
  execute function refresh_search_text();

create or replace function submit_lineup(p_lineup uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare new_id uuid;
begin
  if not public.can_contribute() or not exists (
    select 1 from public.lineups
    where id = p_lineup and author_id = (select auth.uid()) and status = 'draft') then
    raise exception 'You can only submit your own draft' using errcode = '42501';
  end if;
  update public.lineups set verification = 'pending' where id = p_lineup and verification = 'rejected';
  insert into public.user_submissions (lineup_id, submitter_id)
  values (p_lineup, (select auth.uid())) returning id into new_id;
  return new_id;
end $$;

drop function verify_lineup;
create function set_verification(p_lineup uuid, p_status verification_status, p_game_build text default null, p_notes text default null)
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
    -- The last successful test stays visible when a lineup later needs retesting.
    verified_by         = case when p_status = 'verified' then (select auth.uid()) else verified_by end,
    verified_at         = case when p_status = 'verified' then now() else verified_at end,
    verified_game_build = case when p_status = 'verified' then btrim(p_game_build) else verified_game_build end,
    status              = case when p_status = 'rejected' and status = 'published' then 'archived' else status end
  where id = p_lineup and verification <> 'demo';
  if not found then
    raise exception 'Lineup not found, or it is demo content' using errcode = 'P0002';
  end if;
  insert into public.lineup_verification_history (lineup_id, status, game_build, notes, verified_by)
  values (p_lineup, p_status, nullif(btrim(p_game_build), ''), p_notes, (select auth.uid()));
end $$;

create or replace function review_submission(p_submission uuid, p_decision submission_status, p_note text default null)
returns void
language plpgsql security definer set search_path = '' as $$
declare v_lineup uuid;
begin
  if not public.is_staff() then
    raise exception 'Moderators only' using errcode = '42501';
  end if;
  if p_decision = 'pending' then
    raise exception 'Choose approved, rejected or changes_requested' using errcode = '22023';
  end if;
  update public.user_submissions
  set status = p_decision, review_note = p_note,
      reviewed_by = (select auth.uid()), reviewed_at = now()
  where id = p_submission and status = 'pending'
  returning lineup_id into v_lineup;
  if v_lineup is null then
    raise exception 'Submission is not pending' using errcode = 'P0002';
  end if;
  if p_decision = 'approved' then
    update public.lineups set status = 'published' where id = v_lineup;
  elsif p_decision = 'rejected' then
    perform public.set_verification(v_lineup, 'rejected', null, p_note);
  end if;
  insert into public.audit_log (actor_id, action, entity_id, detail)
  values ((select auth.uid()), 'submission.' || p_decision, v_lineup, jsonb_build_object('note', p_note));
end $$;

create function search_lineups(
  p_query text default null, p_map uuid default null, p_grenade uuid default null,
  p_side team_side default null, p_bombsite bombsite default null,
  p_difficulty difficulty default null, p_start_callout uuid default null, p_target_callout uuid default null,
  p_verified_only boolean default false,
  p_before timestamptz default null, p_before_id uuid default null, p_limit int default 20)
returns setof lineups
language sql stable security invoker set search_path = '' as $$
  select l.* from public.lineups l
  where l.status = 'published'
    and (p_map            is null or l.map_id = p_map)
    and (p_grenade        is null or l.grenade_id = p_grenade)
    and (p_side           is null or l.side = p_side)
    and (p_bombsite       is null or l.bombsite = p_bombsite)
    and (p_difficulty     is null or l.difficulty = p_difficulty)
    and (p_start_callout  is null or l.start_callout_id = p_start_callout)
    and (p_target_callout is null or l.target_callout_id = p_target_callout)
    and (not p_verified_only or l.verification = 'verified')
    and (p_query is null or l.search_text like all (
          select '%' || replace(replace(replace(w, '\', '\\'), '%', '\%'), '_', '\_') || '%'
          from unnest(string_to_array(lower(btrim(p_query)), ' ')) w where w <> ''))
    and (p_before is null or (l.published_at, l.id) < (p_before, p_before_id))
  order by l.published_at desc, l.id desc
  limit least(greatest(p_limit, 1), 50)
$$;

-- ---------- Move existing rows, then tighten ----------
update lineups set landing_callout_id = target_callout_id, landing_level_id = target_level_id,
                   landing_x = target_x, landing_y = target_y;
alter table lineups
  alter column landing_callout_id set not null,
  drop column throw_technique_id,
  drop column aim_description,
  drop constraint published_needs_markers,
  add constraint published_needs_markers check (
    status <> 'published' or (
      published_at is not null
      and start_level_id is not null and target_level_id is not null and landing_level_id is not null
      and start_x   is not null and start_y   is not null
      and target_x  is not null and target_y  is not null
      and landing_x is not null and landing_y is not null)),
  add constraint rejected_is_never_public check (status <> 'published' or verification::text <> 'rejected');
create index on lineups (landing_callout_id);

-- ---------- Access ----------
alter table map_coordinates             enable row level security;
alter table lineup_throw_mechanics      enable row level security;
alter table lineup_actions              enable row level security;
alter table lineup_screenshots          enable row level security;
alter table lineup_videos               enable row level security;
alter table lineup_coverage_areas       enable row level security;
alter table video_sources               enable row level security;
alter table lineup_verification_history enable row level security;

create policy read on map_coordinates for select using (exists (select 1 from maps m where m.id = map_id));
create policy admin_write on map_coordinates for all to authenticated using ((select is_admin())) with check ((select is_admin()));

do $$ declare t text; begin
  foreach t in array array['lineup_throw_mechanics', 'lineup_actions', 'lineup_screenshots', 'lineup_videos', 'lineup_coverage_areas'] loop
    execute format('create policy read on %I for select using (can_view_lineup(lineup_id))', t);
    execute format('create policy write on %I for all to authenticated using (can_edit_lineup(lineup_id)) with check (can_edit_lineup(lineup_id))', t);
  end loop;
end $$;

create policy read on lineup_verification_history for select using (can_view_lineup(lineup_id));

create policy read on video_sources for select using (true);
create policy add on video_sources for insert to authenticated with check (
  (created_by = (select auth.uid()) and permission = 'link_only' and (select can_contribute())) or (select is_staff()));
create policy staff_edit on video_sources for update to authenticated using ((select is_staff())) with check ((select is_staff()));
create policy staff_remove on video_sources for delete to authenticated using ((select is_staff()));

revoke all on map_coordinates, lineup_throw_mechanics, lineup_actions, lineup_screenshots, lineup_videos,
  lineup_coverage_areas, video_sources, lineup_verification_history from anon, authenticated;
grant select on map_coordinates, lineup_throw_mechanics, lineup_actions, lineup_screenshots, lineup_videos,
  lineup_coverage_areas, lineup_verification_history to anon, authenticated;
-- permission_note is internal, so it is left out.
grant select (id, platform, creator_name, channel_url, permission, created_by, created_at) on video_sources to anon, authenticated;
grant insert, update, delete on map_coordinates, lineup_throw_mechanics, lineup_actions, lineup_screenshots,
  lineup_videos, lineup_coverage_areas, video_sources to authenticated;
grant all on map_coordinates, lineup_throw_mechanics, lineup_actions, lineup_screenshots, lineup_videos,
  lineup_coverage_areas, video_sources, lineup_verification_history to service_role;

revoke execute on function search_lineups, set_verification, check_video_permission, guard_screenshot from public, anon, authenticated;
grant execute on function search_lineups to anon, authenticated, service_role;
grant execute on function set_verification to authenticated, service_role;
