-- CS2 Utility: initial schema (Supabase / PostgreSQL 15+)
-- Localised text is jsonb keyed by language: {"en": "...", "ru": "..."}. "en" is required.
-- Storage buckets and their policies are a separate Phase 3 migration.

create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;

-- ---------- Types ----------
create type team_side           as enum ('t', 'ct');
create type bombsite            as enum ('a', 'b');
create type difficulty          as enum ('easy', 'medium', 'hard');
create type content_status      as enum ('draft', 'published', 'archived');
create type verification_status as enum ('demo', 'unverified', 'verified', 'outdated');
create type submission_status   as enum ('pending', 'changes_requested', 'approved', 'rejected');
create type media_kind          as enum ('image', 'video');
create type media_role          as enum ('preview', 'start_position', 'crosshair', 'landing', 'step');
create type app_role            as enum ('user', 'moderator', 'admin');
create type report_status       as enum ('open', 'resolved', 'dismissed');

create function is_i18n(v jsonb) returns boolean
language sql immutable as $$
  select jsonb_typeof(v) = 'object'
     and jsonb_typeof(v -> 'en') = 'string'
     and length(btrim(v ->> 'en')) > 0
$$;

-- ---------- Users ----------
-- Public profile only. Email stays in auth.users; role and bans live in user_access.
create table users (
  id           uuid primary key references auth.users (id) on delete cascade,
  username     text not null unique check (username ~ '^[A-Za-z0-9_]{3,24}$'),
  display_name text check (length(display_name) between 1 and 40),
  avatar_path  text,
  created_at   timestamptz not null default now()
);

create table user_access (
  user_id      uuid primary key references users (id) on delete cascade,
  role         app_role not null default 'user',
  banned_until timestamptz
);

create table user_settings (
  user_id            uuid primary key references users (id) on delete cascade,
  locale             text not null default 'en' check (locale ~ '^[a-z]{2}$'),
  notify_new_lineups boolean not null default false
);

create table user_blocks (
  blocker_id uuid not null references users (id) on delete cascade,
  blocked_id uuid not null references users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index on user_blocks (blocked_id);

create table push_tokens (
  token      text primary key,
  user_id    uuid not null references users (id) on delete cascade,
  platform   text not null check (platform in ('ios', 'android')),
  updated_at timestamptz not null default now()
);
create index on push_tokens (user_id);

-- ---------- Catalogue ----------
create table maps (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name           text not null,
  is_active_duty boolean not null default false,
  status         content_status not null default 'draft',
  preview_path   text,
  sort_order     int not null default 0,
  updated_at     timestamptz not null default now()
);

-- One row per radar image. Nuke and Vertigo need two.
create table map_levels (
  id         uuid primary key default gen_random_uuid(),
  map_id     uuid not null references maps (id) on delete cascade,
  name       jsonb not null check (is_i18n(name)),
  radar_path text,
  width_px   int check (width_px > 0),
  height_px  int check (height_px > 0),
  sort_order int not null default 0,
  unique (id, map_id)
);
create index on map_levels (map_id);

-- Callouts such as "T Spawn" or "Window".
create table map_areas (
  id       uuid primary key default gen_random_uuid(),
  map_id   uuid not null references maps (id) on delete cascade,
  slug     text not null check (slug ~ '^[a-z0-9-]+$'),
  name     jsonb not null check (is_i18n(name)),
  bombsite bombsite,
  unique (map_id, slug),
  unique (id, map_id)
);

create table grenades (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique,
  name       jsonb not null check (is_i18n(name)),
  sort_order int not null default 0
);

create table throw_techniques (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique,
  name       jsonb not null check (is_i18n(name)),
  sort_order int not null default 0
);

create table lineups (
  id                 uuid primary key default gen_random_uuid(),
  map_id             uuid not null references maps (id) on delete restrict,
  grenade_id         uuid not null references grenades (id) on delete restrict,
  throw_technique_id uuid not null references throw_techniques (id) on delete restrict,
  side               team_side not null,
  bombsite           bombsite,                    -- null = mid or not site-specific
  difficulty         difficulty not null,
  name               jsonb not null check (is_i18n(name)),
  aim_description    jsonb not null check (is_i18n(aim_description)),

  start_area_id   uuid not null,
  target_area_id  uuid not null,
  start_level_id  uuid,
  target_level_id uuid,
  -- Marker positions as a 0..1 fraction of the radar image.
  start_x  real check (start_x  between 0 and 1),
  start_y  real check (start_y  between 0 and 1),
  target_x real check (target_x between 0 and 1),
  target_y real check (target_y between 0 and 1),
  -- Optional in-game "getpos" values, for practice commands.
  world_x real, world_y real, world_z real,
  view_pitch real check (view_pitch between -90 and 90),
  view_yaw   real check (view_yaw between -180 and 180),

  status              content_status not null default 'draft',
  verification        verification_status not null default 'unverified',
  verified_by         uuid references users (id) on delete set null,
  verified_at         timestamptz,
  verified_game_build text,
  author_id           uuid references users (id) on delete set null,

  rating_count   int not null default 0,
  rating_avg     numeric(3, 2),
  favorite_count int not null default 0,
  search_text    text not null default '',

  published_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  -- Composite keys stop a lineup from using another map's callouts or radar.
  foreign key (start_area_id,   map_id) references map_areas  (id, map_id),
  foreign key (target_area_id,  map_id) references map_areas  (id, map_id),
  foreign key (start_level_id,  map_id) references map_levels (id, map_id),
  foreign key (target_level_id, map_id) references map_levels (id, map_id),

  constraint verified_needs_evidence check (
    verification <> 'verified' or (verified_at is not null and verified_game_build is not null)),
  constraint published_needs_markers check (
    status <> 'published' or (
      published_at is not null
      and start_level_id is not null and target_level_id is not null
      and start_x  is not null and start_y  is not null
      and target_x is not null and target_y is not null))
);
create index lineups_map_feed_idx on lineups (map_id, published_at desc, id desc) where status = 'published';
create index lineups_new_idx      on lineups (published_at desc, id desc)         where status = 'published';
create index lineups_popular_idx  on lineups (favorite_count desc, id desc)       where status = 'published';
create index lineups_search_idx   on lineups using gin (search_text extensions.gin_trgm_ops);
create index on lineups (author_id);
create index on lineups (start_area_id);
create index on lineups (target_area_id);

create table lineup_media (
  id           uuid primary key default gen_random_uuid(),
  lineup_id    uuid not null references lineups (id) on delete cascade,
  kind         media_kind not null,
  role         media_role not null,
  storage_path text not null unique,
  width_px     int check (width_px > 0),
  height_px    int check (height_px > 0),
  duration_ms  int check (duration_ms > 0),
  size_bytes   bigint check (size_bytes > 0),
  blurhash     text,
  sort_order   int not null default 0,
  unique (id, lineup_id)
);
create index on lineup_media (lineup_id, sort_order);

create table lineup_steps (
  id          uuid primary key default gen_random_uuid(),
  lineup_id   uuid not null references lineups (id) on delete cascade,
  position    smallint not null check (position between 1 and 20),
  instruction jsonb not null check (is_i18n(instruction)),
  media_id    uuid,
  unique (lineup_id, position) deferrable initially immediate,
  foreign key (media_id, lineup_id) references lineup_media (id, lineup_id)
    on delete set null (media_id)
);

-- ---------- User activity ----------
create table favorites (
  user_id    uuid not null references users (id) on delete cascade,
  lineup_id  uuid not null references lineups (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, lineup_id)
);
create index on favorites (lineup_id);

create table recent_views (
  user_id   uuid not null references users (id) on delete cascade,
  lineup_id uuid not null references lineups (id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (user_id, lineup_id)
);
create index on recent_views (user_id, viewed_at desc);
create index on recent_views (lineup_id);

create table ratings (
  user_id    uuid not null references users (id) on delete cascade,
  lineup_id  uuid not null references lineups (id) on delete cascade,
  score      smallint not null check (score between 1 and 5),
  updated_at timestamptz not null default now(),
  primary key (user_id, lineup_id)
);
create index on ratings (lineup_id);

create table comments (
  id         uuid primary key default gen_random_uuid(),
  lineup_id  uuid not null references lineups (id) on delete cascade,
  author_id  uuid not null references users (id) on delete cascade,
  body       text not null check (length(btrim(body)) between 1 and 1000),
  is_hidden  boolean not null default false,
  created_at timestamptz not null default now()
);
create index on comments (lineup_id, created_at desc, id desc);
create index on comments (author_id);

-- ---------- Moderation ----------
-- A submission is the review record; the content itself is a draft row in lineups.
create table user_submissions (
  id           uuid primary key default gen_random_uuid(),
  lineup_id    uuid not null references lineups (id) on delete cascade,
  submitter_id uuid references users (id) on delete set null,
  status       submission_status not null default 'pending',
  review_note  text check (length(review_note) <= 2000),
  reviewed_by  uuid references users (id) on delete set null,
  reviewed_at  timestamptz,
  created_at   timestamptz not null default now()
);
create unique index one_pending_submission on user_submissions (lineup_id) where status = 'pending';
create index on user_submissions (status, created_at);
create index on user_submissions (submitter_id);
create index on user_submissions (lineup_id);

create table reports (
  id          uuid primary key default gen_random_uuid(),
  reporter_id uuid references users (id) on delete set null,
  lineup_id   uuid references lineups (id) on delete cascade,
  comment_id  uuid references comments (id) on delete cascade,
  user_id     uuid references users (id) on delete cascade,
  reason      text not null check (length(btrim(reason)) between 1 and 1000),
  status      report_status not null default 'open',
  handled_by  uuid references users (id) on delete set null,
  created_at  timestamptz not null default now(),
  check (num_nonnulls(lineup_id, comment_id, user_id) = 1)
);
create index on reports (status, created_at);

create table audit_log (
  id         bigint generated always as identity primary key,
  actor_id   uuid references users (id) on delete set null,
  action     text not null,
  entity_id  uuid,
  detail     jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- ---------- Permission helpers ----------
create function is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.user_access
    where user_id = (select auth.uid())
      and role in ('moderator', 'admin')
      and (banned_until is null or banned_until < now()))
$$;

create function is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.user_access
    where user_id = (select auth.uid())
      and role = 'admin'
      and (banned_until is null or banned_until < now()))
$$;

create function can_contribute() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.user_access
    where user_id = (select auth.uid())
      and (banned_until is null or banned_until < now()))
$$;

create function is_published(p_lineup uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.lineups l join public.maps m on m.id = l.map_id
                 where l.id = p_lineup and l.status = 'published' and m.status = 'published')
$$;

create function can_view_lineup(p_lineup uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_published(p_lineup) or public.is_staff() or exists (
    select 1 from public.lineups where id = p_lineup and author_id = (select auth.uid()))
$$;

-- Authors may edit their own draft, but not while it is being reviewed.
create function can_edit_lineup(p_lineup uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_staff() or (public.can_contribute() and exists (
    select 1 from public.lineups l
    where l.id = p_lineup and l.author_id = (select auth.uid()) and l.status = 'draft'
      and not exists (select 1 from public.user_submissions s
                      where s.lineup_id = l.id and s.status = 'pending')))
$$;

-- ---------- Triggers ----------
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.users (id, username)
  values (new.id, 'player_' || substr(md5(new.id::text), 1, 16));
  insert into public.user_access (user_id) values (new.id);
  insert into public.user_settings (user_id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- Non-staff cannot publish, verify, reassign or alter counters, whatever the client sends.
-- Security invoker on purpose: current_user is the API role for direct writes, and the
-- function owner for writes made by the security definer functions below.
create function guard_lineup() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.rating_count := 0; new.rating_avg := null; new.favorite_count := 0;
      if not public.is_staff() then
        new.status := 'draft'; new.verification := 'unverified'; new.published_at := null;
        new.verified_by := null; new.verified_at := null; new.verified_game_build := null;
      end if;
    else
      new.rating_count := old.rating_count; new.rating_avg := old.rating_avg;
      new.favorite_count := old.favorite_count;
      if not public.is_staff() and
         (new.status, new.verification, new.verified_by, new.verified_at,
          new.verified_game_build, new.author_id, new.published_at)
         is distinct from
         (old.status, old.verification, old.verified_by, old.verified_at,
          old.verified_game_build, old.author_id, old.published_at) then
        raise exception 'Only moderators can publish or verify a lineup' using errcode = '42501';
      end if;
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger lineups_10_guard before insert or update on lineups
  for each row execute function guard_lineup();

create function check_publishable() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'published' then
    if not exists (select 1 from public.lineup_steps where lineup_id = new.id) then
      raise exception 'A published lineup needs at least one step' using errcode = '23514';
    end if;
    new.published_at := coalesce(new.published_at, now());
  end if;
  return new;
end $$;
create trigger lineups_20_publishable before insert or update of status on lineups
  for each row execute function check_publishable();

create function set_lineup_search_text() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select lower(concat_ws(' ',
    new.name ->> 'en', new.name ->> 'ru', m.name,
    g.name ->> 'en', g.name ->> 'ru',
    s.name ->> 'en', s.name ->> 'ru', t.name ->> 'en', t.name ->> 'ru'))
  into new.search_text
  from public.maps m, public.grenades g, public.map_areas s, public.map_areas t
  where m.id = new.map_id and g.id = new.grenade_id
    and s.id = new.start_area_id and t.id = new.target_area_id;
  new.search_text := coalesce(new.search_text, '');
  return new;
end $$;
create trigger lineups_30_search before insert or update on lineups
  for each row execute function set_lineup_search_text();

-- Renaming a map, callout or grenade refreshes the lineups that mention it.
create function refresh_search_text() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.lineups set search_text = ''
  where map_id = new.id or grenade_id = new.id
     or start_area_id = new.id or target_area_id = new.id;
  return null;
end $$;
create trigger maps_renamed after update of name on maps
  for each row when (old.name is distinct from new.name) execute function refresh_search_text();
create trigger areas_renamed after update of name on map_areas
  for each row when (old.name is distinct from new.name) execute function refresh_search_text();
create trigger grenades_renamed after update of name on grenades
  for each row when (old.name is distinct from new.name) execute function refresh_search_text();

create function sync_rating() returns trigger
language plpgsql security definer set search_path = '' as $$
declare target uuid := coalesce(new.lineup_id, old.lineup_id);
begin
  update public.lineups l
  set (rating_count, rating_avg) =
      (select count(*), round(avg(score), 2) from public.ratings where lineup_id = target)
  where l.id = target;
  return null;
end $$;
create trigger ratings_sync after insert or update or delete on ratings
  for each row execute function sync_rating();

create function sync_favorites() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.lineups set favorite_count = favorite_count + 1 where id = new.lineup_id;
  else
    update public.lineups set favorite_count = greatest(favorite_count - 1, 0) where id = old.lineup_id;
  end if;
  return null;
end $$;
create trigger favorites_sync after insert or delete on favorites
  for each row execute function sync_favorites();

-- ---------- API functions ----------
create function submit_lineup(p_lineup uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare new_id uuid;
begin
  if not public.can_contribute() or not exists (
    select 1 from public.lineups
    where id = p_lineup and author_id = (select auth.uid()) and status = 'draft') then
    raise exception 'You can only submit your own draft' using errcode = '42501';
  end if;
  insert into public.user_submissions (lineup_id, submitter_id)
  values (p_lineup, (select auth.uid())) returning id into new_id;
  return new_id;
end $$;

-- Approving publishes as "unverified". Verifying is a separate act: verify_lineup().
create function review_submission(p_submission uuid, p_decision submission_status, p_note text default null)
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
  end if;
  insert into public.audit_log (actor_id, action, entity_id, detail)
  values ((select auth.uid()), 'submission.' || p_decision, v_lineup, jsonb_build_object('note', p_note));
end $$;

create function verify_lineup(p_lineup uuid, p_game_build text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_staff() then
    raise exception 'Moderators only' using errcode = '42501';
  end if;
  update public.lineups
  set verification = 'verified', verified_by = (select auth.uid()),
      verified_at = now(), verified_game_build = p_game_build
  where id = p_lineup and verification <> 'demo';
  if not found then
    raise exception 'Lineup not found, or it is demo content' using errcode = 'P0002';
  end if;
  insert into public.audit_log (actor_id, action, entity_id, detail)
  values ((select auth.uid()), 'lineup.verified', p_lineup, jsonb_build_object('build', p_game_build));
end $$;

-- One function for map screen, search and feeds. Keyset pagination: pass the last row's
-- published_at and id to get the next page.
create function search_lineups(
  p_query text default null, p_map uuid default null, p_grenade uuid default null,
  p_side team_side default null, p_bombsite bombsite default null,
  p_difficulty difficulty default null, p_start_area uuid default null,
  p_verified_only boolean default false,
  p_before timestamptz default null, p_before_id uuid default null, p_limit int default 20)
returns setof lineups
language sql stable security invoker set search_path = '' as $$
  select l.* from public.lineups l
  where l.status = 'published'
    and (p_map        is null or l.map_id = p_map)
    and (p_grenade    is null or l.grenade_id = p_grenade)
    and (p_side       is null or l.side = p_side)
    and (p_bombsite   is null or l.bombsite = p_bombsite)
    and (p_difficulty is null or l.difficulty = p_difficulty)
    and (p_start_area is null or l.start_area_id = p_start_area)
    and (not p_verified_only or l.verification = 'verified')
    -- Every typed word must match, in any order.
    and (p_query is null or l.search_text like all (
          select '%' || replace(replace(replace(w, '\', '\\'), '%', '\%'), '_', '\_') || '%'
          from unnest(string_to_array(lower(btrim(p_query)), ' ')) w where w <> ''))
    and (p_before is null or (l.published_at, l.id) < (p_before, p_before_id))
  order by l.published_at desc, l.id desc
  limit least(greatest(p_limit, 1), 50)
$$;

create view map_summaries with (security_invoker = true) as
select m.*, coalesce(c.lineup_count, 0) as lineup_count,
       coalesce(c.grenade_ids, '{}') as grenade_ids
from maps m
left join lateral (
  select count(*)::int as lineup_count, array_agg(distinct grenade_id) as grenade_ids
  from lineups l where l.map_id = m.id and l.status = 'published') c on true;

-- ---------- Row Level Security ----------
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Catalogue: public reads published content, staff write lineups, admins write maps.
create policy read on maps for select using (status = 'published' or (select is_staff()));
create policy admin_write on maps for all to authenticated using ((select is_admin())) with check ((select is_admin()));
create policy read on map_levels for select using (exists (select 1 from maps m where m.id = map_id));
create policy admin_write on map_levels for all to authenticated using ((select is_admin())) with check ((select is_admin()));
create policy read on map_areas for select using (exists (select 1 from maps m where m.id = map_id));
create policy admin_write on map_areas for all to authenticated using ((select is_admin())) with check ((select is_admin()));
create policy read on grenades for select using (true);
create policy admin_write on grenades for all to authenticated using ((select is_admin())) with check ((select is_admin()));
create policy read on throw_techniques for select using (true);
create policy admin_write on throw_techniques for all to authenticated using ((select is_admin())) with check ((select is_admin()));

create policy read on lineups for select using (
  (status = 'published' and exists (select 1 from maps m where m.id = map_id and m.status = 'published'))
  or author_id = (select auth.uid()) or (select is_staff()));
create policy create_own on lineups for insert to authenticated
  with check ((author_id = (select auth.uid()) and (select can_contribute())) or (select is_staff()));
create policy edit on lineups for update to authenticated
  using (can_edit_lineup(id)) with check (author_id = (select auth.uid()) or (select is_staff()));
create policy remove on lineups for delete to authenticated using (can_edit_lineup(id));

create policy read on lineup_steps for select using (can_view_lineup(lineup_id));
create policy write on lineup_steps for all to authenticated using (can_edit_lineup(lineup_id)) with check (can_edit_lineup(lineup_id));
create policy read on lineup_media for select using (can_view_lineup(lineup_id));
create policy write on lineup_media for all to authenticated using (can_edit_lineup(lineup_id)) with check (can_edit_lineup(lineup_id));

-- Users
create policy read on users for select using (true);
create policy edit_self on users for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy read on user_access for select to authenticated using (user_id = (select auth.uid()) or (select is_staff()));
create policy admin_edit on user_access for update to authenticated using ((select is_admin())) with check ((select is_admin()));
create policy own on user_settings for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own on user_blocks for all to authenticated using (blocker_id = (select auth.uid())) with check (blocker_id = (select auth.uid()));
create policy own on push_tokens for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Activity
create policy own on favorites for all to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and is_published(lineup_id));
create policy own on recent_views for all to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and is_published(lineup_id));
create policy own on ratings for all to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and (select can_contribute()) and is_published(lineup_id));

create policy read on comments for select using (
  (select is_staff()) or author_id = (select auth.uid())
  or (not is_hidden and is_published(lineup_id) and not exists (
        select 1 from user_blocks b
        where b.blocker_id = (select auth.uid()) and b.blocked_id = author_id)));
create policy add on comments for insert to authenticated with check (
  author_id = (select auth.uid()) and not is_hidden and (select can_contribute()) and is_published(lineup_id));
create policy moderate on comments for update to authenticated using ((select is_staff())) with check ((select is_staff()));
create policy remove on comments for delete to authenticated using (author_id = (select auth.uid()) or (select is_staff()));

-- Moderation. Submissions change only through submit_lineup() and review_submission().
create policy read on user_submissions for select to authenticated using (submitter_id = (select auth.uid()) or (select is_staff()));
create policy add on reports for insert to authenticated with check (reporter_id = (select auth.uid()) and status = 'open' and handled_by is null);
create policy read on reports for select to authenticated using (reporter_id = (select auth.uid()) or (select is_staff()));
create policy handle on reports for update to authenticated using ((select is_staff())) with check ((select is_staff()));
create policy read on audit_log for select to authenticated using ((select is_admin()));

-- ---------- Grants (explicit, no reliance on project defaults) ----------
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
grant usage on schema public to anon, authenticated;

grant select on maps, map_levels, map_areas, grenades, throw_techniques, lineups, lineup_steps,
  lineup_media, users, comments, map_summaries to anon, authenticated;
grant insert, update, delete on maps, map_levels, map_areas, grenades, throw_techniques,
  lineups, lineup_steps, lineup_media, user_settings, user_blocks, push_tokens,
  favorites, recent_views, ratings to authenticated;
grant select on user_access, user_settings, user_blocks, push_tokens, favorites, recent_views,
  ratings, user_submissions, reports, audit_log to authenticated;
grant update (username, display_name, avatar_path) on users to authenticated;
grant update (role, banned_until) on user_access to authenticated;
grant insert, delete on comments to authenticated;
grant update (is_hidden) on comments to authenticated;
grant insert on reports to authenticated;
grant update (status, handled_by) on reports to authenticated;

grant execute on function is_i18n(jsonb), is_staff(), is_admin(), can_contribute(), is_published(uuid),
  can_view_lineup(uuid), can_edit_lineup(uuid) to anon, authenticated;
grant execute on function search_lineups to anon, authenticated;
grant execute on function submit_lineup, review_submission, verify_lineup to authenticated;
grant all on all tables in schema public to service_role;
grant execute on all functions in schema public to service_role;
