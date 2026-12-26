-- Access and integrity tests. Local Postgres only: stubs what Supabase provides.
-- Run from the repository root: createdb cs2test && psql -d cs2test -v ON_ERROR_STOP=1 -f supabase/tests/schema_test.sql
\set QUIET on
set client_min_messages = warning;
do $$ begin
  if not exists (select from pg_roles where rolname = 'anon') then
    create role anon; create role authenticated; create role service_role bypassrls;
  end if; end $$;
create schema auth;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role;
\ir ../migrations/20261225120000_initial_schema.sql
\ir ../migrations/20261225200000_lineup_details.sql
-- Stand-in for Supabase Storage.
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets, name text);
alter table storage.objects enable row level security;
grant usage on schema storage to anon, authenticated;
grant select, insert, update, delete on storage.objects to anon, authenticated;
\ir ../migrations/20261225220000_editor.sql
\ir ../migrations/20261226100000_map_points.sql
\ir ../seed.sql

create schema t; grant usage on schema t to public;
create function t.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise info 'ok   %', label; end $$;
-- Runs a statement as the current role and expects it to fail with the given SQLSTATE.
create function t.fails(stmt text, code text, label text) returns void language plpgsql as $$
begin
  begin execute stmt;
  exception when others then
    if sqlstate <> code then raise exception 'FAIL: % (got %: %)', label, sqlstate, sqlerrm; end if;
    raise info 'ok   %', label; return;
  end;
  raise exception 'FAIL: % (statement succeeded)', label;
end $$;
create function t.affects(stmt text, n int, label text) returns void language plpgsql as $$
declare c int; begin execute stmt; get diagnostics c = row_count;
  if c <> n then raise exception 'FAIL: % (% rows)', label, c; end if; raise info 'ok   %', label; end $$;

-- ann = author, bob = other user, mod = moderator, adm = admin
insert into auth.users (id) values
  ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b'),
  ('10000000-0000-0000-0000-00000000000c'), ('20000000-0000-0000-0000-00000000000d');
update user_access set role = 'moderator' where user_id = '10000000-0000-0000-0000-00000000000c';
update user_access set role = 'admin'     where user_id = '20000000-0000-0000-0000-00000000000d';
select t.ok((select count(*) = 4 from users), 'signup creates a profile');

insert into map_callouts (id, map_id, slug, name)
select '00000000-0000-0000-0001-000000000001'::uuid, id, 'test-start', '{"en":"Test start","ru":"Тест старт"}'::jsonb from maps where slug='mirage'
union all select '00000000-0000-0000-0001-000000000002'::uuid, id, 'test-target', '{"en":"Test target"}'::jsonb from maps where slug='mirage'
union all select '00000000-0000-0000-0001-000000000003'::uuid, id, 'other', '{"en":"Other map area"}'::jsonb from maps where slug='nuke';

create function t.new_lineup(p_id uuid, p_author uuid, p_target uuid default '00000000-0000-0000-0001-000000000002')
returns void language sql as $$
  insert into public.lineups (id, map_id, grenade_id, side, difficulty, name,
    start_callout_id, landing_callout_id, target_callout_id, start_level_id, landing_level_id, target_level_id,
    start_x, start_y, landing_x, landing_y, target_x, target_y, author_id,
    status, verification, favorite_count)
  select p_id, m.id, g.id, 't', 'easy', '{"en":"Placeholder smoke","ru":"Тестовый смок"}',
    '00000000-0000-0000-0001-000000000001', p_target, p_target, lv.id, lv.id, lv.id, .1, .1, .2, .2, .2, .2, p_author, 'draft', 'pending', 999
  from public.maps m join public.map_levels lv on lv.map_id = m.id, public.grenades g
  where m.slug='mirage' and g.slug='smoke' $$;
\set L1 '''00000000-0000-0000-0002-000000000001'''
\set ann '''00000000-0000-0000-0000-00000000000a'''
\set bob '''00000000-0000-0000-0000-00000000000b'''
\set mod '''10000000-0000-0000-0000-00000000000c'''
\set adm '''20000000-0000-0000-0000-00000000000d'''

-- ----- author -----
set role authenticated; select set_config('request.jwt.claim.sub', :ann, false);
select t.new_lineup(:L1, :ann);
select t.ok((select favorite_count = 0 from lineups), 'client cannot set counters');
select t.fails($$select t.new_lineup(gen_random_uuid(), '00000000-0000-0000-0000-00000000000b')$$, '42501', 'cannot create a lineup as someone else');
select t.fails($$select t.new_lineup(gen_random_uuid(), '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0001-000000000003')$$, '23503', 'cannot use a callout from another map');
select t.fails($$update lineups set status='published'$$, '42501', 'author cannot publish');
select t.fails($$update lineups set verification='verified', verified_at=now(), verified_game_build='x'$$, '42501', 'author cannot verify');
select t.affects($$update user_access set role='admin'$$, 0, 'user cannot promote themselves');
select t.affects($$update lineups set difficulty='hard'$$, 1, 'author can edit own draft');
insert into lineup_steps (id, lineup_id, position, stage, instruction) values
  ('00000000-0000-0000-0003-000000000001', :L1, 1, 'start_position', '{"en":"Placeholder"}');
insert into lineup_screenshots (lineup_id, step_id, storage_path, description, verification) values
  (:L1, '00000000-0000-0000-0003-000000000001', 'x.webp', '{"en":"Placeholder"}', 'verified');
select t.ok((select verification = 'pending' from lineup_screenshots), 'author cannot label a screenshot verified');
insert into lineup_throw_mechanics (id, lineup_id, throw_technique_id, requires_jump)
  select '00000000-0000-0000-0004-000000000001', :L1, id, true from throw_techniques where slug = 'jump-throw';
insert into lineup_actions (lineup_id, mechanics_id, beat, input, action) values
  (:L1, '00000000-0000-0000-0004-000000000001', 1, 'primary_attack', 'hold'),
  (:L1, '00000000-0000-0000-0004-000000000001', 2, 'primary_attack', 'release');
select t.fails($$insert into lineup_throw_mechanics (lineup_id, position, throw_technique_id, movement) select '00000000-0000-0000-0002-000000000001', 2, id, 'run' from throw_techniques limit 1$$, '23514', 'movement needs a direction');
select t.fails($$insert into lineup_coverage_areas (lineup_id, map_id, callout_id) select '00000000-0000-0000-0002-000000000001', map_id, '00000000-0000-0000-0001-000000000003' from lineups$$, '23503', 'coverage must be on the same map');
select t.fails($$insert into video_sources (platform, creator_name, permission) values ('youtube', 'Someone', 'embed')$$, '42501', 'contributor cannot grant embed permission');
insert into video_sources (id, platform, creator_name) values ('00000000-0000-0000-0005-000000000001', 'youtube', 'Someone');
insert into lineup_videos (lineup_id, source_id, title, original_url) values (:L1, '00000000-0000-0000-0005-000000000001', 'T', 'https://example.com/v');
select t.fails($$insert into lineup_videos (lineup_id, source_id, title, storage_path) values ('00000000-0000-0000-0002-000000000001', '00000000-0000-0000-0005-000000000001', 'T', 'v.mp4')$$, '23514', 'a video file cannot be stored without hosting permission');
select t.fails($$select permission_note from video_sources$$, '42501', 'permission notes are internal');
select submit_lineup(:L1);
select t.affects($$update lineups set difficulty='easy'$$, 0, 'draft is locked during review');
select t.fails($$update user_submissions set status='approved'$$, '42501', 'submitter cannot approve directly');
select t.fails($$select review_submission((select id from user_submissions), 'approved')$$, '42501', 'submitter cannot approve through the API');
-- ----- outsiders -----
select set_config('request.jwt.claim.sub', :bob, false);
select t.ok((select count(*) = 0 from lineups), 'drafts are hidden from other users');
select t.ok((select count(*) = 0 from user_submissions), 'submissions are hidden from other users');
select t.fails($$insert into favorites values (auth.uid(), '00000000-0000-0000-0002-000000000001')$$, '42501', 'cannot favourite a draft');
select t.affects($$update maps set name='x'$$, 0, 'user cannot edit maps');
-- ----- moderator -----
select set_config('request.jwt.claim.sub', :mod, false);
select t.fails($$select review_submission((select id from user_submissions), 'approved')$$, '23514', 'cannot publish without all four stages');
insert into lineup_steps (lineup_id, position, stage, instruction) values
  (:L1, 2, 'crosshair', '{"en":"Placeholder"}'), (:L1, 3, 'throw', '{"en":"Placeholder"}'), (:L1, 4, 'result', '{"en":"Placeholder"}');
select t.fails($$select review_submission((select id from user_submissions), 'approved')$$, '23514', 'jump flag must match the key actions');
insert into lineup_actions (lineup_id, mechanics_id, beat, input, action) values (:L1, '00000000-0000-0000-0004-000000000001', 2, 'jump', 'press');
select review_submission((select id from user_submissions), 'approved');
select t.ok((select status='published' and verification='pending' from lineups), 'approval publishes as pending');
select t.fails($$update lineups set verification='verified'$$, '42501', 'verification cannot bypass its history');
select t.fails($$select set_verification('00000000-0000-0000-0002-000000000001', 'verified')$$, '23514', 'verified needs a game version');
select set_verification(:L1, 'verified', 'test-build', 'ok');
select t.ok((select verification='verified' and verified_by = auth.uid() from lineups), 'moderator can verify');
select set_verification(:L1, 'needs_retesting', null, 'patch');
select t.ok((select verification='needs_retesting' and verified_game_build='test-build' from lineups), 'retesting keeps the last tested version');
select set_verification(:L1, 'rejected');
select t.ok((select status='archived' from lineups), 'rejecting removes a lineup from public view');
select set_verification(:L1, 'verified', 'test-build-2');
update lineups set status='published';
select t.ok((select count(*)=4 from lineup_verification_history), 'every verification change is recorded');
select t.affects($$update maps set name='x'$$, 0, 'moderator cannot edit maps');
-- ----- anonymous reads -----
reset role; select set_config('request.jwt.claim.sub', '', false); set role anon;
select t.ok((select count(*) = 1 from search_lineups('mirage smoke')), 'guest can search (English)');
select t.ok((select count(*) = 1 from search_lineups('старт СМОК')), 'guest can search (Russian, any order)');
select t.ok((select count(*) = 0 from search_lineups('100%')), 'wildcards in a query are escaped');
select t.ok((select count(*) = 0 from search_lineups(p_side => 'ct')), 'side filter works');
select t.ok((select lineup_count = 1 from map_summaries where slug='mirage'), 'map list counts lineups');
select t.ok((select count(*) = 4 from lineup_steps) and (select count(*) = 3 from lineup_actions), 'guest can read steps and actions');
select t.fails($$select * from user_access$$, '42501', 'guest cannot read roles');
select t.fails($$insert into comments (lineup_id, author_id, body) values ('00000000-0000-0000-0002-000000000001','00000000-0000-0000-0000-00000000000a','hi')$$, '42501', 'guest cannot comment');
reset role; set role authenticated;
-- ----- community -----
select set_config('request.jwt.claim.sub', :bob, false);
insert into favorites (user_id, lineup_id) values (:bob, :L1);
insert into ratings (user_id, lineup_id, score) values (:bob, :L1, 4);
select t.ok((select favorite_count=1 and rating_count=1 and rating_avg=4 from lineups), 'favourites and ratings update counters');
select t.fails($$insert into ratings values (auth.uid(), '00000000-0000-0000-0002-000000000001', 9)$$, '23514', 'rating must be 1 to 5');
insert into comments (lineup_id, author_id, body) values (:L1, :bob, 'hello');
insert into reports (reporter_id, lineup_id, reason) values (:bob, :L1, 'test');
select t.fails($$insert into reports (reporter_id, reason) values (auth.uid(), 'nothing')$$, '23514', 'a report needs exactly one target');
select set_config('request.jwt.claim.sub', :ann, false);
select t.ok((select count(*)=1 from comments), 'comments are visible');
select t.ok((select count(*)=0 from favorites) and (select count(*)=0 from reports), 'favourites and reports are private');
insert into user_blocks (blocker_id, blocked_id) values (:ann, :bob);
select t.ok((select count(*)=0 from comments), 'blocked users'' comments disappear');
select t.affects($$update lineups set difficulty='easy'$$, 0, 'author cannot edit after publication');
-- ----- editor -----
reset role;
create function t.payload(p_id uuid, p_steps int, p_name text default 'Editor smoke') returns jsonb language sql as $$
  select jsonb_build_object('id', p_id, 'map_id', m.id, 'grenade_id', g.id, 'side', 't', 'bombsite', null, 'difficulty', 'easy',
    'name', jsonb_build_object('ru', p_name), 'description', null, 'tip', null,
    'start_callout_id', '00000000-0000-0000-0001-000000000001', 'landing_callout_id', '00000000-0000-0000-0001-000000000002',
    'target_callout_id', '00000000-0000-0000-0001-000000000002',
    'coverage', '[{"callout_id":"00000000-0000-0000-0001-000000000002","role":"primary"}]'::jsonb,
    'steps', (select jsonb_agg(jsonb_build_object('stage', (array['start_position','crosshair','throw','result'])[n], 'instruction', '{"ru":"Шаг"}'::jsonb,
      'screenshots', '[{"storage_path":"a.webp","description":{"ru":"Фото"},"annotations":[]}]'::jsonb)) from generate_series(1, p_steps) n),
    'throws', jsonb_build_array(jsonb_build_object('technique_id', tt.id, 'movement', 'none', 'direction', null, 'release_timing', null,
      'actions', '[{"beat":1,"input":"primary_attack","action":"hold"},{"beat":2,"input":"jump","action":"press"},{"beat":2,"input":"primary_attack","action":"release"}]'::jsonb)),
    'videos', '[{"platform":"youtube","creator_name":"C","permission":"embed","title":"T","url":"https://youtu.be/abcdefghijk","start_seconds":5}]'::jsonb)
  from public.maps m, public.grenades g, public.throw_techniques tt where m.slug = 'mirage' and g.slug = 'smoke' and tt.slug = 'jump-throw' $$;
set role authenticated;
select set_config('request.jwt.claim.sub', :mod, false);
select save_lineup(t.payload('00000000-0000-0000-0002-000000000009', 3));
select save_lineup(t.payload('00000000-0000-0000-0002-000000000009', 3, 'Renamed'));
select t.ok((select count(*) = 3 from lineup_steps where lineup_id = '00000000-0000-0000-0002-000000000009')
  and (select count(*) = 3 from lineup_actions where lineup_id = '00000000-0000-0000-0002-000000000009')
  and (select requires_jump from lineup_throw_mechanics where lineup_id = '00000000-0000-0000-0002-000000000009')
  and (select name ->> 'ru' = 'Renamed' and status = 'draft' and verification = 'pending' from lineups where id = '00000000-0000-0000-0002-000000000009'), 'editor saves and overwrites a draft in one language');
select save_lineup(t.payload('00000000-0000-0000-0002-000000000009', 3) || jsonb_build_object('points', jsonb_build_object(
  'level_id', (select lv.id from map_levels lv join maps m on m.id = lv.map_id where m.slug = 'mirage'), 'start', '{"x":0.9,"y":0.4}'::jsonb, 'landing', null)));
select save_lineup(t.payload('00000000-0000-0000-0002-000000000009', 3));
select t.ok((select round(start_x::numeric, 2) = 0.9 and start_level_id is not null and landing_x is null from lineups where id = '00000000-0000-0000-0002-000000000009'), 'exact points are saved and survive an older client');
select t.fails($$select save_lineup(t.payload('00000000-0000-0000-0002-000000000009', 3) || '{"points":{"level_id":null,"start":{"x":7,"y":0},"landing":null}}')$$, '23514', 'a point must be on the plan');
select t.fails($$update lineups set status = 'published' where id = '00000000-0000-0000-0002-000000000009'$$, '23514', 'an unfinished draft cannot be published');
select save_lineup(t.payload('00000000-0000-0000-0002-000000000009', 4));
select t.affects($$update lineups set status = 'published' where id = '00000000-0000-0000-0002-000000000009'$$, 1, 'a finished draft can be published without radar markers');
select t.fails($$select save_lineup(t.payload('00000000-0000-0000-0002-000000000009', 2))$$, '23514', 'editing cannot leave a public lineup incomplete');
select t.ok((select count(*) = 4 from lineup_steps where lineup_id = '00000000-0000-0000-0002-000000000009'), 'a failed save changes nothing');
select set_verification('00000000-0000-0000-0002-000000000009', 'verified', 'b1');
select t.ok((select bool_and(verification = 'verified') from lineup_screenshots where lineup_id = '00000000-0000-0000-0002-000000000009'), 'verifying covers the pictures');
insert into storage.objects (bucket_id, name) values ('lineup-media', 'x.webp');
select set_config('request.jwt.claim.sub', :ann, false);
select t.fails($$select save_lineup(t.payload('00000000-0000-0000-0002-000000000009', 4))$$, '42501', 'a user cannot overwrite someone else''s lineup');
select t.fails($$insert into storage.objects (bucket_id, name) values ('lineup-media', 'y.webp')$$, '42501', 'only staff can upload pictures');
select save_lineup(t.payload('00000000-0000-0000-0002-000000000008', 1));
select t.ok((select verification = 'pending' and author_id = auth.uid() from lineups where id = '00000000-0000-0000-0002-000000000008'), 'a user can save their own draft');
reset role; select set_config('request.jwt.claim.sub', '', false); set role anon;
select t.fails($$select save_lineup('{}')$$, '42501', 'guests cannot save');
reset role; delete from lineups where id in ('00000000-0000-0000-0002-000000000009', '00000000-0000-0000-0002-000000000008'); set role authenticated;
-- ----- admin, bans, renames, account deletion -----
select set_config('request.jwt.claim.sub', :adm, false);
select t.affects($$update map_callouts set name='{"en":"Renamed spot"}' where slug='test-start'$$, 1, 'admin can edit callouts');
select t.ok((select count(*)=1 from search_lineups('renamed')), 'renaming a callout updates search');
update map_callouts set alt_names = '{Прозвище}' where slug='test-target';
select t.ok((select count(*)=1 from search_lineups('прозвище')), 'alternative callout names are searchable');
select t.affects($$update user_access set banned_until = now() + interval '1 day' where user_id = '00000000-0000-0000-0000-00000000000b'$$, 1, 'admin can ban');
select set_config('request.jwt.claim.sub', :bob, false);
select t.fails($$insert into comments (lineup_id, author_id, body) values ('00000000-0000-0000-0002-000000000001', auth.uid(), 'x')$$, '42501', 'banned user cannot comment');
reset role;
delete from auth.users where id in (:ann, :bob, :mod);
select t.ok((select author_id is null and verified_by is null and verification='verified' and favorite_count=0 and rating_count=0 from lineups), 'account deletion keeps the lineup and removes personal data');
select t.ok((select count(*)=0 from comments), 'account deletion removes comments');
select t.ok((select bool_and(relrowsecurity) from pg_class where relnamespace='public'::regnamespace and relkind='r'), 'row level security is on for every table');
select set_config('request.jwt.claim.sub', '', false);
\ir ../content/mirage-drafts.sql
\ir ../content/mirage-drafts.sql
select t.ok((select count(*) = 10 and bool_and(status = 'draft') from lineups where id::text like '00000000-0000-4000-b000%'), 'Mirage drafts load twice and stay private');
\ir ../content/mirage-map.sql
\ir ../content/mirage-map.sql
select t.ok((select count(*) = 19 from map_coordinates), 'the Mirage plan loads twice without duplicates');
\ir ../content/mirage-top-mid.sql
\ir ../content/mirage-top-mid.sql
select t.ok((select count(*) = 4 from lineup_steps where lineup_id = '00000000-0000-4000-b000-000000000003')
  and (select status = 'draft' and verification = 'pending' from lineups where id = '00000000-0000-4000-b000-000000000003'), 'the Top Mid lineup fills its draft once and stays private');
\echo ALL TESTS PASSED
