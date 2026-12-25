-- Mirage schematic: our own drawing plus the middle of each callout on it.
-- Positions are approximate, for finding a lineup on the plan, not for aiming.
-- Safe to run again, before or after the editor update. Generated numbers: draw-mirage-map.py.
insert into map_callouts (map_id, slug, name, alt_names)
select m.id, c.slug, c.name::jsonb, c.alt::text[]
from maps m, (values
  ('t-spawn',       '{"en": "T Spawn", "ru": "Спавн T"}',             '{}'),
  ('top-mid',       '{"en": "Top Mid", "ru": "Топ мид"}',             '{}'),
  ('mid',           '{"en": "Mid", "ru": "Мид"}',                     '{}'),
  ('window',        '{"en": "Window", "ru": "Окно"}',                 '{Sniper''s Nest,Снайперская}'),
  ('connector',     '{"en": "Connector", "ru": "Коннектор"}',         '{Con,Кон}'),
  ('jungle',        '{"en": "Jungle", "ru": "Джангл"}',               '{}'),
  ('stairs',        '{"en": "Stairs", "ru": "Лестница"}',             '{}'),
  ('a-site',        '{"en": "A Site", "ru": "Плент A"}',              '{}'),
  ('ct-spawn',      '{"en": "CT Spawn", "ru": "Спавн CT"}',           '{CT}'),
  ('ticket',        '{"en": "Ticket", "ru": "Тикет"}',                '{}'),
  ('palace',        '{"en": "Palace", "ru": "Палас"}',                '{}'),
  ('a-ramp',        '{"en": "A Ramp", "ru": "Рампа"}',                '{}'),
  ('short',         '{"en": "Short", "ru": "Шорт"}',                  '{Catwalk}'),
  ('b-site',        '{"en": "B Site", "ru": "Плент B"}',              '{}'),
  ('bench',         '{"en": "Bench", "ru": "Скамейка"}',              '{}'),
  ('b-apartments',  '{"en": "B Apartments", "ru": "Апартаменты"}',    '{Apps,Апсы}'),
  ('market',        '{"en": "Market", "ru": "Кухня"}',                '{Kitchen,Маркет}'),
  ('market-door',   '{"en": "Market Door", "ru": "Дверь кухни"}',     '{Kitchen Door}'),
  ('market-window', '{"en": "Market Window", "ru": "Окно кухни"}',    '{Kitchen Window}')) as c (slug, name, alt)
where m.slug = 'mirage'
on conflict (map_id, slug) do nothing;

update map_levels set radar_path = 'art/mirage-plan.webp', width_px = 1400, height_px = 1400
where map_id = (select id from maps where slug = 'mirage');

insert into map_coordinates (map_id, callout_id, level_id, kind, position, x, y)
select m.id, c.id, lv.id, 'center', 0, p.x, p.y
from maps m
join map_levels lv on lv.map_id = m.id
join map_callouts c on c.map_id = m.id
join (values
  ('t-spawn', 0.930, 0.335),
  ('top-mid', 0.713, 0.395),
  ('mid', 0.532, 0.455),
  ('window', 0.367, 0.445),
  ('connector', 0.485, 0.542),
  ('jungle', 0.380, 0.620),
  ('stairs', 0.505, 0.627),
  ('a-site', 0.535, 0.805),
  ('ct-spawn', 0.255, 0.730),
  ('ticket', 0.417, 0.858),
  ('palace', 0.767, 0.825),
  ('a-ramp', 0.738, 0.662),
  ('short', 0.383, 0.258),
  ('b-site', 0.168, 0.240),
  ('bench', 0.052, 0.228),
  ('b-apartments', 0.292, 0.125),
  ('market', 0.158, 0.427),
  ('market-door', 0.105, 0.365),
  ('market-window', 0.190, 0.365)) as p (slug, x, y) on p.slug = c.slug
where m.slug = 'mirage'
on conflict (callout_id, level_id, kind, position) do update set x = excluded.x, y = excluded.y;

select count(*) as callouts_on_the_map from map_coordinates
where map_id = (select id from maps where slug = 'mirage');
