-- Ten Mirage smokes to fill in. Drafts only: nobody but staff sees them, and they hold no
-- positions, aiming points or key sequences until someone tests them in game.
-- Video titles, creators and start times come from the videos' own public pages.
-- Safe to run again: existing rows are left alone.
insert into map_callouts (map_id, slug, name, alt_names)
select m.id, c.slug, c.name::jsonb, c.alt::text[]
from maps m, (values
  ('t-spawn',       '{"en": "T Spawn", "ru": "Спавн T"}',             '{}'),
  ('window',        '{"en": "Window", "ru": "Окно"}',                 '{Sniper''s Nest,Снайперская}'),
  ('connector',     '{"en": "Connector", "ru": "Коннектор"}',         '{Con,Кон}'),
  ('top-mid',       '{"en": "Top Mid", "ru": "Топ мид"}',             '{}'),
  ('short',         '{"en": "Short", "ru": "Шорт"}',                  '{Catwalk}'),
  ('jungle',        '{"en": "Jungle", "ru": "Джангл"}',               '{}'),
  ('stairs',        '{"en": "Stairs", "ru": "Лестница"}',             '{}'),
  ('ct-spawn',      '{"en": "CT Spawn", "ru": "Спавн CT"}',           '{CT}'),
  ('market-window', '{"en": "Market Window", "ru": "Окно кухни"}',    '{Kitchen Window}'),
  ('market-door',   '{"en": "Market Door", "ru": "Дверь кухни"}',     '{Kitchen Door}'),
  ('bench',         '{"en": "Bench", "ru": "Скамейка"}',              '{}')) as c (slug, name, alt)
where m.slug = 'mirage'
on conflict (map_id, slug) do nothing;

insert into lineups (id, map_id, grenade_id, side, bombsite, name, landing_callout_id, target_callout_id)
select d.id::uuid, m.id, g.id, 't', d.site::bombsite, d.name::jsonb, c.id, c.id
from maps m, grenades g, (values
  ('00000000-0000-4000-b000-000000000001', 'window',        null, '{"en": "Window smoke", "ru": "Смок в окно"}'),
  ('00000000-0000-4000-b000-000000000002', 'connector',     null, '{"en": "Connector smoke", "ru": "Смок в коннектор"}'),
  ('00000000-0000-4000-b000-000000000003', 'top-mid',       null, '{"en": "Top Mid smoke", "ru": "Смок на топ мид"}'),
  ('00000000-0000-4000-b000-000000000004', 'short',         'b',  '{"en": "Short smoke", "ru": "Смок на шорт"}'),
  ('00000000-0000-4000-b000-000000000005', 'jungle',        'a',  '{"en": "Jungle smoke", "ru": "Смок в джангл"}'),
  ('00000000-0000-4000-b000-000000000006', 'stairs',        'a',  '{"en": "Stairs smoke", "ru": "Смок на лестницу"}'),
  ('00000000-0000-4000-b000-000000000007', 'ct-spawn',      'a',  '{"en": "CT smoke", "ru": "Смок на CT"}'),
  ('00000000-0000-4000-b000-000000000008', 'market-window', 'b',  '{"en": "Market Window smoke", "ru": "Смок в окно кухни"}'),
  ('00000000-0000-4000-b000-000000000009', 'market-door',   'b',  '{"en": "Market Door smoke", "ru": "Смок в дверь кухни"}'),
  ('00000000-0000-4000-b000-000000000010', 'bench',         'b',  '{"en": "Bench smoke", "ru": "Смок на скамейку"}')) as d (id, target, site, name)
join map_callouts c on c.slug = d.target
where m.slug = 'mirage' and g.slug = 'smoke' and c.map_id = m.id
on conflict (id) do nothing;

insert into video_sources (id, platform, creator_name, permission, permission_note) values
  ('00000000-0000-4000-b100-000000000001', 'youtube', 'MisterT - Counter-Strike 2 (CS2)', 'embed', 'Public video, embedding enabled by the creator'),
  ('00000000-0000-4000-b100-000000000002', 'youtube', 'Minute Manual', 'embed', 'Public video, embedding enabled by the creator'),
  ('00000000-0000-4000-b100-000000000003', 'youtube', 'Algerus', 'embed', 'Public video, embedding enabled by the creator'),
  ('00000000-0000-4000-b100-000000000004', 'youtube', 'Falcons TV', 'embed', 'Public video, embedding enabled by the creator')
on conflict (id) do nothing;

insert into lineup_videos (id, lineup_id, source_id, title, original_url, start_seconds, sort_order)
select ('00000000-0000-4000-b200-' || lpad(v.n::text, 12, '0'))::uuid,
       ('00000000-0000-4000-b000-' || lpad(v.lineup::text, 12, '0'))::uuid,
       ('00000000-0000-4000-b100-' || lpad(v.source::text, 12, '0'))::uuid, v.title, 'https://www.youtube.com/watch?v=' || v.video, v.start, v.n
from (values
  (1, 1, 1, 'CS2 - ALL INSTANT WINDOW SMOKE per spawn on Mirage (last update)', 'cSXsLmjweBM', 0),
  (2, 1, 2, 'How to Smoke WINDOW On Mirage From T Spawn 2026 - CS2 Window Smoke Mirage', 'sQPpQcWlpNM', 0),
  (3, 1, 3, 'ПОЛНЫЙ Гайд На Смоки Мираж CS2 — ВСЕ Гранаты Мираж Кс2', 'o1k7EImcvyk', 0),
  (4, 2, 4, 'CS2 Mirage All Essential Utilities in 6 Min', '7AkYnIrpLAI', 10),
  (5, 2, 3, 'ПОЛНЫЙ Гайд На Смоки Мираж CS2 — ВСЕ Гранаты Мираж Кс2', 'o1k7EImcvyk', 0),
  (6, 4, 4, 'CS2 Mirage All Essential Utilities in 6 Min', '7AkYnIrpLAI', 101),
  (7, 5, 4, 'CS2 Mirage All Essential Utilities in 6 Min', '7AkYnIrpLAI', 47),
  (8, 6, 4, 'CS2 Mirage All Essential Utilities in 6 Min', '7AkYnIrpLAI', 47),
  (9, 7, 4, 'CS2 Mirage All Essential Utilities in 6 Min', '7AkYnIrpLAI', 29),
  (10, 8, 4, 'CS2 Mirage All Essential Utilities in 6 Min', '7AkYnIrpLAI', 101),
  (11, 9, 4, 'CS2 Mirage All Essential Utilities in 6 Min', '7AkYnIrpLAI', 101)) as v (n, lineup, source, title, video, start)
on conflict (id) do nothing;
