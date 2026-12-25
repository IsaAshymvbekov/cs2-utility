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

insert into map_areas (id, map_id, slug, name)
select '00000000-0000-0000-0001-000000000001'::uuid, id, 'test-start', '{"en":"Test start","ru":"Тест старт"}'::jsonb from maps where slug='mirage'
union all select '00000000-0000-0000-0001-000000000002'::uuid, id, 'test-target', '{"en":"Test target"}'::jsonb from maps where slug='mirage'
union all select '00000000-0000-0000-0001-000000000003'::uuid, id, 'other', '{"en":"Other map area"}'::jsonb from maps where slug='nuke';

create function t.new_lineup(p_id uuid, p_author uuid, p_target uuid default '00000000-0000-0000-0001-000000000002')
returns void language sql as $$
  insert into public.lineups (id, map_id, grenade_id, throw_technique_id, side, difficulty, name, aim_description,
    start_area_id, target_area_id, start_level_id, target_level_id, start_x, start_y, target_x, target_y, author_id,
    status, verification, favorite_count)
  select p_id, m.id, g.id, tt.id, 't', 'easy', '{"en":"Placeholder smoke","ru":"Тестовый смок"}', '{"en":"Placeholder"}',
    '00000000-0000-0000-0001-000000000001', p_target, lv.id, lv.id, .1, .1, .2, .2, p_author, 'draft', 'unverified', 999
  from public.maps m join public.map_levels lv on lv.map_id = m.id, public.grenades g, public.throw_techniques tt
  where m.slug='mirage' and g.slug='smoke' and tt.slug='jump-throw' $$;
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
select t.fails($$select review_submission((select id from user_submissions), 'approved')$$, '23514', 'cannot publish a lineup with no steps');
insert into lineup_steps (lineup_id, position, instruction) values (:L1, 1, '{"en":"Placeholder step"}');
select review_submission((select id from user_submissions), 'approved');
select t.ok((select status='published' and verification='unverified' from lineups), 'approval publishes as unverified');
select t.fails($$update lineups set verification='verified'$$, '23514', 'verified needs a date and game build');
select verify_lineup(:L1, 'test-build');
select t.ok((select verification='verified' and verified_by = auth.uid() from lineups), 'moderator can verify');
select t.affects($$update maps set name='x'$$, 0, 'moderator cannot edit maps');
-- ----- anonymous reads -----
reset role; select set_config('request.jwt.claim.sub', '', false); set role anon;
select t.ok((select count(*) = 1 from search_lineups('mirage smoke')), 'guest can search (English)');
select t.ok((select count(*) = 1 from search_lineups('старт СМОК')), 'guest can search (Russian, any order)');
select t.ok((select count(*) = 0 from search_lineups('100%')), 'wildcards in a query are escaped');
select t.ok((select count(*) = 0 from search_lineups(p_side => 'ct')), 'side filter works');
select t.ok((select lineup_count = 1 from map_summaries where slug='mirage'), 'map list counts lineups');
select t.ok((select count(*) = 1 from lineup_steps), 'guest can read steps');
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
-- ----- admin, bans, renames, account deletion -----
select set_config('request.jwt.claim.sub', :adm, false);
select t.affects($$update map_areas set name='{"en":"Renamed spot"}' where slug='test-start'$$, 1, 'admin can edit callouts');
select t.ok((select count(*)=1 from search_lineups('renamed')), 'renaming a callout updates search');
select t.affects($$update user_access set banned_until = now() + interval '1 day' where user_id = '00000000-0000-0000-0000-00000000000b'$$, 1, 'admin can ban');
select set_config('request.jwt.claim.sub', :bob, false);
select t.fails($$insert into comments (lineup_id, author_id, body) values ('00000000-0000-0000-0002-000000000001', auth.uid(), 'x')$$, '42501', 'banned user cannot comment');
reset role;
delete from auth.users where id in (:ann, :bob, :mod);
select t.ok((select author_id is null and verified_by is null and verification='verified' and favorite_count=0 and rating_count=0 from lineups), 'account deletion keeps the lineup and removes personal data');
select t.ok((select count(*)=0 from comments), 'account deletion removes comments');
select t.ok((select bool_and(relrowsecurity) from pg_class where relnamespace='public'::regnamespace and relkind='r'), 'row level security is on for every table');
\echo ALL TESTS PASSED
